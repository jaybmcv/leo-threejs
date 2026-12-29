import * as T from 'three';

// The near-cabin ranker keeps every placement in near.all. Its draw
// buffer only ever needs the nearest limit entries. On the phone ship
// many hundred furniture batches retain a second, full-size bank each.
// Do this between frames after boarding and leave shells, moving doors,
// their collision records and batches with per-instance data alone.
export function* trimPhoneCabinSlots(instanced,limit){
 for(const o of instanced){
  if(!o.isInstancedMesh||!o.name.startsWith('Cabin_v2_fit_Residential_'))continue;
  const {cabins,cabinWalls,near}=o.userData,old=o.instanceMatrix;
  if(!cabins||cabinWalls||!near||old.count<=limit||old.count!==near.all.length||
     o.instanceColor||o.morphTexture||old.itemSize!==16||old.meshPerAttribute!==1)continue;
  // An unseen deck still has its original count until its first
  // ranking. Becoming visible forces a rank, including after a jump.
  // Never trim a visible draw or reorder its live instances.
  if(o.visible&&o.count>limit)continue;
  const next=new T.InstancedBufferAttribute(old.array.slice(0,16*limit),16).setUsage(old.usage);
  // WebGLObjects releases the previous attribute and its VAOs here.
  // Geometry, transforms, parent and material all stay on this mesh.
  o.dispose();
  o.instanceMatrix=next;
  o.count=Math.min(o.count,limit);
  yield;
 }
}
