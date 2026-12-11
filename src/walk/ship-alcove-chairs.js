import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';

export const alcoves={
 'd01-launch-d-21':'post','d01-launch-d-34':'freight','d01-launch-d-35':'packing',
 'd04-launch-d-28':'gears','d05-launch-d-35':'shore','d05-launch-d-36':'wheels'
};
const pieces={P4_seat_cushion:'seat',P4_seat_back:'back',P4_seat_pedestal:'foot'};
const fabric={
 post:['ocean','midnight','ochre'],freight:['coalCloth','flightBlue','amber'],packing:['clay','midnight','ochre'],
 gears:['midnight','graphite','amber'],wheels:['clinicTeal','juniper','sage'],shore:['sage','juniper','creamCloth']
};
export function alcoveRecipe(id,name){
 const k=alcoves[id],part=pieces[name];
 if(k&&part)return k+'/'+part;
}
export function alcoveModel(key,size,look,backset){
 const [k,part]=key.split('/'),p=kit(look),{pad,box,roll,lathe,link,edge}=p,[main,dark,trim]=fabric[k];
 const clinic=k==='shore'||k==='wheels',metal=clinic?'oak':'aluminium';
 if(part==='foot'){
  lathe(0,0,0,[[0,-.197],[.245,-.197],[.251,-.179],[.217,-.146],[.119,-.132],[.092,-.09],[.08,.127],[.157,.15],[.199,.19],[.199,.212],[0,.212]],dark,20);
  roll(0,-.149,0,.216,.016,metal);
  roll(0,-.051,0,.099,.122,metal);
  roll(0,.013,0,.101,.018,trim);
 }else if(part==='seat'){
  box(0,-.068,-.004,.635,.062,.598,dark,.03);
  pad(0,.006,.01,.652,.149,.61,main);
  for(const s of [-1,1]){
   const x=.331*s;
   link([x,-.05,.158],[x,.206,.085],.022,metal);
   link([x,-.046,-.197],[x,.199,-.234],.024,metal);
   box(x,.204,-.04,.068,.043,.444,metal,.02);
   pad(x,.236,-.039,.084,.049,.404,dark);
   box(x,.188,.155,.069,.022,.047,trim,.01);
   edge([-.24,-.17,0,.17,.232].map(z=>new T.Vector3(.31*s,.016,z)),.004,trim);
  }
 }else{
  // The entrance-side perimeter compresses the native backs and pans by
  // different amounts. Return the upholstery to the pan without moving a seat.
  const z=backset??(clinic?0:k==='gears'?.077:-.154);
  box(0,.043,z-.042,.664,.562,.082,dark,.041);
  box(0,.011,z-.086,.547,.287,.021,metal,.009);
  box(0,.011,z-.101,.49,.239,.022,dark,.01);
  for(let i=-2;i<=2;i++)box(0,.023+i*.036,z-.115,.357,.01,.011,metal);
  for(let i=-2;i<=2;i++)pad(i*.12,.049,z+.025+.008*i*i,.134,.126,.492,main,Math.PI/2);
  pad(0,.285,z+.036,.533,.115,.131,trim);
  for(const s of [-1,1])box(s*.302,-.04,z+.002,.039,.509,.103,metal,.018);
 }
 return finishBucket(p.d);
}
