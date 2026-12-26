import assert from 'node:assert/strict';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {frame} from '../src/plan/rooms.js';
import {GYM_TREADMILL as belts,treadmillNear} from '../src/v2/activity-layout.js';
import {bandOf} from '../src/walk/collision.js';
import {exerciseSteps,exerciseFinish} from '../src/walk/studio-kit.js';

globalThis.document={createElement:()=>createCanvas(512,128)};
const id='d16-gym-3',studio=frame(id);
const [x,y,z]=studio.origin,deck={deck:16},bands=new Map([[bandOf(y+.25),deck]]);
assert.deepEqual(exerciseFinish([],bands,false),[]);
for(const phone of [false,true])for(const turn of [0,Math.PI/2]){
 const yaw=studio.yaw+turn,c=Math.cos(yaw),s=Math.sin(yaw);
 const site={id,y,frame:{...studio,yaw},deck:16};
 assert.deepEqual(exerciseFinish([site],new Map(),phone),[]);
 const task=exerciseSteps([site],bands,phone);
 let piece=task.next(),pauses=0;
 while(!piece.done){pauses++;piece=task.next()}
 assert.ok(pauses>=1,'yield between phone pieces');
 const pages=piece.value;
 assert.equal(pages.length,3);
 let lamps=0,ground=0,coil=0,printedPads=new Set();
 let hems=0,lids=0,faces=0;
 const marked=new Set();
 for(const page of pages){
  assert.equal(page.printed,true);
  assert.equal(page.band,deck);
  assert.equal(page.side,phone?T.DoubleSide:T.FrontSide);
  const geo=page.o.geometry,attr=geo.attributes.position,ix=geo.index.array;
  faces+=ix.length/3;
  assert.ok(ix.every(j=>j<attr.count));
  for(let i=0;i<attr.count;i++){
   const dx=attr.getX(i)-x,dz=attr.getZ(i)-z,h=attr.getY(i)-y;
   const local=dx*c-dz*s,v=dz*c+dx*s-belts.z+1;
   if(h>.066&&h<.14){
    const matZ=v+belts.z-1;
    if(h<.0685){
     assert.ok(phone && (Math.abs(matZ-8)<1.3||Math.abs(matZ-12)<1.3));
     printedPads.add(Math.round((local+17)/10)+4*(matZ>10));
    }else{
     assert.ok(local>3.06&&local<5.92&&Math.abs(matZ-8)<1.21,'rope in the overlap of the woven and bare mat');
     coil++;
    }
    continue;
   }
   if(h>3||h<.026){
    assert(local>-25&&local<25&&v>-5&&v<4,'inside the belt bank');
    if(h>3){lamps++;assert.ok(h<3.33)}else{ground++;assert.ok(h>.01)}
    continue;
   }
   const j=belts.xs.findIndex(b=>Math.abs(local-b)<belts.size[0]/2);
   assert.ok(j>=0,'within an original belt footprint');
   const u=local-belts.xs[j];
   if(page!==pages[0])marked.add(j);
   if(h<1.18||h>1.64)assert.equal(j,2,'another station took the towel or bottle');
   assert.ok(Math.abs(u)<belts.size[0]/2 && Math.abs(v)<.22,'within the end of a treadmill');
   assert.ok(h>.8 && h<1.72,'above the belt and clear of the camera on it');
   if(u<-.26 && h<1)hems++;
   if(u>.45 && h>1.685)lids++;
  }
  if(page!==pages[0]){geo.dispose();continue}
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({side:page.side}));
  // An inverted face can pass on the two-sided phone material.
  // Check the luminous face from below and its projection from above.
  function firstFace(u,v,up=false){
   const eye=new T.Vector3(x+c*u+s*v,y+1.85,z-s*u+c*v);
   const ray=new T.Raycaster(eye,new T.Vector3(0,up?1:-1,0),0,2);
   return ray.intersectObject(mesh)[0]?.point.y-y;
  }
  for(const u of belts.xs){
   const lamp=firstFace(u-2.04,belts.z-.65,true);
   assert.ok(Math.abs(lamp-3.106)<.001,'lens must face down');
   assert.ok(Math.abs(firstFace(u,belts.z+1.61)-.015)<.001,'light must clear the base');
   assert.ok(Math.abs(firstFace(u,belts.z)-.022)<.001,'belt must cast in front of the light');
  }
  // Both grips protrude above their own contact shadows, on both pads.
  for(const [u,v] of [[3.915,8.34],[4.637,8.483]])assert.ok(firstFace(u,v)>.12,'missing wrap');
  assert.ok(Math.abs(firstFace(4.886,8.434)-.075)<.001,'slip edge');
  // Look below the shorter tail from behind, then back at the raised lid.
  for(const [u,h] of [[-.485,1.032],[.543,1.692]])for(const dir of [-1,1]){
   const a=belts.xs[2]+u,b=belts.z-1+.65*dir;
   const eye=new T.Vector3(x+c*a+s*b,y+h,z-s*a+c*b);
   const cast=new T.Raycaster(eye,new T.Vector3(-s*dir,0,-c*dir),0,1.3);
   assert.ok(cast.intersectObject(mesh).length,'both faces at '+h);
  }
  mesh.material.dispose();
  geo.dispose();
 }
 assert.ok(coil>450);
 assert.equal(printedPads.size,phone?8:0);
 assert.ok(lamps>100 && ground>40);
 assert.ok(hems>=12 && lids>=4 && faces<(phone?3970:2900));
 assert.deepEqual([...marked].sort(),[0,1,2,3,4,5],'pace plates and numbers');
 const centre=[x+belts.xs[2]*c+belts.z*s,y+.15,z+belts.z*c-belts.xs[2]*s];
 const front=[-s,0,-c];
 const mill={centre,top:y+.26,width:belts.size[0],length:belts.size[2],front};
 assert.ok(treadmillNear([centre[0]+2*s,y,centre[2]+2*c],mill));
}
console.log('Deck 16, both finishes: belt 03 keeps its open bottle, and the light and deck faces agree in either orientation.');
