import {fixtureMaterialOk,fixtureLayout,commonFixtureGeometry} from './common-fixture-geometry.js';
import {compactRenderGeometry} from './facade.js';
import * as T from 'three';
import {borrowId,createKind,hookFlags,lookNow,programKey,texelGeometry} from './look-kinds.js';
import {isMainTarget} from './main-target.js';
import {keepsGeometry} from './shader-hooks.js';
import {yieldEvery} from './yield-to-page.js';

// The named room features and vehicles contain many small meshes that share a material, even when
// their parts move independently. Batch their main-camera submissions after world matrices update.
// Source transforms, visibility, interactions and collision remain owned by the feature.
const standardHook=T.Material.prototype.onBeforeCompile;
function compatibleMaterial(m){
 return m&&(m.isMeshStandardMaterial||m.isMeshBasicMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial)
  &&m.depthTest&&m.depthWrite&&m.colorWrite&&(m.depthFunc===T.LessDepth||m.depthFunc===T.LessEqualDepth)
  &&(m.blending===T.NormalBlending||m.blending===T.NoBlending)&&!m.transparent&&!m.transmission&&!m.wireframe&&!m.displacementMap&&!m.polygonOffset&&!m.stencilWrite
  &&(m.onBeforeCompile===standardHook||keepsGeometry(m.onBeforeCompile,standardHook))
  &&(!m.normalMap||m.normalMapType!==T.ObjectSpaceNormalMap)&&m.onBeforeRender===T.Material.prototype.onBeforeRender;
}
function plain(o,wide=false){
 return o.isMesh&&!o.isInstancedMesh&&!o.isBatchedMesh&&!o.isSkinnedMesh&&!o.children.length&&(o.frustumCulled||wide)
  &&o.onBeforeRender===T.Object3D.prototype.onBeforeRender&&o.onAfterRender===T.Object3D.prototype.onAfterRender;
}
// A kind's parts leave their uv out: the kind gives each vertex its material's texel (look-kinds.js).
const geometryKey=(g,kind=false)=>Object.entries(g.attributes).filter(([name])=>!kind||name!=='uv').map(([name,a])=>[name,a.itemSize,a.normalized,a.array.constructor.name,a.gpuType].join(':')).sort().join('|');
// Why a mesh under a root cannot join a batch, or null when it can. `take(o)`: false leaves a part out.
export function rowProblem(o,take=null,compact=false,wide=false){
 const g=o.geometry,m=o.material;
 if(!plain(o,wide))return 'not plain';
 if(take&&!take(o))return 'left out';
 if(!compatibleMaterial(m))return 'material';
 if(!g.attributes.position||g.attributes.position.count>(wide?160000:12000)&&!(compact&&g.index?.count<=(wide?420000:18000)&&g.index?.count>0&&g.index.array&&g.index.count%3===0&&g.index.array.indexOf(2**(8*g.index.array.BYTES_PER_ELEMENT)-1)===-1))return 'too big';
 if(g.drawRange.start!==0||g.drawRange.count!==Infinity||Object.keys(g.morphAttributes).length)return 'range or morphs';
 if(Object.values(g.attributes).some(a=>!a.array||a.isInterleavedBufferAttribute||a.isFloat16BufferAttribute||a.gpuType!==T.FloatType||a.usage!==T.StaticDrawUsage)||g.index&&!g.index.array)return 'attributes';
 return null;
}
function unchanged(record){
 const {g,index,attributes}=record;
 return g.index===index&&index?.version===record.indexVersion&&g.drawRange.start===0&&g.drawRange.count===Infinity
  &&Object.keys(g.attributes).length===attributes.length&&attributes.every(([name,a,version])=>g.attributes[name]===a&&a.version===version);
}
const scratch=new T.Matrix4(),identity=new T.Matrix4();
function batchableMatrix(matrix){
 // Three changes front-face winding per object. One multi-draw cannot do that per member.
 // Its batched normal transform supports rotation and independent axis scales, but not shear.
 const e=matrix.elements,xx=e[0]**2+e[1]**2+e[2]**2,yy=e[4]**2+e[5]**2+e[6]**2,zz=e[8]**2+e[9]**2+e[10]**2;
 const xy=e[0]*e[4]+e[1]*e[5]+e[2]*e[6],xz=e[0]*e[8]+e[1]*e[9]+e[2]*e[10],yz=e[4]*e[8]+e[5]*e[9]+e[6]*e[10];
 return matrix.determinant()>0&&xy*xy<=1e-12*xx*yy&&xz*xz<=1e-12*xx*zz&&yz*yz<=1e-12*yy*zz;
}
// Feature kinds (`kinds`): a band's parts whose materials share a look (look-kinds.js: equal but for colour, glow,
// roughness and metalness) batch together, one batch for the kind instead of one for each material; a kind of one material
// batches as before. `alone(material)`: a material that stays apart (one corner-shade.js leaves alone, or named so that
// it would: its batch shares the material today, and its name the batch's).
// - One kind a look for the whole walk: the batches of a look (in every band, and from every call: the features', the
//   lifts', the lifts' doors') share its material and textures, which have room for KIND_WIDTH members. Its material is
//   a copy of its members' (look-kinds.js createKind) with a member's material id, the lowest when it is made that no
//   other kind has taken: three sorts opaque draws by material id, so the kind draws where its first member did, and no
//   two kinds' materials share an id (three would skip the second's uniforms, taking it for the first).
// - A batch's parts are added in their materials' id order, as three would have drawn them (an unsorted BatchedMesh draws
//   its instances in the order they were added).
// - A part whose material no longer has the kind's look or hooks sits out (draws itself, as before); a kind whose own
//   material no longer holds one for what it reads from its textures lets all its parts draw themselves.
const KIND_WIDTH=256,kindsByLook=new Map();let kindCount=0,kindBatches=0;
function kindFor(look,materials){
 let kind=kindsByLook.get(look);
 const fresh=kind?materials.filter(m=>!kind.index.has(m)):materials;
 if(kind&&kind.materials.length+fresh.length<=kind.width){for(const m of fresh)kind.add(m);return kind;}
 const id=borrowId(materials);
 kind=createKind(materials,{name:'Walk_feature_kind_'+kindCount++,width:Math.max(KIND_WIDTH,materials.length),...(id!==undefined?{id}:{})});
 kindsByLook.set(look,kind);return kind;
}
// Sheets (`sheets`): parts whose materials are the same but for their picture, a small canvas each (a label, a display, a
// marquee), batch together: their pictures are copied into one sheet, each in a cell of its own, and each part's geometry
// copy reads its own cell. Only canvases (a canvas element or an offscreen canvas: what three uploads as drawn, and
// drawImage copies at its own size) with no uv transform, clamped at their edges, at most SHEET_PICTURE pixels a side, on
// opaque materials whose other maps are none (or the same canvas as glow), and parts whose uv stays inside 0..1.
// - A cell is a power of two a side, the picture SHEET_GUTTER pixels in from its left and from the edge three uploads first
//   (the bottom when flipped, as canvases are), its edge pixels drawn on out to the cell's edges: a sample at a picture's
//   edge reads that edge, as its own clamped texture did; the picture's pixels pair up in the sheet's first mip levels as
//   in its own (the gutter is a power of two), and the sheet's mip levels mix cells only below a cell's own size.
// - The sheet's material is a copy of its first member's (lowest id) with the sheet for its picture and a material id of
//   its own: its members are pictures as it is, so a batch of a member's own material would have its program, and three
//   skips a material's uniforms when program and id both repeat. It sorts after the other materials of its render order,
//   as a new material does. Corner shading and the moods treat it as they treat its members (it keeps the first member's
//   name).
// - Each pass the pictures repainted since they were copied (their version moved) are copied again (all of them on the
//   first pass). A part sits out and draws itself when its material no longer holds the copy's values (colour, glow,
//   opacity, roughness and metalness compared every pass, as the moods change them without a rebuild; the rest when it is
//   rebuilt) or hooks, or its picture was replaced, changed size or settings.
// `canvas(width, height)`: makes a sheet's canvas (by default the document's).
export const SHEET_GUTTER=16;const SHEET_PICTURE=1024,SHEET_MAX=4096,G=SHEET_GUTTER;
const pow2=n=>2**Math.ceil(Math.log2(Math.max(1,n)));
const SHEET_OWN=new Set(['uuid','id','version','name','userData','_listeners','map','emissiveMap','onBeforeCompile','customProgramCacheKey']);
const sheetIds=new WeakMap();let sheetIdNext=0;
// (colours by their floats: a glow of 1.9 is not one of 1)
const sheetDescribe=v=>v===null||v===undefined||typeof v!=='object'&&typeof v!=='function'?String(v):typeof v==='function'?'f'+(sheetIds.get(v)??(sheetIds.set(v,sheetIdNext++),sheetIdNext-1)):v.isColor?'c'+v.r+','+v.g+','+v.b:v.isTexture?'t'+v.uuid:typeof v.toArray==='function'?'['+v.toArray().join(',')+']':'o'+JSON.stringify(v);
// A material's own values, but its pictures and identity: what a sheet's members and its copy must share.
export const sheetValues=m=>m.type+'|'+(m.emissiveMap?m.emissiveMap===m.map?'e':'E':'')+'|'+Object.keys(m).filter(k=>!SHEET_OWN.has(k)).sort().map(k=>k+'='+sheetDescribe(m[k])).join('|');
const valuesCache=new WeakMap();
const valuesNow=m=>{let c=valuesCache.get(m);if(!c||c.version!==m.version){c={version:m.version,key:sheetValues(m)};valuesCache.set(m,c);}return c.key;};
// A kind or sheet brought up to date once a render, whichever batches share it.
const followed=new WeakMap();let followFrame=0,followFallback=0;
const followOnce=x=>{if(followed.get(x)!==followFrame){followed.set(x,followFrame);x.follow();}};
// What can change without a rebuild, compared every pass.
const sameColour=(a,b)=>a===b||!!a&&!!b&&a.r===b.r&&a.g===b.g&&a.b===b.b;
const liveSame=(m,M)=>sameColour(m.color,M.color)&&sameColour(m.emissive,M.emissive)&&m.emissiveIntensity===M.emissiveIntensity&&m.opacity===M.opacity&&m.roughness===M.roughness&&m.metalness===M.metalness;
const canvasLike=img=>!!img&&typeof img.getContext==='function'&&img.width>0&&img.height>0;
// A picture's settings as a sheet copies them (sampling, colour, orientation), and none it cannot (a uv transform, tiling).
export const PICTURE=['colorSpace','minFilter','magFilter','anisotropy','flipY','generateMipmaps','premultiplyAlpha','format','type','unpackAlignment'];
export const plainPicture=t=>t.wrapS===T.ClampToEdgeWrapping&&t.wrapT===T.ClampToEdgeWrapping&&!t.offset.x&&!t.offset.y&&t.repeat.x===1&&t.repeat.y===1&&!t.rotation&&!t.channel;
// The part's uv stays inside 0..1 (float pairs).
function uvInside(g){
 const uv=g.attributes.uv;if(!uv?.array||uv.itemSize!==2||uv.normalized||!(uv.array instanceof Float32Array)||uv.isInterleavedBufferAttribute)return false;
 const a=uv.array;for(let i=0;i<uv.count*2;i++)if(!(a[i]>=-1e-4&&a[i]<=1+1e-4))return false;
 return true;
}
const cellOf=(w,h)=>pow2(w+G+1)+'x'+pow2(h+G+1);
/** What a material and geometry share with the other members of a sheet, or null when they cannot join one. */
export function sheetLook(m,g){
 const t=m?.map;
 if(!compatibleMaterial(m)||!m.visible||!t?.isCanvasTexture||t.isVideoTexture||!canvasLike(t.image)||!plainPicture(t))return null;
 const w=t.image.width,h=t.image.height;if(w>SHEET_PICTURE||h>SHEET_PICTURE)return null;
 if(Object.entries(m).some(([k,v])=>v?.isTexture&&k!=='map'&&!(k==='emissiveMap'&&v===t)))return null;
 if(!uvInside(g))return null;
 return [sheetValues(m),cellOf(w,h),...PICTURE.map(k=>t[k])].join('#');
}
// How many pictures of a cell size one sheet holds.
export const sheetHolds=(w,h)=>Math.max(1,Math.floor(SHEET_MAX/pow2(w+G+1)))*Math.max(1,Math.floor(SHEET_MAX/pow2(h+G+1)));
const makeCanvas=(w,h)=>{if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}return new OffscreenCanvas(w,h);};
// A sheet for `maps` (all of one cell size): its texture, each map's cell, and copy(map) to draw a map into its cell.
export function createSheet(maps,canvasOf){
 const first=maps[0],cw=pow2(first.image.width+G+1),ch=pow2(first.image.height+G+1),flipY=first.flipY;
 const columns=Math.max(1,Math.floor(SHEET_MAX/cw)),W=Math.min(maps.length,columns)*cw,H=Math.ceil(maps.length/columns)*ch;
 const canvas=canvasOf(W,H),c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 const texture=new T.CanvasTexture(canvas);
 for(const k of PICTURE)texture[k]=first[k];
 texture.name='Walk_feature_sheet';texture.userData.sheet=true;
 // The picture at (X, Y) of its cell: G in from the left, and G up from the bottom when flipped (three uploads a flipped
 // canvas bottom row first), else G down from the top.
 const cells=new Map(maps.map((t,i)=>{const x=i%columns*cw,y=Math.floor(i/columns)*ch,w=t.image.width,h=t.image.height;
  return [t,{x,y,w,h,X:x+G,Y:flipY?y+ch-G-h:y+G,version:-1}];}));
 const copy=t=>{const s=cells.get(t),img=t.image,{x,y,w,h,X,Y}=s,left=X-x,right=x+cw-X-w,top=Y-y,bottom=y+ch-Y-h;
  c.clearRect(x,y,cw,ch);c.drawImage(img,X,Y);
  // Its edges drawn on to the cell's edges (and its corners into the corners), as clamping would read them.
  c.drawImage(img,0,0,1,h,x,Y,left,h);c.drawImage(img,w-1,0,1,h,X+w,Y,right,h);
  c.drawImage(img,0,0,w,1,X,y,w,top);c.drawImage(img,0,h-1,w,1,X,Y+h,w,bottom);
  c.drawImage(img,0,0,1,1,x,y,left,top);c.drawImage(img,w-1,0,1,1,X+w,y,right,top);c.drawImage(img,0,h-1,1,1,x,Y+h,left,bottom);c.drawImage(img,w-1,h-1,1,1,X+w,Y+h,right,bottom);
  s.version=t.version;texture.needsUpdate=true;};
 for(const t of maps)copy(t);
 let first_=true;
 return {texture,cells,W,H,copy,fit:new Map(),
  // The maps repainted since they were copied go in again; on the first pass all of them (a canvas painted again before
  // its own first upload, without asking for one, would otherwise differ).
  follow(){const all=first_;first_=false;for(const [t,s] of cells)if((all||t.version!==s.version)&&canvasLike(t.image)&&t.image.width===s.w&&t.image.height===s.h)copy(t);}};
}
/** A copy of `g` (sharing all but its uv) whose uv reads `cell` (its picture at X, Y) of a sheet W x H. */
export function sheetGeometry(g,cell,W,H,flipY){
 const view=new T.BufferGeometry();
 for(const [name,a] of Object.entries(g.attributes))if(name!=='uv')view.setAttribute(name,a);
 if(g.index)view.setIndex(g.index);
 const src=g.attributes.uv.array,uv=new Float32Array(src.length),{X,Y,w,h}=cell;
 for(let i=0;i<src.length;i+=2){uv[i]=(X+src[i]*w)/W;uv[i+1]=flipY?1-(Y+(1-src[i+1])*h)/H:(Y+src[i+1]*h)/H;}
 view.setAttribute('uv',new T.BufferAttribute(uv,2));
 return view;
}
// The sheet's material: its first member's own values with the sheet for its picture, and a material id of its own.
// (made as three's own copies are, with every own value of the first member's: values the walk sets on a material are
// compared too)
export function sheetMaterial(first,texture){
 const M=Object.create(Object.getPrototypeOf(first));
 Object.defineProperty(M,'id',{value:new T.Material().id});
 for(const k of Object.keys(first))if(k!=='id'&&k!=='uuid'&&k!=='version'&&k!=='_listeners'){const v=first[k];M[k]=v&&typeof v==='object'&&!v.isTexture&&typeof v.clone==='function'?v.clone():v;}
 M.uuid=T.MathUtils.generateUUID();M.version=0;M.userData={...first.userData,sheet:true};
 if(first.emissiveMap===first.map)M.emissiveMap=texture;M.map=texture;
 return M;
}
// Across bands (`across`): one batch for a material, kind or sheet in every band, not one a band: a kind seen on five decks
// drew five times. Each part keeps its own band, which must be shown, as before. Shadow flags are left out of the batch's
// key: the batches draw only with shadow maps off (around()).
let sheetCount=0;
// `skip(root, o)`: a row that sits out this frame (group-occlusion.js: its root hidden behind what the frame already drew).
// `take(o)`: false leaves a part out of the batches (a lift door's blades, shown only while it opens).
// `hide`: a row the skip leaves out is hidden for the main pass too, so it never reaches group occlusion's own count.
// `cullMisses`: during the walk's single-camera colour pass, don't make the renderer
// test the same plain leaf again after its own frustum test already rejected it.
export async function createFeatureBatches(scene,renderer,roots,{skip=null,covered=null,take=null,hide=false,cullMisses=false,kinds=false,alone=null,across=false,sheets=false,canvas=makeCanvas,lazy=true,compact=false,common=false,direct=false,large=null}={}){
 if(!renderer.extensions.has('WEBGL_multi_draw'))return null;
 const lists=new Map(),records=new Map(),yieldWork=yieldEvery(),compactShapes=new WeakMap(),compactScratch={},seenParts=new WeakSet();
 for(const root of roots){
  const band=root.parent;
  if(!(root.isGroup||direct&&root.isMesh)||!band||(band!==scene&&!/^Walk_band_/.test(band.name)))continue;
  root.traverse(o=>{
   if(seenParts.has(o)||rowProblem(o,take,compact,large?.has(o)))return;seenParts.add(o);
   const g=o.geometry,m=o.material,look=kinds&&!alone?.(m)?lookNow(m,true):null,sheet=look===null&&sheets&&!alone?.(m)?sheetLook(m,g):null;
   const layout=common?fixtureLayout(g,m):null;const key=[across?'':band.uuid,look!==null?'kind '+look:sheet!==null?'sheet '+sheet:m.uuid,o.renderOrder,across?'':o.castShadow,across?'':o.receiveShadow,layout?true:!!g.index,layout||geometryKey(g,look!==null)].join('/');
   if(!lists.has(key))lists.set(key,{band:across?null:band,m,look,sheet,order:o.renderOrder,casts:o.castShadow,receives:o.receiveShadow,rows:[]});
   lists.get(key).rows.push({o,g,root,m,band,layout});
  });
 }
 // A kind of one material batches as before: its parts by their whole geometry (uv included), as that material's batch.
 const sets=[];
 for(const set of lists.values()){
  // A sheet of one picture batches as before, by material and whole geometry; one of more pictures than a sheet holds
  // fills as many sheets as it needs.
  if(set.sheet!==null){
   const maps=[...new Set(set.rows.map(row=>row.m.map))];
   if(maps.length>1){const first=maps[0].image,per=sheetHolds(first.width,first.height);
    for(let i=0;i<maps.length;i+=per){const chunk=new Set(maps.slice(i,i+per));sets.push({...set,maps:[...chunk],rows:set.rows.filter(row=>chunk.has(row.m.map))});}
    continue;}
   const split=new Map();
   for(const row of set.rows){const k=row.m.uuid+'/'+(row.layout||geometryKey(row.g));if(!split.has(k))split.set(k,{...set,sheet:null,m:row.m,rows:[]});split.get(k).rows.push(row);}
   sets.push(...split.values());continue;
  }
  if(set.look===null){sets.push(set);continue;}
  const materials=[...new Set(set.rows.map(row=>row.m))];
  if(materials.length>1){materials.sort((a,b)=>a.id-b.id);set.materials=materials;sets.push(set);continue;}
  const split=new Map();
  for(const row of set.rows){const k=row.layout||geometryKey(row.g);if(!split.has(k))split.set(k,{...set,look:null,rows:[]});split.get(k).rows.push(row);}
  sets.push(...split.values());
 }
 const batched=[],changed=[],shown=[],frustum=new T.Frustum(),lastProjection=new T.Matrix4(),kindList=[],sheetList=[];
 let pass=0,space,reverse;
 const ancestors=new WeakMap(),commonMaterials=new WeakMap();
 function underRoot(parent,root,band){
  if(!parent||parent===band)return false;
  let record=ancestors.get(parent);
  if(record?.pass===pass&&record.root===root)return record.visible;
  const visible=parent.visible&&!parent.isLOD&&(!parent.isGroup||parent.renderOrder===0)&&(parent===root||underRoot(parent.parent,root,band));
  if(!record){record={};ancestors.set(parent,record);}
  record.pass=pass;record.root=root;record.visible=visible;return visible;
 }
 const stats={batches:0,sources:0,active:0,skipped:0,kinds:0,kindMaterials:0,apart:0,sheets:0,sheetPictures:0};
 // Each look's kind, with all its members in this call (lowest id first).
 const members=new Map();
 for(const set of sets)if(set.materials&&set.rows.length>1){let u=members.get(set.look);if(!u)members.set(set.look,u=new Set());for(const m of set.materials)u.add(m);}
 for(const [look,u] of members){const kind=kindFor(look,[...u].sort((a,b)=>a.id-b.id));if(!kindList.includes(kind))kindList.push(kind);}
 for(const set of sets){
  if(set.rows.length<2)continue;
  let kind=null,sheet=null;
  if(set.maps){
   // The sheet's members in id order (its copy takes the lowest's id), as three would draw them.
   const materials=[...new Set(set.rows.map(row=>row.m))].sort((a,b)=>a.id-b.id);
   sheet=createSheet(set.maps,canvas);sheet.material=sheetMaterial(materials[0],sheet.texture);set.sheetData=sheet;sheetList.push(sheet);
   const order=new Map(set.rows.map((row,i)=>[row,i]));
   set.rows.sort((a,b)=>a.m.id-b.m.id||order.get(a)-order.get(b));
  }
  if(set.materials){
   kind=kindsByLook.get(set.look);set.kind=kind;
   const order=new Map(set.rows.map((row,i)=>[row,i]));
   set.rows.sort((a,b)=>a.m.id-b.m.id||order.get(a)-order.get(b));
  }
  // A kind's geometries are one per geometry and material (each carries its material's texel).
  const shapes=new Map();
  const shapeOf=row=>{let byMaterial=shapes.get(row.g);if(!byMaterial)shapes.set(row.g,byMaterial=new Map());const k=kind?row.m:sheet?row.m.map:null;let shape=byMaterial.get(k);
   if(!shape){let native=row.g;if(compact&&native.attributes.position.count>12000){let small=compactShapes.get(native);if(!small){small=compactRenderGeometry(native,{scratch:compactScratch});compactShapes.set(native,small);}native=small;}if(row.layout)native=commonFixtureGeometry(native,row.m);byMaterial.set(k,shape={g:kind?texelGeometry(native,kind.index.get(row.m),kind.width):sheet?sheetGeometry(native,sheet.cells.get(row.m.map),sheet.W,sheet.H,sheet.texture.flipY):native});}return shape;};
  const shapeOfRow=new Map(set.rows.map(row=>[row,shapeOf(row)]));
  const unique=[...new Set(shapeOfRow.values())];
  const vertices=unique.reduce((sum,s)=>sum+s.g.attributes.position.count,0),indices=unique.reduce((sum,s)=>sum+(s.g.index?.count||0),0);
  const batch=new T.BatchedMesh(set.rows.length,vertices,indices,kind?kind.material:sheet?sheet.material:set.m);
  batch.name='Walk_feature_batch_'+(kind?'kind_'+kindBatches++:sheet?'sheet_'+sheetCount++:set.m.name);batch.renderOrder=set.order;
  batch.castShadow=set.casts;batch.receiveShadow=set.receives;batch.sortObjects=false;
  batch.perObjectFrustumCulled=false;batch.frustumCulled=false;batch.visible=false;
  batch.userData.noCollide=true;batch.matrixAutoUpdate=false;
  for(const shape of unique)shape.id=batch.addGeometry(shape.g);
  for(const row of set.rows){const g=row.g;
   if(!records.has(g))records.set(g,{g,index:g.index,indexVersion:g.index?.version,attributes:Object.entries(g.attributes).map(([name,a])=>[name,a,a.version])});
   row.id=batch.addInstance(shapeOfRow.get(row).id);row.record=records.get(g);row.matrix=new T.Matrix4();row.checked=false;row.usable=false;row.on=false;row.map=row.m.map;
   batch.setVisibleAt(row.id,false);
  }
  // World-space instance transforms; the scene and this batch have identity transforms.
  scene.add(batch);set.batch=batch;set.visible=[];set.previous=[];
  batched.push(set);stats.batches++;stats.sources+=set.rows.length;
  if(kind){stats.kinds++;stats.kindMaterials+=set.materials.length;}
  if(sheet){stats.sheets++;stats.sheetPictures+=set.maps.length;}
  await yieldWork();
 }
 // Each pass a kind member's material is checked once (every 60 passes its look is worked out again in full).
 const fit=new Map();
 const fits=(kind,m)=>{let f=fit.get(m);if(f?.pass===pass)return f.ok;if(!f)fit.set(m,f={});f.pass=pass;f.ok=m.visible&&compatibleMaterial(m)&&kind.fits(m,pass%60===0);return f.ok;};
 // A sheet member still drawn by its sheet this pass: shown, its picture the one copied (at its size), its values and
 // shader its copy's.
 // (each sheet keeps its own answers: one material may be in two sheets; every 60 passes the values are worked out again)
 const sheetFits=(sheet,row)=>{const m=row.m,M=sheet.material,t=row.map;let f=sheet.fit.get(m);
  if(f?.pass!==pass){if(!f)sheet.fit.set(m,f={});f.pass=pass;
   if(pass%60===0){valuesCache.delete(m);valuesCache.delete(M);}
   f.ok=m.visible&&compatibleMaterial(m)&&M.map===sheet.texture&&liveSame(m,M)&&valuesNow(m)===valuesNow(M)&&hookFlags(m)===hookFlags(M)&&programKey(m)===programKey(M);}
  if(!f.ok||m.map!==t||!canvasLike(t.image)||!plainPicture(t)||PICTURE.some(k=>t[k]!==sheet.texture[k]))return false;
  const cell=sheet.cells.get(t);return t.image.width===cell.w&&t.image.height===cell.h;};
 // A band shown in this pass (each part's own: a batch across bands holds parts of many).
 const bandShown=new Map();
 const shownBand=band=>{let b=bandShown.get(band);if(b?.pass===pass)return b.ok;if(!b)bandShown.set(band,b={});b.pass=pass;b.ok=band.visible&&band.renderOrder===0&&(band===scene||band.parent===scene);return b.ok;};
 function collect(camera){
  stats.skipped=stats.active=stats.apart=0;pass++;followFrame=renderer.info?.render?renderer.info.render.frame:--followFallback;
  // Each kind's texels and each sheet's pictures are brought up to date before a set of theirs is drawn, once a render
  // (kinds are shared with the lifts' batches): one whose sets are all off this pass waits until it is drawn (`lazy`).
  if(!lazy){for(const kind of kindList)followOnce(kind);for(const sheet of sheetList)followOnce(sheet);}
  scratch.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(pass===1||space!==camera.coordinateSystem||reverse!==camera.reversedDepth||!lastProjection.equals(scratch)){
   space=camera.coordinateSystem;reverse=camera.reversedDepth;
   lastProjection.copy(scratch);frustum.setFromProjectionMatrix(scratch,space,reverse);
  }
  const cull=cullMisses&&space===T.WebGLCoordinateSystem&&!camera.isArrayCamera;
  {
   for(const set of batched){
    const kind=set.kind,sheet=set.sheetData;
    if(set.band&&!shownBand(set.band))continue;
    if(kind)followOnce(kind);if(sheet)followOnce(sheet);
    if(kind?!kind.usable():!sheet&&!set.m.visible)continue;
    let checkedMaterial=false;
    const list=set.visible;list.length=0;
    for(const row of set.rows){
     const {o,g,root,band}=row;
     if(!set.band&&!shownBand(band))continue;
     if(skip?.(root,o)){if(hide&&o.visible){o.visible=false;changed.push(o);}continue;}
     // The view guard can exclude an entire installation. Check its root before testing each part.
     if(!root.visible||!o.visible||!o.layers.test(camera.layers)||!plain(o,large?.has(o))||o.geometry!==g||o.material!==row.m||o.renderOrder!==set.order||
        !across&&(o.receiveShadow!==set.receives||o.castShadow!==set.casts)||root.parent!==band)continue;
     if(o!==root&&!underRoot(o.parent,root,band))continue;
     if(o.frustumCulled&&!frustum.intersectsObject(o)){
      // Only leaves have passed plain(). Keep the change in the same try/finally
      // as a submitted batch, even if a set has no members in view.
      if(cull){o.visible=false;changed.push(o);}
      continue;
     }
     if(kind){if(!fits(kind,row.m)){stats.apart++;continue;}}
     else if(sheet){if(!sheetFits(sheet,row)){stats.apart++;continue;}}
     else if(!checkedMaterial){if(!compatibleMaterial(set.m))break;checkedMaterial=true;}
     if(row.layout){let c=commonMaterials.get(row.m);if(c?.pass!==pass){c={pass,ok:fixtureMaterialOk(row.m)};commonMaterials.set(row.m,c);}if(!c.ok||!!row.m.vertexColors!==!row.layout.endsWith('0'))continue;}
     const record=row.record;
     if(record.pass!==pass){record.pass=pass;record.valid=unchanged(record);}
     if(!record.valid)continue;
     if(!row.checked||!row.matrix.equals(o.matrixWorld)){
      row.matrix.copy(o.matrixWorld);row.checked=true;row.usable=batchableMatrix(row.matrix);
      if(row.usable)set.batch.setMatrixAt(row.id,row.matrix);
     }
     if(row.usable&&covered?.(camera,scene,g,row.m,o,null)){
      // No proxy remains here if it was the last visible instance of this set.
      // Restore the original immediately after the main pass, also on failure.
      o.visible=false;changed.push(o);continue;
     }
     if(row.usable)list.push(row);
    }
    if(list.length<2)continue;
    for(const row of list){
     row.o.visible=false;changed.push(row.o);row.pass=pass;
     if(!row.on){set.batch.setVisibleAt(row.id,true);row.on=true;}
    }
    for(const row of set.previous){
     if(row.pass!==pass){set.batch.setVisibleAt(row.id,false);row.on=false;}
    }
    // Keep the last submitted list, including when a later frame leaves this batch idle.
    set.visible=set.previous;set.previous=list;
    set.batch.visible=true;shown.push(set.batch);stats.active++;stats.skipped+=list.length-1;
   }
  }
 }
 let mainCamera=null;
 const before=scene.onBeforeRender;
 scene.onBeforeRender=function(r,s,cam,target){
  before.apply(this,arguments);
  if(cam===mainCamera&&isMainTarget(r,target))collect(cam);
 };
 return {stats,kinds:kindList,sheets:sheetList,enabled:true,around(view,draw){
  if(!this.enabled||renderer.shadowMap.enabled||renderer.xr?.isPresenting||scene.overrideMaterial||!scene.matrixWorld.equals(identity)||!view.layers.isEnabled(0))return draw();
  mainCamera=view;
  try{return draw();}finally{
   mainCamera=null;for(const o of changed)o.visible=true;changed.length=0;
   for(const batch of shown)batch.visible=false;shown.length=0;
  }
 }};
}
