import {paint,fonts} from '../album.js';
import {rackJar} from './service-jars.js';

// The two levels are the existing 1.15 m service shelf. Towels,
// bottles and the marks on their labels keep the rack's set-out.
// Printed sleeves fit the original containers and turn with them.
export function* washShelf(shop,casework,compact){
 const {box,rect}=casework;
 const name=shop.sheet(g=>washRoom(g,compact)),soap=shop.sheet(g=>washLabels(g,compact));
 yield;
 const card=shop.sheet(pairCard);
 // Stop the two uprights at the underside of the lintel.
 box(-.577,1.155,.577,2.265,.161,.08,'ocean');
 for(const s of [-1,1]){
  const u=.541*s;
  box(u-.028,1.168,u+.028,2.114,.251,.106,'ink','sky');
  rect('flight',u-.018,1.22,u+.014,2.106,.256);
 }
 // A single full-width shelf returns beneath the sign. The outer ends
 // turn down into gussets at the two standards. Keep the peg out in
 // front of this rail, with the upper legend on a separate register.
 box(-.924,2.021,.924,2.508,.439,.072,'ink','sky');
 rect(name(),-.903,2.033,.903,2.493,.444);
 for(const s of [-1,1]){
  const gusset=(ink,width,drop,d)=>{
   const edge=[[s*.554,1.989-drop,d],[s*width,1.989,d],[s*.554,1.989,d]];
   casework.polygon(ink,s>0?edge:edge.reverse());
  };
  gusset('ink',.864,.249,.237);
  gusset('sky',.801,.181,.241);
 }
 for(let j=0;j<3;j++){
  const y=1.25+j*.40;
  if(j===2){
   box(-.924,y-.073,.924,y-.028,.442,.095,'ink','ocean','ink');
   rect('opal',-.898,y-.058,.898,y-.041,.443);
   continue;
  }
  box(-.586,y-.029,.586,y+.024,.437,.095,'ink','ocean','porcelain');
  rect('flight',-.569,y-.012,.569,y+.014,.441);
  const a=1.277+j*.40;
  box(-.497,a-.002,-.032,a+.216,.388,.119,'ocean','lavender',j?'paper':'flight');
  for(let i=0;i<3;i++)fold(casework,i,j,a);
  const foot=y+.025;
  // The shallow rack has its own stops and no old bottles. Centre
  // its upper pair under the work light, clear of the touch controls.
  const [wash,rinse]=compact ? j?[.068,.227]:[.085,.268] : [.092,.322];
  rackJar(casework,wash,foot,soap(1,1,254,126),'mint','teal');
  rackJar(casework,rinse,foot,soap(257,1,254,126),'paper','sand');
 }
 loneSock(casework,card);
}

function fold({polygon,rect},i,row,base){
 const a=base+.072*i,l=-.505-.015*(i===1)+.007*row,r=-.026-.007*(i+row);
 polygon('ink',[[l+.01,a,.391],[r-.006,a,.391],[r,a+.016,.391],[r,a+.055,.391],[r-.012,a+.071,.391],[l+.016,a+.071,.391],[l,a+.061,.391],[l,a+.013,.391]]);
 rect(i===1?'flight':'paper',l+.012,a+.007,r-.007,a+.063,.394);
 rect('sky',l+.017,a+.018,l+.129+.04*row,a+.029,.397);
 rect('lavender',r-.064,a+.008,r-.009,a+.022,.397);
 if(!row&&i===2){
  // The last fold came loose over the edge.
  polygon('ink',[[l+.237,a+.067,.398],[l+.205,a-.041,.415],[l+.303,a-.047,.421],[l+.322,a+.066,.398]]);
  polygon('paper',[[l+.237,a+.063,.402],[l+.21,a-.034,.421],[l+.294,a-.04,.425],[l+.316,a+.063,.403]]);
  rect('teal',l+.235,a-.018,l+.293,a-.009,.429);
 }
}

function loneSock({rect,polygon},card){
 // The crease starts at the ankle, turning the toe towards the
 // visitor. Give the cuff some slack where it hangs from one pin.
 const p=(ink,pts)=>polygon(ink,pts);
 // Collar, heel and toe all lie on one bias. The patch and its
 // darn follow it so the blue wool never breaks through either.
 const knit=(ink,rise,points)=>p(ink,points.map(([u,v])=>[u,v,.401+(u-.64)*.113+(v-1.5)*.05+rise]));
 knit('key',0,[[.641,1.66],[.837,1.633],[.873,1.976],[.692,2.016]]);
 knit('key',0,[[.641,1.66],[.657,1.606],[.847,1.494],
  [.923,1.512],[.964,1.564],[.943,1.624],[.823,1.721]]);
 knit('sky',.002,[[.652,1.664],[.825,1.643],[.86,1.965],[.702,2.001]]);
 knit('sky',.002,[[.655,1.663],[.672,1.616],[.851,1.505],
  [.92,1.528],[.951,1.568],[.926,1.615],[.814,1.705]]);
 knit('ocean',.004,[[.65,1.662],[.669,1.614],[.724,1.582],
  [.749,1.623],[.715,1.675],[.671,1.689]]);
 knit('ocean',.004,[[.851,1.505],[.92,1.528],[.951,1.568],
  [.926,1.615],[.883,1.65],[.813,1.528]]);
 knit('ocean',.005,[[.769,1.714],[.825,1.691],[.828,1.701]]);
 for(let j=0;j<3;j++){
  const x=.688+.017*j,y=1.674-.006*j;
  knit('sand',.009,[[x,y-.011],[x+.005,y-.012],[x+.014,y+.009],[x+.008,y+.013]]);
 }
 for(const y of [1.867,1.926]){
  const l=.699+(y-1.866)*.12,r=l+.132;
  knit('paper',.004,[[l,y],[r,y-.036],[r+.002,y-.008],[l+.003,y+.028]]);
 }
 p('ink',[[.688,1.952,.453],[.727,1.94,.453],[.765,2.016,.452],[.724,2.028,.452]]);
 p('sand',[[.696,1.96,.457],[.722,1.954,.457],[.758,2.011,.455],[.73,2.022,.455]]);
 rect('ink',.719,1.989,.739,2.002,.461);
 // A folded counter slip rests on the enamel, in front of the rail.
 // The cuff has the only peg. Leave daylight between toe and note.
 const base=1.159,tip=1.367,l=.458,r=.958;
 const a=[l,base,.718],b=[r,base,.668],c=[r-.006,tip,.604],d=[l-.006,tip,.654];
 const e=[l-.014,base,.578],f=[r-.014,base,.528];
 polygon('lavender',[[l,1.1605,.719],[r+.029,1.1605,.701],
  [r+.055,1.1605,.557],[l+.012,1.1605,.533]]);
 p('key',[a,d,e]);
 p('key',[c,b,f]);
 p('ocean',[e,d,c,f]);
 polygon(card(),[[...a,0,0],[...b,1,0],[...c,1,1],[...d,0,1]]);
}

