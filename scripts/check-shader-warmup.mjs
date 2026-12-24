// src/v2/shader-warmup.js against a stand-in renderer: one sample per distinct shader, every light state compiled with
// the switched groups put back, and only textures not yet on the GPU uploaded. Usage: node scripts/check-shader-warmup.mjs
import assert from 'node:assert/strict';
import * as T from 'three';
import {createSheet} from '../src/v2/feature-batches.js';
import {gpuBreath,shaderSamples,startShaders,warmShaders,uploadTextures,stageBoardingSheets,stagePassSheets,stageBoardingBuffers} from '../src/v2/shader-warmup.js';

function check(name,fn){return Promise.resolve(fn()).then(()=>console.log('PASS '+name));}
const box=new T.BoxGeometry(),plain=new T.MeshStandardMaterial({name:'plain'}),pictured=new T.MeshStandardMaterial({name:'pictured',map:new T.Texture()});
function world(){
 const scene=new T.Scene();
 scene.add(new T.Mesh(box,plain),new T.Mesh(box,plain),new T.Mesh(box,pictured));
 scene.add(new T.InstancedMesh(box,plain,4));
 const hidden=new T.Mesh(box,new T.MeshBasicMaterial({name:'hidden'}));hidden.visible=false;scene.add(hidden);
 const lamps=new T.Group();lamps.add(new T.PointLight());lamps.visible=false;scene.add(lamps);
 return {scene,lamps};
}
function renderer(){
 const r={ready:true,info:{programs:[]},calls:[],uploaded:[],properties:{get:t=>({__version:t.uploadedVersion??0})},
  compileAsync(stand,camera,scene){const lights=[];scene.traverseVisible(o=>{if(o.isLight)lights.push(o);});const meshes=[];stand.traverse(o=>meshes.push(o));
   r.calls.push({meshes:meshes.length,lights:lights.length});for(const o of meshes)r.info.programs.push({name:o.material.name+'|'+lights.length,isReady:()=>r.ready});return Promise.resolve();},
  compile(stand,camera,scene){r.compileAsync(stand,camera,scene);},
  initTexture(t){r.uploaded.push(t);t.uploadedVersion=t.version;}};
 return r;
}
// A world with more shaders than one chunk of the arrival-hall path holds.
function many(){const w=world();for(let i=0;i<11;i++)w.scene.add(new T.Mesh(box,new T.MeshLambertMaterial({name:'more'+i})));return w;}

