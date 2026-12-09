// Browser component proof with the native Keel Club factory and the exact
// packed roof emitted by check-ship-garden-finish.mjs. This is a fixture with
// controlled lighting and camera, separate from the full walk review.
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {ANGLE,PLAYWRIGHT_FROM} from './chrome-setup.mjs';
const dest=path.resolve(process.argv[2]||'output/garden-finish-proof'),roof=await fs.readFile(path.join(dest,'packed-roof.json')),cherry=await fs.readFile(path.join(dest,'native-cherry.json'));
const source=`
import * as T from 'three';
import {createKeelClub} from './src/walk/keel-club.public.js';
import {installShipGardenFinish} from './src/walk/ship-garden-finish.js';
import {animateGardenWater} from './src/walk/ship-garden-water.js';
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(840,520);r.setPixelRatio(1);document.body.replaceChildren(r.domElement);
const data=await fetch('/roof').then(x=>x.json()),s=new T.Scene(),cam=new T.PerspectiveCamera(61,840/520,.05,500);
s.background=new T.Color(0x252d38);s.add(new T.HemisphereLight(0xfff4df,0x8f8a8d,2.0));
const light=new T.DirectionalLight(0xffe8bb,2);light.position.set(-.6,1,.4);s.add(light);
const waterScene=new T.Scene(),waterCam=new T.PerspectiveCamera(63,840/520,.1,60),wm=new T.MeshStandardMaterial({name:'P6_lake_water',color:0x2b9ea6,transparent:true,opacity:.76,roughness:.18,metalness:.1});
waterScene.background=new T.Color(0x869b99);waterScene.add(new T.HemisphereLight(0xeef9ff,0x637a65,1.4));
const ws=new T.Mesh(new T.PlaneGeometry(23,22).rotateX(-Math.PI/2),wm);ws.name='P6_lake_water';waterScene.add(ws);
const wt=animateGardenWater([ws],{});waterCam.position.set(0,1.73,5.4);waterCam.lookAt(0,0,-2.8);
globalThis.waterProof=async dt=>{wt(dt,0);await r.compileAsync(waterScene,waterCam);r.render(waterScene,waterCam);const gl=r.getContext(),px=new Uint8Array(4*128*128);gl.readPixels(356,196,128,128,gl.RGBA,gl.UNSIGNED_BYTE,px);return {pixels:Array.from(px),calls:r.info.render.calls};};
const {group}=createKeelClub(null);s.add(group);const g=new T.BufferGeometry();
g.setAttribute('position',new T.Float32BufferAttribute(data.coords,3));g.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));
const roof=new T.Mesh(g,new T.MeshBasicMaterial({color:0xaacbea,side:T.DoubleSide}));roof.name='P6_sky_ceiling';s.add(roof);
const tree=new T.ObjectLoader().parse(await fetch('/cherry').then(x=>x.json()));s.add(tree);tree.updateMatrixWorld(true);
const treeCentre=new T.Box3().setFromObject(tree,true).getCenter(new T.Vector3()),canopy=tree.getObjectByName('Blossom_tree_canopy');
const trunk=tree.getObjectByName('Blossom_tree_trunk'),oldTrunk=trunk.clone(false);oldTrunk.name='Control / unmodified cherry trunk';tree.add(oldTrunk);oldTrunk.visible=false;const oldCanopy=canopy.clone(false);oldCanopy.name='Control / pink pads';tree.add(oldCanopy);oldCanopy.visible=false;
const palms=group.getObjectByName('Keel_club_palm_fronds'),m=new T.Matrix4(),v=new T.Vector3(),eye=new T.Vector3();
for(let i=0;i<palms.count;i++){palms.getMatrixAt(i,m);v.setFromMatrixPosition(m);if(Math.abs(v.x+2)<.15&&v.z<-35&&v.z>-36){eye.copy(v);break;}}
if(!eye.length())throw Error('Keel palm missing');
const layout={decks:Array.from({length:20},(_,i)=>({y:-39.7+4*i,atrium:{outline:data.outline}})),rooms:[]};
let garden;const toward=(x,y,z)=>cam.lookAt(x,y,z);
globalThis.paint=async(mode,t=0,night=0)=>{
 if(mode!=='before'&&!garden)garden=installShipGardenFinish(s,layout);
 tree.visible=mode.startsWith('cherry');roof.visible=mode==='sky';oldCanopy.visible=oldTrunk.visible=mode==='cherryBefore';canopy.visible=trunk.visible=!oldCanopy.visible;
 if(tree.visible){group.visible=false;cam.up.set(0,1,0);cam.position.copy(treeCentre).add(new T.Vector3(4,.5,6));cam.lookAt(treeCentre);}
 else if(mode==='sky'){group.visible=false;g.computeBoundingBox();const at=g.boundingBox.getCenter(new T.Vector3());cam.position.set(at.x,at.y-15,at.z);cam.up.set(0,0,-1);toward(at.x,at.y,at.z);}
 else{group.visible=true;cam.up.set(0,1,0);cam.position.set(eye.x+4.1,eye.y-2.35,eye.z+4.85);toward(eye.x,eye.y-.65,eye.z);}
 if(garden){garden.update(.01,cam.position,night);roof.material.uniforms.seconds.value=t;}
 await r.compileAsync(s,cam);r.render(s,cam);
 const gl=r.getContext(),pix=new Uint8Array(4*128*128);gl.readPixels(356,196,128,128,gl.RGBA,gl.UNSIGNED_BYTE,pix);
 return {pixels:Array.from(pix),calls:r.info.render.calls,triangles:r.info.render.triangles,eye:eye.toArray(),roofSide:roof.material.side};
};
globalThis.ready=true;`;
const bundled=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,format:'esm',write:false,logLevel:'silent',tsconfigRaw:{}});
const server=createServer((req,res)=>{if(req.url==='/app.js'){res.setHeader('Content-Type','text/javascript');res.end(bundled.outputFiles[0].contents);}else if(req.url==='/roof'||req.url==='/cherry'){res.setHeader('Content-Type','application/json');res.end(req.url==='/roof'?roof:cherry);}else{res.setHeader('Content-Type','text/html');res.end('<style>*{margin:0}</style><script type=module src=/app.js></script>');}});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));let browser;
try{
 const {chromium}=createRequire(PLAYWRIGHT_FROM)('playwright');browser=await chromium.launch({headless:true,executablePath:process.env.LEO_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:[...ANGLE,'--no-first-run','--disable-background-timer-throttling']});
 const page=await browser.newPage({viewport:{width:840,height:520}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>globalThis.ready,{},{timeout:60000});
 const shot=async(mode,name,t=0,n=0)=>{const a=await page.evaluate(([m,t,n])=>paint(m,t,n),[mode,t,n]);await page.screenshot({path:path.join(dest,name+'.png')});return a;};
 const a=await shot('before','keel-before'),b=await shot('after','keel-after'),c=await shot('sky','atrium-sky-day'),d=await shot('sky','atrium-sky-day-plus-12s',12),e=await shot('sky','atrium-sky-dusk',12,1),f=await shot('cherryBefore','cherry-before'),h=await shot('cherry','cherry-after');
 const change=(a,b)=>{let count=0;for(let i=0;i<a.pixels.length;i+=4){if(Math.max(...[0,1,2].map(k=>Math.abs(a.pixels[i+k]-b.pixels[i+k])))>3)count++;}return count;};
 const waterShot=async dt=>{const v=await page.evaluate(d=>waterProof(d),dt);await page.screenshot({path:path.join(dest,'water-shader-'+dt+'.png')});return v;};const wa=await waterShot(0),wb=await waterShot(2);
 const proof={waterMotionPixels:change(wa,wb),waterDraws:wb.calls,surface:'Standalone production components',palmPosition:a.eye,centrePixels:128*128,palmChanged:change(a,b),cherryChanged:change(f,h),cloudMotion:change(c,d),duskChange:change(d,e),errors};
 assert(proof.waterMotionPixels>700&&proof.waterDraws===1);assert.equal(errors.length,0,errors.join('\n'));assert(proof.palmChanged>100);assert(proof.cherryChanged>300,'pink twig sprays replace the old pads');assert(proof.cloudMotion>100);assert(proof.duskChange>1000);
 await fs.writeFile(path.join(dest,'webgl.json'),JSON.stringify(proof,null,2));console.log(proof);
}finally{await browser?.close();server.close();}
