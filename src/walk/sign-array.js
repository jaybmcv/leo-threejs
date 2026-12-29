import {inkScale} from '../album.js';
import {plateLines} from './bridge-paint.js';
import * as T from 'three';
import {buildInTurns} from '../v2/yield-to-page.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {compactRenderGeometry} from '../v2/facade.js';

// The wayfinding signs (283, each its own 512×128 picture; src/v2/signs.js, prepared) draw from one texture array, as one
// mesh for the single-faced (double-sided) signs and one for the two-faced ones, for the whole ship: triangles in band
// order, one draw per unbroken run of shown bands, as src/v2/phone-bands.js does. The open atrium drew about 80 of them,
// each about 5 µs of a desktop's main thread. The originals stay in the scene, hidden (the Go-to fixture counts the 283
// placements). The array's layers take the signs' own size: 512×128 on a desktop, 256×64 in the phone ship's payload
// (about 100 and 24 MB with mipmaps). A sign of another size keeps its own draw. `maxLayers` is the GPU's
// MAX_ARRAY_TEXTURE_LAYERS. Returns {root, update, proof}, or null; call update() after showBands.
export function mergeWayfindingSigns(bands,options={},turn=null){
 return buildInTurns(signLayers(bands,options),turn);
}
function bandOrder(a,b){
 const x=a.band.userData,y=b.band.userData;
 return x.band-y.band||(x.top??x.band)-(y.top??y.band);
}
// Use an exact fractional tag with either sign of the layer index.
// Open routes include frame hatches. Behind a threshold the room's
// liner spans those apertures, but the structural joints continue.
function stockTag(e){
 // Flush stock is bonded. Draw the same joints without the bolt heads.
 if(e.platePrint==='bonded')return .9375;
 if(e.platePrint)return e.lining ? .875 : .75;
 return e.printed ? .5 : 0;
}
// Only a run with a deck receiver needs plate coordinates. Sign
// positions in these merged runs have already been baked to world space.
function deckRegistration(material){
 const before=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'-registered';
 material.onBeforeCompile=function(shader,renderer){
  before.call(this,shader,renderer);
  const varying='varying highp vec2 vPlatePosition;\n';
  shader.vertexShader=varying+shader.vertexShader.replace(
   '#include <uv_vertex>',`#include <uv_vertex>
    // On a level deck the walkable face is 6 mm above its frame.
    // Resolve the lifted ink on the same camera ray as that face or
    // the joint steps sideways at each change of surface height.
    float plateY=floor((position.y-.30)*.25+.5)*4.+.306;
    float down=cameraPosition.y-position.y;
    float drop=down>.001?(position.y-plateY)/down:0.;
    vPlatePosition=position.xz+drop*(position.xz-cameraPosition.xz);`);
  shader.uniforms.inkScale=inkScale;
  shader.fragmentShader=varying+'uniform float inkScale;\n'+plateLines+shader.fragmentShader.replace(
   '#include <colorspace_fragment>',`
    if(vSignLayer.y>.625)gl_FragColor.rgb=deckPlates(gl_FragColor.rgb,
      vPlatePosition,1.36*inkScale,cameraPosition.xz,vSignLayer.y<.8125,vSignLayer.y<.90625);
    #include <colorspace_fragment>`);
 };
 material.onBeforeCompile.keepsGeometry=true;
 material.needsUpdate=true;
}
function* signLayers(bands,{maxLayers=256,cases=[],latePrint=false}){
 const found=[];
 for(const band of bands)band.traverse(o=>{
  if(!o.isMesh||!/^V2_wayfinding/.test(o.name)||!o.visible||Array.isArray(o.material))return;
  const image=o.material.map?.image;if(!image?.width||!image.height||image.complete===false)return;
  const readBack=latePrint&&o.name==='V2_wayfinding'&&o.material.side===T.DoubleSide;
  found.push({o,band,readBack,map:o.material.map,side:o.material.side,size:image.width+'x'+image.height});
 });
 const sizes=new Map();for(const e of found)sizes.set(e.size,(sizes.get(e.size)||0)+1);
 const common=[...sizes].sort((a,b)=>b[1]-a[1])[0]?.[0],entries=found.filter(e=>e.size===common);
 if(entries.length<2)return null;
 for(const e of entries)e.o.updateWorldMatrix(true,false);
 const signCount=entries.length;
 // The linings are in world coordinates. They borrow one array layer
 // and the existing stop lists so entire levels leave together.
 entries.push(...cases);
 entries.sort(bandOrder);
 // An array holds at most `maxLayers` pictures (WebGL2 promises 256; the ship has 283 signs), so the signs fill as many
 // arrays as they need, each with its own meshes.
 const [w,h]=common.split('x').map(Number),index=new Map();for(const e of entries)if(!index.has(e.map))index.set(e.map,index.size);
 const backs=new Map();
 for(const e of entries)if(e.readBack)backs.set(e.map,0);
 const arrays=yield* uploadSheets(w,h,index,maxLayers,8,backs),chunks=arrays.length;
 // The 1×1 map only turns on three's map UVs; the array is sampled in its place.
 const uvOnly=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);uvOnly.needsUpdate=true;
 const material=(side,array,extra)=>{const m=new T.MeshBasicMaterial({name:'V2_wayfinding_array',map:uvOnly,side});
  const boards=latePrint&&side===T.DoubleSide;
  m.onBeforeCompile=shader=>{shader.uniforms.signArray={value:array};
   if(extra)shader.uniforms.roomPages=extra;
   // The integer identifies a page. A half-step tags artwork whose
   // inks are already screen colours. Three quarters retains the
   // deck print through a cast. Decode once per vertex so the
   // texture lookup always uses the same whole layer as before.
   const vary='varying vec2 vSignLayer;\n';
   shader.vertexShader='attribute float signLayer;\n'+vary+shader.vertexShader
    .replace('#include <uv_vertex>','#include <uv_vertex>\n\tvSignLayer=vec2(floor(signLayer),fract(signLayer));');
   const room=extra?'uniform highp sampler2DArray roomPages;\n':'';
   const uv=boards
    ? 'vec2(!gl_FrontFacing && vSignLayer.y>0. && vSignLayer.y<.25 ? 8.*vSignLayer.y-vMapUv.x : vMapUv.x, vMapUv.y)'
    : 'vMapUv';
   const lookup='texture(signArray,vec3('+uv+',vSignLayer.x))';
   const texel=extra?'(vSignLayer.x<0.?texture(roomPages,vec3(vMapUv,-1.-vSignLayer.x)):'+lookup+')':lookup;
   shader.fragmentShader=room+'uniform highp sampler2DArray signArray;\n'+vary+shader.fragmentShader
    .replace('#include <map_fragment>','diffuseColor*='+texel+';')
    .replace('#include <tonemapping_fragment>','if(vSignLayer.y < .25){\n#include <tonemapping_fragment>\n}');
  };
  m.onBeforeCompile.keepsGeometry=true;// a varying and a texture lookup only (src/v2/shader-hooks.js)
  m.customProgramCacheKey=()=>(extra?'v2-room-array':'v2-wayfinding-array')+(boards?'-boards':'');return m;};
 const root=new T.Group();root.name='V2_wayfinding_array';root.userData={noCollide:true,renderOnly:true};root.matrixAutoUpdate=false;
 let target=null;
 const merges=[],proof={signs:signCount,thresholds:cases.reduce((s,c)=>s+c.doors.length,0),layers:index.size,arrays:chunks,meshes:0,size:[w,h]};
 for(const side of new Set(entries.map(e=>e.side)))for(let c=0;c<chunks;c++){
  const parts=[],runs=[];let io=0,plates=false;
  for(const e of entries){
   const i=index.get(e.map);if(e.side!==side||Math.floor(i/maxLayers)!==c)continue;
   const g=compactRenderGeometry(e.o.geometry);g.applyMatrix4(e.o.matrixWorld);
   if(cases.length||latePrint)g.deleteAttribute('normal'); // opaque enamel and sign ink are unlit
   // Keep the mount at 1.878 m. Its enamel face stands 25 mm proud
   // of the mount, 3 mm clear of the +X uprights. Bake the relief
   // into the array copy so the view clip sees the true bounds.
   const mount=e.o.userData?.desktopTransitMount??e.o.parent?.userData?.desktopTransitMount;
   if(mount?.startsWith('forward_stairs_'))g.translate(.025,0,0);
   if(e.platePrint)plates=true;
   // A reverse print uses the gap below .25, still on the same
   // whole layer. Only the single planes have an ink centre to turn.
   const layer=i%maxLayers+(e.readBack?backs.get(e.map):stockTag(e));
   g.setAttribute('signLayer',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(layer),1));
   const count=g.index.count,last=runs.at(-1);if(last&&last.band===e.band)last.count+=count;else runs.push({band:e.band,start:io,count});io+=count;parts.push(g);
   // A placement group holding only this sign then draws nothing: hide it too, so three's scene walk skips it.
   e.o.visible=false;if(e.o.parent!==e.band&&e.o.parent?.children.length===1)e.o.parent.visible=false;
  }
  if(!parts.length)continue;
  const geometry=mergeGeometries(parts);parts.forEach(g=>g.dispose());if(!geometry)continue;
  const extra=latePrint&&!target&&side===T.DoubleSide?{value:arrays[c]}:null;
  const mesh=new T.Mesh(geometry,[material(side,arrays[c],extra)]);mesh.name='V2_wayfinding_array_'+(side===T.DoubleSide?'double':'front')+(c?'_'+c:'');
  if(plates)deckRegistration(mesh.material[0]);
  mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;mesh.userData={noCollide:true,renderOnly:true};root.add(mesh);
  const run={mesh,runs,extra};
  if(extra)target=run;
  merges.push(run);proof.meshes++;
 }
 root.updateMatrixWorld(true);
 let last='';
 const update=()=>{
  let key='';for(const {runs} of merges)for(const r of runs)key+=r.band.visible?'1':'0';if(key===last)return;last=key;
  for(const {mesh,runs} of merges){const groups=mesh.geometry.groups;groups.length=0;
   for(const r of runs){if(!r.band.visible)continue;const g=groups.at(-1);if(g&&g.start+g.count===r.start)g.count+=r.count;else groups.push({start:r.start,count:r.count,materialIndex:0});}
   mesh.visible=groups.length>0;}
 };
 update();
 // The actual array is a shader uniform. The ordinary material only
 // exposes a 1 px map, so hand the upload queue the pages themselves.
 function* addPrint(pieces){
  if(yield* attachPictures(pieces,target,proof,arrays,maxLayers)){
   target=null;
   last='';
   update();
   // The new receiver and the removal of its old render run are
   // one handoff. Keep the old instances if the upload cannot fit.
   for(const e of pieces)e.onPrint?.();
  }
 }
 return {root,update,proof,atlases:arrays,addPrint:target?addPrint:null};
}

