import {transferCart,transferSlip} from './arrival-cart.js';
import * as T from 'three';
import {albumKit,fixtureStops} from './album-kit.js';
import {paint,fonts} from '../album.js';
import {shipHour} from './ship-time.js';
import {portal,fittings,hallClock} from './light-sources.js';

// The same New York time the atrium follows. Day/night overrides are
// lighting controls. They should not make a visitor's clock run wrong.
// Two faces share one plate. Update only on the minute without a frame callback.
function stationDial(){
 const c=document.createElement('canvas');
 c.width=512;c.height=768;
 const g=c.getContext('2d');
 const map=new T.CanvasTexture(c);
 map.colorSpace=T.SRGBColorSpace;
 map.anisotropy=4;
 transferSlip(g);
 let timer;
 const tick=(now=new Date())=>{
  g.save();
  g.fillStyle='#fff';g.fillRect(0,0,512,512);
  g.translate(256,256);
  g.fillStyle=paint.paper;
  g.beginPath();g.arc(0,0,256,0,Math.PI*2);g.fill();
  g.fillStyle=paint.ink;
  for(let j=0;j<60;j++){
   const heavy=j%5===0;
   g.fillRect(heavy?-6:-2,-245,heavy?12:4,heavy?28:12);
   g.rotate(Math.PI/30);
  }
  g.textAlign='center';g.textBaseline='middle';
  g.font='800 56px '+fonts.title;
  for(const [n,x,y] of [[12,0,-174],[3,181,4],[6,0,180],[9,-180,4]])g.fillText(String(n),x,y);
  g.font='bold 29px '+fonts.label;g.fillText('SHIP TIME',0,-97);
  g.fillStyle=paint.pine;g.fillText('NEW YORK',0,102);
  const hm=Math.floor(shipHour(now)*60+1e-6);
  const hand=(a,w,r,tone)=>{
   g.save();g.rotate(a);g.fillStyle=tone;
   g.beginPath();g.moveTo(-w,28);g.lineTo(-w,-r+28);
   g.lineTo(0,-r);g.lineTo(w,-r+28);g.lineTo(w,28);
   g.closePath();g.fill();g.restore();
  };
  hand(hm*Math.PI/360,16,141,paint.ink);
  hand(hm*Math.PI/30,9,214,paint.orange);
  g.fillStyle=paint.ink;g.beginPath();g.arc(0,0,19,0,Math.PI*2);g.fill();
  g.restore();map.needsUpdate=true;
  timer=setTimeout(()=>tick(),60050-(now.getTime()%60000));
  timer.unref?.();
 };
 tick();
 map.addEventListener('dispose',()=>clearTimeout(timer));
 return map;
}

// The transfer hall reuses six of the helm's large opal bays. Their
// apertures are fourth-power ovals, split at the two 23.7% joints.
// Fit a metal lip and cheeks at those actual locations. The lenses
// themselves are already part of the ship.
function concourseLamps({box,add,pipe}){
 const shape=(a,b)=>Array.from({length:16},(_,i)=>{
  const u=Math.cos(i*Math.PI/8),v=Math.sin(i*Math.PI/8);
  const scale=Math.pow(u**4+v**4,-.25);
  return new T.Vector2(a*u*scale,b*v*scale);
 });
 for(const [x,z] of fittings.opal.centres){
  function casing(a,b,y,h,tone,inward=false){
   const g=new T.CylinderGeometry(1,1,h,16,1,true);
   const p=g.attributes.position;
   for(let j=0;j<p.count;j++){
    const u=p.getX(j),v=p.getZ(j);
    const scale=Math.pow(u**4+v**4,-.25);
    p.setX(j,(inward?-a:a)*u*scale);p.setZ(j,b*v*scale);
   }
   add(g,x,y,z,tone);
  }
  const lip=new T.Shape(shape(1.833,.767));
  lip.holes.push(new T.Path(shape(1.639,.549)));
  add(new T.ShapeGeometry(lip).rotateX(Math.PI/2),x,3.112,z,'ink');
  casing(1.833,.767,3.25,.276,'ocean');
  casing(1.64,.549,3.228,.236,'clay',true);
  casing(1.835,.771,3.162,.047,'ink');
  for(const s of [-1,1]){
   box(x+s*.872,3.211,z,.057,.095,1.138,'ink');
   box(x+s*.872,3.193,z,.04,.04,1.511,'oak');
   for(const d of [-1,1])box(x+s*.872,3.192,z+d*.745,.236,.214,.184,'key',.025,true);
  }
 }
 // Double-faced clock hung by two clevises from the aisle socket.
 const {x,y,z,radius}=hallClock;
 for(const s of [-1,1]){
  box(x,2.989,z+s*.594,.157,.359,.104,'ocean',.019,true);
  box(x,3.105,z+s*.63,.277,.166,.357,'ink',.022,true);
  pipe([x-.124,y,z+s*.548],[x+.124,y,z+s*.548],.101,'ink');
  pipe([x-.139,y,z+s*.548],[x+.139,y,z+s*.548],.054,'clay');
 }
 const belt=(a,w,tone)=>add(new T.CylinderGeometry(a,a,w,48,1,true).rotateZ(Math.PI*.5),x,y,z,tone);
 belt(radius,.372,'ink');
 belt(radius+.006,.094,'ocean');
 for(const s of [-1,1]){
  const yaw=s*Math.PI*.5;
  add(new T.RingGeometry(.429,radius,48).rotateY(yaw),x+s*.186,y,z,'ink');
  add(new T.RingGeometry(.434,.457,48).rotateY(yaw),x+s*.19,y,z,'oak');
  add(new T.CircleGeometry(.437,48).rotateY(yaw),x+s*.184,y,z,null,false,null,[0,0,2048,2048*2/3]);
 }
}

