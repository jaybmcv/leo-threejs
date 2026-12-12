import {edgeCoverage} from './deck-edge-coverage.js';
// Conservative screen coverage from rectangles actually submitted as solid this pass.
// Each cell must be wholly inside one rectangle. Its value is the farthest possible
// depth there. Gaps, glass, and polygons crossing the far clip plane prove nothing.
export function upperDepthCells(precise=false,W=80,H=48){
 const edges=precise?edgeCoverage(W,H):null;
 const depth=new Float32Array(W*H),A=new Float64Array(28),B=new Float64Array(28),S=new Float64Array(28);
 let v,near,far,marked=0;
 // A broad screen rectangle used to scan the same pixels for every
 // descendant of a visible mesh. A max-depth tile is a conservative
 // proof for its entire footprint. An uncovered pixel stays at infinity.
 const levels=[];
 if(!precise&&W>=256){
  for(let step=2;step<=128;step*=2)
   levels.push({w:Math.ceil(W/step),h:Math.ceil(H/step),data:new Float32Array(Math.ceil(W/step)*Math.ceil(H/step))});
 }
 let built=-1;
 function build(){
  let src=depth,w=W,h=H;
  for(const dst of levels){
   const data=dst.data;
   for(let y=0;y<h;y+=2){
    const row=w*y,last=Math.min(y+1,h-1)*w;
    let k=(y>>1)*dst.w;
    for(let x=0;x<w;x+=2){
     const r=Math.min(x+1,w-1);
     data[k++]=Math.max(src[row+x],src[row+r],src[last+x],src[last+r]);
    }
   }
   src=data;w=dst.w;h=dst.h;
  }
  built=marked;
 }
 function begin(m,n,f){edges?.begin();v=m.elements;near=n+.03;far=f;depth.fill(Infinity);marked=0;built=-1;}
 function add(r){
  const world=[0,0,0];if(!r.xyz)world[r.n]=r.d;
  const sides=r.xyz||r.face?3:4;for(let j=0;j<sides;j++){if(r.xyz){world[0]=r.xyz[3*j];world[1]=r.xyz[3*j+1];world[2]=r.xyz[3*j+2];}else{world[r.u]=r.face?r.face.verts[2*j]:(j===1||j===2)?r.h-.025:r.l+.025;world[r.v]=r.face?r.face.verts[2*j+1]:j>=2?r.t-.025:r.b+.025;}
   const [x,y,z]=world,k=j*3;A[k]=v[0]*x+v[4]*y+v[8]*z+v[12];A[k+1]=v[1]*x+v[5]*y+v[9]*z+v[13];A[k+2]=v[3]*x+v[7]*y+v[11]*z+v[15];if(A[k+2]>far-.1)return;
  }
  let n=0;for(let i=0,j=(sides-1)*3;i<sides*3;j=i,i+=3){const w=A[i+2],p=A[j+2];if((w>=near)!==(p>=near)){const f=(near-p)/(w-p);B[n++]=A[j]+f*(A[i]-A[j]);B[n++]=A[j+1]+f*(A[i+1]-A[j+1]);B[n++]=near;}if(w>=near){B[n++]=A[i];B[n++]=A[i+1];B[n++]=w;}}
  if(n<9)return;
  let low=H,high=0,left=W,right=0;for(let j=0;j<n;j+=3){const w=1/B[j+2];S[j]=(B[j]*w+1)*W/2;S[j+1]=(B[j+1]*w+1)*H/2;S[j+2]=w;low=Math.min(low,S[j+1]);high=Math.max(high,S[j+1]);left=Math.min(left,S[j]);right=Math.max(right,S[j]);}
  const y0=Math.max(0,Math.ceil(low+.0001)),y1=Math.min(H,Math.floor(high-.0001));if(!edges&&(y0>=y1||Math.max(0,Math.ceil(left+.0001))>=Math.min(W,Math.floor(right-.0001))))return;
  const x=S[0],y=S[1],w=S[2];let dx,dy;
  for(let k=3;k+3<n;k+=3){const x1=S[k]-x,y1=S[k+1]-y,x2=S[k+3]-x,y2=S[k+4]-y,det=x1*y2-y1*x2;if(Math.abs(det)<1e-6)continue;dx=((S[k+2]-w)*y2-(S[k+5]-w)*y1)/det;dy=(x1*(S[k+5]-w)-x2*(S[k+2]-w))/det;break;}
  if(!Number.isFinite(dx+dy))return;
  edges?.add(S,n,dx,dy,w-dx*x-dy*y,left,right,low,high);const bias=w-dx*x-dy*y+Math.min(0,dx)+Math.min(0,dy);let lastL,lastR;
  for(let row=y0;row<=y1;row++){let l=Infinity,h=-Infinity;for(let i=0,j=n-3;i<n;j=i,i+=3){const a=S[i+1],b=S[j+1];if(a===b||row<Math.min(a,b)||row>Math.max(a,b))continue;const q=S[i]+(row-a)*(S[j]-S[i])/(b-a);l=Math.min(l,q);h=Math.max(h,q);}
   if(row>y0){const a=Math.max(0,Math.ceil(Math.max(l,lastL)+.0001)),b=Math.min(W,Math.floor(Math.min(h,lastR)-.0001)),z=row-1;for(let i=a;i<b;i++){const inv=dx*i+dy*z+bias;if(inv<=0)continue;const max=1/inv+.09;const k=z*W+i;if(max<depth[k]){depth[k]=max;marked++;}}}
   lastL=l;lastR=h;
  }
 }
 function hides(box,fullCellsOnly=false){
  if(!marked)return false;let l=W,h=0,b=H,t=0,front=Infinity;
  const lo=box.min,hi=box.max;for(let i=0;i<8;i++){const x=i&1?hi.x:lo.x,y=i&2?hi.y:lo.y,z=i&4?hi.z:lo.z,w=v[3]*x+v[7]*y+v[11]*z+v[15];if(w<=near)return false;front=Math.min(front,w);const u=((v[0]*x+v[4]*y+v[8]*z+v[12])/w+1)*W/2,j=((v[1]*x+v[5]*y+v[9]*z+v[13])/w+1)*H/2;l=Math.min(u,l);h=Math.max(u,h);b=Math.min(b,j);t=Math.max(t,j);}
  if(!Number.isFinite(l+h+b+t+front)||!(front>near))return false;
  const a=Math.max(0,Math.floor(l-.012)),c=Math.min(W,Math.ceil(h+.012)),d=Math.max(0,Math.floor(b-.012)),e=Math.min(H,Math.ceil(t+.012));if(a>=c||d>=e)return false;
  // A batch can have thousands of instances. Never spend the shared edge
  // work budget on them, or later whole meshes can lose their coverage.
  if(levels.length&&(e-d)*(c-a)>64){
   if(marked!==built)build();
   const z=front-.06;
   if(!(depth[d*W+a]<z&&depth[(e-1)*W+c-1]<z&&depth[((e+d-1)>>1)*W+((c+a-1)>>1)]<z))return false;
   const shift=Math.min(7,30-Math.clz32(Math.max(c-a,e-d)));
   const tile=levels[shift-1];
   let clear=true;
   outer:for(let y=d>>shift;y<=((e-1)>>shift);y++)for(let x=a>>shift;x<=((c-1)>>shift);x++){
    if(!(tile.data[y*tile.w+x]<z)){clear=false;break outer;}
   }
   if(clear)return true;
   // For a tile entirely inside this box, one uncovered cell keeps
   // the receiver. Probe the interior before scanning the perimeter.
   const inner=Math.min(7,29-Math.clz32(Math.min(c-a,e-d)));
   if(inner>0){
    const t=levels[inner-1],pad=(1<<inner)-1;
    const x0=(a+pad)>>inner,x1=c>>inner,y1=e>>inner;
    for(let y=(d+pad)>>inner;y<y1;y++){
     for(let x=x0;x<x1;x++)if(!(t.data[y*t.w+x]<z))return false;
    }
   }
  }
  for(let j=d;j<e;j++)for(let i=a;i<c;i++)if(!(depth[j*W+i]<front-.06)&&(fullCellsOnly||!edges?.cell(Math.max(i,l-.012),Math.min(i+1,h+.012),Math.max(j,b-.012),Math.min(j+1,t+.012),front)))return false;return true;
 }
 // Project the target triangle itself. A bounding rectangle includes rays on
 // both sides of a doorway; a triangle only needs cover on rays it touches.
 // Native vertices only, with no vertex displacement. Screen coverage is
 // expanded by a cell fraction, including pixels whose centres are outside.
 const tri=new Float64Array(9);
 function hidesTriangle(a,b,c,work){
  if(!marked)return false;let i=0;
  for(const p of [a,b,c]){
   const x=p.x,y=p.y,z=p.z,w=v[3]*x+v[7]*y+v[11]*z+v[15];if(!(w>near&&w<far))return false;
   tri[i++]=((v[0]*x+v[4]*y+v[8]*z+v[12])/w+1)*W*.5;
   tri[i++]=((v[1]*x+v[5]*y+v[9]*z+v[13])/w+1)*H*.5;tri[i++]=1/w;
  }
  const [x,y,q,X,Y,Q,Z,T,k]=tri, area=(X-x)*(T-y)-(Z-x)*(Y-y);if(!Number.isFinite(area)||Math.abs(area)<1e-7)return false;
  const dx=((Q-q)*(T-y)-(k-q)*(Y-y))/area,dy=((X-x)*(k-q)-(Z-x)*(Q-q))/area,base=q-dx*x-dy*y;
  const guard=.08, L=Math.max(0,Math.floor(Math.min(x,X,Z)-guard)),R=Math.min(W,Math.ceil(Math.max(x,X,Z)+guard)),B=Math.max(0,Math.floor(Math.min(y,Y,T)-guard)),Hh=Math.min(H,Math.ceil(Math.max(y,Y,T)+guard));
  if(L>=R||B>=Hh)return true;if((R-L)*(Hh-B)>640)return false;
  const edges3=[];for(let h=0,j=6;h<9;j=h,h+=3){const ex=(tri[j+1]-tri[h+1])*Math.sign(area),ey=(tri[h]-tri[j])*Math.sign(area);edges3.push([ex,ey,(-ex*tri[j]-ey*tri[j+1])+Math.max(0,ex)+Math.max(0,ey)+guard*(Math.abs(ex)+Math.abs(ey))]);}
  const bias=base+Math.max(0,dx)+Math.max(0,dy)+guard*(Math.abs(dx)+Math.abs(dy));
  for(let j=B;j<Hh;j++)for(let h=L;h<R;h++){if(--work.pixels<0)return false;if(edges3.some(e=>e[0]*h+e[1]*j+e[2]<0))continue;const inv=bias+dx*h+dy*j;if(!(inv>0))return false;const closest=1/inv-.06;
   if(!(depth[j*W+h]<closest)&&!edges?.cell(h,h+1,j,j+1,closest))return false;
  }return true;
 }
 return {begin,add,hides,hidesTriangle,data:depth,W,H,renew(){edges?.renew();}};
}