// The core signs in v2/signs.js put the lettering near one end of
// a navy board. Flipping the whole picture hides the text behind the
// shaft post. Turn only the lettering around its centre, keeping both
// faces on the same physical end. The spare margin clamps to navy.
function boardCentre(bytes,w,h){
 let left=w,right=-1;
 for(let i=0;i<w*h;i++){
  if(bytes[4*i]<128)continue;
  const x=i%w;
  if(x<left)left=x;
  if(x>right)right=x;
 }
 return (left+right+1)/(8*w);
}
function* uploadSheets(w,h,index,maxLayers,stride=8,backs){
 const chunks=Math.ceil(index.size/maxLayers),arrays=[],canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const context=canvas.getContext('2d',{willReadFrequently:true});
 for(let c=0;c<chunks;c++){
  const depth=Math.min(maxLayers,index.size-c*maxLayers),data=new Uint8Array(w*h*4*depth);
  for(const [map,i] of index){if(Math.floor(i/maxLayers)!==c)continue;const layer=i%maxLayers;
   context.clearRect(0,0,w,h);context.drawImage(map.image,0,0,w,h);const px=context.getImageData(0,0,w,h).data;
   if(backs?.has(map))backs.set(map,boardCentre(px,w,h));
   // A picture's top row sits at v=1 (three flips images); an array's first row is v=0, so rows go in bottom first.
   for(let y=0;y<h;y++)data.set(px.subarray((h-1-y)*w*4,(h-y)*w*4),(layer*h+y)*w*4);
   if(layer%stride===stride-1)yield;
  }
  const array=new T.DataArrayTexture(data,w,h,depth);array.colorSpace=T.SRGBColorSpace;array.generateMipmaps=true;
  array.minFilter=T.LinearMipmapLinearFilter;array.magFilter=T.LinearFilter;array.needsUpdate=true;
  // On the GPU it needs no copy in the page.
  array.onUpdate=()=>{array.image.data=null;};arrays.push(array);
 }
 return arrays;
}

