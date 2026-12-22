import {TREE} from '../src/walk/arrival-atrium.js';
import {ARRIVAL_TOUR} from '../src/walk/arrival-tour.js';
import {passageAxis} from '../src/plan/desktop-passage-plan.js';
import {bayFittings} from '../src/walk/bay-fittings.js';
// Exercise the prepared boxes through the walker's actual broad and
// narrow phases. In particular, keep the library aisle, observation
// axis and the trolley side of the dining doorway walkable.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createCanvas} from '@napi-rs/canvas';
import {BufferGeometry,Float32BufferAttribute,Group,Line3,Vector3,Raycaster,Mesh,MeshBasicMaterial,DoubleSide} from 'three';
import {readingChair} from '../src/walk/ship-salon-joinery.js';
import {finishBucket} from '../src/walk/ship-fixture-geometry.js';
import {installGround} from '../src/v2/ground.js';
import {gallerySupports} from '../src/walk/ship-marine-exhibition.js';
import {Controller} from '../src/walk/controller.js';
import {Colliders,BODY} from '../src/walk/collision.js';
import {growFittings} from '../src/walk/grow-fittings.js';
import {registerTrail,welcomeRail} from '../src/walk/welcome-rail.js';
import {portal,hallClock,gardenWell,fittings,roomKeys,receiverLens,chartLens,growX,growZ} from '../src/walk/light-sources.js';
import {bridgeFittings} from '../src/walk/bridge-fittings.js';
import {breadBlade} from '../src/walk/dining-light.js';
import {dinnerFittings} from '../src/walk/dinner-fittings.js';
import {libraryFittings} from '../src/walk/library-watch.js';
import {sightStays} from '../src/walk/observation-sight.js';
import {transitRoll} from '../src/walk/lounge-roll.js';
import {albumKit} from '../src/walk/album-kit.js';
import {rimFittings} from '../src/walk/rim-seating.js';
import {dressServiceRooms} from '../src/walk/ship-room-craft.js';

// Tail sweep of a seated reader in the chair's local frame. The seat
// and the arc above the swept region must still be there as controls.
{
 const mesh=new Mesh(finishBucket(readingChair()),new MeshBasicMaterial({side:DoubleSide}));
 const ray=(x,y)=>new Raycaster(new Vector3(x,y,.58),new Vector3(0,0,-1),0,.382).intersectObject(mesh,false);
 for(const x of [-.14,-.1,-.05,0,.05,.1,.14]){
  for(const y of [.676,.715,.814,.876])assert(!ray(x,y).length,'open the tail span');
  assert(ray(x,1.01).length,'retain the head rail');
 }
 const pad=new Raycaster(new Vector3(0,.67,0),new Vector3(0,-1,0)).intersectObject(mesh,false);
 assert(Math.abs(pad[0].point.y-.54)<.028,'match the sitting surface');
 mesh.geometry.dispose();
 mesh.material.dispose();
}

