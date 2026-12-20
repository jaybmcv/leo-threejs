// Millimetre survey of the three curved pressure openings, measured on
// both edges of the trim. The walk manifest drops the hull triangles.
// Use --check against the desktop layout after changing the bow glazing.
import fs from 'node:fs';
import {hydrateHullLayout} from '../src/plan/envelope-data-v2.js';
import {patchDepth} from '../src/plan/hull-skin-v2.js';
import {BOW_GLAZING} from '../src/plan/bow-glazing-v2.js';
const source=process.argv.find(v=>v.endsWith('.json'))||'output/leo-interior-v02/layout.json';
const l=JSON.parse(fs.readFileSync(source,'utf8'));
const prototypes=l.hullPrototypes.prototypes.filter(p=>p.id.startsWith('d20-bridge-9--'));
hydrateHullLayout({hullPrototypes:{prototypes},rooms:[],cabins:[]});
const mm=n=>Math.round(1000*n);
let error=0,segments=0;
const rings=prototypes.map(p=>{
 const nose=p.id.endsWith('--head');
 const [lo,hi,low,high,r]=BOW_GLAZING[p.id].openings.find(([u,v])=>nose?u<0&&v>0:u>170);
 const points=[],corners=[[hi-r,low+r],[hi-r,high-r],[lo+r,high-r],[lo+r,low+r]];
 // Rows run anti-clockwise in (span,height). Interpolate the two
 // depths over a 30 cm flange, never a chord through the whole pane.
 for(const [i,[x,y]] of corners.entries()){
  const a=(i-1)*Math.PI/2,[u,v]=corners[(i+1)%4];
  const n=Math.ceil(Math.hypot(u-x,v-y)/.92);
  for(let j=0;j<n+6;j++){
   const t=a+Math.min(j,6)*Math.PI/12,f=Math.max(0,j-6)/n;
   const point=d=>[x+(u-x)*f+(r+d)*Math.cos(t),y+(v-y)*f+(r+d)*Math.sin(t)];
   const edge=d=>{
    const q=point(d);
    return [...q,patchDepth(p.inner,...q)];
   };
   points.push([...edge(0),...edge(.30)].map(mm));
  }
 }
 for(const [i,row] of points.entries()){
  const next=points[(i+1)%points.length];
  for(const f of [0,.5])for(const w of [0,.5,1]){
   const mix=k=>(row[k]*(1-f)+next[k]*f)*.001;
   const [x,y,z]=[0,1,2].map(k=>mix(k)*(1-w)+mix(k+3)*w);
   error=Math.max(error,Math.abs(z-patchDepth(p.inner,x,y)));
  }
 }
 segments+=points.length;
 return {frame:nose?'head':p.chart.v[2]<0?'port':'starboard',points};
});
rings.sort((a,b)=>a.frame<b.frame?-1:1);
const file='src/walk/bridge-casings.json',result=JSON.stringify(rings)+'\n';
if(rings.length!==3||!(error<.036))throw Error('Survey outside flange tolerance '+error);
if(process.argv.includes('--check')){
 if(result!==fs.readFileSync(file,'utf8').replaceAll('\r',''))throw Error('Resurvey the bridge windows');
}else fs.writeFileSync(file,result);
console.log('Three casings, '+segments+' sections. Largest sampled depth error '+(error*1000).toFixed(1)+' mm.');
