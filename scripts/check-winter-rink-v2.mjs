import assert from 'node:assert/strict';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import layout from '../src/plan/selected-layout.js';
import {contains} from '../src/plan/geometry-v2.js';
import {atriumFloorGeometry} from '../src/v2/atrium-surfaces.js';
import {addMarketStalls} from '../src/v2/atrium-lake-food.js';
import {buildPhase4Fitout,addPhase4Colliders} from '../src/v2/phase4-fitout.js';
import {installGround} from '../src/v2/ground.js';
import {RINK,WINTER_PLAZA_SUFFIX} from '../src/v2/winter-rink-layout.js';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {Colliders} from '../src/walk/collision.js';
import {Controller} from '../src/walk/controller.js';
import {spotIndex} from '../src/walk/rest.js';
import {clearWinterPlaza,createWinterRink,winterRinkOn,WINTER_END} from '../src/walk/winter-rink.js';

installWalkCanvas(createCanvas);
const deck=layout.decks[5],floor=deck.y,root=new T.Group(),ship={root,inside:root};
const point=(x,z,y=floor)=>new T.Vector3(x,y,z);
const col=new Colliders(),ground=new Colliders();
const slab=new T.Mesh(atriumFloorGeometry(deck.slab.outline,deck.slab.holes.map(h=>h.polygon),floor,deck.atrium.outline));
slab.name='Deck6_floor';col.addStatic(slab);ground.addStatic(slab);col.commit();
const fitout=buildPhase4Fitout(ship,layout);
addPhase4Colliders(ship,col,ground);installGround(col,ground);
const tagged=o=>o.name.endsWith(WINTER_PLAZA_SUFFIX),down=new T.Vector3(0,-1,0);
const groundAt=(x,z)=>col.raycastGround(new T.Ray(point(x,z,floor+2),down),2.1)?.point.y;
const walkAt=(x,z)=>Math.abs(groundAt(x,z)-floor)<.012;
assert(fitout.meshes.some(tagged)&&fitout.meshes.some(o=>tagged(o.material)));
assert(col.groups.some(tagged)&&ground.groups.some(tagged));
assert(fitout.rests.some(s=>s.winterPlaza)&&fitout.rests.some(s=>s.room==='atrium6-food'&&!s.winterPlaza));
assert(!walkAt(-27.79,22.02)&&walkAt(-27.79,23.75),'The revised camera starts beside the original table');
assert(groundAt(16,22)>floor+.7,'Normal plaza retains its tables');
const markets=[],seasonal=[];
assert.equal(addMarketStalls(markets,layout,seasonal).stallAwnings,14);
assert(markets.length>seasonal.length&&seasonal.length>0);
for(const g of seasonal){g.computeBoundingBox();assert(g.boundingBox.min.x>-15&&g.boundingBox.max.x<-9);}

assert(winterRinkOn(WINTER_END-1,''));
assert(!winterRinkOn(WINTER_END,''));
assert(winterRinkOn(WINTER_END,'?winter=1'));
assert(!winterRinkOn(WINTER_END-1,'?winter=0'));
const now=Date.now;
Date.now=()=>WINTER_END;
assert.equal(createWinterRink(floor),null);
Date.now=()=>WINTER_END-1;
const rink=createWinterRink(floor);
Date.now=now;
clearWinterPlaza(ship,col);rink.attach(col);
assert(!col.groups.some(tagged)&&!ground.groups.some(tagged));
root.traverse(o=>assert(!tagged(o)&&(!o.material||!tagged(o.material))));
assert(Math.abs(groundAt(16,22)-floor-RINK.iceRise)<1e-5,'The table collider leaves the ice');
assert(groundAt(-28,22)>floor+.7,'Nearby ordinary furniture is still solid');

const bounds=new T.Box3().setFromObject(rink.tree);
assert(Math.abs((bounds.min.x+bounds.max.x)/2-RINK.x)<.2);
assert(bounds.max.y<layout.decks[15].y&&bounds.max.y-floor>=23);
for(const d of layout.decks.slice(6,12))for(const x of [bounds.min.x,bounds.max.x])for(const z of [bounds.min.z,bounds.max.z]){
 assert(contains(d.atrium.outline,[x,z]),'Tree clears the upper atrium opening on Deck '+d.number);
}
assert(rink.seats.every(s=>Math.abs(groundAt(s.point.x,s.point.z)-s.height)<.01));
const rests=spotIndex(rink.seats);
assert.equal(rests.pick(point(-12.85,25.855),new T.Vector3(-1,0,0))?.id,'Winter_bleachers_2');
const walker=new Controller(col),idle=new T.Vector3();
walker.winterRink=rink;
const capsule=new T.Line3(),{step:ledge,height,radius}=walker.body;
const clearTile=(x,z)=>{
 assert(walkAt(x,z),'Clear strip has no tile at '+[x,z]);
 capsule.set(point(x,z,floor+ledge+radius),point(x,z,floor+height-radius));
 assert(!col.overlaps(capsule,radius),'The reserved strip is obstructed at '+[x,z]);
};
for(const d of [.48,1.5,2.95]){
 for(let x=RINK.x0;x<=RINK.x1;x+=2){clearTile(x,RINK.z0-d);clearTile(x,RINK.z1+d);}
 for(let z=RINK.z0;z<=RINK.z1;z++){clearTile(RINK.x0-d,z);clearTile(RINK.x1+d,z);}
}
const step=(time,wish=idle,jump=false)=>{for(let i=0;i<Math.round(time*120);i++)walker.step(1/120,wish,jump);};
const follow=(x,z,speed=2.25)=>{
 const wish=new T.Vector3();let steps=0;
 while(Math.hypot(x-walker.position.x,z-walker.position.z)>.23&&steps++<120*70){
  wish.set(x-walker.position.x,0,z-walker.position.z).clampLength(0,speed);walker.step(1/120,wish);
 }
 assert(steps<120*70,'Walker could not reach '+[x,z]+' from '+walker.position.toArray());
};
walker.place(point(-11.3,RINK.z));
step(2,point(2.25,0,0));assert(walker.onIce);
const coast=walker.position.x;step(.55);
assert(walker.position.x>coast+.6&&walker.onIce,'Releasing W carries the walker forward');
step(2);
follow(-4,12);follow(37,12,6);follow(37,28);follow(-5,28,6);follow(-6,RINK.z);follow(-12,RINK.z);
assert(!walker.onIce&&walker.grounded);
step(.5,point(-2.25,0,0));const walk=walker.position.x;step(.55);
assert(walk-walker.position.x<.12,'Normal stopping returns on tile');

walker.place(point(RINK.x,8));
step(2,point(0,2.25,0));assert(walker.position.z<RINK.z0-.25,'Boards stop walking');
step(.24,point(0,2.25,0),true);step(.005);step(1.1,point(0,2.25,0),true);
assert(walker.position.z<RINK.z0-.25,'Boards stop a double jump from the plaza');
walker.place(point(RINK.x-7,RINK.z));
step(2,point(4,0,0));assert(walker.position.x<RINK.x-RINK.treeRadius,'The lower tree blocks the walker');

walker.place(point(-27.79,23.75));
for(const [x,z] of [[-31.9,23.75],[-31.9,8],[64.5,8],[64.5,33.2],[-31.9,33.2],[-31.9,23.75],[-27.79,23.75]]){
 follow(x,z,5);assert(walker.grounded&&!walker.onIce);
}
console.log('PASS Deck 6 winter season, plaza masking, rink gate and glide, solid boards and tree, supported seats and both paths to Common Stage');
