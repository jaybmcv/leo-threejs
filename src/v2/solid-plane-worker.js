/** Dedicated worker. A returned patch covers the whole bundle of rays from any
 * eye in the closed cell to any point of the target box, through one real wall.
 * It is deliberately independent of camera heading. */
import {addHullDepth} from './hull-depth-atlas.js';
import {angledCell} from './angled-cell-cover.js';
import {makeRoomCube,roomCubeHides} from './room-depth-cube.js';
import {sweepPlanes} from './plane-sweep.js';
import {compileContours,contourCovers} from './plane-contours.js';
export function cellPlaneWorker(self,sweep,compile,contains,cubeMaker,angleMaker,addDepth){
 let index=null,eye=null,planes=null,epoch=0,angled=null,angle=null;
 function footprint(p,b){
  const n=p.n,u=p.u,v=p.v,d=p.d,a=eye[n],A=eye[n+3],t=b[n],T=b[n+3];
  if(!((A+.05<d&&d+.05<t)|| (T+.05<d&&d+.05<a)))return null;
  if(p.sign&&(p.sign>0?d>=a:d<=A))return null;
  const fractions=[(d-a)/(t-a),(d-a)/(T-a),(d-A)/(t-A),(d-A)/(T-A)];
  const q=Math.min(...fractions),Q=Math.max(...fractions);if(!(q>0&&Q<1))return null;
  const lower=k=>Math.min((1-q)*eye[k]+q*b[k],(1-Q)*eye[k]+Q*b[k])-.028;
  const upper=k=>Math.max((1-q)*eye[k+3]+q*b[k+3],(1-Q)*eye[k+3]+Q*b[k+3])+.028;
  const l=lower(u),h=upper(u),bot=lower(v),top=upper(v),{edges,strips}=p;
  if(p.bins){if(!contains(p,l,h,bot,top))return null;}
  else{
  if(l<edges[0]||h>edges.at(-1)||bot<p.b||top>p.t)return null;
  let i=0,j=strips.length;while(i+1<j){const m=(i+j)>>1;if(edges[m]<=l)i=m;else j=m;}
  for(;i<strips.length&&edges[i]<h;i++){const s=strips[i];let ok=false;
   for(let k=0;k<s.length;k+=2){if(s[k]>bot)break;if(s[k+1]>=top){ok=true;break;}}if(!ok)return null;}}
  const lo=[],hi=[];lo[n]=hi[n]=d;lo[u]=l;hi[u]=h;lo[v]=bot;hi[v]=top;return lo.concat(hi);
 }
 self.onmessage=({data})=>{
  if(data.index)angled=data.index.angled;
  if(data.index)index=data.index.packed?sweep(data.index.packed).concat(data.index.contours?compile(data.index.contours):[]):data.index;
  if(data.eye){eye=data.eye;epoch=data.epoch;angle=angled?.length&&angleMaker?angleMaker(angled,eye):null;
   const c=eye.slice(0,3).map((v,i)=>(v+eye[i+3])*.5);
   planes=(index||[]).filter(p=>!p.sign||p.sign*(c[p.n]-p.d)>0).map(p=>{const a=Math.abs(c[p.n]-p.d),x=Math.max(0,p.l-c[p.u],c[p.u]-p.h),y=Math.max(0,p.b-c[p.v],c[p.v]-p.t);return [p.area*a/(1+x*x+y*y+a*a)**1.5,p];}).sort((a,b)=>b[0]-a[0]).slice(0,750).map(r=>r[1]);
  }
  if(data.cube&&cubeMaker&&data.epoch===epoch){const cube=cubeMaker(eye,planes,contains,angled?.length?96:48);if(angled?.length&&addDepth)addDepth(cube,angled,eye);self.postMessage({epoch,cube},[cube.depth.buffer]);}
  if((data.jobs||data.meshes)&&data.epoch===epoch){
   const answers=[];let preferred=null;
   function one(b){if(preferred){const q=footprint(preferred,b);if(q)return q;}
    for(const plane of planes){if(plane===preferred)continue;const q=footprint(plane,b);if(q){preferred=plane;return q;}}return angle?.(b)??null;
   }
   function prove(b,depth){const first=one(b);if(first||!depth)return first;
    const widths=[b[3]-b[0],b[4]-b[1],b[5]-b[2]],axis=widths.indexOf(Math.max(...widths));
    if(widths[axis]<.8)return null;
    const mid=[0,1,2].map(i=>(b[i]+b[i+3])*.5);
    // No individual blocker covers the centre, so splitting is unlikely to help.
    if(!one([...mid,...mid]))return null;
    const a=b.slice(),c=b.slice();a[axis+3]=c[axis]=mid[axis];
    const left=prove(a,depth-1);if(!left)return null;const right=prove(c,depth-1);if(!right)return null;
    return left.map((v,i)=>i<3?Math.min(v,right[i]):Math.max(v,right[i]));
   }
   for(const [id,b] of data.jobs||[])answers.push([id,prove(b,2)]);
   const meshAnswers=[];
   for(const [id,boxes] of data.meshes||[]){const remaining=[];for(let j=0;j<boxes.length;j+=6){
    const b=boxes.subarray(j,j+6),q=one(b);let dist=0;
    if(q)for(let a=0;a<3;a++){const d=Math.max(0,q[a]-eye[a+3],eye[a]-q[a+3]);dist+=d*d;}
    if(!q||dist<.65*.65)remaining.push(...b);
   }meshAnswers.push([id,Float64Array.from(remaining)]);}
   self.postMessage({epoch,answers,meshAnswers},meshAnswers.map(x=>x[1].buffer));
  }
 };
}
export function cellPlaneQueries(cubeMode=false){
 if(typeof Worker==='undefined')return null;let worker,url;
 try{url=URL.createObjectURL(new Blob(['('+cellPlaneWorker.toString()+')(self,'+[sweepPlanes,compileContours,contourCovers,makeRoomCube,angledCell,addHullDepth].map(f=>'('+f.toString()+')').join(',')+')'],{type:'text/javascript'}));worker=new Worker(url);}
 catch{return null;}finally{if(url)URL.revokeObjectURL(url);}
 let live=true,id=0,epoch=0,cache=new Map(),lookup=new Map(),todo=[],eye=[],v=[],prior=null,cell=null,near=0,far=0,blocked=false;const stats={yes:0,read:0};
 let cube=null,nc=Infinity;const cubeCache=new Map();
 let meshQueue=[],meshIds=new Map(),meshCount=0;const meshRows=new WeakMap();
 const flush=()=>{if(!live||blocked||!todo.length&&!meshQueue.length)return;blocked=true;
  worker.postMessage({epoch,jobs:todo,meshes:meshQueue});todo=[];meshQueue=[];meshCount=0;};
 worker.onmessage=({data})=>{if(data.epoch!==epoch)return;if(data.cube){cube=data.cube;if(cubeCache.size>=24)cubeCache.delete(cubeCache.keys().next().value);cubeCache.set(cell,cube);return;}blocked=false;for(const [key,remaining] of data.meshAnswers||[]){const row=meshIds.get(key);if(row){row.rest=remaining;meshIds.delete(key);}}for(const [key,proof] of data.answers){const q=lookup.get(key);if(q)q.proof=proof;}flush();};worker.onerror=()=>{live=false;worker.terminate();cache.clear();};
 return {stats,begin(index,e,f,n,F,corner=Infinity){nc=corner;
  eye=e;v=f;near=n+.04;far=F-.1;const s=.7,lo=e.map(x=>Math.floor(x/s)*s),key=lo.join('/');
  if(!live)return;if(prior!==index||cell!==key){const changed=prior!==index;prior=index;cell=key;epoch++;blocked=false;todo=[];meshQueue=[];meshCount=0;meshIds.clear();cache.clear();lookup.clear();
   if(changed)cubeCache.clear();cube=cubeCache.get(key)||null;worker.postMessage({index:changed?index:null,eye:lo.concat(lo.map(x=>x+s)),epoch,cube:cubeMode&&!cube});}
  else flush();
 },pieces(rec){
  if(!live||!prior||!(nc<.60))return null;let r=meshRows.get(rec);
  if(!r||r.epoch!==epoch){if(meshCount>512||meshQueue.length>=24||meshIds.size>=256)return null;r={epoch,rest:null};meshRows.set(rec,r);const k=++id;meshQueue.push([k,rec.bounds]);meshIds.set(k,r);meshCount+=rec.bounds.length/6;}
  return r.rest;
 },hides(b,readOnly=false){
  if(!live||!prior)return false;if(cube&&roomCubeHides(cube,eye,b,nc,far))return true;
  const r=16,x=Math.floor(b.min.x*r),y=Math.floor(b.min.y*r),z0=Math.floor(b.min.z*r),X=Math.ceil(b.max.x*r),Y=Math.ceil(b.max.y*r),Z=Math.ceil(b.max.z*r);
  const key=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z0,83492791)^Math.imul(X,486187739)^Math.imul(Y,16777619)^Z;
  let item=cache.get(key);while(item&&(item.x!==x||item.y!==y||item.z!==z0||item.X!==X||item.Y!==Y||item.Z!==Z))item=item.next;
  if(!item){
   if(readOnly)return false; // Leave the worker queue available for whole meshes.
   if(todo.length<384&&lookup.size<14000&&[x,y,z0,X,Y,Z].every(Number.isSafeInteger)){const seq=++id;
    item={x,y,z:z0,X,Y,Z,next:cache.get(key),proof:null};cache.set(key,item);lookup.set(seq,item);todo.push([seq,[x/r,y/r,z0/r,X/r,Y/r,Z/r]]);}
   return false;
  }const p=item.proof;if(!p)return false;
  let a=0,z=0;for(let h=0;h<3;h++){const l=(p[h]-eye[h])*v[h],H=(p[h+3]-eye[h])*v[h];a+=Math.min(l,H);z+=Math.max(l,H);}
  if(a<=near||z>=far)return false;stats.yes++;return true;
 }};
}
