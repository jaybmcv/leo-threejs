import assert from 'node:assert/strict';
import * as T from 'three';
import {lineZenWaterfall} from '../src/walk/ship-stone-ledges.js';

// From the middle crossing the old back of the top two shelves was
// suspended above the next shelf. A view through the falls may have
// gaps in the water, but not through the retaining stones.
const garden=new T.Group();
lineZenWaterfall(garden);
assert.equal(garden.children.length,1);
const cliff=garden.children[0],tris=cliff.geometry.index.count/3;
assert(cliff.userData.noCollide);
assert(tris<=1968);
cliff.updateMatrixWorld(true);
const ray=new T.Raycaster();
ray.ray.direction.set(1,0,0);
ray.far=2.05;
let count=0;
for(const [x,top,width] of [[128.5,3.05,4.8],[127.5,2.05,5.4],[126.5,1.1,6]]){
 // Inside the matching waterfall wall. Stay below the turned lip and
 // start at the waterline, including the original floating back.
 for(let k=-22;k<=22;k++){
  for(let h=.30;h<=top-.14;h+=.083){
   const z=26+k*width/50;
   ray.ray.origin.set(x-1,24.3+h,z);
   const hits=ray.intersectObject(cliff,false);
   assert(hits.some(({point:p})=>p.x>=x-.4&&p.x<=x+1),'Unbacked water at '+[x,h,z]);
   count++;
  }
 }
}
console.log('Pond retaining stone:',count,'sections backed,',tris,'triangles, one mesh');
