import {roomEnamel} from './room-enamel.js';
import {buildInTurns} from '../v2/yield-to-page.js';
import {preparationSeats} from './suit-benches.js';
import {inspectionBay} from './suit-lamp.js';
import {airSupply} from './suit-supply.js';
import {suitKit} from './suit-kit.js';
import {lockLabels,differential,sealSlip,pocketStencil} from './pressure-lettering.js';

// The six housings in areas.js. Local x runs across the aisle. On the
// length axis the nearest pair is 12 m towards the main entrance.
// Do not infer chamber ownership from the word "airlock" in a mesh name:
// the emergency and freight locks have different passages and signals.
export function pressureBays(rooms,bands,compact=false){
 return buildInTurns(pressureBaySteps(rooms,bands,compact));
}
export function* pressureBaySteps(rooms,bands,compact){
 const room=rooms.find(r=>r.id==='d02-airlock-3');
 if(!room)return [];
 const shop=roomEnamel(room,bands,compact,['ink','ocean','sky','paper','lavender','teal','frost','opal','gilt','flight','custard','orange','chalk']);
 if(!shop)return [];
 const {action,id}=lockLabels(shop.sheet);
 yield;
 const gauge=differential(shop.sheet),record=sealSlip(shop.sheet);
 const plate=pocketStencil(shop.sheet);
 yield;
 const feed=airSupply(shop,gauge.catchHead);
 const seats=preparationSeats(shop,gauge.catchHead);
 for(let row=0;row<3;row++)for(const bank of [-1,1]){
  yield;
  const z=12-row*14,x=bank*10,index=row*2+(bank+1)/2;
  inspectionBay(shop,x,z,gauge.catchHead);
  seats(x,z);
  feed(x,z,bank,row);
  // One reading order from either approach. Only the number moves to
  // the leading edge. Lettering and the drawing always face out.
  const side=shop.upright(x-bank*4,z,-bank,0);
  const a=3.34*bank,b=.42*bank;
  side.rect('lavender',-4.46,1.025,4.46,1.21,.027);
  side.rect('ink',-4.46,1.16,4.46,1.235,.034);
  side.rect('ink',a-1.09,1.15,a+1.09,2.87,.045);
  side.rect('sky',a-1.04,2.785,a+1.04,2.831,.047);
  side.rect(id[index],a-.928,1.312,a+.928,2.71,.055);
  side.rect('teal',a-.84,1.164,a+.84,1.237,.058);
  side.rect('lavender',b-1.96,1.305,b+1.96,2.18,.024);
  side.polygon('ink',[[b-1.98,1.396,.041],[b+1.82,1.396,.041],
   [b+1.98,1.557,.041],[b+1.98,2.487,.041],[b-1.83,2.487,.041],[b-1.98,2.337,.041]]);
  side.rect(action[row],b-1.79,1.494,b+1.79,2.386,.048);
  for(const hand of [-1,1]){
   const end=shop.upright(x,z+hand*4.51,0,hand);
   entry(shop,x,z+hand*4.4,hand);
   interiorPlate(shop,x,z+hand*4.4,hand,id[index],plate,gauge.catchHead);
   manometer(shop,x,z+hand*4.4,index,hand,gauge,record);
   // The original pressure header is 500 mm high, clear below at
   // 2.40 m. Its inside face is the back of the return, not the far wall.
   end.rect('ink',-1.74,2.404,1.74,2.891,.014);
   end.rect(id[index],-1.22,2.431,-.651,2.856,.019);
   end.rect('teal',-.565,2.46,-.535,2.83,.019);
   end.rect(action[row],-.431,2.431,1.272,2.856,.019);
   for(const s of [-1,1]){
    const m=s*1.488;
    end.rect('ocean',m-.15,2.443,m+.15,2.848,.021);
    end.rect('teal',m-.115,2.541,m+.115,2.776,.023);
    end.rect('frost',m-.098,2.622,m+.098,2.763,.025);
   }
  }
 }
 yield;
 yield* suitKit(shop,gauge.catchHead);
 yield;
 return shop.finish();
}

