import * as T from 'three';
import {toWorld} from '../plan/rooms.js';
import layout from '../plan/selected-layout.js';
import {contains as polygonContains} from '../plan/geometry-v2.js';

// This room's practical lamps have short ranges and are off outside Arrival.
// Update before the other room controllers run; apply active Arrival last so
// another room's outgoing fade cannot overwrite the arrival transition.
export function createArrivalMood(ship,{hemi,fill,scene,painted=false}){
 const room=layout.rooms.find(r=>r.id==='d02-arrival-1');if(!room)return null;
 const base={hemi:hemi.intensity,fill:fill.intensity,env:scene.environmentIntensity,sky:hemi.color.clone(),ground:hemi.groundColor.clone()};
 // The printed hall already projects the grow window and transom onto the deck.
 // Adding the old five point lights would switch every material on the ship to
 // a second program on entering the room. Keep its exposure fade in both builds.
 const lamps=painted?null:new T.Group();
 if(lamps){
  lamps.name='Arrival_practical_lights';scene.add(lamps);
  for(const [x,y,z,power,range]of[[-2.5,2.7,2.2,8.5,8],[-10.3,1.6,-7.9,4.5,6],[10.3,1.6,-7.9,4.5,6],[-9.8,1.6,7.9,4.5,6],[10.8,1.6,7.9,4.5,6]]){
   const light=new T.PointLight(0xffbf7b,power,range,2);light.position.set(...toWorld('d02-arrival-1',[x,y,z]));lamps.add(light);
  }
  lamps.visible=false;
 }
 let amount=0,active=false;
 const restore=()=>{hemi.intensity=base.hemi;fill.intensity=base.fill;scene.environmentIntensity=base.env;hemi.color.copy(base.sky);hemi.groundColor.copy(base.ground);};
 const contains=eye=>{
  const y=eye.y-room.y;if(y<=0||y>=room.height)return false;
  const section=room.envelope?.find(s=>y>=s.rise&&y<s.rise+s.height);
  return polygonContains(section?.polygon||room.polygon,[eye.x,eye.z]);
 };
 const releaseOutside=eye=>{if(contains(eye))return;if(active)restore();active=false;amount=0;if(lamps)lamps.visible=false;};
 const apply=()=>{
  if(!active)return;
  hemi.intensity=T.MathUtils.lerp(base.hemi,base.hemi*.9,amount);
  fill.intensity=T.MathUtils.lerp(base.fill,base.fill*.9,amount);
  scene.environmentIntensity=T.MathUtils.lerp(base.env,base.env*.85,amount);
 };
 return {
  apply,
  update(dt,eye){
   if(!contains(eye)){releaseOutside(eye);return;}
   active=true;if(lamps)lamps.visible=true;amount+=(1-amount)*(1-Math.exp(-3*Math.min(dt,.1)));
   apply();
  },
  dispose(){if(active)restore();lamps?.removeFromParent();},
  get active(){return active;},
  // The warm-up needs both states only if this scene has switchable lights.
  lamps,
 };
}
