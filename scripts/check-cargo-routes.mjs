import assert from 'node:assert/strict';
import * as T from 'three';
import layout from '../src/plan/selected-layout.js';
import {buildRoomShell} from '../src/v2/room-shell.js';
import {polygonGeometry} from '../src/v2/geometry.js';
import {Colliders} from '../src/walk/collision.js';
import {fitCargoTread} from '../src/walk/ship-interior-finish.js';
import {contains} from '../src/plan/geometry-v2.js';
const deck=layout.decks[0],rooms=layout.rooms.filter(r=>r.deck===1&&!r.aggregate);
assert.equal(rooms.length,32);
assert(!rooms.some(r=>/ [23]$/.test(r.name)));
for(const name of ['Container hold A','Container hold B','Cold stores B','Freight consolidation 4','Returnable cargo and packaging 4'])
 assert(rooms.some(r=>r.name===name),name);
const root=new T.Group(),col=new Colliders();
root.add(new T.Mesh(polygonGeometry(deck.slab.outline,deck.slab.holes.map(h=>h.polygon),deck.y)));
for(const r of rooms){
 if(r.cargoPerimeter)assert(r.hullGrowth.contacts>0,r.id+' needs a hull contact');
 buildRoomShell({root:new T.Group(),cutaway:new Set()},r,root);
}
const shuttles=layout.shuttles.filter(s=>s.deck===1);
assert.equal(shuttles.length,20);
for(const s of shuttles){
 const side=Math.sign(s.z),front=Math.abs(s.z)-s.length/2;
 const box=new T.Mesh(new T.BoxGeometry(s.beam,3,s.length));
 box.position.set(s.x,s.y+1.5,s.z);root.add(box);
 // Keep a clear approach in front of every boarding hatch.
 for(let x=s.x-1;x<=s.x+1;x+=.25)for(let z=front-.1;z>front-5;z-=.2)
  for(const r of rooms)assert(!contains(r.polygon,[x,side*z]),s.id+' blocked by '+r.id);
}
col.addStatic(root);col.commit();
checkCargoDrive(layout,col);

import {cargoRoutes} from '../src/plan/cargo-deck.js';
import {cartBlocked,cartFits,createCart,MCT} from '../src/walk/transporter.js';

// Sample the path of the REAR axle. Turn on circular arcs achievable by
// the actual steering rack, checking the nose, middle and tail every 20 cm.
export function checkCargoDrive(layout,col){
 const world={colliders:col,lifts:{lifts:[]},others:[]},y=layout.decks[0].y;
 const c=createCart(0,{at:[0,y,0],yaw:0}),R=3.5;
 assert(Math.atan(MCT.wheelbase/R)<MCT.steer);
 const routes=new Map(cargoRoutes);
 const paths=[
  ['Centre',[[132,0],[-132,0]]],
  ...['Port','Starboard'].map(k=>[k,[[-132,0],...routes.get(k),[132,0]]]),
  ['Charging bays',[[-151,49.63],[-84,49.63],[-84,40],[-61,40]]],
  ['Garage to aft',[[-151,49.63],[-84,49.63],[-84,29],[-145,29],[-145,0],[-132,0]]],
  ['Port crossing',[[84,0],...routes.get('Port crossing'),[30,-40]]]
 ];
 let samples=0;const issues=[];
 for(const [label,path] of paths)for(const reverse of [false,true]){
  const points=reverse?path.slice().reverse():path;
  let bad=0;
  function pose(x,z,angle){
   const dx=Math.cos(angle),dz=Math.sin(angle);
   c.pos.set(x-dx*MCT.rearAxle,y,z-dz*MCT.rearAxle);c.yaw=Math.atan2(dx,dz);samples++;
   const why=!cartFits(c,world)?'ground':cartBlocked(c,world)?'obstacle':null;
   if(why&&bad++===0)issues.push([label,reverse,why,x.toFixed(2),z.toFixed(2)]);
  }
  const heading=i=>Math.atan2(points[i+1][1]-points[i][1],points[i+1][0]-points[i][0]);
  for(let i=0;i<points.length-1;i++){
   const [x,z]=points[i],[u,v]=points[i+1],angle=heading(i),turn=i+2<points.length;
   const start=i?R:0,end=Math.hypot(x-u,z-v)-(turn?R:0);
   assert(end>start);
   for(let t=start;t<end;t+=.2)pose(x+t*Math.cos(angle),z+t*Math.sin(angle),angle);
   if(turn){
    const next=heading(i+1),dir=Math.sign(Math.sin(next-angle));
    const cx=u-R*Math.cos(angle)+R*Math.cos(next),cz=v-R*Math.sin(angle)+R*Math.sin(next);
    for(let j=0;j<=32;j++){
     const a=angle+dir*j*Math.PI/64;
     pose(cx+dir*R*Math.sin(a),cz-dir*R*Math.cos(a),a);
    }
   }
  }
 }
 assert.deepEqual(issues,[]);
 console.log('PASS',paths.length,'two-way MCT routes,',samples,'poses');
}

