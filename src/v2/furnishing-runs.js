import * as T from 'three';

// A compacted instance slot changes identity between views. Always
// address a replacement by the original room run. The positions are
// read when the late print is built. Retire the corresponding render
// runs only once that print is actually visible. The shipped owner
// records, floor contacts, colliders and source ordinals stay intact.
export function stageFitting(batches,owner,name){
 const changes=[],points=[];
 const local=new T.Matrix4();
 for(const b of batches){
  if(b.o.name!==name)continue;
  const runs=b.runs.filter(r=>r.room===owner&&r.component===owner);
  if(!runs.length)continue;
  b.o.updateWorldMatrix(true,false);
  const ids=new Set();
  for(const r of runs){
   for(let i=r.start;i<r.start+r.count;i++){
    local.fromArray(b.all,16*i).premultiply(b.o.matrixWorld);
    points.push(new T.Vector3().setFromMatrixPosition(local));
    ids.add(i);
   }
  }
  changes.push({b,runs,ids});
 }
 if(!points.length)return null;
 return {points,commit(){
  for(const {b,runs,ids} of changes){
   b.runs=b.runs.filter(r=>!runs.includes(r));
   const before=b.selected??Array.from({length:b.o.count},(_,i)=>i);
   const selected=before.filter(i=>!ids.has(i));
   if(selected.length===before.length)continue;
   b.selected=selected;
   if(b.o.userData.furnishingBatch)b.o.userData.furnishingBatch(selected,b.all);
   else showInstances(b,selected);
  }
  changes.length=0;
 }};
}

// Share the same upload for a camera change and an in-place handoff.
export function showInstances(b,selected){
 selected.forEach((i,n)=>b.o.instanceMatrix.array.set(b.all.subarray(i*16,i*16+16),n*16));
 b.o.count=selected.length;
 b.o.instanceMatrix.needsUpdate=true;
 b.o.visible=selected.length>0;
}
