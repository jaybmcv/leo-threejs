// The worker sees only immutable source coordinates and a frozen camera.
export function viewWorker(scope,buildMotion){
 let moving;
 const geometries=new Map();
 const W=1600,H=900,Z=new Float32Array(W*H);
 let sx,sy,order;
 const samples=[.375,.875,.125,.625];
 let matrix,eye,near,far;
 const a=new Float64Array(12),p=new Float64Array(18);
 function project(x,y,z,i){
  const m=matrix,w=x*m[3]+y*m[7]+z*m[11]+m[15];
  a[i]=x*m[0]+y*m[4]+z*m[8]+m[12];
  a[i+1]=x*m[1]+y*m[5]+z*m[9]+m[13];a[i+2]=w;
 }
 function face(n){
  let count=0;
  for(let i=0,j=n-3;i<n;j=i,i+=3){
   const d=a[i+2],e=a[j+2];if(d>=far)return;
   if((d>=near)!==(e>=near)){
    const f=(near-e)/(d-e);
    p[count++]=(1+(a[j]+f*(a[i]-a[j]))/near)*W*.5;
    p[count++]=(1+(a[j+1]+f*(a[i+1]-a[j+1]))/near)*H*.5;
    p[count++]=1/near;
   }
   if(d>=near){p[count++]=(1+a[i]/d)*W*.5;p[count++]=(1+a[i+1]/d)*H*.5;p[count++]=1/d;}
  }
  if(count<9)return;
  const x=p[0],y=p[1],q=p[2],dx=p[3]-x,dy=p[4]-y,ex=p[6]-x,ey=p[7]-y;
  const det=dx*ey-dy*ex;if(Math.abs(det)<1e-7)return;
  const u=((p[5]-q)*ey-(p[8]-q)*dy)/det,v=((p[8]-q)*dx-(p[5]-q)*ex)/det;
  const base=q-u*x-v*y+Math.min(u,0)+Math.min(v,0);
  let top=0,bot=H;
  for(let i=1;i<count;i+=3){top=Math.max(top,p[i]);bot=Math.min(bot,p[i]);}
  let prev=Infinity,last=-Infinity;
  for(let k=Math.max(0,Math.ceil(bot+.01));k<=Math.min(H,top-.01);k++){
   let l=Infinity,h=-Infinity;
   for(let i=0,j=count-3;i<count;j=i,i+=3){
    const y0=p[j+1],y1=p[i+1];if(y0===y1||k<Math.min(y0,y1)||k>Math.max(y0,y1))continue;
    const x=p[j]+(k-y0)*(p[i]-p[j])/(y1-y0);l=Math.min(l,x);h=Math.max(h,x);
   }
   const r=Math.min(W,Math.floor(Math.min(h,last)-.01));
   for(let j=Math.max(0,Math.ceil(Math.max(l,prev)+.01));j<r;j++){
    const inv=u*j+v*(k-1)+base,idx=(k-1)*W+j;
    if(inv>Z[idx])Z[idx]=inv;
   }
   prev=l;last=h;
  }
 }
 function blockers(source,solids){
  Z.fill(0);
  const pt=[0,0,0];
  for(const r of source){
   if(r.xyz){for(let j=0;j<9;j+=3)project(r.xyz[j],r.xyz[j+1],r.xyz[j+2],j);face(9);}
   else{
    pt[r.n]=r.d;for(let i=0;i<4;i++){pt[r.u]=i===1||i===2?r.h-.004:r.l+.004;pt[r.v]=i>=2?r.t-.004:r.b+.004;project(pt[0],pt[1],pt[2],3*i);}
    face(12);
   }
  }
  for(const id of solids){
   const {ix,pos,packed}=geometries.get(id);
   for(let k=0;k<ix.length;k+=3){
    const i=3*(packed?k:ix[k]),j=3*(packed?k+1:ix[k+1]),h=3*(packed?k+2:ix[k+2]);
    const x=pos[i],y=pos[i+1],z=pos[i+2],X=pos[j],Y=pos[j+1],B=pos[j+2],A=pos[h],C=pos[h+1],D=pos[h+2];
    const ux=X-x,uy=Y-y,uz=B-z,vx=A-x,vy=C-y,vz=D-z;
    if((uy*vz-uz*vy)*(eye[0]-x)+(uz*vx-ux*vz)*(eye[1]-y)+(ux*vy-uy*vx)*(eye[2]-z)<=.0001)continue;
    project(x,y,z,0);project(X,Y,B,3);project(A,C,D,6);face(9);
   }
  }
 }
 function test({id,side,rows,precise,instances,shape}){
  const {ix,pos,packed,moved}=shape||geometries.get(id);let n=0;
  for(let i=0;i<rows.length;i+=19)n+=rows[i+2];
  const out=new Uint32Array(instances?0:n),cuts=new Int32Array(rows.length/19);
  const boxes=moving&&!instances&&n>=600?new Float32Array(Math.ceil(n/36)*6):null;
  const fine=boxes&&order?new Uint16Array(Math.ceil(n/36)):null;
  let x0,y0,z0,x1,y1,z1;
  function extend(shifted){
   if(used%36===0){x0=y0=z0=Infinity;x1=y1=z1=-Infinity;}
   if(shifted){x0=-Infinity;return;}
   const p=moving.a;
   if(fine&&moving.fine){
    fine[Math.floor(used/36)]|=1<<((used/3)%12);
   }
   x0=Math.min(x0,p[0],p[3],p[6]);x1=Math.max(x1,p[0],p[3],p[6]);
   y0=Math.min(y0,p[1],p[4],p[7]);y1=Math.max(y1,p[1],p[4],p[7]);
   z0=Math.min(z0,p[2],p[5],p[8]);z1=Math.max(z1,p[2],p[5],p[8]);
  }
  function store(){
   const k=Math.floor((used-1)/36)*6;
   boxes[k]=(x0+x1)*.5;boxes[k+1]=(y0+y1)*.5;boxes[k+2]=(z0+z1)*.5;
   boxes[k+3]=(x1-x0)*.5+.002;boxes[k+4]=(y1-y0)*.5+.002;boxes[k+5]=(z1-z0)*.5+.002;
  }
  let used=0;
  for(let r=0;r<rows.length;r+=19){
   const start=rows[r+1],stop=start+rows[r+2],e=r+3;
   const faceSide=shape?.sides?.[r/19]??side;
   const m=rows;
   next:for(let t=start;t<stop;t+=3){
    if(moved&&(moved[t]||moved[t+1]||moved[t+2])){
     if(boxes)extend(true);
     out[used++]=ix[t];out[used++]=ix[t+1];out[used++]=ix[t+2];
     if(boxes&&used%36===0)store();
     continue;
    }
    let l=Infinity,b=Infinity,h=-Infinity,d=-Infinity,depth=Infinity,max=-Infinity;
    for(let k=0;k<3;k++){
     const q=(ix&&!packed?ix[t+k]:t+k)*3,X=pos[q],Y=pos[q+1],B=pos[q+2];
     const x=m[e]*X+m[e+4]*Y+m[e+8]*B+m[e+12],y=m[e+1]*X+m[e+5]*Y+m[e+9]*B+m[e+13],z=m[e+2]*X+m[e+6]*Y+m[e+10]*B+m[e+14];
     if(moving){
      moving.a[3*k]=x;moving.a[3*k+1]=y;moving.a[3*k+2]=z;
      continue;
     }
     project(x,y,z,3*k);const w=a[3*k+2];
     const u=a[3*k]=(1+a[3*k]/w)*W*.5,v=a[3*k+1]=(1+a[3*k+1]/w)*H*.5;
     l=Math.min(l,u);b=Math.min(b,v);h=Math.max(h,u);d=Math.max(d,v);depth=Math.min(depth,w);max=Math.max(max,w);
    }
    if(moving&&moving.hide(faceSide))continue;
    if(!moving&&(max<0||depth>far+.2))continue;
    if(!moving&&depth>.2){
     const margin=.06+3/depth;
     if(l>W+margin||h< -margin||b>H+margin||d< -margin)continue;
     // At grazing angles even a back face can round to a covered pixel.
     // Keep the whole error envelope, including subpixel quantization.
     if(precise&&faceSide!==2){
      const det=(a[3]-a[0])*(a[7]-a[1])-(a[4]-a[1])*(a[6]-a[0]);
      const err=(h-l+d-b+margin*2)*(.014+1.3/depth);
      if((faceSide===0?det:-det)< -err)continue;
     }
     // The subpixel test uses the actual target size, independently of
     // the size of the depth grid. Expand each edge by the support of
     // a square enclosing the calibrated sample and projection error.
     if(precise&&order&&(h-l)*sx<18&&(d-b)*sy<18&&(h-l)*(d-b)*sx*sy<65){
      const pad=.029+Math.max(sx,sy)*1.35/depth;
      const sign=(a[3]-a[0])*(a[7]-a[1])>(a[4]-a[1])*(a[6]-a[0])?1:-1;
      let hit=false;
      search:for(let j=Math.ceil((b*sy-pad)*4-.5);j<=(d*sy+pad)*4-.5;j++){
       const y=(j+.5)*.25;
       const fraction=samples[(order===1?j:3-j)&3];
       for(let x=Math.floor(l*sx-pad)+fraction;x<=h*sx+pad;x++){
        if(x<l*sx-pad)continue;
        let k=0;
        for(;k<9;k+=3){
         const i=(k+3)%9,dx=(a[i]-a[k])*sx,dy=(a[i+1]-a[k+1])*sy;
         if(sign*(dx*(y-a[k+1]*sy)-dy*(x-a[k]*sx))< -pad*(Math.abs(dx)+Math.abs(dy)))break;
        }
        if(k===9){hit=true;break search;}
       }
      }
      if(!hit)continue;
     }
     const right=Math.min(W,Math.ceil(h+margin)),top=Math.min(H,Math.ceil(d+margin));
     let hide=true;
     for(let y=Math.max(0,Math.floor(b-margin));hide&&y<top;y++)for(let x=Math.max(0,Math.floor(l-margin));x<right;x++){
      if(!(Z[y*W+x]*(depth-.075)>1)){hide=false;break;}
     }
     if(hide)continue;
    }
    if(instances){used++;break;}
    if(boxes)extend(false);
    if(ix){out[used++]=ix[t];out[used++]=ix[t+1];out[used++]=ix[t+2];}
    else{out[used++]=t;out[used++]=t+1;out[used++]=t+2;}
    if(boxes&&used%36===0)store();
   }
   cuts[r/19]=used;
  }
  if(boxes&&used%36)store();
  return {id,ix:out.slice(0,used),cuts,boxes:boxes?.slice(0,6*Math.ceil(used/36)),fine:fine?.slice(0,Math.ceil(used/36))};
 }
 scope.onmessage=({data:d})=>{
  if(d.arrays){for(const g of d.arrays)geometries.set(g.id,g);return;}
  sx=d.width/W;sy=d.height/H;order=d.order;
  matrix=d.matrix;eye=d.eye;near=d.near+.05;far=d.far-.1;
  moving=d.motion?buildMotion(d.motion):null;
  if(!moving)blockers(d.planes,d.solids);
  for(const group of d.groups){
   const result=test(group);
   const transfer=[result.ix.buffer,result.cuts.buffer];
   if(result.boxes)transfer.push(result.boxes.buffer);
   if(result.fine)transfer.push(result.fine.buffer);
   scope.postMessage({version:d.version,key:group.key,first:group.first,...result},transfer);
  }
  scope.postMessage({version:d.version,done:true});
 };
}
