import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {createFrog,FROG_AT} from '../src/walk/frog.js';
import {Colliders} from '../src/walk/collision.js';
import {Controller} from '../src/walk/controller.js';
import {addAtriumStage,stageGeometry} from '../src/v2/atrium-stage.js';
import {gotoFloor} from '../src/v2/goto-floor.js';
import {createFrogTrip,frogStrength} from '../src/walk/frog-trip.js';
import {walkAudioOutput} from '../src/walk/frog-audio.js';
import {WalkInput} from '../src/walk/input.js';
import {walkBindings} from '../src/walk/bindings.js';
import {spotIndex} from '../src/walk/rest.js';
import layout from '../src/plan/selected-layout.js';

// The entries must use the same hooks that this check runs, without a second trip policy in the frame or draw.
for(const entry of ['main.js','main.authoring.js','main.prepared.js','main.public.js']){
 const source=readFileSync(new URL('../src/walk/'+entry,import.meta.url),'utf8');
 const loop=source.match(/^renderer\.setAnimationLoop\(\(\)=>\{([\s\S]*?)^\}\);/m)?.[1]??'';
 const draw=source.match(/^function draw\(view\)\{([\s\S]*?)^\}/m)?.[1]??'';
 assert(/^\r?\n frogTrip\.beforeFrame\(\);/.test(loop),entry+' ticks the trip before any early frame return');
 assert(/^ frogTrip\.afterDraw\(view\);/m.test(draw),entry+' calls the shared picture hook');
 assert.equal(loop.match(/\bfrogTrip\b/g)?.length,1,entry+' has no extra trip logic in the frame');
 assert.equal(draw.match(/\bfrogTrip\b/g)?.length,1,entry+' has no extra trip logic in the draw');
}

// Real capsule motion against the apron, unchanged seating and the new small collider.
const scene=new T.Scene(),colliders=new Colliders(),floor=new T.Mesh(new T.BoxGeometry(60,.2,60));floor.position.set(100,FROG_AT[1]-.1,30);colliders.addStatic(floor);
const parts=[],rests=[];addAtriumStage({parts,rests,y:FROG_AT[1],layout});
for(const p of parts){const g=stageGeometry(p)||new T.BoxGeometry(...p.size),m=new T.Mesh(g);m.position.set(...p.at);colliders.addStatic(m,()=>true);}
const destination=[104,FROG_AT[1]+4,30],landingFloor=new T.Mesh(new T.BoxGeometry(4,.2,4));
landingFloor.position.set(destination[0],destination[1]-.1,destination[2]);colliders.addStatic(landingFloor);
colliders.commit();const frog=createFrog(scene,colliders),bounds=new T.Box3().setFromObject(frog.group);
assert(bounds.max.y-FROG_AT[1]<.6);assert(bounds.max.z-bounds.min.z<=1);assert(bounds.max.x<105);
for(const x of [bounds.min.x,bounds.max.x])for(const z of [bounds.min.z,bounds.max.z])assert(Math.hypot(x-108,z-30)<6.49,'clear of the inner seating nosing');
assert.equal(frog.near(new T.Vector3(101,-19.7,29.01)).label,'Lick the Frog');assert.equal(frog.near(new T.Vector3(101,-15.7,29.01)),null);
const cat=new Controller(colliders);
function walk(from,velocity,seconds){cat.place(new T.Vector3(...from));for(let i=0;i<seconds*120;i++)cat.step(1/120,new T.Vector3(...velocity));return cat.position.clone();}
const stopped=walk([103.8,-19.7,29.01],[-4,0,0],.8);assert(stopped.x>102.65,'frog blocks walking straight through');
for(const z of [27.5,30.5]){const p=walk([103.8,-19.7,z],[-4,0,0],1.1);assert(p.x<100.2,'both sides lead back to seating');assert(p.y>-19.5,'seating ring remains walkable');}
const across=walk([103.5,-19.7,27.5],[0,0,4],.85);assert(across.z>30.4,'apron passage beside frog stays open');
console.log('PASS frog size, placement, collision and both seating approaches');

