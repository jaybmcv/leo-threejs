// node scripts/check-walk-frame-time.mjs [--dist=dist-v2[,other/dist]] [--url=https://leo.marscatsvoyage.com/walk.html]
//   [--rounds=1] [--query=a=1&b=2] [--views=scripts/walk-frame-time.json] [--cores=12-23|all] [--out=file.json]
//   [--report] [--headed] [--selftest]
// What a frame of the built walk costs, in milliseconds, standing and turning at the views in
// scripts/walk-frame-time.json. It loads the page a visitor gets (the public script, no debug hook) in real Chrome on
// this PC's graphics card, with vsync and the frame cap off, so the time between frames is what a frame costs. It
// boards as a guest with a dead Leo live address, waits for the whole ship, goes to each view the way the Hub's
// "Go to" does and records the time between frames, the draw calls and the triangles of the main view.
//
// Draw calls and triangles are printed but never judged: between 2026-12-08 and 2026-12-12 they fell (1,145 draws to
// 94 in the arrival hall) while a frame went from 3.6 ms to 41 ms, because the code that hid the draws cost more than
// drawing them. Judge a change to how the walk draws by this check's milliseconds, before and after.
//
// A frame here is a finished render of the main view, the thing a visitor sees. What is judged, per view, standing
// and turning: the median time between frames and the mean (the sample's length over its frames, so a freeze or a
// regular hitch counts in full) against the view's budget, and the waits over 100 ms against "stalls". With several
// rounds the middle round is judged (the slower of two); no round may have more stalls than allowed, and every round
// must have drawn at least 20 frames. A sample that could not be taken fails: the ship or the view still loading, a
// file of the scene that did not arrive, the camera not at the view's spot, deck and heading, the turn not made, the
// drawing size not the one asked for. The sampler is first tried on a made clock (--selftest stops there).
//
// The budgets in the views file are for the PC named there, and every time depends on what else the PC is doing: with
// a game open on it the same build took twice as long a frame. So this is a check to run by hand
// (scripts/checks-by-hand.json), on a quiet PC. The processor time the page's own
// process spent on a frame is printed beside the times and is not judged.
//
// "cores" in the views file (or --cores=first-last) keeps Chrome on those processor threads, and the budgets are for
// them. The walk's frame time depends on the processor's cache: on the PC named there (a Ryzen 9 7900X3D, whose first
// six cores have three times the cache of the other six) one build read 338 fps in the arrival hall on threads 0-11
// and 110 to 125 on threads 12-23, and left to Windows a run read either (2026-12-13). --cores=all leaves it to Windows.
// With two builds (--dist=a,b, or --dist=dist-v2 --url=...) the rounds alternate between them and the table ends with
// one against the other: compare a change with its base that way and trust the ratio more than either number.
// --report prints the table and fails nothing.
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import {spawn,execFileSync} from 'node:child_process';
import WebSocket from 'ws';
import {ANGLE} from './chrome-setup.mjs';

