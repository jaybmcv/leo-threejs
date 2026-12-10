import * as T from 'three';
import {CLUB_FRONT,CLUB_BACK} from '../plan/clubhouse-passage.js';
const specs={
 'feature:vault':{vault:true},
 'feature:arcade':{axis:'x',scale:1,offset:-CLUB_FRONT},
 'feature:provisions':{axis:'z',room:'d03-cold-6',scale:(34-2.24)/34,offset:4*(2.24/34)},
 'feature:hydration-nook':{axis:'x',room:'d16-gym-3',scale:1,offset:-2.24}
};
export const passageFeature=key=>specs[key];
export function featurePoint(s,x,z){if(s.vault){const a=Math.max(0,Math.min(1,(x+87.87)/1.74));return [x-CLUB_FRONT+a*(CLUB_FRONT+CLUB_BACK),z];}return s.axis==='z'?[x,s.scale*z+s.offset]:[s.scale*x+s.offset,z];}
// Baked collision and the late-created props use the same world transform. In
// particular the cold-room curtain takes its inverse after fitting to the room.
export function fitPassageFeature(ship,o,key){
 const s=ship.root?.userData?.desktopPassages&&specs[key];if(!s||!o)return;
 o.updateMatrix();const m=new T.Matrix4().makeScale(s.axis==='x'?s.scale:1,1,s.axis==='z'?s.scale:1);m.setPosition(s.axis==='x'?s.offset:0,0,s.axis==='z'?s.offset:0);o.applyMatrix4(m);o.updateMatrixWorld(true);
}
