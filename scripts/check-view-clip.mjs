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
{// The bound tree keeps the index width through upload. Driver reads
 // would stall the entire cold frame. Try both widths after release.
 const big=merge(17,6000),small=merge(19,1500);small.setIndex(new T.Uint16BufferAttribute(Array.from(small.index.array),1));
 const bigIndex=big.index.array.slice();rememberMergedBounds(big);rememberMergedBounds(small);big.index.bytes=4;big.index.array=null;
 // A 16-bit index over more than 65,535 vertices may hold the primitive restart value: never cut.
 const wide=merge(23,1500),pos=new Float32Array(70000*3);pos.set(wide.attributes.position.array);wide.setAttribute('position',new T.BufferAttribute(pos,3));
 wide.setIndex(new T.Uint16BufferAttribute(Array.from(wide.index.array),1));rememberMergedBounds(wide);wide.index.bytes=2;wide.index.array=null;
 const root=new T.Group(),mb=new T.Mesh(big,new T.MeshBasicMaterial()),ms=new T.Mesh(small,new T.MeshBasicMaterial()),mw=new T.Mesh(wide,new T.MeshBasicMaterial());root.add(mb,ms,mw);
 const scene2=new T.Scene();scene2.add(root);scene2.updateMatrixWorld(true);
 const r=fakeRenderer(),clip=createViewClip(r,scene2,camera,{bands:{kinds:[],root}});assert.ok(clip);
 r.getContext().getBufferParameter=()=>assert.fail('index width must not wait for the GPU');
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
 pass('a merge whose index array has left is cut with its retained index width, without a GL query; a 16-bit index over 65,535 vertices is never cut');
}
{// Where it is on by default: GPUs named integrated or Apple (the matcher reversed depth used before #785).
 const WEAK=['ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (AMD, AMD Radeon(TM) Graphics (0x0000164E) Direct3D11 vs_5_0 ps_5_0, D3D11)',
  'ANGLE (Apple, ANGLE Metal Renderer: Apple M3, Unspecified Version)','Apple GPU','ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)','Intel(R) HD Graphics 630',
  'ANGLE (Intel, Intel(R) Arc(TM) 140V GPU (16GB) Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (AMD, AMD Radeon 780M Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)',
  'ANGLE (Qualcomm, Qualcomm(R) Adreno(TM) 690 GPU Direct3D11 vs_5_0 ps_5_0, D3D11)','Mali-G78',
  'ANGLE (AMD, AMD Radeon(TM) RX Vega 11 Graphics (0x000015DD) Direct3D11 vs_5_0 ps_5_0, D3D11)'];
 const OTHER=['ANGLE (NVIDIA, NVIDIA GeForce RTX 3080 (0x00002206) Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (AMD, AMD Radeon RX 6600 XT Direct3D11 vs_5_0 ps_5_0, D3D11)',
  'ANGLE (AMD, AMD Radeon VII Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)','Intel(R) Arc(TM) A370M Graphics',
  'ANGLE (Intel, Intel(R) Iris(R) Xe MAX Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)','','Intel',undefined];
 for(const g of WEAK)assert.equal(weakGpu(g),true,g);for(const g of OTHER)assert.equal(weakGpu(g),false,String(g));
 const main=fs.readFileSync(new URL('../src/walk/main.public.js',import.meta.url),'utf8');
 assert.match(main,/import \{createViewClip,weakGpu\} from '\.\.\/v2\/view-clip\.js';/,'main.public.js takes weakGpu from view-clip.js');
 assert.ok(main.includes("if(deskDetail&&!phone&&asked!=='0')"),'all clipping paths exclude phones and the opt-out');
 assert.ok(main.includes("clipMasks=asked==='1'||weakGpu(gpuName(renderer.getContext()))"),'preserve the existing whole-ship mode');
 assert.ok(main.includes("else if(phoneBands?.root?.getObjectByName('V2_low_deck_merged_Arrival_Liner_bridge_finish'))") && main.includes('deck===2||deck===3') && main.includes('localDeck=()=>lowDeck()||cabinGlass?.inRow(controller.position)') && main.includes('{bands:phoneBands,block:256,active:localDeck}'),'the desktop liner cut is local to decks 2 and 3 and the fitted cabin rows');
 assert.match(main,/\+\(viewClip\?\.stats\.skipped\?\?0\)\}\);/,'its skipped draws count for quad-facing.js');
 pass('whole-ship integrated/Apple mode and local desktop liner mode; opt out and phone exclusions');
}
{ // Stepping off the refitted deck restores the original submission, even at exactly the same camera pose.
 const sc=new T.Scene(), root=new T.Group(), g=merge(23,2200);rememberMergedBounds(g);
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial());mesh.name='V2_low_deck_merged_Arrival_Liner_bridge_finish';root.add(mesh);sc.add(root);sc.updateMatrixWorld(true);
 const r=fakeRenderer();let on=false;createViewClip(r,sc,camera,{bands:{root},active:()=>on});
 look(0,0,0,Math.PI/2);const n=g.index.count;let first=true;for(const state of [false,true,true,false,true]){on=state;r.info.render.frame++;sc.onBeforeRender(r,sc,camera,null);r.log.length=0;
  r.renderBufferDirect(camera,sc,g,mesh.material,mesh,null);sc.onAfterRender(r,sc,camera,null);
  const ranges=r.log.flatMap(x=>x.ranges);checkOrdered(ranges,0,n);if(!on||first){assert.deepEqual(ranges,[0,n]);if(on)first=false;continue}
  assert.ok(ranges.reduce((sum,v,i)=>sum+(i%2?v:-v),0)<n);for(let t=0;t<n;t+=3)if(inView(camera,mesh.matrixWorld,g,t))assert.ok(covered(ranges,t));
 }
 pass('liner leaf cuts keep every potentially visible triangle and switch off cleanly between decks');
}
// Instances. An instance is drawn when any of its triangles (carried by matrixWorld x its matrix) can reach the view.
function anyInView(camera,world,g){
 const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(world),p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count;
 const v=k=>new T.Vector4().fromBufferAttribute(p,ix?ix.getX(k):k).setW(1).applyMatrix4(vp);
 for(let t=0;t<n;t+=3){const c=[v(t),v(t+1),v(t+2)];if(![q=>q.x<-q.w,q=>q.x>q.w,q=>q.y<-q.w,q=>q.y>q.w].some(out=>c.every(out)))return true;}
 return false;
}
// Instances round an atrium: decks of rooms in order round an ellipse, each turned and sized a little differently.
function placeRound(o,n,seed){let s=seed;const rand=()=>(s=(s*1103515245+12345)%2147483648)/2147483648;const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler();
 for(let i=0;i<n;i++){const deck=Math.floor(i/100),a=(i%100)/100*Math.PI*2;q.setFromEuler(e.set(0,rand()*6.3,0));const k=.5+rand()*1.5;
  m.compose(new T.Vector3(Math.cos(a)*40,deck*4-10,Math.sin(a)*15),q,new T.Vector3(k,k,k));o.setMatrixAt(i,m);}
 o.instanceMatrix.needsUpdate=true;}
{// Instanced meshes under a root, drawn by three: the kept instances' matrices and per-instance attributes are copied in
 // order before the pass is projected, and swapped in for the draw only.
 const scene3=new T.Scene(),facade=new T.Group();scene3.add(facade);
 const box=new T.BoxGeometry(1,1,1),flat=new T.BoxGeometry(1,1,1).toNonIndexed();
 const make=(g,n,seed,material=new T.MeshBasicMaterial())=>{const geo=g.clone(),o=new T.InstancedMesh(geo,material,n);placeRound(o,n,seed);
  const fade=new T.InstancedBufferAttribute(Float32Array.from({length:n},(_,i)=>i+.5),1);geo.setAttribute('proxyFade',fade);o.frustumCulled=false;facade.add(o);return o;};
 const A=make(box,600,3),B=make(flat,400,5);
 // A hook that keeps positions (as the room cards'), and one that is not known to (as a moving shader's).
 const marked=new T.MeshBasicMaterial();marked.onBeforeCompile=()=>{};marked.onBeforeCompile.keepsPositions=true;const C=make(box,300,7,marked);
 const moving=new T.MeshBasicMaterial();moving.onBeforeCompile=()=>{};const D=make(box,300,9,moving);
 scene3.updateMatrixWorld(true);
 // A stand-in renderer that uploads as three does: what a mesh's geometry holds and its own matrices, once the scene's
 // onBeforeRender has run; a draw must use only what was uploaded.
 const uploaded=new WeakMap(),log=[];
 const r={info:{render:{frame:1,triangles:0,calls:0}},xr:{isPresenting:false},shadowMap:{enabled:false},getRenderTarget:()=>null,getContext:()=>({}),extensions:{get:()=>({multiDrawElementsWEBGL(){}}),has:k=>k==='WEBGL_multi_draw'}};
 r.renderBufferDirect=function(cam,world,g,m,o){
  r.during?.();
  // (`light`: arrays that may have left are not read; only the count drawn is.)
  if(r.light){log.push({o,drawn:[...Array(o.count).keys()],count:o.count});r.info.render.calls++;return;}
  const im=o.instanceMatrix,fade=g.attributes.proxyFade;
  assert.equal(uploaded.get(im),im.version,'matrices drawn as uploaded');assert.equal(uploaded.get(fade),fade.version,'per-instance values drawn as uploaded');
  const drawn=[];for(let k=0;k<o.count;k++){const i=fade.array[k]-.5;drawn.push(i);
   for(let c=0;c<16;c++)assert.equal(im.array[k*16+c],o.__orig[i*16+c],'each drawn instance with its own matrix');}
  log.push({o,drawn,count:o.count});r.info.render.calls++;};
 const clip=createViewClip(r,scene3,camera,{roots:[facade]});
 const prepare=()=>{r.info.render.frame++;scene3.onBeforeRender(r,scene3,camera,null);},project=()=>scene3.traverse(o=>{if(!o.isInstancedMesh)return;uploaded.set(o.instanceMatrix,o.instanceMatrix.version);for(const a of Object.values(o.geometry.attributes))uploaded.set(a,a.version);});
 const frame=()=>{prepare();project();};
 const all=[A,B,C,D],orig=()=>{for(const o of all)o.__orig=o.instanceMatrix.array.slice();};orig();
 const draw=o=>{log.length=0;const im=o.instanceMatrix,n=o.count,fade=o.geometry.attributes.proxyFade,res=r.renderBufferDirect(camera,scene3,o.geometry,o.material,o,null);
  assert.equal(o.instanceMatrix,im,'own matrices back');assert.equal(o.count,n,'own count back');assert.equal(o.geometry.attributes.proxyFade,fade,'own attribute back');return {res,drawn:log[0]?.drawn??[]};};
 const holds=(o,drawn,label)=>{const m=new T.Matrix4(),w=new T.Matrix4();
  for(let i=1;i<drawn.length;i++)assert.ok(drawn[i]>drawn[i-1],label+': in order, once each');
  for(const i of drawn)assert.ok(i>=0&&i<o.count,label+': only instances it has');
  const set=new Set(drawn);for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);if(anyInView(camera,w.multiplyMatrices(o.matrixWorld,m),o.geometry))assert.ok(set.has(i),`${label}: instance ${i} in view was left out`);}};
 // Drawn once by three (so it is prepared from then on), then again.
 let left=0,total=0;
 for(const pose of [[0,0,0,0],[0,0,0,Math.PI/2],[0,4,0,2.2,-.2],[30,-8,5,Math.PI*.9,.1],[0,40,0,0,-1.2],[-20,2,3,-1]]){look(...pose);
  for(const o of all){frame();draw(o);frame();const {drawn}=draw(o);holds(o,drawn,'pose '+pose);if(o!==D){left+=o.count-drawn.length;total+=o.count;}else assert.equal(drawn.length,o.count,'a hook not known to keep positions draws whole');}}
 assert.ok(left>total*.4,`most instances out of view are left out (${left}/${total})`);
 pass(`instanced meshes: every instance in view drawn once, in order, with its own matrix and values, from what three uploaded (${left} of ${total} left out); a hook that may move vertices draws whole`);

 // A still camera, a matrix changed after the pass was prepared (before three projects it): drawn as submitted, and the
 // next pass brings the moved instance back.
 look(0,0,0,0);frame();draw(A);frame();let first=draw(A).drawn;const out=[...Array(A.count).keys()].find(i=>!first.includes(i));assert.ok(out!==undefined);
 const m=new T.Matrix4().compose(new T.Vector3(0,0,-12),new T.Quaternion(),new T.Vector3(1,1,1));
 prepare();A.setMatrixAt(out,m);A.instanceMatrix.needsUpdate=true;orig();project();
 const mid=draw(A).drawn;assert.equal(mid.length,A.count,'changed since the pass was prepared: drawn whole');
 frame();const back=draw(A).drawn;assert.ok(back.includes(out),'the moved instance is drawn');holds(A,back,'moved');
 // Its per-instance values changed: the copy follows.
 A.geometry.attributes.proxyFade.needsUpdate=true;frame();holds(A,draw(A).drawn,'values changed');
 // Fewer instances: never one past the count.
 A.count=250;frame();draw(A);frame();const fewer=draw(A).drawn;holds(A,fewer,'count 250');assert.ok(fewer.every(i=>i<250));
 prepare();A.count=180;project();const shrunk=draw(A).drawn;assert.equal(shrunk.length,180,'count changed since the pass was prepared: drawn as submitted');A.count=600;
 pass('a matrix, value or count changed since the pass was prepared draws as submitted; the next pass brings a moved instance back and never draws past the count');

 // Nothing in view: nothing drawn, held and counted. Another camera: as submitted.
 look(0,0,-400,0);frame();draw(B);frame();const none=draw(B);assert.equal(none.drawn.length,0);assert.equal(none.res,HELD,'held');assert.ok(clip.stats.skipped>=1,'counted');
 look(0,0,0,0);frame();draw(B);const other=new T.PerspectiveCamera();other.position.set(0,0,0);other.updateMatrixWorld(true);
 log.length=0;r.renderBufferDirect(other,scene3,B.geometry,B.material,B,null);assert.equal(log[0].drawn.length,B.count,'another camera draws whole');
 clip.enabled=false;frame();assert.equal(draw(B).drawn.length,B.count,'switched off draws whole');clip.enabled=true;
 pass('instanced: nothing in view is left out and held; other cameras and the switch off draw whole');

 // What the boxes came from changed between the pass's preparation and its draw (Astra, 2026-12-05): positions edited
 // in place, or the geometry replaced, with every instance moving into view: drawn as submitted.
 const E=make(box,64,13),mm=new T.Matrix4();for(let i=0;i<64;i++)E.setMatrixAt(i,mm.makeTranslation((i%8)*2-8,Math.floor(i/8)*2-8,400));
 E.instanceMatrix.needsUpdate=true;E.updateMatrixWorld(true);E.__orig=E.instanceMatrix.array.slice();
 look(0,0,0,0);frame();draw(E);frame();assert.equal(draw(E).drawn.length,0,'all behind the camera: none drawn');
 const ep=E.geometry.attributes.position,shift=dz=>{for(let k=0;k<ep.count;k++)ep.setZ(k,ep.getZ(k)+dz);ep.needsUpdate=true;};
 prepare();shift(-800);project();assert.equal(draw(E).drawn.length,64,'positions moved since the pass was prepared: drawn as submitted');
 frame();assert.equal(draw(E).drawn.length,64,'and the next pass keeps them');
 shift(800);frame();draw(E);frame();assert.equal(draw(E).drawn.length,0);
 const g2=E.geometry.clone();{const p=g2.attributes.position;for(let k=0;k<p.count;k++)p.setZ(k,p.getZ(k)-800);}
 prepare();const g1=E.geometry;E.geometry=g2;project();assert.equal(draw(E).drawn.length,64,'geometry replaced since the pass was prepared: drawn as submitted');E.geometry=g1;
 // Colours given since: as submitted, then whole while it has them.
 look(0,0,0,0);frame();draw(A);frame();assert.ok(draw(A).drawn.length<A.count,'cut at this view');
 prepare();A.setColorAt(0,new T.Color(1,0,0));project();assert.equal(draw(A).drawn.length,A.count,'colours given since the pass was prepared: drawn as submitted');
 frame();assert.equal(draw(A).drawn.length,A.count,'a mesh with instance colours draws whole');A.instanceColor=null;
 pass('positions, geometry or colours changed since the pass was prepared draw as submitted');

 // Layouts the boxes or copies would read differently from the shader draw whole: two-component positions (WebGL gives
 // z 0), an instance matrix its geometry holds (three binds that one), a position morph, an interleaved view of an
 // instanced attribute, and a hook that only promises shading (it may pick by gl_InstanceID).
 const mk=(...a)=>{const o=make(...a);o.__orig=o.instanceMatrix.array.slice();return o;};
 const whole=(o,label)=>{look(0,0,0,0);frame();draw(o);frame();assert.equal(draw(o).drawn.length,o.count,label);};
 const flat2=new T.BufferGeometry();flat2.setAttribute('position',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1,-1,0,0,-1],2));whole(mk(flat2,300,17),'two-component positions');
 const G=mk(box,300,19);G.geometry.setAttribute('instanceMatrix',G.instanceMatrix.clone());whole(G,'an instance matrix of the geometry');
 const H=mk(box,300,23);H.geometry.morphAttributes.position=[H.geometry.attributes.position.clone()];whole(H,'a position morph');
 const I=mk(box,300,29);I.geometry.setAttribute('look',new T.InterleavedBufferAttribute(new T.InstancedBufferAttribute(new Float32Array(300*4),4),2,2));whole(I,'an interleaved view of an instanced attribute');
 const shading=new T.MeshBasicMaterial();shading.onBeforeCompile=()=>{};shading.onBeforeCompile.keepsGeometry=true;whole(mk(box,300,31,shading),'a shading-only hook');
 // A per-instance integer attribute keeps its type, and its values follow the instances.
 const J=mk(box,300,37),skin=new T.InstancedBufferAttribute(Uint16Array.from({length:300},(_,i)=>i),1);skin.gpuType=T.IntType;J.geometry.setAttribute('skin',skin);
 look(0,0,0,0);frame();draw(J);frame();const jd=draw(J).drawn;assert.ok(jd.length&&jd.length<J.count);
 const jc=Object.entries(J.geometry.attributes).find(([k])=>/^viewClip\d+_skin$/.test(k))?.[1];assert.ok(jc,'a copy of the integer attribute');assert.equal(jc.gpuType,T.IntType,'its type kept');
 jd.forEach((i,k)=>assert.equal(jc.array[k],i,'its values follow the instances'));
 // A matrix that is not finite: never left out.
 const N=mk(box,300,41);look(0,0,0,0);frame();draw(N);frame();const nd=draw(N).drawn,lost=[...Array(N.count).keys()].find(i=>!nd.includes(i));
 N.instanceMatrix.array[lost*16+12]=Infinity;N.instanceMatrix.needsUpdate=true;N.__orig=N.instanceMatrix.array.slice();frame();draw(N);frame();
 assert.ok(draw(N).drawn.includes(lost),'an instance whose box is not finite is drawn');
 pass('two-component positions, a geometry\'s own instance matrix, morphs, interleaved instanced views and shading-only hooks draw whole; integer attributes keep their type; boxes that are not finite are kept');

 // Copies go back when switched off, and when not swapped in for a while.
 const ours=g=>Object.keys(g.attributes).filter(k=>k.startsWith('viewClip'));
 look(0,0,0,0);frame();draw(A);frame();draw(A);assert.ok(ours(A.geometry).length,'copies while cut');
 clip.enabled=false;frame();assert.deepEqual(ours(A.geometry),[],'switched off: copies gone by the next pass');clip.enabled=true;
 frame();draw(A);frame();draw(A);assert.ok(ours(A.geometry).length);
 for(let k=0;k<125;k++)prepare();assert.deepEqual(ours(A.geometry),[],'not drawn for a while: copies gone');
 frame();draw(A);frame();holds(A,draw(A).drawn,'back after');
 pass('copies go back when switched off or not drawn for a while, and come again');

 // What three binds changed after the pass was prepared, or during its draw (Astra, round 2).
 look(0,0,0,0);frame();draw(A);frame();assert.ok(draw(A).drawn.length<A.count);
 prepare();A.instanceMatrix.meshPerAttribute=2;project();assert.equal(draw(A).drawn.length,A.count,'matrix divisor changed since: drawn as submitted');A.instanceMatrix.meshPerAttribute=1;
 frame();draw(J);frame();draw(J);skin.gpuType=T.FloatType;skin.needsUpdate=true;frame();draw(J);
 assert.equal(Object.entries(J.geometry.attributes).find(([k])=>/^viewClip\d+_skin$/.test(k))?.[1].gpuType,T.FloatType,'a copy follows its source\'s type');
 skin.gpuType=T.IntType;skin.needsUpdate=true;frame();draw(J);
 const mkey=Object.keys(J.geometry.attributes).find(k=>/^viewClip\d+_instanceMatrix$/.test(k));prepare();J.geometry.deleteAttribute(mkey);project();
 assert.equal(draw(J).drawn.length,J.count,'a copy taken off the geometry since: drawn as submitted');frame();assert.ok(draw(J).drawn.length<J.count,'and cut again the next pass');
 frame();draw(A);r.during=()=>{clip.enabled=false;clip.enabled=true;};frame();draw(A);r.during=()=>{clip.enabled=false;};frame();draw(A);r.during=null;
 frame();assert.deepEqual(ours(A.geometry),[],'switched off inside a draw: copies gone by the next pass');clip.enabled=true;frame();draw(A);frame();holds(A,draw(A).drawn,'after a switch inside a draw');
 pass('a matrix divisor, an attribute type or a copy taken away since the pass was prepared draws as submitted; a switch inside a draw gives everything back');

 // A wireframe mesh, and one whose draws turn its cut down every pass, keep no copies.
 A.material.wireframe=true;for(let k=0;k<130;k++){frame();assert.equal(draw(A).drawn.length,A.count);}assert.deepEqual(ours(A.geometry),[],'wireframe: no copies');A.material.wireframe=false;
 frame();draw(A);frame();draw(A);assert.ok(ours(A.geometry).length);
 for(let k=0;k<130;k++){prepare();A.instanceMatrix.needsUpdate=true;project();assert.equal(draw(A).drawn.length,A.count);}
 assert.deepEqual(ours(A.geometry),[],'its cut turned down every pass: copies gone, and it rests');
 pass('a wireframe mesh, or one whose cut is turned down every pass, keeps no copies');

 // Astra, round 3: arrays released on upload, layouts changed in place, a hook marked after it drew, cuts turned down
 // between whole draws, a mesh moved under a root.
 const P=mk(box,300,43);look(0,0,0,0);frame();draw(P);frame();assert.ok(draw(P).drawn.length<P.count,'cut at this view');
 const pm=P.instanceMatrix.array;prepare();P.instanceMatrix.array=null;project();r.light=true;
 assert.equal(draw(P).drawn.length,P.count,'matrices released on upload since the pass was prepared: drawn as submitted');
 frame();assert.equal(draw(P).drawn.length,P.count,'and while they are gone');r.light=false;P.instanceMatrix.array=pm;P.instanceMatrix.needsUpdate=true;
 frame();draw(P);frame();holds(P,draw(P).drawn,'matrices back');
 const pp=P.geometry.attributes.position;prepare();pp.normalized=true;project();assert.equal(draw(P).drawn.length,P.count,'positions made normalized since the pass was prepared: drawn as submitted');
 frame();assert.equal(draw(P).drawn.length,P.count,'and while they are');pp.normalized=false;pp.needsUpdate=true;frame();draw(P);frame();assert.ok(draw(P).drawn.length<P.count,'cut again');
 // A per-instance array turned to another element type of the same length: three keeps binding its first type.
 const Q=mk(box,300,47),qs=new T.InstancedBufferAttribute(Uint16Array.from({length:300},(_,i)=>i),1);qs.gpuType=T.IntType;Q.geometry.setAttribute('skin',qs);
 look(0,0,0,0);frame();draw(Q);frame();assert.ok(draw(Q).drawn.length<Q.count);
 qs.array=Int16Array.from(qs.array);qs.needsUpdate=true;for(let k=0;k<3;k++){frame();assert.equal(draw(Q).drawn.length,Q.count,'an array of another element type in place: drawn whole');}
 const qs2=new T.InstancedBufferAttribute(Int16Array.from({length:300},(_,i)=>i),1);qs2.gpuType=T.IntType;Q.geometry.setAttribute('skin',qs2);
 frame();draw(Q);frame();const qd=draw(Q).drawn;assert.ok(qd.length<Q.count,'a new attribute of that type cuts again');
 const qc=Object.entries(Q.geometry.attributes).find(([k])=>/^viewClip\d+_skin$/.test(k))?.[1];assert.equal(qc.array.constructor,Int16Array);qd.forEach((i,k)=>assert.equal(qc.array[k],i));
 // A material drawn once with a hook not known to keep positions may keep that program: never cut, even marked later.
 const late=new T.MeshBasicMaterial();late.onBeforeCompile=()=>{};const L=mk(box,300,53,late);
 look(0,0,0,0);frame();draw(L);frame();assert.equal(draw(L).drawn.length,L.count);
 late.onBeforeCompile.keepsPositions=true;for(let k=0;k<3;k++){frame();assert.equal(draw(L).drawn.length,L.count,'marked after it drew without: still whole');}
 // Cuts turned down between whole draws do not add up to a rest.
 const W=mk(box,300,59);
 for(let k=0;k<130;k++){look(0,0,0,0);prepare();W.instanceMatrix.needsUpdate=true;project();assert.equal(draw(W).drawn.length,W.count);
  look(0,0,300,0);frame();assert.equal(draw(W).drawn.length,W.count,'all in view');}
 look(0,0,0,0);frame();draw(W);frame();holds(W,draw(W).drawn,'after turned-down cuts between whole draws');assert.ok(draw(W).drawn.length<W.count,'still cuts');
 // A mesh first drawn outside the roots, then moved under one.
 const R=mk(box,300,61);scene3.add(R);R.updateMatrixWorld(true);look(0,0,0,0);frame();draw(R);frame();assert.equal(draw(R).drawn.length,R.count,'outside the roots: whole');
 facade.add(R);R.updateMatrixWorld(true);frame();draw(R);frame();const rd=draw(R).drawn;holds(R,rd,'moved under a root');assert.ok(rd.length<R.count,'moved under a root: cut');
 pass('arrays released on upload, positions made normalized, element types changed in place and hooks marked after drawing without draw whole; whole draws clear turned-down cuts; a mesh moved under a root is cut');
}
{// shader-hooks.js: keepsPositions is a promise of its own (positions kept, no instance index read), not implied by a
 // shading-only mark; a batch copy keeps it when its original does (its lookup is the batch's own).
 const {keepsPositions,positionsKept}=await import('../src/v2/shader-hooks.js'),{batchMaterial}=await import('../src/v2/cabin-batches.js');
 const hook=k=>Object.assign(()=>{},k);
 assert.equal(keepsPositions(undefined),true);assert.equal(keepsPositions(T.Material.prototype.onBeforeCompile),true);assert.equal(keepsPositions(hook({keepsPositions:true})),true);
 assert.equal(keepsPositions(hook({keepsGeometry:true})),false,'shading only may read gl_InstanceID');assert.equal(keepsPositions(hook({recolourOnly:true})),false);
 const shade=new T.MeshStandardMaterial();shade.onBeforeCompile=hook({keepsGeometry:true});
 assert.equal(positionsKept(batchMaterial(new T.MeshStandardMaterial()).copy),true,'a batch of a plain material');
 // The original's hook as it stands, and every hook a program of the copy was built with (Astra, round 2).
 const orig=new T.MeshStandardMaterial(),bv=batchMaterial(orig);orig.onBeforeCompile=()=>{};assert.equal(positionsKept(bv.copy),false,'a hook given to the original since: at once');
 bv.copy.onBeforeCompile({vertexShader:'#include <batching_vertex>',fragmentShader:'',uniforms:{}},null);orig.onBeforeCompile=hook({keepsPositions:true});
 assert.equal(positionsKept(bv.copy),false,'built once with a hook that may move vertices: never again');assert.equal(positionsKept(batchMaterial(shade).copy),false,'a batch of a shading-only hook');
 pass('keepsPositions is its own mark, not implied by shading-only hooks; batch copies carry it from their original');
}
{// A draw-runs row that draws instances (cabin-batches.js instancedMultiDraw): each sub-draw becomes a sub-draw per run
 // of kept instances, from its own first slot, in order; the row gets its own lists and indirect texture back.
 const {instancedMultiDraw}=await import('../src/v2/cabin-batches.js');
 const drawnRows=[];let ext;
 ext={multiDrawElementsWEBGL(mode,counts,co,type,offsets,oo,n){drawnRows.push({starts:Array.from(offsets.subarray(oo,oo+n)),counts:Array.from(counts.subarray(co,co+n)),inst:null});},
  multiDrawElementsInstancedWEBGL(mode,counts,co,type,offsets,oo,inst,io,n){drawnRows.push({starts:Array.from(offsets.subarray(oo,oo+n)),counts:Array.from(counts.subarray(co,co+n)),inst:Array.from(inst.subarray(io,io+n))});}};
 const r={info:{render:{frame:1,triangles:0,calls:0}},xr:{isPresenting:false},shadowMap:{enabled:false},getRenderTarget:()=>null,getContext:()=>({}),extensions:{get:()=>ext,has:k=>k==='WEBGL_multi_draw'}};
 const lists=instancedMultiDraw(r);assert.ok(lists);
 let heads=null;
 r.renderBufferDirect=function(cam,world,g,m,o){if(!o.isBatchedMesh)return;heads=Array.from(o._indirectTexture.image.data.subarray(0,o._multiDrawCount));ext.multiDrawElementsWEBGL(4,o._multiDrawCounts,0,5125,o._multiDrawStarts,0,o._multiDrawCount);r.info.render.calls++;};
 const scene4=new T.Scene(),batch=new T.BatchedMesh(4000,10000,20000,new T.MeshBasicMaterial());batch.userData={drawRun:true};scene4.add(batch);
 const shapes=[new T.BoxGeometry(1,1,1),new T.BoxGeometry(2,.5,1,2,1,1),new T.CylinderGeometry(.5,.5,2,8)].map(g=>batch.addGeometry(g));
 const info=shapes.map(id=>batch._geometryInfo[id]),bytes=batch.geometry.index.array.BYTES_PER_ELEMENT;
 // Three parts of 875, 792 and 795 instances (the gardens'), then a plain part (one slot), in slots one after another.
 const parts=[{n:875,shape:0},{n:792,shape:1},{n:795,shape:2},{n:1,shape:0}];let slot=0;
 const tmp=new T.InstancedMesh(new T.BufferGeometry(),undefined,875);
 for(const [p,part] of parts.entries()){part.head=slot;placeRound(tmp,part.n,11+p);batch._matricesTexture.image.data.set(tmp.instanceMatrix.array.subarray(0,part.n*16),slot*16);slot+=part.n;}
 batch._matricesTexture.needsUpdate=true;
 const width=16,indirect=new Uint32Array(64);batch._indirectTexture=new T.DataTexture(indirect,width,4,batch._indirectTexture.format,batch._indirectTexture.type);
 const instances=new Int32Array(batch._multiDrawCounts.length);lists.set(batch._multiDrawCounts,instances);
 const clip=createViewClip(r,scene4,camera,{});
 const frame=()=>{r.info.render.frame++;scene4.onBeforeRender(r,scene4,camera,null);};
 const submit=order=>{order.forEach((p,i)=>{const part=parts[p],gi=info[part.shape];batch._multiDrawStarts[i]=gi.start*bytes;batch._multiDrawCounts[i]=gi.count;instances[i]=part.n;indirect[i]=part.head;});batch._multiDrawCount=order.length;};
 const slotWorld=(s,w)=>w.fromArray(batch._matricesTexture.image.data,s*16).premultiply(batch.matrixWorld);
 const shapeGeo=sh=>{const gi=info[sh],g=new T.BufferGeometry();g.setAttribute('position',batch.geometry.attributes.position);g.setIndex(new T.BufferAttribute(batch.geometry.index.array.slice(gi.start,gi.start+gi.count),1));return g;};
 const geos=[0,1,2].map(shapeGeo);
 let left=0,total=0;
 for(const pose of [[0,0,0,0],[0,0,0,Math.PI/2],[0,4,0,2.2,-.2],[30,-8,5,Math.PI*.9,.1],[0,40,0,0,-1.2]]){look(...pose);frame();
  for(const order of [[0,1,2,3],[2,0,3]]){
   submit(order);const own=[batch._multiDrawStarts,batch._multiDrawCounts,batch._multiDrawCount,batch._indirectTexture];drawnRows.length=0;heads=null;
   r.renderBufferDirect(camera,scene4,batch.geometry,batch.material,batch,null);
   assert.deepEqual([batch._multiDrawStarts,batch._multiDrawCounts,batch._multiDrawCount,batch._indirectTexture],own,'its own lists and indirect texture back');
   const d=drawnRows[0]??{starts:[],counts:[],inst:[]},seen=[];
   for(let j=0;j<d.starts.length;j++){const k=d.inst?d.inst[j]:1,p=order.findIndex(q=>info[parts[q].shape].start*bytes===d.starts[j]&&heads[j]>=parts[q].head&&heads[j]+k<=parts[q].head+parts[q].n);
    assert.ok(p>=0,'a sub-draw of a part that was submitted, inside its slots');assert.equal(d.counts[j],info[parts[order[p]].shape].count,'its whole range');
    for(let q=0;q<k;q++)seen.push([p,heads[j]+q]);}
   for(let i=1;i<seen.length;i++)assert.ok(seen[i][0]>seen[i-1][0]||seen[i][0]===seen[i-1][0]&&seen[i][1]>seen[i-1][1],'in the row\'s order, once each');
   const w=new T.Matrix4();
   order.forEach((pi,p)=>{const part=parts[pi];for(let s=part.head;s<part.head+part.n;s++){total++;const has=seen.some(x=>x[0]===p&&x[1]===s);
    if(anyInView(camera,slotWorld(s,w),geos[part.shape]))assert.ok(has,`slot ${s} of part ${pi} in view was left out`);else if(!has)left++;}});
   assert.ok(d.starts.length<=order.length+512,'at most 512 more sub-draws');}}
 assert.ok(left>total*.4,`most instances out of view are left out (${left}/${total})`);
 // The draw-runs writer keeps matrix slots stable but reuses its lists.
 // Exercise a different range, then the same first slot with fewer
 // instances. World changes must invalidate absent members too.
 look(0,0,0,0);frame();
 const inspect=(order)=>{
  submit(order);drawnRows.length=0;heads=null;
  r.renderBufferDirect(camera,scene4,batch.geometry,batch.material,batch,null);
  return drawnRows.length?[heads,...drawnRows]:[];
 };
 const original=inspect([0,1,2,3]);
 assert.deepEqual(inspect([0,1,2,3]),original);
 const firstShape=parts[0].shape;
 parts[0].shape=1;
 const replacement=inspect([0]);
 assert.ok(replacement.length,'a visible run in the new shape');
 for(const run of replacement.slice(1))for(const start of run.starts)
  assert.equal(start,info[1].start*bytes,'changed shape at same head');
 parts[0].shape=firstShape;
 // A new position array can arrive at the same version. Move just
 // the first shape beyond the camera and restore its backing array.
 const storage=batch.geometry.attributes.position;
 const spare=storage.clone();
 // The replacement transforms below are identity except for Z.
 const fixed=batch._matricesTexture.image.data,plain=fixed.slice();
 const translation=new T.Matrix4().makeTranslation(0,0,-12);
 for(let i=0;i<slot;i++)translation.toArray(plain,i*16);
 batch._matricesTexture.image.data=plain;
 assert.ok(inspect([0]).length);
 const baseShape=info[0];
 for(let i=baseShape.start;i<baseShape.start+baseShape.count;i++)
  spare.setZ(batch.geometry.index.getX(i),500);
 batch.geometry.setAttribute('position',spare);
 assert.deepEqual(inspect([0]),[],'replaced positions');
 const probe=spare.array;spare.array=storage.array;
 assert.ok(inspect([0]).length,'restored position storage');
 spare.array=probe;
 assert.deepEqual(inspect([0]),[],'same attribute with changed storage');
 batch.geometry.setAttribute('position',storage);
 batch._matricesTexture.image.data=fixed;
 assert.deepEqual(inspect([0,1,2,3]),original);
 const count=parts[0].n;
 parts[0].n=7;
 assert.deepEqual(inspect([0])[1].inst,[7],'range shrunk in place');
 parts[0].n=count;
 batch.matrixWorld.makeTranslation(0,0,500);
 assert.deepEqual(inspect([1]),[],'moved row out of view');
 assert.deepEqual(inspect([0,2]),[],'other slots were also invalidated');
 batch.matrixWorld.identity();
 assert.deepEqual(inspect([0,1,2,3]),original);
 // A freshly prepared matrix texture can start at exactly the same
 // upload version. The new storage wins regardless of generation.
 const oldTexture=batch._matricesTexture,shifted=oldTexture.image.data.slice();
 for(let i=0;i<slot;i++)shifted[i*16+14]+=500;
 const replacementTexture=new T.DataTexture(shifted,oldTexture.image.width,oldTexture.image.height);
 replacementTexture.version=oldTexture.version;
 batch._matricesTexture=replacementTexture;
 assert.deepEqual(inspect([0,1,2]),[],'new matrix texture at same version');
 // Visibility returns with an in-place buffer swap. Don't depend on
 // the indirect texture having a new identity or version this frame.
 replacementTexture.image.data=oldTexture.image.data;
 assert.deepEqual(inspect([0,1,2,3]),original);
 replacementTexture.image.data=shifted;
 assert.deepEqual(inspect([0,1,2]),[]);
 batch._matricesTexture=oldTexture;
 assert.deepEqual(inspect([0,1,2,3]),original,'restored matrix storage');
 // Matrices rewritten (the texture's version moves): an instance moved into view is drawn.
 look(0,0,0,0);frame();submit([0]);r.renderBufferDirect(camera,scene4,batch.geometry,batch.material,batch,null);
 const before=drawnRows.length;drawnRows.length=0;const w=new T.Matrix4();let moved=-1;
 for(let s=0;s<875&&moved<0;s++)if(!anyInView(camera,slotWorld(s,w),geos[0]))moved=s;
 new T.Matrix4().makeTranslation(0,0,-12).toArray(batch._matricesTexture.image.data,moved*16);batch._matricesTexture.needsUpdate=true;
 r.renderBufferDirect(camera,scene4,batch.geometry,batch.material,batch,null);
 {const d=drawnRows[0];let has=false;for(let j=0;j<d.starts.length;j++)if(moved>=heads[j]&&moved<heads[j]+d.inst[j])has=true;assert.ok(has,'the moved instance is drawn');}
 // Nothing in view: left out, counted.
 look(0,0,-400,0);frame();submit([0,1,2]);drawnRows.length=0;r.renderBufferDirect(camera,scene4,batch.geometry,batch.material,batch,null);
 assert.equal(drawnRows.length,0,'nothing drawn');assert.equal(clip.stats.skipped,1,'counted');
 pass(`a draw-runs row of instances draws each part's kept runs from their own first slots, in order, and gets its lists back (${left} of ${total} left out)`);
}
console.log(`check-view-clip: ${passed} passed`);
