import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {Box3,Vector3,DoubleSide,FrontSide,Mesh,Raycaster} from 'three';
import {COSMO_HEIGHT} from '../src/cosmo-pose.js';
import {BODY,bandOf} from '../src/walk/collision.js';
import {galley,galleySteps} from '../src/walk/galley.js';
import {bayAt,belowOpal} from '../src/walk/service-light.js';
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

// The native worktops and their hobs do not move with the cabinet
// correction. Probe before fitting either long face or the end plates.
function kitchen(mask=255,native=false,ceiling=false,narrow=false){
 const bus=stops(narrow,narrow ? .45833333:0),boxes=[];
 if(ceiling)boxes.push(new Box3().setFromCenterAndSize(at([0,3.45,0]),new Vector3(51,.1,30)));
 let index=0;
 for(const z of [-9,9])for(const x of [-17,-6,5,16]){
  const ready=(mask>>index++ & 1)!==0;
  const box=(y,w,h,d)=>new Box3().setFromCenterAndSize(at([x,y,z]),new Vector3(w,h,d));
  boxes.push(box(.45,7,.9,1.1),box(.94,7.1,.08,1.25));
  if(ready)boxes.push(box(1.02,2,.08,.8));
  if(ready&&native)boxes.push(new Box3().setFromCenterAndSize(
   at([x+2.45,z<0?1.008:1.038,z]),z<0?new Vector3(1.16,.05,.68):new Vector3(1.12,.11,.50)));
 }
 return {raycast(ray,far){
  const original=bus.raycast(ray,far);
  let distance=original?.distance??Infinity;
  for(const box of boxes){
   const a=ray.intersectBox(box,new Vector3());
   if(a)distance=Math.min(distance,a.distanceTo(ray.origin));
  }
  return distance<=far?{distance,normal:ray.direction.clone().negate()}:null;
 }};
}
function rangeCheck(mask,native=false,ceiling=false){
 const bus=kitchen(mask,native,ceiling),g=galley([room],bands,bus),m=phone([room],bands,bus);
 const cards=new Array(8).fill(0),totals=new Array(8).fill(0),names=new Array(8).fill(0),apron=new Array(8).fill(0);
 assert.equal(g.length,mask?5:4);
 assert.equal(g.length,m.length);
 const a=new Vector3(),[ox,oy,oz]=origin;
 for(let i=0;i<g.length;i++){
  const page=g[i].o.geometry,p=page.attributes.position;
  assert.deepEqual(m[i].o.geometry.attributes.position.array,p.array);
  assert.deepEqual(m[i].o.geometry.index.array,page.index.array);
  assert.equal(page.attributes.uv.count,p.count);
  for(const q of page.attributes.uv.array)assert(q>=0&&q<=1);
  const bins=[];
  for(let j=0;j<p.count;j++){
   a.fromBufferAttribute(p,j);
   const x=a.x-ox,y=a.y-oy,z=a.z-oz;
   if(z<-10.7){bins.push(-1);continue;}
   const dock=Math.round((x+17)/11),idx=dock+(z>0?4:0);
   const u=Math.abs(x-(11*dock-17)),v=Math.abs(Math.abs(z)-9);
   if(y>3){
    assert(ceiling&&Math.abs(x-(11*dock-17.5))<2.323&&v<=.60&&y>=3.22&&y<=3.398,'Intake above its island');
    assert(y-(3.4-BODY.height+COSMO_HEIGHT)>.065,'Clear a jump against the original ceiling');
    assert((mask>>idx & 1)!==0,'An absent hob leaves no overhead');
    bins.push(-2);
    continue;
   }
   assert(u<=3.551&&v<=.631&&y>.008&&y<1.664,'Range hardware within original lip');
   assert((mask>>idx & 1)!==0,'A missing hob leaves no fittings');
   if(y>=.98){
    const dx=x-(11*dock-17);
    if(idx>=4&&dx>1.6){
     assert(Math.abs(dx-2.45)<.628&&v<.326,'Cutlery and plates on the cloth');
    }else if(dx>1.6&&v<.35){
     assert(idx<4&&Math.abs(dx-2.45)<.589&&v<.349,'Preparation stays on its board');
    }else if(dx>1.6){
     // The clip base sits outside the .68 m cutting board and
     // within the back rail, including its lower return.
     assert(idx===1&&dx>2&&dx<2.86&&v>=.35&&v<.59,'Order at the soup table');
     cards[idx]++;
    }else assert(u<2.51&&v<=.48,'Cookware on the worktop');
   }
   bins.push(idx);
   if(i===4)names[idx]++;
  }
  const ix=page.index.array;
  for(let j=0;j<ix.length;j+=3){
   const a=bins[ix[j]];
   assert.equal(a,bins[ix[j+1]]);
   assert.equal(a,bins[ix[j+2]]);
   if(a>=0){
    totals[a]++;
    if([0,1,2].every(k=>p.getY(ix[j+k])-oy<.98))apron[a]++;
   }
  }
 }
 for(let i=0;i<8;i++){
  const active=mask>>i&1;
  assert.equal(names[i],active*12);
  assert.equal(apron[i],active*248);
  if(i===1&&active){
   assert(cards[i]>240&&cards[i]<620);
   assert(totals[i]>(native?1210:1610)&&totals[i]<(native?1240:1660));
  }else{
   assert.equal(cards[i],0);
   if(active&&i<4)assert(totals[i]>(native?860:1260)&&totals[i]<(native?940:1350));
   if(active&&i>=4)assert(totals[i]>(native?1230:1560)&&totals[i]<(native?1450:1780));
  }
 }
 const mesh=new Mesh(g[0].o.geometry);
 for(let i=0;i<8;i++)if(mask>>i&1){
  const x=i%4*11-17,z=i<4?-9:9;
  for(const u of [-2,-.5,1]){
   const hit=new Raycaster(at([x+u,2,z]),new Vector3(0,1,0)).intersectObject(mesh)[0];
   if(ceiling)assert(hit&&hit.distance>=1.22&&hit.distance<1.24,'Upwards from each pan, the filter');
   else assert(!hit,'No ceiling leaves no unattached grille');
  }
  if(i<4){
   const test=(u,v,top)=>{
    const hit=new Raycaster(at([x+2.45+u,1.33,z+v]),new Vector3(0,-1,0)).intersectObject(mesh)[0];
    assert(hit&&Math.abs(1.33-hit.distance-top)<.006,'Supported serving end at '+[i,u,v,top]);
   };
   test(.325,.144,1.063); // knife grip
   test(.37,-.16,1.269); // pepper
   test(-.41,.23,1.035); // groove inset
   if(!native)test(-.3,-.12,1.141); // fresh produce on a bare counter
  }
  if(i>=4){
   for(const a of [-.32,.21]){
    // The blue line around the porcelain must not break between
    // two adjacent vertices of the original 178 mm plate.
    for(let k=0;k<32;k++){
     const dir=new Vector3(Math.cos(k*Math.PI/16),0,Math.sin(k*Math.PI/16));
     const o=at([x+2.45+a,1.010,z+.045]).addScaledVector(dir,.21);
     const tip=new Raycaster(o,dir.negate()).intersectObject(mesh)[0];
     assert(tip&&tip.distance<.031,'Bottom dish, complete rim');
    }
   }
   for(const [a,b,h] of [[-.32,.045,[1.174,1.193,1.118,1.248][i-4]],[.21,.045,1.128],[.451,-.16,1.513]]){
    const hit=new Raycaster(at([x+2.45+a,1.62,z+b]),new Vector3(0,-1,0)).intersectObject(mesh)[0];
    assert(hit&&Math.abs(1.62-hit.distance-h)<.008,'Sample, service stack and central spoon at '+[i,a,b,h]);
   }
  }
  // The warming plate reaches each pan from the original worktop.
  for(const u of [-2,-.5,1]){
   const origin=at([x+u,1.29,z]);
   const hit=new Raycaster(origin,new Vector3(0,-1,0)).intersectObject(mesh)[0];
   assert(hit&&hit.distance>.19&&hit.distance<.26,'Each pan sits on the warming plate');
  }
  // Both open pans are visible from the guest aisle. Every other
  // pot has a raised bar handle centred over its lid.
  for(const u of [-2,-.5,1]){
   const hit=new Raycaster(at([x+u,1.71,z]),new Vector3(0,-1,0)).intersectObject(mesh)[0];
   const broth=(i===1&&u===-.5)||(i===2&&u===-2);
   assert(hit&&Math.abs(hit.distance-(broth ? .364:.261))<.012,'Ladle and centre grip kept apart');
  }
 }
 mesh.material.dispose();
 return totals;
}
rangeCheck(0);
rangeCheck(0x25,false,true);
const full=rangeCheck(255,true,true),light=rangeCheck(255);
for(let i=0;i<4;i++)assert(light[i]>full[i]&&light[i]<full[i]+440,'Use the supplied board and produce');
for(let i=4;i<8;i++)assert(light[i]>full[i]&&light[i]<full[i]+420,'Use the supplied plates and holder');
console.log('Range triangles, bare',light.join(' '),'fitted',full.join(' '));

