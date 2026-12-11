/** Exact unions of rectangular pieces on a single physical plane. Project
 * the whole target onto each covering plane in world coordinates. Seams that
 * join edge to edge disappear; a one-millimetre opening stays an opening. */
export function solidPlaneIndex(owners,{work=240000}={}){
 const planes=new Map(),out=[];
 for(const [faces,ranges,side] of owners)for(const r of faces){
  if(r.joined||!ranges.some(([l,h])=>r.i>=l&&r.i+(r.count??6)<=h)||r.tag253&&!r.rec.mat.onBeforeCompile.solidPlateWitness)continue;
  const sign=side===2?0:side===0?r.sign:-r.sign,key=r.n+'/'+r.d+'/'+sign;
  let p=planes.get(key);if(!p)planes.set(key,p={n:r.n,u:r.u,v:r.v,d:r.d,sign,rows:[],area:0});
  p.rows.push(r);p.area+=(r.h-r.l)*(r.t-r.b);
 }
 for(const p of [...planes.values()].sort((a,b)=>b.area-a.area)){
  const events=new Map();let l=Infinity,h=-Infinity,b=Infinity,t=-Infinity;
  for(const r of p.rows){
   l=Math.min(l,r.l);h=Math.max(h,r.h);b=Math.min(b,r.b);t=Math.max(t,r.t);
   for(const [x,add] of [[r.l,true],[r.h,false]]){let a=events.get(x);if(!a)events.set(x,a=[]);a.push([r,add]);}
  }
  const edges=[...events.keys()].sort((a,b)=>a-b),active=new Set(),strips=[];
  let budget=Math.min(20000,work);
  for(let k=0;k<edges.length-1;k++){
   const x=edges[k];for(const [r,add] of events.get(x)){if(add)active.add(r);else active.delete(r);}
   const cost=active.size+1;budget-=cost;work-=cost;if(budget<0)break;
   const ar=[];for(const r of [...active].sort((a,b)=>a.b-b.b)){
    if(ar.length&&r.b<=ar[ar.length-1])ar[ar.length-1]=Math.max(ar[ar.length-1],r.t);else ar.push(r.b,r.t);
   }
   strips.push(ar);
  }
  if(strips.length)out.push({n:p.n,u:p.u,v:p.v,d:p.d,sign:p.sign,l,h,b,t,area:p.area,edges:edges.slice(0,strips.length+1),strips});
  if(work<=0)break;
 }
 return out;
}
export function planeField(){
 let planes=[],left=0;const eye=[0,0,0],front=[0,0,0],lo=[0,0,0],hi=[0,0,0];let near,far,hot=null;
 function begin(index,e,v,n,f){
  for(let i=0;i<3;i++){eye[i]=e[i];front[i]=v[i];}near=n+.04;far=f-.09;left=18000;hot=null;
  planes=index.map(p=>{const d=Math.abs(e[p.n]-p.d);const u=Math.max(0,p.l-e[p.u],e[p.u]-p.h),w=Math.max(0,p.b-e[p.v],e[p.v]-p.t);
   return [d>.08&&(!p.sign||p.sign===Math.sign(e[p.n]-p.d))?p.area*d/(1+d*d+u*u+w*w)**1.5:0,p];
  }).filter(r=>r[0]>.00002).sort((a,b)=>b[0]-a[0]).slice(0,96).map(r=>r[1]);
 }
 function test(p){
  const {n,u,v,d,edges,strips}=p,dist=d-eye[n],a=lo[n]-eye[n],b=hi[n]-eye[n];
  if(dist>0?a<=dist+.05:b>=dist-.05)return false;
  const q=dist/a,Q=dist/b;if(!Number.isFinite(q+Q)||q<=0||Q<=0||q>=1||Q>=1)return false;
  const x=lo[u]-eye[u],X=hi[u]-eye[u],y=lo[v]-eye[v],Y=hi[v]-eye[v];
  // Both ends of the perspective scale. Their axis ranges enclose the
  // projected convex hull at every intermediate depth.
  const l=eye[u]+Math.min(q*x,Q*x)-.025,h=eye[u]+Math.max(q*X,Q*X)+.025,
        bt=eye[v]+Math.min(q*y,Q*y)-.025,tp=eye[v]+Math.max(q*Y,Q*Y)+.025;
  if(l<edges[0]||h>edges[edges.length-1]||bt<p.b||tp>p.t)return false;
  const z0=dist*front[n]+Math.min((l-eye[u])*front[u],(h-eye[u])*front[u])+Math.min((bt-eye[v])*front[v],(tp-eye[v])*front[v]);
  const z1=dist*front[n]+Math.max((l-eye[u])*front[u],(h-eye[u])*front[u])+Math.max((bt-eye[v])*front[v],(tp-eye[v])*front[v]);
  if(!(z0>near&&z1<far))return false;
  let i=0,j=strips.length;while(i+1<j){const m=(i+j)>>1;if(edges[m]<=l)i=m;else j=m;}
  for(;i<strips.length&&edges[i]<h;i++){const s=strips[i];let ok=false;for(let k=0;k<s.length;k+=2){if(s[k]>bt)break;if(s[k+1]>=tp){ok=true;break;}}
   if(!ok||--left<0)return false;
  }return true;
 }
 function hides(b){
  if(left<=0)return false;b.min.toArray(lo);b.max.toArray(hi);
  if(hot&&test(hot))return true;
  for(const p of planes){if(--left<=0)return false;if(p!==hot&&test(p)){hot=p;return true;}}return false;
 }
 return {begin,hides};
}