// On entry you see the bay name. Once inside, both lintels give the
// three-metre clear opening between the original pressure jambs. The
// parked leaves and indicators are on the +Z face of BOTH bulkheads.
// Their pockets, on the reverse, can be seen from either approach.
function interiorPlate(shop,x,z,hand,number,plate,bolt){
 const cross=shop.upright(x,z-hand*.11,0,-hand);
 const {rect:r}=cross;
 r('ink',-1.493,2.418,1.493,2.851,.006);
 r(plate.span,-.394,2.444,.394,2.816,.01);
 for(const s of [-1,1]){
  const at=.93*s;
  r('teal',at-.474,2.618,at+.474,2.66,.01);
  r('frost',s*1.45-.021,2.507,s*1.45+.021,2.77,.011);
  const tri=[[s*1.415,2.639,.013],[s*1.244,2.74,.013],[s*1.244,2.538,.013]];
  cross.polygon('frost',s===1?tri:tri.reverse());
 }
 const back=shop.upright(x,z-.11,0,-1);
 for(const side of [-1,1]){
  const u=side*2.81;
  function edge(t,w,h,bevel,d){
   const a=u-w,b=u+w,k=1.534-h,m=1.534+h;
   back.polygon(t,[[a,k+bevel,d],[a+bevel,k,d],[b,k,d],[b,m-bevel,d],[b-bevel,m,d],[a,m,d]]);
  }
  edge('ink',.838,1.296,.204,.008);
  edge('sky',.809,1.268,.191,.011);
  edge('ocean',.785,1.244,.172,.014);
  for(const x0 of [u-.678,u+.678]){
   for(const y of [.526,1.28,2.514])back.rect(bolt,x0-.038,y-.038,x0+.038,y+.038,.017);
  }
  // One folded recess transfers the flange into its lower shoe.
  back.rect('ink',u-.56,.465,u+.56,.647,.017);
  back.rect('sky',u-.526,.574,u+.526,.63,.019);
  back.rect('flight',u-.485,.606,u+.485,.63,.022);
  if(side===-1){
   back.rect('ink',u-.641,1.878,u+.641,2.768,.018);
   back.rect(number,u-.56,1.906,u+.56,2.738,.022);
  }else{
   back.rect('ink',u-.627,2.017,u+.627,2.627,.017);
   back.rect(plate.clear,u-.599,2.046,u+.599,2.601,.02);
  }
  // Through the small inspection window you see the shoe behind
  // the two lips. Both witness marks point away from the opening.
  back.rect('ink',u-.575,1.382,u+.575,1.803,.02);
  back.rect('sky',u-.552,1.409,u+.552,1.782,.023);
  back.rect('ink',u-.493,1.438,u+.493,1.752,.025);
  back.rect('ocean',u-.448,1.482,u+.448,1.73,.028);
  back.rect('sky',u-.455,1.515,u+.455,1.585,.03);
  back.rect('paper',u-.455,1.574,u+.455,1.59,.032);
  const m=u+side*.237;
  back.rect('ink',m-.12,1.469,m+.12,1.745,.034);
  back.rect('teal',m-.097,1.49,m+.097,1.718,.036);
  back.rect('frost',m-.074,1.658,m+.074,1.694,.039);
  for(const at of [m-.053,m+.053])back.rect(bolt,at-.028,1.529,at+.028,1.585,.039);
  const pointer=[[-.335,1.619],[-.18,1.619],[-.129,1.662],[-.18,1.699],[-.335,1.699],[-.286,1.662]];
  // Two convex cheeks form a single clearance chevron.
  for(const points of [[0,1,2,5],[5,2,3,4]]){
   const v=points.map(i=>[u+side*pointer[i][0],pointer[i][1],.037]);
   back.polygon('paper',side>0?v:v.reverse());
  }
 }
}

