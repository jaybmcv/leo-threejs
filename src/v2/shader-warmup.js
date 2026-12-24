import * as T from 'three';

// Compiles every shader the walk can need before its first view, so the first look at another area does not freeze
// while three.js compiles that area's materials (Nov 5, fresh browser: 3.9 s at the open atrium, 1.3 s at the Mudwater
// arena). A shader depends on the material, the kind of mesh, its geometry's attributes and the lights that are on, not
// on where the mesh is, so one sample of each kind is compiled, once for every state of the light groups the walk
// switches (the arrival hall's lamps add five point lights, which is part of every lit material's shader).
// It runs behind the loading card, all at once: the browser compiles in parallel where it has
// KHR_parallel_shader_compile, but its GPU process still spends ~20 ms of the thread that draws on each new shader, so
// spreading them over frames after the first view stuttered for seconds (2 a frame: 109 of 244 frames over 20 ms).
// The boarding pass sends the pictures before entering. Other starts
// send any outstanding pictures one between frames (uploadTextures).
export const WARM_WAIT_MS=6000;

// (An InstancedMesh keeps Mesh's `type`, so the kinds of mesh are told apart by their flags.)
const kindOf=o=>{const g=o.geometry;return [o.type,!!o.isInstancedMesh,!!o.isBatchedMesh,!!o.isSkinnedMesh,!!o.instanceColor,!!o.receiveShadow,Object.keys(g.attributes).join(),g.attributes.color?.itemSize,Object.keys(g.morphAttributes).join(),g.morphTargetsRelative].join('|');};
const drawn=o=>(o.isMesh||o.isPoints||o.isLine||o.isSprite)&&o.geometry&&o.material;
const count=renderer=>renderer.info.programs?.length??0;

/** One mesh per distinct shader under `root`, and every texture their materials read. */
export function shaderSamples(root,select=null,detached=[]){
 const samples=[],seen=new Set(),textures=new Set();
 const include=o=>{
  if(!drawn(o)||select&&!select(o))return;const kind=kindOf(o);
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m)continue;if(!seen.has(m.uuid+kind)){seen.add(m.uuid+kind);samples.push(o);}
   for(const v of Object.values(m))if(v?.isTexture)textures.add(v);
   for(const u of Object.values(m.uniforms||{}))if(u?.value?.isTexture)textures.add(u.value);
  }
 };
 root.traverse(include);
 for(const extra of detached)extra.traverse(include);
 return {samples,textures};
}

// Each subset of the switched groups shown in turn (their visibility flipped, then put back before anything draws).
function* lightStates(groups){
 for(let mask=0;mask<1<<groups.length;mask++){
  const flipped=groups.filter((g,i)=>mask&1<<i);for(const g of flipped)g.visible=!g.visible;
  try{yield;}finally{for(const g of flipped)g.visible=!g.visible;}
 }
}

const standFor=samples=>({traverse:fn=>samples.forEach(fn),traverseVisible(){}});
// The driver's command fence does not cover a parallel compiler.
// Both the initial shader set and the cabin fronts have to check links.
async function pollLinks(programs,end,prepareLocations){
 // KHR reports link completion. Three also has to find its uniform
 // and attribute locations the first time it uses each linked program.
 // Ask for them during the existing poll, while the driver works on
 // the next shaders. Keep the same time limit as the normal poll.
 let cursor=0,locations=0;
 const ready=await new Promise((resolve,reject)=>{const poll=()=>{try{
  const start=performance.now();
  while(cursor<programs.length){
   const p=programs[cursor];
   if(p.isReady&&!p.isReady())break;
   cursor++;
   if(prepareLocations&&p.program&&p.getUniforms){
    p.getUniforms();locations++;
    if(cursor<programs.length&&(cursor%12===0||performance.now()-start>4))break;
   }
  }
  if(cursor===programs.length)resolve(true);
  else if(performance.now()>end)resolve(programs.every(p=>p.isReady?.()??true));
  else setTimeout(poll,10);
 }catch(e){reject(e);}};poll();});
 return {ready,cursor,locations};
}

