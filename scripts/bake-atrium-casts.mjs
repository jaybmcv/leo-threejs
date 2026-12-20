// Project the actual boulevard and garden canopies from the registered
// cove. Cut one silhouette per crown. A tip must survive the width of a
// pen stroke to survive on the floor. No crown geometry loads in the walk.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {addGroveTrees} from '../src/v2/atrium-gardens.js';
import {phase6Programme} from '../src/v2/phase6-programme.js';
import {ATRIUM_SIGNATURE_TREES} from '../src/plan/atrium-v2.js';
import {roomKeys} from '../src/walk/light-sources.js';

const file='src/walk/atrium-crowns.json',layout=JSON.parse(fs.readFileSync(
 process.argv.find(v=>v.endsWith('.json'))??'output/leo-interior-v02/layout.json','utf8'));
const floor=layout.decks[5].y,[dx,dz]=roomKeys.promenade.ray;
const source=phase6Programme(layout);
const roots=[...source.parts,...source.beds].filter(({deck,part,at})=>
 deck===6&&part==='p6_tree_trunk'&&!ATRIUM_SIGNATURE_TREES.some(t=>Math.hypot(t.x-at[0],t.z-at[2])<.01));
const canopy=[];
const {groveTrees}=addGroveTrees(canopy,layout);
assert.equal(groveTrees,roots.length);
const stride=canopy.length/groveTrees;
assert.equal(stride,35,'survey expects three forks, eight clumps and their leaves');
const profiles=roots.map(({at:[x,,z]},i)=>{
 // Traverse the edges of every projected leaf and clump. Keep the
 // furthest point from the projected crown centre on each spoke.
 const edges=[],N=96;
 let u=0,v=0,count=0;
 for(const geo of canopy.slice(i*stride+3,i*stride+stride)){
  const p=geo.attributes.position;
  assert.ok(!geo.index);
  for(let j=0;j<p.count;j++){
   const k=j%3===2?j-2:j+1;
   const a=p.getX(j)-x+dx*(p.getY(j)-floor),b=p.getZ(j)-z+dz*(p.getY(j)-floor);
   const c=p.getX(k)-x+dx*(p.getY(k)-floor),d=p.getZ(k)-z+dz*(p.getY(k)-floor);
   edges.push([a,b,c-a,d-b]);u+=a;v+=b;count++;
  }
 }
 u=Math.round(100*u/count)*.01;v=Math.round(100*v/count)*.01;
 const radius=Array.from({length:N},(_,i)=>{
  const angle=i*2*Math.PI/N,c=Math.cos(angle),s=Math.sin(angle);
  let r=0;
  for(const [a,b,w,h] of edges){
   const det=c*h-s*w;
   if(Math.abs(det)<1e-8)continue;
   const t=((a-u)*s-(b-v)*c)/det;
   if(t<0||t>1)continue;
   r=Math.max(r,((a-u)*h-(b-v)*w)/det);
  }
  assert.ok(r>.3&&r<5);
  return r;
 });
 // Quantise to two centimetres. Suppress isolated one-spoke spikes.
 const pen=radius.map((r,k)=>{
  const a=radius[(k+N-1)%N],b=radius[(k+1)%N];
  return Math.round(50*Math.max(Math.min(a,b)-.07,Math.min(r,Math.max(a,b)+.14)));
 });
 return [x,z,Math.round(100*u),Math.round(100*v),pen];
});
const text=JSON.stringify({ray:[dx,dz],profiles})+'\n';
if(process.argv.includes('--check'))assert.ok(fs.readFileSync(file,'utf8').replaceAll('\r','')===text,'Rebake the promenade profiles');
else fs.writeFileSync(file,text);
console.log(profiles.length,'crowns on Deck 6,',text.length,'bytes of profiles');
