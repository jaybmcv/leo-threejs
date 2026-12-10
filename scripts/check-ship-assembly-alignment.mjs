import assert from 'node:assert/strict';
import * as T from 'three';
import plan from '../src/plan/desktop-passage-data.json' with {type:'json'};
import {storePoint,stores} from '../src/walk/ship-supply-plan.js';
import {inspectionPoint,inspectionRooms} from '../src/walk/ship-inspection-layout.js';

// Native owners split into independent batches. An isolated visual check of
// a template cannot catch offsets introduced at a narrowed corridor edge.
export function checkAssemblies(meshes){
 const areas=new Map();
 for(const o of meshes){
  if(!o.isInstancedMesh||!o.name.startsWith('P4_')||o.material?.map||o.instanceColor)continue;
  o.updateWorldMatrix(true,false);
  for(const {room:id,start,count} of o.userData.ownerRuns||[]){
   if(!stores[id]&&!inspectionRooms[id])continue;
   const list=areas.get(id)||{};areas.set(id,list);
   const part=list[o.name.slice(3)]??=[];
   for(let i=start;i<start+count;i++){
    const m=new T.Matrix4();o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);
    part.push([m.elements[12],m.elements[14]]);
   }
  }
 }
 const total={pallet:0,cold_cabinet:0,desk_top:0};
 for(const [id,set] of areas){
  const r=plan.rooms.find(v=>v.id===id),[a,b,c,d]=r.b,[l,h,m,n]=r.cut;
  const soft=stores[id]?.kind==='linen',meter=!!inspectionRooms[id],east=stores[id]?.east;
  const key=meter?'desk_top':soft?'cold_cabinet':'pallet',fit=meter?inspectionPoint:storePoint;
  const halfWidth=east?.81:1.21,halfDepth=east?1.21:soft?.51:meter?.47:.81;
  const pivots=set[key];total[key]+=pivots.length;
  const parts=meter?['desk_cabinet','console_screen','seat_cushion','seat_back','seat_pedestal']:
   soft?['folded_towel','cabinet_screen']:['supply_crate'];
  for(const part of parts){
   const points=set[part].slice(meter&&part.startsWith('seat_')?2:0);
   assert.equal(points.length,pivots.length*(meter?1:2),id+' '+part);
   for(const point of points){
    const dist=p=>Math.hypot(p[0]-point[0],p[1]-point[1]);
    const pivot=pivots.reduce((p,q)=>dist(p)<dist(q)?p:q);
    assert(dist(pivot)<1.8,id+' has a detached '+part);
    const base=fit(r,...pivot),placed=fit(r,...point);assert(base&&placed,id+' '+part);
    for(let j=0;j<2;j++)assert(Math.abs(placed[j]-base[j]+pivot[j]-point[j])<.001,id+' shifted '+part);
    if(!meter){
     const [x,z]=base;
     assert(Math.min(x-a-l,b-h-x)>halfWidth&&Math.min(z-c-m,d-n-z)>halfDepth,id+' touches a wall');
    }
   }
  }
 }
 assert.equal(areas.size,16);assert.deepEqual(total,{pallet:27,cold_cabinet:25,desk_top:55});
}
