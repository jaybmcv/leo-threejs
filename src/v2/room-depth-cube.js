import {coveredByOwners} from './owner-depth-blocks.js';
// All six faces describe rays from ANY eye in a closed world-space cell.
// A texel is finite only when a real opaque plane covers its whole angular
// interval, including the parallax across that cell. Holes remain infinity.
export function makeRoomCube(eye,planes,contains,size=48,provenance=false,limit=280000,secondary=false){
 const depth=new Float32Array(6*size*size);depth.fill(Infinity);const owner=provenance?new Int32Array(depth.length).fill(-1):null;const scale=1.32,step=2*scale/size,near=.65,far=380;
 const rearDepth=secondary&&owner?new Float32Array(depth.length).fill(Infinity):null,rearOwner=rearDepth?new Int32Array(depth.length).fill(-1):null;
 function covered(p,l,h,b,t){
  if(l<p.l||h>p.h||b<p.b||t>p.t)return false;
  if(p.bins)return contains(p,l,h,b,t);
  const {edges,strips}=p;let k=0,end=strips.length;while(k+1<end){const m=k+end>>1;if(edges[m]<=l)k=m;else end=m;}
  for(;k<strips.length&&edges[k]<h;k++){const s=strips[k];let ok=false;for(let j=0;j<s.length;j+=2){if(s[j]>b)break;if(s[j+1]>=t){ok=true;break;}}if(!ok)return false;}return true;
 }
 let visits=0;
 for(const p of planes){
  const {n,u,v,d}=p,minD=d-eye[n+3],maxD=d-eye[n];if(minD<=.04&&maxD>=-.04||p.sign&&(p.sign>0?maxD>=0:minD<=0))continue;
  const low=[],high=[];low[n]=high[n]=d;low[u]=p.l;high[u]=p.h;low[v]=p.b;high[v]=p.t;
  for(let f=0;f<6;f++){const a=f>>1,s=f%2?1:-1,U=(a+1)%3,V=(a+2)%3,ma=s>0?high[a]-eye[a]:eye[a+3]-low[a],mi=s>0?low[a]-eye[a+3]:eye[a]-high[a];
   if(ma<=near||mi>=far)continue;
   const lower=Math.max(near,mi);
   function project(k){const lo=low[k]-eye[k+3],hi=high[k]-eye[k];return [Math.min(lo/lower,lo/ma),Math.max(hi/lower,hi/ma)];}
   const [ul,uh]=project(U),[vl,vh]=project(V),x0=Math.max(0,Math.floor((ul+scale)/step)),x1=Math.min(size,Math.ceil((uh+scale)/step)),y0=Math.max(0,Math.floor((vl+scale)/step)),y1=Math.min(size,Math.ceil((vh+scale)/step));
   // Try blocks before their individual texels, especially for long opaque floors.
   const dl=[0,0,0],dh=[0,0,0];dl[a]=dh[a]=s;const pix=(x,y)=>f*size*size+y*size+x;
   function stamp(l,r,b,t){
    if(++visits>limit)return;dl[U]=l*step-scale-1e-8;dh[U]=r*step-scale+1e-8;dl[V]=b*step-scale-1e-8;dh[V]=t*step-scale+1e-8;
    const A=dl[n],B=dh[n];if(minD>0&&B<=0||maxD<0&&A>=0)return;
    let Z=Infinity;
    if((A>1e-8||B< -1e-8)){
     const x=minD/A,y=minD/B,X=maxD/A,Y=maxD/B,min=Math.min(x,y,X,Y),max=Math.max(x,y,X,Y);
     if(max<near||min>far)return;
     if(min>near&&max<far){
      const lo=k=>eye[k]+Math.min(dl[k]*min,dl[k]*max)-.03,hi=k=>eye[k+3]+Math.max(dh[k]*min,dh[k]*max)+.03;
      const L=lo(u),H=hi(u),bb=lo(v),tt=hi(v);if(H<p.l||L>p.h||tt<p.b||bb>p.t)return;
      if(covered(p,L,H,bb,tt))Z=max+.035;
     }
    }
    if(Number.isFinite(Z)){for(let j=b;j<t;j++)for(let i=l,k=pix(l,j);i<r;i++,k++){if(Z<depth[k]){if(rearDepth&&owner[k]!==p.owner){rearDepth[k]=depth[k];rearOwner[k]=owner[k];}depth[k]=Z;if(owner)owner[k]=p.owner;}else if(rearDepth&&owner[k]!==p.owner&&Z<rearDepth[k]){rearDepth[k]=Z;rearOwner[k]=p.owner;}}return;}
    if(r-l<=1&&t-b<=1)return;
    if(r-l>=t-b){const m=l+r>>1;stamp(l,m,b,t);stamp(m,r,b,t);}else{const m=b+t>>1;stamp(l,r,b,m);stamp(l,r,m,t);}
   }
   if(x1>x0&&y1>y0)stamp(x0,x1,y0,y1);
  }
  if(visits>limit)break;
 }
 return {size,scale,depth,owner,rearDepth,rearOwner};
}
export function roomCubeHides(c,eye,b,nearCorner,far,tileOk=null,byOwner=false){
 if(!c||!(nearCorner<.60)||!(far>nearCorner))return false;
 const {size,scale,depth}=c;
 const l=[b.min.x-eye[0],b.min.y-eye[1],b.min.z-eye[2]],h=[b.max.x-eye[0],b.max.y-eye[1],b.max.z-eye[2]];
 for(let a=0;a<3;a++){if(l[a]<=0&&h[a]>=0)continue;
  const pos=l[a]>0,front=pos?l[a]:-h[a],back=pos?h[a]:-l[a];if(front<=.65)continue;
  const u=(a+1)%3,v=(a+2)%3,sc=size/(2*scale),L=Math.floor((Math.min(l[u]/front,l[u]/back)+scale)*sc-.002),R=Math.ceil((Math.max(h[u]/front,h[u]/back)+scale)*sc+.002),B=Math.floor((Math.min(l[v]/front,l[v]/back)+scale)*sc-.002),T=Math.ceil((Math.max(h[v]/front,h[v]/back)+scale)*sc+.002);
  if(L<0||B<0||R>size||T>size||L>=R||B>=T)continue;
  let ok=true;const off=(a*2+(pos?1:0))*size*size,z=front-.06;
  if(byOwner&&tileOk&&c.owner){if(coveredByOwners(c,off,L,R,B,T,z,tileOk))return true;continue;}
  outer:for(let j=B;j<T;j++){for(let x=L,i=off+j*size+L;x<R;x++,i++)if(!(depth[i]<z)||tileOk&&!tileOk(i)){ok=false;break outer;}}
  if(ok)return true;
 }return false;
}
