import assert from 'node:assert/strict';
import * as T from 'three';
import {v1Frame,frame} from '../src/plan/rooms.js';
import {createSurgeryArms,BAYS,CAPSULES} from '../src/walk/surgery.js';
import {dressPivots} from '../src/walk/suite-pivots.js';

const owner='d05-surgery-2',room=frame(owner);
const root=new T.Group(),bay=new T.Group();
bay.name='Area_'+owner;
bay.position.fromArray(v1Frame(owner).origin);
root.add(bay);
const make=still=>createSurgeryArms({root},{still});
const clean=make(false),printed=make(false);
const each=g=>g.children.filter(o=>o.name==='Surgery_robot_arm');
function joints(root){
 const a=[];
 root.traverse(o=>{if(o.isGroup)a.push(o)});
 return a;
}
const leaves=o=>o.children.filter(m=>m.isMesh);
const before=each(clean.group),after=each(printed.group);
const quiet=make(true),still=each(quiet.group);
const untouched=printed.group.children.slice(6);
dressPivots(printed.group);
dressPivots(quiet.group);
assert.equal(untouched.length,7,'bubbles and six occupancy groups');
untouched.forEach((o,i)=>assert.equal(o,printed.group.children[i+6]));
assert.equal(after.length,6);
const stock=new Set(),bodies=new Set();
let count=0;
for(const [i,arm] of after.entries()){
 const [x,z]=BAYS[i];
 assert.deepEqual(arm.position.toArray(),[x,3.3,z+.15]);
 const parts=joints(arm);
 assert.equal(parts.length,5);
 const orig=joints(before[i]);
 for(const [j,pivot] of parts.entries()){
  const [body]=leaves(pivot);
  assert.equal(leaves(pivot).length,1);
  assert(body.userData.noCollide&&body.userData.renderOnly);
  const g=body.geometry,v=g.attributes.position,c=g.attributes.color;
  assert.equal(v.count,c.count);
  assert(v.array.every(Number.isFinite));
  assert(c.array.every(x=>x>=0&&x<=1));
  assert(g.index.array.every(j=>j<v.count));
  // Each original face still occupies the same three points in the
  // pivot frame. Only printing may follow the retained castings.
  let offset=0;
  if(!i){
   const p=new T.Vector3(),q=new T.Vector3();
   for(const mesh of leaves(orig[j])){
    mesh.updateMatrix();
    const {index,attributes:{position}}=mesh.geometry;
    for(let k=0;k<(index?.count??position.count);k++){
     p.fromBufferAttribute(position,index?index.getX(k):k).applyMatrix4(mesh.matrix);
     q.fromBufferAttribute(v,g.index.getX(offset++));
     assert(p.distanceTo(q)<1e-6,'moving casting or light shifted');
    }
   }
   count+=g.index.count/3;
  }
  stock.add(body.material);bodies.add(g);
 }
}
assert.equal(stock.size,1);
assert.equal(bodies.size,5,'one template per moving link shared by all six arms');
assert(count<2900);
const centre=new T.Vector3().fromArray(room.origin);
const [x,z]=CAPSULES[3],inside=centre.clone().add(new T.Vector3(x,.24,z));
const sourceJoints=before.flatMap(joints),mounted=after.flatMap(joints);
const first=still.flatMap(joints).map(o=>o.quaternion.toArray());
const perf=Object.getOwnPropertyDescriptor(performance,'now');
let time=0;
Object.defineProperty(performance,'now',{configurable:true,value:()=>time});
try{
 for(time=0;time<60000;time+=317){
  for(const api of [clean,printed,quiet]){
   api.update(.016,inside);
   api.group.updateMatrixWorld(true);
   assert(api.group.children[10].visible,'occupied capsule still responds');
  }
  assert.deepEqual(still.flatMap(joints).map(o=>o.quaternion.toArray()),first);
  for(const [i,a] of mounted.entries()){
   const b=sourceJoints[i];
   assert(a.matrixWorld.equals(b.matrixWorld),'preserve the tip at every phase');
  }
 }
}finally{
 if(perf)Object.defineProperty(performance,'now',perf);
 else delete performance.now;
}
const other=make(true),one=each(other.group)[0];
one.remove(one.children[0]);
dressPivots(other.group);
assert.equal(leaves(each(other.group)[1]).length,2,'keep a different replay unmodified');
console.log('Six suite arms, five shared castings, '+count+' triangles per arm, reduced motion and occupied capsule pass.');
