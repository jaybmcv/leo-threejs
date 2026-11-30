import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import layout from '../src/plan/selected-layout.js';
import {createShipArea,SHIP_AREAS} from '../src/areas.js';
import {buildRoomShell} from '../src/v2/room-shell.js';
import {polygonGeometry} from '../src/v2/geometry.js';
import {entrySegments,entryHeader,ROOM_WALL_DEPTH,ROOM_ENTRY_HEIGHT,FREIGHT_AFT_ENTRY_HEIGHT,FREIGHT_JAMB_SLOT} from '../src/v2/room-entries.js';
import {createFreightGate,dressFreightGate} from '../src/walk/freight-gate.js';
import {BODY,Colliders,solid} from '../src/walk/collision.js';
import {createCart,cartBlocked,driveCart} from '../src/walk/transporter.js';
import {installWalkCanvas} from '../src/walk/canvas.js';

const r=layout.rooms.find(r=>r.id==='d01-spares-aft'),forward=r.fittingDoor,aft=r.door;
installWalkCanvas(createCanvas);
assert(!r.outer);
assert.deepEqual(forward.center,[-154,-39.7,0]);
assert.equal(forward.width,6);
assert.deepEqual(aft.center,[-198,-39.7,0],'Aft access stays');
assert.equal(aft.width,4);
const cuts=doors=>r.polygon.flatMap((a,i)=>{const b=r.polygon[(i+1)%r.polygon.length];let s=[[a,b]];
 for(const d of doors)s=s.flatMap(([a,b])=>entrySegments(a,b,d.center,d.width));return s;});
const crosses=(segments,x,z)=>segments.some(([a,b])=>Math.abs(a[0]-x)<.01&&Math.abs(b[0]-x)<.01&&z+BODY.radius>Math.min(a[1],b[1])&&z-BODY.radius<Math.max(a[1],b[1]));

const source=createShipArea(SHIP_AREAS.find(a=>a.id===r.id)),root=new T.Group(),structure=new T.Group();
root.add(source.root,structure);
const ship={root,inside:root,cutaway:new Set([source.shell])};
buildRoomShell(ship,r,structure);
assert(dressFreightGate(ship));
const deck=layout.decks[0];
structure.add(new T.Mesh(polygonGeometry(deck.slab.outline,deck.slab.holes.map(h=>h.polygon),deck.y)));
const colliders=new Colliders(),gate=createFreightGate(ship,{colliders,still:true});
colliders.addStatic(root,solid);colliders.addStatic(gate.solid,()=>true);colliders.commit();
assert.equal(colliders.movers.filter(m=>m.name==='freight-airlock').length,4);
assert(!gate.group.getObjectByName('Freight_gate_airlock_sign'));
assert(gate.group.getObjectByName('Freight_gate_lane_signs')&&gate.group.getObjectByName('Freight_gate_posters'));

