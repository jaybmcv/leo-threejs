// The four corners of a projected box are insufficient at oblique angles.
// A convex triangle contains the whole projection only if all eight real box
// corners land on its inset side of every edge, beyond the camera near plane.
export function insetFace(x,y){
 const length=(a,b)=>Math.hypot(x[a]-x[b],y[a]-y[b]);
 const A=length(1,2),B=length(2,0),C=length(0,1),p=A+B+C;
 const det=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0]);
 const f=1-.035*p/Math.abs(det);if(!(f>0))return null;
 const u=(A*x[0]+B*x[1]+C*x[2])/p,v=(A*y[0]+B*y[1]+C*y[2])/p;
 const verts=[];for(let i=0;i<3;i++)verts.push(u+(x[i]-u)*f,v+(y[i]-v)*f);
 const edges=[];for(let i=0;i<3;i++){let j=(i+1)%3,dx=verts[2*j]-verts[2*i],dy=verts[2*j+1]-verts[2*i+1],s=Math.sign(det);
  edges.push(-dy*s,dx*s,(dy*verts[2*i]-dx*verts[2*i+1])*s);}
 return {verts,edges};
}
export function faceCovers(r,lo,hi,e,front,near){
 const d=r.d-e[r.n],a=d>0?lo[r.n]:hi[r.n];if(d>0?a<=r.d+.055:a>=r.d-.055)return false;
 const edges=r.face.edges;for(let k=0;k<8;k++){const v=(k&1?hi:lo)[r.u]-e[r.u],w=(k&2?hi:lo)[r.v]-e[r.v],z=(k&4?hi:lo)[r.n]-e[r.n],s=d/z;
  if(!(s>0&&s<1&&(front[r.u]*v+front[r.v]*w+front[r.n]*z)*s>near+.03))return false;
  const u=e[r.u]+v*s,t=e[r.v]+w*s;for(let j=0;j<9;j+=3)if(edges[j]*u+edges[j+1]*t+edges[j+2]<=0)return false;}
 return true;
}
