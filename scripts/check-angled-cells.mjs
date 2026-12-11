import assert from 'node:assert/strict';
import {Ray,Vector3} from 'three';
import {angledCell,packAngledFaces} from '../src/v2/angled-cell-cover.js';
import {addHullDepth} from '../src/v2/hull-depth-atlas.js';
const tri=[-6,-4,-5,8,-4,-9,0,9,-6],E=[-.35,-.35,-.35,.35,.35,.35],v=a=>new Vector3(...a),verts=[0,3,6].map(k=>v(tri.slice(k,k+3))),pack=(side,ranges)=>packAngledFaces([[[],ranges,side,[{i:3,original:tri}]]]);
assert.equal(pack(0,[[0,5]]).length,0);
const test=angledCell(pack(0,[[3,6]]),E);
assert(test([-.1,-.1,-15,.1,.1,-14]));assert(!test([-.1,-.1,-1,.1,.1,-.8]));assert(!test([-22,0,-15,0,1,-14]));assert(!angledCell(pack(1,[[3,6]]),E)([-.1,-.1,-15,.1,.1,-14]));
let seed=192,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),hits=0;
const corners=B=>Array.from({length:8},(_,k)=>v([B[k&1?3:0],B[k&2?4:1],B[k&4?5:2]]));
for(let j=0;j<1700;j++){
 const lo=[rand()*45-23,rand()*28-14,-2-rand()*27],B=lo.concat(lo.map(q=>q+rand()*3)),r=test(B);if(!r)continue;
 for(const e of corners(E))for(const t of corners(B)){
  const dir=t.clone().sub(e).normalize(),p=new Ray(e,dir).intersectTriangle(...verts,true,new Vector3());assert(p&&e.distanceTo(p)<e.distanceTo(t));
  p.toArray().forEach((q,k)=>assert(q>=r[k]&&q<=r[k+3]));hits++;
 }
}
assert(hits>4000);console.log('Angled hull coverage passed',hits,'ray and depth checks, sidedness, cropped index range, near objects and open edges.');
const triangles=[tri,[6,-3,-2,5,1,6,7,6,3],[-6,-2,-6,-4,7,0,-2,4,-10],[2,-3,4,-4,-1,2,8,1,6]],size=32,depth=new Float32Array(6*size*size);depth.fill(Infinity);
const cube={size,scale:1.32,depth},flat=new Float64Array(triangles.flatMap(t=>[2,...t])),gts=triangles.map(t=>[0,3,6].map(k=>v(t.slice(k,k+3))));
assert(addHullDepth(cube,flat,E)>50);let count=0;
for(let k=0;k<depth.length;k++){if(!Number.isFinite(depth[k]))continue;
 const f=Math.floor(k/(size*size)),a=f>>1,x=k%size,y=Math.floor(k/size)%size;
 for(const e of corners(E))for(let j=0;j<5;j++){
  const d=[];d[a]=f%2?1:-1;d[(a+1)%3]=((x+(j===4?rand():(j&1)))/size*2-1)*cube.scale;d[(a+2)%3]=((y+(j===4?rand():(j>>1)))/size*2-1)*cube.scale;
  const dir=v(d).normalize(),ray=new Ray(e,dir);assert(gts.some(vs=>{const hit=ray.intersectTriangle(...vs,false,new Vector3());return hit&&Math.abs(hit.getComponent(a)-e.getComponent(a))<depth[k];}));count++;
 }
}console.log(count,'independent rays passed the six-face atlas including extreme texel and eye corners.');