const arg=(name,fallback)=>process.argv.find(a=>a.startsWith('--'+name+'='))?.slice(name.length+3)??fallback,has=name=>process.argv.includes('--'+name);
const CHROME=arg('chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'),rounds=Number(arg('rounds',1)),query=arg('query',''),reportOnly=has('report');
const spec=JSON.parse(await fs.readFile(arg('views','scripts/walk-frame-time.json'),'utf8')),W=spec.width??1920,H=spec.height??1080,STALLS=spec.stalls??2;
const builds=[...arg('dist',arg('url',null)?'':'dist-v2').split(',').filter(Boolean).map(d=>({name:d,dist:path.resolve(d)})),...(arg('url',null)?[{name:arg('url'),url:arg('url')}]:[])];
if(!Number.isInteger(rounds)||rounds<1||rounds>20)throw Error('--rounds is a whole number from 1 to 20');
if(!builds.length)throw Error('No build to measure: give --dist=<built folder> or --url=<walk page>');
const finite=v=>typeof v==='number'&&Number.isFinite(v);
if(!Array.isArray(spec.views)||!spec.views.length)throw Error('The views file names no view to measure');
for(const v of spec.views){
 if(!v?.name||spec.views.filter(o=>o?.name===v.name).length>1)throw Error('Every view needs a name of its own');
 if(!Array.isArray(v.at)||v.at.length!==3||!v.at.every(finite)||(v.yaw!==undefined&&!finite(v.yaw)))throw Error(v.name+' needs "at": [x, y, z], the spot to go to, and may give "yaw" in degrees');
 if(!['standing','turning'].every(k=>finite(v.budget?.[k])&&v.budget[k]>0))throw Error(v.name+' needs a budget in ms for standing and for turning');
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// Keep this process, and so the Chrome it starts (a child process inherits it), on the processor threads asked for.
const CORES=String(arg('cores',spec.cores??'all'));
if(CORES!=='all'){
 const m=/^(\d+)-(\d+)$/.exec(CORES),a=+m?.[1],b=+m?.[2];if(!m||a>b||b>=os.cpus().length)throw Error('--cores is first-last, both thread numbers of this PC (0 to '+(os.cpus().length-1)+'), or all');
 if(process.platform!=='win32')throw Error('--cores works on Windows only: pass --cores=all');
 let mask=0n;for(let i=a;i<=b;i++)mask|=1n<<BigInt(i);
 execFileSync('powershell',['-NoProfile','-NonInteractive','-Command',`(Get-Process -Id ${process.pid}).ProcessorAffinity=[IntPtr]${mask}`],{windowsHide:true,timeout:60000});
}
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.mp4':'video/mp4','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2'};

// A built folder, served as the deploy serves it: files as they are, gzip named by its extension.
async function serve(dir){
 const server=http.createServer(async(req,res)=>{
  const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'walk.html',file=path.resolve(dir,name);
  if(!file.startsWith(dir+path.sep)||!await fs.stat(file).then(s=>s.isFile(),()=>false)){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});createReadStream(file).pipe(res);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));return {origin:'http://127.0.0.1:'+server.address().port,close:()=>{server.close();server.closeAllConnections?.();}};
}

// Runs before the page's own scripts. Finds the renderer the way three's devtools do and notes when each main-view
// render finished, with its draws and triangles. measure() holds still or turns the view by dragging on the canvas, as
// a visitor's mouse does, from its own call to the first animation frame at or past the deadline. A frame is a finished
// main-view render, the thing a visitor sees: animation frames that draw no main view count for nothing, and the waits
// before the first render and after the last are part of the sample, so a freeze anywhere in it is one long frame.
const INIT=`(()=>{const S=window.__frameTime={renderer:null,on:false,frames:[]},hub=new EventTarget(),now=performance.now.bind(performance),raf=window.requestAnimationFrame.bind(window);let cur=null;
 window.__THREE_DEVTOOLS__=hub;S.raf=raf;
 // A scripted pointer cannot be captured; the walk's drag works without the capture.
 const spc=Element.prototype.setPointerCapture,rpc=Element.prototype.releasePointerCapture;
 Element.prototype.setPointerCapture=function(id){if(id!==41)return spc.call(this,id);};Element.prototype.releasePointerCapture=function(id){if(id!==41)return rpc.call(this,id);};
 window.requestAnimationFrame=cb=>raf(t=>{if(S.on&&(!cur||cur.t!==t)){cur={t,calls:0,tris:0,main:false,end:0};S.frames.push(cur);}return cb(t);});
 hub.addEventListener('observe',e=>{const d=e.detail;if(!d?.isWebGLRenderer||S.renderer)return;S.renderer=d;const render=d.render;
  // The main view: the whole ship's scene. Of a frame's passes over it, the one with the most triangles.
  d.render=function(scene,camera){try{return render.apply(this,arguments);}finally{if(S.on&&cur&&scene.isScene&&scene.children.length>20&&d.info.render.triangles>=cur.tris){cur.main=true;cur.end=now();cur.calls=d.info.render.calls;cur.tris=d.info.render.triangles;S.camera=camera;}}};});
 // Where the main view's camera is, and the way it faces in degrees as the walk's links count them (90 looks along +x).
 S.where=()=>{const e=S.camera?.matrixWorld.elements;return e?{at:[e[12],e[13],e[14]].map(v=>Math.round(v*100)/100),facing:Math.round(Math.atan2(-e[8],-e[10])*180/Math.PI)}:null;};
 S.measure=async(ms,turn)=>{const c=S.renderer.domElement,o={pointerId:41,pointerType:'pen',bubbles:true,cancelable:true,isPrimary:true,button:0,buttons:1},x=c.clientWidth/2,y=c.clientHeight/2;
  const drag=dx=>{c.dispatchEvent(new PointerEvent('pointerdown',{...o,clientX:x,clientY:y}));c.dispatchEvent(new PointerEvent('pointermove',{...o,clientX:x+dx,clientY:y}));c.dispatchEvent(new PointerEvent('pointerup',{...o,buttons:0,clientX:x+dx,clientY:y}));};
  const facing=()=>{const e=S.camera?.matrixWorld.elements;return e?Math.atan2(-e[8],-e[10]):0;};
  S.frames=[];cur=null;S.on=true;const t0=now();let last=t0,carry=0,turned=0,a0=null,calls=0;
  for(;;){const t=await new Promise(r=>raf(()=>r(now())));calls++;
   // 0.0042 radians a pixel is the walk's own drag speed (src/walk/input.js).
   if(turn){carry+=turn*Math.PI/180*(t-last)/1000/.0042;const dx=Math.trunc(carry);if(dx){drag(dx);carry-=dx;}}
   last=t;const a=facing();if(a0!==null){let da=a-a0;if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;turned+=da;}a0=a;
   if(t-t0>=ms)break;}
  S.on=false;const elapsed=last-t0,F=S.frames.filter(f=>f.main&&f.end<=last);
  // The waits: sample start to the first finished render, render to render, last render to sample end.
  const waits=[];{let p=t0;for(const f of F){waits.push(f.end-p);p=f.end;}waits.push(last-p);}
  const sorted=a=>[...a].sort((x,y)=>x-y),at=(a,p)=>a.length?a[Math.min(a.length-1,Math.floor(p*a.length))]:null,r2=v=>v===null?null:Math.round(v*100)/100;
  // The median and the 95th centile are of whole frames (render to render); the two part-frames at the ends only add to the worst and the stalls.
  const whole=sorted(F.length>1?waits.slice(1,-1):[]);
  return {frames:F.length,callbacks:calls,elapsed:Math.round(elapsed),mean:F.length?r2(elapsed/F.length):null,median:r2(at(whole,.5)),p95:r2(at(whole,.95)),worst:r2(Math.max(...waits)),over50:waits.filter(v=>v>50).length,over100:waits.filter(v=>v>100).length,
   draws:at(sorted(F.map(f=>f.calls)),.5),triangles:at(sorted(F.map(f=>f.tris)),.5),turned:Math.round(Math.abs(turned)*180/Math.PI)};};
})();`;

