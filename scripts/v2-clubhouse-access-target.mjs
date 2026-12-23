import * as T from 'three';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import layout from '../src/plan/selected-layout.js';
import {createGardenCommons} from '../src/model.js';
import {resolveRoomFrames,frame} from '../src/plan/rooms.js';
import {createLoungeAquarium} from '../src/walk/lounge-aquarium.js';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {Controller} from '../src/walk/controller.js';
import {VAULT_LIFT} from '../src/walk/vault.js';
import {createVaultLift} from '../src/walk/vault-lift.js';
import {prepareClubhouseAccess} from '../src/v2/clubhouse-access.js';
import {CLUBHOUSE_SHAFT as S} from '../src/v2/vault-lift-fit.js';
import {BODY,Colliders,solid} from '../src/walk/collision.js';
import {installGround} from '../src/v2/ground.js';
import {buildRoomShell} from '../src/v2/room-shell.js';
import {fitPrototypeStructure} from '../src/v2/hull-prototypes.js';
import {contains} from '../src/plan/geometry-v2.js';
import {box,mesh,polygonGeometry} from '../src/v2/geometry.js';
import {LOUNGE_PLAN} from '../src/plan/lounge-layout-v2.js';

installWalkCanvas(createCanvas);
const r=layout.rooms.find(r=>r.id==='commons-1'),root=new T.Group(),source=createGardenCommons(1);
root.add(source.root);resolveRoomFrames(root);
const structure=new T.Group();structure.name='V2_structure';root.add(structure);
const ship={root,inside:root,exterior:new T.Group(),cutaway:new Set()};
const gardens=layout.rooms.filter(room=>['commons-1','commons-3'].includes(room.id));
for(const room of gardens)buildRoomShell(ship,room,structure);
const prototypes=layout.hullPrototypes.prototypes.filter(p=>gardens.some(room=>room.id===p.id));
fitPrototypeStructure(ship,{...layout,shuttles:[],hullPrototypes:{...layout.hullPrototypes,prototypes}});
mesh(root,'Lounge_deck_slab',polygonGeometry(r.polygon,[],r.y,.24));
// The ground slab between the two gardens is part of the full deck slab.
box(root,'V2_room_floor',[2,.24,9],[-87,24.18,-49]);
prepareClubhouseAccess(ship,VAULT_LIFT);
const col=new Colliders(),lift=createVaultLift(col),walker=new Controller(col);
installGround(col,new Colliders());
const f=frame(r.id),m=new T.Matrix4().makeTranslation(...f.origin).multiply(new T.Matrix4().makeRotationY(f.yaw)).multiply(new T.Matrix4().makeScale(1,1,f.mirror?-1:1)).multiply(new T.Matrix4().makeTranslation(-132,-24.3,-27));
createLoungeAquarium(ship,m,{addStatic:g=>col.addStatic(g,()=>true)});
col.addStatic(root,solid);col.addStatic(lift.solid,()=>true);col.commit();

const dock=i=>new T.Vector3().setFromMatrixPosition(lift.docks[i]);
assert.deepEqual(lift.lift.stops.map(s=>[s.deck,+s.y.toFixed(2)]),[[17,24.3],[18,28.3],[19,32.3]]);
for(const [i,stop] of lift.lift.stops.entries()){
 const {x,y,z}=dock(i);
 assert.equal(y,stop.y);
 assert(Math.abs(x+135.26)<.002&&Math.abs(z+31.5)<.002,'Approved shaft centre at Deck '+stop.deck+' was displaced to '+[x,z]);
}
for(const id of ['commons-1-end-4','commons-1-end-8']){
 const gallery=r.components.galleries.find(p=>p.id===id);
 assert.equal(Math.max(...gallery.polygon.map(p=>p[0])),S.edge,'Existing gallery edge');
 for(const dz of [-S.doorWidth/2,0,S.doorWidth/2]){
  assert(contains(gallery.polygon,[S.edge-.01,S.z+dz]),'Gallery meets the full sill');
  assert(!contains(gallery.polygon,[S.x-S.radius,S.z+dz]),'Shaft stays outside the slab');
 }
}
assert(LOUNGE_PLAN.tank[2]-S.z-S.radius>.7,'Walkable aquarium-side clearance');

const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0)),seg=new T.Line3();
const overlaps=(x,y,z)=>{
 seg.start.set(x,y+BODY.step+BODY.radius,z);seg.end.set(x,y+BODY.height-BODY.radius,z);
 return col.overlaps(seg,BODY.radius);
};
const clear=(x,y,z)=>{
 ray.origin.set(x,y+.45,z);const h=col.raycastGround(ray,.9);
 return !!h&&Math.abs(h.point.y-y)<.05&&!overlaps(x,y,z);
};
// With the car parked below, the standing capsule must hit the fixed glass itself.
assert.equal(lift.lift.at,0);
for(const {deck,y} of lift.lift.stops.slice(1))
 assert(overlaps(S.x+S.radius-.03,y,S.z),'Rear shaft glass blocks a standing cat on Deck '+deck);