// The galley is narrower behind the desktop door. Each deck fitting,
// including the far turn of the light, belongs to the actual footprint.
for(const compact of [true,false]){
 const [ox,oy,oz]=origin;
 const left=-26,right=compact?26:23.76,front=compact?-17:-14.75;
 const polygon=[[left,front],[left,17.42],[right,24.96],[right,front]].map(([x,z])=>[x+ox,z+oz]);
 const wet={...room,polygon},bus=kitchen(255,!compact,true,!compact);
 const pages=(compact?phone:galley)([wet],bands,bus),plate=pages.find(v=>v.platePrint);
 assert(plate&&plate.map===pages[0].map&&plate.platePrint==='bonded');
 assert.equal(pages.length,6);
 const key=bayAt(ox,oy+.006,oz);
 assert.equal(key?.source,'galley pass opal');
 assert.equal(key.tone,'lavender');
 assert.equal(bayAt(ox,oy+.006,oz+front-.01),undefined);
 assert.equal(bayAt(ox,oy+.006,oz+front+.01),key);
 assert.equal(bayAt(ox-24,oy+.006,oz+19),undefined,'Keep the curved edge');
 assert.equal(bayAt(ox,oy+4,oz),undefined);
 assert.equal(belowOpal(ox,oy+1.4,oz),true);
 const upper=new Mesh(pages[0].o.geometry),floor=new Mesh(plate.o.geometry);
 const down=new Vector3(0,-1,0),up=new Vector3(0,1,0);
 const read=(mesh,x,z,dir)=>new Raycaster(at([x,2.015,z]),dir).intersectObject(mesh)[0]?.point?.y-oy;
 const test=(x,z,h)=>assert(Math.abs(read(floor,x,z,down)-h)<.00012,'Deck print at '+[x,z,h]);
 for(const x of [-18,-5,0,5,14]){
  for(const z of [-11.275,6.725]){
   const h=read(upper,x,z,up);
   assert(Math.abs(h-3.235)<.00018,'One continuous lens');
   const [u,v]=key.ray;
   const px=x+u*(h-.013),pz=z+v*(h-.013);
   if(x===0)test(px,pz,.013);
   if(x===0)test(px,pz+1.48,.01);
  }
 }
 // Leave no old strip closer to the cook than the new assembly.
 for(const z of [-12,-6,0,6,12]){
  for(const x of [-21.45,-16,-.47,18.7,21.48]){
   const y=read(upper,x,z,up);
   assert(y>3.218&&y<3.247,'Old lights sealed inside the return '+[x,z,y]);
  }
 }
 test(-20.61,0,.013); // return around the end of both passes
 const p=plate.o.geometry.attributes.position;
 for(let j=0;j<p.count;j++){
  const x=p.getX(j)-ox,z=p.getZ(j)-oz;
  assert(x>=left-.001&&x<=right+.001&&z>=front-.001&&z<=17.43+(x-left)*7.54/(right-left),'Stay in the room at '+[x,z]);
 }
 // Just beyond the working face of each hob the shadow interrupts the light.
 for(const z of [-9,9])for(const x of [-17,-6,5,16]){
  // At x=5 the moved bread cabinet also casts across the back rail.
  test(x,z-.87,!compact&&z<0&&x===5 ? .018:.013);
  test(x,z+.96,.018);
  test(x,z+1.35,.013);
 }
 upper.material.dispose();floor.material.dispose();
}