const layout=JSON.parse(await readFile('output/leo-interior-v02/layout.json','utf8'));
const glass=layout.windows.filter(w=>w.roomId==='observation-lounge');
assert.equal(glass.length,24,'lounge bow opening count');
const spec=sightStays();
assert.equal(spec.length,28);
for(const side of [-1,1]){
 const w=glass.filter(w=>Math.sign(w.center[2])===side);
 const pos=p=>new Vector3(...p).setY(p[1]-26.3);
 const front=w.filter(w=>w.center[0]>202).sort((a,b)=>Math.abs(b.center[2])-Math.abs(a.center[2]))[0].corners;
 const row=w.filter(w=>w.center[0]<202).sort((a,b)=>a.center[0]-b.center[0]).map(w=>w.corners);
 const l=pos(front[side>0?1:0]),h=pos(front[side>0?2:3]);
 for(const [A,B,k] of spec.filter(([v])=>Math.sign(v.z)===side)){
  const a=k<5?l.clone().lerp(pos(row[9][1]),k/4):pos(row[k-6][1]).lerp(pos(row[k-5][0]),.5);
  const b=k<5?h.clone().lerp(pos(row[9][2]),k/4):pos(row[k-6][2]).lerp(pos(row[k-5][3]),.5);
  assert(A.distanceTo(a)<.01&&B.distanceTo(b)<.01,'window pier moved on side '+side+' bay '+k);
 }
}
const views=JSON.parse(await readFile('scripts/walk-frame-views.json','utf8'));
const passage=JSON.parse(await readFile('src/plan/desktop-passage-data.json','utf8'));
globalThis.document={createElement:()=>createCanvas(1,1)};
// Prepared trail registration is a finish offset. Keep the interior
// platform prints and all other deck marks at their own elevations.
// Indices may be shared between triangles inside the same patch.
{
 const group=new Group(),floor=-35.7;
 const g=new BufferGeometry();
 const pts=[];
 for(const y of [.022,1.258,.022])for(const [u,v] of [[0,0],[0,.1],[.1,.1],[.1,0]])
  pts.push(-125+u,floor+y,-52+v);
 g.setAttribute('position',new Float32BufferAttribute(pts,3));
 g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11]);
 g.userData.preparedRanges=[{name:'Atrium_paw_decal',start:0,count:4},{name:'other',start:4,count:2}];
 group.add(new Mesh(g));
 assert.equal(registerTrail(group,floor),4);
 assert.equal(registerTrail(group,floor),0);
 pts.forEach((p,i)=>assert(Math.abs(g.attributes.position.array[i]-p-(i<12&&i%3===1?.012:0))<.00001));
}
// Independent batches meet exactly at the joint. A non-opposing edge
// in a cutout, and a neighbour drawn with the same coordinates, stay put.
{
 const deck=new Group(),level=-35.7;
 const plate=(x0,x1,z,name='Arrival_Liner_guide_deck')=>{
  const g=new BufferGeometry();
  const verts=[[x0,z],[x1,z],[x1,z+2],[x0,z+2]];
  g.setAttribute('position',new Float32BufferAttribute(verts.flatMap(([x,w])=>[x,level+.025,w]),3));
  g.setIndex([0,1,2,0,2,3]);
  g.userData.preparedRanges=[{name,start:0,count:2}];
  deck.add(new Mesh(g));
  return g.attributes.position;
 };
 const left=plate(-96,-95.326,-64),right=plate(-95.314,-92,-64);
 const side=plate(-91.988,-88,-60),cover=plate(-96,-95.326,-64,'cover');
 for(let i=0;i<2;i++){
  registerTrail(deck,level);
  assert.equal(left.getX(1),right.getX(0));
  assert.equal(right.getX(3),Math.fround(-95.32));
  assert.equal(side.getX(0),Math.fround(-91.988));
  assert.equal(right.getX(1),-92);
  assert.equal(cover.getX(1),Math.fround(-95.326));
 }
 // In the passage behind the arrival glazing, scale the narrower
 // deck masters to their neighbours. Never join a non-liner batch,
 // an edge beyond these walls, or the floor under a nearby door.
 const car='D02_Liner_-4_-1_0',road='D02_Liner_-4_-2_0';
 const west=plate(-119,-116.6857,-31.7300,car);
 const east=plate(-116.674,-113,-31.7300,car);
 const next=plate(-119,-116.6857,-33.7420,road);
 const farther=plate(-119,-116.6857,-33.7420,'D02_Liner_-4_-2_1');
 const distant=plate(-119,-116.6857,-29.718,road);
 for(let j=0;j<2;j++){
  registerTrail(deck,level);
  assert.equal(west.getX(1),east.getX(0));
  assert.equal(west.getZ(0),next.getZ(2));
  assert.equal(farther.getZ(2),Math.fround(-31.7420));
  assert.equal(distant.getZ(0),Math.fround(-29.718));
 }
 // Ceiling through the enlarged passenger passage. A 7 mm joint
 // and 2 mm change of height meet. Raking the wall must not move a
 // face that merely shares its Z station with this cut.
 const above=new Group();
 const flight=(name,ground,back,limit)=>{
  const g=new BufferGeometry(),a=new Float32BufferAttribute([
   -110,ground,back,-108,ground,back,-108,ground,limit,-110,ground,limit
  ],3);
  g.setAttribute('position',a);g.setIndex([0,1,2,0,2,3]);
  g.userData.preparedRanges=[{name:'D02_Liner_-4_-1_0',patchOwner:name,start:0,count:2}];
  (ground>level+3?above:deck).add(new Mesh(g));return a;
 };
 const id='d02-launch-d-02|shell',top=level+3.318;
 const crown=flight(id,top,-29.72,-28.84251),front=flight(id,top,-28.83551,-27.2);
 const lower=flight(id,level+.027,-29.72,-29.13351),toe=flight(id,level+.027,-29.1197,-27);
 const other=flight('other|shell',top,-29.72,-28.84251);
 for(let j=0;j<2;j++){
  registerTrail(deck,level,above);
  assert.equal(crown.getZ(3),front.getZ(0));
  assert.equal(lower.getZ(2),toe.getZ(1));
  assert.equal(crown.getY(0),Math.fround(level+3.32));
  assert.equal(lower.getY(1),Math.fround(level+.025));
  assert.equal(other.getZ(3),Math.fround(-28.84251));
  assert.equal(other.getY(0),Math.fround(top));
 }
}
const c=installGround(new Colliders(),new Colliders());
c.addInstances=()=>assert.fail('New collision tree in the prepared page');
for(const build of [bayFittings,growFittings,welcomeRail,bridgeFittings,libraryFittings,rimFittings,dinnerFittings]){
 const mesh=build(layout,c);
 assert(mesh.geometry.getAttribute('position').array.every(Number.isFinite));
 if(build===welcomeRail){
  const sheet=mesh.children.find(o=>o.material?.name==='Album_floor_cast');
  const {y,ray:[dx,dz]}=roomKeys.arrival;
  const {centre:[cx,cz],lip,sky,mullions}=gardenWell;
  const [h]=sky;
  // Check the actual diffuser against the aperture used in the print.
  // A rectangular lamp here would light the four diagonal control points.
  const lens=(u,v)=>{
   const origin=new Vector3(portal.x+portal.halfX*u,y+portal.y-.042,portal.z+portal.halfZ*v);
   return new Raycaster(origin,new Vector3(0,1,0),0,.049).intersectObject(mesh,false)[0]?.distance;
  };
  for(const side of [-1,1]){
   for(const end of [-1,1]){
    assert(lens(side*.68,end*.68)>.04,'opal missing inside the ring');
    assert(!lens(side*.8,end*.8),'light in the corners of the casing');
   }
   assert(lens(.8,side*portal.split/portal.halfZ)<.03,'opal web loose');
  }
  function shadow(x,z){
   const p=new Vector3(cx+x+h*dx,y+.15,cz+z+h*dz);
   return new Raycaster(p,new Vector3(0,-1,0),0,.20).intersectObject(sheet,false).length>0;
  }
  // One of the four bars is entirely masked by the lower deck.
  // Trace the others and the central lock to the floor. Stop at
  // the real rim on both decks. No stencil outside the aperture.
  for(const x of mullions.flatMap(u=>[u,-u])){
   for(const z of [-1.8,-1.1]){
    const inside=[lip,sky].every(([a,r,s])=>Math.hypot((x+(h-a)*dx)/r,(z+(h-a)*dz)/s)<1);
    assert.equal(shadow(x,z),inside,'well bar '+[x,z]);
   }
   assert(!shadow(x,-5));
  }
  assert(shadow(-1,0));
  assert(!shadow(-1,-1.65));
 }
 // Only the printed side of an interior return can mask the contour
 // pass. Check the face of the print, clear of trim and door controls.
 if(build===bridgeFittings||build===dinnerFittings){
  const {door}=layout.rooms.find(r=>r.id===(build===bridgeFittings?'d20-bridge-9':'d16-dining-7'));
  const [x,y,z]=door.center,[u,v]=door.outward;
  const mask=(offset,side,h=1.16)=>{
   const pt=new Vector3(x-v*offset-u*side,y+h,z+u*offset-v*side);
   const ray=new Raycaster(pt,new Vector3(u*side,0,v*side),.989-.059*side,1.011-.059*side);
   return ray.intersectObject(mesh,false).length>0;
  };
  for(const a of [door.width/2+.5,-5.31]){
   assert(mask(a,1),door.id+' ink can see through the printed return');
   assert(!mask(a,-1),door.id+' backing is visible from the corridor');
  }
  for(const h of [.723,1.36,2.409]){
   for(let a=2.081;a<12.21;a+=.131)assert(mask(build===bridgeFittings?-a:a,1,h),door.id+' gap in print at '+a+' by '+h);
  }
  for(const a of [-1.8,0,1.8])assert(!mask(a,1),door.id+' backing crosses the doorway');
 }
 if(build===dinnerFittings){
  const {x,y,z,door}=layout.rooms.find(r=>r.id==='d16-dining-7');
  const check=(eye,u,h,v)=>{
   const pt=new Vector3(x+u,y+h,z+v);
   const ray=new Raycaster(eye,pt.clone().sub(eye).normalize(),0,eye.distanceTo(pt)-.006);
   const blocked=ray.intersectObject(mesh,false)[0];
   assert(!blocked,'Service hardware covers '+pt.toArray()+' at '+blocked?.point.toArray());
  };
  // Read the title inside the entrance. Read all three existing menu
  // cards while approaching the pass, right up to the guard.
  const entry=new Vector3(...door.center).add(new Vector3(0,1.63,1.4));
  for(let i=-14;i<=14;i++)for(const h of [2.827,3.088,3.385])
   check(entry,.25*i,h,13.955);
  for(const reach of [8,13,14])for(const dx of [-2.84,0,2.84]){
   const eye=new Vector3(x+dx,y+1.63,z+reach);
   for(const d of [-1.24,0,1.24])for(const h of [2.02,2.633])check(eye,dx+d,h,14.917);
  }
 }
 if(build===libraryFittings){
  // A local pre-rotation about sea level can detach the sloping
  // shelves and send them right through the books in the next aisle.
  const {x,y,z}=layout.rooms.find(r=>r.id==='d16-library-2');
  // Both sides of each shaded desk. The four brass tips touch the
  // floor. The cushion casts farther away and the underside is open
  // except where a different piece throws across it.
  const cast=mesh.getObjectByName('Furniture silhouettes');
  const key=roomKeys.library;
  const inkAt=(a,b)=>new Raycaster(new Vector3(a,y+.151,b),new Vector3(0,-1,0),0,.171)
   .intersectObject(cast,false).length>0;
  let open=0;
  for(const [a,b] of fittings.reader.centres)for(const side of [-1,1])for(const end of [-1,1]){
   const u=a+side,v=b+end*1.25;
   for(const sx of [-1,1])for(const sz of [-1,1]){
    const x=u+sx*.256,z=v+sz*.247;
    assert(inkAt(x,z),'missing reading chair foot');
    // The two grazing legs used to stop short of the cushion.
    for(const h of [.36,.4,.44]){
     const a=u+sx*.229+h*key.ray[0],b=v+sz*.22+h*key.ray[1];
     assert(inkAt(a,b),'gap in a chair leg projection');
    }
   }
   assert(inkAt(u+.46*key.ray[0],v+.46*key.ray[1]),'missing reading seat');
   if(!inkAt(u-.125,v))open++;
  }
  assert(open>=16,'do not fill the opening between chair legs');
  const wheel=new Raycaster();
  for(const side of [-1,1])for(const level of [1.159,2.135]){
   wheel.set(new Vector3(x-12,y+level,z+1+side*1.9),new Vector3(0,0,-side));
   const t=wheel.intersectObject(mesh,false)[0]?.distance;
   assert(t>.59&&t<1.2,'reading tray off trunnion');
  }
  mesh.geometry.computeBoundingBox();
  const {min,max}=mesh.geometry.boundingBox;
  assert(min.y>=y-.001&&max.y<y+3.51&&min.z>z-22&&max.z<z+17,'library fitting outside its envelope');
  // The siding is re-cut for public circulation before the lamps are
  // installed. The raised deck letters must still sit against their plate.
  const library=layout.rooms.find(r=>r.id==='d16-library-2');
  const {b,cut}=passage.rooms.find(r=>r.id===library.id);
  const shift=x=>passageAxis(x,b[0],b[1],cut[0],cut[1]);
  const left=shift(b[0]),right=shift(b[1]);
  const narrowed={...library,x:(left+right)*.5,width:right-left};
  const test=libraryFittings({rooms:[narrowed]},null);
  for(const [m,wall,type] of [[mesh,b[0],x-25.8],[test,left,shift(x-25.8)]]){
   for(const dz of [-1.94,0,1.94]){
    const ray=new Raycaster(new Vector3(type+.002,y+3.061,z+dz),new Vector3(-1,0,0),0,.074);
    assert(ray.intersectObject(m,false).length,'air behind library lettering');
   }
   m.geometry.computeBoundingBox();
   assert(m.geometry.boundingBox.min.x>=wall,'library fixtures in public passage');
  }
 }
 if(build===growFittings){
  // Catch local fittings (or one of their parts) left at world zero.
  const room=layout.rooms.find(r=>r.id==='d03-farm-1');
  // Check the physical cut at the back of each folded front.
  // It must meet the tray and finish below, never in the same
  // plane as, the uncovered part of the lamp.
  const rail=mesh.geometry.attributes.position;
  const cornerKey=(x,y,z)=>[x,y,z].map(m=>Math.round(1e4*m)).join(',');
  const corners=new Set(),pale=new Set(),tint=mesh.geometry.attributes.color;
  for(let i=0;i<rail.count;i++){
   const key=cornerKey(rail.getX(i),rail.getY(i),rail.getZ(i));
   corners.add(key);
   if(Math.min(tint.getX(i),tint.getY(i),tint.getZ(i))>.54)pale.add(key);
  }
  for(const x of growX)for(const z of growZ){
   if((x===-9||x===0)&&Math.abs(z)===7)continue;
   for(const h of [.3,1.18,2.06])for(const side of [-1,1]){
    const end=room.x+x+side*2.545,back=room.z+z-Math.sign(z)*.67;
    const linerEnd=room.x+x+side*2.354;
    for(const edge of [.67,.9045])assert(pale.has(cornerKey(linerEnd,room.y+h+.116,room.z+z-Math.sign(z)*edge)),
     'missing pale liner between tray uprights');
    assert(corners.has(cornerKey(end,room.y+h+.116,back)),'fold misses tray rim');
    assert(corners.has(cornerKey(end,room.y+h-.1215,back)),'check lens clearance');
   }
  }
  // A completely correct top-down silhouette on an opaque deck
  // must also leave the stair open. Check the full length of each
  // projected triangle edge. A pair of dry endpoints isn't enough.
  const sheet=mesh.getObjectByName('Furniture silhouettes').geometry;
  const q=i=>{
   const id=sheet.index.getX(i),v=sheet.attributes.position;
   return [(v.getX(id)-room.x+4)/9.5,(v.getZ(id)-room.z)/4.1];
  };
  for(let i=0;i<sheet.index.count;i+=3){
   let winding=0;
   for(let j=0;j<3;j++){
    const [x,z]=q(i+j),[u,v]=q(i+(j+1)%3);
    const dx=u-x,dz=v-z;
    const t=Math.min(1,Math.max(0,-(x*dx+z*dz)/(dx*dx+dz*dz||1)));
    assert(Math.hypot(x+dx*t,z+dz*t)>.99999,'shadow crosses the open well');
    winding+=Math.sign(u*z-v*x);
   }
   assert.notEqual(Math.abs(winding),3,'shadow spans both sides of the well');
  }
  mesh.geometry.computeBoundingBox();
  const {min,max}=mesh.geometry.boundingBox;
  for(const v of [min,max]){
   assert(Math.abs(v.x-room.x)<room.width/2+.1 && Math.abs(v.z-room.z)<room.depth/2+.1,
    'Outside garden A: '+v.toArray());
  }
 }
}
dressServiceRooms({bands:new Map([[16,new Group()]])},{rooms:layout.rooms.filter(r=>r.id==='observation-lounge')},c);
const hit=(x,y,z)=>c.overlaps(new Line3(new Vector3(x,y+BODY.radius+.01,z),
 new Vector3(x,y+BODY.height-BODY.radius,z)),BODY.radius);
