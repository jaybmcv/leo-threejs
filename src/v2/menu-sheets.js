import * as T from 'three';
import {compactRenderGeometry} from './facade.js';
import {PICTURE,plainPicture,sheetMaterial,sheetValues} from './feature-batches.js';
import {WINTER_PLAZA_SUFFIX} from './winter-rink-layout.js';

// The deck menus (src/v2/phase4-fitout.js: a deck's room signs, 32 to an atlas, and its lifeboat labels) are pictures
// 1024 px wide, a 128 px row a sign, each atlas on a material of its own that is otherwise the same as every other's.
// So the deck merges (src/v2/phone-bands.js) drew each atlas's signs on their own: 14 draws at the busiest atrium views.
// Here the atlases share sheets before the merge: each is copied on the GPU (no canvas holds the sheet) into a column of a
// sheet, its signs' uv read its place there, and its signs take the sheet's material.
// - Each atlas stands where its own pixels pair up in the sheet's mip levels as in its own: columns 1024 wide side by
//   side, atlases stacked from the bottom at whole rows (128 px). Above a column's last atlas, its top row is drawn on to
//   the sheet's top, so a sign at an atlas's top edge reads that edge, as its own clamped picture did; the edges where
//   atlases meet are their backgrounds' own.
// - Which atlases: only those of the decks listed (MENU_DECKS: the ones drawn together at the busy views); the others
//   upload only when their decks show, as before. Every page that builds the walk (the walk, the owner bake, the carry)
//   makes the same sheets: the atlases are packed in their names' order, and one whose picture fails to load is left out.
// - The sheet's material is an exact copy of its first atlas's (feature-batches.js sheetMaterial: its values, its hooks,
//   a material id of its own), named P4_menu_deck_sheet_<n> (other modules find the menus by that prefix), with the
//   winter plaza's suffix kept at its end for the winter copies, which form sheets of their own (winter-rink.js hides
//   them by name).
// - An atlas's own picture is released from the GPU once every sign drawing it reads the sheet.
// `renderer.copyTextureToTexture` does the copies; `yieldTo` (optional) is awaited between them.
export const MENU_ROW=128,MENU_WIDTH=1024;
export const MENU_DECKS=new Set([6,7,8,9,10,11,12,13,14,15,16,17,18,19]);
const MENU=/^P4_menu_deck_(\d+)_/;
const winter=m=>m.name.endsWith(WINTER_PLAZA_SUFFIX);
const hookIds=new WeakMap();let hookNext=0;
const hookOf=m=>m.onBeforeCompile===T.Material.prototype.onBeforeCompile?'':'h'+(hookIds.get(m.onBeforeCompile)??(hookIds.set(m.onBeforeCompile,hookNext++),hookNext-1));
// What the atlases of one sheet share: the material but its picture and name, the picture's settings, the winter mark.
const groupOf=m=>[sheetValues(m),hookOf(m),m.customProgramCacheKey===T.Material.prototype.customProgramCacheKey?'':m.customProgramCacheKey(),PICTURE.map(k=>m.map[k]).join(','),winter(m)?'w':''].join('#');
const loaded=img=>!!img&&(img.complete===undefined||img.complete)&&(img.naturalWidth??img.width)>0;

/** The menu atlas a mesh draws, or null when it cannot join a sheet. */
export function menuAtlas(o,decks=MENU_DECKS){
 const m=o.material,t=m?.map,g=o.geometry,uv=g?.attributes.uv;
 if(!o.isMesh||o.isInstancedMesh||o.isBatchedMesh||Array.isArray(m)||!MENU.test(m.name||'')||!decks.has(Number(MENU.exec(m.name)[1])))return null;
 if(!t||!t.isTexture||t.isVideoTexture||t.isCompressedTexture||t.isDataTexture||!plainPicture(t)||!t.flipY||m.transparent||m.emissiveMap&&m.emissiveMap!==t)return null;
 if(Object.entries(m).some(([k,v])=>v?.isTexture&&k!=='map'&&k!=='emissiveMap'))return null;
 const w=t.image?.width,h=t.image?.height;if(w!==MENU_WIDTH||!h||h%MENU_ROW||!uv||uv.itemSize!==2||uv.isInterleavedBufferAttribute)return null;
 return t;
}
/** Sheets for atlas heights (in their order): first fit by height, tallest first, into columns `size` high, `size` wide.
 * Returns [{W, H, cells:[{i, x, y}]}] (i: index in `heights`; x, y from the sheet's bottom left), sheets of one atlas left out. */
