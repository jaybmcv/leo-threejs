import {passageAxis} from '../plan/desktop-passage-plan.js';

// Centres of independent native desk runs. Local +Z points out the back.
// Screen, chair and drawer must follow a single translation at the aisle inset.
export const inspectionRooms={
 'd01-launch-d-09':{suite:'flight',models:[0,1,2],axis:'south',xs:[239.5,245.7],zs:[.1,-5.7,-11.5,-17.3,-23.1]},
 'd01-launch-d-22':{suite:'flight',models:[1,2,0],axis:'east',xs:[94.9,100.7,106.5],zs:[-42.3]},
 'd01-launch-d-32':{suite:'flight',models:[2],axis:'north',xs:[33.3],zs:[47.9]},
 'd02-launch-d-07':{suite:'liner',models:[3],axis:'east',xs:[125.5,131.3,137.1],zs:[-27.6,-33.8,-46.2]},
 'd04-launch-d-10':{suite:'service',models:[4,5],axis:'south',xs:[153.5,159.7],zs:[-18.9,-24.7,-30.5,-36.3,-42.1]},
 'd04-launch-d-21':{suite:'service',models:[5,4],axis:'north',xs:[-36.7,-30.5,-24.3],zs:[47.9,53.7]},
 'd04-launch-d-12':{suite:'service',models:[6,7],axis:'east',xs:[67.9,73.7,79.5,85.3,91.1,96.9,102.7],zs:[43.5,49.7]},
 'd04-launch-d-23':{suite:'service',models:[7,6],axis:'north',xs:[-64.7],zs:[64.9,70.7]}
};

export function inspectionPoint(r,x,z){
 const spec=inspectionRooms[r.id];if(!spec)return;
 const {axis,xs,zs}=spec,east=axis==='east',south=axis==='south';
 const X=xs.find(v=>Math.abs(x-v)<(east?1.89:1.21)),Z=zs.find(v=>Math.abs(z-v)<(east?1.21:1.89));
 if(X==null||Z==null)return;
 const [a,b,c,d]=r.b,[l,h,m,n]=r.cut;
 // Reserve the chair sweep on the operator side and a small return at the ends.
 const tx=Math.min(b-h-(east?.74:1.57),Math.max(a+l+(east?1.98:1.57),passageAxis(X,a,b,l,h)));
 const tz=Math.min(d-n-(east?1.57:south?1.98:.74),Math.max(c+m+(east?1.57:south?.74:1.98),passageAxis(Z,c,d,m,n)));
 return [x+(tx-X),z+(tz-Z)];
}
