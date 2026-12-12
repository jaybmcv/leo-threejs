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
 // The skylight footprint is asymmetric. Shade the escaping light with
 // overlapping fronds and radiating branches rather than repeating noise.
 spot(-3.2,.65,12.3,6.1,.98,.61,.045);
 let seed=387;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 ctx.globalCompositeOperation='destination-out';
 for(let i=0;i<84;i++){
  const a=rand()*Math.PI*2,l=2.4+rand()*3.4;
  const x=-1.7+Math.cos(a)*l,y=2.7+Math.sin(a)*l*.76;
  spot(x,y,1.1,.54,.43,0,a);
  for(let j=0;j<11;j++)spot(x+rand()*1.4-.7,y+rand()-.5,.18+rand()*.37,.1+rand()*.15,.36,.12,a+rand()*2);
 }
 for(let i=0;i<160;i++){
  const t=i*2.4;
  spot(-3.2+9.4*Math.cos(t),.8+4.2*Math.sin(t),.48+rand()*.22,.17,.41,.17,t+rand());
 }
 ctx.globalCompositeOperation='source-over';save(1);
 // Local pools at table lanterns, deck sconces and the orrery.
 for(const [x,z,r] of seats)if(r<2){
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
