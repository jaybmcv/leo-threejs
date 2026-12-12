import * as T from 'three';

// Use the normal geometry upload pass to get the selected instance rows
// onto the GPU. No changes to the source attribute, its order, or its bounds.
// A late reply, an edited transform, or a pending upload draws the full set.
export function instanceRows(){
 let carrier;
 const streams=new WeakMap(),world=new T.Matrix4();
 function send(q,cuts){
  const {obj:o,instances:s}=q;
  if(s.fade?.version!==s.fv)return;
  if(o.instanceMatrix!==s.im||s.iv!==s.im.version||o.instanceColor!==s.ic||s.cv!==s.ic?.version||s.n!==cuts.length)return;
  let r=streams.get(o);
  if(!r||r.im.count<s.n||!!r.ic!==!!s.ic||!!r.fade!==!!s.fade){
   const create=(name,n)=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(s.im.count*n),n).setUsage(T.DynamicDrawUsage);
    carrier.setAttribute('selected'+o.id+name,a);
    a.onUpload(()=>{a.uploaded=a.version;});
    return a;
   };
   r={im:create('rows',16),fade:s.fade?create('fade',1):null,ic:s.ic?create('tints',3):null};streams.set(o,r);
  }
  let used=0;
  for(let i=0;i<s.n;i++)if(cuts[i]>(i?cuts[i-1]:0)){
   r.im.copyAt(used,s.im,i);if(s.fade)r.fade.copyAt(used,s.fade,i);if(s.ic)r.ic.copyAt(used,s.ic,i);used++;
  }
  if(used===s.n)return;
  r.im.needsUpdate=true;if(r.fade)r.fade.needsUpdate=true;if(r.ic)r.ic.needsUpdate=true;
  s.saved={...r,used,version:r.im.version};
 }
 const legal=(a,n)=>a?.isInstancedBufferAttribute&&a.meshPerAttribute===1&&a.itemSize===n&&!a.normalized&&a.array instanceof Float32Array;
 function draw(field,full,o,g,m){
  if(!carrier||o.morphTexture||g.isInstancedBufferGeometry||!legal(o.instanceMatrix,16)||o.instanceColor&&!legal(o.instanceColor,3))return full();
  const n=o.count,im=o.instanceMatrix,ic=o.instanceColor,fade=g.attributes.proxyFade;
  if(fade&&(!legal(fade,1)||n>fade.count))return full();
  const start=g.drawRange.start,count=Math.min(g.index?.count??g.attributes.position.count,g.drawRange.count+start)-start;
  if(!Number.isInteger(n)||n<2||n>im.count||ic&&n>ic.count||start%3||count%3||count*n<16000||count<=0||
    Object.values(g.attributes).some(a=>a!==fade&&(a.isInstancedBufferAttribute||a.data?.isInstancedInterleavedBuffer)))return full();
  const q=field.prepare(o,g,m,n,count*n);
  if(!q)return full();
  const s=q.instances;
  if(!s){
   q.instances={fade,fv:fade?.version,im,iv:im.version,ic,cv:ic?.version,start,count,n,transform:o.matrixWorld.clone()};
   for(let k=0;k<n;k++){
    world.fromArray(im.array,k*16).premultiply(o.matrixWorld);
    if(!(world.determinant()>0))return full();
    field.select(q,k,start,count,world);
   }
   return full();
  }
  const r=s.saved;
  if(!r||fade!==s.fade||s.fv!==fade?.version||r.fade&&r.fade.uploaded!==r.fade.version||s.im!==im||im.version!==s.iv||s.ic!==ic||ic?.version!==s.cv||n!==s.n||start!==s.start||count!==s.count||!s.transform.equals(o.matrixWorld)||
   r.version!==r.im.version||r.im.uploaded!==r.version||r.ic&&r.ic.uploaded!==r.ic.version)return full();
  if(!r.used)return;
  if(fade)g.attributes.proxyFade=r.fade;
  o.count=r.used;o.instanceMatrix=r.im;if(ic)o.instanceColor=r.ic;
  try{return full();}finally{if(fade)g.attributes.proxyFade=fade;o.count=n;o.instanceMatrix=im;if(ic)o.instanceColor=ic;}
 }
 return {send,draw,attach(g){carrier=g;}};
}