gallerySupports(c,-23.7);
const inclined=layout.rooms.find(r=>r.id==='d20-bridge-9').hullFacadeContract?.reveal?1:0;
assert.equal(c.groups.filter(g=>g.name==='album-Bridge_lens').length,inclined);
// The printer occupies the rear of the existing desk only. Its top
// catches a jump from the counter without narrowing the doorway.
{
 const deck=roomKeys.bridge.y;
 const [, ,z]=layout.rooms.find(r=>r.id==='d20-bridge-9').door.center;
 const shell=c.groups.find(g=>g.name==='album-Bridge_docket');
 const watch=c.groups.find(g=>g.name==='album-Bridge_watch');
 assert.equal(shell.items.length,1);
 for(const k of ['x','z']){
  assert(shell.items[0].box.min[k]>=watch.items[0].box.min[k]);
  assert(shell.items[0].box.max[k]<=watch.items[0].box.max[k]);
 }
 assert(hit(151.91,deck+1.63,z+2.41),'missing upper printer stop');
 for(const u of [-1,0,1])assert(!hit(151.91,deck,z+u),'printer in pressure opening');
}
// The two rocker banks sit on the existing desks. Their upper
// edges stop a jump while the pilot's seat stays outside the guard.
{
 const helm=new Colliders(),guards=c.groups.filter(g=>g.name==='album-Bridge_rockers');
 assert.equal(guards.length,1);
 assert.equal(guards[0].items.length,2);
 helm.groups.push(...guards);
 for(const z of [-7,7]){
  const test=(x,y)=>helm.overlaps(new Line3(
   new Vector3(x,roomKeys.bridge.y+y+BODY.radius,z),
   new Vector3(x,roomKeys.bridge.y+y+BODY.height-BODY.radius,z)),BODY.radius);
  assert(test(185.93,1.12)&&!test(185.93,1.16),'Rocker caps and feet disagree');
  assert(!test(184.79,.2),'Rocker bank blocks the pilot seat');
 }
}
assert.equal(c.groups.filter(g=>g.name==='album-Bridge_plot_title').length,1);
assert.equal(c.groups.filter(g=>g.name==='album-Dining_menu').length,1);
assert.equal(c.groups.length,140+inclined);
// Two folded trays still cover each channel. The supply rail
// extends farther aft, above the watch. Its lamps clear a walker.
{
 const a=c.groups.find(g=>g.name==='album-Bridge_supply'),deck=roomKeys.bridge.y;
 assert.equal(a.items.length,2);
 for(const z of [-24,-23])for(const x of [156.62,167.9]){
  assert(!hit(x,deck,z),'new shade blocks the walk');
  assert(hit(x,deck+1.12,z),'missing folded edge over POWER');
 }
}
// RADIO's headband and its boom are on the casing side of the stop.
// The old separate stop in front of the cabinet must not catch a turn.
{
 const group=c.groups.find(g=>g.name==='album-Bridge_casing');
 const at=(x,y,z)=>group.items.some(({box})=>box.containsPoint(new Vector3(x,roomKeys.bridge.y+y,z)));
 assert(at(160.227,1.001,24.601)&&at(160.84,1.584,24.46));
 assert(!at(160.82,1.49,24.63));
 assert(!c.groups.some(g=>g.name==='album-Bridge_headset'));
}
assert.deepEqual(c.v2Ground.groups.map(g=>g.name),c.groups.map(g=>g.name));
for(let i=0;i<c.groups.length;i++)assert.equal(c.v2Ground.groups[i],c.groups[i]);
let n=0;
for(const group of c.groups)for(const {box,matrix} of group.items){
 const {x,y,z}=box.getCenter(new Vector3());
 if(group.name==='album-Library_hold_card'){
  const [a,b]=fittings.reader.centres[1],top=roomKeys.library.y+fittings.reader.top;
  assert(Math.abs(box.min.y-top)<.002&&Math.abs(box.max.y-top-.272)<.002);
  assert(box.min.x>a-.71&&box.max.x<a-.23&&box.min.z>b+.18&&box.max.z<b+.6495);
  const stop=new Colliders();stop.groups.push(group);
  const test=(u,v,y0)=>stop.overlaps(new Line3(
   new Vector3(a+u,y0+BODY.radius,b+v),new Vector3(a+u,y0+BODY.height-BODY.radius,b+v)),BODY.radius);
  assert(test(-.482,.411,top)&&!test(-.482,.411,top+.275),'hold slip detached');
  for(const edge of [-1,1])for(const side of [-1,1])
   assert(!test(edge,1.25*side,top-.4),'hold slip catches a chair');
 }
 if(group.name==='album-Lounge_transit'){
  // Check the *turned* stop, not the broad-phase bounds. The open paper
  // and its lower wheel should end at the same place as the contact.
  const k=albumKit(box.min.y,null);
  transitRoll(k,{block(){},print(){}},null,box.min.y);
  const model=k.finish().geometry.applyMatrix4(matrix.clone().invert());
  model.computeBoundingBox();
  const bounds=group.bvh.geometry.boundingBox;
  assert(bounds.clone().expandByScalar(.002).containsBox(model.boundingBox),'watch roll overhangs stand');
  for(const axis of ['x','y','z'])for(const edge of ['min','max'])
   assert(Math.abs(bounds[edge][axis]-model.boundingBox[edge][axis])<.105,'excess clearance at watch roll');
  model.dispose();
 }
 if(group.name==='album-Bridge_lens'){
  const tray=new Colliders();tray.groups.push(group);
  const p=group.bvh.geometry.attributes.position;
  assert.equal(p.count,252);
  for(let j=0;j<p.count;j+=3){
   const u=new Vector3();
   for(let k=0;k<3;k++)u.add(new Vector3().fromBufferAttribute(p,j+k));
   u.multiplyScalar(1/3).applyMatrix4(matrix);
   assert(tray.overlaps(new Line3(u.clone().setY(u.y-.004),u.clone().setY(u.y+.004)),.012),
    'gap in bridge lamp stop at '+u.toArray());
  }
  const at=(x,z,h)=>{
   const y=roomKeys.bridge.y+h;
   return tray.overlaps(new Line3(new Vector3(x,y+BODY.radius,z),
    new Vector3(x,y+BODY.height-BODY.radius,z)),BODY.radius);
  };
  for(const z of [0,2.71,5.13,-5.4]){
   assert(!at(156.8,z,0),'lamp interferes with a standing head');
   assert(at(156.8,z,1.94),'jump into the low end of the lamp at '+z);
   assert(!at(176,z,1.94),'high light catches jump at '+z);
  }
  assert(!at(156.8,-7,1.94),'tray extends into the open aisle');
 }else if(group.name==='album-Lounge_laminate'){
  const plate=new Colliders();plate.groups.push(group);
  const points=group.bvh.geometry.attributes.position;
  assert.equal(points.count,96);
  for(let j=0;j<points.count;j+=3){
   const u=new Vector3();
   for(let i=j;i<j+3;i++)u.add(new Vector3().fromBufferAttribute(points,i));
   u.multiplyScalar(1/3).applyMatrix4(matrix);
   const probe=new Line3(u.clone().setY(u.y-.023),u.clone().setY(u.y+.023));
   assert(plate.overlaps(probe,.02),'void in the observation laminate');
  }
 }else if(group.name==='album-Bay_lift_ticket'||/^album-Bridge_(press_|quadrant|index|radio|strut|clip)/.test(group.name)){
  // These boxes follow a rotating bearing, head or sight. The midpoint
  // of a broad-phase edge can be a full metre outside the actual face.
  // Probe all six real faces, in isolation, through the normal grid.
  const alone=new Colliders();alone.groups.push(group);
  const {max}=group.bvh.geometry.boundingBox;
  for(const axis of ['x','y','z'])for(const side of [-1,1]){
   const p=new Vector3();p[axis]=max[axis]*side;p.applyMatrix4(matrix);
   const foot=p.clone();foot.y-=BODY.radius*.52;
   const head=p.clone();head.y+=BODY.radius*.52;
   assert(alone.overlaps(new Line3(foot,head),BODY.radius),group.name+' open on '+axis+side);
  }
 }else{
  assert(hit(x,box.min.y,box.min.z),group.name+' passable from near side');
  assert(hit(x,box.min.y,box.max.z),group.name+' passable from far side');
 }
 assert(y>box.min.y);
 n++;
}
assert.equal(n,491+inclined);
// On the port return you can touch the blades, but the inner
// and outer steps and the way to the charts have to stay clear.
{
 const g=c.groups.find(g=>g.name==='album-Bridge_chart_lamp');
 const {box}=g.items[0],y=roomKeys.bridge.y;
 const stop=new Colliders();stop.groups.push(g);
 const {x,z,half:w,y:cy,rise:h,blades}=chartLens;
 assert(box.min.y<=y+cy-h-.092&&box.max.y>=y+cy+h+.092);
 assert(box.min.x>150&&box.max.x<x+.18);
 assert(box.min.z> -23&&box.max.z< -18.4);
 for(const u of [-w,0,w,...blades.map(b=>b[0])]){
  const at=a=>stop.overlaps(new Line3(new Vector3(a,y+BODY.radius,z+u),new Vector3(a,y+BODY.height-BODY.radius,z+u)),BODY.radius);
  assert(at(x+.12)&&!at(151.1)&&!at(149.62),'lighting panel outside its glass bay');
 }
}
// The lip under the wing bank meets a jump, never a standing head.
{
 const lens=receiverLens;
 const stop=c.groups.find(g=>g.name==='album-Bridge_receiver');
 const {box}=stop.items[0],y=roomKeys.bridge.y;
 const alone=new Colliders();alone.groups.push(stop);
 for(const z of [lens.z,...lens.blades.map(([u])=>lens.z+u)]){
  const at=lift=>{
   const foot=new Vector3(box.max.x+.08,y+lift+BODY.radius,z);
   return alone.overlaps(new Line3(foot,foot.clone().setY(y+lift+BODY.height-BODY.radius)),BODY.radius);
  };
  assert(!at(.01)&&at(.43),'receiver lamp obstructs aisle or lets head through');
 }
}
{
 const {center:[cx,y,cz],width}=layout.rooms.find(r=>r.id==='d16-dining-7');
 const lip=cx+width/2-.342;
 assert(!hit(lip-.13,y,cz),'walk under the window sign');
 assert(hit(lip-.13,y+.7,cz),'jump through the window sign');
 assert(!hit(lip-.4,y+.7,cz),'guard beyond the new sign');
 // Jump from the queue at the gap between the steel guard and
 // the course card. Neither side of the service crown is open.
 for(const dx of [-19.42,-12.65,12.52,19.42])for(const s of [-1,1]){
  const x=cx+dx,z=cz+15+s*.882;
  assert(!hit(x,y,z),'crown blocks the queue');
  assert(hit(x,y+1.14,z),'jump enters the top of the buffet at '+x+' '+z);
 }
 for(const s of [-1,1])assert(!hit(cx+s*20.14,y+1.14,cz+15),'crown closes the gate');
 const bx=cx+breadBlade.dx,bz=cz+15+breadBlade.dz;
 for(const offset of [-.52,0,.52]){
  assert(!hit(bx,y,bz+offset),'service card blocks walking');
  assert(hit(bx,y+.49,bz+offset),'jump through the service card');
 }
 assert(!hit(bx,y+.49,bz+1.042),'service card stop in the clear aisle');
 assert(!hit(bx+.51,y+.49,bz+.5),'service card stop too wide');
 for(const dx of [-15,-8,8,15]){
  const x=cx+dx,z=cz+15;
  for(const s of [-1,1]){
   assert(hit(x+s*1.886,y+.99,z+.496),'walks through brass guard');
   assert(!hit(x+s*1.886,y,z+1.02),'passage behind guard');
  }
  assert(hit(x,y+.99,z),'can stand inside the opal shelf');
 }
 assert(hit(cx-15+1.886,y+2.12,cz+15.496),'upper bracket open');
}
assert(hit(-66.58,20.3,-34.19),'new books');
for(let z=-36;z< -31;z+=.17)for(const x of [-68.1,-65.1])
 assert(!hit(x,20.3,z),'preserve both paths round the display');
