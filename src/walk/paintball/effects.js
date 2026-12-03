import * as T from 'three';
import {ballAt,FLIGHT_MS,LEGACY_CAPACITY,PALETTE} from './rules.js';

// Splats are wet paint: lit, a little glossy, each its own size and turn, fading out over their last FADE_MS.
const SPLATS=64,SPLAT_MS=8500,FADE_MS=1200,RING_M=.12;
export function createPaintballEffects(scene,muted){
 const group=new T.Group();group.name='Paintball_effects';
 const geometry=new T.SphereGeometry(.047,10,7),shape=new T.Shape(),points=[.18,.084,.1,.137,.073,.106,.174,.091,.12,.07,.159,.083,.103,.077,.147,.099];
 points.forEach((r,i)=>{const a=i*Math.PI*2/points.length;shape[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a));});shape.closePath();
 const splat=new T.ShapeGeometry(shape),z=new T.Vector3(0,0,1),normal=new T.Vector3(),flights=new Map(),free=[],decals=[];let next=0,ring=null;
 function mesh(g,material){const m=new T.Mesh(g,material);group.add(m);return m;}
 const ball=()=>mesh(geometry,new T.MeshBasicMaterial());
 const paint=()=>mesh(splat,new T.MeshStandardMaterial({roughness:.32,metalness:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,side:T.DoubleSide}));
 // Sounds, made on the spot: a pop as a ball leaves, a wet splat where it lands, a bright ding over the splat for a
 // tag of your own, a dull thump when you are tagged.
 let audio=null,noise=null;
 function burst(t,len,freq,gain){
  const s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();s.buffer=noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=.9;
  g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(f).connect(g).connect(audio.destination);s.start(t);s.stop(t+len);
 }
 function tone(t,len,start,end,gain,type='triangle'){
  const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
  g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len);
 }
 function sound(kind){
  if(muted())return;const A=globalThis.AudioContext||globalThis.webkitAudioContext;if(!A)return;
  audio??=new A();if(audio.state==='suspended')audio.resume().catch(()=>{});
  if(!noise){noise=audio.createBuffer(1,audio.sampleRate*.3|0,audio.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  const t=audio.currentTime;
  if(kind==='shot'){burst(t,.06,1900,.09);tone(t,.07,240,90,.07,'sine');}
  else if(kind==='splat'||kind==='hit')burst(t,.13,kind==='hit'?700:950,kind==='hit'?.08:.11);
  else if(kind==='tag'){burst(t,.12,800,.1);tone(t+.02,.09,880,880,.08);tone(t+.1,.16,1320,1320,.08);}
  else if(kind==='tagged'){tone(t,.26,150,55,.22,'sine');burst(t,.15,500,.12);}
  else if(kind==='end')tone(t,.48,730,330,.105);
 }
 function stop(id){const f=flights.get(id);if(!f)return;f.mesh.visible=false;free.push(f.mesh);flights.delete(id);}
 return {sound,
  shot(shot,now){if(!group.parent)scene.add(group);const o=free.pop()||ball();o.visible=true;o.material.color.set(PALETTE[shot.colour]);o.position.fromArray(shot.from);flights.set(shot.id,{...shot,mesh:o,at:now});sound('shot');},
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
   for(const [id,f] of flights){const age=now-f.at;if(age>FLIGHT_MS)stop(id);else f.mesh.position.fromArray(ballAt(f,age/1000));}
   for(const o of decals){if(!o.visible)continue;const hit=o.hit;if(now>=o.until){o.visible=false;continue;}
    o.material.opacity=Math.min(1,(o.until-now)/FADE_MS);
    if(hit.target){const p=position(hit.target);if(!p)o.visible=false;else o.position.fromArray(hit.point).addScaledVector(normal.fromArray(hit.normal),.014).add(p).sub(normal.fromArray(hit.base));}}
  },
  clear(){for(const id of flights.keys())stop(id);for(const o of decals){o.visible=false;o.hit=null;}if(ring)ring.visible=false;next=0;group.removeFromParent();},
 };
}
