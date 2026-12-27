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
export function* linenCounter(shop,casework){
 const labels=stockMarks(shop.sheet);
 drawers(casework,labels);
 yield;
 const labelsAbove=shop.sheet(heading);
 rail(casework);
 wraps(casework,labels);
 lastTie(casework);
 markingPencil(casework);
 // The tab folds over the shelf lip. The number faces the next
 // visitor even where the cabinet is recessed into the phone wall.
 casework.polygon('sand',[[.237,1.386,.797],[.447,1.386,.797],[.478,1.386,.553],[.268,1.386,.553]]);
 casework.polygon(labels.ticket,[[.216,1.204,.824,0,0],[.426,1.204,.824,1,0],
  [.447,1.386,.797,1,1],[.237,1.386,.797,0,1]]);
 yield;
 highShelf(casework,labelsAbove,shop.sheet(closures));
 return labels;
}

function drawers({rect,box,casing},tabs){
 casing(-1.025,.028,1.025,.104,.886,.2,'key','ink');
 casing(-1.07,.10,1.07,.679,.902,.199,'key','ocean');
 box(-1.07,.678,1.07,.739,.906,.197,'ink','sky','paper');
 rect('flight',-1.041,.704,1.041,.729,.909);
 for(let i=0;i<3;i++)for(let row=0;row<2;row++){
  const x=(i-1)*.70,y=.245+row*.29,low=y-.138;
  const dark=i===1&&!row;
  rect(dark?'ocean':'flight',x-.344,low,x+.344,y+.138,.914);
  rect(dark?'key':'paper',x-.339,low+.018,x+.339,y+.134,.9155);
  const grip=y+.066;
  rect('ink',x-.12,y+.03,x+.12,y+.08,.921);
  rect('sky',x-.11,grip-.009,x+.11,grip+.009,.943);
  rect('paper',x-.099,grip-.002,x+.099,grip+.008,.945);
  if(row)continue;
  // Assign the three labels to the slots below the original pulls.
  rect('key',x-.31,y-.105,x+.122,y-.011,.923);
  rect(tabs.wide[i],x-.298,y-.097,x+.109,y-.019,.925);
 }
}

// One legend per kind of linen, shared by its drawer and the
// corresponding roll of ties opposite the return. The last column
// on each sheet makes the folding diagram, pocket or loose ticket.
function stockMarks(sheet){
 const plates=linenClasses.map((_,i)=>sheet(g=>tabs(g,i)));
 return {
  wide:plates.map(p=>p(2,2,370,78)),
  thin:plates.map(p=>p(3,84,113,42)),
  drop:plates[0](377,3,132,122),pocket:plates[1](377,3,132,122),
  reminder:plates[1](122,84,247,41),ticket:plates[2](377,3,131,122)
 };
}

function tabs(g,i){
 g.fillStyle=paint.key;g.fillRect(0,0,512,128);
 const {label,face}=linenClasses[i],code='0'+(i+1);
 g.fillStyle=paint.paper;
 g.font='bold 70px '+fonts.label;g.fillText(code,12,67,83);
 g.fillRect(105,14,4,54);
 g.font='900 75px '+fonts.title;g.fillText(label,122,67,231);
 g.fillStyle=paint[face];g.fillRect(13,85,91,40);
 g.fillStyle=paint.ink;g.font='900 40px '+fonts.title;g.fillText(code,34,119,53);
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
 g.fillStyle=paint.ink;g.fillRect(406,26,20,7);g.fillRect(429,26,42,7);
 g.font='900 68px '+fonts.title;g.fillText('03',402,92,84);
 g.fillStyle=paint.teal;g.fillRect(402,98,79,7);
}

function rail({box,rect,casing}){
 for(const x of [-.99,.99]){
  for(const d of [.28,.75]){
   casing(x-.022,.74,x+.022,1.38,d+.024,d-.024,'ink','sky');
  }
  rect('sky',x-.009,.778,x+.021,1.348,.776);
  rect('ink',x-.033,.738,x+.033,.792,.785);
 }
 for(const y of [1.05,1.36]){
  box(-1.04,y-.02,1.04,y+.02,.795,.24,'ink','ocean','flight');
  rect('paper',-1.02,y-.004,1.02,y+.008,.798);
 }
}

function wraps(side,labels){
 const {box,rect,polygon}=side;
 // Keep the shelf visible between stacks. Only pairs on the
 // collection list are banded. The sixth is ready to be tied.
 for(let k=0;k<6;k++){
  const x=(k%3-1)*.70,y=k>=3?1.07:.74;
  box(x-.258,y+.002,x+.244,y+.172,.69,.326,'ink','lavender','paper');
  for(let i=0;i<3;i++){
   const t=y+i*.057,b=t+.004,a=x-(i===1?.252:.238),r=a+.477;
   polygon(i===1?'mint':'paper',[[a,b+.009,.695],[a+.01,b,.695],
    [r,b,.695],[r,b+.05,.695],[a+.014,b+.05,.695],[a,b+.04,.695]]);
   rect(i===1?'ocean':'sky',a+.025,b+.011,r-.027,b+.019,.698);
  }
  if(k===5)continue;
  const t=x+[-.105,.088,-.116,-.04,.127][k],band=linenClasses[k%3];
  box(t-.043,y+.001,t+.043,y+.179,.708,.348,'ocean','ink',band.hem);
  rect(band.strap,t-.037,y+.002,t+.037,y+.178,.711);
  rect(labels.thin[k%3],t-.061,y+.062,t+.061,y+.122,.713);
 }
}

