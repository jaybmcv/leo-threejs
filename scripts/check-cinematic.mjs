import assert from 'node:assert/strict';
import * as T from 'three';
import {FollowCamera,VIEW} from '../src/walk/camera.js';
import {createWalkPresentation} from '../src/walk/walk-presentation.js';
import {createCinematic} from '../src/walk/cinematic.js';

const feet=new T.Vector3();
let side=null,back=null;
const walls={raycast(ray,far){
 const d=ray.direction.x<-.99?side:back;
 return d!==null&&d<=far?{distance:d}:null;
}};
const follow=new FollowCamera(new T.PerspectiveCamera(),walls);
const tick=(speed=0,dt=1/60)=>follow.update(dt,feet,1.75,'stand',speed);
follow.smooth=true;
tick();const height=follow.pivot.y;
feet.y=.18;tick();
assert(follow.pivot.y>height&&follow.pivot.y<height+.18);
feet.y=3;tick();
assert.equal(follow.pivot.y,height+3,'instant vertical teleport');
for(let i=0;i<90;i++)tick(6);
assert(follow.current>VIEW.distance+.25);
side=.31;back=.84;tick();
assert(Math.abs(follow.offset-(side-VIEW.clearance))<1e-6);
assert(Math.abs(follow.current-(back-VIEW.clearance))<1e-6);
side=back=null;tick();
assert(follow.offset<VIEW.shoulder&&follow.current<1,'ease after leaving corner');
follow.mode='first';tick();
assert.equal(follow.camera.position.y,feet.y+1.75*VIEW.eye);
follow.mode='third';follow.smooth=false;tick(6);
assert.equal(follow.travel,0);
assert.equal(follow.offset,VIEW.shoulder);
follow.look(.7,.1);tick();assert.equal(follow.yaw,-.7);
const key=new Set();
globalThis.document={body:{
 setAttribute:n=>key.add(n),removeAttribute:n=>key.delete(n),hasAttribute:n=>key.has(n),
 toggleAttribute:(n,v)=>v?key.add(n):key.delete(n)
}};
globalThis.window=new EventTarget();
const frame={now:50,atGuide:true,moving:false,third:true,free:true};
for(const interrupt of ['pointerdown','keydown','wheel','timer']){
 const hud=createWalkPresentation({matches:false});
 hud.update(frame);assert(hud.revealing);
 if(interrupt==='timer')hud.update({...frame,now:1800});
 else window.dispatchEvent(new Event(interrupt));
 assert(!hud.revealing);
 hud.update({...frame,moving:true});assert(key.has('data-striding'));
 hud.update({...frame,moving:true,third:false});assert(!key.has('data-striding'));
 hud.dispose();assert.equal(key.size,0);
}
for(const [reduced,atGuide] of [[true,true],[false,false]]){
 const hud=createWalkPresentation({matches:reduced});
 hud.update({...frame,atGuide});assert(!hud.revealing);hud.dispose();
}
let canvas=null,w=1280,h=720,draws=[],copies=0;
const renderer={
 info:{autoReset:true},capabilities:{maxTextureSize:8192},
 getRenderTarget:()=>canvas,setRenderTarget:t=>{canvas=t;},
 getDrawingBufferSize:v=>v.set(w,h),
 copyFramebufferToTexture(t){assert.equal(t.image.width,w);assert.equal(t.image.height,h);copies++;},
 render(o,c){assert(c.isOrthographicCamera);draws.push(canvas?[canvas.width,canvas.height]:'canvas');}
};
const prefs=new Map();
Object.defineProperty(globalThis,'localStorage',{value:{
 getItem:key=>prefs.get(key),setItem:(key,value)=>prefs.set(key,value)
}});
const cine=createCinematic(renderer);
cine.draw();
assert.deepEqual(draws,[[320,180],[320,180],'canvas']);
assert(renderer.info.autoReset);
cine.enabled=false;cine.draw();assert.equal(copies,1);
const reopened=createCinematic(renderer);
assert.equal(reopened.enabled,false,'remember the graphics preference');
reopened.dispose();
cine.enabled=true;w=853;h=481;draws=[];cine.draw();
assert.deepEqual(draws,[[214,121],[214,121],'canvas']);
canvas={};cine.draw();assert.equal(copies,2,'preserve offscreen passes');
canvas=null;renderer.render=()=>{throw Error('aborted draw');};
assert.throws(()=>cine.draw(),/aborted draw/);
assert.equal(canvas,null);assert(renderer.info.autoReset);
cine.dispose();
console.log('PASS steps, clearance, first person, reduced motion, reveal, focus, effects, resize and renderer restoration');
