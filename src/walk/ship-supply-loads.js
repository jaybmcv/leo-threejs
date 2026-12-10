import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';

const sides=[-1,1];

function parcel(p,x,y,z,w,h,d,wrap,ribbon){
 const {box}=p,mid=y+h/2;
 box(x,mid,z,w,h,d,wrap,.012);
 box(x,mid,z,.043,h+.006,d+.008,ribbon);
 box(x,mid,z,w+.008,h+.009,.041,ribbon);
 // Folded flap, franking and a tiny return address on the upper right.
 box(x+w*.205,y+h+.004,z+d*.213,w*.251,.008,d*.238,'manifest');
 for(const s of sides){
  box(x-w*.245,mid,z+s*d*.503,.014,h*.9,.009,'tape');
  box(x+w*.288,mid,z+s*(d*.5+.003),.116,h*.43,.01,'paper');
 }
}
function outgoing(p,variant){
 const {box,roll}=p;
 if(variant===0){
  parcel(p,0,.004,-.29,.853,.259,.507,'carton','claret');
  parcel(p,-.013,.263,-.303,.749,.211,.461,'tape','juniper');
  parcel(p,-.218,.004,.266,.406,.498,.552,'paper','claret');
  parcel(p,.218,.004,.266,.389,.347,.531,'carton','flightBlue');
  for(let i=0;i<3;i++)box(.224-i*.017,.362+i*.025,.255,.309,.023,.432,i===1?'creamCloth':'paper');
  box(.23,.4,.244,.331,.09,.031,'claret');
 }else{
  parcel(p,0,.004,-.274,.855,.351,.535,'carton','tape');
  parcel(p,-.174,.355,-.281,.472,.129,.454,'paper','claret');
  // A bundle of mailing tubes with metal end caps.
  for(let j=0;j<5;j++){
   const z=j<3?.084+j*.183:.179+(j-3)*.183,y=j<3?.095:.253;
   roll(0,y,z,.089,.82,j%2?'creamCloth':'carton','x',.089,12);
   for(const s of sides){
    roll(s*.411,y,z,.091,.026,'paper','x',.091,12);
    roll(s*.246,y,z,.092,.047,'claret','x',.092,12);
   }
  }
 }
}
function carryCase(p,x,y,z,w,h,d,body,strap){
 const {box,link}=p;
 box(x,y+h*.5,z,w,h,d,body,.046);
 box(x,y+h*.636,z,w+.009,.025,d+.009,'brass',.01);
 for(const s of sides){
  box(x+s*w*.325,y+h/2,z,.048,h+.012,d+.019,strap,.009);
  for(const t of sides){
   box(x+s*w*.325,y+h*.618,z+t*(d/2+.013),.079,.086,.023,'brass',.009);
   box(x+s*w*.325,y+h*.618,z+t*(d/2+.029),.044,.041,.012,'walnut');
   for(const lo of [.121,.865])box(x+s*(w/2-.043),y+h*lo,z+t*(d/2-.036),.098,.058,.091,'brass',.018);
  }
  const face=z+s*(d*.5+.021),rail=face+s*.052;
  for(const t of sides){
   box(x+t*.096,y+h*.506,face,.077,.064,.045,'brass',.017);
   link([x+t*.096,y+h*.506,face],[x+t*.076,y+h*.465,rail],.014,'brass');
  }
  link([x-.086,y+h*.465,rail],[x+.086,y+h*.465,rail],.023,'walnut',9);
 }
}
function luggage(p,variant){
 const {box,roll}=p;
 if(variant===0){
  carryCase(p,0,.01,0,.917,.292,1.024,'walnut','creamCloth');
  carryCase(p,-.026,.311,-.079,.791,.266,.652,'juniper','ochre');
  box(-.087,.586,-.163,.202,.013,.141,'manifest');
  box(.047,.587,-.064,.217,.014,.019,'walnut');
 }else{
  for(const s of sides){
   const z=s*.278,h=s>0?.722:.639,k=s>0?'clay':'juniper';
   box(0,h/2+.067,z,.829,h,.479,k,.061);
   box(0,h/2+.067,z,.836,h+.004,.046,'walnut',.017);
   for(const t of sides){
    box(t*.237,h/2+.068,z,.062,h+.008,.487,'walnut',.019);
    box(t*.237,h*.702,z+s*.249,.087,.093,.033,'brass',.01);
    box(t*.236,h*.702,z+s*.269,.047,.057,.012,k);
    box(t*.109,h+.098,z,.043,.076,.057,'brass',.011);
    for(const w of sides)roll(t*.313,.055,z+w*.146,.053,.066,'graphite','x',.053,10);
   }
   box(0,h+.144,z,.271,.054,.085,'walnut',.024);
   box(.114,h+.041,z+s*.205,.095,.033,.142,'brass',.012);
   box(.114,h-.03,z+s*.25,.111,.164,.017,'manifest',.008);
   for(let j=-1;j<=1;j++)box(.065*j,h*.472,z+s*.241,.024,h*.457,.021,'brass',.01);
  }
 }
}
function freight(p,variant){
 const {box,roll}=p;
 if(variant===0){
  // A cable reel with flanges, hollow arbor, and a seated axle.
  for(const s of sides){
   box(0,.068,s*.414,.932,.136,.167,'amber',.019);
   box(0,.242,s*.414,.182,.387,.091,'graphite',.028);
   roll(0,.434,s*.437,.098,.166,'stainless','z',.098,12);
   roll(0,.434,s*.528,.061,.026,'softblack','z',.061,12);
   roll(0,.434,s*.318,.423,.064,'flightBlue','z',.423,24);
   roll(0,.434,s*.354,.36,.025,'aluminium','z',.36,24);
   roll(0,.434,s*.369,.173,.022,'graphite','z',.173,16);
   for(let j=0;j<6;j++){
    const a=j*Math.PI/3;
    roll(.272*Math.cos(a),.434+.272*Math.sin(a),s*.37,.049,.017,'blackglass','z',.049,8);
   }
  }
  for(let j=-5;j<=5;j++)roll(0,.434,j*.052,.334,.051,j%3?'amber':'ochre','z',.329,18);
 }else{
  for(const z of [-.439,.439])box(0,.048,z,.971,.094,.093,'amber',.018);
  for(let j=0;j<3;j++){
   const x=j===2?0:(j*2-1)*.219,y=j===2?.692:.315;
   roll(x,y,0,.218,1.051,'nickel','z',.218,16);
   for(const s of sides){
    roll(x,y,s*.382,.225,.081,'amber','z',.225,16);
    roll(x,y,s*.526,.223,.066,'aluminium','z',.223,16);
    roll(x,y,s*.56,.163,.023,'graphite','z',.163,16);
    roll(x,y,s*.579,.122,.019,'flightBlue','z',.122,16);
   }
  }
 }
}
export function upperTray(kind,index,look){
 const p=kit(look);
 if(kind==='mail')outgoing(p,index);
 if(kind==='liner')luggage(p,index);
 if(kind==='cargo')freight(p,index);
 return finishBucket(p.d);
}