// Submit a finished subset while other rooms are still being assembled.
// The final warm-up waits for the complete program set. Only additions
// submitted after it, such as cabin views, wait for themselves here.
export async function startShaders(renderer,scene,camera,select,turn,finish=false){
 const before=count(renderer),t0=performance.now();
 let submitted=0;
 try{
  const {samples}=shaderSamples(scene,select);
  const step=turn?CHUNK:Math.max(1,samples.length);
  let slice=t0;
  for(let k=0;k<samples.length;k+=step){
   const group=samples.slice(k,k+step);
   renderer.compile(standFor(group),camera,scene);
   submitted+=group.length;
   if(turn&&performance.now()-slice>=SLICE_MS){await turn();slice=performance.now();}
  }
  if(finish)await pollLinks((renderer.info.programs||[]).slice(before),performance.now()+WARM_WAIT_MS,true);
 }catch(e){console.warn('Shader preparation left to the final warm-up.',e);}
 return {samples:submitted,programs:count(renderer)-before,ms:Math.round(performance.now()-t0)};
}

/** `lights`: groups of lights the walk shows and hides. Resolves once every shader is ready or after `waitMs`, whichever
 * is first (the rest go on compiling), with what was done and the textures for uploadTextures. Never rejects: a
 * failure only leaves those shaders to compile when first seen.
 * `turn`: while someone walks the arrival hall as the walk starts (arrival-preview.js), the same samples are handed to
 * three a few at a time instead, each few for every light state (put back before each turn), with `turn()` awaited
 * once SLICE_MS has gone since the last: one go took 1-1.5 s of the page's thread, a freeze of the hall. */
const CHUNK=4,SLICE_MS=24;
export async function warmShaders(renderer,scene,camera,{lights=[],waitMs=WARM_WAIT_MS,turn=null,sliceMs=SLICE_MS,prepareLocations=false,detached=[],onSubmitted=null,backgrounds=[]}={}){
 const t0=performance.now(),before=count(renderer),proof={samples:0,programs:0,ready:false,ms:0};let textures=new Set();
 try{
  const found=shaderSamples(scene,null,detached);textures=found.textures;proof.samples=found.samples.length;
  // three's compile walks `traverse` for meshes and `traverseVisible` for lights: the scene's own lights count once.
  let failed=false;
  // These small passes have independent cameras and lighting but share
  // one driver. Submit each once and poll the program list only once.
  for(const [other,view] of backgrounds){
   const group=shaderSamples(other);
   proof.samples+=group.samples.length;
   for(const t of group.textures)textures.add(t);
   try{renderer.compile(standFor(group.samples),view,other);}
   catch(e){failed=true;console.warn('Sky shader warm-up skipped.',e);}
   if(turn)await turn();
  }
  if(turn){let slice=performance.now();
   for(let k=0;k<found.samples.length;k+=CHUNK){const stand=standFor(found.samples.slice(k,k+CHUNK));
    // As compileAsync below: compile's own work, the waiting is the poll's. A few that fail leave the rest to compile,
    // and the warm-up is then not ready.
    for(const _ of lightStates(lights))try{renderer.compile(stand,camera,scene);}catch(e){if(!failed)console.warn('Shader warm-up: some shaders did not compile.',e);failed=true;}
    if(performance.now()-slice>=sliceMs){await turn();slice=performance.now();}}}
  else for(const _ of lightStates(lights))renderer.compileAsync(standFor(found.samples),camera,scene).catch(()=>{});
  // compileAsync watches only each material's latest program, so the other light state's would go unwatched: wait on
  // every program instead.
  if(onSubmitted)await onSubmitted(textures);
  const programs=[...(renderer.info.programs||[])],end=performance.now()+waitMs;
  let {ready,cursor,locations}=await pollLinks(programs,end,prepareLocations);
  proof.ready=ready&&!failed;
  if(prepareLocations){
   // Link completion and the first use of a program are separate in
   // WebGL. The clock can run out with some programs already linked
   // but their uniforms undiscovered. Finish ready programs in small
   // groups before the next upload. Never wait here on a pending link.
   const limit=performance.now()+800;
   while(cursor<programs.length&&performance.now()<limit){
    const p=programs[cursor++];
    if(!p.program||!p.getUniforms||p.isReady&&!p.isReady())continue;
    p.getUniforms();locations++;
    if(turn&&cursor%6===0)await turn();
   }
   proof.locations=locations;
  }
 }catch(e){console.warn('Shader warm-up stopped.',e);}
 proof.programs=count(renderer)-before;proof.ms=Math.round(performance.now()-t0);
 return {proof,textures};
}

