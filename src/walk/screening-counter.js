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
  chair(shop,x,i);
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

// The operator sits facing towards smaller x. The upholstery and
// pocket lie on the existing 68 cm back, clear of the sitter's spine.
function chair(shop,x,lane){
 const u=x+1.5;
 const top=shop.floor(u,12);
 top.rect('ink',-.062,-.341,.062,.341,1.176);
 top.rect('oak',-.047,-.323,.047,.323,1.18);
 for(const hand of [-1,1]){
  const face=shop.upright(u,12,hand,0),r=face.rect;
  r('ink',-.341,.539,.341,1.176,.062);
  r('oak',-.326,.584,.326,1.159,.064);
  r('cedar',-.325,.568,.325,.656,.066);
  r('walnut',-.326,.66,.326,.684,.067);
  if(hand===1)pocket(face,lane);
  else{
   // Two darts where the back pad turns under the side piping.
   for(const s of [-1,1])r('cedar',s*.274-.008,.711,s*.274+.008,1.092,.067);
   r('cedar',-.282,1.077,.282,1.093,.067);
  }
  const rim=shop.upright(u,12+.342*hand,0,hand);
  rim.rect('ink',-.061,.54,.061,1.174);
  rim.rect('cedar',-.048,.565,.048,1.16,.002);
  rim.rect('walnut',-.048,.645,.048,.763,.003);
  const edge=shop.upright(x+1.20,12+.332*hand,0,hand);
  edge.rect('ink',-.351,.381,.351,.539);
  edge.rect('cedar',-.336,.418,.336,.524,.003);
  edge.rect('walnut',-.337,.407,.337,.435,.005);
 }
 const front=shop.upright(x+.848,12,-1,0);
 front.rect('ink',-.329,.381,.329,.54);
 front.rect('cedar',-.314,.414,.314,.526,.003);
 const back=shop.upright(x+1.552,12,1,0);
 back.rect('ink',-.33,.381,.33,.54);
 back.rect('walnut',-.312,.41,.312,.525,.003);
 // Cap the old 60 mm legs down to the 25 mm deck finish. The upper
 // end nests inside the seat frame. The contact stays at the old foot.
 for(const a of [-1,1])for(const b of [-1,1]){
  const X=x+1.2+a*.25,Z=12+b*.25;
  for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const leg=shop.upright(X+.031*i,Z+.031*j,i,j);
   leg.rect('ink',-.032,.026,.032,.4);
   leg.rect(i+j>0?'cedar':'walnut',-.02,.096,.02,.365,.002);
  }
 }
 const pad=shop.floor(x+1.2,12);
 pad.rect('ink',-.351,-.332,.241,.332,.542);
 pad.rect('cedar',-.333,-.316,.219,.316,.544);
 pad.rect('walnut',.147,-.316,.219,.316,.546);
}

function pocket(face,lane){
 const r=face.rect;
 r('ink',-.278,.733,.278,1.008,.067);
 r('ocean',-.267,.749,.267,.995,.07);
 // A few unused slips in the loop on the outward face of D. Leave
 // it empty elsewhere. The top right crop is the same as the reader's.
 if(lane===3){
  r('custard',-.193,.909,.089,1.084,.072);
  face.polygon('paper',[[-.091,.925,.074],[.167,.936,.074],
   [.162,1.089,.074],[.106,1.135,.074],[-.105,1.129,.074]]);
  r('teal',-.078,1.082,.081,1.11,.076);
  for(let i=0;i<8;i++){
   const x=i*.024-.075;
   r('ink',x,1.013,x+(i%3 ? .016 : .007),1.056,.076);
  }
 }
 r('walnut',-.271,.74,.271,.939,.077);
 r('cedar',-.257,.777,.257,.914,.08);
 r('ink',-.293,.902,.293,.968,.083);
 for(const c of [-.259,.259])r('paper',c-.013,.923,c+.013,.949,.086);
}