// Only the final phone copy owns these buffers outright. The first set of
// signs must survive its first upload so attachPictures can still read it.
// Once the merge has finished, band changes only read group offsets and
// counts. As in phone-memory.js, keep the bounds before releasing CPU data.
function uploaded(){this.array=null;}
function* releaseOnUpload(geometry){
 // The packed position buffer is private until the last turn.
 // Take bounds over the actual coordinates, including the native
 // signs, without scanning every deck in one frame.
 const xyz=geometry.attributes.position.array,step=3*4096;
 const bounds=new T.Box3(),part=new T.Box3();
 for(let i=0;i<xyz.length;i+=step){
  bounds.union(part.setFromArray(xyz.subarray(i,i+step)));
  yield;
 }
 geometry.boundingBox=bounds;
 geometry.boundingSphere=geometry.boundingBox.getBoundingSphere(new T.Sphere());
 geometry.index.onUpload(uploaded);
 for(const a of Object.values(geometry.attributes))a.onUpload(uploaded);
}

// On phones all the additional room prints are double sided. Their pages
// use a second sampler on the same material. No empty pages to upload on
// boarding, no second set of native signs and no permanent extra draw.
// Negative layer numbers select this sampler. The half step still marks
// stock already printed to screen colour.
function* attachPictures(pieces,target,proof,atlases,maxLayers){
 if(!target||!pieces.length)return false;
 const index=new Map(),[w,h]=proof.size;
 for(const e of pieces){
  if(e.side!==T.DoubleSide||e.doors.length)throw Error('Only fixed phone prints may arrive late');
  if(!index.has(e.map))index.set(e.map,index.size);
 }
 if(index.size>maxLayers)throw Error('Too many late sign layers');
 const [atlas]=yield* uploadSheets(w,h,index,maxLayers,4);
 const {mesh,runs,extra}=target;
 const base=mesh.geometry,order=runs.map(r=>({...r,source:base.index.array,shift:0}));
 // Most enamel arrives in world space. The service bays repeat
 // identical sheets at separate origins. Place these as we copy
 // into the final array, without a geometry per sheet per room.
 const vertices=pieces.reduce((n,e)=>n+e.o.geometry.attributes.position.count,base.attributes.position.count);
 const indices=pieces.reduce((n,e)=>n+e.o.geometry.index.count,base.index.count);
 const geometry=new T.BufferGeometry();
 for(const name of ['position','uv','signLayer']){
  const attr=base.attributes[name],values=new Float32Array(vertices*attr.itemSize);
  if(attr.normalized){
   for(let i=0;i<attr.count;i++)for(let k=0;k<attr.itemSize;k++)values[i*attr.itemSize+k]=attr.getComponent(i,k);
  }else values.set(attr.array);
  geometry.setAttribute(name,new T.BufferAttribute(values,attr.itemSize));
 }
 const identity=new T.Matrix4();
 let offset=base.attributes.position.count;
 for(const [i,e] of pieces.entries()){
  const g=e.o.geometry,v=g.attributes.position;
  if(!e.o.matrixWorld.equals(identity))throw Error('Expected room coordinates in world space');
  const dst=geometry.attributes.position.array;
  if(e.printOrigin){
   const [x,y,z]=e.printOrigin,src=v.array;
   for(let j=0,k=offset*3;j<src.length;j+=3,k+=3){
    dst[k]=src[j]+x;
    dst[k+1]=src[j+1]+y;
    dst[k+2]=src[j+2]+z;
   }
  }else dst.set(v.array,offset*3);
  geometry.attributes.uv.array.set(g.attributes.uv.array,offset*2);
  const layer=-1-index.get(e.map)+stockTag(e);
  geometry.attributes.signLayer.array.fill(layer,offset,offset+v.count);
  order.push({band:e.band,start:0,count:g.index.count,source:g.index.array,shift:offset});
  offset+=v.count;
  if(i%5===4)yield;
 }
 // Regroup only the index. A deck may have left view in the meantime.
 order.sort(bandOrder);
 const packed=vertices>65535?new Uint32Array(indices):new Uint16Array(indices);
 const next=[];
 // The bays have many small sheets. Yield by the total number of
 // shifted indices so a hundred small sheets cannot consume the
 // rest of the frame. The caller sets the time budget per turn.
 let cursor=0,budget=4096;
 for(const {band,source,shift,start,count} of order){
  const last=next.at(-1);
  if(last?.band===band)last.count+=count;
  else next.push({band,start:cursor,count});
  if(shift===0){
   packed.set(source.subarray(start,start+count),cursor);
   cursor+=count;
  }else{
   for(let i=0;i<count;){
    const end=Math.min(count,i+budget);
    budget-=end-i;
    for(;i<end;i++)packed[cursor++]=source[i]+shift;
    if(!budget){budget=4096;yield;}
   }
  }
 }
 geometry.setIndex(new T.BufferAttribute(packed,1));
 yield* releaseOnUpload(geometry);
 extra.value=atlas;
 atlases.push(atlas);
 proof.layers+=index.size;
 proof.arrays++;
 target.runs=next;
 mesh.geometry=geometry;
 // Do not compile the floor print on a phone before the player can
 // move. Register it once, when its first receiver actually arrives.
 if(pieces.some(e=>e.platePrint))deckRegistration(mesh.material[0]);
 base.dispose();
 return true;
}
