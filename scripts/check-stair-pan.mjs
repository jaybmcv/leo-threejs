// Node regression for the independent tower draw. No prepared payload needed.
import assert from 'node:assert/strict';
import * as T from 'three';
import {printTowerFlight,bucket,appendRange} from '../src/walk/ship-fixture-geometry.js';
import {fixtureUV} from '../src/walk/ship-fixture-atlas.js';

const material={map:true};
function test(name,w,h,d,z,sign){
 const g=new T.BoxGeometry(w,h,d).translate(-131,8,z);
 const m=new T.Mesh(g,new T.MeshStandardMaterial());
 m.name=name;
 const n=printTowerFlight(m,material);
 if(!sign){
  assert.equal(n,0);
  assert.equal(m.geometry,g);
  return;
 }
 assert.equal(n,1);
 assert.equal(m.material,material);
 const a=g.attributes,b=m.geometry.attributes;
 for(let i=0;i<g.index.count;i++){
  const j=g.index.getX(i),k=m.geometry.index.getX(i);
  for(const attr of ['position','normal'])for(const dim of ['getX','getY','getZ'])
   assert.equal(a[attr][dim](j),b[attr][dim](k),'a vertex changed');
  if(a.normal.getY(j)!==1)continue;
  const towards=((a.position.getX(j)+131)*sign)<0;
  const [,v]=fixtureUV('White Refit','tread',0,towards?1:0);
  assert.ok(Math.abs(v-b.uv.getY(k))<.0001,'nosing is on wrong end of tread');
 }
}
// All four finishes use the same inset for a flat landing, with
// the fasteners at opposite ends. The luminous warning stays on steps.
for(const [w,d] of [[2,5],[5,2]]){
 const g=new T.BoxGeometry(w,.18,d);g.computeBoundingBox();
 const dst=bucket();
 appendRange(dst,g,0,g.index.count,'Ocean Liner','landing',g.boundingBox);
 const corners=new Set();
 for(let i=0;i<dst.n.length;i+=3){
  if(dst.n[i+1]!==1)continue;
  const u=dst.p[i]/w+.5,v=dst.p[i+2]/d+.5,k=i/3;
  const end=w>d?u:v,edge=w>d?v:u;
  const uv=fixtureUV('White Refit','tread',end,.74*edge);
  assert.deepEqual(dst.uv.slice(k*2,k*2+2),uv);
  corners.add(end+','+edge);
 }
 assert.equal(corners.size,4);
 assert.equal(dst.ix.length,g.index.count);
}
// Check the paired floor guards and the slimmer handrail as well. A
// single long post must never sample the two neighbouring atlas tiles
// when the camera grazes its side.
for(const size of [[.046,1.08,.046],[.052,1.22,.052],[.039,.039,3.1]]){
 const g=new T.BoxGeometry(...size);g.computeBoundingBox();
 for(const look of ['White Refit','Ocean Liner','Flight Test','Observatory']){
  const dst=bucket();
  appendRange(dst,g,0,g.index.count,look,'railStock',g.boundingBox);
  const chip=fixtureUV(look,'metal',.5,.5);
  for(let i=0;i<dst.uv.length;i+=2)assert.deepEqual(dst.uv.slice(i,i+2),chip);
  assert.equal(dst.ix.length,g.index.count);
 }
}
const name='P6_tower_stairs';
for(const z of [-13.5,13.5]){
 test(name,5/12,.14,2.2,z-1.4,1);
 test(name,5/12,.14,2.2,z+1.4,-1);
}
test(name,5,.12,2.2,0,0);
test('another step',5/12,.14,2.2,12.1,0);
console.log('Treads rise both ways on both sides, land on the same triangles and keep their nosing downhill.');
