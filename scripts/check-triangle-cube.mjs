import assert from 'node:assert/strict';
import {triangleCubeCover} from '../src/v2/triangle-cube-cover.js';
import {planeStripCover} from '../src/v2/plane-strip-cover.js';
let state=99213;const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
const n=32,scale=1.32,eye=[0,0,0],vec=(x,y,z)=>({x,y,z});
const cube={size:n,scale,depth:new Float32Array(6*n*n).fill(1.01)};
const pixels=new Set();let rays=0,accepted=0;
for(let k=0;k<2600;k++){
 const e=eye.map(()=>rnd()*24-12),axis=k%3,sg=k%2?1:-1;
 const tri=Array.from({length:3},()=>{const p=e.map(q=>q+20*rnd()-10);p[axis]=e[axis]+sg*(2+rnd()*9);return vec(...p);});
 pixels.clear();
 if(!triangleCubeCover(cube,e,tri,.2,400,i=>{pixels.add(i);return true;},{pixels:50000}))continue;
 accepted++;
 for(let i=0;i<70;i++){
  let a=rnd(),b=rnd();if(a+b>1){a=1-a;b=1-b;}
  const q=['x','y','z'].map((s,k)=>a*tri[0][s]+b*tri[1][s]+(1-a-b)*tri[2][s]-e[k]);
  const t=Math.max(...q.map(Math.abs)),k=q.findIndex(x=>Math.abs(x)===t),f=2*k+(q[k]>0?1:0);
  const x=Math.floor(n*(q[(k+1)%3]/t+scale)/(2*scale)),y=Math.floor(n*(q[(k+2)%3]/t+scale)/(2*scale)),j=(f*n+y)*n+x;
  assert(pixels.has(j));assert(cube.depth[j]<t);rays++;
 }
 const hole=[...pixels][Math.floor(rnd()*pixels.size)];
 assert(!triangleCubeCover(cube,e,tri,.2,400,i=>i!==hole,{pixels:50000}));
 assert(!triangleCubeCover(cube,e,tri,.2,400,()=>true,{pixels:0}));
}
assert(accepted>2200);
const wall=planeStripCover([[0,0,2,-1,-2,0,-2,2],[1,0,2,-1,0,2,-2,2]]);wall.begin(eye);
const run=(q,ok)=>wall.hides(q,.2,400,ok,{planes:500,rects:500});
assert(run([5,-1,-1,6,1,1],()=>true));assert(!run([5,-1,-1,6,1,1],i=>i===0));
assert(!run([1,-1,-1,3,1,1],()=>true));assert(!run([5,-7,-1,6,7,1],()=>true));
const gap=planeStripCover([[0,0,2,-1,-2,-.01,-2,2],[1,0,2,-1,.01,2,-2,2]]);gap.begin(eye);
assert(!gap.hides([5,-1,-1,6,1,1],.2,400,()=>true,{planes:500,rects:500}));
console.log('Verified',rays,'sampled rays across',accepted,'triangle footprints, missing owners, wall splits and gaps.');
