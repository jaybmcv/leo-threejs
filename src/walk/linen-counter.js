import {linenHeaderTop,linenShelves,rackJar} from './service-jars.js';
import {fonts,paint} from '../album.js';

// The three ribbon colours match the cartridge numbers. Repeat
// the numbers at the pulls so blue and green need not be distinguished.
export const linenClasses=[
 {label:'SHEETS',strap:'sky',face:'flight',hem:'ocean'},
 {label:'CASES',strap:'sand',face:'sand',hem:'clay'},
 {label:'TOWELS',strap:'teal',face:'mint',hem:'teal'}
];

// Six stock drawers below two open shelves. Cabinet dimensions,
// folded edges and rail centres come from serviceFixtureTemplate.
export function* linenCounter(shop,casework,compact){
 const labels=stockMarks(shop.sheet,compact);
 drawers(casework,labels);
 yield;
 const labelsAbove=shop.sheet(heading);
 const stand=rail(casework,compact);
 wraps(casework,labels,compact);
 hangingTowel(casework);
 markingPencil(stand,compact);
 // A kraft ticket turns over the front of the ledge. Leave a
 // narrow stripe of bare worktop between it and the ferrule.
 stand.polygon('key',[[.237,1.384,.797],[.431,1.384,.797],[.462,1.384,.553],[.268,1.384,.553]]);
 stand.polygon('sand',[[.244,1.386,.797],[.424,1.386,.797],[.453,1.386,.562],[.274,1.386,.562]]);
 stand.polygon('paper',[[.264,1.388,.738],[.415,1.388,.738],[.429,1.388,.607],[.281,1.388,.607]]);
 stand.polygon('teal',[[.273,1.390,.706],[.346,1.390,.706],[.349,1.390,.685],[.276,1.390,.685]]);
 casework.polygon(labels.ticket,[[.247,1.214,.838,0,0],[.413,1.214,.838,1,0],
  [.431,1.386,.797,1,1],[.237,1.386,.797,0,1]]);
 yield;
 highShelf(casework,labelsAbove,shop.sheet(closures),labels,compact);
 return labels;
}

function drawers({rect,polygon,casing},tabs){
 casing(-1.025,.028,1.025,.104,.886,.2,'key','ink');
 // The shelf sits on the drawer case. Return both to the same
 // faces so the hidden underside can back the threshold instead.
 casing(-1.07,.10,1.07,.678,.906,.197,'key','ocean');
 casing(-1.07,.678,1.07,.739,.906,.197,'ink','sky');
 polygon('paper',[[-1.07,.739,.906],[1.07,.739,.906],[1.07,.739,.197],[-1.07,.739,.197]]);
 rect('flight',-1.041,.704,1.041,.729,.909);
 for(let i=0;i<3;i++)for(let row=0;row<2;row++){
  const x=(i-1)*.70,y=.245+row*.29,low=y-.138;
  const dark=i===1&&!row;
  rect(dark?'ocean':'flight',x-.344,low,x+.344,y+.138,.914);
  // The original lower-drawer tags project to .55+.365+.003.
  // Seat the enamel clear of their front edge, behind the grip.
  rect(dark?'key':'paper',x-.339,low+.018,x+.339,y+.134,row?.9155:.919);
  const grip=y+.066;
  rect('ink',x-.12,y+.03,x+.12,y+.08,.921);
  rect('sky',x-.11,grip-.009,x+.11,grip+.009,.943);
  rect('paper',x-.099,grip-.002,x+.099,grip+.008,.945);
  // The upper drawer repeats the bundle number. The lower
  // one carries the name, with room for fingers under the pull.
  if(row)rect(tabs.number[i],x-.124,y-.114,x+.124,y+.01,.923);
  else rect(tabs.wide[i],x-.297,y-.107,x+.297,y+.002,.925);
 }
}

