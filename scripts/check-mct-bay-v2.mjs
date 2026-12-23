import assert from 'node:assert/strict';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import layout from '../src/plan/selected-layout.js';
import {SHIP_AREAS,createShipArea} from '../src/areas.js';
import {buildRoomShell} from '../src/v2/room-shell.js';
import {polygonGeometry} from '../src/v2/geometry.js';
import {moveRoomFitoutMeshes} from '../src/v2/room-fitout-overrides.js';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {stripCargoMaintenance,createMctBay,SERVICE_BAYS,mctRepairStations} from '../src/walk/mct-bay.js';
import {cartBlocked,cartFits,cartPoint,createTransporters,MCT} from '../src/walk/transporter.js';
import {createTransporters as createAuthoringTransporters} from '../src/walk/transporter.authoring.js';
import {Colliders,BODY,solid} from '../src/walk/collision.js';
import {Controller} from '../src/walk/controller.js';
import {featurePlaces} from '../src/v2/goto-features.js';
import {V2_FIND} from '../src/v2/help-wayfinding.js';
import {V2_FIND as authoringHelp} from '../src/v2/help-wayfinding.authoring.js';
import {createTransporters as createServerTransporters} from '../server/transporters.mjs';

const words=[];installWalkCanvas((w,h)=>{const c=createCanvas(w,h),g=c.getContext('2d'),draw=g.fillText.bind(g);g.fillText=(s,...args)=>{words.push(s);return draw(s,...args);};return c;});
const id='d01-workshop-5',r=layout.rooms.find(r=>r.id===id),built=createShipArea(SHIP_AREAS.find(a=>a.id===id)),room=built.root;
const root=new T.Group(),structure=new T.Group();root.add(room,structure);const ship={root,inside:root,cutaway:new Set([built.shell])};
// Record all merged detail triangles, including those belonging to the other cabinets.
function detailTriangles(){const out=[];room.traverse(o=>{if(!/^(Refined_cabinet_hardware|Refined_display_graphics|Polish_instrument_bezel)$/.test(o.name))return;const g=o.geometry,p=g.attributes.position,n=g.index?.count??p.count;
 for(let i=0;i<n;i+=3){const points=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,g.index?g.index.getX(i+k):i+k).applyMatrix4(o.matrix));out.push({key:o.name+'|'+points.flatMap(p=>p.toArray()).join(','),removed:points.every(p=>p.x>.8&&p.x<3.2&&p.y>-.02&&p.y<2.62&&p.z>-15.6&&p.z<-14.35)});}});return out;}
