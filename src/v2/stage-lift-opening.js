import {GREEN_ROOM_ID} from '../plan/room-names-v2.js';

export const STAGE_LIFT={x:113.3,z:30,cutRadius:1.63,stageRise:.36,room:GREEN_ROOM_ID};

// All five layers use the same bore, including the Green Room's mirror finish.
export function stageLiftOpening(x=STAGE_LIFT.x,z=STAGE_LIFT.z){
 return Array.from({length:64},(_,i)=>{
  const a=i*Math.PI/32;
  return [x+STAGE_LIFT.cutRadius*Math.cos(a),z+STAGE_LIFT.cutRadius*Math.sin(a)];
 });
}