// One legend per kind of linen, shared by its drawer and the
// corresponding roll of ties opposite the return. The last column
// on each sheet makes the folding diagram, pocket or loose ticket.
// The dark centre drawer and the printed backing share one ink.
// Keep a full gutter around CASES so coarser samples cannot borrow
// gold from 02, paper from the pocket, or the reminder below.
const casesCell=[144,2,192,54];
function stockMarks(sheet,compact){
 const plates=linenClasses.map((_,i)=>sheet(g=>tabs(g,i)));
 return {
  folds:[plates[0],plates[2]].map(p=>({
   edge:p(122,85,248,42),
   // The phone fitting keeps 8.5% of the depth. Keep the three
   // fold edges but drop the tuck that would occupy a fraction
   // of a pixel at the side of the shallow press.
   end:compact?p(37,84,5,42):p(3,84,63,42),
   short:compact?p(94,84,4,42):p(71,84,44,42)
  })),
  lid:plates[1](6,85,108,40),
  wide:plates.map((p,i)=>i===1?p(...casesCell):p(122,2,250,78)),
  number:plates.map(p=>p(2,2,120,78)),
  drop:plates[0](377,3,132,122),pocket:plates[1](377,3,132,122),
  reminder:plates[1](122,84,247,41),ticket:plates[2](377,3,131,122)
 };
}

function tabs(g,i){
 g.fillStyle=paint.key;g.fillRect(0,0,512,128);
 const {label,face}=linenClasses[i],code='0'+(i+1);
 // The bands use the first 120 pixels of their drawer plate.
 // Both faces show the same stock colour and the same number.
 g.fillStyle=paint[face];g.fillRect(8,6,108,70);
 g.fillStyle=paint.ink;g.font='900 73px '+fonts.title;
 g.textAlign='center';g.fillText(code,62,67,84);
 g.fillStyle=paint.paper;g.font='900 82px '+fonts.title;
 g.save();
 if(i===1){
  const [x,y,w,h]=casesCell;
  g.translate(x,y);g.scale(w/250,h/78);g.translate(-122,-2);
 }
 g.fillText(label,247,69,224);
 g.restore();g.textAlign='start';
 if(i!==1){
  printFold(g,i===0?'paper':'mint');
  // Match the widths to the amount of return seen on each shelf.
  // Copying the wide swatch onto an almost end-on stack selected
  // a blurred mip across all three folds.
  printEnds(g,i===2,3,63);
  printEnds(g,i===2,71,44);
 }
 if(i===0){
  g.fillStyle=paint.ocean;g.fillRect(375,0,137,128);
  g.lineWidth=8;g.strokeStyle=paint.paper;
  for(let j=0;j<2;j++){
   const y=14+j*26;
   g.beginPath();g.moveTo(475,y);g.lineTo(407,y);
   g.bezierCurveTo(389,y,389,y+18,407,y+18);g.lineTo(485,y+18);g.stroke();
  }
  g.fillStyle=paint.paper;
  g.beginPath();g.moveTo(405,78);g.lineTo(475,78);g.lineTo(440,110);g.fill();
  return;
 }
 if(i===1){
  // A pressed rim and two gripping flutes under the dark shelf.
  // Both cap seals fit between the flutes.
  g.fillStyle=paint.sky;g.fillRect(9,87,102,36);
  g.fillStyle=paint.flight;g.fillRect(10,87,100,5);
  g.fillStyle=paint.ocean;g.fillRect(11,117,98,6);
  for(const x of [16,93])g.fillRect(x,96,11,17);
  g.fillStyle=paint.paper;g.fillRect(375,0,137,128);g.fillRect(119,82,254,46);
  g.strokeStyle=paint.walnut;g.lineWidth=8;
  g.beginPath();g.moveTo(410,27);g.lineTo(410,84);g.lineTo(443,100);
  g.lineTo(476,84);g.lineTo(476,27);g.closePath();g.stroke();
  g.fillStyle=paint.walnut;g.fillRect(425,43,36,8);g.fillRect(438,66,10,9);
  g.font='900 41px '+fonts.title;g.textAlign='center';g.fillText('POCKETS?',246,120,226);
  return;
 }
 g.fillStyle=paint.sand;g.fillRect(379,5,128,120);
 g.fillStyle=paint.ink;g.fillRect(388,9,111,106);
 g.fillStyle=paint.paper;g.fillRect(392,13,103,98);
 // The clip ends above the number. Only the intact rule below
 // 03 is printed, nothing under the two jaws.
 g.fillStyle=paint.ink;g.font='900 66px '+fonts.title;
 g.textAlign='center';g.fillText('03',443,91,86);
 g.fillStyle=paint.teal;g.fillRect(402,98,79,7);
 // The two punched leaves of a ticket clip straddle the fold.
 g.fillStyle=paint.key;g.fillRect(419,0,49,27);
 g.fillStyle=paint.sky;g.fillRect(423,7,41,15);
 g.fillStyle=paint.paper;g.fillRect(431,10,25,5);
}

