import assert from 'node:assert/strict';
import {coplanarStrips} from '../src/v2/coplanar-strips.js';
import {coveredByOwners} from '../src/v2/owner-depth-blocks.js';
import {opticalReceipts,translatedReceiver} from '../src/v2/optical-receipts.js';
let rnd=13;function r(){rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;return rnd/4294967296;}
const rows=Array.from({length:50},(_,i)=>{const x=Math.floor(r()*8),y=Math.floor(r()*8);return {owner:i%7,n:1,d:3,sign:-1,l:x,h:x+1+Math.floor(r()*2),b:y,t:y+1,score:1};});
const {planes,deps}=coplanarStrips(rows);let checks=0;
for(const p of planes)for(let x=0;x<p.strips.length;x++){const s=p.strips[x];
 for(let j=0;j<s.length;j+=2)for(let t=0;t<100;t++){const X=p.edges[x]+r()*(p.edges[x+1]-p.edges[x]),Y=s[j]+r()*(s[j+1]-s[j]),ids=p.owner<0?deps[-p.owner-2]:[p.owner];
 assert(rows.some(q=>q.l<=X&&q.h>=X&&q.b<=Y&&q.t>=Y&&ids.includes(q.owner)));checks++;}}
assert(checks>500);
// Nonzero gaps stay open even if they are smaller than a single screen pixel.
const gap=coplanarStrips([{...rows[0],l:0,h:1,b:0,t:1},{...rows[0],l:1.0000000001,h:2,b:0,t:1}]);assert.equal(gap.planes.length,0);
let trials=0;
for(let run=0;run<10;run++){const size=32,c={size,depth:new Float32Array(6*size*size),owner:new Uint16Array(6*size*size)};
 for(let k=0;k<c.depth.length;k++){c.owner[k]=run%2?k%9:Math.floor(k/(size*4))%9;c.depth[k]=1+Math.floor(r()*4);}
 for(let i=0;i<1200;i++){const off=Math.floor(r()*6)*size*size,L=Math.floor(r()*size),B=Math.floor(r()*size),R=L+1+Math.floor(r()*(size-L)),T=B+1+Math.floor(r()*(size-B)),z=r()*7,ban=Math.floor(r()*12);
 let ok=true;for(let y=B;y<T;y++)for(let x=L;x<R;x++){const k=off+y*size+x;if(!(c.depth[k]<z)||c.owner[k]===ban)ok=false;}
 assert.equal(coveredByOwners(c,off,L,R,B,T,z,k=>c.owner[k]!==ban),ok);trials++;}}
const mem=opticalReceipts(),o={},near=.1,far=600,e=[1,2,3],scope=[.96,1.98,2.97,1.04,2.03,3.04],b=[6,4,-1,8,9,1],expanded=translatedReceiver(b,e,scope,[]);
mem.write(o,b,scope,near,far,0,[0,3]);assert.deepEqual(mem.read(o,b,e,near,far,30).ids,[0,3]);
assert.equal(mem.read(o,b,[1.041,2,3],near,far,1),null);assert.equal(mem.read(o,[6.00001,...b.slice(1)],e,near,far,10),null);assert.equal(mem.read(o,b,e,near,far-1,1),null);
for(let n=0;n<5000;n++)for(let k=0;k<3;k++){const eye=scope[k]+r()*(scope[k+3]-scope[k]),v=b[k]+r()*(b[k+3]-b[k]),x=e[k]+v-eye;assert(x>=expanded[k]&&x<=expanded[k+3]);}
console.log(checks,'coplanar union points,',trials,'owner/depth rectangles and 5000 moved-eye receiver checks passed');
