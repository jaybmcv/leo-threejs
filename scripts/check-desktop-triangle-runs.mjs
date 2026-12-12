import assert from 'node:assert/strict';
import * as T from 'three';
import {triangleRuns} from '../src/v2/desktop-triangle-runs.js';
import {instancedMultiDraw} from '../src/v2/cabin-batches.js';
import {finishCover} from '../src/v2/finish-draw-cover.js';
import {makeRoomCube} from '../src/v2/room-depth-cube.js';
import {encodeOptics} from '../src/v2/room-optics.js';
import {createOwnerHiding,emptyOwnerBake,ownerPath,ownerPrint} from '../src/v2/owner-hiding.js';

const ext={multiDrawElementsWEBGL(){},multiDrawElementsInstancedWEBGL(){}};
const renderer={extensions:{has:()=>true,get:()=>ext},info:{render:{triangles:0}},capabilities:{maxTextureSize:4096}};
const draw=triangleRuns(renderer),lists=instancedMultiDraw(renderer);
const g=new T.SphereGeometry(1,64,48),m=new T.MeshBasicMaterial();
function batch(kind){
 const o=new T.BatchedMesh(8,1,1,m);o.userData[kind]=true;o.geometry=g;
 const instanced=kind!=='phase4Batch';
 o._multiDrawCount=instanced?2:6;
 const h=o._indirectTexture.image.data;
 h.set(instanced?[3,0]:[4,1,3,0,2,5]);
 if(kind==='drawRun')o._initColorsTexture();
 for(let i=0;i<6;i++){
  new T.Matrix4().makeTranslation(i*5,0,i).toArray(o._matricesTexture.image.data,i*16);
  if(o._colorsTexture)o._colorsTexture.image.data[i*4]=i/8;
 }
 o._multiDrawCounts.fill(g.index.count);
 if(instanced)lists.set(o._multiDrawCounts,Int32Array.of(3,3));
 return o;
}
const run=(o,hidden,submit)=>draw(submit,null,null,g,m,o,null,hidden);
function inspect(o,hidden){
 let calls=0;const slots=[],saved=[o._multiDrawStarts,o._multiDrawCounts,o._multiDrawCount,o._indirectTexture,o._matricesTexture,o._colorsTexture];
 run(o,hidden,()=>{
  calls++;
  const lengths=lists.get(o._multiDrawCounts);
  assert(o._multiDrawCount<=saved[2]);
  assert.equal(!!lengths,!o.userData.phase4Batch);
  for(let i=0;i<o._multiDrawCount;i++){
   assert.equal(o._multiDrawStarts[i],0);
   assert.equal(o._multiDrawCounts[i],g.index.count);
   for(let j=0;j<(lengths?.[i]??1);j++){
    const id=o._indirectTexture.image.data[i]+j,slot=o._matricesTexture.image.data[16*id+14];
    if(o._colorsTexture)assert.equal(o._colorsTexture.image.data[4*id],slot/8);
    slots.push(slot);
   }
  }
 });
 assert.equal(calls,slots.length?1:0);
 [o._multiDrawStarts,o._multiDrawCounts,o._multiDrawCount,o._indirectTexture,o._matricesTexture,o._colorsTexture].forEach((x,i)=>assert.equal(x,saved[i]));
 return slots;
}
for(const kind of ['drawRun','cabinBatch','phase4Batch']){
 const o=batch(kind),all=o.userData.phase4Batch?[4,1,3,0,2,5]:[3,4,5,0,1,2];
 assert.deepEqual(inspect(o,()=>false),all);
 const odd=b=>Math.round(b.min.x/5)%2===1;
 assert.deepEqual(inspect(o,odd),all.filter(x=>!(x%2)));
 assert.deepEqual(inspect(o,b=>!odd(b)),all.filter(x=>x%2));
 assert.deepEqual(inspect(o,b=>b.min.x>6),all.filter(x=>x<2));
 assert.deepEqual(inspect(o,odd),all.filter(x=>!(x%2)));
 assert.deepEqual(inspect(o,()=>true),[]);
 assert.throws(()=>run(o,odd,()=>{throw Error('render error');}),/render error/);
 assert.deepEqual(inspect(o,()=>false),all);
 o.matrixWorld.makeTranslation(5,0,0);
 assert.deepEqual(inspect(o,odd),all.filter(x=>x%2));
 o._matricesTexture.image.data[12]=5;o._matricesTexture.needsUpdate=true;
 assert.deepEqual(inspect(o,odd),all.filter(x=>x%2||x===0));
 m.displacementMap=new T.Texture();
 assert.deepEqual(inspect(o,()=>true),all);
 m.displacementMap=null;
 m.onBeforeCompile=()=>{};
 assert.deepEqual(inspect(o,()=>true),all);
 delete m.onBeforeCompile;
 // A changed vertex buffer must invalidate every cached instance bound.
 g.translate(100,0,0);
 assert.deepEqual(inspect(o,b=>b.max.x<90),all);
 g.translate(-100,0,0);
 assert.deepEqual(inspect(o,b=>b.max.x<90),[]);
 o.dispose();
}
// A previously valid wall must stop hiding instances when it disappears.
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100);
const wall=new T.Mesh(new T.PlaneGeometry(40,40),m);
wall.name='Wall';wall.position.z=-5;scene.add(wall);scene.updateMatrixWorld(true);
const eye=[-1,-1,-1,1,1,1],cube=makeRoomCube(eye,[{n:2,u:0,v:1,d:-5,sign:1,l:-20,h:20,b:-20,t:20,edges:[-20,20],strips:[[-20,20]],owner:0}],null,32,true);
const data=emptyOwnerBake('triangle-room');
data.nearMargin=.5;
data.optics={live:true,owners:[[ownerPath(wall,scene),ownerPrint(wall),false]],root:null,
 fields:[[eye,32,encodeOptics(cube,k=>k)]],localFaces:{plates:[],slopes:[]}};