function rail({box,rect,casing,polygon},compact){
 // Rebate the two rear standards into one folded back. Its face
 // lines up with the old uprights and stops 22 mm short of the
 // linen. Keep both blue returns at the side walls.
 casing(-1.012,.74,1.012,1.38,.304,.256,'ocean','sky');
 for(const x of [-.99,.99]){
  casing(x-.022,.74,x+.022,1.38,.774,.726,'ink','sky');
  rect('sky',x-.009,.778,x+.021,1.348,.776);
  rect('ink',x-.033,.738,x+.033,.792,.785);
 }
 box(-1.04,1.03,1.04,1.07,.795,.24,'ink','ocean','flight');
 rect('paper',-1.02,1.046,1.02,1.058,.798);
 // The mobile bay is a wall rack. Angle the writing face like
 // a ticket desk. Carry the ticket and pencil on the same face.
 const slope=compact?.14:0;
 const above=points=>points.map(([x,y,d])=>[x,y+slope*Math.max(0,.795-d),d]);
 const base=1.318,front=.795,rear=.24;
 const rise=above([[-1.04,1.38,front],[1.04,1.38,front],
  [1.04,1.38,rear],[-1.04,1.38,rear]]);
 const bottom=rise.map(([x,,d])=>[x,base,d]);
 polygon('flight',rise);
 polygon('ink',bottom.slice().reverse());
 for(const [a,b] of [[0,1],[1,2],[3,0]])
  polygon(a===0?'ink':'ocean',[bottom[a],bottom[b],rise[b],rise[a]]);
 rect('paper',-1.02,1.354,1.02,1.368,.798);
 return {polygon:(tone,points,tris)=>polygon(tone,above(points),tris)};
}

// The cabinet faces the same way on all ten decks. The left end
// carries the light and the right fold turns into shade. Keep the
// middle mint layer in register with the face as it turns the corner.
function printEnds(g,shade,x,w){
 g.save();g.translate(x,84);g.scale(w/113,1);
 for(let j=0;j<3;j++){
  const y=j*14,edge=j===1?2:1;
  g.fillStyle=j===1?paint.mint:paint.paper;
  g.beginPath();
  g.moveTo(edge,y+1);g.lineTo(110,y+1);
  g.quadraticCurveTo(115,y+9,108,y+12);
  g.lineTo(edge,y+12);g.closePath();g.fill();
  g.fillStyle=j===1?paint.teal:paint.lavender;
  g.beginPath();g.moveTo(edge,y+11);
  g.quadraticCurveTo(shade?22:91,y+11,111,y+(shade?4:9));
  g.lineTo(109,y+12);g.lineTo(edge,y+12);g.fill();
  g.fillStyle=paint.ocean;
  g.beginPath();g.moveTo(edge,y+4);
  g.quadraticCurveTo(15,y+8,j===1?53:34,y+6);
  g.lineTo(edge,y+7);g.fill();
 }
 g.restore();
}

// The two spare strips on the drawer sheets carry one white and
// one green fold. The rounded end doubles back into the open end.
function printFold(g,tint){
 g.save();g.translate(121,84);
 g.fillStyle=paint.ink;g.fillRect(0,0,250,44);
 g.fillStyle=paint[tint];
 g.beginPath();
 g.moveTo(22,4);g.lineTo(239,4);g.quadraticCurveTo(249,7,244,20);
 g.quadraticCurveTo(248,38,229,38);g.lineTo(20,39);
 g.bezierCurveTo(-2,38,2,5,22,4);
 g.fill();
 g.fillStyle=tint==='mint'?paint.teal:paint.lavender;
 g.beginPath();g.moveTo(115,39);
 g.bezierCurveTo(214,36,233,34,244,23);
 g.quadraticCurveTo(248,38,229,38);g.fill();
 g.fillStyle=paint.ocean;
 g.beginPath();g.moveTo(246,16);
 g.quadraticCurveTo(221,23,152,15);
 g.quadraticCurveTo(180,24,246,21);g.fill();
 g.fillStyle=paint.opal;
 g.beginPath();g.moveTo(10,17);
 g.quadraticCurveTo(12,4,92,8);
 g.quadraticCurveTo(38,10,10,17);g.fill();
 g.restore();
}

