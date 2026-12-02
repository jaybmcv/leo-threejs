// The desktop's depth choice (src/walk/depth-choice.js): reversed float depth by default where the GPU is the likely
// limit (integrated and Apple GPUs) and the browser draws it, the Detail menu's Depth choice, ?deskdepth=, and how
// main.public.js and graphics-settings.js are wired to it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DEPTH_CHOICES,DEPTH_KEY,chooseDepth,depthNeedsProbe,savedDepth,saveDepth,weakGpu} from '../src/walk/depth-choice.js';

let passed=0;const pass=name=>{passed++;console.log('PASS',name);};
const NVIDIA='ANGLE (NVIDIA, NVIDIA GeForce RTX 3080 (0x00002206) Direct3D11 vs_5_0 ps_5_0, D3D11)';
const RADEON_RX='ANGLE (AMD, AMD Radeon RX 6600 XT Direct3D11 vs_5_0 ps_5_0, D3D11)';
const INTEL='ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)';
const AMD_IGPU='ANGLE (AMD, AMD Radeon(TM) Graphics (0x0000164E) Direct3D11 vs_5_0 ps_5_0, D3D11)';
const APPLE='ANGLE (Apple, ANGLE Metal Renderer: Apple M3, Unspecified Version)';
const go=o=>chooseDepth({clipControl:true,...o});
const WEAK=[INTEL,AMD_IGPU,APPLE,'Apple GPU','ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)','Intel(R) HD Graphics 630',
 'ANGLE (Intel, Intel(R) Arc(TM) 140V GPU (16GB) Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (AMD, AMD Radeon 780M Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (Intel, Intel(R) Arc(TM) Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)',
 'ANGLE (Qualcomm, Qualcomm(R) Adreno(TM) 690 GPU Direct3D11 vs_5_0 ps_5_0, D3D11)','Mali-G78'];
const OTHER=[NVIDIA,RADEON_RX,'ANGLE (AMD, AMD Radeon VII Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (AMD, AMD Radeon Pro 5500M OpenGL Engine, OpenGL 4.1)',
 'ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)',
 'ANGLE (Intel, Intel(R) Arc(TM) A770M Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)','Intel(R) Arc(TM) A370M Graphics','Intel','Intel Inc.',
 'ANGLE (Intel, Intel(R) Iris(R) Xe MAX Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)',
 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)','','Mozilla',undefined];

for(const gpu of WEAK)assert.equal(weakGpu(gpu),true,gpu);
for(const gpu of OTHER)assert.equal(weakGpu(gpu),false,String(gpu));
pass('only GPUs named as integrated or Apple count as weak: discrete cards, software renderers and hidden or unknown names do not');

for(const gpu of WEAK)assert.equal(go({gpu}),'reversed',gpu);
for(const gpu of OTHER)assert.equal(go({gpu}),'log',String(gpu));
pass('Auto draws reversed depth on a weak GPU; anything else keeps log depth');

assert.equal(go({gpu:NVIDIA,performance:true}),'linear');assert.equal(go({gpu:INTEL,performance:true}),'reversed');
pass('Performance keeps linear depth on a discrete card; a weak GPU draws reversed depth there too');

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

{const store=new Map();globalThis.localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v))};
 assert.equal(savedDepth(),'auto');assert.equal(saveDepth('reversed'),true);assert.equal(store.get(DEPTH_KEY),'reversed');assert.equal(savedDepth(),'reversed');
 assert.equal(saveDepth('linear'),false);assert.equal(savedDepth(),'reversed');store.set(DEPTH_KEY,'junk');assert.equal(savedDepth(),'auto');
 globalThis.localStorage={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};assert.equal(savedDepth(),'auto');assert.equal(saveDepth('log'),false);
 delete globalThis.localStorage;assert.equal(saveDepth('log'),false);}
pass('the choice is saved as auto, reversed or log only; blocked storage reads as Auto, and a save it refuses says so');

const walk=fs.readFileSync(new URL('../src/walk/main.public.js',import.meta.url),'utf8'),menu=fs.readFileSync(new URL('../src/walk/graphics-settings.js',import.meta.url),'utf8');
assert.ok(walk.includes("savedDepthChoice=OWNER_BAKE_PAGE?'auto':savedDepth()")&&walk.includes('depthProbe=!phone&&!OWNER_BAKE_PAGE&&depthNeedsProbe('),'the owner bake page neither reads the menu choice nor probes');
assert.ok(walk.includes('const reversedDepth=deskDepth===\'reversed\';')&&walk.includes("linearDepth=phone?phoneTest.get('phonedepth')==='linear':deskDepth==='linear';"),'the renderer follows the choice');
assert.ok(/mountGraphicsSettings\(\{haze:deskDetail,held:hazeHeld,depth:!phone&&!OWNER_BAKE_PAGE\?/.test(walk),'the Detail menu shows the Depth choice wherever the renderer reads it');
assert.ok(menu.includes("name:'leo-walk-depth'")&&menu.includes('depthUnsaved=!saveDepth(value)')&&menu.includes('A change applies from your next visit.'),'the menu saves the choice for the next visit');
pass('the walk and the Detail menu are wired to it');
console.log(`depth choice: ${passed} checks passed`);
