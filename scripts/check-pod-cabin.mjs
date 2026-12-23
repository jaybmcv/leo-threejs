// Exercise the same cabin that is attached to the nearest escape pod in
// the walk. No browser, baked geometry, seat changes or extra draw groups.
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import * as T from 'three';
import {escapeSeatPlan} from '../src/plan/shuttle-seats-v2.js';
import {fittings} from '../src/walk/arrival-decor.js';
import {podDetail} from '../src/walk/pod-detail.js';
import {collarFaces,instruments,W,H} from '../src/walk/pod-instruments.js';

globalThis.document={createElement(tag){
 assert.equal(tag,'canvas');return createCanvas(1,1);
}};
const shuttles=[-1,1].map((s,i)=>{
 const pod={x:0,y:-4*i,z:25*s,yaw:-s*Math.PI/2,id:'craft-'+i};
 if(!i)pod.seats=escapeSeatPlan(pod,pod.id);
 return pod;
});
const scene=new T.Group();
for(const x of [-.48,.48]){
 const leaf=new T.Mesh();leaf.name='V2_shuttle_door_leaf';leaf.position.x=x;
 scene.add(leaf);
}
const plan=JSON.stringify(shuttles);
const update=podDetail(scene,{shuttles},fittings());
const [l,r,cabin,...ends]=scene.children;
assert.equal(cabin.children.length,1);
assert.equal(cabin.visible,false);
assert.equal(ends.length,2);
assert.equal(ends[0].children[0].material,cabin.children[0].material,'one sheet for cabin and collars');
assert.equal(ends[0].children[0].geometry,ends[1].children[0].geometry);
const count=(mesh,limit)=>{
 const g=mesh.geometry;
 assert(!Array.isArray(mesh.material));
 assert.equal(mesh.children.length,0);
 const tris=(g.index??g.attributes.position).count/3;
 assert(tris>0&&tris<=limit,mesh.name+' '+tris);
 for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite));
 return tris;
};
const inside=count(cabin.children[0],17022),outside=count(ends[0].children[0],1708);
// Both routes use the built ship's collision. A decorative triangle
// across either one would let a walker disappear through a solid panel.
for(const mesh of [ends[0].children[0],cabin.children[0]]){
 mesh.updateMatrixWorld(true);
 for(const [v0,v1,lo,hi] of [[-3.25,-2.05,10.61,11.2],[-.9,.9,-11.27,-10.57]]){
  for(let i=1;i<6;i++)for(const y of [.31,.68,1.32,1.69,2.24]){
   const ray=new T.Raycaster(new T.Vector3(lo,y,v0+(v1-v0)*i/6),new T.Vector3(1,0,0),0,hi-lo);
   assert.equal(ray.intersectObject(mesh,false).length,0,mesh.name+' blocks passage at '+lo);
  }
 }
}
const panel=ends[0].children[0].geometry;
panel.computeBoundingBox();
assert(panel.boundingBox.max.x<11,'the coupling enters the inspection walkway');
const leaf=count(l,88);
assert.equal(leaf,count(r,88));
for(const pod of shuttles){
 update(pod);
 assert(cabin.visible);assert.deepEqual(cabin.position.toArray(),[pod.x,pod.y,pod.z]);
 assert.equal(cabin.rotation.y,pod.yaw);
}
update({x:0,y:14,z:4});
assert(!cabin.visible&&!ends.some(b=>b.visible));
assert.equal(JSON.stringify(shuttles),plan);

const places=new Set(),labels=new Set(),seats=shuttles[0].seats;
function checkFace(a,b,c,d,s){
 for(const v of [a,b,c,d])assert(v.length===3&&v.every(Number.isFinite));
 if(!Array.isArray(s))return;
 const [x,y,w,h]=s;
 assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=W&&y+h<=H);
 if(Math.abs(a[1]-1.463)<.001){
  const idx=seats.findIndex(({local:[u,,v]})=>Math.abs(u-a[0]-.343)<.001&&Math.abs((v-a[2])-.098)<.001);
  assert(idx>=0);assert(!places.has(idx));places.add(idx);
  labels.add([x,y].join());
 }
}
instruments(checkFace,seats);
collarFaces(checkFace);
assert.equal(labels.size,100,'distinct number plates');
assert.equal(places.size,100);
console.log(`Pod cabin ${inside} triangles, collar ${outside}, hatch ${leaf} per leaf. All 100 number plates match the seats. Layout unchanged.`);
