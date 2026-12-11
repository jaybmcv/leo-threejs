// Depth made only from persistent, validated opaque faces. Each texel certifies
// the entire cone of directions through that texel from *every* eye within
// reach of the reference eye. A moving camera can use a partially built field.
// A hole, stale range, camera outside its envelope, or unfinished cell draws.
import {Matrix4,Vector3} from 'three';
const W=144,H=88,reach=.28,near=1.1;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function movingDepthField(){
 const depth=new Float32Array(W*H),basis=new Matrix4(),origin=new Vector3(),forward=new Vector3(),at=new Vector3(),look=new Vector3(),p=new Vector3();
 const poly=[],edge=[];let work=[],cursor=0,signature='',px=1,py=1,valid=false,scans=0,step=0;
 function point(r,i){
  const n=r.n,u=r.u,v=r.v,xy=r.face?.verts;
  p.setComponent(n,r.d);p.setComponent(u,xy?xy[2*i]:(i===1||i===2?r.h:r.l));p.setComponent(v,xy?xy[2*i+1]:(i>=2?r.t:r.b));
  p.applyMatrix4(basis);return [p.x,p.y,-p.z];
 }
 function raster(r){
  const n=r.face?3:4;poly.length=edge.length=0;
  for(let i=0;i<n;i++)poly.push(point(r,i));
  const [a,b,c]=poly,ab=b.map((v,i)=>v-a[i]),ac=c.map((v,i)=>v-a[i]);
  let nx=ab[1]*ac[2]-ab[2]*ac[1],ny=ab[2]*ac[0]-ab[0]*ac[2],nz=ab[0]*ac[1]-ab[1]*ac[0];const area=Math.hypot(nx,ny,nz);if(!(area>.01))return;
  nx/=area;ny/=area;nz/=area;let d=nx*a[0]+ny*a[1]+nz*a[2];const sign=Math.sign(d);if(Math.abs(d)<=reach+.03)return;
  nx*=sign;ny*=sign;nz*=sign;d*=sign;
  let l=0,h=W,bm=0,t=H;if(poly.every(q=>q[2]>.1)){
   const xs=poly.map(q=>(q[0]/q[2]/px+1)*W/2),ys=poly.map(q=>(q[1]/q[2]/py+1)*H/2);
   l=clamp(Math.floor(Math.min(...xs)),0,W);h=clamp(Math.ceil(Math.max(...xs)),0,W);bm=clamp(Math.floor(Math.min(...ys)),0,H);t=clamp(Math.ceil(Math.max(...ys)),0,H);
  }else if(poly.every(q=>q[2]<near-reach))return;
  if(h<=l||t<=bm)return;
  const len=Math.hypot(px,py,1);
  for(let i=0;i<n;i++){const a=poly[i],b=poly[(i+1)%n];
   let x=(a[1]*b[2]-a[2]*b[1])*sign,y=(a[2]*b[0]-a[0]*b[2])*sign,z=(a[0]*b[1]-a[1]*b[0])*sign;
   const loss=(reach+.012)*Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])*len+.00005;
   const A=x*2*px/W,B=y*2*py/H,C=z-x*px-y*py-loss+Math.min(0,A)+Math.min(0,B);
   edge.push([A,B,C]);
  }
  const A=nx*2*px/W,B=ny*2*py/H,C=nz-nx*px-ny*py,front=C+Math.max(0,A)+Math.max(0,B),back=C+Math.min(0,A)+Math.min(0,B);
  for(let j=bm;j<t;j++){
   let start=l,end=h;
   for(const [a,b,c] of edge){const q=b*j+c;if(a>1e-12)start=Math.max(start,Math.floor(-q/a)+1);else if(a< -1e-12)end=Math.min(end,Math.ceil(-q/a));else if(q<=0){end=start;break;}}
   for(let i=start;i<end;i++){const k=i+j*W,u=A*i+B*j,f=u+front,b=u+back;if(b<=1e-8||(d-reach)/f<near)continue;
    const max=(d+reach)/b+.09;if(max<depth[k])depth[k]=max;}
  }
 }
 function begin(cam,owners,key){
  const P=cam.projectionMatrix.elements;
  if(!cam.isPerspectiveCamera||cam.view?.enabled||P[8]||P[9]||P[1]||P[4]||cam.near>.15||cam.far<50){valid=false;return;}
  cam.getWorldPosition(at);cam.getWorldDirection(look);
  if(!valid||key!==signature||origin.distanceToSquared(at)>reach*reach||look.dot(forward)<.94||step!==P[0]/P[5]){
   valid=true;signature=key;step=P[0]/P[5];origin.copy(at);forward.copy(look);basis.copy(cam.matrixWorldInverse);px=1.4/P[0];py=1.4/P[5];
   depth.fill(Infinity);cursor=0;work=[];scans=0;
   const E=origin.toArray(),F=forward.toArray();
   for(const [faces,ranges,side] of owners){for(const r of faces){
    if(r.face&&!r.face.verts||!ranges.some(([a,b])=>a<=r.i&&b>=r.i+(r.count??6)))continue;
    const axis=r.n,dist=E[axis]-r.d;if(Math.abs(dist)<reach+.04||side!==2&&((side===0)!==(r.sign*dist>0)))continue;
    const cc=[0,0,0];cc[r.n]=r.d;cc[r.u]=(r.l+r.h)*.5;cc[r.v]=(r.b+r.t)*.5;
    const x=cc[0]-E[0],y=cc[1]-E[1],z=cc[2]-E[2],s=(r.h-r.l)*(r.t-r.b),D=x*x+y*y+z*z+1;
    if(x*F[0]+y*F[1]+z*F[2]<-Math.hypot(r.h-r.l,r.t-r.b))continue;
    work.push([s*Math.abs(dist)/(D*Math.sqrt(D)),r]);
   }}
   work.sort((a,b)=>b[0]-a[0]);
  }
  const until=performance.now()+.85;while(cursor<work.length){raster(work[cursor++][1]);scans++;if((scans&15)===0&&performance.now()>until)break;}
 }
 function hides(box,camNear){
  if(!valid||!scans)return false;
  const lo=box.min,hi=box.max,M=basis.elements;let l=W,r=0,b=H,t=0,front=Infinity;
  // For any moving eye E, the target direction is in the projection of the
  // target translated by -(E-origin). The axis-aligned cube contains that ball.
  for(let i=0;i<8;i++){const x=i&1?hi.x+reach:lo.x-reach,y=i&2?hi.y+reach:lo.y-reach,z=i&4?hi.z+reach:lo.z-reach;
   const w=-(M[2]*x+M[6]*y+M[10]*z+M[14]);if(w<=near)return false;
   const u=((M[0]*x+M[4]*y+M[8]*z+M[12])/w/px+1)*W/2,v=((M[1]*x+M[5]*y+M[9]*z+M[13])/w/py+1)*H/2;
   l=Math.min(l,u);r=Math.max(r,u);b=Math.min(b,v);t=Math.max(t,v);front=Math.min(front,w);}
  if(l<=0||b<=0||r>=W||t>=H||!(front>near))return false;
  for(let y=Math.floor(b-.00001);y<Math.ceil(t+.00001);y++)for(let x=Math.floor(l-.00001);x<Math.ceil(r+.00001);x++)if(!(depth[y*W+x]<front-.06))return false;
  return true;
 }
 return {begin,hides};
}
