import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import * as T from 'three';
import {screening,screeningRoom,lanes} from '../src/walk/screening.js';
import {inspectionStrip,screeningLight} from '../src/walk/screening-light.js';
import {roomKeys,keyAt} from '../src/walk/light-sources.js';
import {stations} from '../src/v2/liner-kit/kit/ceiling-standard.mjs';
import {linerLamps,screeningRibs} from '../src/walk/screening-wells.js';
import {cellPlan} from '../src/v2/deck-two-fields.js';
import {mergeWayfindingSigns} from '../src/walk/sign-array.js';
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
const beam=roomKeys.screening;
assert.equal(keyAt(X,Y,Z),beam);
assert.equal(keyAt(X,Y,Z+26.5),undefined);
assert.equal(keyAt(X+17.2,Y,Z),undefined);
assert(near(a,1)&&near(b,0),'ray points across the aisle and away from the door');
// Mix ordinary signs and stock printed to final colour in the same
// geometry. Neither a mobile resize nor the layer flag can split a run.
function plateTest(pieces,compact){
 const band=new T.Group();
 band.userData.band=2;
 const W=compact?256:512,side=compact?T.DoubleSide:T.FrontSide;
 for(let j=0;j<2;j++){
  const m=new T.MeshBasicMaterial({side,map:new T.CanvasTexture(createCanvas(W,W/4))});
  const sign=new T.Mesh(new T.PlaneGeometry(1,1),m);
  sign.name='V2_wayfinding';band.add(sign);
 }
 const cases=pieces.map(e=>({...e,band}));
 const merged=mergeWayfindingSigns([band],{cases});
 assert.equal(merged.proof.meshes,1);
 const {geometry}=merged.root.children[0],tags=geometry.attributes.signLayer.array;
 assert.equal(geometry.groups.length,1);
 assert.deepEqual(Array.from(tags.slice(0,8)),[0,0,0,0,1,1,1,1]);
 const stamps=new Set(tags.subarray(8));
 assert.equal(stamps.size,pieces.length);
 for(let j=0;j<pieces.length;j++)assert(stamps.has(j+2.5));
}
// Check each lamp against the original field. Partial bays by the
// hull cannot carry a lens. Neither payload may grow one.
const centres=linerLamps(room),W=4.285,H=4.65,ox=-141,oz=-52.5175106-6.55-3.5*H;
const {cells,U}=cellPlan([room.polygon],[],W,H,ox,oz);
// The first rib borders a partial bay. Cap the interior three.
assert.deepEqual(stations(U).slice(1).map(x=>+(x-X).toFixed(2)),screeningRibs);
const serving=[...cells.values()].filter(({B:[x,z],full})=>
 full&&(Math.round((x-ox)/W)+2*Math.round((z-oz)/H))%4===0);
