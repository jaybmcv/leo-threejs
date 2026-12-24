// The signs and cases on the public page must fit the existing routes,
// including the case slot borrowed by the moving arrival prop.
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {Group,Matrix4,Vector3} from 'three';
import {v1Frame,frame} from '../src/plan/rooms.js';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {createBaggage} from '../src/walk/baggage.js';
import {carouselSigns} from '../src/walk/reclaim-belt.js';

installWalkCanvas(createCanvas);
const id='d02-baggage-5',root=new Group(),room=new Group();
room.position.fromArray(v1Frame(id).origin);
room.name='Area_'+id;root.add(room);
const before=createBaggage({root}),ink=createBaggage({root}),still=createBaggage({root},{still:true});
const where=ink.group.position;
assert(where.distanceTo(new Vector3().fromArray(frame(id).origin))<.0001);
const cargo='Baggage_suit_packs',ribs='Baggage_moving_slats';
function copies([a,b],n){
 const poses=scene=>scene.group.getObjectByName(n).instanceMatrix.array;
 assert.deepEqual(poses(a),poses(b));
}
const stats=g=>{
 let meshes=0,faces=0;
 g.traverse(o=>{
  if(!o.isMesh)return;
  meshes++;
  faces+=(o.geometry.index||o.geometry.attributes.position).count/3*(o.isInstancedMesh?o.count:1);
 });
 return {meshes,faces};
};
const collider=b=>b.solid.children.map(o=>[o.position.toArray(),o.geometry.attributes.position.array]);
const travellers=[cargo,ribs].map(n=>ink.group.getObjectByName(n));
carouselSigns(ink.group,true);carouselSigns(still.group,true);
assert.deepEqual(collider(before),collider(ink));
assert.equal(ink.solid.children.length,12);
assert.equal(ink.group.getObjectByName(cargo),travellers[0]);
assert.equal(ink.group.getObjectByName(ribs),travellers[1]);
assert.equal(travellers[0].count,32);assert.equal(travellers[1].count,512);
assert.equal(travellers[0].material,travellers[1].material);
for(const moving of travellers){
 assert.deepEqual(Object.keys(moving.geometry.attributes),['position','color','uv']);
}
assert(ink.group.getObjectByName('Baggage return numbers'));
// Every original case vertex stays where it was. In particular the
// illuminated grips and the corner pieces must still clear the return.
const shell=before.group.getObjectByName(cargo).geometry.attributes.position;
const sewn=travellers[0].geometry;
assert.deepEqual(sewn.attributes.position.array.subarray(0,shell.array.length),shell.array);
// The moving draw reaches neighbouring views without the static trim.
assert(sewn.index.count<=shell.count);
const drawn=new Set(sewn.index.array);
for(let i=0;i<shell.count;i++)if(!drawn.has(i)){
 const x=shell.getX(i),z=shell.getZ(i);
 const grip=Math.abs(z-.34)<1e-5&&Math.abs(x)<.24;
 const rib=Math.abs(x-.5645)<1e-5&&Math.abs(z)<.20;
 assert((grip||rib)&&Math.abs(shell.getY(i)-.25)<.12,'discarded exposed face');
}
assert.equal(sewn.attributes.uv.count,sewn.attributes.position.count);
assert.equal(sewn.attributes.color.count,sewn.attributes.position.count);
const start=stats(before.group),dressed=stats(ink.group);
assert(dressed.meshes<=start.meshes&&dressed.faces<=start.faces);
for(const n of [cargo,ribs]){
 copies([before,ink],n);copies([before,still],n);
}
const idle=travellers[0].instanceMatrix.array.slice();
// A complete lap at 0.36 metres per second. Use every frame's
// matrix to include all four corners, both straights and both drums.
const box=travellers[0].geometry;
box.computeBoundingBox();
const limit=box.boundingBox;
assert(limit.max.y+.83<1.44&&limit.min.y+.83>.819);
for(let i=0;i<sewn.attributes.position.count;i++){
 const y=sewn.attributes.position.getY(i)+.83;
 if(i<sewn.attributes.position.count-6)assert(y>.834,'case caught the moving tread');
 else assert(y>.819&&y<.83,'foot must lie above the slats and below the rim');
}
const m=new Matrix4(),p=new Vector3();
const slat=travellers[1];
slat.geometry.computeBoundingSphere();
const sphere=slat.geometry.boundingSphere;
assert(travellers.every(o=>o.frustumCulled&&o.boundingSphere));
let extreme=0,inside=10;
for(let i=0;i<750;i++){
 for(const b of [before,ink,still])b.update(.1,where);
 copies([before,ink],cargo);copies([before,ink],ribs);
 for(let j=0;j<slat.count;j++){
  slat.getMatrixAt(j,m);
  p.copy(sphere.center).applyMatrix4(m);
  assert(slat.boundingSphere.distanceToPoint(p)+sphere.radius<0);
 }
 for(let k=0;k<32;k++){
  travellers[0].getMatrixAt(k,m);
  for(const x of [limit.min.x,limit.max.x])for(const z of [limit.min.z,limit.max.z]){
   p.set(x,0,z).applyMatrix4(m);
   for(const y of [limit.min.y,limit.max.y]){
    p.y=.83+y;
    assert(travellers[0].boundingSphere.containsPoint(p));
   }
   const r=Math.hypot(Math.max(0,Math.abs(Math.abs(p.x)-15.25)-2.8),Math.abs(p.z)-12.5);
   extreme=Math.max(extreme,r);inside=Math.min(inside,r);
  }
 }
}
assert(extreme<3.13,'case went beyond the outer slat');
assert(inside>1.85,'case caught the inner rim');
assert.deepEqual(idle,still.group.getObjectByName(cargo).instanceMatrix.array);
assert.notDeepEqual(idle,travellers[0].instanceMatrix.array);
console.log('Four carousels, 12 stops, 32 cases and 512 slats. Travel matched for a full lap and reduced motion held.',start,dressed);
