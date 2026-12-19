// Node regression for the independent tower draw. No prepared payload needed.
import assert from 'node:assert/strict';
import * as T from 'three';
import {printTowerFlight} from '../src/walk/ship-fixture-geometry.js';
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
const name='P6_tower_stairs';
for(const z of [-13.5,13.5]){
 test(name,5/12,.14,2.2,z-1.4,1);
 test(name,5/12,.14,2.2,z+1.4,-1);
}
test(name,5,.12,2.2,0,0);
test('another step',5/12,.14,2.2,12.1,0);
console.log('Treads rise both ways on both sides, land on the same triangles and keep their nosing downhill.');
