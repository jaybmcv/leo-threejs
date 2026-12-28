import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {Box3,Vector3,DoubleSide,FrontSide,Mesh,Raycaster} from 'three';
import {COSMO_HEIGHT} from '../src/cosmo-pose.js';
import {BODY,bandOf} from '../src/walk/collision.js';
import {galley,galleySteps} from '../src/walk/galley.js';
import {GALLEY,changePoint} from '../src/plan/ship-room-relayout.js';

globalThis.document={createElement:()=>createCanvas(8,8)};
const origin=[-115,-31.7,53.9800349],room={id:GALLEY,kind:'kitchen',deck:3,y:origin[1],
 frame:{origin,yaw:0},center:[-116.12,-31.7,55.105]};
const band={},bands=new Map([[bandOf(room.y),band]]);
const at=([x,y,z])=>new Vector3(origin[0]+x,origin[1]+y,origin[2]+z);

// Real 2.2 m wide cases. The outer office wall lies behind the ray starts.
// Exercise either payload with and without the existing room correction.
function stops(moved){
 const cases=[-18,-9,0,9,18].map(x=>{
  const pt=[x,1.3,-15];
  return new Box3().setFromCenterAndSize(at(moved?changePoint(pt,'cabinet'):pt),new Vector3(2.2,2.6,1.1));
 });
 return {cases,raycast(ray,far){
  for(const b of cases){
   const p=ray.intersectBox(b,new Vector3());
   if(p&&p.distanceTo(ray.origin)<=far)return {distance:p.distanceTo(ray.origin),normal:new Vector3(0,0,-1)};
  }
 }};
}
function phone(rooms,levels,colliders){
 const steps=galleySteps(rooms,levels,colliders,true);
 let value=steps.next();
 while(!value.done)value=steps.next();
 return value.value;
}
for(const bake of [phone,galley]){
 assert.deepEqual(bake([{...room,id:'d03-harvest-4'}],bands),[]);
 assert.deepEqual(bake([room],new Map(),stops(false)),[]);
 assert.deepEqual(bake([room],bands,{raycast:()=>null}),[],'No detached plates');
}
for(const moved of [false,true]){
 const bus=stops(moved),caseBox=bus.cases[2],unchanged=caseBox.clone(),point=new Vector3();
 const pages=galley([room],bands,bus),low=phone([room],bands,bus);
 assert.equal(pages.length,1);
 assert.equal(low.length,pages.length);
 assert(caseBox.equals(unchanged));
 let count=0;
 for(const [i,page] of pages.entries()){
  const g=page.o.geometry,p=g.attributes.position;
  assert.equal(page.band,band);
  assert.equal(page.side,FrontSide);
  assert.equal(low[i].side,DoubleSide);
  assert.deepEqual(p.array,low[i].o.geometry.attributes.position.array);
  assert.deepEqual(g.index.array,low[i].o.geometry.index.array);
  assert.equal(p.count,g.attributes.uv.count);
  for(const uv of g.attributes.uv.array)assert(uv>=0&&uv<=1);
  for(const ix of g.index.array)assert(ix<p.count);
  count+=g.index.count/3;
  for(let j=0;j<p.count;j++){
   point.fromBufferAttribute(p,j);
   assert(point.x>=caseBox.min.x-.001&&point.x<=caseBox.max.x+.001);
   assert(point.y>caseBox.min.y&&point.y<caseBox.max.y);
   assert(point.z<=caseBox.min.z+.001&&point.z>=caseBox.min.z-.066,'Shallow trim inside the standing clearance');
  }
 }
 // Walking into the case, the note covers the gaze, with the front
 // ink or the paper less than 20 cm ahead. Camera is 12 cm ahead of feet.
 const eye=caseBox.getCenter(new Vector3());
 eye.y=origin[1]+COSMO_HEIGHT*.93+.01;
 eye.z=caseBox.min.z-BODY.radius+.12;
 const ray=new Raycaster(eye,new Vector3(0,-.087,1).normalize());
 const face=new Mesh(pages[0].o.geometry);
 const hit=ray.intersectObject(face)[0];
 assert(hit&&hit.distance>.18&&hit.distance<.199,'Ticket is at reading height');
 face.material.dispose();
 assert(count>100&&count<540);
 console.log(moved?'Shifted':'Original','galley case, both profiles,',count,'triangles');
}
