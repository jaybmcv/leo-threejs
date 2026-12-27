import {paint,fonts} from '../album.js';
import {rackJar} from './service-jars.js';
import {mending} from './laundry-line.js';

// The two levels are the existing 1.15 m service shelf. Towels,
// bottles and the marks on their labels keep the rack's set-out.
// Printed sleeves fit the original containers and turn with them.
export function* washShelf(shop,casework,compact){
 const {box,rect}=casework;
 const name=shop.sheet(g=>washRoom(g,compact)),soap=shop.sheet(g=>washLabels(g,compact));
 yield;
 const card=shop.sheet(pairCard);
 const labels=shop.inset(g=>{
  g.save();mending(g);g.restore();
  selvages(g);
 });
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
  pile(casework,labels,j,a);
  const foot=y+.025;
  // The shallow rack has its own stops and no old bottles. Centre
  // its upper pair under the work light, clear of the touch controls.
  const [wash,rinse]=compact ? j?[.068,.227]:[.085,.268] : [.092,.322];
  rackJar(casework,wash,foot,soap(1,1,254,126),'mint','teal');
  rackJar(casework,rinse,foot,soap(257,1,254,126),'paper','sand');
 }
 loneSock(casework,card);
 return labels;
}

// The last 32 rows beneath MENDING hold two selvages. One is
// the broad stripe on the pale towel out on the line. The blue
// towel turns the other way. A short tail tucks under each fold.
function selvages(g){
 for(const panel of [0,1]){
  g.save();g.translate(panel*256,96);
  const cloth=panel?paint.sky:paint.paper;
  g.fillStyle=paint.ink;g.fillRect(0,0,256,32);
  g.fillStyle=cloth;
  g.beginPath();g.moveTo(7,4);g.lineTo(244,4);
  g.quadraticCurveTo(256,6,251,22);g.quadraticCurveTo(249,28,241,28);
  g.lineTo(9,28);g.quadraticCurveTo(1,26,3,17);
  g.lineTo(5,7);g.closePath();g.fill();
  g.fillStyle=panel?paint.ocean:paint.lavender;
  g.beginPath();g.moveTo(12,17);g.lineTo(93,17);
  g.quadraticCurveTo(19,20,23,27);g.lineTo(8,27);g.closePath();g.fill();
  g.lineWidth=2;g.strokeStyle=paint.ink;
  g.beginPath();g.moveTo(8,26);g.quadraticCurveTo(1,18,17,17);
  g.lineTo(panel?54:80,17);g.quadraticCurveTo(24,17,15,14);g.stroke();
  // Weave the stripe through the rounded end, well clear of the cut.
  g.fillStyle=panel?paint.flight:paint.teal;
  const x=panel?175:205;
  g.beginPath();g.moveTo(x,4);g.lineTo(x+13,4);g.quadraticCurveTo(x+18,15,x+10,28);
  g.lineTo(x-3,28);g.quadraticCurveTo(x+5,15,x,4);g.fill();
  g.restore();
 }
}

function pile({polygon,rect},labels,row,base){
 const facing=labels(3,98,250,28),blue=labels(259,98,250,28);
 const back=.121;
 rect('key',-.509,base,-.031,base+.222,back-.002);
 for(let i=0;i<3;i++){
  const a=base+.072*i,l=-.512-.012*(i===1)+.006*row,r=-.018-.005*((i+row)%3);
  const mid=i===1,hand=row?i!==0:i===0;
  const lip=[],edge=[];
  const crest=row?-.32:-.201;
  // Layer the corners on the rail. Each fold bears on its neighbour.
  for(const [x,end,rise] of [[l,1,.014],[l+.029,0,.003],[crest,0,0],
   [r-.023,0,.007],[r,1,.013]]){
   const u=(x-l)/(r-l),y=a+(x===crest?-.006*(i/2):.003*i);
   const z=.398+(mid ? .007 : 0)-(end ? .004 : 0);
   const h=y+(i===2 ? .087 : .075);
   // At either return use the full pitch. Rounding all four
   // corners here would show the wall between the layers.
   const bottom=end&&!i ? y+.004 : Math.min(y,a);
   const top=i===2?h-rise:Math.max(h-rise,a+.074);
   edge.push([x,bottom,z,hand?u:1-u,0],[x,top,z,hand?u:1-u,1]);
   lip.push(edge.at(-1));
  }
  polygon(mid?blue:facing,edge,[0,2,1,1,2,3,2,4,3,3,4,5,4,6,5,5,6,7,6,8,7,7,8,9]);
  for(const j of [0,8]){
   const [x,y,d]=edge[j],t=edge[j+1][1];
   const flap=[[x,y,d,0,0],[x,y,back,1,0],[x,t,back,1,1],[x,t,d,0,1]];
   polygon(mid?blue:facing,j?flap:flap.reverse());
  }
  if(i===2){
   polygon(row?'paper':'flight',[...lip,[r,a+.08,back],[l,a+.08,back]],
    [0,1,6,1,2,6,6,2,5,2,3,5,3,4,5]);
   if(!row){
    // The lower pile has started to come undone.
    polygon('ink',[[l+.231,a+.067,.402],[l+.202,a-.041,.419],[l+.303,a-.047,.425],[l+.322,a+.066,.402]]);
    polygon('paper',[[l+.241,a+.062,.406],[l+.213,a-.034,.425],[l+.294,a-.04,.429],[l+.316,a+.063,.407]]);
    rect('teal',l+.235,a-.018,l+.293,a-.009,.433);
   }
  }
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
 const base=1.159,tip=1.367,l=.412,r=1.022;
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
 g.save();g.translate(38,16);g.transform(.855,.025,-.14,1,0,0);
 g.strokeStyle=paint.ink;g.lineWidth=19;
 g.beginPath();
 g.moveTo(12,84);g.lineTo(12,11);g.quadraticCurveTo(109,3,12,54);
 g.moveTo(58,85);g.lineTo(107,12);g.lineTo(126,83);
 g.moveTo(75,59);g.lineTo(116,56);
 g.moveTo(164,81);g.lineTo(176,12);g.moveTo(159,12);g.lineTo(193,12);
 g.moveTo(148,83);g.lineTo(182,82);
 g.moveTo(212,80);g.lineTo(216,10);g.quadraticCurveTo(327,4,222,49);g.lineTo(267,87);
 g.moveTo(305,19);g.bezierCurveTo(347,-6,376,23,337,40);g.lineTo(331,55);
 g.moveTo(329,75);g.lineTo(329,81);g.stroke();
 g.restore();
 g.fillStyle=paint.clay;g.fillRect(348,21,5,86);
 g.fillStyle=paint.ink;g.font='900 98px '+fonts.title;g.fillText('02',366,101,127);
}
