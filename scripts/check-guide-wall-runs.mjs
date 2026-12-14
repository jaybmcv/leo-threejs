import assert from 'node:assert/strict';
import {guideWallFace} from '../src/v2/guide-wall-face.js';
const normal={itemSize:3,getX:()=>1,getY:()=>0,getZ:()=>0},p=(x,y,z)=>({x,y,z});
function tri(t,Y,n=normal,ident=true){const a=p(175,Y,0),b=p(178,Y,0),c=p(175,Y,2);return [guideWallFace(t,a,b,c,n,0,1,2,ident),a];}
assert.equal(tri(65,-35)[1].y,-34.995);assert.equal(tri(65,-40)[1].y,-40);
assert.equal(tri(130,-33)[1].x,175.0035);assert.equal(tri(130,-33,normal,false)[0],false);assert.equal(tri(130,5)[0],false);
for(const t of [7,71,135,199,251,252,255])assert.equal(tri(t,30)[0],false);
assert.equal(tri(242,42)[0],false);assert.equal(tri(250,29)[0],false);assert.equal(tri(253,20,{...normal,getY:()=>1})[1].y,19.982);
assert.equal(tri(65,-39.88)[0],false);
console.log('guide wall faces: shader offsets, discard cases and seam tolerances passed');