// Check both faces at the lift approach and keep every panel overhead.
import {asteroidStation} from '../src/walk/outside-game.js';
import {createCanvas} from '@napi-rs/canvas';
import {createCargoDirections} from '../src/walk/cargo-wayfinding.js';
const scene=new T.Scene(),directions=createCargoDirections(scene,deck.y);
directions.update({y:deck.y+4});
assert.equal(scene.children.length,0);
const saved=globalThis.document;
try{
 globalThis.document={createElement:()=>createCanvas(1,1)};
 directions.update({y:deck.y});
 // The station is constructed during walk startup, even before a player
 // visits Deck 1. Its backing wall must survive the room removals.
 const station=asteroidStation(layout),button=new T.Vector3(...station.point);
 const approach=button.clone().add(new T.Vector3(-1,0,0));
 approach.y=deck.y;
 assert.equal(station.near(approach)?.game,'asteroid');
 assert.equal(station.near(approach.clone().add(new T.Vector3(1.5,0,0))),null);
 assert.equal(station.near(approach.clone().add(new T.Vector3(0,4,0))),null);
 const wall=col.raycast(new T.Ray(button,new T.Vector3(1,0,0)),.2);
 assert(wall&&wall.normal.x<-.9,'Asteroid Defense panel needs a solid backing wall');
 const red=station.group.children.find(m=>m.material.color.getHex()===0xe0201a);
 assert(red.getWorldPosition(new T.Vector3()).distanceTo(button)<.02);
 assert(!col.overlaps(new T.Line3(approach.clone().add(new T.Vector3(0,.5,0)),approach.clone().add(new T.Vector3(0,1.5,0))),.35));
}finally{if(saved===undefined)delete globalThis.document;else globalThis.document=saved;}
assert.equal(scene.children.length,1);
const signs=scene.children[0],geo=signs.geometry;
geo.computeBoundingBox();
assert(signs.userData.noCollide&&geo.boundingBox.min.y>deck.y+2.5);
assert(geo.attributes.uv.array.every(u=>u>=0&&u<=1));
for(const direction of [-1,1]){
 const origin=new T.Vector3(125-direction*6,deck.y+3,0);
 const hit=new T.Raycaster(origin,new T.Vector3(direction,0,0),0,7).intersectObject(signs)[0];
 assert(hit&&hit.face.normal.x===-direction,'Visible from both approaches');
}
directions.update({y:deck.y+4});
assert(!signs.visible);

// Ensure the opaque desktop hex tread reaches the side walls without
// bridging a room threshold, lift shaft, or stair opening.
const tread=new T.Mesh();tread.name='Walk_hex_floor';
fitCargoTread(new T.Group().add(tread),layout);
const covered=(x,z)=>new T.Raycaster(new T.Vector3(x,1,z),new T.Vector3(0,-1,0)).intersectObject(tread).length>0;
for(const [x,z] of [[112,-38.14],[80,38.14],[132,0],[-84,40],[-145.3,-58]])assert(covered(x,z),[x,z]);
for(const [x,z] of [[112,-37.86],[80,37.86],[132,6],[-132,12]])assert(!covered(x,z),[x,z]);
