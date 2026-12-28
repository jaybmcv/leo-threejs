// The Go to landings on the Hydro-Nip Lounge's forward wall follow the desktop passage refit (ship-passage-features.js).
// The refit moves that wall aft by CLUB_FRONT with the arcade row and the vault door on it. Before 2026-12-24 the five
// landings stayed where the unrefitted wall was: four arrived behind the wall, in the passage, and the treadmill's fell
// inside its own deck and was refused.
// Laundry and Parcels also move when the passages open. A jump to the
// original room centreline can succeed while leaving the visitor outside.
//   node scripts/check-passage-places.mjs
import assert from 'node:assert/strict';
import * as T from 'three';
import {BODY,bandOf} from '../src/walk/collision.js';
import {forumProjection} from '../src/walk/ship-forum-fittings.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {doorFront} from '../src/walk/transit-sign-mounts.js';
import {EAR_CLASSROOM,workroomFrames} from '../src/walk/ship-workroom-plan.js';
import {launchEFitout} from '../src/v2/launch-e-fitout.js';
import {launchDFitout} from '../src/v2/launch-d-fitout.js';
import layout from '../src/plan/selected-layout.js';
import {featurePlaces} from '../src/v2/goto-features.js';
import {roomPlaces} from '../src/v2/wayfinding-data.js';
import passages from '../src/plan/desktop-passage-data.json' with {type:'json'};
import {CLUB_FRONT,activateDesktopClubhouse,onDesktopClubhouse} from '../src/plan/clubhouse-passage.js';
import {CLUB_WALL_PLACES,movePassagePlaces} from '../src/walk/ship-passage-features.js';
import {LOUNGE_PLAN} from '../src/plan/lounge-layout-v2.js';

assert(CLUB_FRONT>0,'the refit moves the wall aft');
const places=[...featurePlaces(layout),...roomPlaces(layout)];
const control='d04-control-8';
const before=new Map(places.map(p=>[p.id,{at:[...p.at],yaw:p.yaw}]));
const services=new Map(passages.rooms.filter(r=>/^neighborhood-\d+-(laundry|parcels)$/.test(r.id)).map(r=>[r.id,r]));
assert.equal(services.size,20,'two translated service bays per neighbourhood');
for(const [id,{b}] of services){
 const z=before.get(id).at[2];
 assert.equal(z,(b[2]+b[3])/2,id+' originally faces the unshifted centre');
}
for(const id of CLUB_WALL_PLACES)assert(before.has(id),id+' is no longer a Go to place: update CLUB_WALL_PLACES');
// Unrefitted (phones, the authoring walk): every landing stands on the room side of the planned wall.
for(const id of CLUB_WALL_PLACES)assert(before.get(id).at[0]<LOUNGE_PLAN.arcadeWall-1,id+' stands clear of the planned wall');
// Nothing moves until the refit is active, and then exactly once.
let ran=0;onDesktopClubhouse(()=>{ran+=movePassagePlaces(places,layout);});
assert.equal(ran,0,'no move before the refit');
activateDesktopClubhouse();
assert.equal(ran,CLUB_WALL_PLACES.length+services.size+2,'each adjusted destination moves once');
assert.equal(movePassagePlaces(places,layout),0,'a second call moves nothing');
const wall=LOUNGE_PLAN.arcadeWall-CLUB_FRONT;
for(const p of places){
 const {at:was,yaw}=before.get(p.id);
 assert.equal(p.yaw,yaw,p.id+' keeps its original facing');
 if(p.id===EAR_CLASSROOM||p.id===control)continue;
 if(services.has(p.id)){
  const {b,cut}=services.get(p.id);
  const lo=b[2]+cut[2],hi=b[3]-cut[3];
  assert(was[2]<lo||was[2]>hi,p.id+' control still lands in the old corridor');
  assert.deepEqual(p.at,[was[0],was[1],(lo+hi)/2],p.id+' stands on the centre line between the new walls');
  continue;
 }
 if(!CLUB_WALL_PLACES.includes(p.id)){assert.deepEqual(p.at,was,p.id+' must not move');continue;}
 assert(Math.abs(p.at[0]-(was[0]-CLUB_FRONT))<1e-9&&p.at[1]===was[1]&&p.at[2]===was[2],p.id+' moves aft by the wall\'s own distance');
 assert(p.at[0]<wall-1,p.id+' stands on the room side of the refitted wall');
}
// The treadmill's landing is behind its deck, not on it: the deck runs 0.55 to 3.15 m out from the wall (arcade.js MILL).
assert(places.find(p=>p.id==='arcade-treadmill').at[0]<wall-3.15-.3,'the treadmill landing clears its deck');
console.log('Passage places:',CLUB_WALL_PLACES.length,'lounge wall landings follow the refitted wall by',CLUB_FRONT,'m.');
console.log('Service bays:',services.size,'Laundry and Parcels destinations are centred. Linen and other rooms stay put.');

// The desktop loose frontage moves in X. Keep the phone on the original
// floor, and leave the same 1.4 m to the finished threshold on desktop.
{
 const door=layout.rooms.find(r=>r.id===control).door;
 const {b,cut}=passages.rooms.find(r=>r.id===control);
 const [x,y,z]=door.center,front=b[0]+cut[0];
 assert.equal(x,b[0]);
 assert.deepEqual(before.get(control).at,[x+1.4,y,z]);
 assert(x+1.4+BODY.radius<front,'old landing no longer lies before the refitted threshold');
 const p=places.find(p=>p.id===control);
 assert(Math.abs(p.at[0]-front-1.4)<1e-6);
 assert.deepEqual(p.at.slice(1),[y,z]);
 assert.equal(p.yaw,Math.PI/2);
}