await check('one sample per material and kind of mesh, hidden meshes included',()=>{
 const {samples,textures}=shaderSamples(world().scene);
 assert.deepEqual(samples.map(o=>o.material.name+(o.isInstancedMesh?'*':'')),['plain','pictured','plain*','hidden']);
 assert.deepEqual([...textures],[pictured.map]);
});
await check('the pass submits the sky in its own light and polls the shared queue only after submission clears',async()=>{
 const {scene}=world(),r=renderer(),sky=new T.Scene(),skyView=new T.PerspectiveCamera();
 const skyPhoto=new T.Texture(),skyFace=new T.MeshBasicMaterial({name:'sky',map:skyPhoto});
 sky.add(new T.Mesh(box,skyFace),new T.PointLight());
 const compile=r.compile;
 const polls=[];
 let clear=false;
 r.compile=(stand,camera,context)=>{
  if(context===sky)assert.equal(camera,skyView);
  compile(stand,camera,context);
 };
 const {proof,textures}=await warmShaders(r,scene,new T.PerspectiveCamera(),{
  turn:async()=>{},backgrounds:[[sky,skyView]],onSubmitted:async all=>{
   assert.ok(all.has(skyPhoto)&&all.has(pictured.map));
   for(const p of r.info.programs)p.isReady=()=>{polls.push(clear);return true;};
   await Promise.resolve();
   clear=true;
  }
 });
 assert.deepEqual(r.calls,[{meshes:1,lights:1},{meshes:4,lights:0}]);
 assert.equal(proof.samples,5);assert.equal(proof.ready,true);
 assert.equal(textures.size,2);assert.deepEqual(polls,[true,true,true,true,true]);
});
await check('detached walkers use the ship lights and remain outside the scene',async()=>{
 const {scene,lamps}=world(),r=renderer(),root=new T.Group(),material=new T.MeshStandardMaterial({name:'passenger',map:new T.Texture()});
 root.add(new T.SkinnedMesh(box,material),new T.SkinnedMesh(box,material),new T.Mesh(box,plain));
 const contents=scene.children.slice();
 const {proof,textures}=await warmShaders(r,scene,new T.PerspectiveCamera(),{
  lights:[lamps],detached:[root],turn:async()=>{assert.equal(root.parent,null);}
 });
 assert.equal(proof.samples,5);
 assert.deepEqual(r.info.programs.filter(p=>p.name.startsWith('passenger')).map(p=>p.name),['passenger|0','passenger|1']);
 assert.ok(textures.has(material.map));assert.equal(root.parent,null);
 assert.deepEqual(scene.children,contents);assert.equal(lamps.visible,false);
});
await check('an early submission never waits, alters the scene or skips a later version',async()=>{
 const {scene,lamps}=world(),r=renderer(),cam=new T.PerspectiveCamera();
 const selected=o=>o.material===plain||o.visible===false;
 r.ready=false;
 const early=await startShaders(r,scene,cam,selected);
 assert.equal(early.samples,3);
 assert.equal(early.programs,3);
 assert.equal(lamps.visible,false);
 assert.deepEqual(r.calls,[{meshes:3,lights:0}]);
 // Another batch lands between the early and final compiles.
 scene.add(new T.Mesh(box,new T.MeshStandardMaterial()));
 const {proof}=await warmShaders(r,scene,cam,{lights:[lamps],waitMs:10});
 assert.equal(proof.samples,5);assert.equal(proof.ready,false);
 assert.deepEqual(r.calls.slice(1),[{meshes:5,lights:0},{meshes:5,lights:1}]);
});
await check('reflection only touches linked programs, once, under the existing time cap',async()=>{
 const {scene}=world(),r=renderer(),camera=new T.PerspectiveCamera(),hits=[];
 const arm=r.compileAsync;
 r.compileAsync=(...args)=>{
  const done=arm(...args);
  for(const [i,p] of r.info.programs.entries()){
   p.program={};
   p.getUniforms=()=>{assert(p.isReady());hits.push(i);};
  }
  return done;
 };
 const res=await warmShaders(r,scene,camera,{prepareLocations:true});
 assert.deepEqual(hits,[0,1,2,3]);assert.equal(res.proof.locations,4);assert.equal(res.proof.ready,true);
 hits.length=0;
 r.info.programs=[];r.ready=false;
 const cold=await warmShaders(r,scene,camera,{prepareLocations:true,waitMs:5});
 assert.equal(cold.proof.ready,false);assert.deepEqual(hits,[]);
 r.info.programs=[];r.ready=true;
 await warmShaders(r,scene,camera);
 assert.deepEqual(hits,[]);
});
await check('a lost link between polls never holds the walk open',async()=>{
 const r=renderer(),cam=new T.PerspectiveCamera();let n=0;
 r.info.programs.push({program:{},isReady:()=>++n>1,getUniforms:()=>{throw Error('lost during poll');}});
 const warn=console.warn;console.warn=()=>{};
 try{const res=await warmShaders(r,world().scene,cam,{prepareLocations:true});assert.equal(res.proof.ready,false);}
 finally{console.warn=warn;}
});
await check('a failed advance submission leaves the full warm-up available',async()=>{
 const {scene}=world(),r=renderer(),cam=new T.PerspectiveCamera();
 r.compile=()=>{throw Error('lost context');};
 const warn=console.warn;
 try{
  console.warn=()=>{};
  const early=await startShaders(r,scene,cam,o=>o.isMesh,async()=>{});
  assert.equal(early.programs,0);assert.equal(early.samples,0);
 }finally{console.warn=warn;}
 const {proof}=await warmShaders(r,scene,cam);
 assert.equal(proof.samples,4);assert.equal(proof.ready,true);
});
await check('every state of the switched lights is compiled, and the lights are left as they were',async()=>{
 const {scene,lamps}=world(),r=renderer(),{proof}=await warmShaders(r,scene,new T.PerspectiveCamera(),{lights:[lamps]});
 assert.deepEqual(r.calls.map(c=>c.lights),[0,1]);assert.equal(lamps.visible,false);
 assert.ok(r.calls.every(c=>c.meshes===4));assert.equal(proof.programs,8);assert.equal(proof.ready,true);
});
await check('while the arrival hall is walked: the same shaders a few at a time, the lights put back at every turn',async()=>{
 const camera=new T.PerspectiveCamera(),one=many(),r1=renderer(),whole=await warmShaders(r1,one.scene,camera,{lights:[one.lamps]});
 const two=many(),r2=renderer(),seen=[],sliced=await warmShaders(r2,two.scene,camera,{lights:[two.lamps],sliceMs:0,turn:async()=>{seen.push(two.lamps.visible);}});
 const names=r=>r.info.programs.map(p=>p.name).sort();
 assert.deepEqual(names(r2),names(r1));assert.equal(sliced.proof.programs,whole.proof.programs);assert.equal(sliced.proof.ready,true);
 assert.ok(seen.length>=3,'it gave the page turns');assert.ok(seen.every(v=>v===false),'the lamps were put back before every turn');
 assert.equal(two.lamps.visible,false);assert.ok(r2.calls.every(c=>c.meshes<=4));
 // A chunk that fails to compile leaves the rest to go on.
 const three=many(),r3=renderer(),compile=r3.compile;let n=0;r3.compile=(...a)=>{if(n++===1)throw Error('lost one');compile(...a);};
 const warn=console.warn;console.warn=()=>{};let partial;
 try{partial=await warmShaders(r3,three.scene,camera,{lights:[three.lamps],sliceMs:0,turn:async()=>{}});}finally{console.warn=warn;}
 assert.equal(partial.proof.programs,whole.proof.programs-4);assert.equal(three.lamps.visible,false);
 assert.equal(partial.proof.ready,false,'not ready when some failed to compile');
});
await check('a failing compile is reported, not thrown',async()=>{
 const r=renderer();r.compileAsync=()=>{throw Error('lost context');};
 const warn=console.warn;console.warn=()=>{};try{const {proof}=await warmShaders(r,world().scene,new T.PerspectiveCamera());assert.equal(proof.ready,false);}finally{console.warn=warn;}
});
await check('a program that never finishes stops the wait at waitMs',async()=>{
 const r=renderer();r.ready=false;
 const {proof}=await warmShaders(r,world().scene,new T.PerspectiveCamera(),{waitMs:20});assert.equal(proof.ready,false);
});
await check('only pictures with data and not yet on the GPU are uploaded, one per wait',async()=>{
 const ready=new T.Texture();ready.version=1;const empty=new T.Texture();const done=new T.Texture();done.version=2;done.uploadedVersion=2;
 const video=new T.Texture();video.version=1;video.isVideoTexture=true;
 const r=renderer();let waits=0;const n=await uploadTextures(r,[ready,empty,done,video],async()=>{waits++;});
 assert.equal(n,1);assert.deepEqual(r.uploaded,[ready]);assert.equal(waits,1);
});