// Both leaves park on the same face of each bulkhead. Only the approach
// reverses. The 120 mm threshold over the 80 mm tray has its own top and
// two vertical returns, separate from the marks on the lower deck.
function entry(shop,x,z,hand){
 const leaf=shop.upright(x,z+.21,0,1);
 const jamb=shop.upright(x,z-.11,0,-1);
 // deck-two-liner lays the finished boards 25 mm above the datum.
 const deck=.025,step=shop.floor(x,z,hand);
 const outer=shop.upright(x,z+hand*.175,0,hand);
 step.rect('ink',-1.5,-.175,1.5,.175,.122);
 step.rect('sky',-1.464,-.143,1.464,.143,.125);
 step.rect('flight',-1.257,-.106,1.257,.106,.128);
 outer.rect('ink',-1.499,deck,1.499,.121,.003);
 outer.rect('sky',-1.486,deck+.011,1.486,.106,.006);
 for(const s of [-1,1]){
  // Winding is retained on both sides of the centreline.
  function cut(face,ink,depth,points){
   const v=points.map(([u,y])=>[u*s,y,depth]);
   face.polygon(ink,s===1?v:v.reverse());
  }
  function half(face,ink,l,b,r,t,d){
   face.rect(ink,s>0?l:-r,b,s>0?r:-l,t,d);
  }
  // A pair of bent shoes brackets the free width, with the moving
  // sill picked out between them. Leave the approach itself empty.
  cut(step,'ink',deck+.004,[[1.18,-1.19],[1.51,-.86],[1.51,-.19],[1.18,-.19]]);
  cut(step,'teal',deck+.007,[[1.23,-1.073],[1.452,-.853],[1.452,-.235],[1.23,-.235]]);
  cut(step,'ink',deck+.004,[[.722,-1.26],[1.106,-1.26],[1.106,-1.12],[.603,-1.12]]);
  half(step,'teal',1.299,-.108,1.427,.108,.129);
  // Stowed sliding panel with a recessed shoe and relief cuts at
  // the corners. The pressure instrument stands 80 mm ahead of this.
  half(leaf,'ink',1.525,.025,2.975,2.375,.004);
  half(leaf,'ocean',1.54,.053,2.95,2.35,.007);
  cut(leaf,'lavender',.011,[[1.685,.164],[2.732,.164],[2.915,.347],[2.915,2.11],[2.7,2.325],[1.685,2.325]]);
  cut(leaf,'paper',.014,[[1.685,.302],[2.694,.302],[2.915,.523],[2.915,2.11],[2.7,2.325],[1.685,2.325]]);
  half(leaf,'ink',1.639,.058,1.68,2.345,.016);
  half(leaf,'sky',1.557,.138,1.59,2.208,.016);
  half(leaf,'ink',2.638,.891,2.795,1.719,.018);
  half(leaf,'sky',2.659,.956,2.758,1.659,.02);
  half(leaf,'ocean',2.657,1.02,2.728,1.64,.022);
  // One alignment mark at each end of the pressure seal.
  for(const y of [.55,2.045]){
   cut(leaf,'ink',.019,[[1.678,y-.084],[1.983,y-.084],[2.067,y],[1.983,y+.084],[1.678,y+.084]]);
   half(leaf,'teal',1.689,y-.047,1.95,y+.047,.022);
   half(jamb,'ink',1.51,y-.071,1.942,y+.071,.016);
   half(jamb,'teal',1.528,y-.032,1.773,y+.032,.019);
  }
  // The fixed reverse of the leaf carries the return seal.
  half(jamb,'ink',1.50,.014,1.688,2.39,.009);
  half(jamb,'sky',1.541,.1,1.611,2.34,.012);
  half(jamb,'ocean',1.704,.155,1.809,2.33,.009);
 }
}

// Stowed leaves project 210 mm beyond the bulkhead centre. The cycle
// panel of areas.js is on the left, another 80 mm forward of that leaf.
function manometer(shop,x,z,index,side,instrument,note){
 const front=shop.upright(x-1.72,z+.29,0,1);
 const {rect:r}=front;
 r('ink',-.175,1.15,.175,1.65,.003);
 r('sky',-.165,1.161,.165,1.639,.006);
 r('ink',-.151,1.178,.151,1.622,.009);
 r(instrument.dial,-.14,1.406,.14,1.604,.012);
 r(instrument.readout,-.14,1.202,.14,1.386,.012);
 r('flight',-.139,1.391,.139,1.395,.014);
 r('paper',-.158,1.63,.158,1.639,.013);
 for(const u of [-.118,.118]){
  for(const y of [1.173,1.62])r(instrument.catchHead,u-.009,y-.009,u+.009,y+.009,.014);
 }
 // The instrument is not floating on the sliding leaf. The bracket
 // spans the 80 mm return and leaves a tell-tale shadow beside it.
 const back=shop.upright(x-1.72,z+.21,0,1);
 back.rect('lavender',-.216,1.102,.163,1.625,.019);
 back.rect('ink',-.191,1.134,.184,1.664,.022);
 for(const hand of [-1,1]){
  const wall=shop.upright(x-1.72+hand*.175,z+.21,hand,0);
  const start=hand<0 ? .021 : -.082;
  wall.rect('ink',start,1.15,start+.061,1.65,.002);
  wall.rect('ocean',start+.009,1.171,start+.052,1.628,.004);
 }
 if(index!==0||side!==1)return;
 // Offset to the left of the gauge, still on the same piece of metal.
 const paper=shop.face((u,v,d)=>shop.point(x-2.236+u-v*.084,1.474+v+u*.084,z+.21+d));
 paper.rect('lavender',-.231,-.118,.205,.072,.019);
 paper.rect('ink',-.22,-.108,.22,.108,.022);
 paper.rect(note,-.212,-.1,.212,.1,.025);
 paper.rect('gilt',-.107,.077,.087,.134,.028);
 paper.rect('custard',-.098,.113,.081,.128,.03);
}