function washRoom(g,compact){
 g.fillStyle=paint.mint;g.fillRect(0,0,512,128);
 // A single wash mark at door distance. The pressed rim follows
 // the basin and the bubble pair clears the high point of the wave.
 g.fillStyle=paint.ink;g.fillRect(0,0,116,128);
 g.save();
 if(compact){
  g.translate(58,64);g.scale(1.11,1.19);g.translate(-58,-61);
 }
 g.beginPath();g.lineWidth=8;g.strokeStyle=paint.opal;
 g.moveTo(15,45);g.lineTo(28,105);g.lineTo(88,105);g.lineTo(101,45);
 g.moveTo(20,71);g.quadraticCurveTo(37,53,57,68);g.quadraticCurveTo(76,83,96,67);g.stroke();
 g.lineWidth=5;g.strokeStyle=paint.mint;g.beginPath();g.arc(45,39,11,0,Math.PI*2);g.stroke();
 g.beginPath();g.arc(71,23,6,0,Math.PI*2);g.stroke();
 g.restore();
 g.fillStyle=paint.ink;g.font='900 79px '+fonts.title;g.fillText('LAUNDRY',139,116,355);
 g.font='bold 34px '+fonts.label;g.fillText('RESIDENT SERVICES',143,39,348);
}
function washLabels(g,compact){
 // Store the vertical artwork sideways so the height of the bottle
 // gets the long side of the sheet. The two outside bands turn around
 // the shoulder, leaving the word on the flat.
 for(const i of [0,1]){
  g.save();g.translate((i+1)*256,0);g.rotate(Math.PI*.5);
  g.fillStyle=paint.ink;g.fillRect(0,0,128,256);
  g.fillStyle=i?paint.clay:paint.teal;g.fillRect(3,6,113,243);
  g.fillStyle=i?paint.paper:paint.mint;g.fillRect(16,6,98,243);
  g.fillStyle=paint.lavender;g.fillRect(111,6,14,243);
  g.fillStyle=paint.opal;g.fillRect(22,17,10,51);
  g.save();if(compact)g.translate(0,-15);
  g.fillStyle=paint.ink;g.fillRect(1,85,126,108);
  g.fillStyle=i?paint.key:paint.frost;g.fillRect(1,90,126,98);
  g.fillStyle=i?paint.ochre:paint.ocean;g.fillRect(2,95,124,9);
  g.fillStyle=i?paint.paper:paint.ink;
  // Only x=16 to 112 faces out. Leave a breathing space on
  // both cheeks of the sleeve when the bottle is seen from the side.
  g.textAlign='center';
  g.font='900 53px '+fonts.title;g.fillText(i?'RINSE':'WASH',64,157,75);
  g.fillRect(27,171,43,7);g.fillRect(87,170,13,8);
  g.restore();
  g.fillStyle=paint.ocean;g.fillRect(15,222,13,5);g.fillRect(15,209,9,5);
  g.restore();
 }
}
function pairCard(g){
 g.fillStyle=paint.ink;g.fillRect(0,0,512,128);
 g.fillStyle=paint.opal;g.fillRect(9,7,494,114);
 g.translate(43,17);g.transform(1,.025,-.16,.97,0,0);
 g.strokeStyle=paint.ink;g.lineWidth=16;
 g.beginPath();
 g.moveTo(12,84);g.lineTo(12,11);g.quadraticCurveTo(109,3,12,54);
 g.moveTo(58,85);g.lineTo(107,12);g.lineTo(126,83);
 g.moveTo(75,59);g.lineTo(116,56);
 g.moveTo(164,81);g.lineTo(176,12);g.moveTo(159,12);g.lineTo(193,12);
 g.moveTo(148,83);g.lineTo(182,82);
 g.moveTo(212,80);g.lineTo(216,10);g.quadraticCurveTo(327,4,222,49);g.lineTo(267,87);
 g.moveTo(305,19);g.bezierCurveTo(347,-6,376,23,337,40);g.lineTo(331,55);
 g.moveTo(329,75);g.lineTo(329,81);g.stroke();
 g.fillStyle=paint.clay;g.fillRect(369,5,5,81);
 g.fillStyle=paint.ink;g.font='900 58px '+fonts.label;g.fillText('02',389,66,66);
}
