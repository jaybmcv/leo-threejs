import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import * as T from 'three';
import {screening,screeningRoom,lanes} from '../src/walk/screening.js';
import {bandOf} from '../src/walk/collision.js';

globalThis.document={createElement:()=>createCanvas(512,128)};
globalThis.Path2D=Path2D;
const layout=JSON.parse(readFileSync(process.argv[2]||'output/leo-interior-v02/layout.json','utf8'));
const room=layout.rooms.find(r=>r.id===screeningRoom);
assert.equal(room?.kind,'security');
assert.equal(room.door.width,4);
assert.deepEqual(lanes,[-10,-5,5,10]);
const {origin:[X,Y,Z],yaw}=room.frame,a=Math.sin(yaw),b=Math.cos(yaw);
const deck={deck:2},bands=new Map([[bandOf(Y+.25),deck]]);
assert.deepEqual(screening([],bands),[]);
assert.deepEqual(screening([room],new Map()),[]);
const near=(a,b)=>Math.abs(a-b)<.00002;
const inverse=(p,i)=>{
 const dx=p.getX(i)-X,dz=p.getZ(i)-Z;
 return [a*dx+b*dz,p.getY(i)-Y,a*dz-b*dx];
};
const counts=new Set();
for(const compact of [false,true]){
 const pieces=screening([room],bands,compact),axes=[];
 const mats=new Set();
 let triangles=0;
 for(const {o,band,map,side} of pieces){
  assert.equal(map.image.width,512);
  assert.equal(map.image.height,128);
  assert.equal(side,compact?T.DoubleSide:T.FrontSide);
  assert.equal(band,deck);
  mats.add(map);
  const {position:v,uv}=o.geometry.attributes;
  const ix=o.geometry.index.array;
  for(const n of uv.array)assert(n>=0&&n<=1);
  for(let j=0;j<ix.length;j+=3){
   triangles++;
   const face=[0,1,2].map(n=>inverse(v,ix[j+n]));
   for(const [x,h,z] of face){
    assert(Math.abs(x)<17&&h>0&&h<=3.461&&Math.abs(z)<26.1);
    // A clear opening for a standing passenger under either rail.
    if(Math.abs(z-12.34)<.56)assert(h>2.45);
   }
   const [[x,h,z],[x2,h2],[x3,h3]]=face;
   if(near(z,12.742)&&near(h,2.567)&&near(h2,h)&&near(h3,3.206))axes.push((x+x2)*.5);
  }
 }
 axes.sort((x,y)=>x-y);
 assert.equal(axes.length,4);
 assert(axes.every((x,i)=>near(x,lanes[i])));
 assert.equal(mats.size,pieces.length);
 assert(triangles<360,'intake overheads should share a short run');
 counts.add(triangles);
}
assert.equal(counts.size,1);
console.log('Four passenger desks, overheads registered and standing routes clear.');
