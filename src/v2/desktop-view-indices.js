import * as T from 'three';
import {instanceRows} from './desktop-view-instances.js';
import {mainPassOf} from './main-target.js';
import {sampleOrder} from './desktop-samples.js';
import {viewWorker} from './desktop-view-worker.js';
import {motionVolume} from './desktop-motion.js';

// Cache only indices, never pixels. The original transforms, light uniforms,
// materials and view-dependent colours are submitted on every frame.
export function viewIndices(renderer){
 const shapeBudget=288*1048576,indexBudget=9600000;
 let worker=null,disabled=false,busy=false,version=0,queued=false;
 let samples=0,frame=0,context,size=0,uid=0;
 const active=new Map(),geometry=new WeakMap();
 const travel=new Map(),movingPackets=new Map();
 const orientation=new T.Quaternion();
 let area,travelling=false,revision=0;
 const instances=instanceRows();
 const packets=new Map(),released=new WeakMap();
 const pass=mainPassOf(renderer);
 if(pass?.samples===4){try{samples=sampleOrder(renderer.getContext());}catch{/* Keep uncertain triangles. */}}
 const reset=()=>{for(const pool of [packets,movingPackets]){for(const p of pool.values()){p.g.attributes={};p.g.dispose();}pool.clear();}travel.clear();};
 function stop(){disabled=true;worker?.terminate();worker=null;reset();active.clear();}
 renderer.domElement?.addEventListener?.('webglcontextlost',stop);
 function sendShape(g){
  const p=g.attributes.position,i=g.index;
  const key=i||g,q=geometry.get(key);
  if(q?.p===p&&q.i===i&&q.pv===p.version&&q.iv===i?.version)return q.id;
  const saved=i&&released.get(i);
  if(saved&&(saved.p!==p||saved.iv!==i.version||saved.pv!==p.version))return;
  const pos=p?.array||saved?.pos,ix=i?.array||saved?.ix;
  if(!p||p.normalized||p.itemSize!==3||p.isInterleavedBufferAttribute||!(pos instanceof Float32Array)||i&&!ix)return;
  // A submesh can reference a small part of a multi-million vertex pool.
  // Gather just that part without changing the original GPU vertex IDs.
  const packed=!!ix&&ix.length<p.count*.5&&p.count>500000;
  const bytes=(packed?ix.length*12:pos.byteLength)+(ix?.byteLength||0);
  if(size+bytes>shapeBudget)return;
  let xyz=pos;
  if(packed){
   xyz=new Float32Array(ix.length*3);
   for(let j=0;j<ix.length;j++){
    const a=j*3,b=ix[j]*3;xyz[a]=pos[b];xyz[a+1]=pos[b+1];xyz[a+2]=pos[b+2];
   }
  }
  const id=++uid;size+=bytes;
  worker.postMessage({arrays:[{id,pos:xyz,ix,packed}]},packed?[xyz.buffer]:[]);
  geometry.set(key,{id,p,i,iv:i?.version,pv:p.version});
  if(saved){saved.ix=null;saved.pos=null;}
  return id;
 }
 function open(){
  if(worker||disabled)return;
  try{const url=URL.createObjectURL(new Blob(['('+viewWorker.toString()+')(self,'+motionVolume.toString()+')'],{type:'text/javascript'}));
   try{worker=new Worker(url);}finally{URL.revokeObjectURL(url);}
   worker.onerror=stop;
   worker.onmessage=({data})=>{
    if(data.done){busy=false;return;}
    const pool=data.version===version?active:data.version===-revision?travel:null;
    const q=pool?.get(data.key);if(!q||data.id!==q.id)return;
    if(q.instances){instances.send(q,data.cuts);return;}
    q.pending={ix:data.ix,cuts:data.cuts,boxes:data.boxes,fine:data.fine,first:data.first};
   };
  }catch{stop();}
 }
 // Finish packets share a ship-wide position pool. Only gather referenced
 // ranges for the active camera. Keep the original GPU element IDs so all
 // material, UV, normal and color lookups remain unchanged.
 function packetShape(q,rows,first){
  const g=q.obj,i=g.index.array,p=g.attributes.position.array,tag=g.attributes.shipPart;
  if(!i||!p||tag&&!tag.array)return;
  // Use the current camera's surviving pieces, keeping one output count
  // per indirect draw, including empty spans. Cap the staging allocation.
  let size=0,limit=0;
  for(;limit<rows.length;limit+=19){
   const n=q.visible?.[limit/19]?.total??rows[limit+2];
   if(size+n>(q.motion?indexBudget-(q.packed||0):4200000))break;
   size+=n;
  }
  if(!limit)return;
  const ix=new Uint32Array(size),pos=new Float32Array(3*size);
  const moved=new Uint8Array(size),tags=tag&&!tag.normalized&&!tag.isInterleavedBufferAttribute&&tag.itemSize===1?tag.array:null;
  let at=0;
  for(let r=0;r<limit;r+=19){
   const a=rows[r+1],pieces=q.visible?.[r/19]?.pieces??[a,a+rows[r+2]];
   rows[r+1]=at;
   for(let h=0;h<pieces.length;h+=2)for(let j=pieces[h];j<pieces[h+1];j++,at++){
    const k=ix[at]=i[j];
    pos[3*at]=p[3*k];pos[3*at+1]=p[3*k+1];pos[3*at+2]=p[3*k+2];
    // Keep all potentially shader-shifted vertices at their full cost.
    if(rows[r]<0)moved[at]=1;
    else if(tag){const v=tags?tags[k]:tag.getX(k);if(v>=64&&v<192||v===253)moved[at]=1;}
   }
   rows[r+2]=at-rows[r+1];
  }
  if(q.motion)q.packed=(q.packed||0)+size;
  return {ix,pos,moved,packed:true,limit,sides:q.sides?.slice(first)};
 }
 function flush(){
  queued=false;
  const applied=travelling?travel:active;
  if(!context||!worker||busy||!applied.size)return;
  const groups=[],transfer=[];
  for(const q of applied.values())if(q.n&&q.sent<q.n&&!q.pending&&q.attempts<4){
   // A material can pick up additional spans during a turn. Append just
   // those spans, leaving the earlier worker results and GPU ranges valid.
   const first=q.motion&&q.id<0?q.cuts?.length||0:0;
   q.sent=q.n;q.attempts++;
   const rows=q.rows.slice(first*19,q.n*19);
   const shape=q.id<0?packetShape(q,rows,first):null;
   if(q.id<0&&!shape)continue;
   if(shape){transfer.push(shape.pos.buffer,shape.ix.buffer);if(shape.moved)transfer.push(shape.moved.buffer);}
   groups.push({first,rows:shape?rows.subarray(0,shape.limit):rows,id:q.id,side:q.side,instances:!!q.instances,key:q.key,precise:true,shape});
  }
  if(!groups.length)return;
  const solids=[];
  if(!travelling)for(const g of context.solids){const id=sendShape(g);if(id)solids.push(id);}
  const planes=[];
  if(!travelling)for(const [,r] of context.planes.slice(0,3200)){
   if(r.xyz){planes.push({xyz:r.xyz});continue;}
   if(r.face||r.h-r.l<.06||r.t-r.b<.06)continue;
   const {n,u,v,d,l,h,b,t}=r;planes.push({n,u,v,d,l,h,b,t});
  }
  busy=true;
  worker.postMessage({...context,order:travelling?0:context.order,
   planes,solids,groups,version:travelling?-revision:version,motion:travelling?area.payload:null},transfer);
 }
 return {
  instances,
  retain(g){
   const i=g.index,p=g.attributes.position;
   if(i?.array&&p?.array&&!released.has(i))released.set(i,{p,iv:i.version,pv:p.version,ix:i.array,pos:p.array});
  },
  begin(c,src,bits,plates,vp,eye,motion=false){
   const dir=c.getWorldDirection(new T.Vector3());
   const view=pass?.target.viewport;
   const width=view?.z||0,height=view?.w||0;
   const order=pass?.usable&&pass.samples===4&&view.x===0&&view.y===0&&
    width===pass.target.width&&height===pass.target.height&&width<=8192&&height<=8192?samples:0;
   // Movement results use world-space planes, never a previous camera's
   // pixel test. Validity includes the eye, orientation and active slabs.
   const radius=3.2,rise=.18,angle=.21;
   travelling=motion&&c.isPerspectiveCamera&&!c.isArrayCamera;
   if(travelling)c.getWorldQuaternion(orientation);
   const turn=travelling&&area?area.rotation.angleTo(orientation):0;
   const local=travelling&&area&&area.bits===bits&&area.order===order&&area.width===width&&area.height===height&&
    area.projection.equals(c.projectionMatrix)&&area.near===c.near&&
    Math.hypot(area.eye.x-eye.x,area.eye.z-eye.z)<=radius&&Math.abs(area.eye.y-eye.y)<=rise;
   if(travelling&&(!local||!area.wide&&turn>angle)){
    travel.clear();revision++;
    // During a sustained turn, stop rebuilding the worker's cone on
    // every heading change. Only the live block test uses orientation.
    const wide=!!local&&turn<.95;
    const cover=[];
    for(let i=0;i<plates.sources.length;i++)if(bits&(1<<i)){
     for(const r of plates.sources[i].rects)if((eye.y-r.d)*r.sign>rise+.15)cover.push(r);
    }
    const planes=new T.Frustum().setFromProjectionMatrix(vp,c.coordinateSystem,c.reversedDepth).planes.slice(0,4).map(p=>p.normal.toArray());
    area={bits,width,height,order,wide,near:c.near,eye:eye.clone(),rotation:orientation.clone(),projection:c.projectionMatrix.clone(),
     payload:{center:eye.toArray(),radius,rise,rotation:angle,planes:wide?[]:planes,cover,near:c.near}};
   }
   if(travelling&&!busy&&!queued){queued=true;queueMicrotask(flush);}
   if(context&&context.bits===bits&&context.width===width&&context.height===height&&context.order===order&&context.eye.every((v,i)=>Math.abs(v-eye.getComponent(i))<.0003)&&
     context.direction.distanceToSquared(dir)<1e-12&&context.projection.equals(c.projectionMatrix)&&
     context.rotation.angleTo(c.quaternion)<1e-6&&context.near===c.near&&context.far===c.far&&
     src.length===context.planes.length&&src.every((pair,i)=>pair[1]===context.planes[i][1])){
    frame++;if(frame>=3){travelling=false;if(!busy&&!queued){queued=true;queueMicrotask(flush);}}
    return;
   }
   version++;active.clear();frame=0;
   context={width,height,order,matrix:vp.toArray(),eye:eye.toArray(),bits,direction:dir,rotation:c.quaternion.clone(),projection:c.projectionMatrix.clone(),near:c.near,far:c.far,planes:src,
    solids:plates.sources.filter((s,i)=>bits&(1<<i)).map(s=>s.g)};
  },
  prepare(o,g,m,n,cost){
   if(disabled||frame<3&&!travelling||!context||cost<3000||n>24000||o!==g&&o.matrixWorld.determinant()<=0||m.side>2)return;
   if(!worker){
    open();if(!worker)return;
    // Reserve the fixed depth sources before filling the mesh cache.
    for(const solid of context.solids)sendShape(solid);
   }
   const id=o===g&&g.attributes.position.count>3000000?-g.id-1:sendShape(g);if(!id)return;
   const key=o===g?-g.id-1:o.id;
   const applied=travelling?travel:active,pool=travelling?movingPackets:packets;
   let q=applied.get(key);
   if(q){
    if(q.id!==id||q.side!==m.side||q.obj!==o||q.g!==g||q.iv!==g.index?.version||q.p!==g.attributes.position||q.pv!==q.p.version||
       id<0&&(q.tag!==g.attributes.shipPart||q.tv!==q.tag?.version||q.index!==g.index))return;
    if(q.pending){
     const {ix,cuts,boxes,fine,first}=q.pending;q.pending=null;
     const base=first?q.cuts[first-1]:o.isBatchedMesh?g.index.count:0;
     let pkt=pool.get(o);
     // A large finish packet can acquire new spans as the room changes.
     // Reserve a bounded tail for unfiltered spans while reusing the cuts
     // for its other draws. No second material submission is needed.
     const tail=id<0?Math.min(1048576,g.index.count):0;
     if(!pkt||pkt.id!==id||pkt.g.index.count<Math.max(1,ix.length+base+tail)){
      if(pkt){pkt.g.attributes={};pkt.g.dispose();}
      const copy=o===g?new T.InstancedBufferGeometry():new T.BufferGeometry();
      if(o===g)copy.instanceCount=0;
      copy.attributes={...g.attributes};
      const n=base+tail+Math.max(1,Math.ceil(ix.length*1.15));
      copy.setIndex(new T.BufferAttribute(new Uint32Array(n),1).setUsage(T.DynamicDrawUsage));
      if(base)copy.index.array.set(first?q.packet.index.array.subarray(0,base):g.index.array);
      pkt={g:copy,id};pool.set(o,pkt);
     }
     pkt.g.index.array.set(ix,base);
     if(!first)pkt.g.index.clearUpdateRanges();
     if(ix.length){pkt.g.index.addUpdateRange(base,ix.length);pkt.g.index.needsUpdate=true;}
     q.packet=pkt.g;
     if(first){
      const all=new Int32Array(first+cuts.length);all.set(q.cuts);
      for(let i=0;i<cuts.length;i++)all[first+i]=base+cuts[i];
      q.cuts=all;
     }else q.cuts=cuts;
     if(tail&&q.motion)q.pages??=[];
     const page=q.pages?{obj:o,base,first}:q;
     if(q.pages)for(let i=0;i<cuts.length;i++)q.pages[first+i]=page;
     if(boxes){
      page.original=ix;page.boxes=boxes;page.visibleBlocks=new Uint16Array(Math.ceil(ix.length/36)+cuts.length);
      page.fine=fine;
      page.order=context.order;page.width=context.width;page.height=context.height;
      if(fine){page.p=q.p;page.rows=q.rows.subarray(first*19);}
     }
     if(tail){q.rawEnd=base+ix.length;q.raw=new Map();}
    }
    if(q.packet)q.packet.attributes={...g.attributes};
    return q;
   }

   q={id,g,iv:g.index?.version,p:g.attributes.position,pv:g.attributes.position.version,sent:0,attempts:0,key,side:m.side,obj:o,rows:new Float64Array(n*19),n:0,slots:new Map()};
   if(id<0){q.tag=g.attributes.shipPart;q.tv=q.tag?.version;q.index=g.index;}
   q.motion=travelling;applied.set(key,q);
   if(!queued){queued=true;queueMicrotask(flush);}
   return q;
  },
  select(q,slot,start,count,matrix,visible,side){
   if(!q)return -1;
   // A visible band can grow or shrink from the same first index.
   // Keep distinct slots for each range and for each culling mode.
   const key=side===undefined?slot:slot+'/'+count+'/'+side;
   const k=q.slots.get(key),a=q.rows;
   if(k===undefined){
    if(q.attempts>=4)return -1;
    if(q.n*19>=a.length){
     if(q.n>=24000)return -1;
     q.rows=new Float64Array(19*Math.min(24000,q.n*2));q.rows.set(a);
    }
    if(visible&&!q.motion)(q.visible??=[])[q.n]=visible;
    if(side!==undefined)(q.sides??=[])[q.n]=side;
    const v=q.n++*19;q.rows[v]=slot;q.rows[v+1]=start;q.rows[v+2]=count;matrix.toArray(q.rows,v+3);q.slots.set(key,v/19);
    return -1;
   }
   if(!q.packet||k>=q.cuts.length||q.sides?.[k]!==side||a[k*19+1]!==start||a[k*19+2]!==count)return -1;
   for(let j=0;j<16;j++)if(a[k*19+3+j]!==matrix.elements[j])return -1;
   return k;
  }
 };
}