// The cloth rises either side of the strap. The top surface shares
// the undulation, including the dip under the ticket on the wall.
const fold=[0,2,1,1,2,3, 2,4,3,3,4,5, 4,6,5,5,6,7, 6,8,7,7,8,9];
function towels({rect,polygon},folds,left,y,front,back,w,pitch,waist,hand,cap='paper'){
 const top=y+3*pitch;
 const l=left+.007,r=left+w-.007,h=y+.003,t=top-.003,d=front-.006;
 rect('key',l,h,r,t,d);
 for(const [side,x,a,b] of [[0,l,back,d],[1,r,d,back]])
  polygon(front-back<.3?folds[side].short:folds[side].end,[[x,h,a,0,0],[x,h,b,1,0],[x,t,b,1,1],[x,t,a,0,1]]);
 for(let i=0;i<3;i++){
  const open=i===1?-hand:hand;
  const a=left+(open===1?.003:0),b=left+w-(i===0?.008:0);
  const lip=[],face=[];
  for(const [x,r] of [[a,.016],[a+.022,0],[waist,0],[b-.018,0],[b,.012]]){
   const s=(x-a)/(b-a);
   const fullness=Math.min(1,Math.abs(x-waist)*5);
   const h=y+i*(pitch+fullness*.007);
   const z=front-(i===1?.003:0);
   face.push([x,h+r,z,s,0],[x,h+pitch+fullness*(i===2?.017:.007)-r,z,s,1]);
   if(i===2)lip.push(face.at(-1));
  }
  polygon(folds[i%2].edge,face,fold);
  if(i===2)polygon(cap,[...lip,[b,top-.003,back],[a,top-.003,back]],[0,1,6,1,2,6,6,2,5,2,3,5,3,4,5]);
 }
}

function wraps(side,labels,compact){
 const {casing,rect,polygon}=side;
 // Keep the shelf visible between stacks. Only pairs on the
 // collection list are banded. The sixth is ready to be tied.
 for(let k=0;k<6;k++){
  const x=(k%3-1)*.70,y=k>=3?1.07:.74;
  const t=x+[-.105,.088,-.171,-.04,.127,-.086][k],band=linenClasses[k%3];
  // The shallow top folds straight down behind the strap on phones.
  // Give that narrow return the same ink as the inside of the press.
  towels(side,labels.folds,x-.263,y,.7,.326,.51,.057,t,k%2?-1:1,compact?'key':'paper');
  if(k===5)continue;
  // The strap meets the shelf. Only its sides and top are visible.
  casing(t-.043,y,t+.043,y+.179,.708,.348,'ocean','ink');
  polygon(band.hem,[[t-.043,y+.179,.708],[t+.043,y+.179,.708],
   [t+.043,y+.179,.348],[t-.043,y+.179,.348]]);
  rect(band.strap,t-.037,y+.002,t+.037,y+.178,.711);
  rect(labels.number[k%3],t-.061,y+.062,t+.061,y+.122,.713);
 }
}

