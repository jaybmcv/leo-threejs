// The desktop's depth choice (src/walk/depth-choice.js): reversed float depth by default wherever the browser draws it,
// on integrated and discrete GPUs alike (not on a software renderer), the Detail menu's Depth choice, ?deskdepth=, and how
// main.public.js and graphics-settings.js are wired to it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {boardingDepthProbe} from '../src/v2/main-target.js';
import {DEPTH_CHOICES,DEPTH_KEY,chooseDepth,depthNeedsProbe,savedDepth,saveDepth,softwareGpu} from '../src/walk/depth-choice.js';

let passed=0;const pass=name=>{passed++;console.log('PASS',name);};
const NVIDIA='ANGLE (NVIDIA, NVIDIA GeForce RTX 3080 (0x00002206) Direct3D11 vs_5_0 ps_5_0, D3D11)';
const RADEON_RX='ANGLE (AMD, AMD Radeon RX 6600 XT Direct3D11 vs_5_0 ps_5_0, D3D11)';
const INTEL='ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)';
const AMD_IGPU='ANGLE (AMD, AMD Radeon(TM) Graphics (0x0000164E) Direct3D11 vs_5_0 ps_5_0, D3D11)';
const APPLE='ANGLE (Apple, ANGLE Metal Renderer: Apple M3, Unspecified Version)';
const go=o=>chooseDepth({clipControl:true,...o});
const INTEGRATED=[INTEL,AMD_IGPU,APPLE,'Apple GPU','ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)','Intel(R) HD Graphics 630',
 'ANGLE (Intel, Intel(R) Arc(TM) 140V GPU (16GB) Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (AMD, AMD Radeon 780M Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (Intel, Intel(R) Arc(TM) Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)',
 'ANGLE (Qualcomm, Qualcomm(R) Adreno(TM) 690 GPU Direct3D11 vs_5_0 ps_5_0, D3D11)','Mali-G78'];
const DISCRETE=[NVIDIA,RADEON_RX,'ANGLE (AMD, AMD Radeon VII Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (AMD, AMD Radeon Pro 5500M OpenGL Engine, OpenGL 4.1)',
 'ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)',
 'ANGLE (Intel, Intel(R) Arc(TM) A770M Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)','Intel(R) Arc(TM) A370M Graphics','Intel','Intel Inc.',
 'ANGLE (Intel, Intel(R) Iris(R) Xe MAX Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)'];
const UNKNOWN=['Intel','Intel Inc.','','Mozilla',undefined];
const SOFTWARE=['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)','llvmpipe (LLVM 15.0.7, 256 bits)',
 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)'];
const NAMED=[...INTEGRATED,...DISCRETE,...UNKNOWN];

for(const gpu of SOFTWARE)assert.equal(softwareGpu(gpu),true,gpu);
for(const gpu of NAMED)assert.equal(softwareGpu(gpu),false,String(gpu));
pass('only software renderers count as software: integrated and discrete cards and hidden or unknown names do not');

for(const gpu of NAMED)for(const performance of [false,true])assert.equal(go({gpu,performance}),'reversed',String(gpu));
pass('Auto draws reversed depth on integrated, Apple and discrete GPUs and hidden names, at every Detail level');

for(const gpu of SOFTWARE){assert.equal(go({gpu}),'log',gpu);assert.equal(go({gpu,performance:true}),'linear',gpu);}
pass('a software renderer keeps log depth, or linear at Performance, as it always did');

for(const gpu of [INTEL,APPLE,NVIDIA])for(const performance of [false,true]){
 assert.equal(chooseDepth({gpu,performance,clipControl:false}),performance?'linear':'log',gpu);
 assert.equal(chooseDepth({gpu,performance,clipControl:false,saved:'reversed'}),performance?'linear':'log',gpu);}
pass('without EXT_clip_control nothing is reversed: the walk draws what the Detail level gives');

assert.equal(go({gpu:NVIDIA,saved:'reversed'}),'reversed');assert.equal(go({gpu:INTEL,saved:'log'}),'log');
assert.equal(go({gpu:INTEL,saved:'log',performance:true}),'log');assert.equal(go({gpu:NVIDIA,saved:'reversed',performance:true}),'reversed');
pass('the menu\'s Faster and Classic choices hold on any GPU and at any Detail level');

for(const saved of DEPTH_CHOICES)for(const gpu of [INTEL,NVIDIA]){
 assert.equal(go({asked:'log',saved,gpu}),'log');assert.equal(go({asked:'linear',saved,gpu}),'linear');assert.equal(go({asked:'reversed',saved,gpu}),'reversed');
 assert.equal(chooseDepth({asked:'reversed',saved,gpu,clipControl:false}),'log');assert.equal(go({asked:'other',saved,gpu}),'log');}
