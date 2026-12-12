// This runs inside the index worker. A cut is valid over the entire
// neighbourhood of the camera, including changes to both position and yaw.
// No screen samples or depth buffer from the previous frame are reused.
export function motionVolume({center,radius,rise,rotation,planes,cover,near}){
 const [ex,ey,ez]=center;
 const clips=planes.map(([x,y,z])=>[x,y,z]);
 const pad=radius+rise+.025;
 // For each opaque rectangle inscribe a shadow that holds for every eye
 // in the box. A shadow edge is the line from the opposite extreme eye
 // through the rectangle edge. All its half spaces are linear.
 const shadows=[];
 for(const r of cover){
  const {n,u,v,d,l,h,b,t}=r;
  if(![d,l,h,b,t].every(Number.isFinite)||h-l<.3||t-b<.3)continue;
  const axis=i=>i===1?rise:radius;
  const s=Math.sign(center[n]-d),gap=Math.abs(center[n]-d);
  if(gap<=axis(n)+near*4+.12)continue;
  const edge=(i,side,a)=>{
   const q=a+side*.014;
   const delta=side*(q-center[i])+axis(i)+.015;
   return delta/(gap+(delta>0?-1:1)*(axis(n)+.015));
  };
  const x=edge(u,1,l),X=edge(u,-1,h),y=edge(v,1,b),Y=edge(v,-1,t);
  const weight=((h-l)*(t-b))/(gap*gap+3);
  shadows.push({n,u,v,d,l:l+.014,h:h-.014,b:b+.014,t:t-.014,s,x,X,y,Y,weight});
 }
 shadows.sort((a,b)=>b.weight-a.weight);

 // Use one vertex for the broad phase. Rays that never intersect an
 // opening's solid rectangle cannot be hidden by its inscribed shadow.
 const bins=new Map();
 const a=new Float64Array(9);
 const inside=(p,i)=>{
  const z=p.s*(p.d-a[i+p.n]);if(z<.10)return false;
  const u=a[i+p.u],v=a[i+p.v];
  return u>p.l+p.x*z&&u<p.h-p.X*z&&v>p.b+p.y*z&&v<p.t-p.Y*z;
 };
 // A coarse 3D grid is lazy. Only keep shadows overlapping each cell,
 // with the deepest coverage first. A missed opportunity just draws more.
 function candidates(x,y,z){
  const i=Math.floor(x/6),j=Math.floor(y/3),k=Math.floor(z/6);
  const key=i*1048576+j*1024+k;
  if(bins.has(key))return bins.get(key);
  const q=[],lo=[i*6,j*3,k*6],hi=[i*6+6,j*3+3,k*6+6];
  for(const p of shadows){
   const f=p.s*(p.d-lo[p.n]),g=p.s*(p.d-hi[p.n]);
   const mn=Math.max(0,Math.min(f,g)),mx=Math.max(f,g);
   if(mx<.1||hi[p.u]<p.l+p.x*(p.x>0?mn:mx)||lo[p.u]>p.h-p.X*(p.X>0?mn:mx)||
      hi[p.v]<p.b+p.y*(p.y>0?mn:mx)||lo[p.v]>p.t-p.Y*(p.Y>0?mn:mx))continue;
   q.push(p);if(q.length>=10)break;
  }
  if(bins.size<60000)bins.set(key,q);
  return q;
 }
 let fine=false;
 function hide(side){
  const x=a[0]-ex,y=a[1]-ey,z=a[2]-ez;
  const u=a[3]-ex,v=a[4]-ey,w=a[5]-ez;
  const A=a[6]-ex,B=a[7]-ey,C=a[8]-ez;
  const dist=Math.sqrt(Math.max(x*x+y*y+z*z,u*u+v*v+w*w,A*A+B*B+C*C));
  const margin=pad+dist*rotation;
  for(let i=0;i<clips.length;i++){
   const p=clips[i],l=p[0],m=p[1],n=p[2];
   if(l*x+m*y+n*z < -margin&&l*u+m*v+n*w < -margin&&l*A+m*B+n*C < -margin)return true;
  }
  {
   const ab=u-x,ac=v-y,ad=w-z,ef=A-x,eg=B-y,eh=C-z;
   const nx=ac*eh-ad*eg,ny=ad*ef-ab*eh,nz=ab*eg-ac*ef;
   const det=(nx*x+ny*y+nz*z)*(side===0?1:-1);
   const extent=Math.abs(ab)+Math.abs(ac)+Math.abs(ad)+Math.abs(ef)+Math.abs(eg)+Math.abs(eh);
   const error=(extent+.002)*(.00075+dist*.000009)*dist;
   if(side!==2&&det>(Math.abs(nx)+Math.abs(nz))*radius+Math.abs(ny)*rise+error)return true;
   fine=dist>9&&Math.abs(det)<dist*dist*dist*.0000011&&extent<.021*dist;
  }
  const list=candidates(a[0],a[1],a[2]);
  for(let i=0;i<list.length;i++){
   const p=list[i];
   if(inside(p,0)&&inside(p,3)&&inside(p,6))return true;
  }
  return false;
 }
 return {a,hide,get fine(){return fine;}};
}