const tick=(x,z,seconds,probe)=>{
 for(let i=0;i<Math.round(seconds*60);i++){lift.update(1/60,walker);if(!lift.riding)walker.step(1/60,new T.Vector3(x,0,z),false);probe?.(walker.position);}
};
const landing=i=>new T.Vector3(-138.15,dock(i).y,S.z);
const ride=i=>{
 const from=walker.position.y;lift.call(lift.lift,i,{now:true});let between=false;
 tick(0,0,7,p=>{if(Math.abs(p.y-from)>.2&&Math.abs(p.y-dock(i).y)>.2)between=true;});
 assert(between,'The rider moves through the shaft between decks');
 assert.equal(lift.lift.at,i);assert.equal(lift.lift.phase,'open');
 assert(lift.inside(walker.position)&&Math.abs(walker.position.y-dock(i).y)<.05,'Car carries the walker to the exact floor');
};
const exit=i=>{
 tick(-2.25,0,1.45,p=>assert(Math.abs(p.y-dock(i).y)<.05,'Level step out of the cab'));
 assert(!lift.inside(walker.position)&&walker.position.x<S.edge-.6&&walker.grounded);
 tick(0,-2.25,1.55,p=>assert(Math.abs(p.y-dock(i).y)<.05,'Continuous route away from the doorway'));
 assert(walker.position.z<S.z-3);
};
for(const index of [1,2]){
 assert.equal(lift.lift.at,0);assert(!lift.authorized);
 lift.call(lift.lift,index,{now:true});assert.equal(lift.lift.calls.size,0,'Locked lounge car rejects an in-car departure');
 walker.place(landing(index));const call=lift.nearest(walker.position);
 assert.equal(call?.kind,'clubhouse-call');assert.equal(call.stop,index);
 tick(2.25,0,1.2);assert(walker.position.x<S.x-S.front-.30&&walker.grounded,'A closed landing gate guards the empty shaft');
 lift.call(call.lift,call.stop);tick(0,0,8);
 assert.equal(lift.lift.at,index);assert.equal(lift.lift.phase,'open');assert(!lift.authorized);
 tick(2.25,0,1.1,p=>assert(Math.abs(p.y-dock(index).y)<.05,'Level boarding through the rail gap'));
 assert(lift.inside(walker.position)&&lift.authorized);
 ride(0);exit(0);assert(!lift.authorized,'The lounge relocks after the return');
}

walker.place(landing(0));
assert.equal(lift.nearest(walker.position)?.kind,'clubhouse-password');
assert(!lift.unlock('wrong',walker.position),'Wrong password stays locked');
tick(2.25,0,1.1);assert(walker.position.x<S.x-S.front-.30,'Locked lounge gate blocks entry');
assert(lift.unlock('9lives',walker.position),'Existing clubhouse password opens the new station');
tick(2.25,0,.8);assert(lift.inside(walker.position),'Walk into the lounge cab');
for(const i of [1,2]){
 ride(i);exit(i);
 tick(0,2.25,1.55);
 tick(2.25,0,1.4);
 assert(lift.inside(walker.position),'Reboard from Deck '+(i+17));
}
ride(0);exit(0);

walker.place(landing(0));assert(lift.unlock('9lives',walker.position));tick(2.25,0,1.25);
ride(2);exit(2);
walker.place(landing(0));
assert.equal(lift.nearest(walker.position)?.kind,'clubhouse-password','Leaving on an upper deck ends the visit');
// Send the cab down empty and check that arrival does not grant a fresh visit.
lift.call(lift.lift,0);tick(0,-2.25,1.55);tick(0,0,8);
assert.equal(lift.lift.at,0);assert.equal(lift.lift.phase,'open');
tick(0,2.25,1.55);
assert.equal(lift.nearest(walker.position)?.kind,'clubhouse-password','Empty return restores the password prompt');
tick(2.25,0,1.1);
assert(walker.position.x<S.x-S.front-.30,'Empty return keeps the lounge gate solid');

const summonWithPassword=()=>{
 walker.place(landing(2));const upperCall=lift.nearest(walker.position);
 assert.equal(upperCall?.kind,'clubhouse-call');
 lift.call(upperCall.lift,upperCall.stop);tick(0,0,8);
 assert.equal(lift.lift.at,2);assert(!lift.authorized);
 walker.place(landing(0));assert.equal(lift.nearest(walker.position)?.kind,'clubhouse-password');
 assert(lift.unlock('9lives',walker.position));assert(lift.lift.calls.has(0));
};
summonWithPassword();tick(-2.25,0,1.05);
assert.equal(lift.lift.at,2,'The cat walks away before the cab arrives');
assert(!lift.authorized,'Walking away clears the password summon');
tick(0,0,8);assert.equal(lift.lift.at,0);assert.equal(lift.lift.phase,'open');
tick(2.25,0,1.05);
assert.equal(lift.nearest(walker.position)?.kind,'clubhouse-password','Abandoned summon restores the password prompt');
tick(2.25,0,1.1);
assert(walker.position.x<S.x-S.front-.30,'Abandoned summon keeps the lounge gate solid');

