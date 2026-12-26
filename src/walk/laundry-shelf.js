import {paint,fonts} from '../album.js';

// The two levels are the existing 1.15 m service shelf. Towels,
// bottles and the marks on their labels keep the rack's set-out.
// The bottles use a flat label on a cut, two-tone cylinder.
export function* washShelf(shop,casework){
 const {box,rect}=casework;
 const name=shop.sheet(washRoom),soap=shop.sheet(washLabels);
 yield;
 const card=shop.sheet(pairCard);
 // Stop the two uprights at the underside of the lintel.
 box(-.577,1.155,.577,2.265,.161,.08,'ocean');
 for(const s of [-1,1]){
  const u=.541*s;
  box(u-.028,1.168,u+.028,2.114,.251,.106,'ink','sky');
  rect('flight',u-.018,1.22,u+.014,2.106,.256);
 }
 box(-.926,2.109,.926,2.535,.269,.072,'ink','sky');
 rect(name(),-.902,2.132,.902,2.511,.275);
 rect('ink',-.841,2.126,.842,2.149,.281);
 rect('opal',-.762,2.13,.647,2.147,.285);
 for(let j=0;j<3;j++){
  const y=1.25+j*.40;
  box(-.586,y-.029,.586,y+.024,.437,.095,'ink','ocean','porcelain');
  rect('flight',-.569,y-.012,.569,y+.014,.441);
  if(j===2)continue;
  const a=1.277+j*.40;
  box(-.497,a-.002,-.032,a+.216,.388,.119,'ocean','lavender',j?'paper':'flight');
  for(let i=0;i<3;i++)fold(casework,i,j,a);
  bottle(casework,a,.092,false,j,soap);
  bottle(casework,a,.322,true,j,soap);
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

function bottle({polygon,rect},a,x,light,row,soap){
 const skin=light?'paper':'mint',edge=light?'clay':'teal';
 polygon('lavender',[[x-.056,a,.354],[x+.097,a,.394],[x+.106,a,.235],[x-.062,a,.232]]);
 const section=(k,u,v,y,h,d,e)=>polygon(k,[
  [x+u,a+y,d],[x+v,a+y,e],[x+v,a+h,e],[x+u,a+h,d]
 ]);
 section('ink',-.068,-.046,.005,.213,.258,.316);
 section(edge,-.055,-.032,.012,.207,.318,.331);
 section('ink',.037,.068,.005,.213,.318,.261);
 section('lavender',.026,.055,.012,.207,.331,.322);
 section(skin,-.039,.039,.005,.212,.332,.332);
 rect('ink',x-.043,a+.202,x+.043,a+.268,.316);
 rect(light?'sky':'flight',x-.036,a+.221,x+.03,a+.26,.319);
 rect('ink',x-.068,a+.027,x+.065,a+.115,.335);
 rect(soap(light?257:2,2,252,123),x-.063,a+.031,x+.06,a+.111,.338);
 rect('opal',x-.047,a+.13,x-.031,a+.182,.336);
 // A seal remains on the two spare bottles.
 if(row){
  rect('ink',x-.031,a+.146,x+.014,a+.229,.339);
  rect('sand',x-.025,a+.154,x+.009,a+.22,.341);
 }
}

function loneSock({rect,box,polygon},card){
 box(.54,2.014,.943,2.073,.42,.19,'ink','ocean','sky');
 rect('flight',.571,2.047,.913,2.064,.425);
 // Hold the dry cuff at one corner. Break the contour at the ankle
 // with a higher fold, then turn the toe back into the open air.
 const p=(ink,d,pts)=>polygon(ink,pts.map(([x,y])=>[x,y,d]));
 p('key',.433,[[.649,1.673],[.842,1.638],[.866,1.984],[.675,2.014]]);
 p('key',.433,[[.649,1.673],[.844,1.511],[.972,1.588],[.96,1.645],[.803,1.746]]);
 p('sky',.438,[[.661,1.68],[.83,1.634],[.855,1.977],[.683,2.002]]);
 p('sky',.44,[[.661,1.68],[.847,1.526],[.957,1.597],[.948,1.638],[.792,1.735]]);
 p('ocean',.443,[[.661,1.68],[.723,1.626],[.736,1.738],[.675,1.773]]);
 p('paper',.444,[[.85,1.53],[.953,1.597],[.925,1.64],[.811,1.566]]);
 p('key',.445,[[.704,1.793],[.823,1.753],[.763,1.795]]);
 for(const y of [1.879,1.929])p('paper',.445,[[.678,y],[.851,y-.026],[.852,y+.003],[.68,y+.029]]);
 p('key',.449,[[.666,1.959],[.701,1.944],[.755,2.086],[.718,2.103]]);
 p('sand',.455,[[.672,1.968],[.696,1.957],[.748,2.08],[.723,2.089]]);
 rect('ink',.699,2.007,.719,2.029,.46);
 // A torn-off reminder beside the second washer.
 const note=[[.494,1.263],[.908,1.309],[.892,1.446],[.48,1.4]];
 box(.503,1.288,.588,1.421,.451,.235,'ink','ocean','sky');
 p('lavender',.454,note.map(([x,y])=>[x+.017,y-.015]));
 polygon(card(),note.map(([x,y],i)=>[x,y,.456,+(i===1||i===2),+(i>1)]));
 p('sand',.461,[[.474,1.347],[.495,1.331],[.546,1.398],[.52,1.421]]);
}

function washRoom(g){
 g.fillStyle=paint.mint;g.fillRect(0,0,512,128);
 g.fillStyle=paint.ink;g.fillRect(0,0,113,128);
 // The wash line. The end of its wave returns as a folded cuff.
 g.beginPath();g.lineWidth=6;g.strokeStyle=paint.opal;
 g.moveTo(17,44);g.lineTo(28,93);g.lineTo(85,93);g.lineTo(96,44);
 g.moveTo(22,62);g.quadraticCurveTo(37,48,55,62);g.quadraticCurveTo(72,76,91,62);g.stroke();
 g.lineWidth=5;g.strokeStyle=paint.mint;g.beginPath();g.arc(59,36,9,0,Math.PI*2);g.stroke();
 g.beginPath();g.arc(78,20,4,0,Math.PI*2);g.stroke();
 g.fillStyle=paint.ink;g.font='900 70px '+fonts.title;g.fillText('LAUNDRY',137,78,350);
 g.font='bold 22px '+fonts.label;g.fillText('RESIDENT SERVICES   /   WASH ROOM',139,109,346);
}
function washLabels(g){
 for(const i of [0,1]){
  g.save();g.translate(i*256,0);
  g.fillStyle=i?paint.key:paint.frost;g.fillRect(0,0,256,128);
  g.fillStyle=i?paint.ochre:paint.ocean;g.fillRect(16,13,227,13);
  g.fillStyle=i?paint.paper:paint.ink;
  g.font='900 58px '+fonts.title;g.fillText(i?'RINSE':'WASH',20,83,215);
  g.fillRect(20,102,151,6);g.fillRect(204,99,28,12);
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