export function packMenus(heights,size=4096){
 const order=heights.map((h,i)=>i).filter(i=>heights[i]<=size).sort((a,b)=>heights[b]-heights[a]||a-b),columns=[];
 for(const i of order){let c=columns.find(c=>c.top+heights[i]<=size);if(!c)columns.push(c={top:0,cells:[]});c.cells.push({i,y:c.top});c.top+=heights[i];}
 const per=Math.max(1,Math.floor(size/MENU_WIDTH)),sheets=[];
 for(let s=0;s<columns.length;s+=per){const cols=columns.slice(s,s+per),cells=cols.flatMap((c,k)=>c.cells.map(e=>({...e,x:k*MENU_WIDTH})));
  if(cells.length<2)continue;sheets.push({W:cols.length*MENU_WIDTH,H:Math.max(...cols.map(c=>c.top)),cells,tops:cols.map(c=>c.top)});}
 return sheets;
}
/** uv of a picture's own (u, v) at (x, y) of a W x H sheet (a flipped picture's v counts from its bottom, as three uploads it). */
export const sheetUv=(u,v,{x,y,w,h},W,H)=>[(x+u*w)/W,(y+v*h)/H];
// A geometry of the sign's own to remap: the prepared merges index vertex pools other meshes share (as the deck merge does,
// only the vertices it draws are copied, phone-bands.js); one with arrays of its own gets its own uv. It keeps the
// source's userData (the menus' prepared ranges, which phase4-culling reads).
function ownUv(g){
 let own;
 if(g.index&&g.attributes.position.count>g.index.count)own=compactRenderGeometry(g);
 else{own=new T.BufferGeometry();for(const [k,a] of Object.entries(g.attributes))own.setAttribute(k,k==='uv'?a.clone():a);if(g.index)own.setIndex(g.index);
  for(const x of g.groups)own.addGroup(x.start,x.count,x.materialIndex);own.setDrawRange(g.drawRange.start,g.drawRange.count);own.boundingBox=g.boundingBox?.clone()??null;own.boundingSphere=g.boundingSphere?.clone()??null;}
 own.name=g.name;own.userData=g.userData;return own;
}

