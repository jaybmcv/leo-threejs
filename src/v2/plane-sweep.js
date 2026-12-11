// Compact immutable geometry for the worker. Each plane retains the exact
// floating-point endpoints of the original rectangles; touching and a gap
// even one representable coordinate wide remain distinguishable.
export function packPlaneFaces(owners) {
 const out=[];
 for(const [faces,ranges,side] of owners)for(const r of faces){
  if(r.joined||r.tag253&&!r.rec?.mat?.onBeforeCompile?.solidPlateWitness||!ranges.some(([l,h])=>r.i>=l&&r.i+(r.count??6)<=h))continue;
  if(!(r.h>r.l&&r.t>r.b)||![r.d,r.l,r.h,r.b,r.t].every(Number.isFinite))continue;
  out.push(r.n,r.d,side===2?0:side===0?r.sign:-r.sign,r.l,r.h,r.b,r.t);
 }
 return new Float64Array(out);
}
// An x sweep with a one-dimensional coverage tree. Its work is proportional
// to the number of edge changes and resulting intervals, even on a deck with
// thousands of overlapping panels. This runs outside the rendering thread.
export function sweepPlanes(data) {
 const groups=new Map(),out=[];
 for(let i=0;i<data.length;i+=7){
  const n=data[i],d=data[i+1],sign=data[i+2],l=data[i+3],h=data[i+4],b=data[i+5],t=data[i+6],key=n+'/'+d+'/'+sign;
  let p=groups.get(key);if(!p)groups.set(key,p={n,d,sign,u:(n+1)%3,v:(n+2)%3,events:new Map(),points:new Set()});
  p.points.add(b);p.points.add(t);
  for(const [x,s] of [[l,1],[h,-1]]){let q=p.events.get(x);if(!q)p.events.set(x,q=[]);q.push(b,t,s);}
 }
 for(const p of groups.values()){
  const ys=[...p.points].sort((a,b)=>a-b),xs=[...p.events.keys()].sort((a,b)=>a-b),levels=new Map(ys.map((y,i)=>[y,i]));
  const n=ys.length-1,cnt=new Int32Array(n*4+4),flag=new Uint8Array(cnt.length),edges=[],strips=[];
  function apply(i,l,h,a,b,s){
   if(a<=l&&h<=b)cnt[i]+=s;
   else{const m=(l+h)>>1;if(a<m)apply(i*2,l,m,a,b,s);if(b>m)apply(i*2+1,m,h,a,b,s);}
   flag[i]=cnt[i]>0?2:h-l===1?0:flag[2*i]===flag[2*i+1]?flag[2*i]:1;
  }
  function collect(i,l,h,v){
   if(!flag[i])return;if(flag[i]===2){if(v.length&&v[v.length-1]===ys[l])v[v.length-1]=ys[h];else v.push(ys[l],ys[h]);return;}
   const m=(l+h)>>1;collect(2*i,l,m,v);collect(2*i+1,m,h,v);
  }
  let area=0;for(let j=0;j<xs.length-1;j++){const x=xs[j],ev=p.events.get(x);
   for(let k=0;k<ev.length;k+=3)apply(1,0,n,levels.get(ev[k]),levels.get(ev[k+1]),ev[k+2]);
   const v=[];collect(1,0,n,v);const prev=strips.at(-1);
   if(!prev||prev.length!==v.length||v.some((a,k)=>a!==prev[k])){edges.push(x);strips.push(v);}
   for(let k=0;k<v.length;k+=2)area+=(xs[j+1]-x)*(v[k+1]-v[k]);
  }
  edges.push(xs.at(-1));out.push({n:p.n,u:p.u,v:p.v,d:p.d,sign:p.sign,l:xs[0],h:xs.at(-1),b:ys[0],t:ys.at(-1),area,edges,strips});
 }
 return out;
}
