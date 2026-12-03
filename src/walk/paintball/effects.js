import * as T from 'three';
import {ballAt,FLIGHT_MS,LEGACY_CAPACITY,PALETTE} from './rules.js';

const SPLATS=64,SPLAT_MS=8500;
export function createPaintballEffects(scene,muted){
 const group=new T.Group();group.name='Paintball_effects';
 const geometry=new T.SphereGeometry(.047,10,7),shape=new T.Shape(),points=[.18,.084,.1,.137,.073,.106,.174,.091,.12,.07,.159,.083,.103,.077,.147,.099];
 points.forEach((r,i)=>{const a=i*Math.PI*2/points.length;shape[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a));});shape.closePath();
 const splat=new T.ShapeGeometry(shape),z=new T.Vector3(0,0,1),normal=new T.Vector3(),flights=new Map(),free=[],decals=[];let next=0;
 function mesh(g){const m=new T.Mesh(g,new T.MeshBasicMaterial({polygonOffset:true,polygonOffsetFactor:-1,side:T.DoubleSide}));group.add(m);return m;}
 let audio=null;
 function sound(kind){
  if(muted())return;const A=globalThis.AudioContext||globalThis.webkitAudioContext;if(!A)return;
  audio??=new A();if(audio.state==='suspended')audio.resume().catch(()=>{});
  const notes={shot:[410,125,.085],hit:[770,400,.13],end:[730,330,.48]},[start,end,len]=notes[kind],t=audio.currentTime;
  const o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
  g.gain.setValueAtTime(.105,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len);
 }
 function stop(id){const f=flights.get(id);if(!f)return;f.mesh.visible=false;free.push(f.mesh);flights.delete(id);}
 return {sound,
  shot(shot,now){if(!group.parent)scene.add(group);const o=free.pop()||mesh(geometry);o.visible=true;o.material.color.set(PALETTE[shot.colour]);o.position.fromArray(shot.from);flights.set(shot.id,{...shot,mesh:o,at:now});sound('shot');},
  impact({id,colour,hit},now,capacity){
   stop(id);if(!hit)return;
   const o=decals[next]??(decals[next]=mesh(splat));next=(next+1)%Math.ceil(SPLATS*capacity/LEGACY_CAPACITY);
   o.material.color.set(PALETTE[colour]);o.visible=true;o.until=now+SPLAT_MS;o.hit=hit;
   o.position.fromArray(hit.point).addScaledVector(normal.fromArray(hit.normal),.014);o.quaternion.setFromUnitVectors(z,normal);o.rotateZ(id*2.4);sound('hit');
  },
  update(now,position){
   for(const [id,f] of flights){const age=now-f.at;if(age>FLIGHT_MS)stop(id);else f.mesh.position.fromArray(ballAt(f,age/1000));}
   for(const o of decals){if(!o.visible)continue;const hit=o.hit;if(now>=o.until){o.visible=false;continue;}
    if(hit.target){const p=position(hit.target);if(!p)o.visible=false;else o.position.fromArray(hit.point).addScaledVector(normal.fromArray(hit.normal),.014).add(p).sub(normal.fromArray(hit.base));}}
  },
  clear(){for(const id of flights.keys())stop(id);for(const o of decals){o.visible=false;o.hit=null;}next=0;group.removeFromParent();},
 };
}
