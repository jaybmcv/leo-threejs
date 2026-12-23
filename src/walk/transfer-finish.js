import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';
import {display} from './pod-detail.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const blue=0x123641,ink=0x0c2029,gold=0xe8a648,bronze=0xa47243,ivory=0xeee6ce,opal=0xffebae,oak=0xba7442,sea=0x398786;
export function transfer(make,screen,s,chair,badge){
 const g=new T.Group(),b=make(g,'Tender • landing bridge, nacelles and hull'),{box,add}=b;
 const round=(x,y,z,w,h,d,r,col)=>add(new RoundedBoxGeometry(w,h,d,1,r),x,y,z,col);
 const id=badge('Voyager','LEO    /    TRANSFER');
 for(const t of [-1,1]){
  // Ribbed nacelles with inset intakes and dark heat shields on the exhaust.
  const z=t*5.1;
  for(const x of [-8.43,-8.16,-5.98,-3.84,-3.57]){
   round(x,1.797,z,.138,1.867,2.248,.068,blue);
   round(x,1.797,z,.056,1.898,2.282,.027,gold);
  }
  for(const dir of [-1,1]){
   const a=-6+dir*3;
   for(const [r,h,k,col] of [[.827,.233,0,blue],[.727,.25,.057,bronze],[.661,.222,.098,ink],[.354,.214,.136,sea],[.286,.219,.143,ink]]){
    add(new T.CylinderGeometry(r,r*.969,h,24).rotateZ(Math.PI/2),a+dir*k,1.8,z,col);
   }
   for(let j=0;j<12;j++){
    const q=j*Math.PI/6;
    add(new T.BoxGeometry(.052,.262,.047).rotateX(q+.31),a+dir*.242,1.8+.5*Math.cos(q),z+.5*Math.sin(q),bronze);
   }
  }
  round(-6,1.931,t*6.216,3.86,.487,.054,.026,blue);
  box(-6,1.755,t*6.251,3.597,.044,.023,gold);
  for(let i=0;i<13;i++)box(-7.58+i*.262,1.987,t*6.25,.161,.156,.026,i<3?opal:sea);
  // Sapphire belly and waterline, clear of the access bridge.
  box(.06,1.058,t*4.011,19.89,.095,.046,gold);
  box(.06,.904,t*4.012,19.89,.122,.052,ink);
  for(let j=-4;j<=4;j++){
   box(j*2.16,.743,t*4.018,1.962,.105,.063,blue);
   box(j*2.16,.743,t*4.056,.624,.049,.019,opal);
  }
  for(const x of [-5.2,-3.7,-2.2,0,2.2,3.4]){
   if(t===-s&&x> -3&&x<1)continue;
   for(const k of [-1,1]){
    box(x+k*.352,2.59,t*3.505,.059,.911,.092,bronze);
    box(x,2.59+k*.442,t*3.497,.754,.057,.103,gold);
    box(x,2.59+k*.431,t*3.358,.691,.047,.033,bronze);
   }
  }
  for(const [u,w] of [[-5.976,3.453],[3.539,4.848]]){
   box(u,1.928,t*3.518,w,.285,.072,blue);
   for(const h of [1.76,2.098])box(u,h,t*3.537,w,.038,.059,gold);
  }
  // Satin end plates, vertical service reveals and illuminated window sill.
  for(const v of [-6.737,4.884]){
   box(v,2.559,t*3.506,1.302,.761,.039,ivory);
   box(v,2.616,t*3.535,1.206,.501,.027,blue);
   for(let j=0;j<6;j++)box(v,2.442+j*.071,t*3.556,.899,.026,.021,bronze);
  }
  for(const x of [-7.2,-6.2,4.27,5.46])box(x,2.487,t*3.507,.028,1.045,.061,bronze);
  box(-8.5,3.935,t*.176,3.975,1.498,.054,blue);
  for(const h of [3.327,4.57])box(-8.5,h,t*.215,3.981,.046,.032,gold);
  display(g,id,-8.5,4.12,t*.235,3.43,.615,t>0?0:Math.PI);
  // Pilots' wraparound windshield gasket and running lights.
  box(7.16,2.791,t*2.654,.084,1.073,.138,blue);
  box(7.163,2.761,t*.675,.063,.948,.048,bronze);
  box(9.937,1.494,t*2.58,.414,.062,1.196,blue);
  box(9.95,1.535,t*2.58,.306,.026,.876,opal);
 }
 for(const h of [2.277,3.312])box(7.151,h,0,.088,.108,5.447,blue);
 for(const t of [-1,1]){
  box(t*1.135,2.491,-s*3.529,.141,2.006,.118,blue);
  box(t*1.135,2.491,-s*3.6,.064,1.891,.029,gold);
 }
 box(0,3.489,-s*3.274,2.452,.21,.272,blue);
 box(0,3.488,-s*3.426,1.956,.046,.042,opal);
 // Boarding platform and its eight original walkable steps.
 const p=-s*7;
 for(let j=0;j<8;j++){
  const y=(j+1)*.1875,z=p-s*(4.3-j*.4);
  box(-6,y+.008,z,2.982,.016,.39,oak);box(-6,y+.017,z-s*.169,2.981,.008,.04,gold);
  box(-6,y-.086,z-s*.202,2.955,.134,.012,ivory);
 }
 box(1.5,.762,p-s*1.532,11.935,1.436,.078,blue);
 for(let i=0;i<6;i++){
  const x=-3.43+i*1.975;
  box(x,.749,p-s*1.59,1.912,1.165,.056,bronze);
  box(x,.749,p-s*1.629,1.865,1.114,.049,ivory);
  box(x,1.087,p-s*1.668,.516,.09,.038,ink);box(x,1.087,p-s*1.697,.447,.049,.023,opal);
 }
 box(0,1.456,p-s*1.547,15.02,.078,.116,gold);
 for(let i=-5;i<=5;i++)box(i*1.351,1.512,p,1.335,.022,2.955,ivory);
 for(const t of [-1,1])box(t*1.26,1.521,-s*4.515,.073,.026,2.537,gold);
 b.finish();
 const inner=new T.Group();inner.name='Tender • saloon';g.add(inner);
 const a=make(inner,'Tender • leather seats and walnut panelling');
 const seat=make(new T.Group(),'Tender • seat');chair(seat,0,0,0,1,false);
 const chairShell=seat.finish().geometry.rotateY(Math.PI/2),trim=[];
 for(const x of [-5.2,-3.7,-2.2,2.2])for(const z of [-2.2,-1.5,1.5,2.2])
  trim.push(chairShell.clone().translate(x,1.62,z));
 chairShell.dispose();
 for(let i=0;i<8;i++){
  const x=-5.487+1.438*i;
  a.box(x,1.632,0,1.424,.019,5.37,ivory);a.box(x,1.651,0,1.428,.017,1.556,blue);
  a.box(x,3.731,0,1.421,.04,3.962,ivory);
  a.box(x,3.697,0,1.305,.026,2.46,bronze);
  a.box(x,3.679,0,1.252,.021,2.399,ivory);
  if(i%2)for(let j=-4;j<=4;j++)a.box(x+j*.057,3.658,0,.021,.026,.612,0x9c8d74);
  for(const k of [-1,1])a.box(x,3.651,k*1.057,1.12,.03,.022,gold);
  for(const t of [-1,1]){
   a.box(x,1.664,t*.738,1.432,.011,.044,gold);
   a.box(x,3.642,t*1.669,1.425,.143,.364,blue);
   a.box(x,3.564,t*1.669,1.221,.042,.092,opal);
  }
 }
 a.box(-6.216,2.655,0,.056,2,5.128,blue);
 for(let i=-8;i<=8;i++)a.box(-6.173,2.702,i*.291,.043,1.822,.183,oak);
 display(inner,id,-6.104,2.753,0,3.214,.604,Math.PI/2);
 for(const t of [-1,1]){
  a.box(5.162,2.179,t*.9,.075,.403,.714,ink);
  // Leather helm chairs retain the two authored sitting points and pedals.
  a.add(new RoundedBoxGeometry(.709,.19,.682,1,.066),4.5,2.128,t*.9,0xa2583d);
  a.add(new RoundedBoxGeometry(.219,.795,.712,1,.083),4.181,2.553,t*.9,blue);
  a.add(new RoundedBoxGeometry(.135,.664,.584,1,.063),4.289,2.554,t*.9,0xa2583d);
  a.box(4.071,2.701,t*.9,.018,.035,.51,gold);
  a.box(4.063,2.535,t*.9,.018,.242,.438,ink);
  for(let i=-1;i<=1;i++)a.box(4.041,2.536+i*.054,t*.9,.02,.017,.308,i===0?gold:sea);
  for(const d of [-1,1]){
   a.box(4.487,2.434,t*.9+d*.321,.481,.075,.066,blue);
   a.box(4.294,2.33,t*.9+d*.321,.069,.19,.044,gold);
  }
  display(inner,screen,5.106,2.184,t*.9,.591,.299,-Math.PI/2);


 }
 for(const t of [-1,1]){
  // Wall liner sections tuck below the opening. The door is always unobstructed.
  for(const x of [-5.21,-3.69,-2.21,0,2.21,3.47]){
   if(t===-s&&x>-3&&x<1)continue;
   const w=x===3.47||x===2.21?1.194:1.394;
   a.box(x,1.987,t*3.309,w,.357,.043,blue);
   a.box(x,2.174,t*3.273,w,.041,.061,gold);
   a.box(x,2.033,t*3.271,w-.13,.195,.04,ivory);
   a.box(x,3.113,t*3.162,w,.134,.089,blue);
   a.box(x,3.116,t*3.106,w-.218,.034,.029,opal);
  }
 }
 const mesh=a.finish(),parts=[mesh.geometry,...trim];
 mesh.geometry=mergeGeometries(parts);for(const geo of parts)geo.dispose();
 return g;
}
