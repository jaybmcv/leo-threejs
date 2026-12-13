// node scripts/check-walk-frame-time.mjs [--dist=dist-v2[,other/dist]] [--url=https://leo.marscatsvoyage.com/walk.html]
//   [--rounds=1] [--query=a=1&b=2] [--views=scripts/walk-frame-time.json] [--out=file.json] [--report] [--headed]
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
// The budgets in the views file are for the PC named there (they are wide: about twice what it measures), and every
// time depends on what else the PC is doing. So this is a check to run by hand (scripts/checks-by-hand.json), on a
// quiet PC. With two builds (--dist=a,b, or --dist=dist-v2 --url=...) the rounds alternate between them and the
// table shows both: compare a change with its base that way and trust the ratio more than either number.
// --report prints the table and fails nothing.
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import {spawn} from 'node:child_process';
import WebSocket from 'ws';
import {ANGLE} from './chrome-setup.mjs';

const arg=(name,fallback)=>process.argv.find(a=>a.startsWith('--'+name+'='))?.slice(name.length+3)??fallback,has=name=>process.argv.includes('--'+name);
const CHROME=arg('chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'),rounds=Number(arg('rounds',1)),query=arg('query',''),reportOnly=has('report');
const spec=JSON.parse(await fs.readFile(arg('views','scripts/walk-frame-time.json'),'utf8')),W=spec.width??1920,H=spec.height??1080;
const builds=[...arg('dist',arg('url',null)?'':'dist-v2').split(',').filter(Boolean).map(d=>({name:d,dist:path.resolve(d)})),...(arg('url',null)?[{name:arg('url'),url:arg('url')}]:[])];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.mp4':'video/mp4','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2'};

// A built folder, served as the deploy serves it: files as they are, gzip named by its extension.
async function serve(dir){
 const server=http.createServer(async(req,res)=>{
  const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'walk.html',file=path.resolve(dir,name);
  if(!file.startsWith(dir+path.sep)||!await fs.stat(file).then(s=>s.isFile(),()=>false)){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});createReadStream(file).pipe(res);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));return {origin:'http://127.0.0.1:'+server.address().port,close:()=>server.close()};
}

// Runs before the page's own scripts. Finds the renderer the way three's devtools do, times every animation frame
// while recording, and notes each render call's draws and triangles. measure() holds still or turns the view by
// dragging on the canvas, as a visitor's mouse does.
const INIT=`(()=>{const S=window.__frameTime={renderer:null,on:false,frames:[]},hub=new EventTarget(),now=performance.now.bind(performance),raf=window.requestAnimationFrame.bind(window);let cur=null;
 window.__THREE_DEVTOOLS__=hub;S.raf=raf;
 // A scripted pointer cannot be captured; the walk's drag works without the capture.
 const spc=Element.prototype.setPointerCapture,rpc=Element.prototype.releasePointerCapture;
 Element.prototype.setPointerCapture=function(id){if(id!==41)return spc.call(this,id);};Element.prototype.releasePointerCapture=function(id){if(id!==41)return rpc.call(this,id);};
 window.requestAnimationFrame=cb=>raf(t=>{if(S.on&&(!cur||cur.t!==t)){cur={t,calls:0,tris:0};S.frames.push(cur);}return cb(t);});
 hub.addEventListener('observe',e=>{const d=e.detail;if(!d?.isWebGLRenderer||S.renderer)return;S.renderer=d;const render=d.render;
  // The main view: the whole ship's scene. Of a frame's passes over it, the one with the most triangles.
  d.render=function(scene,camera){try{return render.apply(this,arguments);}finally{if(S.on&&cur&&scene.isScene&&scene.children.length>20&&d.info.render.triangles>=cur.tris){cur.calls=d.info.render.calls;cur.tris=d.info.render.triangles;S.camera=camera;}}};});
 S.measure=async(ms,turn)=>{const c=S.renderer.domElement,o={pointerId:41,pointerType:'pen',bubbles:true,cancelable:true,isPrimary:true,button:0,buttons:1},x=c.clientWidth/2,y=c.clientHeight/2;
  const drag=dx=>{c.dispatchEvent(new PointerEvent('pointerdown',{...o,clientX:x,clientY:y}));c.dispatchEvent(new PointerEvent('pointermove',{...o,clientX:x+dx,clientY:y}));c.dispatchEvent(new PointerEvent('pointerup',{...o,buttons:0,clientX:x+dx,clientY:y}));};
  const facing=()=>{const e=S.camera?.matrixWorld.elements;return e?Math.atan2(-e[8],-e[10]):0;};
  S.frames=[];cur=null;S.on=true;const t0=now();let last=t0,carry=0,turned=0,a0=null;
  for(;;){const t=await new Promise(r=>raf(()=>r(now())));if(t-t0>=ms)break;
   // 0.0042 radians a pixel is the walk's own drag speed (src/walk/input.js).
   if(turn){carry+=turn*Math.PI/180*(t-last)/1000/.0042;const dx=Math.trunc(carry);if(dx){drag(dx);carry-=dx;}}
   last=t;const a=facing();if(a0!==null){let da=a-a0;if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;turned+=Math.abs(da);}a0=a;}
  S.on=false;const F=S.frames.slice(1,-1),iv=[];for(let i=0;i<F.length-1;i++)iv.push(F[i+1].t-F[i].t);
  const sorted=a=>[...a].sort((x,y)=>x-y),at=(a,p)=>a.length?a[Math.min(a.length-1,Math.floor(p*a.length))]:0,s=sorted(iv),r2=v=>Math.round(v*100)/100;
  return {frames:iv.length,median:r2(at(s,.5)),p95:r2(at(s,.95)),worst:r2(s.at(-1)??0),over50:iv.filter(v=>v>50).length,over100:iv.filter(v=>v>100).length,
   draws:at(sorted(F.map(f=>f.calls)),.5),triangles:at(sorted(F.map(f=>f.tris)),.5),turned:Math.round(turned*180/Math.PI)};};
})();`;