const cover=finishCover(new Map(),scene,()=>true,true);
const entry={},box=new T.Box3(new T.Vector3(-.25,-.25,-10),new T.Vector3(.25,.25,-9)),o=batch('drawRun');
const prev=globalThis.location;
try{
 globalThis.location={search:''};
 const hiding=createOwnerHiding(data,{key:data.key,scene});hiding.resolve();
 function frame(expected){
  let ran=false;
  hiding.around(camera,()=>{cover.begin(camera);assert.equal(!!cover.batchReceiver(o,m)(box,entry,600),expected);ran=true;});
  assert(ran);
 }
 frame(true);frame(true);wall.visible=false;frame(false);
 camera.position.x=2;camera.updateMatrixWorld();wall.visible=true;frame(false);
 camera.position.x=0;camera.updateMatrixWorld();frame(true);
 wall.position.z=-15;wall.updateMatrixWorld();frame(false);
}finally{if(prev===undefined)delete globalThis.location;else globalThis.location=prev;}
console.log('Desktop triangle runs passed for reordered slots, colors, transforms, live walls, fallback and restoration.');

import {viewWorker} from '../src/v2/desktop-view-worker.js';
import {packetRanges} from '../src/v2/desktop-packet-ranges.js';
import {slabRects} from '../src/v2/desktop-slab-rects.js';
{
 // A stair opening through an otherwise continuous soffit must remain
 // open even when the two sides have nearly identical boundaries.
 const g=new T.BufferGeometry(),points=[],indices=[];
 for(let k=0;k<48;k++){
  const z=k/32,Z=(k+1)/32,n=points.length/3;
  if(k===20)continue;
  const w=k%2?1.9:2;
  points.push(0,1,z,w,1,z,0,1,Z,w,1,Z);
  indices.push(n,n+1,n+2,n+1,n+3,n+2);
 }
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('shipPart',new T.Uint8BufferAttribute(new Uint8Array(points.length/3).fill(3),1));g.setIndex(indices);
 const slabs=slabRects(g);
 assert.equal(slabs.length,2);
 assert(slabs.every(s=>s.t<=1.90001&&(s.h<=20/32||s.l>=21/32)));
 g.attributes.shipPart.array.fill(7);
 assert.deepEqual(slabRects(g),[]);
}
{
 // A single material may split a run, but a mixed shader needs a row
 // for each draw ID even when the corresponding geometry disappears.
 const a=packetRanges(b=>b.min.x>1);
 const p=new T.Float32BufferAttribute([0,0,0,3,0,0],3);
 p.count=3000001; // tiny fixture for the shared position pool
 const g=new T.BufferGeometry().setAttribute('position',p);
 const n=64*3;
 g.setIndex(Array.from({length:5*n},(_,k)=>Math.floor(k/n)%2));
 const q=a.ranges(g,1),r=a.visible(q,3,4*n-3),empty=a.visible(q,n,n);
 assert.deepEqual(r.pieces,[3,n,2*n,3*n]);assert.equal(r.total,2*n-3);
 const mixed=a.trim([empty,r,null],[0,12,400],[n,4*n-3,60],3,4,false);
 assert.deepEqual([...mixed.counts.slice(0,mixed.n)],[0,3*n-3,60]);
 const split=a.trim([empty,r,null],[0,12,400],[n,4*n-3,60],3,4,true);
 assert.deepEqual([...split.starts.slice(0,split.n)],[12,8*n,400]);
 assert.deepEqual([...split.counts.slice(0,split.n)],[n-3,n,60]);
 assert.equal(a.ranges(g,2).rows.size,0);
 p.setX(1,0);p.needsUpdate=true;
 assert.equal(a.visible(a.ranges(g,2),n,n).total,n);
}
import {instanceRows} from '../src/v2/desktop-view-instances.js';