// The next large image may need the same staging storage. Wait
// asynchronously for it rather than blocking the browser in texSubImage.
export async function gpuBreath(gl,done,waitMs=300){
 const end=performance.now()+waitMs,sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
 if(!sync)return;
 try{
  gl.flush();
  do{
   await new Promise(resolve=>setTimeout(resolve,5));
  }while(!done()&&performance.now()<end&&gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED);
 }finally{gl.deleteSync(sync);}
}

// Use the same vertical neighbourhood as the arrival walk. Outside
// a deck band, the prepared shells carry world-height spans and the
// merged deck sheets have their own bounds. This is only a warm list,
// never a visibility decision. The visitor can turn during every wait.
function boardingSheets(renderer,scene,{deck,y,detached=[]}){
 const seen=new Set(),sheets=new Set(),properties=renderer.properties;
 const take=t=>{
  if(!t?.isTexture||!t.version||t.isVideoTexture||t.isDepthTexture||t.isRenderTargetTexture)return;
  if(!t.image?.width||pixels(t)<200000||properties.get(t).__version===t.version)return;
  sheets.add(t);
 };
 function material(m){
  if(!m?.visible||seen.has(m))return;
  seen.add(m);
  for(const v of Object.values(m))take(v);
  // The ship's finish atlases also arrive through shader hooks.
  for(const u of Object.values(properties.get(m).uniforms||{}))take(u?.value);
 }
 function visit(o){
  if(!drawn(o))return;
  let parent=o;
  while(parent&&!Number.isInteger(parent.userData.band))parent=parent.parent;
  if(parent){
   const {band,top=band}=parent.userData;
   if(band>deck+1||top<deck-1)return;
  }else if(!o.isSkinnedMesh&&!o.isBatchedMesh&&!/^V2_(default_cabin|wayfinding|batched_envelope)/.test(o.name)){
   const span=o.userData.span,b=o.boundingBox||o.geometry.boundingBox;
   if(!span&&!b)return;
   const at=o.matrixWorld.elements[13];
   if((span?span[0]:b.min.y+at)>y+8||(span?span[1]:b.max.y+at)<y-5)return;
  }
  if(Array.isArray(o.material))o.material.forEach(material);else material(o.material);
 }
 scene.traverseVisible(visit);
 for(const root of detached)root.traverse(visit);
 return [...sheets].sort((a,b)=>pixels(b)-pixels(a));
}
function pixels(t){return t.image.width*t.image.height*(t.image.depth||1);}

// Overlap the largest sheets with the last turns in the small hall.
// Keep outstanding pixels bounded, rather than filling the driver queue
// and blocking the next frame on staging storage.
export async function stageBoardingSheets(renderer,scene,options){
 const {done,turn,waitMs=WARM_WAIT_MS}=options;
 const start=performance.now(),stop=()=>done()||performance.now()-start>=waitMs;
 return sendSheets(renderer,boardingSheets(renderer,scene,options),turn,stop,start);
}

// The full pass has the complete set, including the wayfinding arrays
// supplied through a material hook. Small signs share a staging budget.
// Re-check the actual upload version inside the loop in case of a redraw.
export async function stagePassSheets(renderer,pictures,arrays,turn,done,report=null,featureSheets=[]){
 const start=performance.now(),sheets=new Set(pictures);
 for(const t of arrays)sheets.add(t);
 for(const t of sheets){
  if(!t?.isTexture||!t.version||t.isVideoTexture||t.isDepthTexture||t.isRenderTargetTexture||
     !t.image?.width||!t.image.height)sheets.delete(t);
 }
 const features=new Map(featureSheets.map(sheet=>[sheet.texture,sheet]));
 return sendSheets(renderer,sheets,turn,done,start,{features,report});
}

