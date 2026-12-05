import * as T from 'three';
import {ballAt,FLIGHT_MS,LEGACY_CAPACITY,PALETTE} from './rules.js';

// Splats are wet paint: lit, a little glossy, each its own size and turn, fading out over their last FADE_MS.
const SPLATS=64,SPLAT_MS=8500,FADE_MS=1200,RING_M=.12;
// A ball leaves its marker's muzzle (game.js: the shooter's, when their cat is drawn here) and joins, over its first
// BLEND_MS, the path the server flies it on (rules.js ballAt, from the chest), so it lands where it is drawn to. A puff of
// its paint swells and drifts off the muzzle for PUFF_MS. (A muzzle more than MUZZLE_M from where the server has the ball
// start, its shooter drawn where they no longer are, goes unused.)
const BLEND_MS=150,PUFF_MS=120,MUZZLE_M=2;
// The marker's report, a few ways to choose from, each a few layers made on the spot: from `at` s after the shot, dying
// away from `gain` over `len` s, noise through a filter at `noise` Hz or a tone from `tone` Hz, either sweeping to `to`.
// LAUNCH_SOUND is the one played.
export const LAUNCH={
 // A sharp pneumatic thwip: a quick pop, a band of air rising through it, a short hiss of air after.
 thwip:[{len:.03,tone:1000,to:180,wave:'sine',gain:.1},{len:.04,noise:1300,to:4200,q:1.6,gain:.11},{at:.008,len:.16,noise:6500,to:3200,q:.7,gain:.028}],
 // A punchier thunk of compressed air: a low body, a dull thud, a click on top and a little hiss.
 thunk:[{len:.1,tone:190,to:75,wave:'sine',gain:.1},{len:.06,noise:650,to:280,q:.8,gain:.13},{len:.012,noise:3200,q:1.2,gain:.08},
  {at:.01,len:.1,noise:5200,to:2600,q:.6,gain:.02}],
 // A snappy toy pew-pop: a falling whistle over a small pop.
 pew:[{len:.1,tone:1700,to:460,gain:.07},{len:.025,tone:700,to:160,wave:'sine',gain:.08},{len:.02,noise:3500,q:1.5,gain:.05}],
 // The chamber's click, then the pop and its hiss.
 click:[{len:.008,noise:4500,q:4,gain:.12},{at:.024,len:.035,tone:800,to:150,wave:'sine',gain:.1},{at:.024,len:.05,noise:1800,to:900,q:1,gain:.1},
  {at:.03,len:.13,noise:6000,to:3000,q:.6,gain:.025}],
},LAUNCH_SOUND='thwip';
export function createPaintballEffects(scene,muted){
 const group=new T.Group();group.name='Paintball_effects';
 const geometry=new T.SphereGeometry(.047,10,7),shape=new T.Shape(),points=[.18,.084,.1,.137,.073,.106,.174,.091,.12,.07,.159,.083,.103,.077,.147,.099];
 points.forEach((r,i)=>{const a=i*Math.PI*2/points.length;shape[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a));});shape.closePath();
 const splat=new T.ShapeGeometry(shape),z=new T.Vector3(0,0,1),normal=new T.Vector3(),back=new T.Vector3(),flights=new Map(),free=[],decals=[],puffs=[];let next=0,ring=null;
 function mesh(g,material){const m=new T.Mesh(g,material);group.add(m);return m;}
 const ball=()=>mesh(geometry,new T.MeshBasicMaterial());
 const puff=()=>{const m=mesh(geometry,new T.MeshBasicMaterial({transparent:true,depthWrite:false}));m.from=new T.Vector3();puffs.push(m);return m;};
 const paint=()=>mesh(splat,new T.MeshStandardMaterial({roughness:.32,metalness:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,side:T.DoubleSide}));
 // Sounds, made on the spot: the marker's report as a ball leaves (LAUNCH), a wet splat where it lands, a bright ding over
 // the splat for a tag of your own, a dull thump when you are tagged.
 let audio=null,noise=null;
 // One layer of a sound (as LAUNCH's), from t.
 function layer(t,{at=0,len,gain,noise:band,tone:start,to,q=.9,filter='bandpass',wave='triangle'}){
  const g=audio.createGain(),begin=t+at,end=begin+len;let s;
  if(start){s=audio.createOscillator();s.type=wave;s.frequency.setValueAtTime(start,begin);s.frequency.exponentialRampToValueAtTime(to??start,end);s.connect(g);}
  else{s=audio.createBufferSource();s.buffer=noise;const f=audio.createBiquadFilter();f.type=filter;f.Q.value=q;f.frequency.setValueAtTime(band,begin);
   if(to)f.frequency.exponentialRampToValueAtTime(to,end);s.connect(f).connect(g);}
  g.gain.setValueAtTime(gain,begin);g.gain.exponentialRampToValueAtTime(.001,end);g.connect(audio.destination);s.start(begin);s.stop(end);
 }
 const burst=(t,len,band,gain)=>layer(t,{len,noise:band,gain}),tone=(t,len,start,to,gain,wave)=>layer(t,{len,tone:start,to,gain,wave});
 function sound(kind){
  if(muted())return;const A=globalThis.AudioContext||globalThis.webkitAudioContext;if(!A)return;
  audio??=new A();if(audio.state==='suspended')audio.resume().catch(()=>{});
  if(!noise){noise=audio.createBuffer(1,audio.sampleRate*.3|0,audio.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  const t=audio.currentTime;
  if(kind==='shot')for(const l of LAUNCH[LAUNCH_SOUND])layer(t,l);
  else if(kind==='splat'||kind==='hit')burst(t,.13,kind==='hit'?700:950,kind==='hit'?.08:.11);
  else if(kind==='tag'){burst(t,.12,800,.1);tone(t+.02,.09,880,880,.08);tone(t+.1,.16,1320,1320,.08);}
  else if(kind==='tagged'){tone(t,.26,150,55,.22,'sine');burst(t,.15,500,.12);}
  else if(kind==='end')tone(t,.48,730,330,.105);
 }
 function stop(id){const f=flights.get(id);if(!f)return;f.mesh.visible=false;free.push(f.mesh);flights.delete(id);}
 // A ball `age` ms out: on its path, off it towards the muzzle it left (off) until BLEND_MS.
 function fly(f,age){
  f.mesh.position.fromArray(ballAt(f,age/1000));
  const k=f.off?1-T.MathUtils.smoothstep(age,0,BLEND_MS):0;if(k>0)f.mesh.position.addScaledVector(back.fromArray(f.off),k);
 }
 // A puff at `now`: swelling, drifting a little way along the shot and thinning out.
 function swell(p,now){
  const t=(now-p.at)/PUFF_MS;if(t>=1){p.visible=false;return;}
  const drift=.3*t*(2-t);p.scale.setScalar(.7+1.9*t);p.material.opacity=.7*(1-t)*(1-t);
  p.position.set(p.from.x+p.dir[0]*drift,p.from.y+p.dir[1]*drift,p.from.z+p.dir[2]*drift);
 }
 return {sound,
  // muzzle: where it leaves the shooter's marker (world), or null: from shot.from.
  shot(shot,now,muzzle=null){
   if(muzzle&&muzzle.distanceTo(back.fromArray(shot.from))>MUZZLE_M)muzzle=null;
   if(!group.parent)scene.add(group);const o=free.pop()||ball(),colour=PALETTE[shot.colour];o.visible=true;o.material.color.set(colour);
   const f={...shot,mesh:o,at:now,off:muzzle?shot.from.map((v,i)=>muzzle.getComponent(i)-v):null};flights.set(shot.id,f);fly(f,0);
   if(muzzle){const p=puffs.find(p=>!p.visible)??puff();p.visible=true;p.material.color.set(colour);p.from.copy(muzzle);p.dir=shot.dir;p.at=now;swell(p,now);}
   sound('shot');
  },
  // kind: which sound it makes for this page (game.js): splat, hit, tag or tagged; none for a ball that fell short.
  impact({id,colour,hit},now,capacity,kind=hit?'splat':null){
   stop(id);if(!hit)return;
   const o=decals[next]??(decals[next]=paint());next=(next+1)%Math.ceil(SPLATS*capacity/LEGACY_CAPACITY);
   o.material.color.set(PALETTE[colour]);o.material.opacity=1;o.visible=true;o.until=now+SPLAT_MS;o.hit=hit;
   // (on a body, smaller, so it sits on the suit; elsewhere anywhere from three quarters to a third again)
   const size=(hit.target?.62:.75)+(id*.6180339887%1)*(hit.target?.25:.55);o.scale.set(size,size,1);
   o.position.fromArray(hit.point).addScaledVector(normal.fromArray(hit.normal),.014);o.quaternion.setFromUnitVectors(z,normal);o.rotateZ(id*2.4);
   if(kind)sound(kind);
  },
  // The arena's edge (rules.js ARENA_R) on the floor round where the match began.
  arena({at,r}){
   if(!group.parent)scene.add(group);
   if(!ring){ring=mesh(new T.RingGeometry(1-RING_M/r,1+RING_M/r,128),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide}));
    ring.rotation.x=-Math.PI/2;ring.name='Paintball_arena';}
   ring.scale.set(r,r,1);ring.position.set(at[0],at[1]+.03,at[2]);ring.visible=true;
  },
  update(now,position){
   for(const [id,f] of flights){const age=now-f.at;if(age>FLIGHT_MS)stop(id);else fly(f,age);}
   for(const p of puffs)if(p.visible)swell(p,now);
   for(const o of decals){if(!o.visible)continue;const hit=o.hit;if(now>=o.until){o.visible=false;continue;}
    o.material.opacity=Math.min(1,(o.until-now)/FADE_MS);
    if(hit.target){const p=position(hit.target);if(!p)o.visible=false;else o.position.fromArray(hit.point).addScaledVector(normal.fromArray(hit.normal),.014).add(p).sub(normal.fromArray(hit.base));}}
  },
  clear(){for(const id of flights.keys())stop(id);for(const p of puffs)p.visible=false;for(const o of decals){o.visible=false;o.hit=null;}if(ring)ring.visible=false;next=0;group.removeFromParent();},
 };
}
