import {paint,fonts} from '../album.js';
import {rackJar} from './service-jars.js';

// The two levels are the existing 1.15 m service shelf. Towels,
// bottles and the marks on their labels keep the rack's set-out.
// Printed sleeves fit the original containers and turn with them.
export function* washShelf(shop,casework,compact){
 const {box,rect}=casework;
 const name=shop.sheet(washRoom),soap=shop.sheet(g=>washLabels(g,compact));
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
  rackJar(casework,wash,foot,soap(1,1,254,126),'mint',j?null:'teal');
  rackJar(casework,rinse,foot,soap(257,1,254,126),'paper',j?null:'sand');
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
 knit('paper',.004,[[.851,1.505],[.92,1.528],[.951,1.568],
  [.926,1.615],[.883,1.65],[.813,1.528]]);
 knit('ink',.005,[[.721,1.729],[.825,1.687],[.83,1.711]]);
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
 // Fold the note over the lower rail. Its left edge sits on the
 // slot in the rail, the free edge bows out over the worktop.
 const note=[[.446,1.183,.447],[.917,1.224,.455],[.898,1.391,.453],[.437,1.35,.447]];
 polygon(card(),note.map(([x,y,z],i)=>[x,y,z,+(i===1||i===2),+(i>1)]));
 p('ink',[[.412,1.239,.454],[.461,1.228,.454],[.466,1.27,.454],[.415,1.28,.454]]);
 rect('sand',.419,1.245,.457,1.264,.46);
}

function washRoom(g){
 g.fillStyle=paint.mint;g.fillRect(0,0,512,128);
 // Name on the long panel, wash room under the wave and cuff
 // emblem. Neither legend shares the bottom edge with the peg.
 g.fillStyle=paint.ink;g.fillRect(0,0,116,128);
 g.beginPath();g.lineWidth=6;g.strokeStyle=paint.opal;
 g.moveTo(18,35);g.lineTo(29,81);g.lineTo(87,81);g.lineTo(98,35);
 g.moveTo(23,52);g.quadraticCurveTo(38,38,56,52);g.quadraticCurveTo(73,66,93,52);g.stroke();
 g.lineWidth=4;g.strokeStyle=paint.mint;g.beginPath();g.arc(52,30,9,0,Math.PI*2);g.stroke();
 g.beginPath();g.arc(74,17,4,0,Math.PI*2);g.stroke();
 g.fillStyle=paint.opal;g.font='bold 22px '+fonts.label;g.fillText('WASH ROOM',8,113,101);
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
  g.font='900 51px '+fonts.title;g.fillText(i?'RINSE':'WASH',20,155,87);
  g.fillRect(21,170,47,7);g.fillRect(91,169,15,8);
  g.restore();
  g.fillStyle=paint.ocean;g.fillRect(15,222,13,5);g.fillRect(15,209,9,5);
  g.restore();
 }
}
function pairCard(g){
 g.fillStyle=paint.ink;g.fillRect(0,0,512,128);
 g.fillStyle=paint.opal;g.fillRect(5,5,502,118);
 g.translate(53,14);g.transform(1,.028,-.16,1,0,0);
 g.strokeStyle=paint.ink;g.lineWidth=7;
 g.beginPath();
 g.moveTo(12,84);g.lineTo(12,11);g.quadraticCurveTo(109,3,12,54);
 g.moveTo(58,85);g.lineTo(107,12);g.lineTo(126,83);
 g.moveTo(75,59);g.lineTo(116,56);
 g.moveTo(149,81);g.lineTo(174,12);g.moveTo(155,12);g.lineTo(193,12);
 g.moveTo(131,83);g.lineTo(172,82);
 g.moveTo(212,80);g.lineTo(216,10);g.quadraticCurveTo(327,4,222,49);g.lineTo(267,87);
 g.moveTo(305,19);g.bezierCurveTo(347,-6,376,23,337,40);g.lineTo(331,55);
 g.moveTo(329,75);g.lineTo(329,81);g.stroke();
 g.fillStyle=paint.clay;g.fillRect(369,5,3,81);
 g.fillStyle=paint.ink;g.font='bold 42px '+fonts.label;g.fillText('02',392,60);
}