const jump=where=>{
 const still=new T.Vector3();
 for(let i=0;i<120;i++){
  lift.update(1/120,walker);walker.step(1/120,still,i<30);
  assert(lift.authorized,'Jumping '+where+' keeps the visit active');
 }
 assert(walker.grounded&&walker.fell>.6,'Jump above the former cutoff and land '+where);
};
summonWithPassword();jump('at the landing');
assert(lift.lift.at===2&&!lift.inside(walker.position),'The cat lands while the cab is still away');
tick(0,0,8);
assert.equal(lift.lift.at,0);assert(lift.authorized,'The password summon keeps its authorization');
tick(2.25,0,1.25);assert(lift.inside(walker.position),'Board after summoning with the password');
tick(0,0,.2);
jump('inside the parked car');assert(lift.inside(walker.position),'The cat lands inside the car');
exit(0);
assert(!lift.authorized,'Boarding and walking out without riding ends the visit');
walker.place(landing(0));tick(2.25,0,1.1);
assert.equal(lift.nearest(walker.position)?.kind,'clubhouse-password');
assert(walker.position.x<S.x-S.front-.30,'The gate is solid after leaving the summoned cab');
assert(lift.unlock('9lives',walker.position));tick(2.25,0,1.1);
assert(lift.inside(walker.position),'A new password visit can board the parked cab');
ride(1);ride(0);exit(0);

for(const z of [-35.12,-29.06])for(let x=-138.25;x<=-133.1;x+=.1)
 assert(clear(x,24.3,z),'Clear route around the tube '+[x,z]);

for(const {deck,y} of lift.lift.stops){
 for(const [x,dx] of [[-89,1],[-87,-1],[-87,1],[-85,-1]]){
  for(const dy of [.25,1.5,2.7])for(let z=-52.9;z<=-49.5;z+=.2){
   const hit=col.raycast(new T.Ray(new T.Vector3(x,y+dy,z),new T.Vector3(dx,0,0)),1.2);
   assert(hit,'Old wall blocks sight on Deck '+deck+' at '+z);
  }
 }
 assert.equal(lift.nearest(new T.Vector3(-86.53,y,-51.2)),null,'No interaction at the old tube');
}
const patches=root.getObjectsByProperty('name','V2_retired_clubhouse_lift_wall');
assert.equal(patches.length,2);assert(patches.every(o=>o.userData.v2Deck===17));
assert(clear(-86.53,24.3,-49),'Retained vault corridor has a floor and headroom');
let stairSteps=0;
for(const a of r.components.stairs)for(const b of r.components.stairs){
 if(b.center[1]<=a.center[1]+.02||b.center[1]>a.center[1]+.25||Math.hypot(b.center[0]-a.center[0],b.center[2]-a.center[2])>.6)continue;
 stairSteps++;
 for(let k=0;k<=10;k++){
  const p=new T.Vector3(...a.center).lerp(new T.Vector3(...b.center),k/10);
  ray.origin.copy(p).y+=.45;const hit=col.raycastGround(ray,.9);
  assert(hit&&clear(p.x,hit.point.y,p.z),'Garden stair headroom '+a.id);
 }
}
assert(stairSteps>40);
for(const y of [28.3,32.3]){
 assert(!clear(S.edge,y,S.z+1.3)&&!clear(S.edge,y,S.z-1.3),'The rails still guard both sides of the gap');
}
const closed=new T.Group();box(closed,'Old_unsplit_upper_rail',[.07,1.1,2.3],[S.edge,28.85,S.z]);col.addStatic(closed);col.commit();
assert(!clear(S.edge,28.3,S.z),'Negative control: the old rail would block boarding');
const overhang=new T.Group();box(overhang,'Old_overhang_floor',[2.77,.24,.4],[-89.115,28.18,-49.6]);col.addStatic(overhang);col.commit();
seg.start.set(-89.8,26.1333332+.75,-50);seg.end.set(-89.8,26.1333332+1.65,-50);
assert(col.overlaps(seg,.35),'Negative control: former floor strip blocks stair headroom');
console.log('PASS aligned clubhouse shaft, level doors, landing and parked cab jumps, empty return relock, abandoned and completed password summons, both upper round trips, old walls and '+stairSteps+' stair transitions');
