import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {createTreasureGame} from '../src/walk/aquarium-treasure/game.js';
import {SWIM,swimWorld,swimLocal,limitSwim,distance,gemNear} from '../src/walk/aquarium-treasure/layout.js';
import {createTreasureBoard,FASTEST_MS} from '../server/aquarium-treasure.mjs';
import * as authoring from '../server/aquarium-treasure.authoring.mjs';
import {setFrameOverride,clearFrameOverrides} from '../src/plan/rooms.js';

// Play the swim through its movement and interaction API, and its board through the server's pose observer.
// A small DOM stand-in hosts the controls; this does not stand in for browser or visual checks.
class Element{
 constructor(){this.hidden=false;this.children=[];this.style={};this.listeners={};}
 append(...kids){this.children.push(...kids);}
 addEventListener(type,fn){this.listeners[type]=fn;}
 focus(){}
 setPointerCapture(){}
}
let now=10000;const elements=[];
globalThis.document={head:new Element(),body:new Element(),createElement(tag){if(tag==='canvas')return createCanvas(1,1);const e=new Element();elements.push(e);return e;}};
globalThis.addEventListener=()=>{};
const saved=new Map();globalThis.localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
Object.defineProperty(globalThis,'performance',{value:{now:()=>now},configurable:true});
for(const change of [{},{dx:7,dz:-3,yawDeg:37,mirror:true}]){
 setFrameOverride('commons-1',change);
 for(const p of [SWIM.entry,SWIM.door,...SWIM.gems])assert(distance(swimLocal(swimWorld(p)),p)<1e-9);
}clearFrameOverrides();
const tank=new T.Group(),controller={position:new T.Vector3(...swimWorld(SWIM.door)),velocity:new T.Vector3(),place(p){this.position.copy(p);this.velocity.set(0,0,0);this.grounded=true;}};
const input={enabled:true,down:new Set()},follow={yaw:0,pitch:0,mode:'third',distance:3.4,current:3.4},camera=new T.PerspectiveCamera();
const game=createTreasureGame({tank,controller,follow,camera,input,live:()=>null,onOpen(){input.enabled=false;},onClose(){input.enabled=true;}});
// Project the wording's left and right edges from the gallery, in either handedness of the room.
for(const mirror of [false,true]){
 const root=new T.Group();root.scale.z=mirror?-1:1;
 const g=createTreasureGame({tank:root,controller,follow,camera,input,live:()=>null}),sign=g.group.children.find(o=>o.material?.map);
 root.updateMatrixWorld(true);const pos=sign.geometry.attributes.position,uv=sign.geometry.attributes.uv;
 const centre=sign.getWorldPosition(new T.Vector3()),view=new T.PerspectiveCamera(60,1,.1,20);
 view.position.copy(centre).add(new T.Vector3(0,0,mirror?-3:3));view.lookAt(centre);view.updateMatrixWorld(true);
 const edge=u=>{const i=Array.from({length:uv.count},(_,k)=>k).find(k=>uv.getX(k)===u&&uv.getY(k)===0);return new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(sign.matrixWorld).project(view).x;};
 assert(edge(0)<edge(1),'Aquarium door lettering is mirrored from the gallery');
}
assert.equal(game.near(controller.position)?.op,'enter');game.use({op:'enter'});
assert(game.active);assert(game.contains(controller.position));assert.equal(game.found,0);
game.use({op:'finish'});assert(!game.done,'The chest cannot finish a run before the gems');
function tick(k={x:0,y:0,held:false,jump:false},g=game){now+=1000/60;g.step(1/60,k);g.updateCamera(1/60);
 assert(distance(swimLocal(controller.position.toArray()),limitSwim(swimLocal(controller.position.toArray())))<1e-7,'Swimmer left its body bounds');
 assert(camera.position.toArray().every(Number.isFinite));}
