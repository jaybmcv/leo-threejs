import {RINK,rinkOutline} from '../v2/winter-rink-layout.js';
import {contains} from '../plan/geometry-v2.js';

// One local loan. The pegs and gate are on the winter overlay, independent
// of the cabinet collision and the jump guard along the boards.
const take={kind:'ice-rental',label:'Take skates'};
const back={kind:'ice-rental',label:'Return skates'};
export function createIceRental(floor,showPair,walk,run){
 let borrowed=false,ready=false;
 const mat=p=>p.x>=RINK.x0-2.44&&p.x<=RINK.x0+.01&&Math.abs(p.z-RINK.z)<1.41;
 function set(value){
  if(value!==borrowed){borrowed=value;showPair(!borrowed);}
 }
 return {
  get borrowed(){return borrowed;},
  get enabled(){return borrowed&&ready;},
  drive(v,wish,dt){bladeDrive(v,wish,dt,walk,run);},
  near(p){
   if(p.x>=-19.02&&p.x< -17&&Math.abs(p.z-14.94)<1.94&&Math.abs(p.y-floor)<.15)return borrowed?back:take;
  },
  use(p){if(this.near(p))set(!borrowed);},
  // A jump through the height of the next deck isn't a visit there.
  // Use the same deck as the mini-map on the arched walkway.
  update(deck,grounded,riding,busy){
   ready=!riding&&!busy;
   if(borrowed&&deck!==6&&(grounded||riding))set(false);
  },
  wearing(p,onIce){
   return this.enabled&&(onIce||(mat(p)&&Math.abs(p.y-floor)<.065));
  },
  // A jump off the ice can keep the hardware, never the ice handling.
  overRink(p){
   return this.enabled&&p.y>floor-.01&&p.y<floor+5.5&&(mat(p)||contains(rinkOutline,[p.x,p.z]));
  }
 };
}

// Aim the edge into the curve. A cross-cut changes heading without
// killing momentum. Reverse or release and both heels check the glide.
// Caller supplies the walk/run speed limits so touch keeps fine control.
export function bladeDrive(v,wish,dt,walk,run){
 const input=Math.hypot(wish.x,wish.z),speed=Math.hypot(v.x,v.z);
 if(input<1e-5){
  const keep=speed>0?Math.max(0,1-dt*(3.8+.68*speed)/speed):0;
  v.x*=keep;v.z*=keep;return;
 }
 const goal=input<=walk?4.85*input/walk:4.85+2.65*Math.min(1,(input-walk)/(run-walk));
 const x=wish.x/input,z=wish.z/input;
 let ux=x,uz=z;
 if(speed>.001){
  const dot=(v.x*x+v.z*z)/speed;
  if(dot<-.78){
   const keep=Math.max(0,1-13.5*dt/speed);
   v.x*=keep;v.z*=keep;return;
  }
  const delta=Math.atan2(v.z*x-v.x*z,v.x*x+v.z*z);
  const limit=(2.15+6.4/(1+speed))*dt,turn=Math.max(-limit,Math.min(limit,delta));
  const c=Math.cos(turn)/speed,s=Math.sin(turn)/speed;
  ux=v.x*c+v.z*s;uz=v.z*c-v.x*s;
 }
 const next=speed+Math.max(-8*dt,Math.min(7.8*dt,goal-speed));
 v.x=ux*next;v.z=uz*next;
}
