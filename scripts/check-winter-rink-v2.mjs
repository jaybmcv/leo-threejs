import assert from 'node:assert/strict';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import layout from '../src/plan/selected-layout.js';
import {contains} from '../src/plan/geometry-v2.js';
import {atriumFloorGeometry} from '../src/v2/atrium-surfaces.js';
import {addGroveTrees} from '../src/v2/atrium-gardens.js';
import {addMarketStalls} from '../src/v2/atrium-lake-food.js';
import {stageTiers} from '../src/v2/atrium-stage.js';
import {buildPhase4Fitout,addPhase4Colliders} from '../src/v2/phase4-fitout.js';
import {installGround} from '../src/v2/ground.js';
import {RINK,WINTER_PLAZA_SUFFIX} from '../src/v2/winter-rink-layout.js';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {Colliders} from '../src/walk/collision.js';
import {Controller} from '../src/walk/controller.js';
import {readSpot} from '../src/walk/link.js';
import {findStand} from '../src/walk/places.js';
import {spotIndex} from '../src/walk/rest.js';
import {skatingSheet} from '../src/walk/atrium-winter.js';
import {roomKeys} from '../src/walk/light-sources.js';
import {clearWinterPlaza,createWinterRink,winterRinkOn,WINTER_END,WINTER_WALKWAY} from '../src/walk/winter-rink.js';
import {correctGoSpots} from './ship-log-spots.mjs';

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
const logSpot=readSpot('?'+correctGoSpots({})[739].go).at;
function checkLogLanding(){
 const at=findStand(col,logSpot,{radius:0});
 assert(at?.distanceTo(new T.Vector3(...logSpot))<.01,'Ship log lands beside the table in both plaza layouts');
}
checkLogLanding();
assert(groundAt(16,22)>floor+.7,'Normal plaza retains its tables');
const markets=[],seasonal=[];
assert.equal(addMarketStalls(markets,layout,seasonal).stallAwnings,14);
assert(markets.length>seasonal.length&&seasonal.length>0);
for(const g of seasonal){g.computeBoundingBox();assert(g.boundingBox.min.x>-15&&g.boundingBox.max.x<-9);}

