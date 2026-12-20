// A prepared corner can belong to two rooms, or to a native floor
// touching the structural slab. All three finish ids on one triangle
// must agree, including when another band wrote to the pool last.
import assert from 'node:assert/strict';
import * as T from 'three';
import {separatePrintFaces} from '../src/walk/ship-interior-finish.js';

const coords=new T.Float32BufferAttribute([
 51,20.3,61, 66,20.3,61, 51,20.3,64, 69,20.3,64, 51,21.3,61,
],3);
const albedo=new T.Uint8BufferAttribute([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],3,true);
const roles=new T.Uint8BufferAttribute([17,253,253,253,0],1);
const scratch={},stats={localVertices:0,localBytes:0,splitRuns:0};

function band(indices,faces){
 const g=new T.BufferGeometry();
 g.setAttribute('position',coords);g.setAttribute('color',albedo);g.setAttribute('shipPart',roles);
 g.setIndex(indices);
 g.userData.preparedRanges=faces.map((_,start)=>({start,count:1}));
 const original=g.index;
 separatePrintFaces(g,faces,stats,scratch);
 assert.equal(g.index.count,indices.length);
 for(let j=0;j<indices.length;j++){
  const v=g.index.getX(j);
  assert.equal(g.attributes.shipPart.getX(v),faces[Math.floor(j/3)],'mixed material on one face');
  assert.equal(g.attributes.color.normalized,true);
  for(const field of ['position','color']){
   const from=field==='position'?coords:albedo,now=g.attributes[field];
   const src=indices[j]*from.itemSize,dst=v*now.itemSize;
   assert.deepEqual(now.array.slice(dst,dst+now.itemSize),from.array.slice(src,src+from.itemSize));
  }
 }
 assert.deepEqual([...original.array],indices);
 return g;
}

band([0,1,2, 1,3,2, 1,2,4, 0,1,2],[17,253,0,17]);
band([2,1,3],[17]);
const preserved=band([1,3,2],[253]);
assert.equal(preserved.attributes.position,coords);
assert.equal(preserved.attributes.shipPart,roles);
assert.deepEqual([...roles.array],[17,253,253,253,0]);
assert.equal(stats.splitRuns,2);
console.log('Shared slab, room, unpainted return, adjacent bands and original arrays pass.');