// The brake has a wider reach than the copper cheek. Approach from
// the file and stacks, and reach each lower grip from its own side.
for(const s of [-1,1]){
 assert(hit(-57,20.3,-43.40251+s*1.36),'atlas file');
 assert(hit(-57+s*1.51,20.3,-43.40251+s*.104),'brake reach');
 assert(!hit(-57+s*1.51,20.3,-43.40251+s*1.12),'clear at the open book');
}
for(const dx of [-18,-9,0,9,18])for(const side of [-1,1]){
 const post=-45+dx+side*2.405;
 for(const dl of [0,.82,-1.24]){
  assert(hit(post,21.6,-53.90251+dl),'solid arch on jump');
  assert(!hit(post,20.3,-53.90251+dl),'no lost access below the arch');
 }
}
for(const x of [-59,-55])for(let z=-45.71;z< -40;z+=.125)assert(!hit(x,20.3,z),'pass the index cabinet');
for(let x=-69;x< -21;x+=.125)assert(!hit(x,20.3,-53.9),'clear between stacks');
for(const s of [-1,1]){
 for(const x of [157,162.5,167.5,173]){
  for(let z=21;z<29;z+=.1)assert(!hit(x,36.3,s*z),'clear between watch stations '+x+'/'+s*z);
 }
 assert(hit(162.5,37.34,s*24+.882),'missing underside of the channel visor');
 assert(!hit(162.5,36.3,s*24.39),'standing at channel');
 for(const x of [162.5,167.5])for(const z of [23.45,24,24.39,24.55])
  assert(hit(x,37.31,s*z),'jump through tray in the cross passage');
}
for(const [x,z] of [[158,10],[160,-30],[161,25],[154.36,-26],[166,-25],[175,-27.7]]){
 assert(!hit(x,36.3,z),'walk in front of watch station '+x+'/'+z);
}
assert(hit(162,38.7,12),'crown of the quadrant');
// The through aisle, the station's standing space and the back of
// the desk all lead past this new solid without a jump or a crouch.
for(let x=151.6;x<166;x+=.15)for(const z of [-27.748,-31.24,-36.54])
 assert(!hit(x,36.3,z),'bridge wing route at '+x+','+z);
