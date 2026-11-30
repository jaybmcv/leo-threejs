import * as T from 'three';
import {batchMaterial,batchable,follow,instancedMultiDraw,PLAIN_CHUNK} from './cabin-batches.js';
import {boundedRanges} from './garden-clip-geometry.js';
import {HELD} from './floor-occlusion.js';
import {buildAtlas,describeImmutable,eyeRegion,localRegion,treeRanges} from './garden-immutable.js';
import {keepsGeometry} from './shader-hooks.js';
import {yieldEvery} from './yield-to-page.js';

const CAP=256, DIRECT_FRONT_CAP=16;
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
 const attributes=Object.entries(g.attributes).map(([name,a])=>({name,a,version:a.version}));
 return {shape,g,m,side:m.side,attributes,ix:g.index,iv:g.index?.version,bytes:g.index?.array?.BYTES_PER_ELEMENT??1,
  atlas:shape.variants.length?buildAtlas(g,[{shape,offset:0}],false):null};
}

function valid(r,o){
 const {g,m,shape}=r;
 // The private atlas refers to the attributes captured when it was prepared.
 // A replacement, revision or added shader input returns this source to its original path.
 let count=0;for(const name in g.attributes)count++;
 if(count!==r.attributes.length)return false;
 for(const a of r.attributes)if(g.attributes[a.name]!==a.a||a.a.version!==a.version)return false;
 return o.geometry===g&&o.material===m&&m.side===r.side&&fixedMaterial(m)&&
  g.index===r.ix&&r.ix?.version===r.iv&&
  !g.drawRange.start&&g.drawRange.count===Infinity&&!Object.keys(g.morphAttributes).length&&
  o.matrixWorld.determinant()>0&&(!shape.instanced||o.instanceMatrix===shape.matrices&&
   o.instanceMatrix.version===shape.version&&!o.instanceColor&&!o.morphTexture&&o.count>=0&&o.count<=o.instanceMatrix.count);
}

// A row may recur at the same camera with a different membership, order or instance window.
// Keep the input to the last native command list. The instance-matrix texture itself remains live.
function sameMember(s,r){
 const o=r.o,g=o.geometry,m=o.material,instances=o.instanceMatrix;
 return s&&s.member===r&&s.start===r.start&&s.count===r.count3&&s.head===r.head&&
  s.geometry===g&&s.index===g.index&&s.indexVersion===g.index?.version&&
  s.material===m&&s.materialVersion===m.version&&s.shader===m.onBeforeCompile&&
  s.instances===instances&&s.version===instances?.version&&s.instanceCount===o.count&&s.world.equals(o.matrixWorld);
}
function remember(s,r){
 const o=r.o,g=o.geometry,m=o.material;
 s.member=r;s.start=r.start;s.count=r.count3;s.head=r.head;s.geometry=g;s.index=g.index;
 s.indexVersion=g.index?.version;s.material=m;s.materialVersion=m.version;s.shader=m.onBeforeCompile;
 s.instances=o.instanceMatrix;s.version=o.instanceMatrix?.version;s.instanceCount=o.count;s.world.copy(o.matrixWorld);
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
 if(q.changed){b._indirectTexture.needsUpdate=true;q.changed=false;}
 inner.call(renderer,camera,scene,geometry,material,b,null);
}

