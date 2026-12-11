// A room mesh can interleave triangles from widely separated fittings.
// Partition the native triangles by position; never rearrange the index the
// GPU draws. The range at a node may contain extra triangles, never fewer.
import {Box3,Vector3,Matrix4,FrontSide,BackSide,StaticDrawUsage} from 'three';
const cache=new WeakMap();
const rowsize=14; // min/max xyz, min/max of the four face-plane coefficients
export function spatialTree(p,ix,start,end,leaf=6){
 const count=(end-start)/3;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||!(end>start)||start%3||!Number.isInteger(count)||count>10000||end>(ix?.count??p?.count)||!p?.array||p.normalized||p.isInterleavedBufferAttribute||p.isFloat16BufferAttribute||p.itemSize!==3||!(p.array instanceof Float32Array)||ix&&(!ix.array||![Uint32Array,Uint16Array,Uint8Array].includes(ix.array.constructor)))return null;
 const xyz=p.array,ia=ix?.array,stop=ia&&2**(ia.BYTES_PER_ELEMENT*8)-1,order=new Uint32Array(count),tri=new Float64Array(count*10);
 for(let f=0;f<count;f++){
  order[f]=f;const i=start+3*f,idx=ia?ia[i]:i,idy=ia?ia[i+1]:i+1,idz=ia?ia[i+2]:i+2;
  if(ia&&(idx===stop||idy===stop||idz===stop)||Math.max(idx,idy,idz)>=p.count)return null;
  const A=idx*3,B=idy*3,C=idz*3,t=f*10;
  for(let k=0;k<3;k++){const a=xyz[A+k],b=xyz[B+k],c=xyz[C+k];if(!Number.isFinite(a+b+c))return null;tri[t+k]=Math.min(a,b,c);tri[t+k+3]=Math.max(a,b,c);}
  const ax=xyz[B]-xyz[A],ay=xyz[B+1]-xyz[A+1],az=xyz[B+2]-xyz[A+2],bx=xyz[C]-xyz[A],by=xyz[C+1]-xyz[A+1],bz=xyz[C+2]-xyz[A+2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,L=Math.hypot(nx,ny,nz);
  if(!Number.isFinite(L))return null;
  if(L>1e-12){tri[t+6]=nx/L;tri[t+7]=ny/L;tri[t+8]=nz/L;tri[t+9]=-(nx*xyz[A]+ny*xyz[A+1]+nz*xyz[A+2])/L;}
 }
 const B=[],I=[];
 function divide(a,b,depth){
  const n=I.length/4,s=n*rowsize;I.push(Infinity,-Infinity,0,0);
  B.push(Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity,Infinity,Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity,-Infinity);
  const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
  for(let h=a;h<b;h++){const v=order[h],t=v*10;I[n*4]=Math.min(I[n*4],start+3*v);I[n*4+1]=Math.max(I[n*4+1],start+3*v+3);
   for(let k=0;k<3;k++){B[s+k]=Math.min(B[s+k],tri[t+k]);B[s+k+3]=Math.max(B[s+k+3],tri[t+k+3]);const c=tri[t+k]+tri[t+k+3];low[k]=Math.min(low[k],c);high[k]=Math.max(high[k],c);}
   for(let k=0;k<4;k++){const c=tri[t+6+k];B[s+6+k]=Math.min(B[s+6+k],c);B[s+10+k]=Math.max(B[s+10+k],c);}
  }
  if(b-a>leaf&&depth<22){const width=high.map((x,k)=>x-low[k]),k=width.indexOf(Math.max(...width)),cut=(low[k]+high[k])/2;let q=a,j=b;
   while(q<j){const t=order[q]*10;if(tri[t+k]+tri[t+k+3]<=cut){q++;continue;}const v=order[--j];order[j]=order[q];order[q]=v;}
   if(q===a||q===b||Math.min(q-a,b-q)<(b-a)/16)q=a+((b-a)>>1);
   I[4*n+2]=divide(a,q,depth+1);I[4*n+3]=divide(q,b,depth+1);
  }return n;
 }
 divide(0,count,0);return {B:Float64Array.from(B),I:Uint32Array.from(I),start,end};
}
export function spatialCover(tree,start,end,test,eye,side,budget){
 if(!tree||start<tree.start||end>tree.end||end<=start||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start%3||(end-start)%3)return false;
 const {B,I}=tree;
 function visit(n){
  const t=4*n,s=rowsize*n;if(I[t+1]<=start||I[t]>=end)return true;
  if(--budget.left<0)return false;
  if(side){let upper=side*B[s+(side>0?13:9)];for(let k=0;k<3;k++){const v=eye[k]*side;upper+=v*B[s+(v>=0?10:6)+k];}
   if(upper<-.075)return true;
  }
  if(test(B,s))return true;
  return !!I[t+2]&&visit(I[t+2])&&visit(I[t+3]);
 }return visit(0);
}
export function spatialDraws(){
 const b=new Box3(),eye=new Vector3(),inv=new Matrix4(),at=[0,0,0];let memory=0;
 return (o,g,m,group,camEye,hidden,work)=>{
  const p=g.attributes.position,i=g.index;
  if(p?.usage!==StaticDrawUsage||i&&i.usage!==StaticDrawUsage)return false;
  const lo=Math.max(0,group?.start??0,g.drawRange.start),hi=Math.min(i?.count??p.count,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);
  if(!(hi-lo>=24&&hi-lo<=30000)||lo%3||(hi-lo)%3)return false;
  let r=cache.get(g);if(!r||r.i!==i||r.p!==p||r.iv!==i?.version||r.pv!==p.version){r={p,i,pv:p.version,iv:i?.version,trees:new Map()};cache.set(g,r);}
  const key=lo+','+hi;let t=r.trees.get(key);
  if(t===undefined){if(memory>=32*1048576||r.trees.size>=48||work.build<(hi-lo))return false;work.build-=hi-lo;t=spatialTree(p,i,lo,hi);r.trees.set(key,t);if(t)memory+=t.B.byteLength+t.I.byteLength;}
  if(!t)return false;
  const side=m.onBeforeCompile?.shipPlateOffsets?0:m.side===FrontSide?1:m.side===BackSide?-1:0;
  if(side){const det=o.matrixWorld.determinant();if(!Number.isFinite(det)||Math.abs(det)<1e-10)return false;eye.fromArray(camEye).applyMatrix4(inv.copy(o.matrixWorld).invert()).toArray(at);}
  return spatialCover(t,lo,hi,(a,j)=>{b.min.fromArray(a,j);b.max.fromArray(a,j+3);return hidden(b);},at,side,work);
 };
}