// The Forum screen deliberately has no body collider. A floor-only
// test passes even when the entire field of view is the back of the screen.
{
 const forum=layout.rooms.find(r=>r.id==='d16-voyage-forum-bow');
 const {parts,rests}=launchEFitout({rooms:[forum]},{parts:[]});
 const stage=parts.find(p=>p.part==='e_stage_platform');
 const screen=parts.find(p=>p.part==='e_stage_screen');
 const edge=stage.at[0]+stage.size[0]/2;
 const p=places.find(p=>p.id===forum.id);
 const [x,y,z]=p.at;
 assert(screen.noCollide&&screen.at[0]<edge);
 assert.equal(p.yaw,Math.PI/2);
 assert.equal(y,forum.y);
 assert.equal(z,forum.door.center[2]);
 assert(x>=edge+BODY.radius&&x<edge+5,'land in the flat aisle beyond the stage');
 assert(rests.length&&rests.every(r=>Math.hypot(r.point[0]-x,r.point[2]-z)>1.5),'the landing keeps clear of the seats');
}

// Only the reverse of the screen and title are opaque from the doorway.
// Replay their real sizes with separate atlas neighbours at each end.
{
 const room=layout.rooms.find(r=>r.id==='d16-voyage-forum-bow');
 const {parts}=launchEFitout({rooms:[room]},{parts:[]});
 const display=parts.find(p=>p.part==='e_stage_screen');
 const signs=parts.filter(p=>p.text==='VOYAGE FORUM').sort((a,b)=>a.at[2]-b.at[2]);
 const board=new T.InstancedMesh(new T.BoxGeometry(...display.size),new T.MeshBasicMaterial(),1);
 board.name='P4_e_stage_screen';
 board.userData.ownerRuns=[{room:room.id,start:0,count:1}];
 board.setMatrixAt(0,new T.Matrix4().makeTranslation(...display.at));
 const root=new T.Group();
 root.name='V2_phase4_deck_16';root.add(board);
 const band=new T.Group(),bands=new Map([[bandOf(room.y),band]]);
 const plates=signs.map(p=>new T.BoxGeometry(...p.size).rotateY(p.yaw).translate(...p.at));
 const menu=new T.Mesh(mergeGeometries(plates),new T.MeshBasicMaterial());
 menu.name='Walk_merged_P4_menu_deck_16_0';
 const ranges=menu.geometry.userData.preparedRanges=signs.map((p,i)=>({
  name:'P4_menu_sign',start:i*12,count:12,userData:{room:p.room}
 }));
 band.add(menu);
 const hits=(x,dx)=>new T.Raycaster(new T.Vector3(x,room.y+2.3,0),new T.Vector3(dx,0,0))
  .intersectObjects([board,menu]).map(h=>[h.object.name,h.faceIndex,h.uv.toArray()]);
 const was=hits(160,-1),back=hits(153,1),ix=menu.geometry.index.array.slice();
 assert.equal(new Set(back.map(h=>h[0])).size,2);
 assert.equal(new Set(was.map(h=>h[0])).size,2);
 ranges[1].userData.room='other';
 assert(!forumProjection(root,bands,room));
 assert.deepEqual(hits(153,1),back,'no partial edits if the title is missing');
 ranges[1].userData.room=room.id;
 assert(forumProjection(root,bands,room));
 assert.deepEqual(hits(153,1),[]);
 assert.deepEqual(hits(160,-1),was,'same audience triangles and UVs');
 for(const start of [0,72])assert.deepEqual(menu.geometry.index.array.slice(start,start+36),ix.slice(start,start+36));
}

// In Clinical skills 3 the two approach chairs used to meet in the
// entrance after fitting. Replay the source cushions as separate instances.
const room=layout.rooms.find(r=>r.id===EAR_CLASSROOM);
const refit=passages.rooms.find(r=>r.id===room.id);
const {center:[x,y,z],width}=doorFront(refit,room.door);
assert(width>2*BODY.radius);
const arrival=places.find(p=>p.id===room.id);
assert(Math.hypot(arrival.at[0]-x-1.4,arrival.at[1]-y,arrival.at[2]-z)<1e-5);
const {parts,rests}=launchDFitout({rooms:[room],circulation:{corridors:[]}});
const seats=parts.filter(p=>p.part==='seat_cushion');
assert.equal(seats.length,4);
const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),seats.length);
mesh.name='P4_seat_cushion';
mesh.userData.ownerRuns=[{room:room.id,start:0,count:seats.length}];
seats.forEach((s,i)=>mesh.setMatrixAt(i,new T.Matrix4().makeRotationY(s.yaw).setPosition(...s.at)));
const {move}=workroomFrames([mesh],new Map([[room.id,refit]]));
const remap=([a,_,c])=>move(room.id,a,c);
for(const [i,seat] of seats.entries()){
 const [a,,c]=seat.at,pt=remap(seat.at);
 if(i>=2){assert.equal(pt,undefined,'the two desk seats keep their own frames');continue;}
 assert.deepEqual(remap(rests[i].point),pt);
 assert(z-pt[1]>1.5,'the doorway must not offer a seat');
 assert(pt[1]-.36>refit.b[2]+refit.cut[2]);
 for(const part of parts.filter(p=>p.part.startsWith('seat_')&&Math.abs(p.at[2]-c)<.01)){
  const [u,v]=remap(part.at);
  assert(Math.hypot(u-pt[0]-(part.at[0]-a),v-pt[1])<1e-5,part.part+' stays with its cushion');
 }
}
console.log('Clinical skills 3: the landing clears both entrance chairs, with their sit points attached.');
