import * as T from 'three';
import {batchMaterial,batchable,follow,instancedMultiDraw,PLAIN_CHUNK} from './cabin-batches.js';
import {boundedRanges,describeInstances,describeMesh,visibleRanges} from './garden-clip-geometry.js';
import {keepsGeometry} from './shader-hooks.js';
import {yieldEvery} from './yield-to-page.js';

const CAP=512;
const sources=new Set(['P6_atrium_gardens','P6_hanging_garden_0','P6_hanging_garden_1','P6_hanging_garden_2',
 'P6_tower_architecture','P6_tower_stairs','V2_facade_terraces_and_atrium_roof','V2_facade_piers','V2_facade_balconies','Keel_club_finish']);
const fixedMaterial=m=>m&&!Array.isArray(m)&&m.isMeshStandardMaterial&&!m.isMeshPhysicalMaterial&&
 !m.transparent&&!m.transmission&&!m.alphaTest&&!m.alphaHash&&!m.wireframe&&!m.displacementMap&&
 (m.side===T.DoubleSide||m.side===T.FrontSide)&&keepsGeometry(m.onBeforeCompile);

function safeRecord(o){
 const g=o.geometry,m=o.material;
 if(!sources.has(o.name)||!o.isMesh||o.isBatchedMesh||o.isSkinnedMesh||!fixedMaterial(m)||!batchable(m)||
    !g?.attributes.position||g.isInstancedBufferGeometry||Object.keys(g.morphAttributes).length||
    o.instanceColor||o.morphTexture||o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||
    o.onAfterRender!==T.Object3D.prototype.onAfterRender||g.drawRange.start||g.drawRange.count!==Infinity)return null;
 const shape=o.isInstancedMesh?describeInstances(o):describeMesh(g,m.side===T.FrontSide);
 if(!shape)return null;
 return {shape,g,m,side:m.side,p:g.attributes.position,pv:g.attributes.position.version,ix:g.index,iv:g.index?.version};
}

function valid(r,o){
 const {g,m,shape}=r;
 return o.geometry===g&&o.material===m&&m.side===r.side&&fixedMaterial(m)&&
  g.attributes.position===r.p&&r.p.version===r.pv&&g.index===r.ix&&r.ix?.version===r.iv&&
  !g.drawRange.start&&g.drawRange.count===Infinity&&!Object.keys(g.morphAttributes).length&&
  o.matrixWorld.determinant()>0&&(!shape.instanced||o.instanceMatrix===shape.matrices&&
   o.instanceMatrix.version===shape.version&&!o.instanceColor&&!o.morphTexture&&o.count>=0&&o.count<=o.instanceMatrix.count);
}

function makeStream(g){
 const source=g.index?.array,count=g.index?.count??g.attributes.position.count;
 if(g.index&&!source)return null;
 const data=source?source.slice():new (count>=65535?Uint32Array:Uint16Array)(count);
 const attribute=new T.BufferAttribute(data,1).setUsage(T.DynamicDrawUsage);
 const geometry=new T.BufferGeometry();
 for(const [name,a] of Object.entries(g.attributes))geometry.setAttribute(name,a);
 geometry.setIndex(attribute);
 return {source,attribute,geometry,revisions:new WeakMap()};
}

function makeCommands(slots,material,lists,instanced){
 // The proxy never enters the scene, colliders, visibility tests, sort or other render passes.
 const batch=new T.BatchedMesh(Math.max(slots,1),1,1,material);
 batch._multiDrawStarts=new Int32Array(CAP);
 batch._multiDrawCounts=new Int32Array(CAP);
 const heads=new Uint32Array(CAP),old=batch._indirectTexture;
 batch._indirectTexture=new T.DataTexture(heads,32,CAP/32,old.format,old.type);
 batch._indirectTexture.needsUpdate=true;old.dispose();
 const instances=new Int32Array(CAP);
 if(instanced)lists.set(batch._multiDrawCounts,instances);
 return {batch,heads,instances,n:0,changed:false};
}

function append(q,start,count,head,instances){
 const i=q.n++;
 q.batch._multiDrawStarts[i]=start;q.batch._multiDrawCounts[i]=count;q.instances[i]=instances;
 if(q.heads[i]!==head){q.heads[i]=head;q.changed=true;}
}

function submit(q,inner,renderer,camera,scene,geometry,material,source){
 if(!q.n)return;
 const b=q.batch;
 b.geometry=geometry;b.name=source.name;b.receiveShadow=source.receiveShadow;b.matrixWorld.copy(source.matrixWorld);
 b.modelViewMatrix.copy(source.modelViewMatrix);b.normalMatrix.copy(source.normalMatrix);
 b._multiDrawCount=q.n;
 if(q.changed)b._indirectTexture.needsUpdate=true;
 inner.call(renderer,camera,scene,geometry,material,b,null);
}