// The sampler, tried on a made clock before any browser starts: a page whose animation frames come every 8 ms.
// Drawing its main view in every one of them it reads 8 ms a frame; drawing it in every tenth it reads 80 ms, however
// many animation frames there were; drawing it never it reads no frame at all; and one second without a render is one
// stall. The timing rules below are only as good as this.
async function sampler(drawEvery,{freezeAt=-1}={}){
 let clock=0,queue=[];const window={requestAnimationFrame:cb=>{queue.push(cb);return queue.length;}},performance={now:()=>clock};
 class Element{};Element.prototype.setPointerCapture=()=>{};Element.prototype.releasePointerCapture=()=>{};
 class PointerEvent{constructor(type,o){Object.assign(this,o,{type});}}
 new Function('window','performance','Element','PointerEvent','EventTarget',INIT)(window,performance,Element,PointerEvent,EventTarget);
 const S=window.__frameTime,scene={isScene:true,children:{length:99}},camera={matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}};
 const renderer={isWebGLRenderer:true,info:{render:{calls:7,triangles:1000}},domElement:{clientWidth:100,clientHeight:100,dispatchEvent(){}},render(){}};
 window.__THREE_DEVTOOLS__.dispatchEvent(Object.assign(new Event('observe'),{detail:renderer}));
 // The page's own loop: one animation callback a frame, drawing the main view in some of them.
 let n=0;const loop=()=>{if(drawEvery&&n++%drawEvery===0)S.renderer.render(scene,camera);window.requestAnimationFrame(loop);};window.requestAnimationFrame(loop);
 const done=S.measure(5000,0);let result=null;done.then(r=>result=r);
 for(let frame=0;!result;frame++){if(frame>5000)throw Error('The frame-time sampler did not finish on the made clock');
  clock+=frame===freezeAt?1000:8;const run=queue;queue=[];for(const cb of run)cb(clock);await new Promise(r=>setImmediate(r));}
 return result;
}
{const every=await sampler(1),tenth=await sampler(10),never=await sampler(0),frozen=await sampler(1,{freezeAt:200}),near=(a,b,by)=>Math.abs(a-b)<=by;
 const ok=near(every.mean,8,.1)&&near(every.median,8,.01)&&every.over50===0&&near(every.frames,625,2)
  &&near(tenth.mean,80,2)&&near(tenth.median,80,.01)&&tenth.over50>=60&&near(tenth.frames,62,2)&&tenth.callbacks>600
  &&never.frames===0&&never.mean===null&&never.median===null&&never.over100===1
  &&frozen.over100===1&&near(frozen.worst,1000,1)&&near(frozen.median,8,.01);
 if(!ok)throw Error('The frame-time sampler misreads a made clock: '+JSON.stringify({every,tenth,never,frozen}));}
