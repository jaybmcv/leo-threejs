// A resident can clear the corridor glass or walk through the sliding leaves.
// The frame belongs to the opening and must never follow either action.
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {Group,Matrix4,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {addressCabins,addressSteps} from '../src/walk/cabin-addresses.js';

globalThis.document={createElement:()=>createCanvas(1,1)};
const panes=new Group();
for(const role of ['privacy','privacyBatch','atrium']){
 const pane=new Mesh(undefined,new MeshBasicMaterial({name:role}));
 pane.userData[role]=true;
 panes.add(pane);
}
const levels=[-11.7,-11.7,-7.7,-3.7];
const rows=['N03-103','N03-105','N04-009','v2-d9-80'].map((id,i)=>({
 id,side:i===1?-1:1,y:levels[i],matrix:new Matrix4().makeTranslation(i*4,levels[i],0).toArray()
}));
const record=JSON.stringify(rows);
addressCabins(panes,rows);
assert.equal(record,JSON.stringify(rows));
const [single,batch,untouched,...fronts]=panes.children;
assert.notEqual(single.material,batch.material);
assert.equal(untouched.material.name,'atrium');
assert.equal(fronts.length,1,'one address draw, including the landing above');
const track=fronts[0];
assert(track.userData.fixedTrack(-11.7));
assert.equal(track.count,3);
const levelsDrawn=Array.from({length:track.count},(_,i)=>track.instanceMatrix.array[i*16+13]);
const storeys=[-11.7,-7.7].map(y=>levelsDrawn.filter(z=>Math.abs(z-y)<1e-5).length);
assert.deepEqual(storeys,[2,1]);
for(const front of fronts){
 const {position:p,unitA:a,unitB:b}=front.geometry.attributes;
 assert.equal(front.material.map,single.material.map);
 assert(front.userData.noCollide);
 assert(front.geometry.index.count/3<=42,'one folded edge per jamb in the existing track draw');
 const slot=front.geometry.attributes.slot;
 const depth=p.getZ(0),spans=Array.from({length:7},()=>[]);
 for(let i=0;i<p.count;i++){
  const j=slot.getX(i);
  if(j<0||j>=7)continue;
  assert.equal(p.getZ(i),depth,'address stays flush with the enamel');
  spans[j].push(p.getX(i));
 }
 for(let i=0;i<7;i++){
  assert.equal(spans[i].length,4);
  if(i)assert.equal(Math.min(...spans[i]),Math.max(...spans[i-1]),'adjoining address cells');
 }
 for(let i=0;i<p.count;i++)assert(p.getY(i)>=2.4||Math.abs(p.getX(i))>=.60,'clear 1.2 m aperture');
 for(let i=0;i<front.count;i++){
  const cabin=rows.find(c=>Math.abs(c.y-front.instanceMatrix.array[i*16+13])<1e-5&&c.matrix[12]===front.instanceMatrix.array[i*16+12]);
  const mount=new Matrix4();
  front.getMatrixAt(i,mount);
  assert.equal(Math.sign(new Vector3(0,0,1).transformDirection(mount).z),cabin.side);
  const glyphs=[...a.array.slice(i*4,i*4+4),...b.array.slice(i*4,i*4+3)];
  assert.equal(glyphs.map(k=>'0123456789N-'[k]).join(''),cabin.id);
 }
}
assert.equal(single.material.map.image.width,2048);
const phone=new Group(),sliding=new Mesh();
sliding.userData.privacy=true;
phone.add(sliding);
const initial=sliding.material,steps=addressSteps(phone,rows,true);
let ticks=0;
while(!steps.next().done){
 assert.equal(phone.children.length,1,'no partial rows while building');
 assert.equal(sliding.material,initial);
 ticks++;
}
assert(ticks>=levels.length-1);
assert.equal(sliding.material.map.image.width,512);
assert.equal(sliding.material.map.image.height,512);
assert(sliding.material.transparent&&sliding.material.depthWrite,'the etched leaf writes its depth');
assert(sliding.renderOrder<untouched.renderOrder,'far leaves draw before the clear glazing in front of them');
assert.equal(single.renderOrder,0,'desktop privacy sort unchanged');
assert.equal(batch.renderOrder,0);
assert.equal(phone.children.length,1+fronts.length);
for(const [i,o] of phone.children.slice(1).entries()){
 assert(o.userData.fixedTrack(-11.7));
 assert.equal(o.count,fronts[i].count);
 assert.equal(o.material.map,sliding.material.map);
 assert.deepEqual(o.instanceMatrix.array,fronts[i].instanceMatrix.array);
 for(const a of ['position','slot','uv','unitA','unitB'])
  assert.deepEqual(o.geometry.attributes[a].array,fronts[i].geometry.attributes[a].array);
}
assert.equal(JSON.stringify(rows),record);
console.log('Both corridor sides, clear aperture, stable addresses and shared sheet pass');