// Paired stone panels have a 6 mm cutback on each side. At a low
// angle those slits expose the lower deck in single-pixel fragments.
// Butt only full opposing edges of the ivory facing, across batches.
// Preserve the actual cuts around seats and the edge of the shell.
function buttStone(patches){
 for(const axis of [0,2]){
  const spans=new Map(),joints=new Map();
  for(const [a,indices] of patches)for(const i of indices){
   const key=Math.round(a.getComponent(i,axis)*10000);
   const u=a.getComponent(i,2-axis),s=spans.get(key);
   if(!s)spans.set(key,[u,u]);
   else{s[0]=Math.min(s[0],u);s[1]=Math.max(s[1],u)}
  }
  for(const [k,[a,b]] of spans){
   const other=spans.get(k+120);
   if(!other||Math.min(b,other[1])-Math.max(a,other[0])<.15)continue;
   joints.set(k,(k+60)/10000);joints.set(k+120,(k+60)/10000);
  }
  for(const [a,indices] of patches)for(const i of indices){
   const join=joints.get(Math.round(a.getComponent(i,axis)*10000));
   if(join!==undefined)a.setComponent(i,axis,join);
  }
 }
}

// The first material pass places the original trail at +22 mm. The
// current arrival parquet tops out at +31 mm. Bring just the ground
// ink up to the surface. Keep its UVs, plan, colour and the platform
// and bridge marks as authored. Do this before the low decks batch.
export function registerTrail(band,level){
 const patches=[],refresh=[];
 let count=0;
 for(const o of band?.children||[]){
  const g=o.geometry,rs=g?.userData.preparedRanges;
  if(!rs||!g.index||o.isInstancedMesh)continue;
  const moved=new Set();
  for(const r of rs){
   const a=g.attributes.position;
   if(r.name==='Arrival_Liner_guide_deck'){
    const ids=new Set();
    for(let j=3*r.start;j<3*(r.start+r.count);j++){
     const i=g.index.getX(j);
     if(Math.abs(a.getY(i)-level-.025)<.0005)ids.add(i);
    }
    if(ids.size){patches.push([a,ids]);for(const i of ids)moved.add(i)}
   }
   if(r.name!=='Atrium_paw_decal')continue;
   for(let j=3*r.start;j<3*(r.start+r.count);j++){
    const i=g.index.getX(j);
    if(Math.abs(a.getY(i)-level-.022)>.0005)continue;
    a.setY(i,level+.034);
    moved.add(i);count++;
   }
  }
  if(moved.size)refresh.push([g,moved]);
 }
 buttStone(patches);
 // Several batches index the same ship-sized position array.
 // Keep their tight culling bounds. Scanning all vertices here
 // would give each batch the bounds of the entire deck.
 const p=new T.Vector3();
 for(const [g,moved] of refresh){
  const a=g.attributes.position;
  a.needsUpdate=true;
  for(const i of moved){
   p.fromBufferAttribute(a,i);
   g.boundingBox?.expandByPoint(p);
   g.boundingSphere?.expandByPoint(p);
  }
 }
 return count;
}

// At the lip of the opening into garden A. The board hangs immediately
// below the middle leaf. The long end shoes meet the intact liner.
export function welcomeRail(layout,colliders,baked){
 const room=layout.rooms.find(r=>r.id==='d02-arrival-1');
 const kit=albumKit(room.y,stationDial());
 registerTrail(baked?.bands.get(1),room.y);
 concourseLamps(kit);
 transferCart(kit,colliders,room.y);
 fixtureStops(colliders,'Arrival_opals',fittings.opal.centres.map(([x,z])=>[x,room.y+3.107,z]));
 fixtureStops(colliders,'Arrival_clock',[[hallClock.x,room.y+hallClock.y-hallClock.radius,hallClock.z]]);
 const {box,finish}=kit;
 const {x,y,z,halfX:w,halfZ:d,split}=portal;
 box(x,y+.085,z,2*w+.29,.134,2*d+.46,'key',.04);
 box(x,y+.019,z,2*w,.049,2*d,'opal');
 for(const s of [-1,1]){
  box(x,y,z+s*split,2*w+.14,.039,.112,'ink');
  box(x,y+.019,z+s*(d+.16),2*w+.43,.151,.32,'ocean',.031,true);
  box(x,y-.06,z+s*(d+.16),1.29,.031,.123,'teal');
 }
 const mesh=finish();mesh.name='Welcome / triple opal';
 return mesh;
}