if(has('selftest')){console.log('Walk frame time: the sampler reads a made clock rightly (every frame drawn, every tenth, none, one freeze)');process.exit(0);}

// Requests that stay open while a page plays (a video, the live socket) say nothing about the ship still loading,
// and nor do the page's own blob: and data: addresses (worker scripts, made pictures), which fetch nothing.
const OPEN_ENDED=new Set(['Media','WebSocket','EventSource','Ping']);
// The files a scene is made of. One that fails to arrive leaves a blank picture or a missing part without any page
// error, and a scene with less in it is quicker: the check names it and stops. Optional .json files (an owner bake that
// was never made for a test build) answer 404 by design and are not counted.
const SCENE_FILE=/\.(?:png|jpe?g|webp|avif|gif|ktx2|basis|glb|gltf|bin|gz|wasm|hdr|woff2?|m?js)$/i,sceneFile=url=>{try{return SCENE_FILE.test(new URL(url).pathname);}catch{return false;}};
// A DevTools connection where every call has a deadline and a closed socket fails what was waiting: a Chrome that
// stops answering fails the check and never holds it open.
async function connect(url){
 const socket=new WebSocket(url,{maxPayload:1<<28,handshakeTimeout:15000}),pending=new Map(),errors=[],loading=new Map(),failed=new Map(),refused=new Map();let id=0,closed=null;
 await new Promise((r,j)=>{socket.once('open',r);socket.once('error',j);});
 const fail=why=>{closed??=why;for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error(closed));}pending.clear();};
 socket.on('close',()=>fail('Chrome closed its debugging connection'));socket.on('error',e=>fail('Chrome\'s debugging connection failed: '+e.message));
 socket.on('message',raw=>{const m=JSON.parse(raw);
  if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}
  else if(m.method==='Runtime.exceptionThrown')errors.push((m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text||'').slice(0,300));
  else if(m.method==='Network.requestWillBeSent'){if(!OPEN_ENDED.has(m.params.type)&&/^https?:/i.test(m.params.request.url))loading.set(m.params.requestId,m.params.request.url);}
  // A file that answers with an error, or whose load breaks, stays in `failed` until the page fetches it again and it
  // arrives. What the check blocks itself, and what the page gave up on purpose, are not failures.
  else if(m.method==='Network.responseReceived'){const u=m.params.response.url;if(m.params.response.status>=400)refused.set(u,m.params.response.status);if(sceneFile(u)){if(m.params.response.status>=400)failed.set(u,'answered '+m.params.response.status);else failed.delete(u);}}
  else if(m.method==='Network.loadingFinished')loading.delete(m.params.requestId);
  else if(m.method==='Network.loadingFailed'){const u=loading.get(m.params.requestId);loading.delete(m.params.requestId);if(u&&!m.params.canceled&&!m.params.blockedReason&&sceneFile(u))failed.set(u,m.params.errorText||'broke off');}});
 const send=(method,params={},limit=60000)=>new Promise((resolve,reject)=>{if(closed){reject(Error(closed));return;}
  const n=++id,timer=setTimeout(()=>{pending.delete(n);reject(Error(method+' was not answered within '+limit/1000+' s'));},limit);pending.set(n,{resolve,reject,timer});
  socket.send(JSON.stringify({id:n,method,params}),e=>{if(e&&pending.delete(n)){clearTimeout(timer);reject(e);}});});
 const ev=async(expression,limit=120000)=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},limit);
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 return {send,ev,errors,loading,failed,refused,close:()=>{closed??='The check closed the connection';socket.close();}};
}
const json=url=>fetch(url,{signal:AbortSignal.timeout(10000)}).then(r=>r.json());