function swimTo(local,g=game){const dest=new T.Vector3(...swimWorld(local));let n=0;
 while(controller.position.distanceTo(dest)>.18&&n++<5000){const d=dest.clone().sub(controller.position).normalize();follow.yaw=Math.atan2(d.x,d.z);follow.pitch=Math.asin(d.y);tick({x:0,y:1},g);}
 assert(n<5000,'Cannot swim to '+local.join(','));
}
// All seven need horizontal and vertical movement. The route crosses over the tunnel on the way to the right reef.
for(const g of SWIM.gems)swimTo([g[0],g[1]-SWIM.offset,g[2]]);
assert.equal(game.found,7);assert(!game.done,'The last gem leaves the clock running');
swimTo(SWIM.chest);assert.equal(game.near(controller.position)?.op,'finish');game.use({op:'finish'});assert(game.done);
assert(saved.has('leo-aquarium-best'));assert(!input.enabled);game.close();assert(input.enabled);
game.leave();assert(!game.active);assert(controller.grounded);assert(controller.position.distanceTo(new T.Vector3(...swimWorld(SWIM.door)))<1e-8);
game.use({op:'enter'});assert.equal(game.found,0);assert(!game.done);
// Drive hard into every side, the lid, bed and tunnel; no input can leave the water.
for(const [yaw,pitch] of [[0,0],[Math.PI,0],[Math.PI/2,0],[-Math.PI/2,0],[0,Math.PI/2],[0,-Math.PI/2]]){
 follow.yaw=yaw;follow.pitch=pitch;for(let i=0;i<1000;i++)tick({x:0,y:1});}
game.leave(false);assert(!game.active);
// The desktop walk's one draw: while no gem is found, the seven gems draw as one mesh and their glows as one instanced
// draw, where the gems and glows are; the first find goes back to the gems one by one, and a new swim to the two again.
{
 const one=createTreasureGame({tank:new T.Group(),controller,follow,camera,input,live:()=>null,oneDraw:true}),part=n=>one.group.children.find(o=>o.name===n);
 const gems=one.group.children.filter(o=>o.isMesh&&o.children.some(c=>c.isSprite)),merged=part('Aquarium_treasure_gems'),glows=part('Aquarium_treasure_glows');
 const shown=()=>[merged.visible,glows.visible,...gems.map(g=>g.visible)].map(Number).join('');
 assert.equal(gems.length,7);assert.equal(shown(),'110000000','Before a swim the merged gems and glows draw instead of the gems');
 assert.equal(merged.geometry.attributes.position.count,gems.reduce((n,g)=>n+g.geometry.attributes.position.count,0));
 // The lounge's frame is mirrored, and three turns a mirrored mesh's faces: the glows draw both sides, in one pass.
 assert(glows.material.side===T.DoubleSide&&glows.material.forceSinglePass,'The glows would be culled in a mirrored tank');
 const m=new T.Matrix4(),at=new T.Vector3(),q=new T.Quaternion(),size=new T.Vector3(),c=new T.Color();
 gems.forEach((g,i)=>{glows.getMatrixAt(i,m);m.decompose(at,q,size);const sprite=g.children.find(o=>o.isSprite);glows.getColorAt(i,c);
  assert(at.distanceTo(g.position)<1e-6&&size.distanceTo(sprite.scale)<1e-6&&Math.hypot(c.r-sprite.material.color.r,c.g-sprite.material.color.g,c.b-sprite.material.color.b)<1e-6,'Glow '+i+' is not at its gem');});
 controller.place(new T.Vector3(...swimWorld(SWIM.door)));one.use({op:'enter'});assert.equal(shown(),'110000000');
 swimTo([SWIM.gems[0][0],SWIM.gems[0][1]-SWIM.offset,SWIM.gems[0][2]],one);assert.equal(one.found,1);assert.equal(shown(),'000111111','The first find shows the six gems left');
 for(const g of SWIM.gems.slice(1))swimTo([g[0],g[1]-SWIM.offset,g[2]],one);assert.equal(shown(),'000000000');
 one.leave(false);one.use({op:'enter'});assert.equal(shown(),'110000000','A new swim draws the merged gems again');one.leave(false);
}
console.log('Aquarium: seven gems through swim controls, chest, camera, exit, restart, bounds and room transforms pass.');