export async function createGardenClip(scene,renderer,enabled){
 if(renderer.isWebGPURenderer||!renderer.extensions?.has?.('WEBGL_multi_draw'))return null;
 const lists=instancedMultiDraw(renderer);
 if(!lists)return null;
 const records=new WeakMap(),directSources=new WeakMap(),targets=[],yieldWork=yieldEvery();
 scene.traverse(o=>{if(sources.has(o.name))targets.push(o);});
 for(const o of targets){const r=safeRecord(o);if(r)records.set(o,r);await yieldWork();}
 const vp=new T.Matrix4(),last=new T.Matrix4(),world=new T.Matrix4();
 let active=null,lastCamera=null,lost=false,view=0,checked=false,inRegion=false,skipped=0;
 renderer.domElement?.addEventListener?.('webglcontextlost',()=>{lost=true;});
 const inner=renderer.renderBufferDirect;
 const main=(camera,s)=>active===camera&&s===scene&&!scene.overrideMaterial&&renderer.getRenderTarget()===null;
 // Read the camera when a real submission reaches us, after three has updated the scene
 // and camera for this render. A teleport, resize or change inside around() takes effect on this frame.
 function beginSubmission(camera){
  if(checked)return inRegion;
  checked=true;vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(camera!==lastCamera||!last.equals(vp)||!world.equals(camera.matrixWorld)){view++;lastCamera=camera;last.copy(vp);world.copy(camera.matrixWorld);}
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
   q.variant=variant;q.state={world:new T.Matrix4()};q.member={o};q.view=-1;
   if(shape.instanced){
    q.batch._matricesTexture.image.data.set(o.instanceMatrix.array);
    q.batch._matricesTexture.needsUpdate=true;
   }
  }
  if(q.view!==view||!sameMember(q.state,q.member)){
   q.view=-1;
   const v=variantFor(shape,o,camera),atlas=v?r.atlas:null;
   if(v&&!atlas)return false;
   const cap=!shape.instanced&&r.side===T.FrontSide?DIRECT_FRONT_CAP:CAP;
   const ranges=boundedRanges(treeRanges(shape,o,vp,view,v),cap);
   const full=shape.instanced?o.count:shape.count;
   q.original=!full||(ranges.length===2&&ranges[0]===0&&ranges[1]===full);
   q.geometry=atlas?.geometry??g;q.n=0;
   if(!q.original){
    const bytes=atlas?.bytes??r.bytes,base=atlas?atlas.offsets.get(v):0;
    for(let i=0;i<ranges.length;i+=2){
     const first=ranges[i],n=ranges[i+1]-first;
     if(shape.instanced)append(q,0,g.index.count,first,n);
     else append(q,(base+first)*bytes,n,0,1);
    }
   }
   remember(q.state,q.member);q.view=view;
  }
  if(q.original)return false;
  if(!q.n){
   // Restore the one original call to the dense-view demand. HELD preserves the floor
   // witness notification for a source whose complete original range had no visible samples.
   skipped++;return HELD;
  }
  follow(q.variant,true);
  submit(q,inner,renderer,camera,scene,q.geometry,q.variant.copy,o);return true;
 }
 for(const o of targets){
  const r=records.get(o);if(!r)continue;
  directSources.set(o,function(camera,s,g,m,o,group){
   if(!group&&active&&main(camera,s)&&g===r.g&&m===r.m&&valid(r,o)&&beginSubmission(camera)){
    const result=single(camera,g,m,o,r);
    if(result)return result===HELD?HELD:undefined;
   }
   return inner.apply(this,arguments);
  });
 }
 // With draw-runs enabled, its existing original/folded dispatch calls only prepared sources.
 // A standalone renderer and a third-party wrapper installed between the two keep this fallback.
 function standalone(camera,s,g,m,o){return (directSources.get(o)??inner).apply(this,arguments);}
 renderer.renderBufferDirect=standalone;
 return {enabled,get skipped(){return skipped;},around(camera,draw){
   skipped=0;
   if(!this.enabled||lost||!camera.isPerspectiveCamera||renderer.shadowMap.enabled||renderer.xr?.isPresenting)return draw();
   const prior=active;active=camera;checked=false;
   try{return draw();}finally{active=prior;checked=false;}
  },
  // Called during draw-run preparation, before any walk frames. Every region shares one static index upload.
  nativeDispatch(current){return current===standalone?{inner,sources:directSources}:null;},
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
   for(const member of set.members){
    const r=records.get(member.o);
    if(r){member.gardenSource=r;member.gardenHeader={start:member.start,count:member.count3,head:member.head};}
   }
   q.states=[];q.view=-1;
   set.gardenDraw=(camera,members,draw)=>folded(camera,set,q,members,draw);
  },
 };
 function folded(camera,set,q,members,draw){
   if(!active||!main(camera,scene)||members.length>CAP)return false;
   if(!beginSubmission(camera))return false;
   // A changed or partially replaced source draws the complete original submission.
   let reuse=q.view===view&&q.inputCount===members.length&&q.materialVersion===set.v.copy.version;
   for(let i=0;i<members.length;i++){
    const member=members[i],r=member.gardenSource;
    if(r){
     const h=member.gardenHeader;
     if(h.start!==member.start||h.count!==member.count3||h.head!==member.head||!valid(r,member.o))return false;
    }
    if(reuse&&!sameMember(q.states[i],member))reuse=false;
   }
   const geometry=q.atlas?.geometry??set.batch.geometry,bytes=q.atlas?.bytes??q.sourceBytes;
   if(!reuse){
    const budget=Math.max(1,Math.floor(CAP/members.length));
    q.view=-1;q.n=0;
    for(let k=0;k<members.length;k++){
     const member=members[k],{o,start,count3,head}=member,r=member.gardenSource;
     remember(q.states[k]??={world:new T.Matrix4()},member);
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
    q.view=view;q.inputCount=members.length;q.materialVersion=set.v.copy.version;
   }
   // Draw-runs already counts members.length-1. The entire missing native row is one more.
   if(!q.n){skipped++;return true;}
   submit(q,draw,renderer,camera,scene,geometry,set.v.copy,set.batch);return true;
 }
}
