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
const report=installCeilingRibs({bands},{rooms,fixedRooms:[]});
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
