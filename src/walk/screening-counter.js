import {roomKeys} from './light-sources.js';

// Top, end grain and drawer returns on the prepared Worktop and
// Desk_support parts in areas.js. The original 14 cm deep supports
// sit just inside the ends. Leave the centre completely open.
export function counterFaces(shop,lanes){
 for(const [i,x] of lanes.entries()){
  const top=shop.face((u,v,h)=>shop.point(x-v,h,12-u));
  top.rect('ink',-1.198,-.524,1.198,.524,.881);
  top.rect('cedar',-1.183,-.509,1.183,.509,.882);
  // Finger wear along the station's writing edge, short of both corners.
  top.rect('walnut',-.781,-.465,.763,-.44,.8826);
  top.rect('clay',-.574,-.447,.224,-.442,.8829);
  for(const s of [-1,1]){
   const edge=shop.upright(x+s*.527,12,s,0);
   edge.rect('ink',-1.198,.761,1.198,.879);
   edge.rect(s===1?'walnut':'cedar',-1.193,.782,1.193,.868,.002);
   const end=shop.upright(x,12+s*1.202,0,s);
   end.rect('ink',-.525,.761,.525,.879);
   end.rect('cedar',-.506,.781,.506,.867,.002);
   end.rect('walnut',-.506,.783,.506,.802,.003);
   for(const t of [-1,1]){
    const at=t*.469;
    top.rect('walnut',s*1.145-.017,at-.017,s*1.145+.017,at+.017,.883);
    top.rect('custard',s*1.145-.009,at-.009,s*1.145+.009,at+.009,.8835);
   }
   fileUnit(shop,x,s);
  }
  instrumentShadows(top,i);
 }
}
function fileUnit(shop,x,sign){
 const front=shop.upright(x,12+sign*1.074,0,sign);
 const r=front.rect;
 r('ink',-.4,.034,.4,.76);
 r('ocean',-.372,.073,.372,.131,.002);
 r('teal',-.302,.089,.302,.104,.005);
 r('flight',-.389,.137,.389,.729,.003);
 for(let i=0;i<3;i++){
  const y=.14+i*.19;
  r('ink',-.369,y,.369,y+.179,.006);
  r('paper',-.357,y+.01,.357,y+.169,.008);
  r('flight',-.357,y+.01,.357,y+.043,.011);
  r('ocean',-.193,y+.079,.193,y+.157,.011);
  r('ink',-.169,y+.09,.169,y+.14,.013);
  r('sky',-.141,y+.13,.141,y+.143,.015);
  r(i===2?'teal':'sky',-.328,y+.077,-.261,y+.14,.012);
 }
 for(const side of [-1,1]){
  const edge=shop.upright(x+side*.403,12+sign,side,0);
  edge.rect('ink',-.075,.06,.075,.76);
  edge.rect('flight',-.056,.149,.056,.713,.003);
  for(const y of [.185,.678])edge.rect('ink',-.019,y-.018,.019,y+.018,.005);
 }
}

// The two machines also cast across the writing surface. The operator
// faces across the world X axis, so desk coordinates are -Z and -X.
// Walnut is the dark step of the cedar stock, below its three channels.
function instrumentShadows(top,index){
 const [dx,dz]=roomKeys.screening.ray;
 function throwFrom(u,v,a,b,h){
  const x=u-dz*(h-.88),y=v-dx*(h-.88);
  top.polygon('walnut',[
   [u-a,v-b,.883],[x-a,y-b,.883],[x+a,y-b,.883],
   [x+a,y+b,.883],[u+a,v+b,.883],[u-a,v+b,.883]
  ]);
 }
 throwFrom(0,.25,.498,.058,1.474);
 throwFrom(index<2?-.89:.903,.142,.196,.206,1.112);
}