assert(winterRinkOn(WINTER_END-1,''));
assert(!winterRinkOn(WINTER_END,''));
assert(winterRinkOn(WINTER_END,'?winter=1'));
assert(!winterRinkOn(WINTER_END-1,'?winter=0'));
const {rise,foot,steps,lake,building,stage}=WINTER_WALKWAY,raised=floor+rise;
const mid=([a,b])=>(a+b)/2,lakeZ=mid(lake),buildingZ=mid(building),stageX=mid(stage);
const downFrom=(x,z,y,reach)=>col.raycastGround(new T.Ray(point(x,z,y),down),reach)?.point.y;
assert.equal(createWinterRink(floor,false,WINTER_END,''),null);
assert(createWinterRink(floor,false,WINTER_END-1,'')?.group.getObjectByName('Winter_walkway_planks'),'The walkway opens before expiry without an override');
const rink=createWinterRink(floor,false,WINTER_END,'?winter=1&halloween=1');
{
 const sheet=skatingSheet(rink.group,rink.tree),ctx=sheet.image.getContext('2d');
 const shade=(x,z)=>ctx.getImageData(Math.round((x-RINK.x0)*sheet.image.width/(RINK.x1-RINK.x0)),
  Math.round((z-RINK.z0)*sheet.image.height/(RINK.z1-RINK.z0)),1,1).data[2];
 const [dx,dz]=roomKeys.promenade.ray;
 assert(!sheet.flipY);
 assert.equal(shade(RINK.x,RINK.z),255,'the tree meets its shadow');
 assert.equal(shade(RINK.x+8*dx,RINK.z+8*dz),255,'crown goes away from the starboard lights');
 assert.equal(shade(RINK.x-6*dx,RINK.z-6*dz),0,'the return path on the light side stays clear');
 assert.equal(shade(RINK.x,RINK.z1+dz*1.045),255,'the edge is cut by the railing');
 assert.equal(shade(RINK.x,RINK.z1-1.8),0,'the rail has no halo');
 sheet.dispose();
}
assert.equal(createWinterRink(floor,false,WINTER_END-1,'?winter=0&halloween=1'),null);
assert.equal(downFrom(0,lakeZ,raised+.25,.5),undefined,'Season off leaves no raised floor');
assert(!col.movers.some(m=>m.name==='Winter_walkway_solids'));
clearWinterPlaza(ship,col);rink.attach(col);
checkLogLanding();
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
for(let x=RINK.x0+.55;x<=stageX;x+=.5){clearTile(x,lakeZ);clearTile(x,buildingZ);}
for(let z=lakeZ;z<=buildingZ;z+=.5)clearTile(stageX,z);
for(let z=RINK.z-1;z<=RINK.z+1;z+=.5)clearTile(RINK.x0-1,z);
const runway=[lake,building];
for(const [a,b] of [...runway,stage])assert(b-a>=2);
for(const z of runway.map(mid)){
 for(let x=RINK.x0+.2;x<=stageX;x+=.5)assert(Math.abs(downFrom(x,z,raised+.2,.3)-raised)<.01,'Deck is supported along each rink side');
 for(let i=0;i<steps;i++){
  const x=foot+(RINK.x0-foot)*(i+.5)/steps,y=floor+rise*(i+1)/steps;
  assert(Math.abs(downFrom(x,z,y+.15,.25)-y)<.01,'Every tread has a walkable top');
 }
 const underside=col.raycast(new T.Ray(point(0,z),new T.Vector3(0,1,0)),rise);
 assert(underside?.distance>height+.5,'There is headroom under the deck');
}
for(let z=lakeZ;z<=buildingZ;z+=.5)assert(Math.abs(downFrom(stageX,z,raised+.2,.3)-raised)<.01,'Deck is supported across the stage end');
assert.equal(downFrom(RINK.x0-1,RINK.z,raised+.25,.5),undefined,'The gate end stays open');
const pillars=rink.group.getObjectByName('Winter_walkway_pillars'),m=new T.Matrix4(),centre=new T.Vector3();
assert(pillars.isInstancedMesh&&pillars.count>12);
const footprints=runway.map(([lo,hi])=>[foot,RINK.x0,lo,hi]);
pillars.geometry.computeBoundingBox();
for(let i=0;i<pillars.count;i++){
 pillars.getMatrixAt(i,m);centre.setFromMatrixPosition(m);
 const {min,max}=pillars.geometry.boundingBox.clone().applyMatrix4(m);
 footprints.push([min.x,max.x,min.z,max.z]);
 capsule.set(point(centre.x,centre.z,floor+ledge+radius),point(centre.x,centre.z,floor+height-radius));
 assert(col.overlaps(capsule,radius),'Every rendered pillar is solid');
}
const walkwayMover=col.movers.find(m=>m.name==='Winter_walkway_solids');
const clearStrip=(x,z)=>{
 const touchesSupport=footprints.some(([x0,x1,z0,z1])=>Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1))<radius);
 // Even at a support, the strip must be clear of other plaza obstructions.
 walkwayMover.enabled=!touchesSupport;
 try{clearTile(x,z);}finally{walkwayMover.enabled=true;}
};
for(const d of [.48,1.5,2.95]){
 for(let x=RINK.x0;x<=RINK.x1;x+=2){clearStrip(x,RINK.z0-d);clearStrip(x,RINK.z1+d);}
 for(let z=RINK.z0;z<=RINK.z1;z++){clearStrip(RINK.x0-d,z);clearStrip(RINK.x1+d,z);}
}
assert(rink.group.getObjectByName('Winter_walkway_posts').isInstancedMesh);
assert(rink.group.getObjectByName('Winter_walkway_glass').isInstancedMesh);
const grove=[];addGroveTrees(grove,layout);
for(const g of grove){
 g.computeBoundingBox();const {min,max}=g.boundingBox;
 if(max.x>foot&&min.x<stage[1]&&min.z<lake[1]&&max.y>raised-.18){
  if(min.y<raised)assert(max.z<lake[0],'The lake-side deck clears the boulevard trees');
  if(min.y<raised+1.12)assert(max.z<lake[0]+WINTER_WALKWAY.lakeRailInset-.042,'The lake-side railing clears the boulevard trees');
 }
 g.dispose();
}
assert(stageTiers().every(t=>t.polygon.every(([x])=>x>stage[1])));
const step=(time,wish=idle,jump=false)=>{for(let i=0;i<Math.round(time*120);i++)walker.step(1/120,wish,jump);};
const follow=(x,z,speed=2.25,check=()=>{})=>{
 const wish=new T.Vector3();let steps=0;
 while(Math.hypot(x-walker.position.x,z-walker.position.z)>.23&&steps++<120*70){
  wish.set(x-walker.position.x,0,z-walker.position.z).clampLength(0,speed);walker.step(1/120,wish);check();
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

const onTile=()=>assert(walker.grounded&&!walker.onIce&&Math.abs(walker.position.y-floor)<.01,'The route stays on plaza tile at '+walker.position.toArray());
walker.place(point(-27.19,22.88));
for(const [x,z] of [[-27.19,24.15],[-31.9,24.15],[-31.9,7.03],[-8.75,7.03],[-8.75,lakeZ],[stageX,lakeZ],
 [stageX,buildingZ],[-8.75,buildingZ],[-8.75,34.4],[-31.9,34.4],[-31.9,24.15],[-27.19,24.15],[-27.19,22.88]]){
 follow(x,z,5,onTile);
}
const onDeck=()=>{
 assert(walker.grounded&&!walker.onIce&&Math.abs(walker.position.y-raised)<.01,'The cat stays on the raised deck at '+walker.position.toArray());
 assert.equal(rink.mapY(walker.position),floor,'The raised deck is mapped to the plaza floor');
};
assert.equal(rink.mapY(point(0,RINK.z,raised)),raised,'The deck mapping stays within the walkway');
for(const [from,to] of [[lakeZ,buildingZ],[buildingZ,lakeZ]]){
 walker.place(point(foot-1.2,from));onTile();
 follow(RINK.x0+1,from);onDeck();
 for(const [x,z] of [[stageX,from],[stageX,to],[RINK.x0+1,to]])follow(x,z,5,onDeck);
 follow(foot-1.2,to);onTile();
}
for(const [z,edges] of [[lakeZ,lake],[buildingZ,building]])for(const v of [-1,1]){
 const wish=point(0,v*2.25,0);
 walker.place(point(28,z,raised));step(2,wish);onDeck();
 assert(Math.abs(walker.position.z-z)>.4&&walker.position.z>edges[0]+radius&&walker.position.z<edges[1]-radius,'The railing stops the cat at the edge');
 walker.place(point(32,z,raised));
 step(.15,wish,true);step(.1,wish);step(.45,wish,true);
 assert(walker.jumpCount===2&&walker.position.y>raised+1.14,'The second jump clears the height of the rail');
 step(1.65,wish);onDeck();
 assert(Math.abs(walker.position.z-z)>.4&&walker.position.z>edges[0]+radius&&walker.position.z<edges[1]-radius,'The guard holds a double jump at the edge');
 follow(36,walker.position.z,2.25,onDeck);
}
console.log('PASS Deck 6 winter season, rink gate and glide, supported seats, all four clear strips, stairs, walkway deck mapping and double-jump guards');