async function sendSheets(renderer,sheets,turn,stop,start,pass=null){
 const report=pass?.report;
 const budget=pass?1500000:6500000;
 let uploaded=0,outstanding=0,slice=start,finished=0,total=0;
 if(report)for(const t of sheets)total+=pixels(t);
 for(const texture of sheets){
  if(stop())break;
  if(report)finished+=pixels(texture);
  if(renderer.properties.get(texture).__version===texture.version)continue;
  // A batch copies every sign again on its first use, including canvases
  // painted without a version change. The pass is that first use. Take
  // the snapshot here or the first draw dirties every uploaded sheet.
  // Later edits still go through the batch's normal version checks.
  pass?.features.get(texture)?.follow();
  renderer.initTexture(texture);
  uploaded++;outstanding+=pixels(texture);
  if(outstanding>=budget){
   await gpuBreath(renderer.getContext(),stop,pass?1200:300);
   if(report&&total)report(finished/total);
   outstanding=0;
  }
  if(performance.now()-slice>8){await turn();slice=performance.now();}
 }
 if(pass&&outstanding&&!stop())await gpuBreath(renderer.getContext(),stop,1200);
 if(report&&total&&finished===total)report(1);
 return {uploaded,ms:Math.round(performance.now()-start)};
}

// Sending a large index after a complicated draw can force its entire
// queue to finish on the page thread. Stage the first deck's largest
// shared buffers before that queue, while the hall still owns input.
// Three binds both vertex and index data for a zero-element draw. Its
// normal cache and onUpload hooks remain the only buffer owners.
export async function stageBoardingBuffers(renderer,scene,{deckRoot,done,turn,waitMs=2000,camera=null}){
 const start=performance.now(),stop=()=>done()||performance.now()-start>=waitMs;
 const positions=new Set(),list=[];
 // After the cull and map, only prepare geometry that the camera can
 // actually reach. These buffers are shared with the real first draw.
 let viewVolume;
 if(camera){
  camera.updateMatrixWorld(true);
  const matrix=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  viewVolume=new T.Frustum().setFromProjectionMatrix(matrix,camera.coordinateSystem,camera.reversedDepth);
 }
 scene.traverseVisible(o=>{
  const g=o.geometry,p=g?.attributes?.position;
  if(!p?.array||positions.has(p))return;
  if(camera){
   if(!o.isMesh||o.isBatchedMesh||o.isSkinnedMesh||!o.layers.test(camera.layers))return;
   if(o.frustumCulled&&!viewVolume.intersectsObject(o))return;
  }else{
   if(!g.index?.array||Math.max(p.array.byteLength,g.index.array.byteLength)<820000)return;
   if(p.array.byteLength<14000000&&o.parent!==deckRoot&&!o.isBatchedMesh&&!o.name.startsWith('V2_batched_envelope'))return;
  }
  const bytes=Object.values(g.attributes).reduce((n,a)=>n+(a.array?.byteLength||0),g.index?.array?.byteLength||0);
  positions.add(p);list.push({g,bytes});
 });
 let count=0,bytes=0,inFlight=0;
 if(!list.length||stop())return {count,bytes,ms:0};
 const stage=new T.Scene(),view=new T.PerspectiveCamera(),plain=new T.MeshBasicMaterial();
 const proxy=new T.Mesh(list[0].g,plain),target=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
 // A batch may not have bounds until the first view. Do not ask
 // Three to compute them over the entire shared attribute pool.
 proxy.frustumCulled=false;proxy.boundingSphere=new T.Sphere();
 stage.add(proxy);
 let last=performance.now();
 try{
  for(const slot of list.sort((a,b)=>b.bytes-a.bytes)){
   if(stop())break;
   const g=slot.g,range=g.drawRange,previous=range.count;
   const back=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel();
   try{
    proxy.geometry=g;range.count=0;
    renderer.setRenderTarget(target);
    renderer.render(stage,view);
   }finally{
    range.count=previous;
    renderer.setRenderTarget(back,face,level);
   }
   count++;bytes+=slot.bytes;inFlight+=slot.bytes;
   if(inFlight>=75000000){await gpuBreath(renderer.getContext(),stop);inFlight=0;}
   if(performance.now()-last>8){await turn();last=performance.now();}
  }
 }finally{
  plain.dispose();target.dispose();
 }
 return {count,bytes,ms:Math.round(performance.now()-start)};
}

/** Uploads each texture not yet on the GPU, one per `wait()` (between frames). Resolves with how many it uploaded. */
export async function uploadTextures(renderer,textures,wait){
 let n=0;
 try{
  for(const t of textures){
   if(t.version===0||t.isVideoTexture||renderer.properties.get(t).__version===t.version)continue;
   renderer.initTexture(t);n++;await wait();
  }
 }catch(e){console.warn('Texture warm-up stopped.',e);}
 return n;
}