await check('a feature sheet is current on upload, with no second copy on the first frame',async()=>{
 const ink=[],canvas=(width,height)=>({width,height,getContext:()=>({
  clearRect(){},drawImage(image,...args){if(args.length===2)ink.push(image.word);}
 })});
 const sign=new T.CanvasTexture(canvas(80,40)),sheet=createSheet([sign],canvas);
 const r=renderer();r.getContext=()=>({fenceSync:()=>null});
 sign.image.word='Welcome'; // painted before the first upload, with no version bump
 const run=done=>stagePassSheets(r,[sheet.texture],[],async()=>{},done,null,[sheet]);
 const original=sheet.texture.version;
 await run(()=>true);
 assert.equal(sheet.texture.version,original,'no snapshot if the pass stops before the sheet');
 await run(()=>false);
 assert.deepEqual(ink,[undefined,'Welcome']);
 assert.equal(sheet.texture.uploadedVersion,sheet.texture.version);
 sheet.follow();
 const catchUp=()=>uploadTextures(r,[sheet.texture],async()=>{});
 assert.equal(await catchUp(),0,'the first draw should not queue a second transfer');
 assert.equal(ink.length,2);
 sign.image.word='Aboard';sign.needsUpdate=true;sheet.follow();
 assert.equal(await catchUp(),1,'a later repaint still uploads');
 assert.deepEqual(ink,[undefined,'Welcome','Aboard']);
});

