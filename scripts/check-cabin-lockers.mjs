// Both cabin hands are shared by thousands of rooms in the prepared walk.
// Match each solid individually so a reversed door cannot cover a handle.
import assert from 'node:assert/strict';
import * as T from 'three';
import {cabinFitting} from '../src/walk/ship-cabin-fittings.js';
import {bucket,finishBucket} from '../src/walk/ship-fixture-geometry.js';
import {damaskPrint} from '../src/walk/ship-fixture-atlas.js';

const pieces=[
 ['wardrobe',[-1.21,1.10,2.75],[.72,2.20,1.3],300],
 ['wardrobe_front',[-.832,1.10,2.75],[.035,2.12,1.22],300],
 ...[0,1,2,3].map(i=>['wardrobe_vent',[-.81,.24+i*.045,2.75],[.008,.012,.28],12]),
 ['ensuite_side_wall',[.44,1.225,2.39],[.08,2.45,1.82],12],
 ['ensuite_entry_wall',[1.035,1.225,3.26],[1.11,2.45,.08],12],
 ['ensuite_roof',[1.015,2.49,2.39],[1.15,.08,1.86],12],
 ['ensuite_door_header',[1.015,2.325,1.48],[1.15,.25,.08],12]
];
const reference=pieces.reduce((sum,row)=>sum+row[3],0);
function test(hand){
 let faces=0;
 for(const [name,[x,y,z],whd] of pieces){
  const b=new T.Box3().setFromCenterAndSize(new T.Vector3(x,y,z*hand),new T.Vector3(...whd));
  const dst=bucket();
  assert(cabinFitting(dst,'Cabin_v2_'+name,b));
  const g=finishBucket(dst),box=g.boundingBox,uv=g.attributes.uv;
  assert(b.clone().expandByScalar(.00001).containsBox(box),name+' must stay inside its stop');
  assert(box.clone().expandByScalar(.00001).containsBox(b),name+' must retain its silhouette');
  for(let i=0;i<uv.count;i++){
   const p=new T.Vector2().fromBufferAttribute(uv,i);
   for(const a of [0,1])assert(Math.abs(p.getComponent(a)-damaskPrint.centre[a])<damaskPrint.reach[a]);
  }
  const P=g.attributes.position,at=i=>new T.Vector3().fromBufferAttribute(P,g.index.getX(i));
  for(let i=0;i<g.index.count;i+=3){
   const u=at(i+1).sub(at(i)),v=at(i+2).sub(at(i));
   assert(u.cross(v).length()>1e-10,name+' has a collapsed fold');
  }
  faces+=g.index.count/3;
  g.dispose();
 }
 assert(faces<=reference);
 console.log(hand,'handed template',faces,'faces in place of',reference);
}
test(-1);test(1);
for(const k of ['wardrobe_handle','ensuite_door','ensuite_door_handle','ensuite_shower_screen','ensuite_mirror']){
 const dst=bucket();
 assert.equal(cabinFitting(dst,'Cabin_v2_'+k,new T.Box3()),false);
 assert.equal(dst.ix.length,0);
}