async function run(build){
 const served=build.dist?await serve(build.dist):null,profile=await fs.mkdtemp(path.join(os.tmpdir(),'leo-frame-time-'));
 const chrome=spawn(CHROME,[...(has('headed')?['--window-position=0,0']:['--headless=new']),...ANGLE,'--enable-gpu','--ignore-gpu-blocklist','--remote-debugging-port=0','--user-data-dir='+profile,'--no-first-run','--no-default-browser-check','--disable-extensions',
  '--disable-gpu-vsync','--disable-frame-rate-limit','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--force-device-scale-factor=1','--window-size='+W+','+H,'about:blank'],{stdio:'ignore',windowsHide:true});
 const result={build:build.name,views:[]};let page,browser;
 try{
  let port=0;for(let i=0;i<150&&!port;i++){port=Number((await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8').catch(()=>'')).split('\n')[0])||0;if(!port)await sleep(100);}
  if(!port)throw Error('Chrome did not open its debugging port');
  const tab=(await json('http://127.0.0.1:'+port+'/json/list')).find(t=>t.type==='page');page=await connect(tab.webSocketDebuggerUrl);
  browser=await connect((await json('http://127.0.0.1:'+port+'/json/version')).webSocketDebuggerUrl);
  await page.send('Runtime.enable');await page.send('Page.enable');await page.send('Network.enable');
  // The page is exactly the size the budgets are for, whatever window Chrome made.
  await page.send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:false});
  // The page must not join the real ship, nor count as a visit.
  await page.send('Network.setBlockedURLs',{urls:['*leo-live.marscatsvoyage.com*','*creamery*']});
  await page.send('Page.addScriptToEvaluateOnNewDocument',{source:INIT});
  // Resolution and Detail are both set: left on Auto, a slower build could lower its own detail and be timed doing less.
  const target=new URL(build.url||served.origin+'/walk.html');target.searchParams.set('res','high');target.searchParams.set('detail','high');target.searchParams.set('live','ws://127.0.0.1:1/live');
  for(const [k,v] of new URLSearchParams(query))target.searchParams.set(k,v);
  const started=Date.now();await page.send('Page.navigate',{url:target.href},120000);
  // Board as a guest as soon as the name card shows, then wait for the whole walk.
  const boarded=`(()=>{const n=document.getElementById('name-input');if(n)n.value='Frame time';document.getElementById('who-guest')?.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));return document.body?.dataset.ready==='1'&&!document.documentElement.dataset.leoVisualPreview&&!!__frameTime.renderer})()`;
  for(;;){if(await page.ev(boarded,20000).catch(e=>{if(/debugging connection|closed/.test(e.message))throw e;return false;}))break;if(Date.now()-started>600000)throw Error('The walk was not ready within 10 minutes');await sleep(250);}
  result.readySeconds=Math.round((Date.now()-started)/100)/10;
  // The rest of the ship arrives after the walk is ready, and a room's own parts and pictures when the visitor gets
  // there. All of it is here when, for eight seconds, nothing is being fetched, no scene file has failed, and the
  // geometry and texture counts hold still. What never gets there is not measured: the check says why and stops.
  const quiet=async(what,first,limit)=>{await sleep(first);const from=Date.now();let last=-1,same=0,bad=0;
   while(same<4){
    if(page.failed.size&&++bad>=10){const [u,why]=[...page.failed][0];throw Error('A file of the scene did not load at '+what+', so the scene is not whole: '+u.slice(0,160)+' ('+why+')'+(page.failed.size>1?', and '+(page.failed.size-1)+' more':''));}
    if(!page.failed.size)bad=0;
    if(Date.now()-from>limit)throw Error(what+' was still loading after '+Math.round(limit/1000)+' s ('+page.loading.size+' requests open'+(page.loading.size?', such as '+[...page.loading.values()][0].slice(0,120):'')+')');
    const g=await page.ev('__frameTime.renderer.info.memory.geometries+__frameTime.renderer.info.memory.textures*100000');same=g===last&&!page.loading.size&&!page.failed.size?same+1:0;last=g;await sleep(2000);}};
  await quiet('the whole ship',20000,240000);
  result.loadedSeconds=Math.round((Date.now()-started)/100)/10;
  result.gpu=await page.ev(`(()=>{const gl=__frameTime.renderer.getContext(),d=gl.getExtension('WEBGL_debug_renderer_info');return (d?String(gl.getParameter(d.UNMASKED_RENDERER_WEBGL)):'unknown')+' at '+gl.drawingBufferWidth+'x'+gl.drawingBufferHeight;})()`);
  if(!result.gpu.endsWith(' at '+W+'x'+H))throw Error('The walk draws '+result.gpu.split(' at ').pop()+', not the '+W+'x'+H+' the budgets are for');
  await page.ev(`(()=>{const b=window.__go=new BroadcastChannel('leo-walk');window.__went=[];b.onmessage=e=>{if(e.data?.kind==='went')window.__went.push(e.data);};return true;})()`);
  // The processor time Chrome's processes have used so far, in seconds, by kind of process.
  const used=async()=>{const o={at:performance.now()};for(const p of (await browser.send('SystemInfo.getProcessInfo')).processInfo)o[p.type]=(o[p.type]||0)+p.cpuTime;return o;};
  const sample=async(ms,turn)=>{const a=await used(),m=await page.ev(`__frameTime.measure(${ms},${turn})`),b=await used(),wall=(b.at-a.at)/1000;
   // Chrome kept drawing at the same pace on either side of the sample, so processor seconds a second, times a frame's length.
   m.cpu=m.frames?Math.round(((b.renderer||0)-(a.renderer||0))/wall*m.mean*100)/100:null;return m;};
  let n=0;
  for(const v of spec.views){
   {
    // "Go to", as the Hub sends it, for every view: the page's own start depends on its address and on where this
    // browser last stood. Only this request's own answer counts, and only a yes: a walk that could not stand there
    // stays where it was, and would be timed at the wrong view.
    let went=null;for(let tries=0;tries<30&&!went;tries++){const id='frame-time-'+(++n);
     await page.ev(`(window.__go.postMessage({kind:'go',id:'${id}',search:'?lv=2&at=${v.at.join(',')}&yaw=${v.yaw??90}'}),true)`);
     let reply=null;for(let k=0;k<100&&!reply;k++){await sleep(100);reply=await page.ev(`window.__went.find(w=>w.id==='${id}')||null`);}
     if(!reply)throw Error('The walk did not answer "go to" for '+v.name);
     if(reply.loading){await sleep(1000);continue;}
     if(reply.ok!==true)throw Error('The walk could not go to '+v.name+' at '+v.at.join(', '));went=reply;}
    if(!went)throw Error('The walk was still loading when asked to go to '+v.name);
   }
   // Rooms and their pictures load on arrival, and the camera eases into place.
   await quiet(v.name,4000,120000);await page.ev('__frameTime.measure(1500,0)');
   // The camera follows a few metres behind and above the cat. It must be by the view's spot, on its deck (decks are
   // 4 m apart) and facing the view's way, or the budget would be judged against another sightline.
   const where=await page.ev('__frameTime.where()'),yaw=v.yaw??90,flat=where?Math.hypot(where.at[0]-v.at[0],where.at[2]-v.at[2]):Infinity,up=where?where.at[1]-v.at[1]:NaN,off=where?Math.abs(((where.facing-yaw)%360+540)%360-180):NaN;
   if(!(flat<=(v.within??8)&&up>=-1&&up<=3.5&&off<=25))throw Error('The view for '+v.name+' is '+(where?'at '+where.at.join(', ')+' facing '+where.facing:'without a camera')+', not by '+v.at.join(', ')+' on its deck facing '+yaw);
   const standing=await sample(5000,0),turning=await sample(6000,60);
   // A full turn at 60 degrees a second for as long as the sample ran, less the camera's ease at either end.
   const due=60*turning.elapsed/1000;if(!(turning.turned>=.9*due))throw Error('The view did not turn at '+v.name+' ('+turning.turned+' of '+Math.round(due)+' degrees)');
   result.views.push({name:v.name,where:where.at,facing:where.facing,standing,turning});
  }
  if(page.errors.length)result.errors=page.errors.slice(0,10);
  if(page.refused.size)result.refused=[...page.refused].map(([u,status])=>status+' '+u.replace(/^https?:\/\/[^/]+/,'')).slice(0,20);
 }finally{page?.close();browser?.close();chrome.kill();served?.close();await sleep(800);await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
 return result;
}

const KINDS=['standing','turning'],ms=v=>v===null||v===undefined?'   none':v.toFixed(2),runs=[];
for(let r=0;r<rounds;r++)for(const build of builds){
 const result=await run(build);result.round=r+1;runs.push(result);
 console.log(`${build.name}${rounds>1?' round '+(r+1):''}: ${result.gpu}, ready in ${result.readySeconds} s, whole ship in ${result.loadedSeconds} s`);
 for(const v of result.views)for(const k of KINDS){const m=v[k];console.log(' '+(v.name+' '+k).padEnd(30),'median',ms(m.median).padStart(6),'ms | mean',ms(m.mean).padStart(6),'ms',('('+Math.round(1000*m.frames/m.elapsed)+' fps)').padStart(9),'| p95',ms(m.p95).padStart(6),'worst',ms(m.worst).padStart(7),'| over 50 ms:',m.over50,'over 100 ms:',m.over100,'| processor',ms(m.cpu).padStart(6),'ms | draws',m.draws,'triangles',((m.triangles??0)/1e6).toFixed(2)+'M');}
 if(result.errors)console.log(' page errors:',result.errors.join(' | '));
 if(result.refused)console.log(' answered with an error (optional files, or the check would have stopped):',result.refused.join(' | '));
}
// Per build and view, the middle round by mean frame time (the slower of two): one slow round from another program's
// burst does not fail a build, and one lucky round does not pass it. Stalls count in every round, and every round
// must be a real sample.
const problems=[],judged=new Map();
for(const build of builds)for(const v of spec.views)for(const k of KINDS){
 const rows=runs.filter(r=>r.build===build.name).map(r=>r.views.find(x=>x.name===v.name)?.[k]).filter(Boolean).sort((a,b)=>(a.mean??Infinity)-(b.mean??Infinity)),row=rows[Math.floor(rows.length/2)],budget=v.budget[k],what=`${build.name}: ${v.name} ${k}`;
 if(!row){problems.push(what+' was not measured');continue;}
 judged.set(what,row);
 // A frame every 250 ms at the slowest still gives 20 in a five-second sample; fewer is a freeze, not a sample.
 for(const r of rows)if(!(r.frames>=20))problems.push(`${what} drew ${r.frames} main-view frames in ${(r.elapsed/1000).toFixed(1)} s`);
 if(!(row.median<=budget))problems.push(`${what} takes ${ms(row.median)} ms a frame (median), over its ${budget} ms`);
 if(!(row.mean<=budget))problems.push(`${what} takes ${ms(row.mean)} ms a frame (mean, ${Math.round(1000*row.frames/row.elapsed)} fps), over its ${budget} ms`);
 const stalls=Math.max(...rows.map(r=>r.over100));if(stalls>STALLS)problems.push(`${what} had ${stalls} frames over 100 ms in one round (${STALLS} allowed)`);
}
for(const r of runs)if(r.errors)problems.push(`${r.build}: page errors: ${r.errors[0]}`);
if(builds.length>1){console.log('\nJudged rounds, mean ms a frame'+builds.slice(1).map(b=>', and '+b.name+' against '+builds[0].name).join(''));
 for(const v of spec.views)for(const k of KINDS){const row=builds.map(b=>judged.get(`${b.name}: ${v.name} ${k}`));
  console.log(' '+(v.name+' '+k).padEnd(30),row.map(m=>ms(m?.mean).padStart(7)).join(' '),row.slice(1).map(m=>m&&row[0]?(m.mean/row[0].mean).toFixed(2)+'x':'').join(' '));}}
const out=arg('out',null);if(out){await fs.mkdir(path.dirname(path.resolve(out)),{recursive:true});await fs.writeFile(out,JSON.stringify({at:new Date().toISOString(),machine:spec.machine,width:W,height:H,cores:CORES,query,runs,problems},null,1));}
if(problems.length){console.log((reportOnly?'Over budget (report only):\n ':'Walk frame time FAILED:\n ')+problems.join('\n '));if(!reportOnly)process.exit(1);}
else console.log('Walk frame time: every view within its budget ('+spec.machine+(CORES==='all'?'':', threads '+CORES)+')');
