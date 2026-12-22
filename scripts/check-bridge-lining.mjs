// Shoot through both shoulders between the wide pressure panes. The
// outside skin alone must never be the first hit in a closed metal joint.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {hydrateHullLayout} from '../src/plan/envelope-data-v2.js';
import {patchDepth} from '../src/plan/hull-skin-v2.js';
import {shellParts,cutChartMany} from '../src/v2/hull-prototypes.js';
import {polygonGeometry} from '../src/v2/geometry.js';
import {flightApertureFootprints,flightLiningCuts} from '../src/plan/bow-glazing-v2.js';
const layout=JSON.parse(readFileSync(process.argv[2]||'output/leo-interior-v02/layout.json','utf8'));
const prototypes=layout.hullPrototypes.prototypes.filter(r=>r.id.startsWith('d20-bridge-9--'));
hydrateHullLayout({hullPrototypes:{prototypes},rooms:[],cabins:[]});
const head=prototypes.find(r=>r.id.endsWith('--head'));
const seam=head.fixedV;
let total=0;
for(const p of prototypes.filter(r=>r!==head)){
 const joint=prototypes.filter(q=>q!==p).map(q=>({p:q,rect:[q.rect[0],q.rect[1],-.02,q.rect[3]+.02],v0:q.fixedV-q.wallBuildUp-.03,v1:q.surface.reduce((m,t)=>Math.max(m,...t.map(q=>q[2])),-Infinity)+.5}));
 assert.equal(flightLiningCuts(head,joint),joint);
 const m=new T.Mesh(shellParts(p,([u,h,v])=>[u,h+36.3,v*p.chart.v[2]]).wall);
 const old=m.clone();
 cutChartMany(old,joint);
 cutChartMany(m,flightLiningCuts(p,joint));
 const first=g=>{
  const bvh=new MeshBVH(g);
  return (x,h)=>bvh.raycastFirst(new T.Ray(new T.Vector3(x,h+36.3,0),new T.Vector3(0,0,p.chart.v[2])),T.DoubleSide)?.distance;
 };
 const before=first(old.geometry),after=first(m.geometry);
 let tests=0,closed=0,gaps=0,err=0;
 for(let j=1;j<89;j++)for(const x of [seam-.365,seam-.25,seam-.225,seam-.12,seam-.03,seam-.002]){
  const h=j*.1;
  const expect=patchDepth(p.inner,x,h),prior=before(x,h),now=after(x,h);
  if(!prior)closed++;
  if(!now){gaps++;continue}
  err=Math.max(err,Math.abs(now-expect));
  if(x<seam-.24)assert.ok(Math.abs(now-prior)<.0002);
  tests++;
 }
 console.log(p.id,tests,'probes,',closed,'recovered,',gaps,'gaps, peak error',err);
 assert.equal(gaps,0);
 assert.ok(err<.002&&closed>300);
 total+=tests;
}
assert.equal(total,1056);

// At 08 the proxy starts to show just above eye level (pixel 699,20).
// Test its full thickness out to the glass, plus a closed bay either side.
// G5 is the first packaged desktop with the three tall flight panes.
// A pre-G5 copy of the main layout still tests the full side joints.
// Only the known all-low pattern can skip the roof test. A missing
// shoulder on a tall windscreen must fail.
const low=prototypes.length===3&&prototypes.every(p=>
 p.openings.length===(p===head?3:8)&&p.openings.every(o=>o[3]===2.7));
if(low){
 console.log('SKIP roof test only. Legacy 2.70 m bridge glazing. To check G5 run node scripts/check-bridge-lining.mjs output/leo-interior-v02-g5/layout.json');
}else{
 const y=head.chart.origin[1],roof=y+3.72;
 const masks=prototypes.flatMap(p=>flightApertureFootprints(p,roof-.1,roof));
 assert.equal(masks.length,3);
 assert.equal(prototypes.flatMap(p=>flightApertureFootprints(p,y-.215,y-.015)).length,0);
 const testRoof=polygonGeometry([[140,-75],[205,-75],[205,75],[140,75]],masks,roof,.1);
 const roofTree=new MeshBVH(testRoof);
 const covered=(x,z)=>!!roofTree.raycastFirst(new T.Ray(new T.Vector3(x,roof+2,z),new T.Vector3(0,-1,0)),T.DoubleSide);
 assert.ok(!covered(194.599,-.4692));
 for(const p of prototypes){
  const {u,v}=p.chart;
  const [a,b]=p.openings.find(o=>o[3]>3.72);
  for(const k of [a-.05,a+.05,(a+b)*.5,b-.05,b+.05]){
   const d=patchDepth(p.surface,k,3.65)-.001;
   assert.equal(covered(k*u[0]+d*v[0],k*u[2]+d*v[2]),k<a||k>b);
  }
 }
 console.log('Proxy clear in all three apertures. Adjacent metal and deck unchanged.');
}
