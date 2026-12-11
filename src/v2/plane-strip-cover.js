// Exact cross sections through native opaque walls. A receiver must be on the
// far side of the plane. Its entire projected footprint must be covered by
// live, correctly sided rectangles, including every junction it crosses.
export function planeStripCover(rectangles){
 const groups=new Map();
 for(const [owner,n,d,sign,l,h,b,t] of rectangles){
  const key=n+'/'+d;let p=groups.get(key);if(!p)groups.set(key,p={n,d,l:Infinity,h:-Infinity,b:Infinity,t:-Infinity,raw:[],area:0});
  p.l=Math.min(p.l,l);p.h=Math.max(p.h,h);p.b=Math.min(p.b,b);p.t=Math.max(p.t,t);p.raw.push({owner,sign,l,h,b,t});p.area+=(h-l)*(t-b);
 }
 const planes=[];let allocations=0;
 for(const p of [...groups.values()].sort((a,b)=>b.area-a.area)){
  if(planes.length>=84||p.raw.length<1||p.raw.length>1800)continue;
  const edges=[...new Set(p.raw.flatMap(r=>[r.l,r.h]))].sort((a,b)=>a-b),cols=[];
  if(edges.length*p.raw.length>500000)continue;
  let cost=0;for(let i=1;i<edges.length;i++){
   const x=edges[i-1],end=edges[i],r=p.raw.filter(q=>q.l<=x&&q.h>=end).sort((a,b)=>a.b-b.b||b.t-a.t);cols.push(r);cost+=r.length;
  }
  if(allocations+cost>120000)continue;
  allocations+=cost;planes.push({...p,edges,cols,u:(p.n+1)%3,v:(p.n+2)%3});
 }
 const eye=[0,0,0];let ordered=[],previous=[Infinity,Infinity,Infinity];const end=k=>k<3?k+3:k;
 const lowerColumn=(v,x)=>{let l=0,h=v.length-1;while(l<h){const i=l+h+1>>1;if(v[i]<=x)l=i;else h=i-1;}return l;};
 return {begin(pos){for(let k=0;k<3;k++)eye[k]=pos[k];
  if(previous.every((v,k)=>Math.abs(v-eye[k])<.75))return;previous=eye.slice();
  for(const p of planes){const a=Math.abs(p.d-eye[p.n]),x=Math.max(0,p.l-eye[p.u],eye[p.u]-p.h),y=Math.max(0,p.b-eye[p.v],eye[p.v]-p.t);p.score=Math.min(p.area,40000)*(a+.01)/(1+a*a+x*x+y*y)**1.5;}
  ordered=planes.slice().sort((a,b)=>b.score-a.score);
 },hides(box,near,far,ok,work){
  if(!(near<.60&&far>near)||!box.every(Number.isFinite))return false;
  for(const p of ordered){
   if(--work.planes<0)return false;const {n,d,u,v}=p,D=d-eye[n],sg=Math.sign(D);
   if(Math.abs(D)<=.66||!sg||sg>0&&box[n]<d+.075||sg<0&&box[n+3]>d-.075)continue;
   const a=D/(box[n]-eye[n]),b=D/(box[n+3]-eye[n]);
   if(!(a>0&&a<1&&b>0&&b<1))continue;
   const low=k=>{const q=box[k]-eye[k];return eye[k]+Math.min(q*a,q*b)-.035;},high=k=>{const q=box[end(k)]-eye[k];return eye[k]+Math.max(q*a,q*b)+.035;};
   const L=low(u),H=high(u),B=low(v),T=high(v);if(L<p.l||H>p.h||B<p.b||T>p.t)continue;
   // Reject planes whose witness might lie beyond the far clip. Radial
   // distance is an upper bound for camera-space far depth in every heading.
   if(Math.hypot(D,Math.max(Math.abs(L-eye[u]),Math.abs(H-eye[u])),Math.max(Math.abs(B-eye[v]),Math.abs(T-eye[v])))>=far-.08)continue;
   let whole=true;for(let i=lowerColumn(p.edges,L);i<p.cols.length&&p.edges[i]<H;i++){
    let y=B;for(const r of p.cols[i]){if(--work.rects<0)return false;if(r.b>y)break;if(r.t<=y||r.sign&&r.sign!==-sg||!ok(r.owner))continue;
     y=r.t;if(y>=T)break;}
    if(y<T){whole=false;break;}
   }if(whole)return true;
  }return false;
 }};
}