assert.equal(serving.length,20);
assert.equal(centres.length,serving.length);
for(const {B:[x,z]} of serving)assert(centres.some(({u,v})=>near(u+X,x+W/2)&&near(v+Z,z+H/2)));
const counts=new Set();
for(const compact of [false,true]){
 const pieces=screening([room],bands,compact),axes=[],scan=[],exit=[],gates=[],printers=[],noses=[];
 const mats=new Set();
 const projected=[],source=[],shadows=[],trim=new Set(),chairs=new Set(),turned=new Set(),arrows=new Map();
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
   if(face.every(([,h])=>h>=3.2709&&h<=3.3221)){
    const rib=screeningRibs.find(s=>face.every(([x,,z])=>Math.abs(x-s)<.13&&z>oz-Z-.105&&z<oz-Z+10*H+.105));
    if(rib!==undefined){
     for(const [,h,z] of face)if(near(h,3.271)){
      const seam=(z-oz+Z)/H;
      assert(Math.abs(Math.round(seam)-seam)<.007,'splice on a liner joint');
      turned.add(rib+'/'+Math.round(seam));
     }
     continue;
    }
   }
   if(face.every(([,h])=>[3.267,3.27,3.273,3.305,3.326].some(y=>near(h,y)))){
    const lens=centres.find(({u,v})=>face.every(([x,,z])=>Math.abs(x-u)<1.303&&Math.abs(z-v)<.719));
    assert(lens,'every frame belongs to a real liner light');
    if(!lens.inspection){
     assert(face.every(([x,,z])=>Math.abs(x-lens.u)>=1.015||Math.abs(z-lens.v)>=.473),'keep glass open');
     trim.add(lens);
    }
    continue;
   }
   if(face.every(([,h])=>near(h,inspectionStrip.y)))source.push(...face);
   // Only flat artwork on the receiver may pass through a queue,
   // under a table or beyond the rollers. Hold the painted beam
   // above the room floor and beneath the raised lane stripe.
   if(face.every(([,h,z])=>h>.0309&&h<.0411&&near(h,face[0][1])&&Math.abs(z)<15)){
    const [[x,h,z],[u,,v],[s,,t]]=face;
    assert((v-z)*(s-x)-(u-x)*(t-z)>0,'face the visitor above the deck');
    if(near(h,.031))projected.push(...face);
    if(near(h,.041))shadows.push(...face);
    for(const [u,,w] of face)assert(Math.abs(u)<14&&w>=-14.75);
    continue;
   }
   for(const [x,h,z] of face){
    assert(Math.abs(x)<17&&h>0&&h<=3.461&&Math.abs(z)<26.1);
    if(z>25&&h<2.5)assert(Math.abs(x)>=2,'keep the full four-metre opening');
    // The seat is 0.70 by 0.66, the back 0.12 by 0.68. The
    // paper loop is on the back, away from the sitter.
    if(z>10&&z<14&&h<=1.181){
     const seat=lanes.find(u=>x>u+.84&&x<=u+1.587);
     if(seat!==undefined){
      const dx=x-seat;
      assert(Math.abs(z-12)<.346);
      if(h<.38){
       assert(h>.025&&Math.abs(Math.abs(dx-1.2)-.25)<.034&&Math.abs(Math.abs(z-12)-.25)<.034,'foot profile');
       continue;
      }
      if(h>.55)assert(dx>1.432&&dx<1.587,'no overlap with cushion');
      else assert(dx<1.5551||h>.538&&dx>1.432&&dx<1.564);
      if(near(h,1.18))chairs.add(seat);
      continue;
     }
    }
    // Keep the chair gap open. Below the top only the two existing
    // supports receive faces. Only the edge tape reaches the nosing.
    if(z>10&&z<14&&h<=2.45){
     const side=Math.min(...lanes.map(u=>Math.abs(u-x))),along=Math.abs(z-12);
     if(h<.7601){
      assert(side<.41&&Math.abs(along-1)<.091&&h>.033,'inside drawer profile');
     }else if(h<.8801){
      assert(side<.531&&along<1.206,'flush worktop edge');
     }else assert(side<.525&&h<1.489&&along<1.2);
    }
   }
   const [[x,h,z],[x2,h2],[x3,h3]]=face;
   // The lit tips on the reverse must point at the open centre.
   if(face.every(([,h,z])=>near(z,-.229)&&Math.abs(h-2.732)<.142)){
    const lane=lanes.find(l=>Math.abs(x-l)<.65);
    assert(lane!==undefined);
    const xs=face.map(([u])=>(lane-u)*Math.sign(lane));
    for(let j=0;j<3;j++)if(near(face[j][1],2.732)&&near(xs[j],.567))
     arrows.set(lane,true);
    assert((x2-x)*(h3-h)-(x3-x)*(h2-h)<0,'face aft towards belts');
   }
   // Hold to the prepared posts and 2.20 m nominal opening.
   if(Math.abs(z)<.25){
    const m=lanes.find(u=>Math.abs(u-x)<1.6);
    if(m!==undefined){
     for(const [u,y,v] of face)if(y<2.5&&y>.025){
      const d=Math.abs(u-m);
      // Only the centred sensor print may sit proud of the
      // enamel, and never past the existing lens face.
      if(d<1.0999)assert(Math.abs(v)<.13&&y>.34&&y<2.21&&d>=1.09549);
     }
     if(near(z,.228)&&near(h,2.563)&&near(h2,h)&&near(h3,2.913))scan.push((x+x2)*.5);
    }
   }
   if(z>16&&z<22){
    for(const [u,y,w] of face){
     assert(y>=.0289&&y<.042,'threshold print between the aisle edges and the raised lane stripe');
     assert(Math.abs(u)<4.46);
     const dist=Math.hypot(u,24.92-w);
     assert(dist>5.177&&dist<7.072);
    }
   }
   if(z<-5.4){
    const lane=lanes.find(u=>Math.abs(u-x)<.534);
    assert(lane!==undefined);
    for(const [u,y,w] of face){
     assert(Math.abs(u-lane)<.533&&Math.abs(w+10)<4.53,'stick to the belt');
     assert(y<.78,'do not raise the conveyor above its rollers');
    }
    if(near(h,.279)&&near(h2,.279)&&near(h3,.636))noses.push([z,(x+x2)/2]);
   }
   if(near(h,.981)&&near(h2,h)&&near(h3,1.036)&&near(x,x2))printers.push(x);
   if(near(h,1.151)&&near(h2,h)&&near(h3,1.314)&&near(z,11.971))gates.push(x);
   if(near(z,25.741)&&near(h,2.51)&&near(h2,h)&&near(h3,2.899))exit.push((x+x2)*.5);
   if(near(z,12.742)&&near(h,2.567)&&near(h2,h)&&near(h3,3.206))axes.push((x+x2)*.5);
  }
 }
 const includes=(a,u,w)=>a.some(([x,,z])=>near(u,x)&&near(w,z));
 const {outline,deck:stock}=inspectionStrip;
 for(const [i,[u,w]] of screeningLight().entries()){
  assert(includes(source,...outline[i]));
  assert(includes(projected,u,w));
  assert(w>-1.21,'keep clear of the cable hatches');
 }
 assert.equal(projected.length,(outline.length-2)*3);
 assert.equal(shadows.length,4*17*12,'one cast per gate part, table part, seat part and conveyor');
 const [dx,dz]=beam.ray;
 for(const x of lanes){
  assert(includes(shadows,x+.5,-5.5),'belt foot');
  for(const hand of [-1,1]){
   const jamb=x+hand*1.3;
   assert(includes(shadows,jamb+.222+dx*(inspectionStrip.y-stock),.376+dz*(inspectionStrip.y-stock)),'jack foot');
   assert(includes(shadows,jamb-.2,.21),'gate foot');
   assert(includes(shadows,jamb+.2+dx*(2.9-stock),-.21+dz*(2.9-stock)),'gate crown');
  }
 }
 assert.equal(chairs.size,4);
 assert.equal(trim.size,18);
 assert.equal(turned.size,12);
 assert.equal(arrows.size,4);
 axes.sort((x,y)=>x-y);
 assert.equal(printers.length,4);
 assert(printers.every((x,i)=>near(x,lanes[i]+.072)));
 assert.equal(gates.length,4);
 assert(gates.every((x,i)=>near(x,lanes[i]-.187)));
 for(const end of [-1,1])for(const x of lanes){
  assert(noses.some(([z,u])=>near(z,-10+end*4.52)&&near(u,x)),'both ends of each belt need a letter');
 }
 assert.equal(exit.length,1);
 assert(near(exit[0],0));
 assert.equal(axes.length,4);
 assert.equal(scan.length,4);
 assert(scan.every((x,i)=>near(x,lanes[i])));
 assert(axes.every((x,i)=>near(x,lanes[i])));
 assert.equal(mats.size,pieces.length);
 plateTest(pieces,compact);
 assert(triangles<7400,'desk equipment, trays and directions stay in one run');
 counts.add(triangles);
}
assert.equal(counts.size,1);
console.log('Four passenger desks, overheads registered and standing routes clear.');