delete globalThis.document;
await fs.mkdir('.qa',{recursive:true});const dir=await fs.mkdtemp(path.resolve('.qa/treasure-')),file=path.join(dir,'times.json'),answers=[];
const board=createTreasureBoard({file,now:()=>now,log(){},send(ws,msg){answers.push({ws,msg});}});
const visitor=id=>({ws:id,name:id,pos:swimWorld(SWIM.door),discord:id==='guest'?null:{discordId:id}});
const start=v=>board.message(v,{op:'start'}),finish=(v,ms)=>{board.message(v,{op:'finish',ms});return answers.at(-1).msg;};
function pose(v,p){v.pos=swimWorld(p);board.observe(v);}
function travel(v,from,to){const n=Math.max(1,Math.ceil(distance(from,to)/.2));for(let i=1;i<=n;i++){now+=55;pose(v,from.map((x,k)=>x+(to[k]-x)*i/n));}}
const v=visitor('Cosmo');start(v);let t0=now,last=[...SWIM.entry];pose(v,last);
for(const g of SWIM.gems){const p=[g[0],g[1]-SWIM.offset,g[2]];travel(v,last,p);last=p;}
travel(v,last,SWIM.chest);const good=finish(v,Math.round(now-t0));assert(good.ok);assert(good.newBest);assert.equal(good.rank,1);
now+=4000;const missing=visitor('Missing');start(missing);const missingAt=now;travel(missing,SWIM.entry,SWIM.chest);assert.equal(finish(missing,Math.round(now-missingAt)).ok,false);
const warp=visitor('Warp');start(warp);for(const g of SWIM.gems){now+=1;pose(warp,[g[0],g[1]-.8,g[2]]);}pose(warp,SWIM.chest);assert.equal(finish(warp,1100).ok,false);
const guest=visitor('guest');start(guest);assert.equal(finish(guest,1000).why,'sign-in');
now+=4000;v.pos=swimWorld(SWIM.door);start(v);board.message(v,{op:'cancel'});now+=10000;pose(v,SWIM.chest);assert.equal(finish(v,10000).ok,false);
await new Promise(r=>setTimeout(r,1100));assert.equal(JSON.parse(await fs.readFile(file,'utf8')).length,1);
const reload=createTreasureBoard({file,now:()=>now,log(){},send(ws,msg){answers.push({ws,msg});}});reload.message(v,{op:'board'});
assert.equal(answers.at(-1).msg.top[0].name,'Cosmo');assert.equal(answers.at(-1).msg.you.ms,good.ms);
assert(dir.startsWith(path.resolve('.qa')+path.sep));await fs.rm(dir,{recursive:true});
console.log('Aquarium board: observed gem visits, valid clock, missing gems, warps, sign-in, cancellation and persistence pass.');