// The last band is still open. A loose end sticks out of the stack,
// turns over the shelf rail and curls back where it was threaded.
function lastTie({polygon}){
 const p=(tone,points)=>polygon(tone,points.map(([u,y,d])=>[u+.57,y,d]));
 p('ocean',[[0,1.254,.38],[0,1.254,.701],[.087,1.254,.704],[.096,1.254,.38]]);
 p('teal',[[.009,1.256,.38],[.009,1.256,.701],[.079,1.256,.704],[.087,1.256,.38]]);
 p('ink',[[-.035,1.073,.811],[.05,1.079,.811],[.087,1.254,.704],[0,1.254,.701]]);
 p('teal',[[-.026,1.073,.814],[.041,1.078,.814],[.079,1.255,.708],[.009,1.255,.706]]);
 p('ink',[[-.028,.9,.825],[.076,.917,.825],[.05,1.079,.811],[-.035,1.073,.811]]);
 p('mint',[[-.019,.912,.827],[.067,.925,.827],[.042,1.08,.814],[-.027,1.074,.814]]);
 p('ocean',[[.015,.935,.828],[.068,.925,.828],[.062,1.013,.825]]);
 p('sand',[[.014,.935,.83],[.06,.929,.83],[.058,.993,.828]]);
}

// A wax pencil left across the corner of the stock ticket. Catch
// the light on one facet, then return the wood to the exposed core.
function markingPencil({polygon}){
 const run=(tone,...p)=>polygon(tone,p.map(([x,y,h])=>[x+.008,h,.556+x*.27+y]));
 run('lavender',[0,.002,1.382],[.264,.004,1.382],[.287,.03,1.382],[.043,.032,1.382]);
 run('key',[.05,.012,1.381],[.284,.012,1.387],[.284,.012,1.413],[.05,.012,1.407]);
 run('ocean',[.284,.012,1.387],[.284,-.012,1.387],[.284,-.012,1.413],[.284,.012,1.413]);
 run('ink',[.05,.012,1.407],[.284,.012,1.413],[.284,-.012,1.413],[.05,-.012,1.407]);
 run('teal',[.055,.013,1.386],[.244,.013,1.391],[.244,.013,1.409],[.055,.013,1.404]);
 run('paper',[.051,.008,1.408],[.24,.008,1.413],[.24,.003,1.413],[.051,.003,1.408]);
 run('sand',[.248,.013,1.39],[.26,.013,1.39],[.26,.013,1.412],[.248,.013,1.412]);
 run('ink',[.001,0,1.385],[.05,.012,1.381],[.05,.012,1.407],[.05,-.012,1.407]);
 run('sand',[.019,.007,1.389],[.051,.013,1.383],[.051,.013,1.408],[.02,.006,1.397]);
 run('porcelain',[.019,0,1.398],[.05,.012,1.408],[.05,-.012,1.408]);
}

function heading(g){
 g.fillStyle=paint.ink;g.fillRect(0,0,512,128);
 g.textAlign='center';
 g.fillStyle=paint.paper;g.font='900 91px '+fonts.title;
 g.fillText('LINEN',321,115,335);
 g.fillStyle=paint.mint;g.font='bold 32px '+fonts.label;
 g.fillText('HOUSEKEEPING',321,35,339);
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

function highShelf(rack,title,film){
 const {box,rect,polygon}=rack;
 const [low,upper,top]=linenShelves;
 const head=top+.035;
 box(-.578,low-.096,.578,top+.16,.155,.055,'key','sky');
 for(const u of [-.54,.54]){
  box(u-.021,low-.097,u+.021,head,.244,.11,'sky','ink');
  rect('paper',u-.016,low-.087,u-.002,head-.013,.249);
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
  rect('paper',-.556,h-.006,.556,h+.012,.436);
  if(j===2)continue;
  const b=h+.028;
  box(-.498,b,-.027,b+.206,.389,.117,'ocean','lavender');
  for(let i=0;i<3;i++){
   const y=b+.068*i;
   rect(i===1?'sky':'paper',-.492,y+.006,-.037,y+.065,.392);
   rect(i===1?'ink':'lavender',-.406,y+.017,-.147,y+.03,.394);
  }
  // Put the button gauges on the same stock as the four supply
  // jars down the corridor. The two-hole button uses the mint lid.
  for(const [i,u] of [.092,.322].entries()){
   const tint=i?'sand':'mint';
   rackJar(rack,u,b,film(132*i+2,2,128,124),tint,j?null:tint);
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
  g.fillStyle=paint.ink;g.fillRect(2,39,124,54);
  g.fillStyle=paint.paper;g.fillRect(27,9,11,23);
  g.fillStyle=paint.paper;
  g.beginPath();g.arc(40,65,i?21:17,0,Math.PI*2);g.fill();
  g.fillStyle=paint.ink;
  for(const x of [32,48]){
   for(const y of (i?[58,72]:[65])){
    g.beginPath();g.arc(x,y,3.5,0,Math.PI*2);g.fill();
   }
  }
  g.fillStyle=paint.paper;
  g.font='900 39px '+fonts.title;g.fillText(i?'16':'10',67,80,41);
  g.restore();
 }
 // The count so far is five and one waiting. Keep the
 // ink off the fold and the paper clip.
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
}

function tally({polygon,rect},film,y){
 // Held between two upper towels at the back. The ticket bends
 // over the seam below it, the bottom edge just off the shelf.
 polygon('ocean',[[-.322,y+.019,.398],[-.055,y+.032,.398],[-.06,y+.177,.397],[-.332,y+.16,.397]]);
 polygon(film(266,2,244,124),[[-.314,y+.028,.413,0,0],[-.06,y+.04,.413,1,0],
  [-.069,y+.17,.399,1,1],[-.323,y+.155,.399,0,1]]);
 rect('ink',-.189,y+.145,-.154,y+.201,.407);
 rect('sky',-.181,y+.153,-.16,y+.197,.41);
}
