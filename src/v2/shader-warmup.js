// Compiles every shader the walk can need before its first view, so the first look at another area does not freeze
// while three.js compiles that area's materials (Nov 5, fresh browser: 3.9 s at the open atrium, 1.3 s at the Mudwater
// arena). A shader depends on the material, the kind of mesh, its geometry's attributes and the lights that are on, not
// on where the mesh is, so one sample of each kind is compiled, once for every state of the light groups the walk
// switches (the arrival hall's lamps add five point lights, which is part of every lit material's shader).
// It runs behind the loading card, all at once: the browser compiles in parallel where it has
// KHR_parallel_shader_compile, but its GPU process still spends ~20 ms of the thread that draws on each new shader, so
// spreading them over frames after the first view stuttered for seconds (2 a frame: 109 of 244 frames over 20 ms).
// Pictures are cheap to upload a frame at a time, and do so after the first view (uploadTextures).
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
// Submit a finished subset while other rooms are still being assembled.
// There is no poll here. The final warm-up revisits every material, tracks
// all light states and waits for the complete program set as usual.
export async function startShaders(renderer,scene,camera,select,turn){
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
export async function warmShaders(renderer,scene,camera,{lights=[],waitMs=WARM_WAIT_MS,turn=null,sliceMs=SLICE_MS,prepareLocations=false,detached=[]}={}){
 const t0=performance.now(),before=count(renderer),proof={samples:0,programs:0,ready:false,ms:0};let textures=new Set();
 try{
  const found=shaderSamples(scene,null,detached);textures=found.textures;proof.samples=found.samples.length;
  // three's compile walks `traverse` for meshes and `traverseVisible` for lights: the scene's own lights count once.
  let failed=false;
  if(turn){let slice=performance.now();
   for(let k=0;k<found.samples.length;k+=CHUNK){const stand=standFor(found.samples.slice(k,k+CHUNK));
    // As compileAsync below: compile's own work, the waiting is the poll's. A few that fail leave the rest to compile,
    // and the warm-up is then not ready.
    for(const _ of lightStates(lights))try{renderer.compile(stand,camera,scene);}catch(e){if(!failed)console.warn('Shader warm-up: some shaders did not compile.',e);failed=true;}
    if(performance.now()-slice>=sliceMs){await turn();slice=performance.now();}}}
  else for(const _ of lightStates(lights))renderer.compileAsync(standFor(found.samples),camera,scene).catch(()=>{});
  // compileAsync watches only each material's latest program, so the other light state's would go unwatched: wait on
  // every program instead.
  const programs=[...(renderer.info.programs||[])],end=performance.now()+waitMs;
  // KHR reports link completion. Three also has to find its uniform
  // and attribute locations the first time it uses each linked program.
  // Ask for them during the existing poll, while the driver works on
  // the next shaders. Keep the same time limit as the normal poll.
  let cursor=0,locations=0;
  proof.ready=await new Promise((resolve,reject)=>{const poll=()=>{try{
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
  }catch(e){reject(e);}};poll();})&&!failed;
  if(prepareLocations)proof.locations=locations;
 }catch(e){console.warn('Shader warm-up stopped.',e);}
 proof.programs=count(renderer)-before;proof.ms=Math.round(performance.now()-t0);
 return {proof,textures};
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