pass('?deskdepth= beats the menu and the GPU; reversed without EXT_clip_control, and any other value, mean log as before');

assert.equal(depthNeedsProbe({asked:null,saved:'auto'}),true);assert.equal(depthNeedsProbe({asked:null,saved:'reversed'}),true);
assert.equal(depthNeedsProbe({asked:null,saved:'log'}),false);assert.equal(depthNeedsProbe({asked:'reversed',saved:'log'}),true);
assert.equal(depthNeedsProbe({asked:'log',saved:'auto'}),false);assert.equal(depthNeedsProbe({asked:'linear',saved:'reversed'}),false);
pass('the probe context is made only when its answer can change the choice');
// Exercise the actual source sent to the worker. It has to stand
// alone, agree with the page probe and release the temporary context.
{
 let closed=0,terminated=0,released=0,onPage=0;
 class Surface{
  getContext(type,options){
   assert.equal(type,'webgl2');
   assert.deepEqual(options,{antialias:true,powerPreference:'high-performance'});
   assert.equal(this.width,1);assert.equal(this.height,1);
   return {SAMPLES:1,RENDERER:2,getSupportedExtensions:()=>['EXT_clip_control'],
    getParameter:id=>id===1?4:NVIDIA,
    getExtension:n=>n==='WEBGL_lose_context'?{loseContext:()=>{closed++;}}:null};
  }
 }
 const expected={clipControl:true,samples:4,gpu:NVIDIA};
 const revoke=URL.revokeObjectURL;
 URL.revokeObjectURL=url=>{released++;revoke(url);};
 globalThis.OffscreenCanvas=Surface;
 globalThis.document={createElement(){onPage++;return new Surface();}};
 globalThis.Worker=class{
  constructor(url){queueMicrotask(async()=>{
   const source=await (await fetch(url)).text();
   new Function('OffscreenCanvas','postMessage','document',source)(Surface,data=>this.onmessage({data}),undefined);
  });}
  terminate(){terminated++;}
 };
 try{
  assert.deepEqual(await boardingDepthProbe(),expected);
  assert.deepEqual([onPage,closed,terminated,released],[0,1,1,1]);
  globalThis.Worker=class{constructor(){throw Error('Worker blocked');}};
  assert.deepEqual(await boardingDepthProbe(),expected);
  assert.deepEqual([onPage,closed,terminated,released],[1,2,1,2]);
  delete globalThis.OffscreenCanvas;
  assert.deepEqual(await boardingDepthProbe(),expected);
  assert.deepEqual([onPage,closed,terminated,released],[2,3,1,2]);
 }finally{
  delete globalThis.document;delete globalThis.Worker;delete globalThis.OffscreenCanvas;
  URL.revokeObjectURL=revoke;
 }
}
pass('the boarding probe runs in isolation, releases its resources and falls back if blocked');

{const store=new Map();globalThis.localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v))};
 assert.equal(savedDepth(),'auto');assert.equal(saveDepth('reversed'),true);assert.equal(store.get(DEPTH_KEY),'reversed');assert.equal(savedDepth(),'reversed');
 assert.equal(saveDepth('linear'),false);assert.equal(savedDepth(),'reversed');store.set(DEPTH_KEY,'junk');assert.equal(savedDepth(),'auto');
 globalThis.localStorage={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};assert.equal(savedDepth(),'auto');assert.equal(saveDepth('log'),false);
 delete globalThis.localStorage;assert.equal(saveDepth('log'),false);}
pass('the choice is saved as auto, reversed or log only; blocked storage reads as Auto, and a save it refuses says so');

const walk=fs.readFileSync(new URL('../src/walk/main.public.js',import.meta.url),'utf8'),menu=fs.readFileSync(new URL('../src/walk/graphics-settings.js',import.meta.url),'utf8');
assert.ok(walk.includes("savedDepthChoice=savedDepth()")&&walk.includes('depthProbe=!phone&&depthNeedsProbe('),'the walk reads the saved menu choice, and probes on desktops only');
assert.ok(walk.includes('const reversedDepth=deskDepth===\'reversed\';')&&walk.includes("linearDepth=phone?phoneTest.get('phonedepth')==='linear':deskDepth==='linear';"),'the renderer follows the choice');
assert.ok(/mountGraphicsSettings\(\{(?:cinematic,)?haze:deskDetail,held:hazeHeld,depth:!phone\?/.test(walk),'the Detail menu shows the Depth choice wherever the renderer reads it');
assert.ok(menu.includes("name:'leo-walk-depth'")&&menu.includes('depthUnsaved=!saveDepth(value)')&&menu.includes('A change applies from your next visit.'),'the menu saves the choice for the next visit');
pass('the walk and the Detail menu are wired to it');
console.log(`depth choice: ${passed} checks passed`);