export async function shareMenuSheets(bands,renderer,{size=4096,decks=MENU_DECKS,yieldTo=null,canvas=null}={}){
 const meshes=[],users=new Map();
 for(const band of bands)band.traverse(o=>{if(!o.isMesh)return;for(const m of [].concat(o.material))if(m?.map)users.set(m.map,(users.get(m.map)||0)+1);const t=menuAtlas(o,decks);if(t)meshes.push({o,t});});
 if(meshes.length<2)return null;
 // Pictures still loading are waited for; one that fails stays out (and keeps its own material).
 await Promise.all([...new Set(meshes.map(e=>e.t))].map(t=>t.image.decode?.().catch(()=>{})));
 const entries=meshes.filter(e=>loaded(e.t.image)).map(e=>({...e,k:groupOf(e.o.material)}));
 // Sheets are made a group at a time (materials the same but their pictures and names; the winter copies apart), in the
 // order of their first names, each group's atlases in their first names' order.
 // A geometry drawn with two pictures, or in two groups, cannot read two places: its meshes keep their own.
 const owner=new Map();for(const e of entries){const key=e.k+'#'+e.t.uuid,p=owner.get(e.o.geometry);owner.set(e.o.geometry,p===undefined||p===key?key:null);}
 const groups=new Map();
 for(const e of entries){if(owner.get(e.o.geometry)!==e.k+'#'+e.t.uuid)continue;let g=groups.get(e.k);if(!g)groups.set(e.k,g={maps:[],first:new Map(),members:[]});
  g.members.push(e);const f=g.first.get(e.t);if(!f)g.maps.push(e.t);if(!f||e.o.material.name<f.name)g.first.set(e.t,e.o.material);}
 const name=(g,t)=>g.first.get(t).name,made=[],swapped=new Map(),moved=new Map();let n=0;
 for(const g of groups.values())g.maps.sort((a,b)=>name(g,a)<name(g,b)?-1:name(g,a)>name(g,b)?1:0);
 for(const g of [...groups.values()].sort((a,b)=>name(a,a.maps[0])<name(b,b.maps[0])?-1:1)){
  for(const plan of packMenus(g.maps.map(t=>t.image.height),size)){
   const first=g.first.get(g.maps[plan.cells.reduce((a,c)=>Math.min(a,c.i),Infinity)]),own=first.map;
   const texture=new T.DataTexture(null,plan.W,plan.H);
   for(const k of PICTURE)texture[k]=own[k];
   // Its storage is made on the GPU with nothing in it (dataReady off: three allocates, transfers nothing).
   texture.name='Walk_menu_sheet';texture.userData.sheet=true;texture.mipmapsAutoUpdate=false;texture.source.dataReady=false;texture.needsUpdate=true;
   renderer.initTexture(texture);
   const cells=new Map();
   for(const c of plan.cells){const t=g.maps[c.i];cells.set(t,{x:c.x,y:c.y,w:t.image.width,h:t.image.height});}
   // What goes in, in order: each atlas at its place, then above each column's last atlas that atlas's top row drawn on
   // to the sheet's top. The last copy makes the sheet's mip levels (three makes them after a copy only while
   // mipmapsAutoUpdate is on).
   const jobs=[...cells].map(([t,c])=>({image:()=>t.image,x:c.x,y:c.y}));
   plan.tops.forEach((top,k)=>{if(top>=plan.H)return;const x=k*MENU_WIDTH,below=[...cells].filter(([,c])=>c.x===x).sort((a,b)=>b[1].y-a[1].y)[0][0].image,h=plan.H-top;
    jobs.push({image:()=>{const cv=(canvas||((w,h)=>{const e=document.createElement('canvas');e.width=w;e.height=h;return e;}))(MENU_WIDTH,h);cv.getContext('2d').drawImage(below,0,0,MENU_WIDTH,1,0,0,MENU_WIDTH,h);return cv;},x,y:top});});
   for(let j=0;j<jobs.length;j++){texture.mipmapsAutoUpdate=j===jobs.length-1;
    renderer.copyTextureToTexture(new T.Texture(jobs[j].image()),texture,null,new T.Vector2(jobs[j].x,jobs[j].y));if(yieldTo)await yieldTo();}
   // Back as it was when its storage was made: three's texture key holds this flag, and a key that changed would make
   // any later upload (needsUpdate, a new filter) start the sheet again, empty.
   texture.mipmapsAutoUpdate=false;
   const material=sheetMaterial(first,texture);material.name='P4_menu_deck_sheet_'+n+++(winter(first)?WINTER_PLAZA_SUFFIX:'');
   let signs=0;
   for(const {o,t} of g.members){const c=cells.get(t);if(!c)continue;
    let own=moved.get(o.geometry);
    if(!own){own=ownUv(o.geometry);moved.set(o.geometry,own);const uv=own.attributes.uv;
     for(let i=0;i<uv.count;i++){const [u,v]=sheetUv(uv.getX(i),uv.getY(i),c,plan.W,plan.H);uv.setXY(i,u,v);}}
    o.geometry=own;o.material=material;signs++;swapped.set(t,(swapped.get(t)||0)+1);}
   made.push({name:material.name,size:[plan.W,plan.H],atlases:cells.size,signs});
  }
 }
 // An atlas none of the bands draws any more is let go on the GPU (its picture stays, should anything draw it again).
 let released=0;for(const [t,k] of swapped)if(k===users.get(t)){t.dispose();released++;}
 return made.length?{sheets:made.length,atlases:made.reduce((a,s)=>a+s.atlases,0),signs:made.reduce((a,s)=>a+s.signs,0),released,made}:null;
}
