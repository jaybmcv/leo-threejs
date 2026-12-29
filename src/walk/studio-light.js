import {GYM_TREADMILL as belts} from '../v2/activity-layout.js';
import {registerKey,roomKeys} from './light-sources.js';

// The existing 43 m strip above the treadmills is at local z = -12.
// Its six individually widened mouths all belong to the same light.
// The walkable floor follows the hull to z −67.75, beyond the
// nominal 34 m-deep frame. Stop just inside the narrowest end.
registerKey('studio',20.3,[-.99,50.99,-67.72,-27.41],[.66,.73],
 'treadmill starts',['belt bases','uprights','control heads','equipment cases'],.023);

export const paceHeight=3.106;
const top=.015;
const runner=i=>belts.xs[i]-roomKeys.studio.ray[0]*(paceHeight-top);
export function paceLens(edge=0){
 // Across the glazing, from the continuous slot to the six long
 // chisel cuts. Use a single contour for the frame, lamp and print.
 const a=[],z=belts.z-2;
 let x0=-21.47-edge,d0=.133+edge;
 function to(x,d){
  a.push([[x0,z-.31-edge],[x,z-.31-edge],[x,z+d],[x0,z+d0]]);
  d0=d;x0=x;
 }
 for(let i=0;i<belts.xs.length;i++){
  const x=runner(i);
  if(i)to(x-2.1-edge,.133+edge);
  to(x-(i?1.53:1.01)-edge,1.31+edge);
  to(x+1.2+edge,1.97+edge);
  to(x+1.77+edge,.133+edge);
 }
 return a;
}
export function paceFootprint(){
 const {ray:[u,v]}=roomKeys.studio;
 return paceLens().map(w=>w.map(([x,z])=>[x+u*(paceHeight-top),z+v*(paceHeight-top)]));
}
// The Deck 16 runner spans world x = 22.5 to 27 on both payloads
// (columns 414..419 on the zone atlas). Split only the two spans
// that meet its edges. Don't punch a white hole in the sand weave.
export function paceReceivers(){
 const pieces=[];
 for(const [[l,a],,[r,c],[,d]] of paceFootprint()){
  let u=l,v=d;
  for(const end of [-2.5,2,r]){
   if(end<=u||end>r)continue;
   const z=end===r?c:d+(c-d)*(end-l)/(r-l);
   const ink=u>=-2.5&&u<2?'aisleLight':'beltLight';
   pieces.push([ink,[[u,-v,top],[end,-z,top],[end,-a,top],[u,-a,top]]]);
   u=end;v=z;
  }
 }
 return pieces;
}
// Cover the remaining four 43 m strips in areas.js at the height
// of the actual diffuser. The phone still draws those prisms.
// The desktop removes them at role 7. With matching covers we can
// retire the second array of short, painted ceiling lamps here.
function stripReturns(shop){
 const {rect,polygon}=shop.face((x,z,y)=>shop.point(x,y,z));
 for(const z of [-6,0,6,12]){
  // A single reveal instead of stacked stripes thinner than a
  // screen pixel on the walk in. Its visible side has real depth.
  rect('ocean',-21.56,z-.198,21.56,z+.198,3.246);
  for(const side of [-1,1]){
   const edge=shop.upright(0,z+.198*side,0,side);
   edge.rect(side===1?'sky':'ocean',-21.56,3.246,21.56,3.317);
  }
  for(let j=0;j<=5;j++){
   const l=j?8*j-24:-21.49,r=j===5?21.49:8*j-16;
   const a=z-.124,b=z+.124,y=3.237;
   polygon('opal',[[l+.12,a,y],[r-.29,a,y],[r-.12,b,y],[l+.29,b,y]]);
   if(j===5)break;
   rect('ink',r-.06,z-.185,r+.06,z+.185,3.235);
   rect('teal',r-.04,z-.12,r+.04,z+.12,3.232);
  }
 }
}
export const studioCases=[-20,-14,-8,-2,4,10,16,22];
export function studioLight(shop){
 stripReturns(shop);
 const {rect,polygon}=shop.face((x,z,y)=>shop.point(x,y,z)),floor=shop.deck(0,0);
 for(const [size,ink,y] of [[.19,'ink',.021],[.156,'flight',.018],[.078,'ocean',.013],[.041,'frost',.007],[0,'opal',0]]){
  for(const span of paceLens(size))polygon(ink,span.map(([x,z])=>[x,z,paceHeight+y]));
 }
 function bevel([x,z],[u,v]){
  const r=Math.hypot(u-x,v-z)/2;
  const face=shop.upright((u+x)/2,(v+z)/2,(v-z)/(2*r),(x-u)/(2*r));
  face.rect('ocean',-r,paceHeight+.021,r,3.31);
  face.rect('sky',-r,paceHeight+.06,r,3.30,.002);
  face.rect('porcelain',-r,paceHeight+.06,r,3.21,.004);
 }
 const outline=paceLens(.19);
 for(const [a,b,c,d] of outline)bevel(c,d);
 bevel(outline[0][0],outline.at(-1)[1]);
 bevel(outline[0][3],outline[0][0]);
 bevel(outline.at(-1)[1],outline.at(-1)[2]);
 for(let i=0;i<belts.xs.length;i++){
  const x=runner(i),z=belts.z-2,h=paceHeight-.004;
  // A contact block and ceramic release tab where the raceway
  // enters each reflector. Keep the far rim uninterrupted.
  rect('ink',x-.46,z-.44,x+.46,z-.194,h);
  rect('sky',x-.402,z-.377,x+.41,z-.229,h-.003);
  rect('teal',x-.306,z-.327,x+.057,z-.253,h-.006);
 }
 for(const [ink,span] of paceReceivers())floor.polygon(ink,span);
 shadows(floor);
}
function shadows(floor){
 const {ray:[a,b],tone}=roomKeys.studio;
 function footprint(x,z,w,d,low,high){
  const u=x+a*low,v=z+b*low,s=x+a*high,t=z+b*high;
  // Hull of a rectangular footprint swept in one direction.
  floor.polygon(tone,[[u-w,v-d],[u+w,v-d],[s+w,t-d],[s+w,t+d],[s-w,t+d],[u-w,v+d]]
   .map(([x,z])=>[x,-z,.022]).reverse());
 }
 for(const x of belts.xs){
  const z=belts.z;
  footprint(x,z,.65,1.3,0,.26);
  for(const side of [-.5,.5])footprint(x+side,z-1,.06,.06,.26,1.35);
  footprint(x,z-1,.5,.08,1.2,1.6);
 }
 for(const x of studioCases)footprint(x,-15,1.1,.55,0,2.6);
}
