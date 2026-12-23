// Compare the bed to the limestone used by check-cascade-outcrop.
// Surface order is significant. It seeds the ledges used for ferns.
import assert from 'node:assert/strict';
import {DoubleSide,MeshBasicMaterial,MeshStandardMaterial} from 'three';
import {ATRIUM_WATERFALL as fall} from '../src/plan/atrium-v2.js';
import {makeCascadeRock} from '../src/walk/ship-cascade-outcrop.js';

const quarried=makeCascadeRock(-19.7,new MeshStandardMaterial({side:DoubleSide}));
const printed=makeCascadeRock(-19.7,new MeshBasicMaterial({side:DoubleSide,toneMapped:false}));
const {geometry:g}=printed;
assert.equal(printed.userData.noCollide,true);
assert.equal(printed.material.map,null);
assert.equal(g.index,null);
assert.deepEqual(g.attributes.position.array,quarried.geometry.attributes.position.array);
const {bed,exposed,position}=g.attributes;
for(const attr of [bed,exposed]){
 assert.equal(attr.count,position.count);
 assert.ok(attr.array.every(Number.isFinite));
}
assert.ok(exposed.array.every((v,i)=>i%4===3||v>=0&&v<=1));
for(const side of [-1,1])for(let j=0;j<3;j++){
 let n=0;
 for(let i=0;i<bed.count;i++){
  if(side*(position.getZ(i)-fall.z)>0&&exposed.getComponent(i,j)>.5&&Math.abs(bed.getComponent(i,j))<.12)n++;
 }
 assert.ok(n>5,'missing seam '+j+' on bank '+side);
}
console.log('Lake outcrop',position.count/3,'unchanged triangles, three exposed seams per shoulder.');
