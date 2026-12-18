// Static lighting for the two-storey arrival lounge. Two RG rectangles in the
// existing practical atlas, in deck coordinates. No new material or sampler.
import {marsAt,gardenAt,catwalkHalfSpan} from '../v2/deck-two-landmark-plan.js';
const scale=16,width=80*scale;
export const lightRows=64*scale;
const seats=[[-2.5,2.2,2],[-13,-9.5,1.2],[-12.5,9.5,1.2],[13,-9.5,1.2],[13.5,9.5,1.2]];
const pots=[[-24.6,-15.6,1.1],[24.4,-15.6,1.2],[24.4,15.6,1.2],[24.6,-4.6,.9],[24.6,4.6,.9],[2.6,-15.9,.9],[-6.6,15.9,.9],[21.4,-15.9,.9],[20.6,15.9,.9]];
export function paintTerminal(data,stride,first,room){
 const c=document.createElement('canvas');c.width=width;c.height=lightRows;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 const [cx,,cz]=room.center;
 const reset=()=>{ctx.resetTransform();ctx.clearRect(0,0,width,lightRows);ctx.scale(scale,scale);ctx.translate(cx+160,cz+80);};
 const save=channel=>{
  const a=ctx.getImageData(0,0,width,lightRows).data;
  for(let j=0;j<lightRows;j++){
   let dest=((first+j)*stride+(channel>>1)*width)*2+(channel&1);
   for(let i=j*width*4+3,end=i+width*4;i<end;i+=4,dest+=2)data[dest]=a[i];
  }
  reset();
 };
 const spot=(x,z,w,d,strength,core=0,angle=0)=>{
  ctx.save();ctx.translate(x,z);if(angle)ctx.rotate(angle);ctx.scale(w,d);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(core,'rgba(0,0,0,'+strength+')');
  g.addColorStop(core+(1-core)*.38,'rgba(0,0,0,'+strength*.42+')');
  g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 };
 function foot(x,z,r){
  spot(x+.28,z+.2,r+1.3,r+.78,.59,.57,-.38);
  spot(x,z,r+.54,r+.54,.79,r/(r+.54));
  spot(x,z,r+.14,r+.14,.91,Math.max(0,(r-.035)/(r+.14)));
 }
 reset();
 for(const [x,z,r] of seats){
  foot(x,z,r+.74);
  if(r<2)foot(x-Math.sign(x)*2.7,z-Math.sign(z)*1.6,.31);
 }
 for(const [x,z,k] of pots)foot(x,z,k*.303);
 foot(-2.5+Math.cos(Math.PI+.75)*3.1,2.2+Math.sin(Math.PI+.75)*3.1,.047);
 foot(marsAt[0]-cx,marsAt[1]-cz,2.1);
 for(const s of [-1,1])foot(gardenAt[0]-cx+s*catwalkHalfSpan,gardenAt[1]-cz,1.02);
 save(0);
 // Project the oval garden opening onto the deck. The shaft travels toward
 // the compass, 4.8 m along -X and 1.6 m along +Z over the 3.3 m ceiling height.
 // Store transmission in green. Branches and hanging leaves cut light out
 // of the same mask, so shadows never brighten the deck beyond its edge.
 const sunX=-8.8,sunZ=1.6;
 spot(sunX,sunZ,10.38,4.86,1,.62);
 let seed=387;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 ctx.globalCompositeOperation='destination-out';
 // The trunk starts at the planter. Taper its shadow toward the canopy.
 for(let k=0;k<20;k++){
  const t=k/19;
  spot(-2.5-4.8*t,2.2+1.6*t,.54-.19*t,.44-.17*t,.82,.48,-.32);
 }
 // A few broad branches with irregular gaps between clusters of leaves.
 for(let i=0;i<12;i++){
  const a=i*2.4,dx=Math.cos(a),dz=Math.sin(a);
  const length=2.6+rand()*4.6;
  for(let j=0;j<7;j++){
   const l=length*(j+1)/7;
   const x=-8.3+dx*l*1.37,z=3.8+dz*l*.89;
   spot(x,z,length*.17,.21-.014*j,.76,.31,a);
   if(j<2)continue;
   spot(x,z,1.46,.83,.44,.22,a);
   for(let leaf=0;leaf<13;leaf++){
    const u=rand()*2-1,v=rand()*2-1;
    spot(x+u*1.21,z+v*.77,.24+rand()*.39,.12+rand()*.16,.82,.3,a+rand()*2);
   }
  }
 }
 // The trailing bough lies across the approach to the compass.
 for(let i=0;i<32;i++){
  const x=-12-rand()*5,z=-1+rand()*5.4;
  spot(x,z,1,.63,.33,.13,-.34);
  for(let j=0;j<7;j++)spot(x+rand()*1.6-.8,z+rand()-.5,.22+rand()*.44,.17,.77,.27,rand()*2);
 }
 // Fronds over the lip break the otherwise regular ellipse.
 for(let i=0;i<180;i++){
  const t=i*2.4,r=.81+rand()*.2;
  spot(sunX+9.5*r*Math.cos(t),sunZ+4.1*r*Math.sin(t),.33+rand()*.45,.18,.76,.28,t+rand());
 }
 ctx.globalCompositeOperation='source-over';save(1);
 // Local pools at table lanterns, deck sconces and the orrery.
 for(const [x,z,r] of seats){
  // Concealed amber light wraps each plinth, fading onto the deck.
  spot(x,z,r+1.96,r+1.96,.68,(r+.72)/(r+1.96));
  if(r>=2)continue;
  const u=x-Math.sign(x)*2.7,v=z-Math.sign(z)*1.6;
  spot(u,v,2.65,2.65,.92);spot(u,v,.89,.89,1);
  spot(x,z,3.7,3.7,.54,.22);
 }
 spot(marsAt[0]-cx,marsAt[1]-cz,4.7,4.7,1,.37);
 for(const s of [-1,1])spot(gardenAt[0]-cx+s*catwalkHalfSpan,gardenAt[1]-cz,3,3,.92);
 for(const x of [-24,-18,-12,-6,0,6,12,18,24])spot(x,16.65,3.35,2.52,.64);
 for(const x of [-25.8,25.8])for(const z of [-14,-8,-2,4,10,15])spot(x,z,3.85,3.17,.58);
 save(2);
 // Return from the opal diffusers, in the native ceiling's 4.285 x 4.65 m grid.
 for(const [i,j,helm] of opals){
  const x=-26+(i+.5)*4.285,z=-1.9+4.65*j;
  spot(x,z,5.6,4.3,helm?.64:.46);spot(x,z,3.1,1.66,helm?.68:.51);
  spot(x,z,helm?2.13:1.52,helm?.88:.41,.85,.19);
 }
 save(3);
}
// Compact receipt from installBridgeFields after clipping the void and hull.
// Checked against the generated kit in check-arrival-design.
export const opals=[[0,-1],[1,0,1],[1,2],[3,-2,1],[5,-4],[5,2],[7,-2,1],[7,2,1],
 [8,-1],[9,-4],[9,2],[10,-1],[10,0,1],[10,2,1],[11,-2]];