{
 // Exercise the same self-contained function used by the Blob worker.
 const msgs=[],scope={postMessage:m=>msgs.push(m)};
 viewWorker(scope);
 const matrix=new T.Matrix4().makePerspective(-1,1,1,-1,1,1000).toArray();
 function submit(pos,{side=2,planes=[],order=1,shape={},instances=false,offsets=[0]}={}){
  const rows=offsets.flatMap((x,i)=>[i,0,pos.length/3,...new T.Matrix4().makeTranslation(x,0,0).toArray()]);
  const group={key:7,id:1,precise:true,rows,side,instances,shape:{pos,...shape}};
  msgs.length=0;
  scope.onmessage({data:{version:9,matrix,near:1,far:1000,eye:[0,0,0],width:1600,height:900,order,solids:[],planes,groups:[group]}});
  assert.equal(msgs[1].done,true);assert.equal(msgs[0].version,9);
  return msgs[0];
 }
 const tri=[-1,-1,-5, 1,-1,-5, 0,1,-5];
 assert.deepEqual([...submit(tri,{side:0}).ix],[0,1,2]);
 assert.equal(submit(tri,{side:1}).ix.length,0);
 assert.deepEqual([...submit(tri,{shape:{sides:[0,1,2]},offsets:[0,0,0]}).cuts],[3,3,6]);
 assert.deepEqual([...submit(tri,{instances:true,offsets:[0,100,0]}).cuts],[1,1,2]);
 const wall={n:2,u:0,v:1,l:-2,h:2,b:-2,t:2,d:-3};
 assert.equal(submit(tri,{planes:[wall]}).ix.length,0);
 assert.equal(submit(tri,{planes:[{...wall,h:0}]}).ix.length,3);
 assert.equal(submit(tri,{planes:[{...wall,d:-9}]}).ix.length,3);
 const tiny=[0,0,-100,.001,0,-100,0,.001,-100];
 assert.equal(submit(tiny).ix.length,0);
 assert.equal(submit(tiny,{order:0}).ix.length,3);
 assert.deepEqual([...submit(tiny,{shape:{ix:[801,996,801],packed:true,moved:[1,1,1]}}).ix],[801,996,801]);
 for(const flip of [1,-1])for(let j=0;j<4;j++){
  const x=[.375,.875,.125,.625][flip===1?j:3-j]*100/800,y=(j+.5)*.25*100/450;
  assert.equal(submit([x-.01,y-.01,-100,x+.01,y-.01,-100,x,y+.01,-100],{order:flip}).ix.length,3);
 }
 const g=new T.BoxGeometry(),o=new T.InstancedMesh(g,new T.MeshBasicMaterial(),500);
 const saved=o.instanceMatrix,carrier=new T.BufferGeometry(),rows=instanceRows(),q={obj:o};
 const field={prepare:()=>q,select:()=>-1};rows.attach(carrier);
 const run=()=>rows.draw(field,()=>o.count,o,g,o.material);
 assert.equal(run(),500);
 rows.send(q,new Int32Array(500).fill(1));
 assert.equal(run(),500);
 for(const a of Object.values(carrier.attributes))a.onUploadCallback();
 assert.equal(run(),1);assert.equal(o.instanceMatrix,saved);assert.equal(o.count,500);
 o.instanceMatrix.needsUpdate=true;assert.equal(run(),500);
}

import {viewIndices} from '../src/v2/desktop-view-indices.js';
import {fillUnresolved} from '../src/v2/desktop-packet-ranges.js';