const before=detailTriangles();assert(before.some(t=>t.removed),'Cabinet detail fixture is present');
buildRoomShell(ship,r,structure);
const after=detailTriangles();assert(!after.some(t=>t.removed),'No floating hardware or screen remains at the doorway');
assert.deepEqual(after.map(t=>t.key),before.filter(t=>!t.removed).map(t=>t.key),'Other cabinets keep every detail triangle');
const cabinets=[];room.traverse(o=>{if(o.name==='Equipment_cabinet')cabinets.push(o.position.x);});assert.deepEqual(cabinets,[-12,-5,9,16]);
moveRoomFitoutMeshes(room,id);assert.deepEqual(detailTriangles(),after,'Removal is idempotent');
assert(stripCargoMaintenance(ship));const bay=createMctBay(ship);assert(bay);root.add(bay.group);root.updateMatrixWorld(true);
assert.deepEqual(SERVICE_BAYS,[-11.5,-4.5,9.5,16.5]);
assert.equal(bay.group.children.filter(o=>/^MCT_\d\d$/.test(o.name)).length,4,'Four parked service displays');
assert.equal(words.filter(s=>s==='SERVICE').length,4,'Four service sign strips');for(let n=1;n<=4;n++)assert(words.includes('SERVICE '+n));assert(words.includes('▶ SERVICE 1–4'));
assert.equal(words.filter(s=>s==='CHARGING').length,12,'Twelve charging sign strips');
assert(words.includes('▶ CHARGING 01–12'));
// Include the selected deck slab, which supports the unchanged doorway's corridor side.
const slab=layout.decks[0].slab;root.add(new T.Mesh(polygonGeometry(slab.outline,slab.holes.map(h=>h.polygon),r.y)));
const col=new Colliders();col.addStatic(root,solid);col.addStatic(bay.solid,()=>true);col.commit();
const seg=new T.Line3(),p=new T.Vector3(),ray=new T.Ray(),up=new T.Vector3(0,1,0);let probes=0;
function clear(x,z){room.localToWorld(p.set(x,0,z));seg.start.copy(p).addScaledVector(up,BODY.step+BODY.radius);seg.end.copy(p).addScaledVector(up,BODY.height-BODY.radius);assert(!col.overlaps(seg,BODY.radius),'Blocked route '+[x,z]);ray.origin.copy(p).addScaledVector(up,.3);ray.direction.set(0,-1,0);assert(col.raycast(ray,.5),'Missing floor '+[x,z]);probes++;}
const repairs=mctRepairStations(),transporters=createTransporters({colliders:col,lifts:{lifts:[]}});
assert.equal(repairs.spots.length,SERVICE_BAYS.length);
for(const [i,s] of repairs.spots.entries()){
 clear(SERVICE_BAYS[i]-1.5,-9.6);
 const p=new T.Vector3(...s.at),t=repairs.near(p);assert.equal(t?.kind,'mct-repair');assert.equal(t.bay,i+1);assert.equal(t.label,`Repair MCT · Service ${i+1}`);
 assert.equal(transporters.near(p),null,'Service displays do not take a boarding prompt');
 assert.equal(repairs.near(p.clone().add(new T.Vector3(0,4,0))),null,'No prompt on the next deck');
 assert.equal(repairs.near(p.clone().add(new T.Vector3(0,0,2))),null,'Prompt stays beside its service MCT');
 // Walk from the open bay mouth to the interaction along the clear side of the MCT.
 for(let z=-7.5;z>=-9.6;z-=.15)clear(SERVICE_BAYS[i]-1.5,z);
}
for(const c of transporters.carts){const p=c.pos.clone().add(new T.Vector3(1.3,0,0));assert.equal(transporters.near(p)?.kind,'mct');assert.equal(repairs.near(p),null,'Charging carts keep boarding without a repair prompt');}
const carts=transporters.carts,world={colliders:col,others:carts};
assert.equal(carts.length,12);
for(const [i,c] of carts.entries()){
 const n=String(i+1).padStart(2,'0'),face=i<6?-1:1,z=i<6?5.7:10.95,x=[-2.25,1.45,5.15,8.85,12.55,16.25][i%6];
 assert.deepEqual(c.home.at,room.localToWorld(new T.Vector3(x,0,z)).toArray());
 assert.equal(c.home.yaw,i<6?Math.PI:0);
 if(i>=6){
  ray.origin.copy(c.pos).add(new T.Vector3(0,1,0));ray.direction.set(0,0,1);
  const wall=col.raycast(ray,r.size[2]);
  assert(wall&&wall.distance-MCT.front>=4,'Wall-side driving clearance for MCT-'+n);
 }
 assert(words.includes('BAY '+n),'Numbered charger display '+n);
 assert.equal(words.filter(s=>s==='MCT-'+n).length,3+(i<4?1:0)+(i===2||i===5?2:0),'Sign, paint and plate for '+n);
 assert(cartFits(c,world)&&!cartBlocked(c,world),'Clear cart home '+n);
 clear(x,z+face*2.15);
 for(const side of [-1,1])clear(x+side*1.3,z-face*1.35);
 const approach=room.localToWorld(new T.Vector3(x,0,z+face*2.15)),target=transporters.near(approach);
 assert(target?.cart===c&&target.seat==='driver'&&target.label==='Drive MCT-'+n,'Boarding prompt '+n);
 const pushes=c.pos.clone();transporters.push(pushes,BODY.radius);
 assert(pushes.distanceTo(c.pos)>1,'Parked cart is solid to walkers '+n);
}
assert.equal(transporters.groups[0].children.find(o=>o.name==='MCT_tyre')?.count,48,'The wheels share a single instance draw');
const place=featurePlaces(layout).find(p=>p.id==='transporters'),approach=new T.Vector3(...place.at);
assert.equal(transporters.near(approach)?.label,'Drive MCT-01','Go-to reaches the moved first bay');
assert(Math.cos(place.yaw)>.99,'Go-to faces the first bay');
for(const c of bay.solid.children.slice(0,12)){
 const point=room.localToWorld(new T.Vector3(c.position.x,0,c.position.z));
 assert(col.overlaps(new T.Line3(point.clone().addScaledVector(up,.75),point.clone().addScaledVector(up,1.5)),BODY.radius),'Each charging post is solid');
}
// Preserve the full road and the wall-side lane, with a path around both ends of the charging rows.
function roomRoute(x,z){
 clear(x,z);const point=p.clone();transporters.push(point,BODY.radius);
 assert(point.distanceTo(p)<1e-6,'Cart blocks route '+[x,z]);
}
for(let x=-24;x<=24;x+=.2)for(const z of [-2,2,13.1,14.5,16.2])roomRoute(x,z);
for(let z=2;z<=15;z+=.2)for(const x of [-7,21])roomRoute(x,z);