await check('the full pass sends even small signs before entry and leaves dynamic targets alone',async()=>{
 const make=(n,depth=1)=>{const t=new T.Texture({width:n,height:n,depth});t.needsUpdate=true;return t;};
 const r=renderer(),atlas=make(512,8),sign=make(64),card=make(128),old=make(128);
 old.uploadedVersion=old.version;
 const sizes=[];
 r.getContext=()=>({fenceSync(){sizes.push(r.uploaded.length);return null;}});
 const pictures=new Set([old,atlas,sign,new T.Texture(),Object.assign(make(64),{isVideoTexture:true}),
  Object.assign(make(64),{isRenderTargetTexture:true}),new T.DepthTexture(32,32)]);
 const readings=[],run=()=>stagePassSheets(r,pictures,[atlas,card],async()=>{},()=>false,f=>readings.push(f));
 assert.equal((await run()).uploaded,3);
 assert.deepEqual(r.uploaded,[atlas,sign,card]);
 assert.ok(readings[0]>.95&&readings[0]<1);assert.equal(readings.at(-1),1);
 assert.deepEqual(sizes,[1,3]); // the array's layers, then a single fence for the two small maps
 assert.equal((await run()).uploaded,0);
 assert.equal(pictures.size,7);
 card.needsUpdate=true;
 assert.equal((await run()).uploaded,1);
 assert.equal(r.uploaded.at(-1),card);
});

await check('the walking hall primes the shared front sheets once, including hooks, but leaves other decks alone',async()=>{
 const scene=new T.Scene(),r=renderer();
 const sheet=(n=512)=>{const t=new T.Texture({width:n,height:n});t.needsUpdate=true;return t;};
 const make=t=>new T.Mesh(box,new T.MeshBasicMaterial({map:t}));
 const front=sheet(),near=sheet(700),hook=sheet(800),hidden=sheet(),far=sheet(),old=sheet(),target=sheet(),video=sheet();
 old.uploadedVersion=old.version;target.isRenderTargetTexture=true;video.isVideoTexture=true;
 const deck=new T.Group(),sky=new T.Group(),adjacent=new T.Group();
 deck.userData.band=1;sky.userData.band=14;adjacent.userData.band=2;
 const panel=make(front),off=make(hidden);off.visible=false;
 deck.add(panel,make(front),make(sheet(128)),make(old),make(video),make(target),off);
 adjacent.add(make(near));sky.add(make(far));scene.add(sky,deck,adjacent);
 const lookup=r.properties.get;
 r.properties.get=o=>o===panel.material?{uniforms:{finish:{value:hook}}}:lookup(o);
 const prep=await stageBoardingSheets(r,scene,{y:-36,deck:1,done:()=>false,turn:async()=>{}});
 assert.equal(prep.uploaded,3);assert.deepEqual(r.uploaded,[hook,near,front]);
 assert.equal(off.visible,false);assert.equal(sky.visible,true);
});
await check('no driver wait blocks a stop or outlives an upload',async()=>{
 const scene=new T.Scene(),deck=new T.Group(),r=renderer();scene.add(deck);deck.userData.band=1;
 for(const n of [3000,2100,800]){
  const img=new T.Texture({width:n,height:n});img.needsUpdate=true;
  deck.add(new T.Mesh(box,new T.MeshBasicMaterial({map:img})));
 }
 let stop=false,deleted=false;
 const sync={},gl={fenceSync:()=>sync,flush(){stop=true;},clientWaitSync(){assert.fail('must not poll after stop');},deleteSync(f){assert.equal(f,sync);deleted=true;}};
 r.getContext=()=>gl;
 const options={y:-36,deck:1,turn:async()=>{},done:()=>stop};
 const prep=await stageBoardingSheets(r,scene,options);
 assert.equal(prep.uploaded,1);assert.equal(deleted,true);
 assert.equal((await stageBoardingSheets(r,scene,options)).uploaded,0);
});

await check('the last cabin shaders wait for their own links before the pass comes off',async()=>{
 const {scene}=world(),r=renderer(),existing={isReady:()=>assert.fail('polled unrelated program')};
 let found=0,scheduled=0;
 r.info.programs.push(existing);
 r.compile=()=>{
  const p={ready:false,isReady:()=>p.ready,program:{},getUniforms:()=>{assert.ok(p.ready);found++;}};
  scheduled++;r.info.programs.push(p);setTimeout(()=>{p.ready=true;},1);
 };
 await startShaders(r,scene,new T.PerspectiveCamera(),null,async()=>{},true);
 assert.ok(found>0);assert.equal(found,scheduled);
});

