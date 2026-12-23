import {metalwork,gilt,bronze,lit,teak,ivory,marine} from './atrium-metalwork.js';
import {drawRushes} from './ship-lake-lilies.js';
import {REFLECTION_BAYS} from '../v2/reflection-terraces.js';
import {ATRIUM_LAKE_BRIDGE} from '../plan/atrium-v2.js';

const saddle=[0xa04b2b,6],copper=[0xd69055,6],burnish=[0x73391f,6],shade=[0x3a231b,0];
const cushion=[0xa04b2b,5],cap=[0xa04b2b,8];
const deg=Math.PI/180;

// The five rest points on each peninsula stay on their original arcs.
// The back bolster sits beyond them, against the existing outer shell.
function banquette(b,x,y,z){
 const start=200*deg,end=350*deg;
 b.round(x,y,z,[
  [4.111,.025,gilt],[4.077,.036,lit],[4.077,.056,bronze],[4.095,.09,teak],
  [4.095,.313,bronze],[4.079,.33,gilt],[4.079,.35,shade],[4.10,.371,shade],[4.38,.373]
 ],54,start,end);
 b.round(x,y,z,[[5.061,.024,gilt],[5.067,.083,teak],[5.067,.354,bronze],[5.135,.402,gilt],
  [5.134,.431,saddle],[5.134,.937,gilt],[5.121,.974,bronze],[5.09,.989,saddle],[4.965,.992],
 ],52,start,end);
 const sections=5,step=(end-start)/sections;
 for(let j=0;j<sections;j++){
  // Recess the inner joins. The two outside ends wrap past the
  // native frame at 200 and 350 degrees by 5 mm. Recessing those
  // as well leaves the square end of the older frame exposed.
  const middle=start+step*(j+.5);
  const left=j?middle-step*.5+.002:start-.001;
  const right=j===sections-1?end+.001:middle+step*.5-.002;
  b.round(x,y,z,[
   [4.228,.364,burnish],[4.138,.37,burnish],[4.102,.396,saddle],[4.095,.464,copper],
   [4.097,.474,saddle],[4.125,.506,saddle],[4.179,.518,saddle],[4.81,.518,burnish],[4.939,.506]
  ],10,left,right);
  b.round(x,y,z,[
   [4.796,.512,burnish],[4.829,.575,saddle],[4.841,.896,saddle],[4.865,.954,copper],
   [4.889,.971,saddle],[4.943,.992,saddle],[5.098,.988]
  ],10,left,right);
  // Piped, chamfered end panels also close the two open outer ends.
  for(const a of [left,right]){
   const p=(r,h)=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)];
   const outer=a<start||a>end;
   if(outer){
    b.quad(p(4.104,.369),p(5.131,.369),p(4.163,.517),p(5.131,.517),burnish,0,.97,.369,.517);
    b.quad(p(4.80,.515),p(5.131,.515),p(4.898,.989),p(5.122,.989),cap,0,1,0,1);
   }else{
    b.quad(p(4.106,.384),p(5.03,.384),p(4.121,.509),p(4.984,.509),burnish,0,.97,0,.13);
    b.quad(p(4.803,.507),p(5.119,.506),p(4.9,.969),p(5.117,.969),saddle,0,.31,0,.46);
   }
   b.round(x,y,z,[[4.118,.503,copper],[4.169,.5194,copper],[4.80,.5194]],1,a-.0014,a+.0014);
   b.round(x,y,z,[[4.788,.515,copper],[4.824,.579,copper],[4.84,.898,copper],[4.87,.962]],1,a-.0014,a+.0014);
  }
  // Curved bolster section, rolled ends and a band of contrast stitching.
  const roll=[[4.719,.522,burnish],[4.662,.543,cushion],[4.619,.59,cushion],[4.612,.659,cushion],
   [4.636,.714,cushion],[4.696,.751,cushion],[4.761,.751,cushion],[4.817,.718,burnish],[4.859,.668,burnish],[4.845,.535]];
  const span=.138;
  b.round(x,y,z,roll,5,middle-span,middle+span);
  for(const sign of [-1,1]){
   const a=middle+sign*span,t=a-sign*.008;
   b.round(x,y,z,roll.map(([r,h])=>[r-.002,h+.002,copper]),1,t-.0012,t+.0012);
   const pt=(r,h)=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)],c=pt(4.74,.635);
   for(let i=1;i<roll.length;i++)b.quad(pt(...roll[i-1]),pt(...roll[i]),c,c,burnish,0,1,0,.23);
  }
  for(const t of [middle-.125,middle+.125])
   b.round(x,y,z,[[4.09,.157,bronze],[4.081,.169,lit],[4.081,.218,gilt],[4.092,.231]],2,t-.012,t+.012);
 }
}

function lightPost(b,x,y,z){
 b.round(x,y,z,[
  [.216,.026,bronze],[.207,.049,gilt],[.185,.068,gilt],[.14,.081,bronze],[.107,.134,gilt],
  [.089,.208,gilt],[.088,.595,bronze],[.117,.62,gilt],[.163,.656,gilt],[.161,.674,lit],
  [.169,.704,lit],[.169,.921,lit],[.161,.961,gilt],[.142,.988,gilt],[.047,.995,bronze],[.038,1.019,gilt],[0,1.025]
 ],18);
 for(let k=0;k<12;k++)b.round(x,y,z,[[.17,.697,gilt],[.17,.942]],1,k*Math.PI/6-.012,k*Math.PI/6+.012);
}