for(const help of [V2_FIND,authoringHelp]){
 assert.match(help.find(([name])=>name==='MCT transporters')?.[1],/^Twelve carts charge in Deck 1 Cargo maintenance\./);
}
// Check the visitor and authoring fleets through solo, six-cart and twelve-cart sessions.
for(const fleet of [transporters,createAuthoringTransporters({colliders:col,lifts:{lifts:[]}})]){
 const original=fleet.carts.slice(0,6),added=fleet.carts.slice(6);
 let day=1;
 const player={id:'driver'},out=[],server=createServerTransporters({log(){},broadcast:m=>out.push(m),send:(_v,m)=>out.push(m),now:()=>new Date(2026,0,day,12)});
 const sent=[],six=()=>server.state().slice(0,6);
 fleet.link({id:()=>player.id,send:msg=>{sent.push(msg);server.message(player,msg);return true;}});
 const spots=[['driver',[0,0,2.15]],[0,[1.3,0,-1.35]],[1,[-1.3,0,-1.35]]];
 function prompts(c,available){
  for(const [seat,at] of spots){
   const target=fleet.near(cartPoint(c,at));
   if(available){assert.equal(target?.cart,c);assert.equal(target.seat,seat);}
   else assert.equal(target,null,'Missing cart must offer neither driving nor riding');
  }
 }
 const atHome=c=>c.pos.distanceTo(new T.Vector3(...c.home.at))<1e-6&&c.yaw===c.home.yaw&&c.speed===0;
 for(const c of fleet.carts){
  prompts(c,true);
  assert(fleet.take(c,0)&&fleet.take(c,1)&&!fleet.mine,'Solo rear seats do not take the driver seat');
  assert(fleet.take(c));fleet.drive(.5,1,0);fleet.park(c);
  assert(c.pos.distanceTo(new T.Vector3(...c.home.at))>.3,'Each solo cart can drive and park');
 }
 assert(added[0].pos.z-added[0].home.at[2]>.3,'MCT-07 drives forward toward the wall-side lane in solo play');
 assert.equal(sent.length,0,'Solo carts send no messages');
 assert.equal(server.state().length,12);
 fleet.apply(six());
 assert(fleet.carts.every(atHome),"A six-cart welcome puts both rows in this page's bays");
 for(const c of added){
  prompts(c,false);
  for(const [seat] of spots)assert.equal(fleet.take(c,seat),false,'A missing cart cannot be boarded');
 }
 assert.equal(fleet.mine,null);assert.equal(sent.length,0);
 function share(c,count){
  prompts(c,true);
  assert(fleet.take(c,0)&&fleet.take(c,1)&&!fleet.mine,'Shared rear seats do not take the driver seat');
  const before=sent.length;
  assert.equal(fleet.take(c),false);
  assert.deepEqual(sent.at(-1),{e:'take',i:c.i});
  fleet.apply(out.at(-1).carts.slice(0,count));assert.equal(fleet.mine,c);
  fleet.park(c);assert.equal(sent.at(-1).i,c.i);assert.equal(sent.at(-1).e,'park');
  assert.equal(out.at(-1).carts[c.i].d,null);assert.equal(sent.length-before,2);
  fleet.apply(out.at(-1).carts.slice(0,count));
 }
 for(const c of original)share(c,6);
 for(const c of added){
  fleet.offline();assert(fleet.take(c));fleet.drive(.5,1,.6);
  const away=c.pos.clone(),before=sent.length;assert(away.distanceTo(new T.Vector3(...c.home.at))>.3);
  let steppedOff=false;
  fleet.lost=(cart,returningHome)=>{if(cart===c)steppedOff=returningHome&&cart.pos.equals(away);};
  fleet.apply(six());fleet.drive(.5,1,0);
  assert(steppedOff&&fleet.mine===null&&atHome(c),'Reconnect dismounts a solo driver before returning the cart');
  assert.equal(sent.length,before,'No message for a cart missing on reconnect');
  prompts(c,false);
 }
 fleet.lost=null;
 fleet.apply(server.state());
 for(const c of fleet.carts)share(c,12);
 const pending=added[0];assert.equal(fleet.take(pending),false);
 assert.equal(fleet.near(cartPoint(pending,spots[0][1]))?.kind,'waiting');
 fleet.apply(six());prompts(pending,false);prompts(original[0],true);
 assert(fleet.mine===null&&atHome(pending),'A shorter roster cancels a pending request');
 server.left(player);

 const parkedAway=[original[0],added[0]];
 for(const c of parkedAway){
  const at=cartPoint(c,[0,0,3]).toArray().map(n=>Math.round(n*100)/100),yaw=Math.round(c.yaw*1000)/1000;
  server.message(player,{e:'take',i:c.i});
  server.message(player,{e:'park',i:c.i,at,yaw});
  assert.deepEqual(server.state()[c.i],{d:null,at,yaw},'The server has a parked cart away from each row');
 }
 fleet.apply(server.state());
 assert(parkedAway.every(c=>c.pos.distanceTo(new T.Vector3(...c.home.at))>1),'Both rows start the daily reset with a cart parked away');
 const messagesBeforeReset=out.length;
 day++;server.tick();
 const homeState=Array.from({length:12},()=>({d:null,at:null,yaw:null}));
 assert.deepEqual(server.state(),homeState,'The daily reset clears positions for all twelve carts');
 assert.equal(out.length,messagesBeforeReset+1,'The daily reset broadcasts a fresh update');
 assert.deepEqual(out.at(-1),{m:'mcts',carts:homeState},'The daily reset broadcasts all twelve home entries');
 fleet.apply(out.at(-1).carts);
 assert(fleet.carts.every(atHome),'The reset restores both rows');
 fleet.apply(undefined);
 for(const c of fleet.carts)prompts(c,false);
 fleet.offline();
 for(const c of fleet.carts)prompts(c,true);
}
// Cross the old cabinet footprint and the unchanged doorway in both directions.
for(let z=-18;z<=-1;z+=.2)clear(1.3,z);
for(const xc of SERVICE_BAYS.slice(2)){
 for(let z=-13.5;z<=0;z+=.2){clear(xc-2.4,z);clear(xc+2.9,z);}
 for(let x=xc-2.4;x<=xc+2.9;x+=.2){clear(x,-12.8);clear(x,-7.5);}
 // The vehicle and gear have real collision; a visitor cannot walk inside either.
 for(const [x,z] of [[xc,-10.45],[xc+(xc===SERVICE_BAYS[2]?1.95:2.25),xc===SERVICE_BAYS[2]?-9.9:-13.5]]){
  room.localToWorld(p.set(x,0,z));seg.start.copy(p).addScaledVector(up,BODY.step+BODY.radius);seg.end.copy(p).addScaledVector(up,BODY.height-BODY.radius);assert(col.overlaps(seg,BODY.radius),'Service vehicle/gear must be solid '+[x,z]);
 }
}
for(let x=-24;x<=24;x+=.2)for(const z of [-1,0,1])clear(x,z);
// Exercise the floating capsule through the freed cabinet, then back into the room.
const controller=new Controller(col);controller.place(room.localToWorld(new T.Vector3(1.3,0,-12)));
for(let i=0;i<360;i++)controller.step(1/120,new T.Vector3(0,0,-2.25));assert(controller.position.z<r.door.center[2]-.5,'Walk out through the cabinet footprint');
for(let i=0;i<360;i++)controller.step(1/120,new T.Vector3(0,0,2.25));assert(controller.position.z>r.door.center[2]+4,'Walk back into Cargo maintenance');
console.log('PASS Cargo maintenance: twelve charging bays, six- and twelve-cart live rosters, solo MCT-07 forward travel, twelve-cart daily reset with both rows parked away, four service bays, '+probes+' clear floor probes, solid vehicles/gear and two-way capsule crossing.');
