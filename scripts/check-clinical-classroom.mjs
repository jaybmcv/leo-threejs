import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import * as T from 'three';
import {launchDFitout} from '../src/v2/launch-d-fitout.js';
import {bayAt} from '../src/walk/service-light.js';
import {bandOf,BODY} from '../src/walk/collision.js';
import {phoneClassroomSteps} from '../src/walk/clinical-classroom.js';
import {EAR_CLASSROOM,workrooms} from '../src/walk/ship-workroom-plan.js';
import {panorama} from '../src/walk/ship-workroom-panels.js';

globalThis.Path2D=Path2D;
globalThis.document={createElement:()=>createCanvas(8,8)};
const room={id:EAR_CLASSROOM,deck:5,y:-23.7,height:3.5,frame:{origin:[98,-23.7,-49.5],yaw:0},
 name:'Clinical skills and training 3',
 door:{center:[89.1,-23.7,-46.3],outward:[-1,0],width:3.2},launchD:{kind:'study',variant:1},
 polygon:[[89.1,-55.9],[106.9,-55.9],[106.9,-43.1],[89.1,-43.1]]};
const band={},bands=new Map([[bandOf(room.y+.25),band]]);
function collect(rooms,levels=bands){
 const steps=phoneClassroomSteps(rooms,levels);
 let a=steps.next();
 while(!a.done)a=steps.next();
 return a.value;
}
assert.deepEqual(collect([]),[]);
assert.deepEqual(collect([room],new Map()),[]);
const all=collect([room]);
const pieces=all.filter(p=>!p.platePrint);
assert.equal(all.length,11);
assert.equal(all[10].map,all[0].map);
for(const p of pieces){
 assert.equal(p.band,band);assert.equal(p.side,T.DoubleSide);assert.ok(p.printed);
 assert.deepEqual(p.doors,[]);
 const g=p.o.geometry;
 g.computeBoundingBox();
 assert.ok(g.boundingBox.min.toArray().every(Number.isFinite)&&g.boundingBox.max.toArray().every(Number.isFinite));
 assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
}