for(let z=-36;z< -28;z+=.15)for(const x of [153,159.3])
 assert(!hit(x,36.3,z),'bridge press approach at '+x+','+z);
assert(hit(22.37,20.3,39.24),'menu case');
assert(hit(23.32,20.3,40.8),'tray rail');
for(let z=38;z<42.9;z+=.125){
 assert(!hit(21.21,20.3,z),'beside the four-top');
 assert(!hit(23.86,20.3,z),'along the hot counter');
}
for(let x=16;x<38;x+=.15)assert(!hit(x,20.3,44.4),'dining cross aisle');
for(let z=-40.2;z<=-37.8;z+=.1)assert(!hit(92.43,-23.7,z),'gallery doorway');
assert(hit(92.47,-23.7,-36.45),'lake section');
assert(hit(97.37,-23.7,-25.37),'feed shelf');
for(let z=-26.58;z<-24.15;z+=.09){
 assert(!hit(97.11,-23.7,z),'feed shelf approach');
 assert(!hit(98.53,-23.7,z),'service passage');
}
assert(hit(94.84,-23.7,-4.43),'display');
assert(hit(123.56,-23.7,-35.69),'gauge');
for(const z of [35.42,38.68,33.42,55.32])for(let x=24;x<=27;x+=.2){
 assert(!hit(x,20.3,z));
 assert(!hit(x,21.6,z),'retired tray chain');
}
assert(!hit(123.32,-23.7,-35.69),'standing room');
assert(!hit(197,-35.7,-3.32),'walk beneath gantry');
assert(hit(197,-33.8,-3.32),'rotor stops a jump');
assert(hit(194.386,-35.7,-35.08),'tool stand');
assert(hit(197,-35.7,-35.08),'test lead mast');
for(let x=190;x<201;x+=.11)assert(!hit(x,-35.7,-36.63),'outer working walk');
assert(hit(195,-35.7,-34.15),'probe engaged at shoulder height');
// Space stays open for a walker. On a jump, both the inner
// service sheet and the original boards are solid, as are the stays.
for(const u of [163.1,197.1])for(const s of [-1,1]){
 assert(hit(u,-35.7+.9,s*9.85),'jump into pad board');
 assert(hit(u,-35.7+4.05,s*7.54),'pad board hanger');
 assert(!hit(u,-35.7+.66,s*9.85),'low clearance under pad');
}
assert(hit(197.52,-35.7+1,-6.76),'clip through the socket record');
assert(hit(197.28,-35.7+2.39,-6.81),'clip through the latch');
assert(!hit(197.52,-35.7+.73,-6.76),'low clearance under docket');
assert(!hit(197.52,-35.7+1.44,-5.83),'sheet blocks empty air');
// All four pad approaches, the two crew marks, and the original
// handling strip stay clear. The fork and raised reel take a jump.
for(let x=149;x<219;x+=.25)
 for(let z=-15;z<=15;z+=.5)assert(!hit(x,-35.7,z),'Handling strip');