export async function createGardenClip(scene,renderer,enabled){
 const lists=instancedMultiDraw(renderer);
 if(!lists)return null;
 const records=new WeakMap(),targets=[],folds=new WeakMap(),yieldWork=yieldEvery();
 scene.traverse(o=>{if(sources.has(o.name))targets.push(o);});
 for(const o of targets){const r=safeRecord(o);if(r)records.set(o,r);await yieldWork();}
 const vp=new T.Matrix4(),last=new T.Matrix4(),world=new T.Matrix4();
 let active=null,lost=false,view=0,checked=false;
 renderer.domElement?.addEventListener?.('webglcontextlost',()=>{lost=true;});
 const inner=renderer.renderBufferDirect;
 const main=(camera,s)=>active===camera&&s===scene&&!scene.overrideMaterial&&renderer.getRenderTarget()===null;
 // Read the camera when a real submission reaches us, after three has updated the scene
 // and camera for this render. A teleport, resize or change inside around() takes effect on this frame.
 function beginSubmission(camera){
  if(checked)return;
  checked=true;vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(!last.equals(vp)||!world.equals(camera.matrixWorld)){view++;last.copy(vp);world.copy(camera.matrixWorld);}
 }
 function single(camera,g,m,o,r){
  const {shape}=r;
  let q=r.single;
  if(!q){
   const variant=batchMaterial(m,null,new T.Material().id,shape.instanced?undefined:PLAIN_CHUNK);
   q=r.single=makeCommands(shape.instanced?o.instanceMatrix.count:1,variant.copy,lists,!!shape.instanced);
   q.variant=variant;q.stream=shape.ids?makeStream(g):null;
   if(shape.instanced){
    q.batch._matricesTexture.image.data.set(o.instanceMatrix.array);
    q.batch._matricesTexture.needsUpdate=true;
   }
  }
  if(shape.ids&&!q.stream)return false;
  const ranges=boundedRanges(visibleRanges(shape,o,camera,vp,view,q.stream),CAP),draw=q.stream?.geometry??g;
  const full=shape.instanced?o.count:shape.count;
  if(ranges.length===2&&ranges[0]===0&&ranges[1]===full)return false;
  q.n=0;q.changed=false;
  const bytes=draw.index?.array?.BYTES_PER_ELEMENT??1;
  for(let i=0;i<ranges.length;i+=2){
   const first=ranges[i],n=ranges[i+1]-first;
   if(shape.instanced)append(q,0,g.index.count,first,n);
   else append(q,first*bytes,n,0,1);
  }
  follow(q.variant,true);
  submit(q,inner,renderer,camera,scene,draw,q.variant.copy,o);return true;
 }
 renderer.renderBufferDirect=function(camera,s,g,m,o,group){
  if(!group&&active&&main(camera,s)){
   const r=records.get(o);
   if(r&&g===r.g&&m===r.m&&valid(r,o)){beginSubmission(camera);if(single(camera,g,m,o,r))return;}
  }
  return inner.apply(this,arguments);
 };
 return {enabled,around(camera,draw){
   if(!this.enabled||lost||!camera.isPerspectiveCamera||renderer.shadowMap.enabled||renderer.xr?.isPresenting)return draw();
   const prior=active;active=camera;checked=false;
   try{return draw();}finally{active=prior;checked=false;}
  },
  // Draw-runs has already chosen, ordered, painted and uploaded these members. Repeated subcommands
  // read the original matrix texture and original per-member palette UV. Instance intervals start
  // at head + first surviving instance, so per-instance data stays in its original slot and order.
  folded(camera,set,members,draw){
   if(!active||!main(camera,scene)||members.length>CAP)return false;
   let q=folds.get(set);
   if(q===undefined){
    const selected=set.members.filter(r=>records.has(r.o));
    q=null;
    const compact=selected.some(r=>records.get(r.o).shape.ids);
    // Two members may share a packed geometry when they reuse the same source. Its
    // reserved index interval cannot hold two different eye-cell streams at once.
    const distinct=!compact||new Set(set.members.map(r=>r.start)).size===set.members.length;
    if(selected.length&&distinct){
     q=makeCommands(1,set.v.copy,lists,true);
     q.batch._matricesTexture.dispose();q.batch._matricesTexture=set.batch._matricesTexture;
     q.stream=compact?makeStream(set.batch.geometry):null;
    }
    folds.set(set,q);
   }
   if(!q)return false;
   beginSubmission(camera);
   // A changed or partially replaced source draws the complete original submission.
   for(const member of members){const r=records.get(member.o);if(r&&(!valid(r,member.o)||r.shape.ids&&!q.stream))return false;}
   const geometry=q.stream?.geometry??set.batch.geometry,bytes=geometry.index.array.BYTES_PER_ELEMENT;
   const budget=Math.max(1,Math.floor(CAP/members.length));
   q.n=0;q.changed=false;
   for(const member of members){
    const {o,start,count3,head}=member,r=records.get(o);
    if(!r){append(q,start,count3,head,o.isInstancedMesh?o.count:1);continue;}
    const ranges=boundedRanges(visibleRanges(r.shape,o,camera,vp,view,q.stream,start/bytes),budget);
    for(let i=0;i<ranges.length;i+=2){
     const first=ranges[i],n=ranges[i+1]-first;
     if(r.shape.instanced)append(q,start,count3,head+first,n);
     else append(q,start+first*bytes,n,head,1);
    }
   }
   submit(q,draw,renderer,camera,scene,geometry,set.v.copy,set.batch);return true;
  }};
}
