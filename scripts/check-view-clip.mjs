// The main pass's cut of the big merged draws to the blocks inside the camera's side planes (src/v2/view-clip.js), on a
// stand-in renderer: nothing that reaches the view is ever left out, what is drawn stays in order inside what was
// submitted, a deck kind's row gets its own lists back after the draw, and every other pass draws as before.
import assert from 'node:assert/strict';
import * as T from 'three';
import fs from 'node:fs';
import {createViewClip,weakGpu} from '../src/v2/view-clip.js';
import {rememberMergedBounds} from '../src/v2/draw-bounds.js';
import {HELD} from '../src/v2/floor-occlusion.js';

let passed=0;const pass=name=>{passed++;console.log('PASS',name);};

// A ship-like merge: little boxes on a 400 x 60 m plan over 8 decks, room by room along the ship (as merges by source
// are), each room's boxes in an order that wanders inside it.
function merge(seed,count=3000){
 let s=seed;const rand=()=>(s=(s*1103515245+12345)%2147483648)/2147483648;
 const pos=[],idx=[];
 for(let i=0;i<count;i++){
  const room=Math.floor(i/25),x=-200+(room*25/count)*400+rand()*10,z=(rand()-.5)*60,y=Math.floor(rand()*8)*4-16,w=.5+rand()*6,h=.5+rand()*3,d=.5+rand()*6,b=pos.length/3;
  for(const [cx,cy,cz] of [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]])pos.push(x+cx*w,y+cy*h,z+cz*d);
  for(const f of [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[3,7,6],[3,6,2],[0,4,7],[0,7,3],[1,2,6],[1,6,5]])idx.push(b+f[0],b+f[1],b+f[2]);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(new T.Uint32BufferAttribute(idx,1));
 return g;
}
// A stand-in renderer: records what reaches three's renderBufferDirect and any multi-draw issued after it.
function fakeRenderer(){
 const log=[];
 // The bound index is the last drawn geometry's (three binds a mesh's vertex array, and with it its index, to draw it).
 let bound=null;const gl={UNSIGNED_INT:5125,UNSIGNED_SHORT:5123,UNSIGNED_BYTE:5121,TRIANGLES:4,ELEMENT_ARRAY_BUFFER:34963,BUFFER_SIZE:34660,getBufferParameter:()=>bound?bound.count*bound.bytes:0};
 const multi={multiDrawElementsWEBGL:(mode,counts,co,type,offsets,oo,n)=>{const last=log.at(-1);for(let i=0;i<n;i++)last.ranges.push(offsets[oo+i]/(type===5125?4:2),offsets[oo+i]/(type===5125?4:2)+counts[co+i]);}};
 const r={info:{render:{frame:1,triangles:0,calls:0}},xr:{isPresenting:false},shadowMap:{enabled:false},getRenderTarget:()=>null,getContext:()=>gl,extensions:{get:k=>k==='WEBGL_multi_draw'?multi:null,has:k=>k==='WEBGL_multi_draw'},log};
 r.renderBufferDirect=function(cam,world,g,m,o,group){
  // As three r187: a range with nothing in it returns before the mesh's vertex array (and index) is bound.
  if(!o.isBatchedMesh){const a=Math.max(g.drawRange.start,group?group.start:0),z=Math.min(g.index.count,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);if(z<=a)return;}
  bound={count:g.index.count,bytes:g.index.bytes??g.index.array.BYTES_PER_ELEMENT};
  const ranges=[];
  if(o.isBatchedMesh){for(let i=0;i<o._multiDrawCount;i++)ranges.push(o._multiDrawStarts[i]/4,o._multiDrawStarts[i]/4+o._multiDrawCounts[i]);}
  else{const a=Math.max(g.drawRange.start,group?group.start:0),z=Math.min(g.index.count,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);ranges.push(a,z);}
  log.push({o,ranges,group:group?{...group}:null});r.info.render.calls++;
 };
 return r;
}
// Whether a triangle can reach the view: not wholly outside one of the camera's four side planes.
function inView(camera,world,g,t){
 const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(world),p=g.attributes.position,ix=g.index;
 const c=[0,1,2].map(k=>new T.Vector4().fromBufferAttribute(p,ix.getX(t+k)).setW(1).applyMatrix4(vp));
 return ![v=>v.x<-v.w,v=>v.x>v.w,v=>v.y<-v.w,v=>v.y>v.w].some(out=>c.every(out));
}
const covered=(ranges,t)=>{for(let i=0;i<ranges.length;i+=2)if(t>=ranges[i]&&t+3<=ranges[i+1])return true;return false;};
function checkOrdered(ranges,a,z){for(let i=0;i<ranges.length;i+=2){assert.ok(ranges[i]%3===0&&ranges[i+1]%3===0,'whole triangles');assert.ok(ranges[i]>=a&&ranges[i+1]<=z&&ranges[i]<ranges[i+1],'inside what was submitted');if(i)assert.ok(ranges[i]>=ranges[i-1],'in index order');}}

