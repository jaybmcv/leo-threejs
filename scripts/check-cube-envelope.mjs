import assert from 'node:assert/strict';
import {cubeEnvelopeHides,cubeFallback} from '../src/v2/cube-envelope.js';
const size=24,scale=1.32,E=[0,0,0],c={size,scale,depth:new Float32Array(6*size*size)};
let seed=5045;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
const B=(l,h)=>({min:{x:l[0],y:l[1],z:l[2]},max:{x:h[0],y:h[1],z:h[2]}});
c.depth.fill(2);const seam=B([6,-2,-50],[9,3,50]);
assert(cubeEnvelopeHides(c,E,seam,.25,300,null,10000));assert(!cubeEnvelopeHides(c,E,seam,.25,300,()=>false,10000));assert(!cubeEnvelopeHides(c,E,seam,.25,300,null,1));
let tested=0,accepted=0;
for(let scene=0;scene<5;scene++){
 for(let i=0;i<c.depth.length;i++)c.depth[i]=rand()<.015?Infinity:2+24*rand();
 for(let j=0;j<850;j++){
  const l=E.map(()=>rand()*120-60),h=l.map(v=>v+.3+rand()*26),yes=cubeEnvelopeHides(c,E,B(l,h),.2,400,null,20000);if(!yes)continue;accepted++;
  for(let k=0;k<144;k++){
   const p=l.map((v,i)=>k<8?(k&(1<<i)?h[i]:v):v+rand()*(h[i]-v));const t=Math.max(...p.map(Math.abs)),a=p.findIndex(v=>Math.abs(v)===t),f=2*a+(p[a]>0?1:0),s=size/(2*scale),x=Math.floor((scale+p[(a+1)%3]/t)*s),y=Math.floor((scale+p[(a+2)%3]/t)*s);
   assert(c.depth[(f*size+y)*size+x]<t,'no occupied ray can pass an accepted receiver');tested++;
  }
 }
}
const other={size:13,scale:1.32,depth:new Float32Array(6*13**2).fill(1)};
assert(cubeFallback(c,other,2,9,13,4,()=>true));assert(!cubeFallback(c,other,2,9,13,4,()=>false));assert(tested>30000);
// The fallback has a work limit of its own (the last argument), apart from the sample limit before it: a receiver the
// samples cannot settle is hidden only when the fallback may spend enough to prove it.
{const d=new Float32Array(6*64*64).fill(1),cube={size:64,scale:1,depth:d},b={min:{x:-3,y:-3,z:-11},max:{x:3,y:3,z:-10}};
 const hides=(ok,limit)=>cubeEnvelopeHides(cube,[0,0,0],b,.2,100,ok,3600,()=>true,limit);
 assert(hides(()=>true,1));assert(!hides(()=>false,1),'a fallback out of work hides nothing');assert(hides(()=>false,1800));}
console.log(accepted,'accepted volumes crossed',tested,'independent surface and interior rays with no false occlusion');