// Web Audio graph doubles check that old and newly opened outputs are restored, with no lingering wet chain.
const contexts=[];
class AudioNode{
 constructor(ctx){this.ctx=ctx;this.links=[];this.gain=this.frequency=this.delayTime={value:0,setTargetAtTime(v){this.value=v;}};ctx.nodes.push(this);}
 connect(to){this.links.push(to);return to;}disconnect(){this.links=[];}start(){this.started=true;}stop(){this.stopped=true;}
}
class AudioContext{
 constructor(){this.currentTime=0;this.sampleRate=120;this.state='running';this.nodes=[];this.destination={};contexts.push(this);}
 createGain(){return new AudioNode(this);}createOscillator(){return new AudioNode(this);}createDelay(){return new AudioNode(this);}createBiquadFilter(){return new AudioNode(this);}createConvolver(){return new AudioNode(this);}
 createBuffer(n,length){return {getChannelData:()=>new Float32Array(length)};}resume(){return Promise.resolve();}close(){this.state='closed';return Promise.resolve();}
}
globalThis.AudioContext=AudioContext;let reduced=false;globalThis.matchMedia=()=>({get matches(){return reduced;}});
const handlers=[],surface={addEventListener(){}};let unlocked=0;
globalThis.document=Object.assign(new EventTarget(),{hidden:false,pointerLockElement:null,exitPointerLock(){unlocked++;this.pointerLockElement=null;}});
globalThis.addEventListener=(type,fn,capture)=>handlers.push({type,fn,capture});
globalThis.removeEventListener=(type,fn)=>handlers.splice(handlers.findIndex(h=>h.type===type&&h.fn===fn),1);
const ctx=new AudioContext(),output=walkAudioOutput(ctx),camera=new T.PerspectiveCamera(61),copies=[],disposed=[];
let width=320,draws=0;
const renderer={getDrawingBufferSize:v=>v.set(width,180),copyFramebufferToTexture(t){
 if(!copies.includes(t))t.addEventListener('dispose',()=>disposed.push(t));copies.push(t);
},render:s=>{draws++;renderer.uniforms=s.children[0].material.uniforms;}};
let clock=0,light=false,drawView=camera;const trip=createFrogTrip({renderer,camera,light:()=>light,now:()=>clock});
const frame=ms=>{clock=ms;trip.beforeFrame();if(drawView)trip.afterDraw(drawView);};
const terms=(warp,trails,overlay)=>{
 const expected=[warp,trails,overlay];assert.deepEqual([trip.warp,trip.trails,trip.overlay],expected);
 if(trip.active)assert.deepEqual(['warp','trails','overlay'].map(name=>renderer.uniforms[name].value),expected);
};
// Use the walk's input dispatch with panel doubles. The browser scenarios exercise the actual sheets.
let panel=null,actions=0;
const togglePanel=name=>{panel=panel===name?null:name;input.enabled=panel===null;input.down.clear();};
const keyPanels={KeyH:'help',KeyN:'map',KeyM:'places'};
const input=new WalkInput(surface,{onAction(action,code){
 actions++;
 if(action==='escape'){if(!trip.cancelFromEscape(input.enabled)&&panel)togglePanel(panel);return;}
 if(action==='sheet'){if((keyPanels[code]||walkBindings.action(code))===panel)togglePanel(panel);return;}
 togglePanel(action);
}});
input.escapePointer=()=>trip.active;
function press(code,repeat=false){
 const e={code,repeat,target:{},preventDefault(){this.defaultPrevented=true;},stopImmediatePropagation(){this.stopped=true;}};
 for(const capture of [true,false])for(const h of handlers)if(h.type==='keydown'&&!!h.capture===capture&&!e.stopped)h.fn(e);
}
assert.equal(trip.active,false);assert.deepEqual(output.links,[ctx.destination]);
frame(0);terms(0,0,0);assert.equal(copies.length,0);assert.equal(draws,0);
trip.start();frame(0);assert.equal(copies.length,0);assert.equal(draws,0);
frame(250);terms(frogStrength(.25),0,frogStrength(.25));
const [picture,history]=copies;assert.notEqual(picture,history);assert.equal(copies.length,2);
frame(500);assert.equal(trip.strength,.5);terms(.5,.5,.5);assert.deepEqual(copies.slice(2),[picture,history]);
frame(1000);assert.equal(trip.strength,1);terms(1,1,1);assert.notEqual(camera.fov,61);assert(trip.audio.active&&trip.audio.hum&&trip.audio.chains===1);
width=640;frame(1200);terms(1,0,1);assert.deepEqual(disposed,[picture,history]);
const resized=copies.slice(-2);assert(resized.every(t=>t.image.width===640&&!disposed.includes(t)));
const laterCtx=new AudioContext(),laterOutput=walkAudioOutput(laterCtx);assert.equal(trip.audio.chains,2);