// The mount has a different depth to the desktop's. No light leaks
// around the art and no cut through the rim at the wall stop.
const frame=new T.Box3(),corner=new T.Vector3();
const stock=pieces[0].o.geometry.attributes.position;
for(let j=0;j<stock.count;j++){
 corner.fromBufferAttribute(stock,j);
 if(corner.z < -55.7)frame.expandByPoint(corner);
}
const tiles=pieces.slice(1,7).map(e=>e.o.geometry.boundingBox);
assert.equal(tiles.length,6);
const pitch=4*Math.PI/180;
const near=.2*(Math.cos(pitch)+Math.sin(pitch)*Math.tan(Math.PI*35/180));
assert.ok(55.9+frame.max.z<BODY.radius+.05-.12-near-.001);
assert.ok(Math.abs(frame.min.x-96.485)<.0001&&Math.abs(frame.max.x-100.965)<.0001);
const proof=createCanvas(768,240);
panorama(proof.getContext('2d'),workrooms.get(room.id),768,240);
for(let i=0;i<6;i++){
 const e=pieces[1+i],box=tiles[i],c=i%2,r=Math.floor(i/2);
 const onSheet=e.map.image.getContext('2d');
 assert.ok(Math.abs(box.max.z+55.843)<.0001);
 if(c)assert.equal(box.min.x,tiles[i-1].max.x);
 if(r)assert.equal(box.max.y,tiles[i-2].min.y);
 // Reconstruct the page centre from the vertices actually uploaded.
 const uv=e.o.geometry.attributes.uv;
 const x=Math.round(256*(uv.getX(0)+uv.getX(2))),y=Math.round(128-64*(uv.getY(0)+uv.getY(2)));
 const sample=onSheet.getImageData(x,y,1,1).data;
 const ref=proof.getContext('2d').getImageData(2+(c+.5)*382,2+(r+.5)*236/3,1,1).data;
 assert.ok(sample[3]===255&&sample.every((v,j)=>Math.abs(v-ref[j])<9),'forest crop '+i);
}
// Compare both original mounts with the prepared fitout recipe.
const desks=launchDFitout({rooms:[room],circulation:{corridors:[]}}).parts;
const screens=desks.filter(o=>o.part==='console_screen');
assert.equal(screens.length,2);
for(const [i,s] of screens.entries()){
 const [x,y,z]=s.at;
 const top=desks.filter(o=>o.part==='desk_top')[i];
 let grounded=false;
 for(let j=0;j<stock.count;j++){
  corner.fromBufferAttribute(stock,j);
  if(Math.abs(corner.x-x)<.106&&Math.abs(corner.z-z)<.205&&Math.abs(corner.y-top.at[1]-top.size[1]/2)<.002)grounded=true;
 }
 assert.ok(grounded,'screen foot meets existing desk');
 for(const [row,page] of pieces.slice(7,10).entries()){
  const a=page.o.geometry.attributes.position;
  assert.equal(a.count,8,'both displays use the same sheet');
  for(let v=i*4;v<i*4+4;v++){
   assert.ok(Math.abs(a.getZ(v)-z)<.5);
   const separation=(a.getX(v)-x)*(row===2?1:-1)-s.size[2]/2;
   assert.ok(separation>.006&&separation<.014,'facing must clear its own blue insert');
   if(row===0)assert.ok(a.getY(v)>=y-.001);
   if(row===1)assert.ok(a.getY(v)<=y+.001);
  }
 }
}
// Sample the display at the 256 px width of the compact sign layer.
// Keep three distinct labels and leave clear paper at the fold.
const page=createCanvas(256,120).getContext('2d');
page.drawImage(pieces[7].map.image,0,0,512,120,0,0,256,60);
page.drawImage(pieces[8].map.image,0,8,512,120,0,60,256,60);
const rows=page.getImageData(28,0,67,120).data;
const occupied=y=>{
 let text=0;
 for(let i=4*y*67;i<4*(y+1)*67;i+=4)if(rows[i]>149&&rows[i+1]>130)text++;
 return text>1;
};
assert.ok(!occupied(59)&&!occupied(60),'letter across centre cut');
for(const start of [46,65,85]){
 const lines=Array.from({length:14},(_,k)=>start+k).filter(occupied);
 assert.ok(lines.length>=6,'small type lost in phone downsample');
}
// The base is still above an existing desk collider and clear of
// the face of the monitor. The relief has the desktop mould's height.
for(const {at:[x,y,z],size:[w,h,depth]} of desks.filter(o=>o.part==='desk_top')){
 const base=new T.Box3(),cast=new T.Box3();
 const board=new T.Box3();
 let caps=0,selected;
 const indices=pieces[0].o.geometry.index;
 // Count only the cutaway and its stand. Two clipped colours can
 // share an edge but must never carry two copies of a whole face.
 const inside=new Set();
 for(let i=0;i<stock.count;i++){
  corner.fromBufferAttribute(stock,i);
  // The bank is on the student's right and the front row of keys
  // clears the edge. Read the actual toggled position for each desk.
  if(Math.abs(corner.y-y-.104)<.00001&&corner.z>z-.03&&corner.z<z+.76&&corner.x<x-.065&&corner.x>x-.3){
   board.expandByPoint(corner);
   caps++;
  }
  if(Math.abs(corner.x-x)<depth/2&&Math.abs(corner.y-y-.114)<.00001&&Math.abs(corner.z-z-1.012)<.00001)selected=corner.x-x;
  if(corner.z<z-1.1||corner.z>z-.48||Math.abs(corner.x-x)>.45)continue;
  const v=corner.y-y;
  if(v>.05&&v<.70&&Math.hypot(corner.z-z+.75,corner.x-x)<.267)inside.add(i);
  if(v>.051&&v<.138&&Math.hypot(corner.z-z+.75,corner.x-x)<.265)base.expandByPoint(corner);
  if(v>.14&&v<.70&&corner.z<z-.54)cast.expandByPoint(corner);
 }
 assert.equal(caps,4*(4*12-8+1));
 assert.ok(board.min.z>z-.004&&board.max.z<z+.755);
 assert.ok(board.min.x>x-depth/2&&board.max.x<x-.065);
 assert.ok(Math.abs(selected-((x<98 ? .176 : .032)+.011))<1e-5);
 let total=0;
 const faces=new Set();
 for(let i=0;i<indices.count;i+=3){
  const tri=[indices.getX(i),indices.getX(i+1),indices.getX(i+2)];
  if(!tri.every(j=>inside.has(j)))continue;
  const key=tri.sort((a,b)=>a-b).join('/');
  assert.ok(!faces.has(key),'painted a triangle twice');
  faces.add(key);
  total++;
 }
 assert.ok(total>0&&total<2150,'keep a complete relief below 2150 triangles');
 assert.ok(base.max.x-base.min.x>.51&&base.max.z-base.min.z>.51);
 assert.ok(Math.abs(base.min.y-(y+h/2+.0065))<.0001);
 assert.ok(cast.max.y>y+.67&&cast.min.y<y+.17);
 for(const block of [cast,base]){
  assert.ok(block.min.x>x-depth/2&&block.max.x<x+depth/2);
  assert.ok(block.min.z>z-w/2&&block.max.z<z-.47);
 }
}
// Both back clamps meet the existing pin below the convex back of
// the mould. Inspect the assembled face, allowing for its rotation.
for(const {at:[x,y,z]} of desks.filter(o=>o.part==='desk_top')){
 const angle=x<98?.49:.225,c=Math.cos(angle),s=Math.sin(angle);
 let pin=0,head=0;
 for(let i=0;i<stock.count;i++){
  corner.fromBufferAttribute(stock,i);
  const dx=corner.x-x,dz=corner.z-z+.75,v=corner.y-y+.0065;
  const u=-dx*s-dz*c,d=dx*c-dz*s;
  if(Math.abs(u)>.14||v<.16||v>.48||d<.043||d>.4)continue;
  if(Math.abs(d-.044)<.00001&&Math.abs(v-.164)<.00001)pin++;
  if(Math.abs(d-.113)<.00001){
   assert.ok(Math.abs(Math.hypot(u-.066,v-.405)-.048)<.00001);
   head++;
  }
  assert.ok(dx<.19,'back clamp intersects monitor');
 }
 assert.equal(pin,2);assert.equal(head,12);
}
// Identify the feet and backs at their original placement. A desk
// chair is a separate part, 1.30 m behind the top. Test the desk
// envelope below without mistaking the chair for its supports.
const seats=desks.filter(o=>o.part==='seat_cushion');
const chairs=new Set();
assert.equal(seats.length,4);
for(const {at:[x,,z]} of seats){
 const chair=new T.Box3(),cuff=new T.Box3();
 let pan=0,port=0;
 for(let i=0;i<stock.count;i++){
  corner.fromBufferAttribute(stock,i);
  if(Math.abs(corner.x-x)>.5||Math.abs(corner.z-z)>.5)continue;
  if(corner.y>room.y+1.25)continue;
  const h=corner.y-room.y;
  chairs.add(i);
  chair.expandByPoint(corner);
  if(h<.05)cuff.expandByPoint(corner);
  if(h>.57&&h<.575)pan++;
  if(x-corner.x>.388&&Math.abs(corner.z-z)<.18){
   // The rear trim and the catches stay outside this panel.
   assert.ok(h<.68||h>.949,'solid rib across tail insert');
   if(Math.abs(x-corner.x-.393)<1e-5)port++;
  }
 }
 assert.equal(port,4);
 assert.ok(pan>=8&&cuff.max.z-cuff.min.z>.48&&cuff.min.y<room.y+.01);
 assert.ok(chair.max.y>room.y+1.03&&chair.max.y<room.y+1.09);
 assert.ok(chair.min.x>x-.405&&chair.max.x<x+.315);
 assert.ok(chair.min.z>z-.37&&chair.max.z<z+.37);
}
// Drawer faces must cover the cabinet on the student's right. No
// projection into the aisle, or shallow face in the seat's knee room.
for(const {at:[x,,z],size:[w,,depth]} of desks.filter(o=>o.part==='desk_top')){
 const {at:[u,,v],size:[cw,,cd]}=desks.find(o=>o.part==='desk_cabinet'&&Math.abs(o.at[0]-x)<.01);
 const pulls=new Set(),leg=new T.Box3(),shoe=new T.Box3(),side=new T.Box3();
 for(let i=0;i<stock.count;i++){
  corner.fromBufferAttribute(stock,i);
  const a=corner.x-x,b=corner.y-room.y,c=corner.z-z;
  if(b>.754||Math.abs(a)>2||chairs.has(i))continue;
  assert.ok(Math.abs(a)<depth/2&&Math.abs(c)<w/2&&b>0,'fit under the actual top');
  assert.ok(a>.28||c>.55||c<-.88,'keep the knee well clear');
  if(c<-.88)leg.expandByPoint(corner);
  if(c>.55&&b<.06)shoe.expandByPoint(corner);
  if(corner.z>v+cw/2+.003)side.expandByPoint(corner);
  if(Math.abs(a+.413)<1e-5){
   pulls.add(Math.round(b*5));
   assert.ok(corner.x<u-cd/2&&Math.abs(corner.z-v)<cw/2);
  }
 }
 assert.equal(pulls.size,3);
 assert.ok(side.min.x<u-cd/2-.005&&side.max.x>u+cd/2,'case returns to the front and back');
 assert.ok(side.min.y<room.y+.05&&side.max.y>room.y+.73,'no unframed edge beside the drawers');
 assert.ok(leg.min.y<room.y+.008&&leg.max.y>room.y+.735);
 assert.ok(shoe.min.y<room.y+.018&&shoe.max.y>room.y+.03);
}
// The local strip and its screen leave a return between them. Its
// side cheeks stop short of the two-sided monitor. No metal in front
// of the three labels even where the frame and the aperture meet.
for(const s of screens){
 const [x,,z]=s.at;
 const opal=new T.Box3();
 let left=0,right=0,lip=0;
 for(let i=0;i<stock.count;i++){
  corner.fromBufferAttribute(stock,i);
  const h=corner.y-room.y;
  if(Math.abs(x-corner.x)>1.5||h<.92)continue;
  if(h>1.484&&h<1.50)opal.expandByPoint(corner);
  if(Math.abs(corner.z-z)>1.14&&Math.abs(corner.z-z)<1.2&&corner.x<x-.06){
   assert.ok(h>=1.531,'lip clears diffuser');
   lip++;
  }
  if(h>.945&&h<1.471&&corner.x>x+.049){
   if(corner.z>z+.501)right++;
   else if(corner.z<z-.501)left++;
   else assert.fail('rear placard covered');
  }
 }
 assert.ok(left&&right);
 assert.ok(lip>=4);
 assert.ok(opal.max.z-opal.min.z>2.08&&opal.max.z-opal.min.z<2.12);
 assert.ok(opal.min.y-s.at[1]>.30&&opal.max.x<s.at[0]+.05);
}
// View the console along its end and through the old gap above
// the screen. Each exposed post must have its own inset and pivot.
for(const {at:[x,,z],size:[width,,depth]} of desks.filter(o=>o.part==='desk_top')){
 const {index:indices,attributes:{uv}}=pieces[0].o.geometry;
 for(const side of [-1,1]){
  const stockOnSide=new Set();
  for(let i=0;i<stock.count;i++){
   const v=corner.fromBufferAttribute(stock,i);
   // The mural at the end of the aisle shares the same batch.
   if(Math.abs(v.x-x)>1||Math.abs(v.z-z)>2||v.y<room.y+.855||v.y>room.y+1.61||(v.z-z)*side<1.177)continue;
   assert.ok(Math.abs(v.x-x)<depth*.5&&Math.abs(v.z-z)<width*.5,'end stays over the top');
   stockOnSide.add(uv.getX(i)+'/'+uv.getY(i));
  }
  assert.ok(stockOnSide.size>=4,'a flat end post');
 }
 // Opal and lower return must not share a face at .307.
 let reverse=0;
 for(let i=0;i<stock.count;i++){
  const v=corner.fromBufferAttribute(stock,i);
  if(Math.abs(v.z-z)>1.12||Math.abs(v.x-x-.307)>.00001||v.y<room.y+1.47)continue;
  reverse++;
 }
 assert.equal(reverse,16,'second plane at the back of the diffuser');
 const ray=new T.Ray(),A=new T.Vector3(),B=A.clone(),C=A.clone();
 ray.direction.set(1,0,0);
 for(const u of [-.91,-.52,-.30,.31,.52,.92]){
  ray.origin.set(x,room.y+1.474,z+u);
  let met=false;
  for(let i=0;i<indices.count;i+=3){
   A.fromBufferAttribute(stock,indices.getX(i));
   B.fromBufferAttribute(stock,indices.getX(i+1));
   C.fromBufferAttribute(stock,indices.getX(i+2));
   if(ray.intersectTriangle(A,B,C,false,corner)&&corner.x-x>.223&&corner.x-x<.309){met=true;break;}
  }
  assert.ok(met,'line of sight between the monitor and the hood');
 }
 // Rays from the back of the first machine pass the near edge
 // of a wing then diverge towards the model on the opposite side.
 // Seal both seams even with the observer touching the worktop.
 for(const side of [-1,1])for(const h of [1.07,1.30,1.422,1.446]){
  ray.direction.set(-1,-.23,side*.94);
  for(const edge of [.49,.505,.516]){
   ray.origin.set(x+.38,room.y+h,z+side*(edge-.061*.94));
   let met=false;
   for(let i=0;i<indices.count;i+=3){
    A.fromBufferAttribute(stock,indices.getX(i));
    B.fromBufferAttribute(stock,indices.getX(i+1));
    C.fromBufferAttribute(stock,indices.getX(i+2));
    if(ray.intersectTriangle(A,B,C,false,corner)&&corner.x>x+.26){met=true;break;}
   }
   assert.ok(met,'visible through the rear fold at '+edge);
  }
 }
}
// The drawing shares the swatch sheet. Only one of the benches
// should carry a note. Pins and all other polygons sample solids.
const traced=[];
for(let i=0;i<stock.count;i++){
 if(pieces[0].o.geometry.attributes.uv.getX(i)>.25){
  corner.fromBufferAttribute(stock,i);
  traced.push(corner.x);
 }
}
assert.equal(traced.length,4);
assert.ok(traced.every(x=>Math.abs(x-96.205)<.0001));
// The lamp and pool are independently read back from the geometry.
// Follow the two shoulders and waist along the receiver. No extra
// room term in the program compiled for cats or residents.
const key=bayAt(97,room.y+.006,-52);
assert.equal(key.source,'clinical teaching spine');
assert.equal(key.tone,'lavender');
assert.ok(key.ray[0]>0&&key.ray[1]<0&&key.source&&key.pieces.length);
assert.notEqual(bayAt(88.97,room.y,-52),key);
assert.notEqual(bayAt(91,room.y+4,-52),key);
const deck=all[10].o.geometry.attributes.position;
assert.ok(all[10].platePrint);
assert.deepEqual(all.filter(p=>p.lining),[all[10]]);
const pts=(p,at)=>Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i))
 .filter(v=>Math.abs(v.y-room.y-at)<1e-5);
