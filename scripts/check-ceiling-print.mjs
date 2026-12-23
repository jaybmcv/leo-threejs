// The casing and diffuser share one print draw. Both follow measured
// underside triangles, even on the two sides of an interrupted ceiling.
import assert from 'node:assert/strict';
import * as T from 'three';
import {installCeilingRibs} from '../src/walk/ship-ceiling-ribs.js';
import {paint} from '../src/album.js';

const palette=new Set(Object.values(paint).map(c=>new T.Color(c).getHex()));
const decks=[2,8,16,17,20],rooms=[],bands=new Map();
for(const deck of decks){
 const id='test-'+deck,height=(deck-1)*4-36.06;
 const band=new T.Group();
 bands.set(deck,band);
 rooms.push({id,width:28,depth:44,deck});
 for(const z of [-12,12]){
  const g=new T.PlaneGeometry(28,20).rotateX(Math.PI/2).translate(0,height,z);
  g.userData.preparedRanges=[{name:'V2_room_ceiling',owner:id,start:0,count:2}];
  band.add(new T.Mesh(g));
 }
}
const staged=new Map([...bands].map(([deck,b])=>[deck,b.clone()]));
const report=installCeilingRibs({bands},{rooms,fixedRooms:[]});
const fromHall=await installCeilingRibs({bands:staged},{rooms,fixedRooms:[]},async()=>{});
assert.deepEqual(fromHall,report);
for(const [deck,b] of staged){
 const ref=bands.get(deck);
 assert.equal(b.children.length,ref.children.length);
 for(let i=2;i<b.children.length;i++){
  const a=b.children[i].geometry,z=ref.children[i].geometry;
  assert.deepEqual(a.index.array,z.index.array);
  for(const name of Object.keys(z.attributes))assert.deepEqual(a.attributes[name].array,z.attributes[name].array);
 }
}
assert(report.runs>0&&report.practicals>0);
assert(!report.decks[2]);
const mats=new Set(),found=new Set();
let triangles=0;
for(const [deck,b] of bands)for(const o of b.children.slice(2)){
 mats.add(o.material);
 assert(o.material.isMeshBasicMaterial&&!o.material.toneMapped);
 const g=o.geometry,{position:p,color:c}=g.attributes;
 triangles+=g.index.count/3;
 assert.equal(c.count,p.count);
 for(let i=0;i<p.count;i++){
  assert(Math.abs(p.getZ(i))>=1.99,'opening spanned on deck '+deck);
  const tint=new T.Color().fromBufferAttribute(c,i).getHex();
  assert(palette.has(tint));found.add(tint);
 }
 for(let i=0;i<g.index.count;i+=3){
  const f=p.getZ(g.index.getX(i));
  for(let j=1;j<3;j++)assert(f*p.getZ(g.index.getX(i+j))>0,'rib crosses cutout');
 }
}
assert.equal(triangles,report.triangles);
assert.equal(mats.size,1);
for(const c of [paint.ink,paint.lavender,paint.opal,paint.frost])assert(found.has(new T.Color(c).getHex()),c);
console.log(report.runs+' rib lengths and '+report.practicals+' practicals on four profiles clear the opening.');

// The native middle strip and the hull wings have separate owners.
// The original roof must still register the header height even where
// the bridge's lifting gear replaces the short guide bars.
function roomSurvey(height){
 const band=new T.Group(),rooms=[{id:'d20-bridge-9',deck:20,width:30,depth:80}];
 for(const [z,size]of [[0,11.044],[-17,22.956],[17,22.956]]){
  const g=new T.PlaneGeometry(30.38,size).rotateX(Math.PI/2).translate(171.19,z?height+.1:height,z);
  g.userData.preparedRanges=[z?
   {name:'V2_outer_room_ceiling',finish:'V2_hull_room_ceiling',owner:{room:rooms[0].id},start:0,count:2}:
   {name:'V2_room_ceiling',start:0,count:2}];
  band.add(new T.Mesh(g));
 }
 const report=installCeilingRibs({bands:new Map([[20,band]])},{rooms,fixedRooms:[]});
 assert(Math.abs(report.bridgeHeader-height)<.001,'lost the lightwell survey');
 return report;
}
const tall=roomSurvey(45.2);
assert.equal(tall.runs+tall.practicals,0,'bars through the suspended opals');
assert(roomSurvey(39.8).runs>0,'the low deck head still needs its rails');