for(let x=178;x<181.8;x+=.25)assert(!hit(x,-35.7,-19.22));
for(const x of [176,179,161,195])assert(!hit(x,-35.7,-17));
assert(hit(181.36,-35.7,-16.68),'Tow fork');
assert(hit(182.967,-33.68,-16.631),'Reach over the bottle');
assert(!hit(182.967,-33.337,-16.631),'Over the stopper');
assert(hit(182.819,-33.794,-17.072),'Reach over the cup');
assert(hit(184.41,-33.55,-16.68),'Tow drum');
assert(!hit(184.41,-32.99,-16.68),'Over drum');

// Drop onto isolated furniture with the same ray queries as a prepared walk.
// An obstacle-only group stops a run but lets the feet fall into the solid.
for(const id of ['Library_new','Atlas_file','Atlas_rest','Atlas_brake','Hot_well','Hot_rail','Second_sitting_trolley','Tea_bar','Tea_urn','Bridge_press_case','Bridge_press_roll','Bridge_files','Bridge_chart','Bridge_watch','Bridge_docket','Library_book_trucks','Library_drop_base','Library_drop_head','Lounge_finder','Lounge_transit','Bay_tug','Bay_flask','Bay_cup','Bay_spool','Bay_pin']){
 const group=c.groups.find(g=>g.name==='album-'+id);
 for(const {box} of group.items){
  const top=box.getCenter(new Vector3());top.y=box.max.y;
  const alone=installGround(new Colliders(),new Colliders());
  alone.groups.push(group);alone.v2Ground.groups.push(c.v2Ground.groups[c.groups.indexOf(group)]);
  const walker=new Controller(alone);walker.place(top.clone().setY(top.y+2.3));
  for(let i=0;i<66;i++)walker.step(1/60,new Vector3());
  assert(walker.grounded&&Math.abs(walker.position.y-top.y)<.005,id+' dropped through upper face');
 }
}
for(let z=-4;z<=0;z+=.25)assert(!hit(161,-35.7,z));
assert(hit(161,-35.7+1.8,-2.54));
assert(hit(179.34,26.3,4.13));
assert(hit(202.72,26.3,4.52),'observation chart');
for(let x=199;x<204;x+=.1){
 assert(!hit(x,26.3,3),'lost clear axis by the observer');
 assert(!hit(x,26.3,5.93),'lost bypass by the outer reading seats');
}
for(let z=2.5;z<7;z+=.1)assert(!hit(177.73,26.3,z),'original gap by the handrail');