{
 // A changing draw in a mixed packet must not discard its neighbours'
 // visibility results. Preserve original (16-bit) indices and draw slots.
 const src=new T.Uint16BufferAttribute([4,1,8,5,2,3,3,6,9],1);
 const dst=new T.Uint32BufferAttribute([11,12,13,0,0,0,0,0,0],1);
 const q={raw:new Map(),rawEnd:3,g:{index:src},packet:{index:dst},ids:new Int32Array([0,-1,1])};
 const fill=(start,count)=>fillUnresolved(q,[0,start,0],[3,count,0],3,2);
 assert(fill(6,6));
 assert.deepEqual([...q.ids],[0,-4,1]);
 assert.deepEqual([...dst.array],[11,12,13,5,2,3,3,6,9]);
 q.ids[1]=-1;
 assert(fill(6,3));assert.equal(q.ids[1],-4);
 assert.equal(dst.version,1);
 q.ids[1]=-1;
 assert.equal(fill(0,3),false);
 assert.equal(q.rawEnd,9);assert.equal(dst.version,1);
 assert.equal(fillUnresolved(undefined,[],[],0,4),false);
}

{
 // Worker messages are asynchronous. Returning after a camera rotation,
 // changing a transform, or appending an unseen slot must fail open.
 const pending=[],originalWorker=globalThis.Worker;
 globalThis.Worker=class{
  postMessage(request){
   if(request.groups)pending.push((ids=[0,1,2])=>{
    const {version,groups:[{key,id}]}=request;
    this.onmessage({data:{version,key,id,ix:new Uint32Array(ids),cuts:new Int32Array([ids.length])}});
    this.onmessage({data:{version,done:true}});
   });
  }
 };
 try{
  const c=new T.PerspectiveCamera(65,1,.1,500);
  const field=viewIndices({}),vp=new T.Matrix4(),g=new T.BoxGeometry(),m=new T.MeshBasicMaterial(),o=new T.Mesh(g,m);
  function collect(travel=false){
   c.updateMatrixWorld(true);
   vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
   field.begin(c,[],0,{sources:[]},vp,c.position,travel);
   return field.prepare(o,g,m,2,17000);
  }
  function settle(){collect();collect();collect();return collect();}
  const select=(q,slot=0,matrix=o.matrixWorld)=>field.select(q,slot,0,36,matrix);
  assert.equal(select(settle()),-1);
  await Promise.resolve();
  c.rotation.y=.4;collect();pending.shift()();
  assert.equal(select(settle()),-1);
  await Promise.resolve();
  pending.shift()();
  const fresh=collect();
  assert.equal(select(fresh),0);
  assert.equal(select(fresh,1),-1);
  assert.equal(select(fresh,0,new T.Matrix4().makeTranslation(.01,0,0)),-1);
  assert.equal(select(collect()),0);
  c.aspect=1.1;c.updateProjectionMatrix();
  assert.equal(select(collect()),-1);
  assert.equal(select(settle()),-1);
  c.position.z+=.3;
  const start=collect(true);
  assert(start.motion);
  c.position.x+=.5;c.rotation.y+=.055;
  assert.equal(collect(true),start);
  c.rotation.y+=.3;
  const wide=collect(true);
  assert.notEqual(wide,start);
  c.rotation.y+=1;
  assert.equal(collect(true),wide);
  c.position.x+=6;
  assert.notEqual(collect(true),wide);
  const back=collect(true);
  c.position.y+=.5;
  assert.notEqual(collect(true),back);
 }finally{
  if(originalWorker===undefined)delete globalThis.Worker;else globalThis.Worker=originalWorker;
 }
}
import {motionVolume} from '../src/v2/desktop-motion.js';
import {motionClip} from '../src/v2/desktop-motion-clip.js';
{
 const c=new T.PerspectiveCamera(70,16/9,.1,500),vp=c.projectionMatrix;
 const planes=new T.Frustum().setFromProjectionMatrix(vp).planes.slice(0,4).map(p=>p.normal.toArray());
 const shape={center:[0,0,0],planes,near:.1,radius:1,rise:.2,rotation:.2,cover:[]};
 const slab={n:2,u:0,v:1,d:-3,l:-2,h:2,b:-1,t:1};
 const volume=motionVolume({...shape,cover:[slab]});
 function check(x,z){
  volume.a.set([x,0,z,x+.05,0,z,x,.05,z]);
  return volume.hide(2);
 }
 assert(check(0,-6),'A full shadow behind a certified rectangle');
 assert(!check(0,-2),'In front of a solid');
 assert(!check(3.2,-6),'The near edge could be exposed while walking');
 assert(!check(6.8,-5),'The edge of the frame could rotate into view');
 assert(check(35,-5),'Outside every heading in the cone');

 // Repeatedly switch the same index range between a hole and an opaque
 // surface. Restoring it must read immutable source indices.
 const count=108,ix=Uint32Array.from({length:count},(_,i)=>i);
 const q={obj:{},packet:{index:new T.BufferAttribute(ix.slice(),1)},original:ix,visibleBlocks:new Uint16Array(5),
  boxes:new Float32Array([0,0,-6,.1,.1,.1,0,0,-1,.1,.1,.1,0,0,-5,.1,.1,.1])};
 const data=new Float32Array(64*36).fill(2),trim=motionClip({data,W:64,H:36});
 assert.equal(trim(q,0,0,count,vp),36);
 assert.deepEqual(q.packet.index.array.slice(0,36),ix.slice(36,72));
 const before=q.packet.index.version;
 assert.equal(trim(q,0,0,count,vp),36);
 assert.equal(q.packet.index.version,before);
 data[18*64+32]=Infinity;
 assert.equal(trim(q,0,0,count,vp),108);
 assert.deepEqual(q.packet.index.array,ix);

 const seen=[],scope={postMessage(x){seen.push(x);}};
 viewWorker(scope,motionVolume);
 const rows=new Float64Array(19);rows[2]=720;new T.Matrix4().toArray(rows,3);
 const pos=new Float32Array(2160),moved=new Uint8Array(720);
 for(let j=0;j<pos.length;j+=9)pos.set([0,0,-4,.2,0,-4,0,.2,-4],j);
 moved[0]=1;
 scope.onmessage({data:{width:1920,height:1080,near:.1,far:500,eye:shape.center,motion:shape,version:-1,
  groups:[{id:-3,side:2,rows,shape:{ix:Uint32Array.from({length:720},(_,i)=>i),pos,packed:true,moved}}]}});
 const result=seen[0];assert.equal(result.boxes.length,120);
 data.fill(2);
 const item={...q,original:result.ix,boxes:result.boxes,visibleBlocks:new Uint16Array(21),packet:{index:new T.BufferAttribute(result.ix.slice(),1)}};
 assert.equal(trim(item,0,0,720,vp),36,'A shifted vertex protects its block');
 // The same tiny triangle can cover a sample after a fraction of a
 // pixel of camera motion. Include a split inside a 12-triangle block.
 const cam=new T.PerspectiveCamera(90,1,.1,500);
 const pts=new Float32Array(9),x0=20*.375/512,y0=20*.125/512;
 pts.set([x0-.00015,y0-.00015,-20,x0+.00015,y0-.00015,-20,x0,y0+.00015,-20]);
 const source=Uint32Array.from({length:168},(_,i)=>i%3);
 const draw={obj:{},original:source,visibleBlocks:new Uint16Array(7),
  packet:{index:new T.BufferAttribute(source.slice(),1)},boxes:new Float32Array(30),
  fine:new Uint16Array(5).fill(4095),p:{array:pts},rows:new Float64Array(38),width:1024,height:1024,order:1};
 for(let i=0;i<30;i+=6)draw.boxes.set([0,0,-20,.02,.02,.02],i);
 for(const k of [3,22])new T.Matrix4().toArray(draw.rows,k);
 data.fill(Infinity);
 for(const k of [0,1]){
  assert.equal(trim(draw,k,k*84,84,cam.projectionMatrix),84);
  const next=cam.projectionMatrix.clone().multiply(new T.Matrix4().makeTranslation(.25*20/512,0,0));
  assert.equal(trim(draw,k,k*84,84,next),0);
  assert.equal(trim(draw,k,k*84,84,cam.projectionMatrix),84);
 }
 assert.deepEqual(source,draw.packet.index.array);
}
import {cubeEnvelopeHides} from '../src/v2/cube-envelope.js';
{
 const d=new Float32Array(6*64*64).fill(1),c={size:64,scale:1,depth:d};
 const b={min:{x:-3,y:-3,z:-11},max:{x:3,y:3,z:-10}};
 const hides=(ok,limit)=>cubeEnvelopeHides(c,[0,0,0],b,.2,100,ok,3600,()=>true,limit);
 assert(hides(()=>true,1));
 assert(!hides(()=>false,1));
 assert(hides(()=>false,1800));
}
console.log('Desktop camera, motion, depth, sample fallback and instance upload checks passed.');