const lens=pts(stock,3.048),pool=pts(deck,.014);
assert.equal(lens.length,16);
assert.equal(pool.length,lens.length);
for(let i=0;i<deck.count;i++){
 const h=deck.getY(i)-room.y;
 assert.ok(h<=.01401||Math.abs(h-.018)<1e-5,'only furniture shadows over the strip of light');
}
// The two ferrules retain the outer lip. Nothing lies across the light.
for(let i=0;i<stock.count;i++){
 const v=corner.fromBufferAttribute(stock,i);
 if(v.y<room.y+2.94||v.y>=room.y+3.046)continue;
 if(Math.min(Math.abs(v.x-93.1),Math.abs(v.x-102.1))<.18){
  assert.ok(v.z<room.frame.origin[2]-.318||v.z>room.frame.origin[2]+.267);
 }
}
// The two-bay opal sits below the 40 cm public spine. Check the
// actual glass, the full-length sleeve and the surviving door lights.
for(let i=0;i<lens.length;i+=2){
 const width=lens[i+1].z-lens[i].z;
 assert.ok(width>=.3&&width<=.6,'the light must stay a strip');
}
const sleeve=pts(stock,3.177);
for(const v of [89.6,106.4])for(const z of [-49.7,-49.3]){
 assert.ok(sleeve.some(t=>Math.abs(v-t.x)<.06&&Math.abs(z-t.z)<.04));
}
const recess=pts(stock,3.344);
assert.ok(recess.length>=24*8,'a ceiling of pressed leaves above the lamp');
const collars=pts(stock,3.143);
const pendants=desks.filter(o=>o.part==='pendant_light');
assert.equal(pendants.length,2);
for(const {at:[x,y,z]} of pendants){
 const set=collars.filter(t=>Math.abs(t.x-x)<.20);
 assert.equal(set.length,4);
 for(const t of set){
  assert.ok(Math.abs(t.z-z)>.6);
  assert.ok(t.y>y-.025/2,'collar must leave the white face exposed');
 }
}
for(const [i,t] of lens.entries()){
 const h=t.y-pool[i].y;
 assert.ok(Math.hypot(t.x+key.ray[0]*h-pool[i].x,t.z+key.ray[1]*h-pool[i].z)<.00002);
}
for(let i=0;i<deck.count;i++){
 const v=corner.fromBufferAttribute(deck,i);
 assert.equal(bayAt(v.x,v.y,v.z),key);
 assert.ok(v.y>room.y+.009&&v.y<room.y+key.lift);
}
const shade=pts(deck,.018);
for(const o of desks.filter(o=>o.part==='desk_cabinet'||o.part==='seat_pedestal')){
 const [x,,z]=o.at;
 assert.ok(shade.some(v=>Math.hypot(v.x-x,v.z-z)<.47),'caster has no foot');
}
assert.equal(pieces.length,10);
console.log('PASS: Clinical skills 3, wall stop, forest crop, two seated displays, both raised studies on their turntables and four rest points.');