// The top edge of the bar carries the centre of a folded towel.
// The short end rests behind the bar. Only the other end hangs past
// the shelf lip. Leave the steel visible either side of the turn.
function hangingTowel({polygon,rect}){
 const bar=[[.526,1.13],[.966,1.13],[.966,1.321],[.932,1.321],
  [.932,1.178],[.56,1.178],[.56,1.321],[.526,1.321]];
 polygon('key',bar.map(([x,y])=>[x,y,y>1.2?.77:.822]),
  [0,1,4,0,4,5,1,2,3,1,3,4,0,5,6,0,6,7]);
 rect('sky',.533,1.138,.96,1.167,.825);
 rect('opal',.539,1.155,.951,1.163,.828);
 // The back of the fold rests against the bar. Wrap the top within
 // 7 mm of the square tube and ease the front into two slack flutes.
 const turn=[
  [.615,1.094,.796],[.869,1.103,.796],
  [.615,1.175,.807],[.869,1.175,.807],
  [.615,1.185,.822],[.869,1.185,.822],
  [.615,1.181,.836],[.869,1.181,.836],
  [.615,1.167,.845],[.869,1.167,.845]
 ];
 // Lay out a rounded corner at each end of the hem. The two long
 // sides draw in at the level of the shelf. Keep one continuous
 // ink edge from the back of the turn to the lowest corner.
 const cut=[
  [.627,.961,.846],[.643,.95,.855],[.678,.955,.865],[.717,.949,.871],
  [.749,.938,.848],[.785,.925,.872],[.82,.929,.887],[.851,.954,.882]
 ];
 const hem=[
  [.635,.965,.85],[.678,.963,.865],[.717,.957,.871],
  [.749,.946,.848],[.785,.933,.872],[.843,.958,.882]
 ];
 const lip=[[.622,1.181,.836],[.862,1.181,.836],[.622,1.167,.845],[.862,1.167,.845]];
 const side=[[.647,1.053,.855],[.654,1.053,.855],[.847,1.066,.864],[.84,1.066,.864]];
 const rim=turn.concat(lip,side,cut,hem);
 const l=turn.length,m=l+lip.length,start=m+side.length,finish=start+cut.length;
 const line=fold.slice(0,18);
 function band(a,b,c,d){line.push(a,c,b,b,c,d);}
 // Outside, inside, and the same pair one step along the contour.
 band(6,l,8,l+2);
 band(8,l+2,m,m+1);
 band(m,m+1,start,finish);
 line.push(start,start+1,finish);
 for(let j=0;j<4;j++)band(start+1+j,finish+j,start+2+j,finish+j+1);
 line.push(start+5,start+6,finish+4);
 band(start+6,finish+4,start+7,finish+5);
 band(start+7,finish+5,m+2,m+3);
 band(m+2,m+3,9,l+3);
 band(9,l+3,7,l+1);
 polygon('key',rim,line);
 polygon('opal',lip,fold.slice(0,6));
 // Set the woven band into the surface. Every change of colour
 // follows the same set of folds with shared edges at each join.
 const pins=[side[1],[.684,1.074,.854],[.709,1.079,.857],[.735,1.079,.845],[.763,1.084,.857],side[3]];
 function row(t){
  return hem.map((point,i)=>point.map((v,k)=>v+t*(pins[i][k]-v)));
 }
 function join(colour,low,high){
  const points=[],seams=[];
  for(let i=0;i<low.length;i++){
   const a=points.length;
   if(i)seams.push(a-2,a,a-1,a-1,a,a+1);
   points.push(low[i],high[i]);
  }
  polygon(colour,points,seams);
 }
 const low=row(.16),high=row(.29);
 join('mint',hem,low);
 join('ocean',low,high);
 const tuck=[.733,1.167,.845];
 polygon('mint',[tuck,lip[2],side[1],...high.slice(0,4)]);
 polygon('teal',[tuck,high[3],high[4]]);
 polygon('mint',[tuck,...high.slice(4),side[3],lip[3]]);
}

