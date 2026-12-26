import assert from 'node:assert/strict';
import * as T from 'three';
import {v1Frame,frame} from '../src/plan/rooms.js';
import {createSurgeryArms,BAYS,CAPSULES} from '../src/walk/surgery.js';
import {dressPivots} from '../src/walk/suite-pivots.js';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {suiteEnamel} from '../src/walk/suite-enamel.js';
import {bandOf} from '../src/walk/collision.js';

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

// Finish follows the room frame. Verify both cart bodies with the
// orientation in the ship and after a quarter turn.
globalThis.document={createElement:()=>createCanvas(512,128)};
globalThis.Path2D=Path2D;
const [X,Y,Z]=room.origin,deck={deck:5},bands=new Map([[bandOf(Y+.25),deck]]);
assert.deepEqual(suiteEnamel([],bands,false,BAYS),[]);
for(const compact of [false,true])for(const turn of [0,Math.PI/2]){
 const frame={...room,yaw:room.yaw+turn},s=Math.sin(frame.yaw),c=Math.cos(frame.yaw);
 const place={id:owner,frame,y:Y,deck:5},sheets=suiteEnamel([place],bands,compact,BAYS);
 assert.deepEqual(suiteEnamel([place],new Map(),compact,BAYS),[]);
 const driven=new Set(),services=new Set(),jambs=new Set(),walls=new Set(),hinges=new Set(),carts=new Set(),feet=new Set(),readers=new Set(),covers=new Set();
 let triangles=0,pools=0,casts=0,lenses=0,tabs=0;
 for(const {map,o,band,side,printed,doors} of sheets){
  assert.equal(band,deck);
  assert(printed&&!doors.length);
  assert.equal(side,compact?T.DoubleSide:T.FrontSide);
  assert.equal(map.image.width,512);
  assert.equal(map.image.height,128);
  const g=o.geometry,{position:v,uv}=g.attributes;
  assert.equal(v.count,uv.count);
  assert(v.array.every(Number.isFinite));
  assert(uv.array.every(n=>n>=0&&n<=1));
  assert(g.index.array.every(j=>j<v.count));
  triangles+=g.index.count/3;
  for(let j=0;j<v.count;j++){
   const dx=v.getX(j)-X,dz=v.getZ(j)-Z,u=c*dx-s*dz,y=v.getY(j)-Y,w=s*dx+c*dz;
   if(y<.05){
    assert(y>=.013&&Math.abs(u)<25&&w>=(compact?-16.941:-13.501)&&w<15.849,'deck print clear of joining rooms');
    if(y<.016)pools++;
    else if(y<.021)casts++;
    continue;
   }
   if(w>15.81){
    const wall=compact?16.95:15.85;
    assert(w>wall-.020&&w<wall-.005&&y<3.211&&y>.12,'inner face of return');
    assert(Math.abs(u)>2.001&&Math.abs(u)<5.81,'doorway stays open');
    jambs.add(Math.sign(u));
    continue;
   }
   if(y>3){
    const pivot=BAYS.findIndex(([x,z])=>Math.abs(u-x)<.5&&Math.abs(w-z-.15)<3.3);
    if(pivot!==-1&&Math.abs(w)<9.7){
     const dz=w-BAYS[pivot][1]-.15;
     assert(y>=3.227&&y<=3.401,'above the turning stem');
     assert(Math.abs(w)>=5.85&&dz*Math.sign(w)<.5,'ends on the secondary strip');
     driven.add(pivot);
     continue;
    }
    assert(y>=3.134&&y<3.391&&Math.abs(u)<21&&Math.abs(w-12)<1.64,'on strip');
    if(Math.abs(y-3.148)<.0003)lenses++;
    if(Math.abs(y-3.135)<.0003)tabs++;
    continue;
   }
   const unit=BAYS.findIndex(([x,z])=>Math.abs(u-x+4.75)<.38&&Math.abs(w-z)<.42);
   if(unit!==-1){
    const [x,z]=BAYS[unit];
    const f=u-x+4.75,t=(w-z)*Math.sign(z);
    assert(y>.125&&y<1.421);
    assert(f>.353&&f<.366&&Math.abs(t)<.325||
     Math.abs(f)<.26&&t>.402&&t<.413,'case side or back, never across the readings');
    services.add(unit);
    continue;
   }
   const bay=BAYS.findIndex(([x,z])=>Math.abs(u-x+6)<.075&&w*Math.sign(z)>3.98);
   if(bay!==-1){
    const [x,z]=BAYS[bay],delta=Math.abs(u-x+6);
    assert(Math.abs(w)<(compact||z>0?14.001:12.501)&&y>=.028&&y<2.80,'printed partition or jamb');
    if(Math.abs(w)<4.002)assert(delta<.073,'end cap');
    else assert(delta>.052&&delta<.068,'face of the partition');
    walls.add(bay);
    continue;
   }
   const i=BAYS.findIndex(([x,z])=>Math.abs(u-x-2)<.46&&Math.abs(w-z+1)<.46);
   if(i===-1){
    const b=BAYS.findIndex(([x,z])=>Math.abs(u-x)<.75&&Math.abs(w-z)<1.34);
    assert(b!==-1,'existing bed or tray');
    const [x,z]=BAYS[b];
    if(Math.abs(w-z-.37)<.07&&Math.abs(u-x)<.63){
     assert(Math.abs(u-x)<.586&&y>=.583&&y<1.406,'stay on the canopy');
     if(y<.848)assert(Math.abs(u-x)>.475,'leave the resting surface clear');
     else assert(Math.hypot(u-x,y-.82)>.51,'leave the glass clear');
     hinges.add(b);
     continue;
    }
    if(y<.8){
     const depth=(y-.42)*Math.sin(.25)-(w-z+1.2)*Math.cos(.25);
     assert(Math.abs(u-x)<.302&&depth>.091&&depth<.103);
     feet.add(b);
    }else{
     assert(Math.abs(w-z-.45)<.235&&Math.abs(y-1.1)<.15);
     const xx=u-x;
     if(xx<.7){
      assert(xx>=.663&&xx<.669,'inside glass inlay');
      readers.add(b);
     }else{
      assert(xx>.725&&xx<.735,'back plate');
      covers.add(b);
     }
    }
    continue;
   }
   assert(y>=.06&&y<=.814);
   const [x,z]=BAYS[i];
   if(compact)assert(Math.hypot(u-x-2,w-z+1)<.455,'keep the rounded corners clear on phone');
   if(y>.801)carts.add(i);
  }
 }
 assert.equal(driven.size,6);
 assert.equal(services.size,6);
 assert.equal(jambs.size,2);
 assert.equal(walls.size,6);
 assert.equal(hinges.size,6);
 assert.equal(carts.size,6);
 assert(feet.size===6&&readers.size===6&&covers.size===6);
 assert.equal(tabs,4*3*4*2);
 assert.equal(lenses,pools);
 assert(lenses===44&&casts>650);
 assert(sheets.length<=9&&triangles<=8240);
}
// The same vertices and key produce ceiling glass and the one pool.
// Each bay must have its bed inside the lit field, not on a break.
const {keyAt,roomKeys}=await import('../src/walk/light-sources.js');
const {railAperture,suiteFootprint,lampHeight}=await import('../src/walk/suite-light.js');
const opal=railAperture(),print=suiteFootprint(),{ray}=roomKeys.suite;
assert.equal(keyAt(X,Y,Z),roomKeys.suite);
assert.notEqual(keyAt(X,Y,Z+17.1),roomKeys.suite);
assert.equal(opal.length,print.length);
for(const [i,panel] of opal.entries()){
 if(i){
  assert.deepEqual(panel[0],opal[i-1][1]);
  assert.deepEqual(panel[3],opal[i-1][2]);
 }
 for(const [j,xy] of panel.entries())for(let k=0;k<2;k++){
  assert(Math.abs(xy[k]+ray[k]*(lampHeight-.006)-print[i][j][k])<1e-8);
 }
}
for(const [x,z] of BAYS)if(z>0){
 assert(print.some(([a,b,,d])=>x>a[0]&&x<b[0]&&z>a[1]&&z<d[1]));
}