// A held jump used to lift the eye to 3.05 m, right through hanging
// equipment. Check both states at the lowest points and between bays.
const farm=layout.rooms.find(r=>r.id==='d03-farm-1');
for(const side of [-1,1]){
 for(const offset of [-9,0]){
  const p=farm.x+offset,z=farm.z+side*7;
  assert(hit(p,farm.y+1.41,z),'mist tray above tree');
  assert(!hit(p,farm.y+1.41,z+1.36*side),'preserve the gap between rows');
  for(const end of [-1,1])for(const edge of [-1,1]){
   assert(hit(p+end*2.38,farm.y,z+edge*.58),'forked timber bed support');
   assert(!hit(p+end*2.85,farm.y,z+edge*.58),'pass between growing beds');
  }
 }
 const a=farm.x+13.5,d=farm.z+side*6.259;
 for(const x of [a,a-1.86,a+1.86]){
  assert(hit(x,farm.y+1.49,d),'collector bracket');
  assert(!hit(x,farm.y,d),'collector clears feet and head');
 }
 for(let q=0;q<6.26;q+=.086){
  assert(hit(a,farm.y+1.68,farm.z+side*q),'pitched condensate pipe');
  assert(!hit(a,farm.y,farm.z+side*q),'pass under condensate pipe');
 }
}
// Load the basket, jump into the dial and pass along both open sides.
const hook=farm.x-11.098,fruit=farm.z+7.71;
for(const h of [0,.69,1.91])assert(hit(hook,farm.y+h,fruit),'citrus pan and spring scale');
for(let d=-.4;d<.4;d+=.1){
 assert(!hit(hook+d,farm.y,fruit+.68),'clear orchard aisle');
 assert(!hit(hook-.752,farm.y,fruit+d),'clear picking station');
}
const trap=farm.x+13.5,w=farm.z+.48;
for(const h of [0,.1,.25])assert(!hit(trap,farm.y+h,w),'open ground under filter');
for(const offset of [0,.12,-.14])assert(hit(trap,farm.y+.97,w+offset),'glass strainer');
for(let i=.37;i<3.23;i+=.23)assert(hit(trap-i,farm.y+1.69,w+.353),'coil and loop');
assert(hit(farm.x-20.615,farm.y,farm.z-3.24),'nursery bath');
assert(hit(farm.x-20.615,farm.y+1.8,farm.z-3.24),'nursery wheel');
for(let x=-140;x<-129;x+=.12)assert(!hit(x,farm.y,farm.z-.71),'clear garden cross aisle');
for(const [x,y,z] of [[farm.x-20.615,farm.y,farm.z+1.453],
 [farm.x-20.615,farm.y,farm.z+2.225],[-43,20.3,-31.4025],
 [30,20.3,34.39972],[30.77,20.3,34.39972],[19,20.3,49.39972]]){
 assert(!hit(x,y,z));
 assert(hit(x,y+1.3,z));
}
assert(!hit(25.56,21.6,39.55),'air between rails is clear');
// The face clears a standing visitor but stops an upward jump.
const hall=layout.rooms.find(r=>r.id==='d02-arrival-1');
// Luggage parked on the shoulder. Keep the doorway, spawn, clock
// and straight lines between the five original arrival-tour targets.
const stops=[[-24.6,0],...ARRIVAL_TOUR.map(({at:[x,,z]})=>[x,z])];
for(let i=1;i<stops.length;i++){
 const [x,z]=stops[i-1],[u,v]=stops[i];
 for(let t=0;t<=1;t+=.01)assert(!hit(hall.x+x+(u-x)*t,hall.y,hall.z+z+(v-z)*t),'tour leg '+i);
}
for(let x=-141;x< -126;x+=.1)for(const z of [-54.44,-52.51,-50.6])
 assert(!hit(x,hall.y,z),'arrival approach');