// A wax pencil within reach of the ticket. Catch
// the light on one facet, then return the wood to the exposed core.
function markingPencil({polygon},compact){
 const run=(tone,...p)=>polygon(tone,p.map(([x,y,h])=>[x-.104,h,.556+x*.27+y]));
 run('lavender',[0,.002,1.382],[.264,.004,1.382],[.287,.03,1.382],[.043,.032,1.382]);
 run('key',[.05,.012,1.381],[.284,.012,1.387],[.284,.012,1.413],[.05,.012,1.407]);
 run('ocean',[.284,.012,1.387],[.284,-.012,1.387],[.284,-.012,1.413],[.284,.012,1.413]);
 run('ink',[.05,.012,1.407],[.284,.012,1.413],[.284,-.012,1.413],[.05,-.012,1.407]);
 run('teal',[.055,.013,1.386],[.244,.013,1.391],[.244,.013,1.409],[.055,.013,1.404]);
 run('paper',[.051,.008,1.408],[.24,.008,1.413],[.24,.003,1.413],[.051,.003,1.408]);
 if(compact){
  // A short crimp in polished steel. No broad band across the paint.
  polygon('ink',[[.139,1.38,.644],[.161,1.38,.65],[.161,1.415,.642],
   [.139,1.415,.636],[.139,1.415,.602],[.161,1.415,.608]],
  [0,1,2,0,2,3,3,2,5,3,5,4]);
  polygon('flight',[[.145,1.387,.646],[.155,1.387,.649],
   [.155,1.411,.645],[.145,1.411,.642]]);
 }else run('sand',[.248,.013,1.39],[.26,.013,1.39],[.26,.013,1.412],[.248,.013,1.412]);
 run('ink',[.001,0,1.385],[.05,.012,1.381],[.05,.012,1.407],[.05,-.012,1.407]);
 run('sand',[.019,.007,1.389],[.051,.013,1.383],[.051,.013,1.408],[.02,.006,1.397]);
 run('porcelain',[.019,0,1.398],[.05,.012,1.408],[.05,-.012,1.408]);
}

function heading(g){
 g.fillStyle=paint.ink;g.fillRect(0,0,512,128);
 g.textAlign='center';
 // The room name is the wide line. Keep the department on a
 // shorter line with almost the same cap height as before.
 g.save();g.translate(321,0);g.scale(1.22,1);
 g.fillStyle=paint.paper;g.font='900 92px '+fonts.title;
 g.fillText('LINEN',0,116,281);
 g.restore();
 g.fillStyle=paint.mint;g.font='900 42px '+fonts.title;
 g.fillText('HOUSEKEEPING',321,38,286);
 // A pile with one open fold, in section.
 g.fillStyle=paint.mint;g.fillRect(3,3,132,122);
 g.beginPath();g.strokeStyle=paint.ink;g.lineWidth=7;
 for(let j=0;j<3;j++){
  const y=20+j*21,l=j===1?41:29;
  g.moveTo(l+50,y+13);g.lineTo(l,y+13);
  g.bezierCurveTo(l-12,y+13,l-12,y-5,l,y-5);g.lineTo(l+65,y-5);
 }
 g.stroke();
 g.fillStyle=paint.ink;g.font='bold 26px '+fonts.label;g.fillText('SERVICE',68,112,116);
}

function highShelf(rack,title,film,{folds,lid},compact){
 const {box,casing,rect,polygon}=rack;
 const [low,upper,top]=linenShelves;
 const head=top+.035,foot=compact?low-.04:low-.097;
 box(-.578,low-.096,.578,top+.16,.155,.055,'key','sky');
 for(const u of [-.54,.54]){
  // The top meets the header's underside flush. Close only
  // the exposed foot, never two coplanar faces at the head.
  const a=u-.021,b=u+.021;
  casing(a,foot,b,head,.244,.11,'sky','ink');
  polygon('ink',[[a,foot,.11],[b,foot,.11],[b,foot,.244],[a,foot,.244]]);
  rect('paper',u-.016,foot+.01,u-.002,head-.013,.249);
 }
 // The uprights meet the header from below. Only the plate
 // projects over the pressed cheeks, clear of the jar lids.
 box(-.91,head,.91,linenHeaderTop,.245,.063,'ocean','ink','sky');
 for(const sign of [-1,1]){
  const lip=[[.56,head-.204,.224],[.851,head+.001,.224],[.56,head+.001,.224]];
  polygon('ink',(sign===1?lip:lip.reverse()).map(([x,y,d])=>[x*sign,y,d]));
 }
 rect(title(),-.899,head+.061,.901,head+.552,.249);
 rect('ink',-.804,head+.004,.81,head+.045,.25);
 rect('opal',-.681,head+.015,.662,head+.035,.254);
 for(const [j,h] of linenShelves.entries()){
  box(-.58,h-.023,.58,h+.024,.434,.097,'ocean','ink','flight');
  if(j===1)rect(film(266,92,244,34),.002,h-.023,.421,h+.024,.437);
  else rect('paper',-.556,h-.006,.556,h+.012,.436);
  if(j===2)continue;
  const b=h+.028;
  // In the shadow of the shelf the return is dark. A paper underside
  // peeks out at grazing angles on the double-sided shallow rack.
  towels(rack,folds,-.51,b,.393,.117,.49,.068,-.29,j?-1:1,'ink');
  // Put the button gauges on the same stock as the four supply
  // jars down the corridor. The two-hole button uses the mint lid.
  for(const [i,u] of [.092,.322].entries()){
   const tint=i?'sand':'mint';
   rackJar(rack,u,b,film(132*i+2,2,128,124),tint,j?null:tint,lid);
  }
 }
 tally(rack,film,upper);
}

