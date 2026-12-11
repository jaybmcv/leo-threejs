// A triangle soup can form one floor with genuine holes. Normalize winding,
// cancel exactly matching shared edges, and keep ALL remaining edges. Winding
// equals the number of covering source polygons even if parts overlap. A
// connected rectangle clear of every boundary has constant winding throughout.
export function packContours(owners){
 const data=[];
 for(const [faces,ranges,side] of owners)for(const r of faces){
  if(r.joined||r.tag253&&!r.rec?.mat?.onBeforeCompile?.solidPlateWitness||!ranges.some(([l,h])=>r.i>=l&&r.i+(r.count??6)<=h))continue;
  const s=side===2?0:side===0?r.sign:-r.sign,pts=r.original2D||[r.l,r.b,r.h,r.b,r.h,r.t,r.l,r.t];
  if(pts.every(Number.isFinite))data.push(r.n,r.d,s,pts.length,...pts);
 }return new Float64Array(data);
}
export function compileContours(data){
 const groups=new Map(),out=[];for(let i=0;i<data.length;){
  const n=data[i++],d=data[i++],sign=data[i++],count=data[i++],end=i+count,key=n+'/'+d+'/'+sign;
  let p=groups.get(key);if(!p)groups.set(key,p={n,d,sign,u:(n+1)%3,v:(n+2)%3,em:new Map(),area:0,b:Infinity,t:-Infinity,l:Infinity,h:-Infinity});
  let twice=0;for(let j=i,k=end-2;j<end;k=j,j+=2)twice+=data[k]*data[j+1]-data[j]*data[k+1];
  if(!Number.isFinite(twice)||Math.abs(twice)<.001){i=end;continue;}
  p.area+=Math.abs(twice)*.5;
  for(let j=i,k=end-2;j<end;k=j,j+=2){
   const x=data[k],y=data[k+1],X=data[j],Y=data[j+1];if(x===X&&y===Y)continue;
   const positive=x<X||x===X&&y<Y,ax=positive?x:X,ay=positive?y:Y,bx=positive?X:x,by=positive?Y:y;
   const id=ax+'/'+ay+'/'+bx+'/'+by;let e=p.em.get(id);if(!e)p.em.set(id,e=[ax,ay,bx,by,0]);
   e[4]+=(positive?1:-1)*Math.sign(twice);
   p.b=Math.min(p.b,y);p.t=Math.max(p.t,y);p.l=Math.min(p.l,x);p.h=Math.max(p.h,x);
  }i=end;
 }
 for(const q of groups.values()){
  const {em,...p}=q,bins=new Map();let count=0,tooWide=false;
  for(const e of em.values())if(e[4]){count++;const b=Math.floor(Math.min(e[1],e[3])/6),t=Math.floor(Math.max(e[1],e[3])/6);
   if(t-b>1000){tooWide=true;break;}
   for(let j=b;j<=t;j++){let s=bins.get(j);if(!s)bins.set(j,s=[]);s.push(e);}
  }if(!tooWide&&count){p.bins=bins;out.push(p);}
 }return out;
}
export function contourCovers(p,l,h,b,t){
 if(l<=p.l||h>=p.h||b<=p.b||t>=p.t)return false;
 const low=Math.floor(b/6),high=Math.floor(t/6);if(high-low>100)return false;
 let winding=0,w=0;const cx=(l+h)/2,cy=(b+t)/2;
 for(let j=low;j<=high;j++){
  const bin=p.bins.get(j);if(!bin)continue;
  for(const e of bin){
   if(++w>24000)return false;
   const [x,y,X,Y,m]=e;if(Math.max(y,Y)<b||Math.min(y,Y)>t)continue;
   if(Math.max(x,X)>=l&&Math.min(x,X)<=h){
    // Bounding boxes may overlap while the whole rectangle is on one side
    // of the edge. A touched or numerically ambiguous edge always draws.
    const dx=X-x,dy=Y-y,a=dx*(b-y)-dy*(l-x),c=dx*(t-y)-dy*(h-x),q=dx*(t-y)-dy*(l-x),s=dx*(b-y)-dy*(h-x);
    if(Math.min(a,c,q,s)<=1e-7&&Math.max(a,c,q,s)>=-1e-7)return false;
   }
   if(j===Math.floor(cy/6)&&(y<=cy&&cy<Y||Y<=cy&&cy<y)){
    const xi=x+(cy-y)*(X-x)/(Y-y);
    if(xi>cx)winding+=(Y>y?1:-1)*m;
   }
  }
 }return winding>0;
}
