import {Box3,Vector3} from 'three';import {packetOrder} from '../src/v2/opaque-packet-order.js';import assert from 'node:assert/strict';
let seed=3;const rand=()=>(seed=seed*16807%2147483647)/2147483647;let overlaps=0,reordered=0;
for(let t=0;t<450;t++){const a=Array.from({length:32},()=>{const x=rand()*14,y=rand()*4,z=rand()*8,w=.2+rand()*4;return {key:Math.floor(rand()*5),box:new Box3(new Vector3(x,y,z),new Vector3(x+w,y+w,z+w))};}),order=packetOrder(a),place=new Map(order.map((v,i)=>[v,i]));assert.equal(place.size,a.length);
 for(let i=0;i<a.length;i++){if(order[i]!==i)reordered++;for(let j=i+1;j<a.length;j++)if(a[i].box.intersectsBox(a[j].box)){overlaps++;assert(place.get(i)<place.get(j));}}}
assert(reordered&&overlaps);console.log('Kept original order of',overlaps,'overlapping pairs across 450 opaque draw lists.');
