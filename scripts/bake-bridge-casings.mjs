// Survey both edges of every pressure trim. The public walk manifest
// has no inner hull triangles. --check with the desktop layout after
// changing either the pressure lining or an opening.
import fs from 'node:fs';
import {hydrateHullLayout} from '../src/plan/envelope-data-v2.js';
import {patchDepth} from '../src/plan/hull-skin-v2.js';
const source=process.argv.find(v=>v.endsWith('.json'))||'output/leo-interior-v02/layout.json';
const l=JSON.parse(fs.readFileSync(source,'utf8'));
const prototypes=l.hullPrototypes.prototypes.filter(p=>p.id.startsWith('d20-bridge-9--'));
hydrateHullLayout({hullPrototypes:{prototypes},rooms:[],cabins:[]});
const mm=n=>Math.round(1000*n);
let error=0,segments=0;
function measure(p,[lo,hi,low,high,r=0]){
 const head=p.id.endsWith('--head');
 const small=high<3;
 // The narrow side piers are only 300 mm wide. Leave a real reveal
 // between neighbouring flanges and the return into the aft wall.
 const trim=small?(head?.23:.123):.30;
 const points=[],corners=[[hi-r,low+r],[hi-r,high-r],[lo+r,high-r],[lo+r,low+r]];
 for(const [i,[x,y]] of corners.entries()){
  const a=(i-1)*Math.PI/2,[u,v]=corners[(i+1)%4];
  const n=Math.ceil(Math.hypot(u-x,v-y)/.92);
  const steps=r?6:0;
  for(let j=0;j<n+steps;j++){
   const t=a+Math.min(j,steps)*Math.PI/12,f=Math.max(0,j-steps)/n;
   const edge=d=>{
    const q=r?[x+(u-x)*f+(r+d)*Math.cos(t),y+(v-y)*f+(r+d)*Math.sin(t)]:
     [x+(u-x)*f+d*(2*((x-lo+(u-x)*f)/(hi-lo))-1),
      y+(v-y)*f+d*(2*((y-low+(v-y)*f)/(high-low))-1)];
    return [...q,patchDepth(p.inner,...q)];
   };
   points.push([...edge(0),...edge(trim)].map(mm));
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
 return {frame:head?'head':p.chart.v[2]<0?'port':'starboard',small,points};
}
const rings=prototypes.flatMap(p=>p.openings.map(opening=>measure(p,opening)));
rings.sort((a,b)=>a.frame.localeCompare(b.frame)||a.points[0][0]-b.points[0][0]);
const file='src/walk/bridge-casings.json',result=JSON.stringify(rings)+'\n';
if(rings.length!==19||!(error<.036))throw Error('Survey outside flange tolerance '+error);
if(process.argv.includes('--check')){
 if(result!==fs.readFileSync(file,'utf8').replaceAll('\r',''))throw Error('Resurvey the bridge windows');
}else fs.writeFileSync(file,result);
console.log(rings.length+' casings, '+segments+' sections. Largest sampled depth error '+(error*1000).toFixed(1)+' mm.');
