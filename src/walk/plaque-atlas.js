import * as T from 'three';
import {createSheet,sheetGeometry,sheetHolds,sheetLook,sheetMaterial} from '../v2/feature-batches.js';

// The deck plaques by the lift landings (signs.js) have a picture each, so each deck's plaques drew on their own: the open
// atrium shows fifteen decks, 15 draws. Here they share one sheet, copied cell by cell from their own pictures, which
// stay to be painted again once the brand fonts are in (each repaint is copied over), so main's per-band merge and
// src/v2/phone-bands.js draw every deck's plaques at once. Desktops only: a phone's pictures shrink to a size limit
// (src/v2/phone-memory.js), which would blur a whole sheet. Call before the per-band merge. Returns a proof or null.
const CELL_W=256,CELL_H=320,COLUMNS=8;
export function sharePlaques(group){
 const meshes=[];group.traverse(o=>{const image=o.material?.map?.image;if(o.isMesh&&o.material.name==='Walk_deck_plaque'&&image?.width===CELL_W&&image.height===CELL_H)meshes.push(o);});
 const pictures=[...new Set(meshes.map(o=>o.material.map))];if(pictures.length<2)return null;
 const canvas=document.createElement('canvas');canvas.width=Math.min(pictures.length,COLUMNS)*CELL_W;canvas.height=Math.ceil(pictures.length/COLUMNS)*CELL_H;
 const c=canvas.getContext('2d'),sheet=new T.CanvasTexture(canvas);sheet.colorSpace=pictures[0].colorSpace;sheet.anisotropy=pictures[0].anisotropy;
 const material=meshes[0].material.clone();material.map=sheet;
 const cell=new Map(pictures.map((p,i)=>[p,[i%COLUMNS*CELL_W,Math.floor(i/COLUMNS)*CELL_H]]));
 const copy=p=>{const [x,y]=cell.get(p);c.clearRect(x,y,CELL_W,CELL_H);c.drawImage(p.image,x,y);sheet.needsUpdate=true;};
 // A plaque's own picture is no longer drawn: its repaint (signs.js sets needsUpdate) is copied into the sheet instead.
 for(const p of pictures){copy(p);Object.defineProperty(p,'needsUpdate',{configurable:true,set(v){if(v)copy(p);}});}
 const moved=new Set();
 for(const o of meshes){const g=o.geometry,[x,y]=cell.get(o.material.map),uv=g.attributes.uv;
  if(!moved.has(g)){moved.add(g);for(let i=0;i<uv.count;i++)uv.setXY(i,(x+uv.getX(i)*CELL_W)/canvas.width,1-(y+(1-uv.getY(i))*CELL_H)/canvas.height);uv.needsUpdate=true;}
  o.material=material;}
 return {pictures:pictures.length,plaques:meshes.length,size:[canvas.width,canvas.height]};
}

// The other lift signs' small pictures (signs.js: a canvas each, on materials otherwise the same, such as the six 256x96
// labels on Deck 16) share sheets the same way, with part 1's cells (src/v2/feature-batches.js sheetLook and createSheet:
// a power of two a side, the picture 16 px in, its edges drawn out), so main's per-band merge and the deck merge draw
// them at once. A sign reads its own cell through a geometry of its own (a copy sharing all but its uv: the public
// walk's signs may share one plane). A picture's repaint (signs.js sets needsUpdate once the fonts are in) is copied
// into its cell. Desktops only, after sharePlaques (its sheet is one picture, left as it is). Returns a proof or null.
export function shareSignPictures(group,{canvas}={}){
 const groups=new Map(),users=new Map();
 group.traverse(o=>{if(!o.isMesh)return;for(const m of [].concat(o.material))if(m?.map)users.set(m.map,(users.get(m.map)||0)+1);
  if(o.name!=='Walk_sign'||o.children.length||Array.isArray(o.material))return;const key=sheetLook(o.material,o.geometry);if(!key)return;
  let g=groups.get(key);if(!g)groups.set(key,g=[]);g.push(o);});
 const make=canvas||((w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;});
 const own=Object.getOwnPropertyDescriptor(T.Texture.prototype,'needsUpdate');
 let sheets=0,pictures=0,signs=0;
 for(const all of groups.values()){
  // Only a picture every sign of which joins: one still drawn on its own, or in another group, keeps it all.
  const joined=new Map();for(const o of all)joined.set(o.material.map,(joined.get(o.material.map)||0)+1);
  const list=all.filter(o=>joined.get(o.material.map)===users.get(o.material.map)),maps=[...new Set(list.map(o=>o.material.map))];
  // As many pictures a sheet as fit in 4096 px (feature-batches.js sheetHolds).
  const holds=maps.length?sheetHolds(maps[0].image.width,maps[0].image.height):0;
  for(let i=0;i<maps.length;i+=holds){
   const part=maps.slice(i,i+holds);if(part.length<2)continue;const set=new Set(part),members=list.filter(o=>set.has(o.material.map));
   const first=members.reduce((a,o)=>o.material.id<a.id?o.material:a,members[0].material),sheet=createSheet(part,make),material=sheetMaterial(first,sheet.texture);
   // A repaint is copied into its cell; the picture's own version still moves, as three's setter does.
   for(const t of part){const before=Object.getOwnPropertyDescriptor(t,'needsUpdate')||own;Object.defineProperty(t,'needsUpdate',{configurable:true,get:before.get,set(v){before.set.call(t,v);if(v)sheet.copy(t);}});}
   for(const o of members){o.geometry=sheetGeometry(o.geometry,sheet.cells.get(o.material.map),sheet.W,sheet.H,sheet.texture.flipY);o.material=material;}
   sheets++;pictures+=part.length;signs+=members.length;
  }
 }
 return sheets?{sheets,pictures,signs}:null;
}