const startedAt=trip.startedAt;
function stillRunning(ms,action){
 const previousDraws=draws;
 frame(ms);assert.equal(trip.startedAt,startedAt,action+' keeps the original start');
 assert(trip.active&&trip.audio.active&&trip.audio.amount>0,action+' keeps the trip and sound active');
 assert.equal(trip.strength,frogStrength((ms-startedAt)/1000),action+' keeps the original envelope');
 assert.equal(draws-previousDraws,drawView===camera?1:0,action+' only composites the walking view');
 if(drawView===camera)assert.equal(trip.warp,trip.strength,action+' keeps the picture on the original envelope');
}
for(const [name,key,close,ms] of [['backpack','KeyI','KeyI',2000],['emotes','KeyB','KeyB',3000],['help','KeyH','Escape',4000],['map','KeyN','KeyN',5000]]){
 press(key);assert.equal(panel,name);assert.equal(input.enabled,false);stillRunning(ms,'Opening '+name);
 press(close);assert.equal(panel,null);assert.equal(input.enabled,true);
 if(close==='Escape')press(close,true);
 stillRunning(ms+500,'Closing '+name);
}
const seats=spotIndex(rests.map(s=>({...s,point:new T.Vector3(...s.point)})));
const approach=new T.Vector3(101.40,-19.38,28.86);cat.place(approach);
const seat=seats.pick(cat.position,new T.Vector3(1,0,0));assert.equal(seat?.id,'p6-stage-tier-1-seat-4');
cat.place(seat.point);assert(cat.grounded);stillRunning(6500,'Sitting');
cat.place(approach);assert(cat.grounded);stillRunning(7500,'Standing');
press('KeyM');assert.equal(panel,'places');assert.equal(input.enabled,false);stillRunning(8000,'Opening Go to');
const landing=gotoFloor(colliders,destination);assert(landing.ok,landing.reason);
cat.place(new T.Vector3(...landing.at));togglePanel('places');
assert(cat.grounded&&Math.abs(cat.position.y-destination[1])<.02&&input.enabled);
stillRunning(9000,'Go to arrival');
document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));stillRunning(10000,'Switching away');
document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));stillRunning(11000,'Returning to the walk');

stillRunning(30000,'Thirty seconds');terms(1,1,1);
frame(35000);terms(1,1,1);const fullAudio=trip.audio.amount;
press('KeyI');assert.equal(panel,'backpack');assert.equal(input.enabled,false);
drawView=null;stillRunning(36000,'Skipping the draw while input is taken');
drawView=new T.PerspectiveCamera();stillRunning(36500,'Drawing another camera while input is taken');
drawView=camera;stillRunning(37500,'Fading with the backpack open');terms(.5,.5,.5);assert(trip.audio.amount<fullAudio);
press('KeyI');assert.equal(panel,null);assert.equal(input.enabled,true);
stillRunning(39999,'End of the five-second fade');assert(trip.audio.amount<.01);
const idleCopies=copies.length,idleDraws=draws;frame(40000);terms(0,0,0);frame(41000);
assert.equal(copies.length,idleCopies);assert.equal(draws,idleDraws);assert.deepEqual(disposed,[picture,history,...resized]);
assert.equal(camera.fov,61);assert.equal(trip.active,false);assert.equal(trip.audio.active,false);assert.equal(trip.audio.chains,0);assert.equal(trip.audio.hum,false);assert.deepEqual(output.links,[ctx.destination]);assert.deepEqual(laterOutput.links,[laterCtx.destination]);
for(const c of contexts)for(const n of c.nodes)if(n.started)assert(n.stopped,'effect oscillator stopped');
console.log('PASS 40-second trip and five-second picture and audio fade; backpack, emotes, Help, seat, map and Go to keep the original start');

// Escape still cancels on its first press while walking, including under pointer lock.
const actionsBeforeEscape=actions;
document.pointerLockElement=surface;press('Escape');assert.equal(unlocked,1);
assert.equal(actions,actionsBeforeEscape,'Escape with no trip unlocks without dispatching a walk action');
trip.start();frame(43000);terms(1,0,1);assert(copies.slice(-2).every(t=>!disposed.includes(t)));
document.pointerLockElement=surface;press('Escape');assert.equal(unlocked,2);
assert.equal(actions,actionsBeforeEscape+1,'Escape with an active trip dispatches one action');
frame(43225);assert(trip.active);terms(.5,.5,.5);frame(43450);terms(0,0,0);assert.equal(trip.active,false);assert.equal(camera.fov,61);
reduced=true;trip.start();frame(45000);assert.equal(camera.fov,61);terms(.12,0,.72);assert(renderer.uniforms.strength.value<.3);trip.endImmediately();
reduced=false;trip.start();frame(47000);frame(47100);terms(1,1,1);
const oldHistory=copies.at(-1),lightCopies=copies.length;light=true;frame(47200);terms(.72,0,1);
assert(disposed.includes(oldHistory));assert.equal(copies.length,lightCopies+1);
handlers.find(h=>h.type==='pagehide').fn();terms(0,0,0);assert.equal(camera.fov,61);assert.equal(trip.audio.active,false);
assert.equal(frogStrength(41),0);trip.dispose();assert(!handlers.some(h=>h.type==='pagehide'));
console.log('PASS deliberate Escape and page exit clean up; reduced motion, light rendering and audio restoration');
