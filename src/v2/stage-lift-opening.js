import {GREEN_ROOM_ID} from '../plan/room-names-v2.js';
import {STAGE_PLATFORM} from '../plan/atrium-v2.js';

export const STAGE_LIFT={cutRadius:1.63,room:GREEN_ROOM_ID,parkedRise:.016};
const [localX,localZ]=[18.3,9];

// The Green Room aisle locates the shaft. The stage deck sets its upper stop.
export function stageLiftPlacement(layout,room=layout.rooms.find(r=>r.id===STAGE_LIFT.room)){
 const {origin,yaw=0}=room.fittingFrame||room.frame;
 const c=Math.cos(yaw),s=Math.sin(yaw);
 return {x:origin[0]+c*localX+s*localZ,z:origin[2]-s*localX+c*localZ,yaw,lower:room.y,top:layout.decks[5].y+STAGE_PLATFORM.rise};
}

export function stageLiftOpening({x=0,z=0,yaw=0}={}){
 return Array.from({length:64},(_,i)=>{
  const a=i*Math.PI/32-yaw;
  return [x+STAGE_LIFT.cutRadius*Math.cos(a),z+STAGE_LIFT.cutRadius*Math.sin(a)];
 });
}
