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
function stops(moved,edge){
 const cases=[-18,-9,0,9,18].map(x=>{
  const pt=[x,1.3,-15];
  return new Box3().setFromCenterAndSize(at(moved?changePoint(pt,'cabinet'):pt),new Vector3(2.2,2.6,1.1));
 });
 if(edge)cases[4].max.x=origin[0]+22+edge;
 return {cases,raycast(ray,far){
  for(const b of cases){
   const p=ray.intersectBox(b,new Vector3());
   if(p&&p.distanceTo(ray.origin)<=far)return {distance:p.distanceTo(ray.origin),normal:ray.direction.clone().negate()};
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
for(const [moved,edge] of [[false,0],[true,0],[true,.4583333333]]){
 const bus=stops(moved,edge),caseBox=bus.cases[2],unchanged=caseBox.clone(),point=new Vector3();
 const pages=galley([room],bands,bus),low=phone([room],bands,bus);
 assert.equal(pages.length,4);
 assert.equal(low.length,pages.length);
 assert(caseBox.equals(unchanged));
 let count=0;
 const totals=bus.cases.map(()=>0);
 const faces=bus.cases.map(()=>new Set());
 let cap=0;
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
  const owners=[];
  for(let j=0;j<p.count;j++){
   point.fromBufferAttribute(p,j);
   const k=bus.cases.findIndex(box=>point.x>=box.min.x-.04&&point.x<=box.max.x+.04);
   assert(k>=0);
   owners.push(k);
   const b=bus.cases[k],delta=[b.min.z-point.z,point.z-b.max.z,point.x-b.max.x,b.min.x-point.x];
   const reach=Math.max(...delta),side=delta.indexOf(reach);
   assert(point.y>b.min.y);
   if(k===1&&point.y>=b.max.y-.02&&reach<0){
    assert(point.y<b.max.y+.46,'Relief stays clear of the ceiling');
    cap++;continue;
   }
   assert(point.y<b.max.y+.001);
   assert(reach>.001&&reach<[.066,.076,.033,.033][side],'Trim bound to its own face');
   faces[k].add(side);
  }
  const ix=g.index.array;
  for(let t=0;t<ix.length;t+=3){
   const a=owners[ix[t]];
   assert.equal(a,owners[ix[t+1]]);
   assert.equal(a,owners[ix[t+2]]);
   totals[a]++;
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
 for(const sides of faces)assert.deepEqual(sides,new Set([0,1,2,3]));
 assert(cap>16);
 // A clear recess frames the original 50 x 24 cm status panel.
 for(const b of bus.cases){
  const x=b.min.x+1.1;
  for(const dx of [-.245,0,.245])for(const dy of [-.115,0,.115]){
   eye.set(x+dx,origin[1]+2+dy,b.max.z+1);
   ray.set(eye,new Vector3(0,0,-1));
   assert(!ray.intersectObject(face).length,'Native display stays in use');
  }
 }
 face.material.dispose();
 assert.equal(totals[2],1036,'Bread and cooler');
 assert.equal(totals[1],611,'Soup and stock pot');
 for(const k of [0,3,4])assert(totals[k]>160&&totals[k]<330);
 assert(count>1647&&count<2900);
 console.log(edge?'Compressed':moved?'Shifted':'Original','galley case, both profiles,',count,'triangles');
}