const bounds=o=>new T.Box3().setFromObject(o),same=(a,b)=>assert(Math.abs(a-b)<1e-5,`${a} must match ${b}`);
const doors=[{opening:forward,door:gate.door,normal:1},{opening:aft,door:gate.aftDoor,normal:-1}];
const ray=new T.Ray(),seg=new T.Line3();
const blocked=(x,y,z)=>{
 seg.start.set(x,y+BODY.step+BODY.radius,z);seg.end.set(x,y+BODY.height-BODY.radius,z);
 return colliders.overlaps(seg,BODY.radius);
};
const tick=(where,seconds)=>{for(let t=0;t<seconds;t+=.02)gate.update(.02,where);};
const world={colliders,lifts:{lifts:[]},others:[]};
let wholeBodyClearSamples=0,cartCrossings=0;
for(const {opening,door,normal} of doors){
 const [x,y,z]=opening.center,half=opening.width/2;
 const edge=half-BODY.radius-.01,samples=[-edge,-half+.5,-1,0,1,half-.5,edge];
 assert(crosses(cuts(doors.map(d=>d.opening).filter(d=>d!==opening)),x,z),'An uncut wall must block the entry');
 assert(r.polygon.some((a,i)=>entryHeader(a,r.polygon[(i+1)%r.polygon.length],opening.center,opening.width)),'Opening belongs to real room edge');
 assert(crosses(cuts([forward,aft]),x,z+half+.5),'Adjacent wall stays');

 const shell=structure.getObjectByName('V2_shell_'+r.id);
 const parts=name=>shell.children.filter(o=>o.name===name).map(bounds).filter(b=>b.min.x>=x-ROOM_WALL_DEPTH/2-1e-5&&b.max.x<=x+ROOM_WALL_DEPTH/2+1e-5);
 const walls=parts('V2_glass_wall').sort((a,b)=>a.min.z-b.min.z);
 assert.equal(walls.length,2);
 same(walls[0].max.z,z-half);same(walls[1].min.z,z+half);
 const [header]=parts('Freight_gate_airlock_header'),jambs=parts('Freight_gate_airlock_jamb');
 assert.equal(jambs.length,4);
 for(const side of [-1,1]){
  const cheeks=jambs.filter(b=>Math.abs(b.min.z-(z+side*half))<1e-5).sort((a,b)=>a.min.x-b.min.x);
  assert.equal(cheeks.length,2);
  const [left,right]=cheeks;
  same(left.min.x,x-ROOM_WALL_DEPTH/2);same(left.max.x,x-FREIGHT_JAMB_SLOT/2);
  same(right.min.x,x+FREIGHT_JAMB_SLOT/2);same(right.max.x,x+ROOM_WALL_DEPTH/2);
  for(const b of cheeks){same(b.min.z,b.max.z);same(b.min.y,y);same(b.max.y,header.min.y);}
 }
 same(header.min.x,x-ROOM_WALL_DEPTH/2);same(header.max.x,x+ROOM_WALL_DEPTH/2);
 same(header.min.y,y+(opening===aft?FREIGHT_AFT_ENTRY_HEIGHT:ROOM_ENTRY_HEIGHT));same(header.max.y,y+r.height);
 same(header.min.z,z-half);same(header.max.z,z+half);
 for(const side of [-1,1]){
  const sight=new T.Raycaster(new T.Vector3(x+side,header.min.y+.04,z),new T.Vector3(-side,0,0));
  const face=sight.intersectObject(shell)[0]?.object;
  assert(face?.name==='Freight_gate_airlock_header'&&face.material.name==='Freight_gate_airlock_frame','Both header faces use the dark frame finish');
 }

 assert.deepEqual(door.centre.toArray(),opening.center);
 const leaves=gate.group.children.filter(o=>o.name==='Freight_gate_airlock_leaf'&&Math.abs(bounds(o).getCenter(new T.Vector3()).x-x)<1e-5);
 assert.equal(leaves.length,2);
 for(const leaf of leaves){const b=bounds(leaf);assert(b.min.x>x-ROOM_WALL_DEPTH/2&&b.max.x<x+ROOM_WALL_DEPTH/2&&b.max.y<header.min.y);}
 assert.equal(door.open,0);
 assert(blocked(x,y,z),'Closed leaves block the walking capsule');
 for(const side of [-1,1]){
  tick(new T.Vector3(x+side*2.8,y,z),.68);
  assert.equal(door.open,1,'Each approach opens the door');
  assert.equal(doors.find(d=>d.door!==door).door.open,0,'The other door stays closed');
  for(const leaf of leaves){const b=bounds(leaf);assert(b.max.z<z-half||b.min.z>z+half,'An open leaf clears the full opening');}
  for(const dz of samples){
   assert(!crosses(cuts([forward,aft]),x,z+dz));
   for(const dx of [-.6,0,.6]){
    assert(!blocked(x+dx,y,z+dz),'Open doorway admits the walking capsule');
    ray.origin.set(x+dx,y+.45,z+dz);ray.direction.set(0,-1,0);
    const floor=colliders.raycast(ray,.6);assert(floor&&floor.normal.y>.9&&Math.abs(floor.point.y-y)<.02,'Continuous level floor through the doorway');
   }
   wholeBodyClearSamples++;
  }
  tick(new T.Vector3(x+normal*5,y,z),1.5);
  assert.equal(door.open,0,'Door closes after clearing the trigger');
  assert(blocked(x,y,z),'The moving collision closes with the leaves');

  const cart=createCart(0,{at:[x+side*4,y,z],yaw:-side*Math.PI/2});
  for(let i=0;i<160&&side*(cart.pos.x-x)>-2.7;i++){
   driveCart(cart,.025,1,0,world);gate.update(.025,cart.pos);
  }
  assert(side*(cart.pos.x-x)<=-2.7&&!cartBlocked(cart,world),'MCT drives through and clears the doorway');
  cartCrossings++;
  tick(new T.Vector3(x+normal*5,y,z),1.5);
 }
}

await fs.mkdir('output/phase3/closeout',{recursive:true});
await fs.writeFile('output/phase3/closeout/freight-airlock-target.json',JSON.stringify({status:'PASS',room:r.id,plannedDoor:aft,fittingDoor:forward,originalWallRejected:true,wholeBodyClearSamples,cartCrossings}));
console.log('PASS both original wall cuts, fitted dark headers, automatic cycles, continuous floor, full walking clearance and four MCT crossings');
