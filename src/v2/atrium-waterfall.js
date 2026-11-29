import * as T from 'three';
import {anchorObject} from '../plan/rooms.js';
import {walkCanvas} from '../walk/canvas.js';
import {createSpatial,updateSpatial} from '../walk/spatial-audio.js';
import {getAtriumQuality} from './atrium-quality.js';
import {inOpenAtrium} from './atrium-visibility.js';
import {paintFallingWater} from './atrium-waterfall-paint.js';

const SHEETS='P6_atrium_waterfall',PEAK=.12,FULL=2,REACH=28;

function softDisc(c,stops){
 c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
 for(const [at,alpha] of stops)r.addColorStop(at,`rgba(255,255,255,${alpha})`);
 g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);
}

function createSplash(c,ringCanvas,{point,width,yaw},parent){
 const group=new T.Group();group.name='P6_atrium_waterfall_splash';group.userData.noCollide=true;
 group.position.fromArray(point);group.rotation.y=yaw;parent.add(group);
 // The lake is part of the fixed Deck 6 floor. The effect follows its authored impact point.
 anchorObject(group,'circulation-6');
 const plane=new T.PlaneGeometry(1,1),mist=softDisc(c,[[0,.95],[.35,.65],[.7,.18],[1,0]]);
 const ripple=softDisc(ringCanvas,[[0,0],[.69,0],[.78,.1],[.86,.85],[.94,.25],[1,0]]);
 const material=map=>new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
 const foam=new T.InstancedMesh(plane,material(mist),18);foam.name='P6_atrium_waterfall_foam';
 foam.instanceMatrix.setUsage(T.DynamicDrawUsage);foam.frustumCulled=false;foam.renderOrder=2;group.add(foam);
 const rings=Array.from({length:2},()=>{
  const o=new T.Mesh(plane,material(ripple));o.name='P6_atrium_waterfall_ripple';o.rotation.x=-Math.PI/2;o.renderOrder=1;group.add(o);return o;
 });
 const matrix=new T.Matrix4();
 return {update(time,camera){
  const light=getAtriumQuality()==='performance',range=light?52:80;
  group.visible=camera.position.distanceToSquared(group.position)<range*range;
  if(!group.visible)return;
  foam.count=light?10:18;
  for(let i=0;i<foam.count;i++){
   const s=(time*(.91+i%3*.18)+i*.618)%1,x=((i+.5)/foam.count-.5)*width+Math.sin(i*14)*s*.18;
   const size=Math.sin(Math.PI*s)*(.58+i%3*.12);
   matrix.makeScale(size,size*(i%2?.8:.45),1).setPosition(x,.07+.44*s*(1-s)*4,.09+.6*s);
   foam.setMatrixAt(i,matrix);
  }
  foam.instanceMatrix.needsUpdate=true;
  rings.forEach((o,i)=>{
   const s=(time*.66+i*.5)%1;
   o.position.set(0,.028+i*.004,1.24+.92*s);o.scale.set(width*(.62+.70*s),.66+1.54*s,1);
   o.material.opacity=.72*Math.sin(Math.PI*s);
  });
 }};
}

function cascadeSound(source){
 let ctx=null,gain=null,spatial=null,last=0,wanted=false;
 function build(Audio){
  ctx=new Audio();gain=ctx.createGain();gain.gain.value=0;spatial=createSpatial(ctx);gain.connect(spatial);
  // Cross-fade a short loop of coloured noise, then filter the low rumble and the sharp hiss.
  const n=ctx.sampleRate*3,fade=2048,buf=ctx.createBuffer(1,n,ctx.sampleRate),data=buf.getChannelData(0);let b=0;
  for(let i=0;i<n;i++){const w=Math.random()*2-1;b=(b+.06*w)/1.06;data[i]=w*.31+b*1.15;}
  for(let i=0;i<fade;i++){const s=i/fade;data[i]=data[i]*s+data[n-fade+i]*(1-s);}
  const loop=ctx.createBufferSource(),high=ctx.createBiquadFilter(),low=ctx.createBiquadFilter();
  loop.buffer=buf;loop.loop=true;loop.loopEnd=(n-fade)/ctx.sampleRate;
  high.type='highpass';high.frequency.value=185;low.type='lowpass';low.frequency.value=2350;
  loop.connect(high).connect(low).connect(gain);loop.start();
  document.addEventListener('visibilitychange',()=>{if(document.hidden)ctx.suspend();else if(wanted)ctx.resume().catch(()=>{});});
 }
 return {source,get gain(){return ctx?.state==='running'?gain.gain.value:0;},update(p,on,camera){
  const distance=p.distanceTo(source);
  const level=on&&inOpenAtrium()?PEAK*Math.min(1,Math.max(0,(REACH-distance)/(REACH-FULL)))**2:0;
  wanted=level>0;
  if(!ctx&&wanted){
   const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
   if(!Audio||globalThis.navigator?.userActivation?.hasBeenActive===false)return;
   build(Audio);
  }
  if(!ctx)return;
  if(wanted&&!document.hidden&&ctx.state==='suspended')ctx.resume().catch(()=>{});
  if(wanted)updateSpatial(ctx,spatial,camera,source);
  if(level===last)return;
  const t=ctx.currentTime;last=level;
  if(level)gain.gain.setTargetAtTime(level,t,.1);
  else{gain.gain.cancelScheduledValues(t);gain.gain.setValueAtTime(0,t);}
 }};
}

export function createAtriumWaterfall(ship){
 let map,splash,sound,installed=false;
 return {get audio(){return sound;},get phase(){return map?.offset.y;},update(time,p,on,camera){
  if(!installed){
   const sheets=ship.facade?.getObjectByName(SHEETS);if(!sheets)return;
   installed=true;map=paintFallingWater(walkCanvas())||sheets.material.map;
   for(const mesh of [sheets,ship.v2Haze?.getObjectByName(SHEETS)])if(mesh&&map){mesh.material.map=map;mesh.material.needsUpdate=true;}
   const impact=sheets.userData.fallImpact;
   if(impact){
    const c=walkCanvas();
    if(c)splash=createSplash(c,walkCanvas(),impact,sheets.parent);
    sound=cascadeSound(new T.Vector3(...impact.point).add(new T.Vector3(0,.35,0)));
   }
  }
  if(map)map.offset.y=(time*.73)%1;
  splash?.update(time,camera);sound?.update(p,on,camera);
 }};
}
