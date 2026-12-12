import {Matrix4} from 'three';
// The worker groups contiguous triangles into small world-space boxes.
// Reject a block only if its projected interval misses this camera or
// every cell it can touch has a closer opaque surface in this frame.
export function motionClip({data,W,H}){
 function hidden(a,i,v){
  const x=a[i],y=a[i+1],z=a[i+2],X=a[i+3],Y=a[i+4],Z=a[i+5];
  if(!Number.isFinite(x))return false;
  const w=v[3]*x+v[7]*y+v[11]*z+v[15],dw=Math.abs(v[3])*X+Math.abs(v[7])*Y+Math.abs(v[11])*Z;
  const far=w+dw,near=w-dw;
  if(far<-.03)return true;
  if(!(near>.08))return false;
  const u=v[0]*x+v[4]*y+v[8]*z+v[12],du=Math.abs(v[0])*X+Math.abs(v[4])*Y+Math.abs(v[8])*Z;
  const t=v[1]*x+v[5]*y+v[9]*z+v[13],dt=Math.abs(v[1])*X+Math.abs(v[5])*Y+Math.abs(v[9])*Z;
  if(Math.abs(u)-du>far+.005||Math.abs(t)-dt>far+.005)return true;
  const l=Math.max(0,Math.floor((1+(u-du)/(u<du?near:far))*W*.5-.03));
  const b=Math.max(0,Math.floor((1+(t-dt)/(t<dt?near:far))*H*.5-.03));
  const depth=near-.065;
  if(!(data[b*W+l]<depth))return false;
  const r=Math.min(W,Math.ceil((1+(u+du)/(u> -du?near:far))*W*.5+.03));
  const h=Math.min(H,Math.ceil((1+(t+dt)/(t> -dt?near:far))*H*.5+.03));
  if((h-b)*(r-l)>1800||!(data[(h-1)*W+r-1]<depth))return false;
  for(let j=b;j<h;j++)for(let k=l;k<r;k++)if(!(data[j*W+k]<depth))return false;
  return true;
 }
 const mat=new Matrix4(),world=new Matrix4();
 return trim;
 function trim(q,k,off,n,vp){
  if(n<72)return n;
  const a=q.boxes,src=q.original,flags=q.visibleBlocks,index=q.packet.index;
  const base=q.obj.isBatchedMesh?q.g.index.count:q.base||0;
  const start=off+base,end=off+n,first=Math.floor(off/36),last=Math.ceil(end/36);
  const p=q.fine&&q.p.array;
  const v=p&&mat.multiplyMatrices(vp,world.fromArray(q.rows,k*19+3)).elements;
  let dirty=false,count=n;
  for(let i=first;i<last;i++){
   let drop=0;
   if(hidden(a,i*6,vp.elements)){
    count-=Math.min(end,i*36+36)-Math.max(off,i*36);drop=4095;
   }else if(p&&q.fine[i]){
    let mask=q.fine[i];
    while(mask){
     const bit=mask&-mask,j=i*36+(31-Math.clz32(bit))*3;
     if(j>=off&&j<end&&misses(src[j]*3,src[j+1]*3,src[j+2]*3,p,v,q.width*.5,q.height*.5,q.order)){
      drop|=bit;count-=3;
     }
     mask-=bit;
    }
   }
   if(flags[i+k]!==drop){flags[i+k]=drop;dirty=true;}
  }
  if(dirty&&count){
   let dst=start;
   const out=index.array;
   for(let i=first;i<last;){
    const mask=flags[i+k],begin=Math.max(off,i*36);
    if(mask){
     const stop=Math.min(end,i*36+36);
     if(mask!==4095){
      const at=i*36;
      let live=~mask&(4095<<((begin-at)/3))&(4095>>>((at+36-stop)/3));
      while(live){
       const j=at+3*(31-Math.clz32(live&-live));
       out[dst++]=src[j];out[dst++]=src[j+1];out[dst++]=src[j+2];
       live&=live-1;
      }
     }
     i++;continue;
    }
    while(++i<last&&!flags[i+k]){}
    const stop=Math.min(end,i*36);
    if(stop-begin>144){out.set(src.subarray(begin,stop),dst);dst+=stop-begin;}
    else for(let j=begin;j<stop;j++)out[dst++]=src[j];
   }
   index.addUpdateRange(start,count);index.needsUpdate=true;
  }
  return count;
 };
}
// Only attempt subpixel rejection on calibrated 4x MSAA targets. The
// worker's small-triangle flag is a scheduling hint. Recheck coverage
// for the exact target dimensions, projection and transform on this frame.
const offsets=[.375,.875,.125,.625];
function misses(a,b,c,p,v,sx,sy,order){
 const x=p[a],y=p[a+1],z=p[a+2],X=p[b],Y=p[b+1],Z=p[b+2],A=p[c],B=p[c+1],C=p[c+2];
 const q=x*v[3]+y*v[7]+z*v[11]+v[15],r=X*v[3]+Y*v[7]+Z*v[11]+v[15],t=A*v[3]+B*v[7]+C*v[11]+v[15];
 const depth=Math.min(q,r,t);
 if(!(depth>2))return false;
 const l=(1+(x*v[0]+y*v[4]+z*v[8]+v[12])/q)*sx,h=(1+(x*v[1]+y*v[5]+z*v[9]+v[13])/q)*sy;
 const L=(1+(X*v[0]+Y*v[4]+Z*v[8]+v[12])/r)*sx,H=(1+(X*v[1]+Y*v[5]+Z*v[9]+v[13])/r)*sy;
 const u=(1+(A*v[0]+B*v[4]+C*v[8]+v[12])/t)*sx,w=(1+(A*v[1]+B*v[5]+C*v[9]+v[13])/t)*sy;
 const pad=.029+Math.max(sx/800,sy/450)*1.35/depth;
 const left=Math.min(l,L,u)-pad,right=Math.max(l,L,u)+pad,bot=Math.min(h,H,w)-pad,top=Math.max(h,H,w)+pad;
 if(!(right-left<10&&top-bot<10))return false;
 const dx=L-l,dy=H-h,ex=u-L,ey=w-H,fx=l-u,fy=h-w;
 const s=dx*ey>dy*ex?1:-1;
 const pa=-pad*(Math.abs(dx)+Math.abs(dy)),pb=-pad*(Math.abs(ex)+Math.abs(ey)),pc=-pad*(Math.abs(fx)+Math.abs(fy));
 for(let j=Math.ceil(bot*4-.5);j<=top*4-.5;j++){
  const y=(j+.5)*.25,f=offsets[(order===1?j:3-j)&3];
  for(let k=Math.ceil(left-f)+f;k<=right;k++){
   if(s*(dx*(y-h)-dy*(k-l))>=pa&&s*(ex*(y-H)-ey*(k-L))>=pb&&s*(fx*(y-w)-fy*(k-u))>=pc)return false;
  }
 }
 return true;
}