function arch(b,x,y,z){
 // Same Bezier form as reflectionGeometry('rib'), using the outer and
 // inner curves as rails for each of the two brass stringing strips.
 function archPoint([side,i],offset,h){
  const q=i/12,v=1-q,u=side;
  const A=3.6-.35*offset,B=3.2-.25*offset;
  const H=i<0?0:v*v*v*2.3+3*q*v*v*B+(3*q*q*v+q*q*q)*A;
  const W=i<0?A:(v*v*v+3*q*v*v)*A+3*q*q*v*B+2.3*q*q*q;
  return [x+u*W,y+.02+H,z+h];
 }
 const path=[];
 for(const side of [-1,1])for(let j=0;j<14;j++)path.push([[side,side===-1?j-1:12-j],path.length*.36]);
 // Fold the same eight strips around the full gateway. The return
 // comes into view first when walking the path beside the lake.
 const face=[0xeadfc4,9],jamb=[0xeadfc4,10];
 b.rail([
  [-.014,-.194,face],[.69,-.194,gilt],[.76,-.194,face],[1.014,-.194,jamb],
  [1.014,.194,face],[.76,.194,lit],[.69,.194,face],[-.014,.194,jamb],[-.014,-.194]
 ],archPoint,path);
 for(const sign of [-1,1])b.frame(x+sign*3.425,y,z,.35,.38,
  [[.038,.021,bronze],[.038,.093,gilt],[.022,.11,marine],[.019,.242,gilt],[.022,.261,gilt],[0,.28]]);
}

function bridge(b,y){
 const {bounds:[x0,x1,z0,z1],rise}=ATRIUM_LAKE_BRIDGE;
 const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0,h=y+rise;
 b.frame(x,h,z,w,d,[[.011,-.198,bronze],[.01,-.082,lit],[.012,-.055,marine],[.01,-.026,gilt],
  [.006,.002,gilt],[-.022,.009,marine],[-.123,.009,gilt],[-.137,.009,bronze],[-.154,.009,[0xa5683d,7]],[-w*.5,.009]]);
 for(let i=0;i<d/2;i++)for(const sign of [-1,1]){
  b.frame(x+sign*(w/2-.073),h,z0+1+i*2,.069,.39,[[0,.01,gilt],[-.009,.014,lit],[-.035,.014]]);
 }
 for(const f of [.085,.5,.915]){
  const at=z0+d*f;
  b.round(x,h,at,[[.44,.009,gilt],[.414,.012,marine],[.396,.012,gilt],[.389,.012,marine],[.308,.012,gilt],[.302,.012]],40);
  for(let j=0;j<16;j++){
   const theta=j*Math.PI/8,r=j%4===0?.359:j%2?.187:.267;
   const point=(a,R)=>[x+Math.cos(a)*R,h+.014,at+Math.sin(a)*R],tip=point(theta,r);
   for(const s of [-1,1])b.quad(point(theta,.026),point(theta+s*.188,.083),tip,tip,s>0?gilt:bronze,0,.1,0,r);
  }
  b.round(x,h,at,[[.045,.014,gilt],[0,.016]],16);
 }
}

export function fitTerraces(root,plan,deck,night){
 const b=metalwork(night,'lake'),y=deck.y;
 drawRushes(root.parent?.getObjectByName('P6_atrium_gardens'),b);
 for(const x of REFLECTION_BAYS)banquette(b,x,y,-5.8);
 for(const p of plan){
  const [x,,z]=p.at;
  // Follow the original 32-sided sectors, including their two-centimetre
  // step. This veneer belongs to the same batch as the chairs. Leave
  // the lamp in the vertical face and all five sit points untouched.
  if(p.part==='p6_reflection_floor'){
   const {outer,start,end}=p.reflectionShape;
   b.round(x,y,z+outer*.5,[[0,.026,[0xeadfc4,12]],[outer,.026]],32,start,end);
  }
  if(p.part==='p6_reflection_island_floor'){
   const dry=[0xeadfc4,13],soil=[0x513826,13];
   b.round(x,y,z,[
    [0,.635,soil],[3.052,.635,dry],[3.056,.576,dry],[3.255,.576,dry],
    [3.256,.246,dry],[5.805,.246],[5.805,.066,dry],[7.2,.066]
   ],32);
  }
  if(p.part==='p6_reflection_lamp_stem')lightPost(b,x,y,z);
  if(p.part==='p6_reflection_flowing_rib')arch(b,x,y,z);
  if(p.part==='p6_reflection_low_table'){
   b.round(x,y,z,[[.386,.022,bronze],[.372,.052,gilt],[.335,.108,teak],[.334,.452,gilt],[.425,.519]],24);
   b.round(x,y,z,[[.732,.504,bronze],[.742,.529,teak],[.744,.592,gilt],[.737,.618,ivory],
    [.718,.642,ivory],[.656,.642,gilt],[.645,.642,ivory],[0,.642]],32);
  }
 }
 if(plan.some(p=>p.part==='p6_lake_bridge'))bridge(b,y);
 return b.finish(root,'Atrium / Reflection Lake • saddle leather and teak');
}
