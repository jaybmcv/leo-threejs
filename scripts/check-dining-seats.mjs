// Exercise just the room generator and the desktop replacement, including
// the range ownership used by the prepared walk. No renderer or full build.
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import * as T from 'three';
import {SHIP_AREAS,createShipArea} from '../src/areas.js';
import {findRestSpots} from '../src/walk/rest.js';
import {grandDining} from '../src/walk/ship-grand-dining.js';

const id='d16-dining-7',room=createShipArea(SHIP_AREAS.find(a=>a.id===id));
const spots=findRestSpots(room.root);
const group=new T.Group();
room.fit.traverse(o=>{
 if(!o.isMesh||!['Seat','Back','Shared_table','Service_counter'].includes(o.name))return;
 const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
 g.userData.preparedRanges=[{owner:{room:id},name:o.name,start:0,count:(g.index?.count??g.attributes.position.count)/3}];
 group.add(new T.Mesh(g,o.material));
});
const stats={},contacts=[],mat=new T.MeshBasicMaterial({side:T.DoubleSide});
grandDining({bands:new Map([[15,group]]),stats,contacts,omit:new Set(),mat,canvasFactory:()=>createCanvas(1,1)});
assert.deepEqual(stats.grandDining,{tables:16,chairs:64,pendants:48});
assert.equal(spots.length,64);
const seatMeshes=['chairs','carry'].map(kind=>group.getObjectByName('Ship_grand_dining_'+kind));
const pose=new T.Matrix4(),dir=new T.Vector3(),eye=new T.Vector3();
const matched=new Set();
for(const mesh of seatMeshes){
 assert.ok(mesh?.isInstancedMesh);
 mesh.geometry.computeBoundingBox();
 for(let j=0;j<mesh.count;j++){
  mesh.getMatrixAt(j,pose);
  dir.set(0,0,-1).transformDirection(pose);
  eye.set(0,.54,0).applyMatrix4(pose);
  const seat=spots.find(s=>s.point.distanceTo(eye)<.002);
  assert.ok(seat&&seat.facing.dot(dir)>.999&&seat.room===id,'Expected a seat under the sitter at '+eye.toArray());
  assert.ok(!matched.has(seat),'Repeated seat');
  matched.add(seat);
  for(const [x,z] of [[20,33.14972],[18,48.14972],[40,48.14972],[40,53.14972]]){
   if(Math.hypot(x-eye.x,z-eye.z)<.002){
    assert.equal(mesh.name,'Ship_grand_dining_chairs','A pocket would come through a coat here');
   }
  }
  // Verify the pad, not just its origin. Allow the few millimetres of
  // loft in the uncompressed cushion above the rest point.
  const ray=new T.Raycaster(eye.clone().add(new T.Vector3(0,.1,0)),new T.Vector3(0,-1,0),0,.13);
  const pad=ray.intersectObject(mesh,false)[0];
  assert.ok(pad?.instanceId===j&&Math.abs(pad.point.y-eye.y)<.028);
 }
}
assert.equal(matched.size,spots.length);
// Sample the occupied section of a moving tail under the two backs.
// Axes are local to each chair, with +Z pointing through its back.
for(const mesh of seatMeshes){
 const back=new T.Mesh(mesh.geometry,mat);
 for(const x of [-.127,-.086,0,.086,.127])for(const y of [.696,.761,.826,.872]){
  const ray=new T.Raycaster(new T.Vector3(x,y,.65),new T.Vector3(0,0,-1),0,.45);
  assert.equal(ray.intersectObject(back,false).length,0,mesh.name+' tail contact at '+x+', '+y);
 }
}
// Positive and negative control for the carry handle.
const grip=new T.Mesh(seatMeshes[1].geometry,mat);
function hit(x,y){
 const ray=new T.Raycaster(new T.Vector3(x,y,.51),new T.Vector3(0,0,-1),0,.35);
 return ray.intersectObject(grip,false).length;
}
for(const x of [-.091,0,.091]){
 assert.equal(hit(x,1.027),0,'The grip should be cut through');
 assert.ok(hit(x,.975)&&hit(x,1.079),'The grip must be bound on both edges');
}
console.log('Dining seating, back directions, cushions and open grips pass',stats.grandDining);