// Each of the little stamped slots clears a standing passenger. The
// two at the hull and the one inboard stop a jump at their actual lip.
for(const [i,j] of [[6,-4],[10,-4],[6,2]]){
 const x=-141+(i-.5)*4.285,z=-54.41751+j*4.65;
 assert(!hit(x,hall.y+1.09,z));
 assert(hit(x,hall.y+1.22,z),'arrival lamp '+i+' '+j);
}
// Keep the climb open even with the folded brass return fitted. Test
// the original landings and the lines between them, including the
// last jump through the slot in the garden rail.
const climb=TREE.platforms.map(([a,y])=>[
 hall.x+TREE.x+TREE.reach*Math.cos(a),hall.y+y,hall.z+TREE.z+TREE.reach*Math.sin(a)
]);
for(let i=1;i<climb.length;i++){
 const [x,y,z]=climb[i-1],[u,h,v]=climb[i];
 for(let step=0;step<=24;step++){
  const t=step/24;
  assert(!hit(x+(u-x)*t,y+(h-y)*t,z+(v-z)*t),'garden landing '+i);
 }
}
{
 const [x,z]=gardenWell.centre;
 for(const m of [-1,1]){
  const h=gardenWell.lip[2]+.30;
  assert(!hit(x,hall.y+1,z+m*h));
  assert(hit(x,hall.y+1.19,z+m*h),'garden folded return');
  assert(!hit(x,hall.y+1.19,z+m*(h-1.1)),'inner edge free');
 }
}
assert(hit(-133.38,hall.y,-49.26),'luggage case');
assert(hit(-133.18,hall.y+.92,-47.69),'push bow');
for(let x=hallClock.x-2;x<hallClock.x+2;x+=.1)assert(!hit(x,hall.y,hallClock.z));
assert(hit(hallClock.x,hall.y+.5,hallClock.z));
for(const z of [portal.z-4.6,portal.z,portal.z+4.6]){
 assert(!hit(portal.x,hall.y+1,z),'clear aisle under the welcome light');
 assert(hit(portal.x,hall.y+1.22,z),'jump through the transom');
}
for(const {name,at} of views)assert(!hit(...at),name+' intersects new furniture');
// The intake belongs on the short end, outside the clear central aisle.
assert(hit(-46.735,20.3,-31.04),'book return');
assert(hit(-46.735,21.45,-31.04),'intake cowl');
assert(!hit(-46.735,21.834,-30.63),'above cowl beside vault');
for(let z=-40;z< -27;z+=.25){
 for(const x of [-45.6,-45,-44.51,-43])assert(!hit(x,20.3,z),'reading aisle');
}
// Gentle 20 degree/s bend from the native Go to landing through 33 m.
for(let a=0;a<.727;a+=.005)assert(!hit(-45-5.84*(1-Math.cos(a)),20.3,-28.8-5.84*Math.sin(a)),'lending turn');
// Keep the approach between the second sitting and the tea urn
// wide enough for the turn into the aisle and the seat at the back.
for(let a=0;a<.82;a+=.005)assert(!hit(25-5.84*(1-Math.cos(a)),20.3,28.8+5.84*Math.sin(a)),'service turn');
assert(hit(22.88,20.3,31.22),'tea bar');
assert(hit(22.88,21.89,31.41),'urn handle');
for(let z=27.5;z<58;z+=.25)assert(!hit(25,20.3,z));
assert(hit(195,26.3,26.95),'planetarium');
for(let x=171;x<203;x+=.25)assert(!hit(x,26.3,0));
console.log(n+' prepared stops, '+views.length+' camera positions and both axial routes pass');