await check('the spawn view admits only the visible meshes and restores indexed and unindexed ranges',async()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,50);
 const place=(g,x,z)=>{const mesh=new T.Mesh(g,plain);mesh.position.set(x,0,z);scene.add(mesh);return mesh;};
 const shared=new T.BoxGeometry();
 place(shared,0,8);
 place(shared,0,-5);
 place(shared,1,-5);
 place(new T.BoxGeometry(),-30,-5);
 place(new T.BoxGeometry(),0,-6).layers.set(5);
 place(new T.BoxGeometry(),0,-6).visible=false;
 const second=new T.PlaneGeometry().toNonIndexed();
 place(second,0,-3);
 const seen=[],back={};
 let target=back;
 const r={getRenderTarget:()=>target,getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,
  setRenderTarget(value){target=value;},
  render(stage){const g=stage.children[0].geometry;assert.equal(g.drawRange.count,0);seen.push(g);}};
 scene.updateMatrixWorld();
 const result=await stageBoardingBuffers(r,scene,{camera,turn:async()=>{},done:()=>false});
 assert.equal(target,back);assert.equal(result.count,2);
 assert.ok(seen.includes(shared)&&seen.includes(second));
 for(const g of seen)assert.equal(g.drawRange.count,Infinity);
});

await check('a cabin step polls its own fence without blocking the page, including a timed out driver',async()=>{
 const token={};let polls=0,frees=0,flushes=0;
 const gl={SYNC_GPU_COMMANDS_COMPLETE:1,TIMEOUT_EXPIRED:2,fenceSync:(what,flags)=>{
  assert.equal(what,1);assert.equal(flags,0);return token;
 },flush(){flushes++;},clientWaitSync(sync,flags,ms){
  assert.equal(sync,token);assert.equal(flags,0);assert.equal(ms,0);
  return ++polls===1?2:3;
 },deleteSync(sync){assert.equal(sync,token);frees++;}};
 await gpuBreath(gl,()=>false,3200);
 assert.deepEqual([polls,frees,flushes],[2,1,1]);
 await gpuBreath(gl,()=>false,0);
 assert.deepEqual([polls,frees,flushes],[2,2,2]);
 await gpuBreath(gl,()=>true);
 assert.deepEqual([polls,frees,flushes],[2,3,3]);
});

await check('a boarding upload draws no triangles, keeps shared buffers and restores the target before returning',async()=>{
 const scene=new T.Scene(),root=new T.Group(),g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(75000*3),3));
 g.setIndex([0,1,2,1,2,3]);g.setDrawRange(3,3);
 const sentinel=g.index,back={},targets=[];
 let gone=0,reads=0;
 g.addEventListener('dispose',()=>gone++);
 scene.add(root);root.add(new T.Mesh(g,plain),new T.Mesh(g,plain));
 const r={getRenderTarget:()=>back,getActiveCubeFace:()=>4,getActiveMipmapLevel:()=>2,
  setRenderTarget(...args){targets.push(args);},
  render(stand,camera){reads++;assert.ok(camera.isPerspectiveCamera);assert.equal(stand.children.length,1);
   const mesh=stand.children[0];assert.equal(mesh.geometry,g);assert.equal(g.drawRange.count,0);
   assert.equal(mesh.frustumCulled,false);assert.equal(stand===scene,false);}};
 const opts={deckRoot:root,done:()=>false,turn:async()=>{assert.equal(g.drawRange.count,3);}};
 const proof=await stageBoardingBuffers(r,scene,opts);
 assert.equal(proof.count,1);assert.equal(reads,1);assert.deepEqual(targets.at(-1),[back,4,2]);
 assert.deepEqual(g.drawRange,{start:3,count:3});assert.equal(g.index,sentinel);assert.equal(gone,0);
 await assert.rejects(stageBoardingBuffers({...r,render(){throw Error('lost target');}},scene,opts),/lost target/);
 assert.deepEqual(targets.at(-1),[back,4,2]);assert.deepEqual(g.drawRange,{start:3,count:3});
 assert.equal(gone,0);assert.equal(root.children.length,2);
});

await check('a link timeout still discovers uniforms of ready programs behind the late one',async()=>{
 const {scene}=world(),r=renderer(),camera=new T.PerspectiveCamera(),found=[];
 for(const n of [0,1,2,3])r.info.programs.push({program:{},isReady:()=>n!==1,getUniforms:()=>found.push(n)});
 const result=await warmShaders(r,scene,camera,{prepareLocations:true,waitMs:0});
 assert.equal(result.proof.ready,false);assert.deepEqual(found,[0,2,3]);
 assert.equal(result.proof.locations,3);
});