function closures(g){
 // Diameter gauges on spare button jars. The two-hole and
 // four-hole fastenings are legible without colour.
 for(let i=0;i<2;i++){
  g.save();g.translate(132*(i+1),0);g.rotate(Math.PI*.5);
  g.fillStyle=i?paint.clay:paint.teal;g.fillRect(0,0,128,132);
  g.fillStyle=i?paint.sand:paint.mint;g.fillRect(3,3,122,125);
  g.fillStyle=paint.lavender;g.fillRect(110,4,15,124);
  // The straight part of the rolled sleeve is 96 by 222 mm.
  // Let the spare fastening stay round on the face of the bottle.
  g.fillStyle=paint.opal;g.fillRect(20,10,7,30);
  g.save();g.translate(64,40);g.scale(1.75,1);
  g.fillStyle=paint.paper;
  g.beginPath();g.arc(0,0,i?22:18,0,Math.PI*2);g.fill();
  g.strokeStyle=paint.ink;g.lineWidth=3;g.stroke();
  g.strokeStyle=i?paint.clay:paint.teal;g.lineWidth=1.6;
  g.beginPath();g.arc(0,0,i?18:14.5,0,Math.PI*2);g.stroke();
  g.fillStyle=paint.ink;
  for(const x of [-7,7]){
   for(const y of (i?[-7,7]:[0])){
    g.beginPath();g.arc(x,y,4.5,0,Math.PI*2);g.fill();
   }
  }
  g.restore();
  g.fillStyle=paint.ink;
  g.textAlign='center';g.font='900 48px '+fonts.title;g.fillText(i?'16':'10',64,105,66);
  g.restore();
 }
 // A 47 mm legend fits the shelf beneath the two sizes.
 g.fillStyle=paint.ink;g.fillRect(264,89,248,39);
 g.fillStyle=paint.paper;g.textAlign='center';g.font='900 35px '+fonts.title;
 g.fillText('BUTTONS',388,121,222);
 // The count so far is five and one waiting. Keep the
 // ink off the fold and the paper clip.
 g.save();g.scale(1,.69);
 g.fillStyle=paint.sand;g.fillRect(264,0,248,128);
 g.fillStyle=paint.chalk;g.fillRect(271,6,234,115);
 g.strokeStyle=paint.ocean;g.lineWidth=8;
 g.beginPath();
 for(let j=0;j<4;j++){
  const t=305+j*22;
  g.moveTo(t,33+(j%2)*7);g.lineTo(t-11+j,92+(j%3)*4);
 }
 g.moveTo(284,79);g.lineTo(381,48);
 g.moveTo(409,68);g.lineTo(461,62);
 g.moveTo(442,37);g.lineTo(431,90);
 g.moveTo(467,51);g.lineTo(483,40);g.lineTo(480,87);g.stroke();
 g.restore();
}

function tally({polygon,rect},film,y){
 // Held between two upper towels at the back. The ticket bends
 // over the seam below it, the bottom edge just off the shelf.
 polygon('ocean',[[-.322,y+.019,.398],[-.055,y+.032,.398],[-.06,y+.177,.397],[-.332,y+.16,.397]]);
 polygon(film(266,2,244,84),[[-.314,y+.028,.413,0,0],[-.06,y+.04,.413,1,0],
  [-.069,y+.17,.399,1,1],[-.323,y+.155,.399,0,1]]);
 rect('ink',-.189,y+.145,-.154,y+.201,.407);
 rect('sky',-.181,y+.153,-.16,y+.197,.41);
}
