// A guide material can draw thousands of prepared bands. Classify their
// actual indexed faces, including the bands hidden at spawn, before the
// renderer sees a program. The bit set belongs to a material, never a
// camera. It can only grow when materials join a shared colour draw.
import {Box3,Matrix4} from 'three';

export const FLOOR=1, WALL=2, ROOF=4, TIMBER=8, COMMAND=16;
export const FULL=FLOOR|WALL|ROOF|TIMBER|COMMAND;

// Mirrors the assignment to stock in shipSurface. A slab seen from
// below is a ceiling. A return (5) may turn onto all three planes.
// Reveals and caps only need printDeck's common edge finish.
function role(tag){
 if(tag===234||tag===235||tag===242)return WALL;
 if(tag===236)return ROOF;
 if(tag===238||tag===244||tag===253)return FLOOR|ROOF;
 if(tag===237||tag===250||tag===251||tag===252)return 0;
 if(tag>=237)return FULL;
 switch(tag%8){
  case 1:return FLOOR|ROOF;
  case 2:return WALL;
  case 3:return ROOF;
  case 5:return FLOOR|WALL|ROOF;
  default:return 0;
 }
}
const tags=Uint8Array.from({length:256},(_,i)=>role(i));

function faces(g){
 // A shared vertex pool includes material from unrelated bands. Scan
 // this index, not the whole pool. An interpolated id is ambiguous.
 const a=g.attributes.shipPart,ids=g.index?.array;
 if(!(a?.array instanceof Uint8Array)||a.itemSize!==1||a.normalized||
    (g.index&&!ids))return FULL;
 const n=ids?.length??a.count,p=a.array;
 let mask=0;
 for(let i=0;i<n;i+=3){
  const t=p[ids?ids[i]:i];
  if(t===undefined||t!==p[ids?ids[i+1]:i+1]||t!==p[ids?ids[i+2]:i+2])return FULL;
  mask|=tags[t];
 }
 return mask;
}

// The boxes enclose the full charts including the lobby and plates
// below the glass. They are intentionally larger than the ink limits.
function charts({min,max}){
 let mask=0;
 if(max.x>120&&min.x<202&&max.z> -54&&min.z<54&&max.y>36&&min.y<47)mask|=COMMAND;
 if(max.x> -72&&min.x<52&&max.z> -72&&min.z<69&&max.y>20&&min.y<25)mask|=TIMBER;
 return mask;
}

// These are structural copies of fixed rooms. A batch can reorder or
// suppress them but cannot move a room. Inspect the full installed set
// before any of the near-cabin or visibility lists have been made.
const fixedCopies=/^(?:Cabin_v2_shell_|V2_batched_envelope_|P6_atrium_room_returns$|Repeated_(?:Cabin_|Ensuite_))/;
export function guideCoverage(){
 const box=new Box3(),copy=new Box3(),matrix=new Matrix4(),seen=new WeakMap();
 return o=>{
  const g=o.geometry;
  let need=seen.get(g);
  if(need===undefined){need=faces(g);seen.set(g,need);}
  if(g.boundingBox)box.copy(g.boundingBox);
  else box.setFromBufferAttribute(g.attributes.position);
  if(box.isEmpty()||o.isBatchedMesh)need|=COMMAND|TIMBER;
  else if(!o.isInstancedMesh)need|=charts(box.applyMatrix4(o.matrixWorld));
  else if(!fixedCopies.test(o.name)||!o.count||o.instanceMatrix.count!==o.count)need|=COMMAND|TIMBER;
  else for(let j=0;j<o.count;j++){
   o.getMatrixAt(j,matrix);
   need|=charts(copy.copy(box).applyMatrix4(matrix.premultiply(o.matrixWorld)));
  }
  return need&FLOOR?need:need&~TIMBER;
 };
}

// A split for each exact mix of parts would make more programs than
// it saved. Union compatible stock on the same renderer path. Materials
// from the prepared bands may be drawn together or separately. Either
// way all the donors in a shared draw see one complete set of parts.
export function sizeGuides(scene){
 const inspect=guideCoverage(),groups=new Map(),materials=new Map();
 scene.traverse(o=>{
  const m=o.material,parts=m?.onBeforeCompile?.guideParts;
  if(!parts||!o.isMesh)return;
  // The continuous atrium facings have their own finish hooks.
  const casing=/^(?:P6_atrium_soffits|V2_facade_piers|V2_facade_terraces_and_atrium_roof)$/.test(o.name);
  const path=o.isInstancedMesh?'instance':casing?o.name:'band';
  const key=[path,m.type,m.side,m.vertexColors,!!m.map,m.flatShading].join('/');
  groups.set(key,(groups.get(key)||0)|inspect(o));
  let use=materials.get(parts);
  if(!use)materials.set(parts,use=new Set());
  use.add(key);
 });
 for(const [parts,use] of materials){
  let mask=0;
  for(const k of use)mask|=groups.get(k);
  parts.mask=mask;
 }
}