const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,16/9,.05,2000);
const look=(x,y,z,yaw,pitch=0)=>{camera.position.set(x,y,z);camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld(true);camera.updateProjectionMatrix();};
const poses=[[0,0,0,0],[0,0,0,Math.PI/2],[150,-8,10,Math.PI*.8,-.2],[-180,4,-20,-.3,.3],[0,40,0,0,-1.2],[60,-2,0,Math.PI,0]];

{// Plain meshes, world-space and moved.
 const kindGeo=merge(7),plain=merge(11,1500),moved=merge(13,1500);
 const bands={kinds:[{geometry:kindGeo}],root:new T.Group()};const mesh=new T.Mesh(plain,new T.MeshBasicMaterial());bands.root.add(mesh);
 const facade=new T.Group(),fm=new T.Mesh(moved,new T.MeshBasicMaterial());fm.position.set(20,3,-5);fm.rotation.set(.1,.7,0);fm.scale.set(1.2,1,.9);facade.add(fm);
 scene.add(bands.root,facade);scene.updateMatrixWorld(true);
 const r=fakeRenderer(),clip=createViewClip(r,scene,camera,{bands,roots:[facade]});
 const frame=()=>{r.info.render.frame++;scene.onBeforeRender(r,scene,camera,null);};
 assert.ok(clip,'made');
 let cut=0,total=0;
 for(const pose of poses){look(...pose);frame();
  for(const [o,group] of [[mesh,null],[mesh,{start:3*400,count:3*9000,materialIndex:0}],[fm,null]]){
   r.log.length=0;r.renderBufferDirect(camera,scene,o.geometry,o.material,o,group);
   const drawn=r.log.flatMap(e=>e.ranges),g=o.geometry,a=group?group.start:0,z=group?group.start+group.count:g.index.count;
   checkOrdered(drawn,a,z);
   for(let t=a;t<z;t+=3){total++;const v=inView(camera,o.matrixWorld,g,t);if(v)assert.ok(covered(drawn,t),`triangle ${t/3} in view was left out (pose ${pose})`);else if(!covered(drawn,t))cut++;}
   assert.ok(r.log.length<=1,'one draw through three; the rest by one multi-draw');
  }
 }
 assert.ok(cut>total*.3,`a good share of what is out of view is left out (${cut}/${total})`);
 pass(`plain and moved meshes: every triangle in view is drawn, in order, inside what was submitted (${cut} of ${total} left out over ${poses.length} poses)`);

 // A deck kind's row: its lists are cut for the draw and given back after it.
 const batch=new T.BatchedMesh(64,1,1,new T.MeshBasicMaterial());batch.geometry=kindGeo;
 const starts=new Int32Array(64),counts=new Int32Array(64);batch._multiDrawStarts=starts;batch._multiDrawCounts=counts;
 const runs=[[0,3*1000],[3*1200,3*5000],[3*5000,3*36000]];
 for(const pose of poses){look(...pose);frame();
  runs.forEach(([a,z],i)=>{starts[i]=a*4;counts[i]=z-a;});batch._multiDrawCount=runs.length;
  r.log.length=0;r.renderBufferDirect(camera,scene,kindGeo,batch.material,batch,null);
  assert.equal(batch._multiDrawStarts,starts,'its own lists back');assert.equal(batch._multiDrawCounts,counts);assert.equal(batch._multiDrawCount,runs.length);
  const drawn=r.log.flatMap(e=>e.ranges);
  for(const [a,z] of runs)for(let t=a;t<z;t+=3)if(inView(camera,batch.matrixWorld,kindGeo,t))assert.ok(covered(drawn,t),'a kind triangle in view was left out');
  for(let i=0;i<drawn.length;i+=2){for(let t=drawn[i];t<drawn[i+1];t+=3)assert.ok(runs.some(([a,z])=>t>=a&&t+3<=z),'only triangles the row submitted');if(i)assert.ok(drawn[i]>=drawn[i-1],'in the row\'s order');}
 }
 pass('a deck kind\'s row draws its cut lists in order and gets its own lists back');

 // Many short runs in one row (more spans than the lists first hold), and the frame's limit on extra sub-draws.
 {const many=[];for(let i=0;i<600;i++)many.push([i*3*60,i*3*60+3*30]);
  for(const pose of poses){look(...pose);frame();
   const S=new Int32Array(600),C=new Int32Array(600);batch._multiDrawStarts=S;batch._multiDrawCounts=C;many.forEach(([a,z],i)=>{S[i]=a*4;C[i]=z-a;});batch._multiDrawCount=many.length;
   r.log.length=0;r.renderBufferDirect(camera,scene,kindGeo,batch.material,batch,null);
   const drawn=r.log.flatMap(e=>e.ranges);
   for(const [a,z] of many)for(let t=a;t<z;t+=3)if(inView(camera,batch.matrixWorld,kindGeo,t))assert.ok(covered(drawn,t),'a triangle in view was left out of a long row');
   assert.ok(drawn.length/2<=many.length+512,'at most 512 more sub-draws a frame');}
  // A finer block than any hole: the limit draws holes through, still holding everything in view.
  clip.block=64;look(...poses[0]);frame();
  const S=new Int32Array(1),C=new Int32Array(1);S[0]=0;C[0]=kindGeo.index.count;batch._multiDrawStarts=S;batch._multiDrawCounts=C;batch._multiDrawCount=1;
  r.log.length=0;r.renderBufferDirect(camera,scene,kindGeo,batch.material,batch,null);
  const drawn=r.log.flatMap(e=>e.ranges);assert.ok(drawn.length/2<=1+512,'capped');
  for(let t=0;t<kindGeo.index.count;t+=3)if(inView(camera,batch.matrixWorld,kindGeo,t))assert.ok(covered(drawn,t),'capped cut still holds everything in view');
  clip.block=1024;batch._multiDrawStarts=starts;batch._multiDrawCounts=counts;}
 pass('long rows keep every span, and the frame never adds more than 512 sub-draws');

 // Every other pass draws exactly as submitted.
 look(...poses[2]);frame();
 const other=new T.PerspectiveCamera();other.position.set(0,0,0);other.updateMatrixWorld(true);
 const same=(fn,label)=>{r.log.length=0;fn();assert.deepEqual(r.log.flatMap(e=>e.ranges),[0,plain.index.count],label);};
 same(()=>r.renderBufferDirect(other,scene,plain,mesh.material,mesh,null),'another camera');
 scene.overrideMaterial=new T.MeshBasicMaterial();same(()=>r.renderBufferDirect(camera,scene,plain,mesh.material,mesh,null),'an override material');scene.overrideMaterial=null;
 r.getRenderTarget=()=>new T.WebGLRenderTarget(4,4);same(()=>r.renderBufferDirect(camera,scene,plain,mesh.material,mesh,null),'a render target');r.getRenderTarget=()=>null;
 clip.enabled=false;same(()=>r.renderBufferDirect(camera,scene,plain,mesh.material,mesh,null),'switched off');clip.enabled=true;
 const shader=new T.ShaderMaterial();same(()=>r.renderBufferDirect(camera,scene,moved,shader,fm,null),'a shader of its own');
 const wire=new T.MeshBasicMaterial({wireframe:true});same(()=>r.renderBufferDirect(camera,scene,plain,wire,mesh,null),'wireframe');
 pass('other cameras, override materials, render targets, wireframe, own shaders and the switch off draw as submitted');

 // Wholly out of view: nothing reaches three, and it is counted for quad-facing.js.
 look(0,0,-400,0);frame();r.log.length=0; // looking away from the ship
 const held=r.renderBufferDirect(camera,scene,plain,mesh.material,mesh,null);
 assert.equal(r.log.length,0,'left out');assert.equal(held,HELD,'answers as held');assert.equal(clip.stats.skipped,1,'counted');
 frame();assert.equal(clip.stats.skipped,0,'counted again from each main pass');
 pass('a draw with nothing in view is left out, answers held and is counted for the main pass');

 // A small move keeps the cuts (and stays safe); a large one makes them again.
 look(...poses[3]);frame();r.renderBufferDirect(camera,scene,plain,mesh.material,mesh,null);
 const e0=clip.stats.epochs;
 look(poses[3][0]+.05,poses[3][1],poses[3][2],poses[3][3]+.0004,poses[3][4]);frame();r.log.length=0;
 r.renderBufferDirect(camera,scene,plain,mesh.material,mesh,null);
 assert.equal(clip.stats.epochs,e0,'kept');
 const drawn=r.log.flatMap(e=>e.ranges);for(let t=0;t<plain.index.count;t+=3)if(inView(camera,mesh.matrixWorld,plain,t))assert.ok(covered(drawn,t),'a kept cut must still hold everything in view');
 look(poses[3][0],poses[3][1],poses[3][2],poses[3][3]+.3,poses[3][4]);frame();r.renderBufferDirect(camera,scene,plain,mesh.material,mesh,null);
 assert.equal(clip.stats.epochs,e0+1,'made again');
 pass('cuts are kept through a small camera move, still holding everything in view, and made again after a larger one');

 // A scaled or mirrored camera (three leaves scale out of the view matrix it draws with): reuse is judged from that
 // view, so a turn still makes the cuts again where needed.
 for(const sc of [[.2,1,1],[-1,1,1],[1,3,1]]){
  look(...poses[3]);camera.scale.set(...sc);camera.updateMatrixWorld(true);frame();r.renderBufferDirect(camera,scene,plain,mesh.material,mesh,null);
  look(poses[3][0],poses[3][1],poses[3][2],poses[3][3]+.2,poses[3][4]);camera.scale.set(...sc);camera.updateMatrixWorld(true);frame();r.log.length=0;
  r.renderBufferDirect(camera,scene,plain,mesh.material,mesh,null);
  const got=r.log.flatMap(e=>e.ranges);for(let t=0;t<plain.index.count;t+=3)if(inView(camera,mesh.matrixWorld,plain,t))assert.ok(covered(got,t),`scaled camera ${sc}: a triangle in view was left out`);}
 camera.scale.set(1,1,1);camera.updateMatrixWorld(true);
 pass('a scaled or mirrored camera never keeps cuts its view has left');

 // A rewritten position buffer: its tree no longer holds, so it draws as submitted.
 look(...poses[2]);frame();plain.attributes.position.needsUpdate=true;r.log.length=0;r.renderBufferDirect(camera,scene,plain,mesh.material,mesh,null);
 assert.deepEqual(r.log.flatMap(e=>e.ranges),[0,plain.index.count],'drawn whole');
 pass('a geometry rewritten since its tree was made draws as submitted');
}
{// A merge whose index array has left (phone-bands.js releases it on upload, after keeping its tree): its width is read
 // once it has drawn whole, from its own bound index, not from whatever was bound before (here a 16-bit one).
 const big=merge(17,6000),small=merge(19,1500);small.setIndex(new T.Uint16BufferAttribute(Array.from(small.index.array),1));
 const bigIndex=big.index.array.slice();rememberMergedBounds(big);rememberMergedBounds(small);big.index.bytes=4;big.index.array=null;
 // A 16-bit index over more than 65,535 vertices may hold the primitive restart value: never cut.
 const wide=merge(23,1500),pos=new Float32Array(70000*3);pos.set(wide.attributes.position.array);wide.setAttribute('position',new T.BufferAttribute(pos,3));
 wide.setIndex(new T.Uint16BufferAttribute(Array.from(wide.index.array),1));rememberMergedBounds(wide);
 const root=new T.Group(),mb=new T.Mesh(big,new T.MeshBasicMaterial()),ms=new T.Mesh(small,new T.MeshBasicMaterial()),mw=new T.Mesh(wide,new T.MeshBasicMaterial());root.add(mb,ms,mw);
 const scene2=new T.Scene();scene2.add(root);scene2.updateMatrixWorld(true);
 const r=fakeRenderer(),clip=createViewClip(r,scene2,camera,{bands:{kinds:[],root}});assert.ok(clip);
 const frame=()=>{r.info.render.frame++;scene2.onBeforeRender(r,scene2,camera,null);};
 const types=[];const md=r.extensions.get('WEBGL_multi_draw'),orig=md.multiDrawElementsWEBGL;md.multiDrawElementsWEBGL=function(mode,c,co,type){types.push(type);return orig.apply(this,arguments);};
 look(...poses[0]);frame();
 for(const o of [ms,mb,mw]){r.log.length=0;r.renderBufferDirect(camera,scene2,o.geometry,o.material,o,null);assert.deepEqual(r.log.flatMap(e=>e.ranges),[0,o.geometry.index.count],'first draw whole');}
 // A group outside the draw range draws nothing and binds nothing: its width is not read from what was bound before.
 r.renderBufferDirect(camera,scene2,small,ms.material,ms,null);
 const big2=merge(29,6000);rememberMergedBounds(big2);big2.index.bytes=4;big2.index.array=null;big2.setDrawRange(0,3*100);
 const mb2=new T.Mesh(big2,new T.MeshBasicMaterial());root.add(mb2);
 const clip2=createViewClip(r,scene2,camera,{bands:{kinds:[],root}});
 frame();r.renderBufferDirect(camera,scene2,small,ms.material,ms,null);r.log.length=0;
 r.renderBufferDirect(camera,scene2,big2,mb2.material,mb2,{start:3*200,count:3*50,materialIndex:0});
 assert.equal(r.log.length,0,'nothing drawn');big2.setDrawRange(0,Infinity);
 look(...poses[1]);frame();types.length=0;
 for(let k=0;k<2;k++){r.renderBufferDirect(camera,scene2,small,ms.material,ms,null);r.renderBufferDirect(camera,scene2,big2,mb2.material,mb2,null);}
 for(const t of types)assert.equal(t,5125,'width of its own index, not the one bound before an empty draw');
 const full=new T.BufferGeometry();full.setAttribute('position',big.attributes.position);full.setIndex(new T.Uint32BufferAttribute(bigIndex,1));
 let cutBig=false,multi=0;
 for(const pose of poses){look(...pose);frame();
  r.renderBufferDirect(camera,scene2,small,ms.material,ms,null);
  r.log.length=0;types.length=0;r.renderBufferDirect(camera,scene2,big,mb.material,mb,null);
  const drawn=r.log.flatMap(e=>e.ranges);if(drawn.length>2||drawn[1]-drawn[0]<big.index.count)cutBig=true;
  for(const t of types){assert.equal(t,5125,'the rest drawn as 32-bit indices');multi++;}
  for(let t=0;t<full.index.count;t+=3)if(inView(camera,mb.matrixWorld,full,t))assert.ok(covered(drawn,t),'a triangle of the released merge in view was left out');
  r.log.length=0;r.renderBufferDirect(camera,scene2,wide,mw.material,mw,null);
  assert.deepEqual(r.log.flatMap(e=>e.ranges),[0,wide.index.count],'a 16-bit index over 65,535 vertices draws whole');}
 assert.ok(cutBig&&multi,'the released merge is cut, its rest by a multi-draw ('+cutBig+' '+multi+')');
 pass('a merge whose index array has left is cut with its own index width, read after its first whole draw; a 16-bit index over 65,535 vertices is never cut');
}
{// Where it is on by default: GPUs named integrated or Apple (the matcher reversed depth used before #785).
 const WEAK=['ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (AMD, AMD Radeon(TM) Graphics (0x0000164E) Direct3D11 vs_5_0 ps_5_0, D3D11)',
  'ANGLE (Apple, ANGLE Metal Renderer: Apple M3, Unspecified Version)','Apple GPU','ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)','Intel(R) HD Graphics 630',
  'ANGLE (Intel, Intel(R) Arc(TM) 140V GPU (16GB) Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (AMD, AMD Radeon 780M Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)',
  'ANGLE (Qualcomm, Qualcomm(R) Adreno(TM) 690 GPU Direct3D11 vs_5_0 ps_5_0, D3D11)','Mali-G78'];
 const OTHER=['ANGLE (NVIDIA, NVIDIA GeForce RTX 3080 (0x00002206) Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (AMD, AMD Radeon RX 6600 XT Direct3D11 vs_5_0 ps_5_0, D3D11)',
  'ANGLE (AMD, AMD Radeon VII Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)','Intel(R) Arc(TM) A370M Graphics',
  'ANGLE (Intel, Intel(R) Iris(R) Xe MAX Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)','','Intel',undefined];
 for(const g of WEAK)assert.equal(weakGpu(g),true,g);for(const g of OTHER)assert.equal(weakGpu(g),false,String(g));
 const main=fs.readFileSync(new URL('../src/walk/main.public.js',import.meta.url),'utf8');
 assert.match(main,/import \{createViewClip,weakGpu\} from '\.\.\/v2\/view-clip\.js';/,'main.public.js takes weakGpu from view-clip.js');
 assert.match(main,/if\(deskDetail&&!phone&&!OWNER_BAKE_PAGE&&\(asked==='1'\|\|asked!=='0'&&weakGpu\(gpuName\(renderer\.getContext\(\)\)\)\)\)viewClip=createViewClip\(/,'on by default only for weakGpu, ?viewclip=1|0, never phones or the owner bake');
 assert.match(main,/\+\(viewClip\?\.stats\.skipped\?\?0\)\}\);/,'its skipped draws count for quad-facing.js');
 pass('on by default only on GPUs named integrated or Apple; ?viewclip=1|0; never on phones or the owner-bake page');
}
console.log(`check-view-clip: ${passed} passed`);