// Project the player's pose along leoSun (terminal-light-shader.js). Each
// segment samples the same green transmission mask as the lit deck. Reuse
// the floor-shadow batch, including its parquet height and distance fade.
const silhouette=[
 ['foot.L','spine',.175,.15],['foot.R','spine',.175,.15],
 ['spine','spine.006',.34,.23],['spine.006','spine.006',.39,.19,.22]
];
const shade={across:0,along:0,ahead:0,dark:0};
export function castTerminalSun(shadows,walker,floor,map){
 const hall=map?.userData.lounge,h=walker.holder.position;
 if(!hall?.w||floor==null||Math.abs(floor-hall.y)>.012||
    h.x<hall.x-20||h.x>hall.x+5||Math.abs(h.z-hall.z)>9)return;
 const {data,width:stride,height}=map.image,bones=walker.figure.bones;
 for(const [start,end,radius,opacity,extra=0] of silhouette){
  const a=bones.get(start).matrixWorld.elements,b=bones.get(end).matrixWorld.elements;
  const ra=(a[13]-floor)/3.32,rb=(b[13]+extra-floor)/3.32;
  const ax=a[12]-ra*4.8,az=a[14]+ra*1.6;
  const dx=b[12]-rb*4.8-ax,dz=b[14]+rb*1.6-az;
  const x=ax+dx*.5,z=az+dz*.5;
  const row=height-lightRows+Math.floor((z+80)*scale);
  const i=(row*stride+Math.floor((x+160)*scale))*2+1;
  const sun=(data[i]*2+data[i-6]+data[i+6]+data[i-6*stride]+data[i+6*stride])/(6*255);
  if(sun<.025)continue;
  shade.across=radius;shade.along=Math.hypot(dx,dz)*.5+radius;shade.dark=opacity*sun;
  shadows.cast(null,x,floor,z,Math.atan2(dx,dz),shade,floor);
 }
}
