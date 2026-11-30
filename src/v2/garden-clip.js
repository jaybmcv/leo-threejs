import * as T from 'three';
import {batchMaterial,batchable,follow,instancedMultiDraw,PLAIN_CHUNK} from './cabin-batches.js';
import {boundedRanges} from './garden-clip-geometry.js';
import {HELD} from './floor-occlusion.js';
import {buildAtlas,describeImmutable,eyeRegion,localRegion,treeRanges} from './garden-immutable.js';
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
 const shape=describeImmutable(o,m.side===T.FrontSide,o.name==='P6_atrium_gardens'&&m.side===T.DoubleSide);
 if(!shape)return null;
 return {shape,g,m,side:m.side,p:g.attributes.position,pv:g.attributes.position.version,ix:g.index,iv:g.index?.version,bytes:g.index?.array?.BYTES_PER_ELEMENT??1,
  atlas:shape.variants.length?buildAtlas(g,[{shape,offset:0}],false):null};
}

function valid(r,o){
 const {g,m,shape}=r;
 return o.geometry===g&&o.material===m&&m.side===r.side&&fixedMaterial(m)&&
  g.attributes.position===r.p&&r.p.version===r.pv&&g.index===r.ix&&r.ix?.version===r.iv&&
  !g.drawRange.start&&g.drawRange.count===Infinity&&!Object.keys(g.morphAttributes).length&&
  o.matrixWorld.determinant()>0&&(!shape.instanced||o.instanceMatrix===shape.matrices&&
   o.instanceMatrix.version===shape.version&&!o.instanceColor&&!o.morphTexture&&o.count>=0&&o.count<=o.instanceMatrix.count);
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
 if(renderer.isWebGPURenderer||!renderer.extensions?.has?.('WEBGL_multi_draw'))return null;
 const lists=instancedMultiDraw(renderer);
 if(!lists)return null;
 const records=new WeakMap(),targets=[],folds=new WeakMap(),yieldWork=yieldEvery();
 scene.traverse(o=>{if(sources.has(o.name))targets.push(o);});
 for(const o of targets){const r=safeRecord(o);if(r)records.set(o,r);await yieldWork();}
 const vp=new T.Matrix4(),last=new T.Matrix4(),world=new T.Matrix4();
 let active=null,lost=false,view=0,checked=false,inRegion=false,skipped=0;
 renderer.domElement?.addEventListener?.('webglcontextlost',()=>{lost=true;});
 const inner=renderer.renderBufferDirect;
 const main=(camera,s)=>active===camera&&s===scene&&!scene.overrideMaterial&&renderer.getRenderTarget()===null;
 // Read the camera when a real submission reaches us, after three has updated the scene
 // and camera for this render. A teleport, resize or change inside around() takes effect on this frame.
 function beginSubmission(camera){
  if(checked)return inRegion;
  checked=true;vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(!last.equals(vp)||!world.equals(camera.matrixWorld)){view++;last.copy(vp);world.copy(camera.matrixWorld);}
  const e=camera.matrixWorld.elements;
  inRegion=eyeRegion(e[12],e[13],e[14])!==-1;return inRegion;
 }
 function variantFor(d,o,camera){
  if(!d.variants.length)return null;
  if(d.view===view&&d.world?.equals(o.matrixWorld))return d.variant;
  const variant=d.variants[localRegion(o,camera)];
  return variant&&variant.count<d.count?variant:null;
 }
 function single(camera,g,m,o,r){
  const {shape}=r;
  let q=r.single;
  if(!q){
   const variant=batchMaterial(m,null,new T.Material().id,shape.instanced?undefined:PLAIN_CHUNK);
   q=r.single=makeCommands(shape.instanced?o.instanceMatrix.count:1,variant.copy,lists,!!shape.instanced);
   q.variant=variant;
   if(shape.instanced){
    q.batch._matricesTexture.image.data.set(o.instanceMatrix.array);
    q.batch._matricesTexture.needsUpdate=true;
   }
  }
  const v=variantFor(shape,o,camera),atlas=v?r.atlas:null;
  if(v&&!atlas)return false;
  const ranges=boundedRanges(treeRanges(shape,o,vp,view,v),CAP),draw=atlas?.geometry??g;
  const full=shape.instanced?o.count:shape.count;
  if(!full)return false;
  if(!ranges.length){
   // Restore the one original call to the dense-view demand. HELD preserves the floor
   // witness notification for a source whose complete original range had no visible samples.
   skipped++;return HELD;
  }
  if(ranges.length===2&&ranges[0]===0&&ranges[1]===full)return false;
  q.n=0;q.changed=false;
  const bytes=atlas?.bytes??r.bytes,base=atlas?atlas.offsets.get(v):0;
  for(let i=0;i<ranges.length;i+=2){
   const first=ranges[i],n=ranges[i+1]-first;
   if(shape.instanced)append(q,0,g.index.count,first,n);
   else append(q,(base+first)*bytes,n,0,1);
  }
  follow(q.variant,true);
  submit(q,inner,renderer,camera,scene,draw,q.variant.copy,o);return true;
 }
 renderer.renderBufferDirect=function(camera,s,g,m,o,group){
  if(!group&&active&&main(camera,s)){
   const r=records.get(o);
   if(r&&g===r.g&&m===r.m&&valid(r,o)&&beginSubmission(camera)){
    const result=single(camera,g,m,o,r);
    if(result)return result===HELD?HELD:undefined;
   }
  }
  return inner.apply(this,arguments);
 };
 return {enabled,get skipped(){return skipped;},around(camera,draw){
   skipped=0;
   if(!this.enabled||lost||!camera.isPerspectiveCamera||renderer.shadowMap.enabled||renderer.xr?.isPresenting)return draw();
   const prior=active;active=camera;checked=false;
   try{return draw();}finally{active=prior;checked=false;}
  },
  // Called during draw-run preparation, before any walk frames. Every region shares one static index upload.
  prepareSet(set){
   const entries=[];
   const bytes=set.batch.geometry.index.array.BYTES_PER_ELEMENT;
   for(const member of set.members){
    const r=records.get(member.o);if(r)entries.push({shape:r.shape,offset:member.start/bytes});
   }
   if(!entries.length)return;
   const q=makeCommands(1,set.v.copy,lists,true);
   q.sourceBytes=bytes;
   q.batch._matricesTexture.dispose();q.batch._matricesTexture=set.batch._matricesTexture;
   q.atlas=entries.some(e=>e.shape.variants.length)?buildAtlas(set.batch.geometry,entries,true):null;
   folds.set(set,q);
  },
  // Draw-runs has already chosen, ordered, painted and uploaded these members. Repeated subcommands
  // read the original matrix texture and original per-member palette UV. Instance intervals start
  // at head + first surviving instance, so per-instance data stays in its original slot and order.
  folded(camera,set,members,draw){
   if(!active||!main(camera,scene)||members.length>CAP)return false;
   const q=folds.get(set);
   if(!q||!beginSubmission(camera))return false;
   // A changed or partially replaced source draws the complete original submission.
   for(const member of members){const r=records.get(member.o);if(r&&!valid(r,member.o))return false;}
   const geometry=q.atlas?.geometry??set.batch.geometry,bytes=q.atlas?.bytes??q.sourceBytes;
   const budget=Math.max(1,Math.floor(CAP/members.length));
   q.n=0;q.changed=false;
   for(const member of members){
    const {o,start,count3,head}=member,r=records.get(o);
    if(!r){append(q,start,count3,head,o.isInstancedMesh?o.count:1);continue;}
    const v=variantFor(r.shape,o,camera);
    if(v&&!q.atlas)return false;
    const base=v?q.atlas.offsets.get(v)*bytes:start;
    const ranges=boundedRanges(treeRanges(r.shape,o,vp,view,v),budget);
    for(let i=0;i<ranges.length;i+=2){
     const first=ranges[i],n=ranges[i+1]-first;
     if(r.shape.instanced)append(q,start,count3,head+first,n);
     else append(q,base+first*bytes,n,head,1);
    }
   }
   // Draw-runs already counts members.length-1. The entire missing native row is one more.
   if(!q.n){skipped++;return true;}
   submit(q,draw,renderer,camera,scene,geometry,set.v.copy,set.batch);return true;
  }};
}
