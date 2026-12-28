import * as T from 'three';
import {CLUB_FRONT,CLUB_BACK} from '../plan/clubhouse-passage.js';
import passages from '../plan/desktop-passage-data.json' with {type:'json'};
import {doorFront} from './transit-sign-mounts.js';
import {EAR_CLASSROOM} from './ship-workroom-plan.js';
const specs={
 'feature:vault':{vault:true},
 'feature:arcade':{axis:'x',scale:1,offset:-CLUB_FRONT},
 'feature:provisions':{axis:'z',room:'d03-cold-6',scale:(34-2.24)/34,offset:4*(2.24/34)},
 'feature:hydration-nook':{axis:'x',room:'d16-gym-3',scale:1,offset:-2.24}
};
export const passageFeature=key=>specs[key];
// Go to places on the lounge's forward wall (src/v2/goto-features.js): the arcade row's three playing cabinets, its
// treadmill and the Clubhouse's vault door. The refit moves that wall aft by CLUB_FRONT with everything on it
// (arcade.public.js, vault.js), so on a refitted ship their landings move with it. Without this a jump lands behind
// the wall, in the passage, and the treadmill's lands inside its deck and is refused.
export const CLUB_WALL_PLACES=Object.freeze(['arcade','arcade-pool','neon-arena','arcade-treadmill','clubhouse-door']);
// Laundry and Parcels move to either side of the Linen bay. Their old
// positions pass the floor test in the new corridors. Follow each room's
// translation and preserve the original doorway inset and facing.
export function movePassagePlaces(places,layout){
 const shifts=new Map();
 for(const room of passages.rooms)if(room.shiftZ)shifts.set(room.id,room.shiftZ);
 let moved=0;
 for(const p of places){
  if(p.passageFitted)continue;
  if(CLUB_WALL_PLACES.includes(p.id))p.at=[p.at[0]-CLUB_FRONT,p.at[1],p.at[2]];
  else if(shifts.has(p.id))p.at=[p.at[0],p.at[1],p.at[2]+shifts.get(p.id)];
  else if(p.id===EAR_CLASSROOM||p.id==='d04-control-8'){
   // Follow the fitted jambs, retaining the inset from the original door.
   // The classroom moves on two axes. In Life-support the old spot is
   // over the joint between the corridor and the recessed room floor.
   const {door}=layout.rooms.find(r=>r.id===p.id);
   const front=doorFront(passages.rooms.find(r=>r.id===p.id),door);
   p.at=p.at.map((n,i)=>n+(front.center[i]-door.center[i]));
  }
  else continue;
  p.passageFitted=true;
  moved++;
 }
 return moved;
}
export function featurePoint(s,x,z){if(s.vault){const a=Math.max(0,Math.min(1,(x+87.87)/1.74));return [x-CLUB_FRONT+a*(CLUB_FRONT+CLUB_BACK),z];}return s.axis==='z'?[x,s.scale*z+s.offset]:[s.scale*x+s.offset,z];}
// Baked collision and the late-created props use the same world transform. In
// particular the cold-room curtain takes its inverse after fitting to the room.
export function fitPassageFeature(ship,o,key){
 const s=ship.root?.userData?.desktopPassages&&specs[key];if(!s||!o)return;
 o.updateMatrix();const m=new T.Matrix4().makeScale(s.axis==='x'?s.scale:1,1,s.axis==='z'?s.scale:1);m.setPosition(s.axis==='x'?s.offset:0,0,s.axis==='z'?s.offset:0);o.applyMatrix4(m);o.updateMatrixWorld(true);
}