async function connect(url){
 const socket=new WebSocket(url,{maxPayload:1<<28}),pending=new Map(),errors=[];let id=0;await new Promise((r,j)=>{socket.once('open',r);socket.once('error',j);});
 socket.on('message',raw=>{const m=JSON.parse(raw);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p?.reject(Error(m.error.message)):p?.resolve(m.result);}
  else if(m.method==='Runtime.exceptionThrown')errors.push((m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text||'').slice(0,300));});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});socket.send(JSON.stringify({id:n,method,params}));});
 // Every call has a deadline of its own: a page that stops answering fails the check and never holds it open.
 const ev=async(expression,limit=120000)=>{let timer;const r=await Promise.race([send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true}),new Promise(done=>{timer=setTimeout(done,limit,null);})]).finally(()=>clearTimeout(timer));
  if(!r)throw Error('The page did not answer within '+limit/1000+' s');if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 return {send,ev,errors,close:()=>socket.close()};
}

async function run(build){
 const served=build.dist?await serve(build.dist):null,profile=await fs.mkdtemp(path.join(os.tmpdir(),'leo-frame-time-'));
 const chrome=spawn(CHROME,[...(has('headed')?['--window-position=0,0']:['--headless=new']),...ANGLE,'--enable-gpu','--ignore-gpu-blocklist','--remote-debugging-port=0','--user-data-dir='+profile,'--no-first-run','--no-default-browser-check','--disable-extensions',
  '--disable-gpu-vsync','--disable-frame-rate-limit','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--force-device-scale-factor=1','--window-size='+W+','+H,'about:blank'],{stdio:'ignore',windowsHide:true});
 const result={build:build.name,views:[]};
 try{
  let port=0;for(let i=0;i<150&&!port;i++){port=Number((await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8').catch(()=>'')).split('\n')[0])||0;if(!port)await sleep(100);}
  if(!port)throw Error('Chrome did not open its debugging port');
  const tab=(await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json())).find(t=>t.type==='page'),page=await connect(tab.webSocketDebuggerUrl);
  await page.send('Runtime.enable');await page.send('Page.enable');await page.send('Network.enable');
  // The page must not join the real ship, nor count as a visit.
  await page.send('Network.setBlockedURLs',{urls:['*leo-live.marscatsvoyage.com*','*creamery*']});
  await page.send('Page.addScriptToEvaluateOnNewDocument',{source:INIT});
  const target=new URL(build.url||served.origin+'/walk.html');target.searchParams.set('res','high');target.searchParams.set('live','ws://127.0.0.1:1/live');
  for(const [k,v] of new URLSearchParams(query))target.searchParams.set(k,v);
  const started=Date.now();await page.send('Page.navigate',{url:target.href});
  // Board as a guest as soon as the name card shows, then wait for the whole walk.
  const boarded=`(()=>{const n=document.getElementById('name-input');if(n)n.value='Frame time';document.getElementById('who-guest')?.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));return document.body?.dataset.ready==='1'&&!document.documentElement.dataset.leoVisualPreview&&!!__frameTime.renderer})()`;
  for(;;){if(await page.ev(boarded,20000).catch(()=>false))break;if(Date.now()-started>600000)throw Error('The walk was not ready within 10 minutes');await sleep(250);}
  result.readySeconds=Math.round((Date.now()-started)/100)/10;
  // The rest of the ship arrives after the walk is ready: wait until the geometry and texture counts hold still.
  await sleep(20000);{let last=-1,same=0;for(let k=0;k<120&&same<4;k++){const g=await page.ev('__frameTime.renderer.info.memory.geometries+__frameTime.renderer.info.memory.textures*100000');same=g===last?same+1:0;last=g;await sleep(2000);}}
  result.loadedSeconds=Math.round((Date.now()-started)/100)/10;
  result.gpu=await page.ev(`(()=>{const gl=__frameTime.renderer.getContext(),d=gl.getExtension('WEBGL_debug_renderer_info');return (d?String(gl.getParameter(d.UNMASKED_RENDERER_WEBGL)):'unknown')+' at '+gl.drawingBufferWidth+'x'+gl.drawingBufferHeight;})()`);
  await page.ev(`(()=>{const b=window.__go=new BroadcastChannel('leo-walk');window.__went=null;b.onmessage=e=>{if(e.data.kind==='went')window.__went=e.data;};return true;})()`);
  for(const v of spec.views){
   if(v.at){await page.ev(`(window.__went=null,window.__go.postMessage({kind:'go',id:'frame-time-'+Math.random(),search:'?lv=2&at=${v.at.join(',')}&yaw=${v.yaw??90}'}),true)`);
    let went=null;for(let k=0;k<300&&!(went&&!went.loading);k++){went=await page.ev('window.__went');await sleep(100);}if(!went||went.loading)throw Error('The walk did not go to '+v.name);}
   // Rooms and their pictures load on arrival, and the camera eases into place.
   await sleep(12000);await page.ev('__frameTime.measure(1500,0)');
   const standing=await page.ev('__frameTime.measure(5000,0)'),turning=await page.ev('__frameTime.measure(6000,60)');
   if(turning.turned<180)throw Error('The view did not turn at '+v.name+' ('+turning.turned+' degrees of 360)');
   result.views.push({name:v.name,standing,turning});
  }
  if(page.errors.length)result.errors=page.errors.slice(0,10);
  page.close();
 }finally{chrome.kill();served?.close();await sleep(800);await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
 return result;
}

const runs=[];
for(let r=0;r<rounds;r++)for(const build of builds){
 const result=await run(build);runs.push(result);
 console.log(`${build.name}${rounds>1?' round '+(r+1):''}: ${result.gpu}, ready in ${result.readySeconds} s, whole ship in ${result.loadedSeconds} s`);
 for(const v of result.views)for(const k of ['standing','turning']){const m=v[k];console.log(' '+(v.name+' '+k).padEnd(30),(m.median.toFixed(2)+' ms').padStart(9),('('+Math.round(1000/m.median)+' fps)').padStart(10),'p95',m.p95.toFixed(1).padStart(6),'worst',m.worst.toFixed(0).padStart(4),'| over 50 ms:',m.over50,'over 100 ms:',m.over100,'| draws',m.draws,'triangles',(m.triangles/1e6).toFixed(2)+'M');}
 if(result.errors)console.log(' page errors:',result.errors.join(' | '));
}
// Per build and view, the best round: another program's burst slows a round, nothing speeds one up.
const problems=[];
for(const build of builds)for(const v of spec.views)for(const k of ['standing','turning']){
 const rows=runs.filter(r=>r.build===build.name).map(r=>r.views.find(x=>x.name===v.name)?.[k]).filter(Boolean),best=rows.sort((a,b)=>a.median-b.median)[0],budget=v.budget?.[k];
 if(!best)problems.push(`${build.name}: ${v.name} ${k} was not measured`);
 else{if(budget&&best.median>budget)problems.push(`${build.name}: ${v.name} ${k} takes ${best.median.toFixed(1)} ms a frame, over its ${budget} ms`);
  if(best.over100>(spec.stalls??2))problems.push(`${build.name}: ${v.name} ${k} had ${best.over100} frames over 100 ms`);}
}
for(const r of runs)if(r.errors)problems.push(`${r.build}: page errors: ${r.errors[0]}`);
const out=arg('out',null);if(out){await fs.mkdir(path.dirname(path.resolve(out)),{recursive:true});await fs.writeFile(out,JSON.stringify({at:new Date().toISOString(),machine:spec.machine,width:W,height:H,query,runs,problems},null,1));}
if(problems.length){console.log((reportOnly?'Over budget (report only):\n ':'Walk frame time FAILED:\n ')+problems.join('\n '));if(!reportOnly)process.exit(1);}
else console.log('Walk frame time: every view within its budget ('+spec.machine+')');