// The board on a slow connection, for both copies of the server file. A page swims the seven gems and sends what it does
// with its own times; the link passes each message on at link(t), in order; the server takes poses as live-core.mjs does
// (at most 25 at once, 20 a second).
const course=[...SWIM.gems.map(g=>[g[0],g[1]-SWIM.offset,g[2]]),SWIM.chest];
for(const [copy,create] of [['server',createTreasureBoard],['authoring',authoring.createTreasureBoard]]){
 let clock=0,answer=null;const nowhere=path.resolve('.qa/no-such-folder/times.json');
 function swim(id,{speed=SWIM.speed,link=t=>t,claim=ms=>ms}={}){
  const v={ws:{},name:id,discord:{discordId:id},pos:swimWorld(SWIM.door)},sent=[[0,()=>board.message(v,{op:'start'})]];
  let t=0,q=[...SWIM.entry],tokens=25,at=0;
  const say=p=>sent.push([t,()=>{tokens=Math.min(25,tokens+(clock-at)/50);at=clock;if(tokens<1)return;tokens--;v.pos=swimWorld(p);board.observe(v);}]);
  for(const to of course){const from=[...q],d=distance(from,to),n=Math.ceil(d/(speed*.1));for(let i=1;i<=n;i++){t+=d/speed*1000/n;q=from.map((x,k)=>x+(to[k]-x)*i/n);say(q);}}
  const ms=Math.round(t);sent.push([t,()=>board.message(v,{op:'finish',ms:claim(ms)})]);
  const from=clock;for(const [s,f] of sent){clock=from+link(s);f();}
  clock+=60000;return {...answer,said:ms};
 }
 const board=create({file:nowhere,now:()=>clock,log(){},send:(_,m)=>{answer=m;}});
 // Nothing gets through from a for s seconds; then all of it at once.
 const stall=(a,s)=>t=>t>=a&&t<a+s*1000?a+s*1000:t;
 const clean=swim('clean');assert(clean.ok&&clean.ms===clean.said,copy+': a swim on a good link keeps its time');const T=clean.said;
 for(const s of [1,1.5,2.5]){const r=swim('stall'+s,{link:stall(7000,s)});assert(r.ok&&r.ms===r.said,`${copy}: a ${s} s stall mid-swim: ${JSON.stringify(r)}`);}
 {const r=swim('start',{link:stall(0,1.9)});assert(r.ok&&r.ms===r.said,copy+': a stall as the swim starts '+JSON.stringify(r));}
 for(const s of [3.5,9]){const r=swim('late'+s,{link:t=>t>=T?t+s*1000:t});assert(r.ok&&r.ms===r.said,`${copy}: a finish held up ${s} s: ${JSON.stringify(r)}`);}
 {const r=swim('shaved',{speed:3.2,claim:ms=>ms-3000});assert(r.ok&&r.ms>=r.said-1000&&r.ms<=r.said,copy+': 3 s shaved off a watched swim is at most 1 s '+JSON.stringify(r));}
 assert(!swim('impossible',{claim:ms=>ms-3000}).ok,copy+': a time too short for the way swum is refused');
 {const r=swim('hidden',{link:t=>t>=T-6000?t+6000:t,claim:()=>FASTEST_MS});assert(!r.ok,copy+': a stall does not hide a time too short for the way swum');}
 for(const link of [undefined,stall(7000,1.5)])assert(!swim('fast',{speed:5.5,link}).ok,copy+': 5.5 m/s is refused');
}
// The floor for a time: the shortest way from the door through all seven gems, in any order, touching each as the page
// counts it, to the chest's prompt (2 m), as if there were no walls. It must stay above the floor, and not by much.
{const orders=a=>a.length<2?[a]:a.flatMap((x,i)=>orders([...a.slice(0,i),...a.slice(i+1)]).map(o=>[x,...o]));
 function shortest(order,rounds){
  const spots=[SWIM.entry,...order.map(i=>course[i]),SWIM.chest],within=[0,...order.map(()=>SWIM.reach),2],at=spots.map(p=>[...p]);
  for(let n=0;n<rounds;n++)for(let k=1;k<at.length;k++){
   const a=at[k-1],b=at[k+1];let p=a;
   if(b){const ab=b.map((x,i)=>x-a[i]),u=spots[k].reduce((s,x,i)=>s+(x-a[i])*ab[i],0)/ab.reduce((s,x)=>s+x*x,1e-9);p=a.map((x,i)=>x+ab[i]*Math.max(0,Math.min(1,u)));}
   const d=distance(p,spots[k]);at[k]=d>within[k]?spots[k].map((x,i)=>x+(p[i]-x)*within[k]/d):p;}
  let m=0;for(let k=1;k<at.length;k++)m+=distance(at[k-1],at[k]);return m;
 }
 const best=orders([0,1,2,3,4,5,6]).map(o=>[shortest(o,20),o]).sort((a,b)=>a[0]-b[0]).slice(0,20).map(([,o])=>shortest(o,2000)).sort((a,b)=>a-b)[0],s=best/SWIM.speed;
 assert(FASTEST_MS/1000<s&&FASTEST_MS/1000>s*.9,`The fastest time, ${FASTEST_MS/1000} s, against the shortest way: ${best.toFixed(1)} m, ${s.toFixed(1)} s`);
 assert.equal(authoring.FASTEST_MS,FASTEST_MS);
 // A time under it is refused; a record from before the floor still loads.
 await fs.mkdir('.qa',{recursive:true});const dir=await fs.mkdtemp(path.resolve('.qa/treasure-')),file=path.join(dir,'times.json');
 await fs.writeFile(file,JSON.stringify([{id:'old',name:'Old record',ms:9000,at:'2026-11-20T00:00:00.000Z'}]));
 let answer;const board=createTreasureBoard({file,log(){},send:(_,m)=>{answer=m;}});board.message({ws:{},discord:{discordId:'old'}},{op:'board'});assert.equal(answer.you.ms,9000);
 assert(dir.startsWith(path.resolve('.qa')+path.sep));await fs.rm(dir,{recursive:true});
 console.log(`Aquarium board on a slow link, both copies: stalls to 2.5 s, a late start and late finishes keep the page's time; shaved, hidden and too fast swims do not. Shortest way ${best.toFixed(1)} m, ${s.toFixed(1)} s; the floor ${FASTEST_MS/1000} s; old records load.`);}
