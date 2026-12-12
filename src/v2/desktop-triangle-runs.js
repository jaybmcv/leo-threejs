import {Box3,DataTexture,Matrix4,RGBAFormat,FloatType} from 'three';
import {instancedMultiDraw} from './cabin-batches.js';
import {positionsKept} from './shader-hooks.js';

// Keep the original order and never split a draw. Plain batches only need a
// shorter list of indirect IDs. For instanced rows, gl_InstanceID is contiguous:
// pack the selected matrices and tints together without modifying the originals.
export function triangleRuns(renderer){
 const lists=instancedMultiDraw(renderer),states=new WeakMap(),ranges=new WeakMap(),matrix=new Matrix4();
 function bounds(g,start,count){
  const ix=g.index,p=g.attributes.position;
  let cache=ranges.get(g);
  if(!cache||cache.ix!==ix||cache.p!==p||cache.indices!==ix.array||cache.vertices!==p.array||cache.iv!==ix.version||cache.pv!==p.version){
   cache={ix,p,indices:ix.array,vertices:p.array,iv:ix.version,pv:p.version,rows:new Map()};
   ranges.set(g,cache);
  }
  const last=cache.rows.get(start);
  if(last?.count===count)return last.box;
  const a=start/ix.array.BYTES_PER_ELEMENT,end=a+count;
  if(!Number.isInteger(a)||a<0||end>ix.count||count<=0)return null;
  const box=new Box3(),v=p.array;
  let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
  for(let j=a;j<end;j++){
   const k=ix.array[j]*3;
   x=Math.min(x,v[k]);y=Math.min(y,v[k+1]);z=Math.min(z,v[k+2]);
   X=Math.max(X,v[k]);Y=Math.max(Y,v[k+1]);Z=Math.max(Z,v[k+2]);
  }
  if(!Number.isFinite(x+y+z+X+Y+Z))return null;
  box.min.set(x,y,z);box.max.set(X,Y,Z);
  cache.rows.set(start,{box,count});return box;
 }
 function dispose(s){s?.texture.dispose();s?.poses?.dispose();s?.tints?.dispose();}
 function allocate(o,size,it,instanced,colored){
  const data=new Uint32Array(size),texture=new DataTexture(data,16,size/16,it.format,it.type);
  const state={data,texture,instanced,starts:new Int32Array(size),counts:new Int32Array(size),lengths:new Int32Array(size),
   first:new Uint32Array(size),keep:new Uint32Array(size),world:new Matrix4(),slots:[]};
  if(instanced){
   lists.set(state.counts,state.lengths);
   state.poses=new DataTexture(new Float32Array(16*size),64,size/16,RGBAFormat,FloatType);
   if(colored)state.tints=new DataTexture(new Float32Array(4*size),16,size/16,RGBAFormat,FloatType);
  }
  texture.needsUpdate=true;
  if(!states.has(o))o.addEventListener('dispose',()=>{dispose(states.get(o));states.delete(o);});
  dispose(states.get(o));states.set(o,state);return state;
 }
 function pack(s,n,matrices,colors,ct){
  const dst=s.poses.image.data,tint=s.tints?.image.data;
  let dirty=false;
  for(let j=0;j<n;j++){
   const slot=s.keep[j];
   if(s.packedEpoch===s.epoch&&s.color===ct&&s.cv===ct?.version&&j<s.packedCount&&s.packed[j]===slot)continue;
   for(let q=0;q<16;q++)dst[j*16+q]=matrices[slot*16+q];
   if(tint)for(let q=0;q<4;q++)tint[j*4+q]=colors[slot*4+q];
   dirty=true;
  }
  if(dirty){
   s.poses.needsUpdate=true;if(tint)s.tints.needsUpdate=true;
   s.packed??=new Uint32Array(s.keep.length);s.packed.set(s.keep.subarray(0,n));
   s.packedCount=n;s.packedEpoch=s.epoch;s.color=ct;s.cv=ct?.version;
  }
 }
 return function submit(inner,cam,world,g,m,o,group,hidden,field){
  const full=()=>inner.call(renderer,cam,world,g,m,o,group);
  const n=o._multiDrawCount,src=o._multiDrawCounts,offsets=o._multiDrawStarts,it=o._indirectTexture,mt=o._matricesTexture;
  const h=it?.image?.data,matrices=mt?.image?.data,inst=lists?.get(src),pos=g.attributes.position;
  const ct=o._colorsTexture,colors=ct?.image?.data,colored=!!(inst&&ct);
  if(!hidden||group||!n||!(positionsKept(m)||field&&(m.onBeforeCompile?.desktopRigid||m.onBeforeCompile?.poseMatrices&&!m.onBeforeCompile?.shipPlateOffsets))||m.wireframe||o.geometry!==g||g.morphAttributes.position?.length||
   !(h instanceof Uint32Array)||!(matrices instanceof Float32Array)||!g.index?.array||colored&&!(colors instanceof Float32Array)||
   !(pos?.array instanceof Float32Array)||
   pos.itemSize!==3||pos.normalized||pos.isInterleavedBufferAttribute||n>h.length||!(inst?o.userData.drawRun||o.userData.cabinBatch:o.userData.phase4Batch))return full();
  let total=inst?0:n,cost=0;
  for(let i=0;i<n;i++){
   const k=inst?inst[i]:1;
   if(k<1||!Number.isInteger(k)||(h[i]+k)*16>matrices.length||colored&&(h[i]+k)*4>colors.length)return full();
   if(inst)total+=k;
   cost+=k*src[i];
  }
  if(cost<(field?12000:90000)||total>16*renderer.capabilities.maxTextureSize)return full();
  let s=states.get(o);
  if(!s||s.data.length<total||s.instanced!==!!inst||!!s.tints!==colored||s.texture.format!==it.format||s.texture.type!==it.type)
   s=allocate(o,Math.max(64,2**Math.ceil(Math.log2(total))),it,!!inst,colored);
  if(s.mt!==mt||s.matrices!==matrices||s.version!==mt.version||!s.world.equals(o.matrixWorld)){
   s.mt=mt;s.matrices=matrices;s.version=mt.version;s.world.copy(o.matrixWorld);s.epoch=(s.epoch??0)+1;
  }
  const views=field?.indices;
  const query=views?.prepare(o,g,m,total,cost),compact=query?.packet;
  const width=g.index.array.BYTES_PER_ELEMENT;
  let out=0,used=0;
  for(let i=0;i<n;i++){
   const head=h[i],end=head+(inst?inst[i]:1),start=offsets[i],count=src[i];
   const local=bounds(g,start,count);
   if(!local)return full();
   const first=used;
   for(let slot=head;slot<end;slot++){
    let entry=s.slots[slot];
    if(!entry)entry=s.slots[slot]={box:new Box3()};
    if(entry.local!==local||entry.epoch!==s.epoch){
     matrix.fromArray(matrices,16*slot).premultiply(s.world);
     const e=matrix.elements;
     if(e[3]||e[7]||e[11]||e[15]!==1||!e.every(Number.isFinite))return full();
     // The texture version covers all rows, including ones which didn't move.
     if(entry.local!==local||!entry.transform?.equals(matrix)){
      entry.transform??=new Matrix4();entry.transform.copy(matrix);
      entry.box.copy(local).applyMatrix4(matrix).expandByScalar(.055);
      entry.local=local;entry.proof=-1;entry.walls=null;entry.fieldEpoch=-1;
     }
     entry.epoch=s.epoch;
    }
    const selected=query?views.select(query,slot,start/width,count,entry.transform):-1;
    if(hidden(entry.box,entry,count)||field?.batch(entry.box,entry))continue;
    if(compact){
     const offset=selected>0?query.cuts[selected-1]:0;
     const len=selected<0?count:field.trim(query,selected,offset,query.cuts[selected]-offset);
     if(!len)continue;
     s.starts[out]=4*(selected<0?start/width:g.index.count+offset);
     s.counts[out]=len;s.lengths[out]=1;s.first[out++]=slot;used++;
    }else s.keep[used++]=slot;
   }
   if(compact||used===first)continue;
   s.starts[out]=start;s.counts[out]=count;s.lengths[out]=used-first;
   s.first[out++]=inst?first:head;
  }
  if(!compact&&used===total)return full();
  if(!out)return;
  for(let j=0;j<out;j++)if(s.data[j]!==s.first[j]){
   s.data.set(s.first.subarray(0,out));s.texture.needsUpdate=true;break;
  }
  if(inst&&!compact){
   pack(s,used,matrices,colors,ct);
   o._matricesTexture=s.poses;if(ct)o._colorsTexture=s.tints;
  }
  o._multiDrawStarts=s.starts;o._multiDrawCounts=s.counts;o._multiDrawCount=out;o._indirectTexture=s.texture;
  try{return compact?inner.call(renderer,cam,world,compact,m,o,group):full();}
  finally{o._multiDrawStarts=offsets;o._multiDrawCounts=src;o._multiDrawCount=n;o._indirectTexture=it;o._matricesTexture=mt;o._colorsTexture=ct;}
 };
}
