import {fonts,paint} from '../album.js';
import {rackJar} from './service-jars.js';
import {wingLamp} from './service-light.js';

// The two ships have different alcoves. The desktop passage has taken
// a strip from the side facing the stair and moved the door with it.
// Never run a shared lining across a new return or a different opening.
export function fitsWing({door,polygon},length,span,centre,compact){
 const close=(a,b)=>Math.abs(a-b)<.001;
 const offset=Math.abs(door.center[2]-centre);
 return close(length,compact?6.8:5.31)&&close(span,compact?6:4.51)&&
  close(offset,compact?0:.43247)&&close(door.width,compact?2.26667:1.64161)&&
  polygon.length===4&&polygon.every(([x,z])=>close(Math.abs(z-centre),span/2)&&
   (close(x,door.center[0])||close(x,door.center[0]-length)));
}

// Three packs on a trolley shelf. A bottle, a tray and a drawer use
// the same number. A request to refill the middle bottle is clipped
// to the edge of the shelf above it.
const kits=[
 {label:'GLASS',flag:'mint',cap:'sky'},
 {label:'BASIN',flag:'flight',cap:'teal'},
 {label:'DECK',flag:'sand',cap:'clay'}
];

export function* wingHousekeeping(shop,bench,compact){
 const names=shop.sheet(destinations),orders=shop.sheet(order);
 base(bench,names);
 yield;
 const title=shop.sheet(heading),rolls=shop.sheet(supply);
 rack(bench,title,rolls);
 yield;
 shelf(bench,compact);
 packs(bench,names,orders);
 looseEnd(bench,orders,rolls,compact);
 blade(shop,bench,compact);
}

// All the trays and shelves need a lip, an underside and a cheek at
// either end. Share each row's four front corners with its returns.
function wrap({pressing},ink,l,b,r,t,d,rear){
 pressing(ink,[[l,b,d],[r,b,d],[r,t,d],[l,t,d]],rear);
}

// The folded lip, both ends and the underside are one pressing.
// Stop at the turn so the working surface has only one face.
function worktop({polygon},finish,w,b,t,d,r){
 polygon('ink',[[-w,b,d],[w,b,d],[w,t,d],[-w,t,d],
   [-w,b,r],[w,b,r],[w,t,r],[-w,t,r]],
  [0,1,2,0,2,3,0,4,5,0,5,1,1,5,6,1,6,2,3,7,4,3,4,0]);
 polygon(finish,[[-w,t,d],[w,t,d],[w,t,r],[-w,t,r]]);
}

function base(bench,names){
 const {rect,casing}=bench;
 casing(-1.025,.026,1.025,.104,.886,.2,'key','ink');
 casing(-1.071,.098,1.071,.822,.901,.199,'key','ocean');
 worktop(bench,'flight',1.074,.82,.879,.903,.194);
 rect('flight',-1.052,.849,1.052,.871,.906);
 for(let i=0;i<3;i++){
  const u=(i-1)*.70;
  for(const y of [.28,.64]){
   const dark=i===1&&y<.4;
   rect(dark?'ocean':'sky',u-.344,y-.172,u+.344,y+.172,.914);
   rect(dark?'key':'paper',u-.337,y-.148,u+.337,y+.167,.916);
   rect('ink',u-.121,y+.028,u+.121,y+.081,.921);
   rect('sky',u-.11,y+.055,u+.11,y+.076,.943);
   rect('paper',u-.101,y+.067,u+.101,y+.076,.946);
  }
  rect(names(2,42*i+2,131,39),u-.309,.169,u-.043,.249,.925);
 }
}

function destinations(g){
 const card=(i,label,flag)=>{
  const y=42*i;
  g.fillStyle=paint.key;g.fillRect(0,y,512,42);
  g.fillStyle=paint[flag];g.fillRect(4,y+4,127,34);
  g.fillStyle=paint.key;g.font='900 32px '+fonts.label;
  g.fillText('0'+(i+1),17,y+32);
  // No divider between the number and its matching slot count.
  for(let j=0;j<=i;j++)g.fillRect(94+15*j-7.5*i,y+11,8,20);
  g.fillStyle=paint.paper;g.font='900 42px '+fonts.title;
  g.fillText(label,148,y+36,161);
 };
 kits.forEach(({label,flag},i)=>card(i,label,flag));
}

// Route header sits over the original Linen service tile and returns
// onto the two steel standards, with the old shelf centres untouched.
function rack(bench,title,rolls){
 const {rect,polygon}=bench;
 wrap(bench,'key',-.579,1.152,.579,2.229,.155,.056);
 for(const x of [-.54,.54]){
  wrap(bench,'sky',x-.02,1.124,x+.02,2.14,.244,.083);
  rect('flight',x-.013,1.145,x+.004,2.078,.247);
 }
 wrap(bench,'ink',-.942,2.084,.942,2.642,.249,.063);
 rect(title(),-.924,2.157,.924,2.624,.255);
 for(const hand of [-1,1]){
  const cheek=[[.55,1.889,.239],[.84,2.085,.239],[.55,2.085,.239]];
  polygon('ocean',(hand===1?cheek:cheek.reverse()).map(([x,h,d])=>[hand*x,h,d]));
  rect('sky',hand*.732-.048,2.097,hand*.732+.048,2.127,.254);
 }
 rect('opal',-.635,2.098,.643,2.125,.254);
 for(let j=0;j<3;j++){
  const y=1.25+.40*j;
  wrap(bench,'ocean',-.578,y-.023,.578,y+.023,.434,.095);
  rect('paper',-.564,y+.003,.564,y+.018,.436);
  if(j===2)continue;
  const b=y+.028;
  wrap(bench,'ocean',-.497,b,-.027,b+.205,.389,.105);
  for(let i=0;i<3;i++){
   const h=b+i*.068;
   rect(i===1?'sky':'paper',-.492,h+.005,-.035,h+.065,.393);
   rect(i===1?'key':'lavender',-.403,h+.016,-.182,h+.026,.396);
  }
  for(let k=0;k<2;k++){
   rackJar(bench,.092+.23*k,b,rolls(128*k+2,2,124,124),k?'paper':'mint',j?'teal':null,null,true);
  }
 }
}

function heading(g){
 g.fillStyle=paint.key;g.fillRect(0,0,512,128);
 g.fillStyle=paint.frost;g.fillRect(4,4,504,120);
 g.fillStyle=paint.ocean;g.fillRect(7,6,498,40);
 g.fillStyle=paint.paper;
 g.textAlign='center';g.font='bold 33px '+fonts.label;
 g.fillText('WING   /   LINEN SERVICE',256,37,393);
 g.fillStyle=paint.key;g.font='900 75px '+fonts.title;
 g.fillText('HOUSEKEEPING',256,110,471);
 for(const x of [26,486]){
  g.fillStyle=paint.teal;g.fillRect(x-10,16,20,19);
  g.fillStyle=paint.frost;g.fillRect(x-6,24,12,4);
 }
}

// Each shelf carries the same pair of jars. Print that pair once
// and use the other half of the sheet for the handwritten line.
function supply(g){
 for(let i=0;i<2;i++){
  g.save();g.translate(128*(i+1),0);g.rotate(Math.PI*.5);
  g.fillStyle=paint.key;g.fillRect(0,0,128,128);
  g.fillStyle=i%2?paint.paper:paint.mint;g.fillRect(4,4,120,120);
  g.fillStyle=paint.lavender;g.fillRect(111,4,13,120);
  g.fillStyle=paint.paper;g.fillRect(32,7,9,18);
  g.fillStyle=paint.ocean;g.fillRect(7,34,107,63);
  g.fillStyle=paint.paper;g.font='900 53px '+fonts.title;
  g.fillText(i%2?'02':'01',30,85,72);
  g.fillStyle=paint.ocean;
  for(let k=0;k<3;k++)g.fillRect(27+k*24,102,12,8);
  g.restore();
 }
 refill(g,true);
}

function shelf(bench,compact){
 const {rect}=bench;
 if(compact){
  // The shallow cart has a closed back. Fold the two rear
  // standards into it. Keep it behind the refill jars and
  // turn a dark return under each tray.
  wrap(bench,'sky',-1.014,.877,1.014,1.517,.171,.131);
  for(const h of [1.169,1.479])rect('ocean',-1.004,h-.021,1.004,h,.179);
 }
 for(const u of [-.99,.99]){
  for(const d of compact?[.774]:[.304,.774]){
   wrap(bench,'ocean',u-.024,.867,u+.024,1.510,d,d-.047);
   wrap(bench,'key',u-.035,.873,u+.035,.929,d+.01,d-.047);
  }
  rect('flight',u-.016,.943,u+.003,1.509,.778);
 }
 for(const h of [1.19,1.50]){
  worktop(bench,'sky',1.044,h-.021,h===1.19?1.208:1.520,.795,.238);
  rect('sky',-1.018,h-.014,1.018,h+.015,.798);
  rect('paper',-.997,h+.002,.997,h+.012,.801);
 }
}

function packs(bench,labels,orders){
 const {rect,polygon}=bench;
 for(let i=0;i<3;i++){
  // The ridge of the lid sits behind the embossed label pocket.
  const x=(i-1)*.61;
  wrap(bench,'key',x-.269,.879,x+.269,1.092,.7,.323);
  rect('ocean',x-.256,.901,x+.256,1.079,.702);
  rect(kits[i].flag,x-.27,1.066,x+.27,1.084,.706);
  // Cover the prepared 12 mm aluminium pull, centred 1.005 m
  // above the floor. Keep a separate strip of steel above the name.
  rect('ink',x-.086,.99,x+.086,1.054,.707);
  rect('sky',x-.061,.997,x+.061,1.021,.713);
  rect('flight',x-.053,1.013,x+.053,1.022,.715);
  rect(labels(2,42*i+2,321,39),x-.254,.889,x+.254,.985,.707);
  // Three squared bottles and their existing short necks. The dip
  // in the second gauge belongs to the refill ticket above.
  const u=[-.84,-.64,-.43][i];
  const profile=[[-.062,1.209],[.062,1.209],[.063,1.384],[.044,1.404],[-.044,1.404],[-.063,1.384]];
  bench.pressing('ink',profile.map(([x,h])=>[x+u,h,.582]),.462);
  rect(orders(90*i+3,3,84,122),u-.056,1.215,u+.056,1.389,.585);
  wrap(bench,'ink',u-.03,1.401,u+.03,1.441,.553,.489);
  rect(kits[i].cap,u-.022,1.417,u+.021,1.437,.556);
 }
 for(const x of [.12,.69]){
  // The edge of the folded pair turns just behind the top of the bin.
  wrap(bench,'ocean',x-.218,1.208,x+.218,1.35,.677,.332);
  rect('teal',x-.21,1.219,x+.21,1.271,.681);
  rect('flight',x-.179,1.23,x+.173,1.238,.684);
  rect('paper',x-.209,1.283,x+.209,1.347,.681);
  rect('lavender',x-.189,1.293,x+.183,1.303,.684);
  polygon('paper',[[x-.209,1.352,.675],[x+.209,1.352,.675],[x+.209,1.352,.344],[x-.209,1.352,.344]]);
 }
}

function order(g){
 kits.forEach(({flag},i)=>{
  const x=90*i;
  g.fillStyle=paint[flag];g.fillRect(x,0,90,128);
  g.fillStyle=paint.sky;g.fillRect(x+74,0,15,128);
  g.fillStyle=paint.paper;g.fillRect(x+11,13,7,26);
  g.fillStyle=paint.key;g.font='900 50px '+fonts.title;
  g.textAlign='center';g.fillText('0'+(i+1),x+43,79,60);
  g.fillStyle=paint.ocean;g.fillRect(x+12,99,61,17);
  g.fillStyle=i===1?paint.sand:paint.frost;
  g.fillRect(x+16,103,i===1?9:51,9);
 });
 refill(g,false);
}

// Write on both halves of a spare label. At the close stop a phone
// fills more than half its width with this slip. Give each line the
// full height of a sheet, with bleed across the unprinted join.
function refill(g,top){
 g.save();
 g.translate(top?258:274,2);
 g.fillStyle=paint.chalk;g.fillRect(-2,-2,top?256:240,128);
 g.scale((top?252:236)/236,2);
 if(!top)g.translate(0,-62);
 function pen(tone,weight,points){
  g.strokeStyle=paint[tone];
  g.beginPath();
  g.lineWidth=weight;
  g.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.stroke();
 }
 if(top){
  const ink=(...a)=>pen('ink',7,a);
  ink(20,53,28,15,46,14,52,21,49,29,37,34,26,34);
  ink(36,34,49,51);
  ink(89,16,67,15,59,53,84,51);
  ink(66,33,83,31);
  ink(99,51,105,15,131,13);
  ink(104,33,124,32);
  ink(146,15,139,50);
  ink(167,12,158,50,179,49);
  ink(198,11,190,48,214,46);
 }else{
  const heavy=(...a)=>pen('ocean',10,a);
  heavy(101,72,87,74,78,87,77,101,85,111,98,109,108,94,110,78,102,72);
  heavy(128,79,139,71,155,71,160,80,148,89,121,109,156,107);
  g.transform(-1,0,0,1,236,0); // The refill point is on the right.
  pen('clay',6,[61,88,21,98]);
  pen('clay',6,[31,80,20,99,40,106]);
 }
 g.restore();
}

// Someone hooked a DECK wipe over the right edge and left
// a note trapped under the clip of the stainless rail.
function looseEnd(bench,orders,rolls,compact){
 const {polygon,rect}=bench;
 // The top wipe has slipped between the folded pair and the third bin.
 // The low corner is free. Pinch the adjacent pleat back just above
 // the steel lip so the colour change continues right round the fold.
 const cut=[
  [.551,1.356,.421],[.56,1.356,.697],[.56,1.322,.805],
  [.512,1.15,.829],[.591,1.135,.837],[.638,1.148,.805],[.706,1.104,.866],[.816,1.163,.811],
  [.827,1.322,.805],[.827,1.356,.697],[.86,1.356,.421]
 ];
 const seam=cut.map(([x,y,d],i)=>[
  x+(i<4?.009:i>6?-.009:0),y+(i>=3&&i<=7?.009:0),d
 ]);
 // Share positions at the boundary, including on the shallow cart.
 function trim(tone,a,b){
  const points=[],faces=[];
  for(let i=0;i<a.length;i++){
   const j=points.length;
   if(i)faces.push(j-2,j,j-1,j-1,j,j+1);
   points.push(a[i],b[i]);
  }
  polygon(tone,points,faces);
 }
 trim('key',cut,seam);
 const edge=seam.slice(3,8);
 const stripe=t=>edge.map(([x,h,d],i)=>{
  const bend=i===0 ? seam[2][0]:i===4 ? seam[8][0]:.695;
  return [x+t*(bend-x),h+t*(1.322-h),d+t*(.805-d)];
 });
 const low=stripe(.113),high=stripe(.167);
 trim(kits[2].flag,edge,low);
 trim('ocean',low,high);
 const ridge=[.675,1.322,.805];
 const body=[...seam.slice(0,3),ridge,...high,...seam.slice(8)];
 polygon(kits[2].flag,body,[
  0,1,10,0,10,11,1,2,3,1,3,10,3,9,10,
  2,4,3,3,4,5,3,5,6,3,7,8,3,8,9
 ]);
 polygon('clay',[ridge,high[2],high[3]]);

 // The paper tilts forward beneath a clip above bin 02. The
 // lower right corner has to clear the 1.52 m work surface.
 // The three-quarter-depth bracket has two punch-outs. Use the
 // centre clip on the shallow case, the refill side on the deeper one.
 const clip=compact?-.045:.143;
 const tag=(a,b,c,d,k,depth)=>{
  const corner=(x,y,v,w)=>[clip+x+y*.0245,1.6635+y*.875-x*.028,depth-.1*y,v,w];
  polygon(k,[corner(a,c,0,0),corner(b,c,1,0),corner(b,d,1,1),corner(a,d,0,1)]);
 };
 tag(-.09,.203,-.141,.022,'ink',.451);
 tag(-.084,.197,-.059,.018,rolls(258,2,252,124),.454);
 tag(-.084,.197,-.136,-.059,orders(274,2,236,124),.454);
 wrap(bench,'key',clip+.026,1.671,clip+.085,1.707,.467,.408);
 rect('orange',clip+.033,1.676,clip+.078,1.703,.47);
 rect('paper',clip+.04,1.693,clip+.068,1.698,.473);
}

// The glass blade is leaning against a clip on the right post.
// Leave the ferrule and rubber touching the worktop, and let the
// handgrip cross the clip. Keep both clients on the same section.
function blade(shop,bench,compact){
 const project=d=>compact ? .05+.085*d:d;
 const depth=(h,b)=>project(.72-(h-1.52)*1.168+b);
 const slope=shop.face((x,h,b)=>[depth(h,b),h,-x]);
 const grip=[[.752,1.568,.009],[.868,1.568,.009],[.803,1.624,.009],
  [.67,1.926,.009],[.596,1.91,.009]];

 // Cut the shadow off at the far lip of the tray. In the phone
 // rack the same slant reaches that lip much sooner.
 const [along,across]=wingLamp.ray,top=shop.floor(0,0);
 const cast=([x,h,b])=>[x-(h-1.52)*across,-depth(h,b)-(h-1.52)*along,1.522];
 const trim=([x,a],[u,b])=>{
  const far=-project(.238);
  return [x+(u-x)*(far-a)/(b-a),far,1.522];
 };
 const [l,r,k,tip,end]=grip.map(cast);
 top.polygon('ocean',[l,r,k,trim(k,tip),trim(l,end)]);
 top.polygon('ocean',[[.614,1.52,0],[1.009,1.52,0],[1.009,1.58,0],
  [1.009,1.58,-.034],[.614,1.58,-.034],[.614,1.52,-.034]].map(cast));

 wrap(bench,'ocean',.55,1.841,.7,1.883,.278,.204);
 wrap(slope,'ink',.614,1.52,1.009,1.58,0,-.034);
 slope.rect('teal',.624,1.53,.999,1.546,.002);
 slope.rect('paper',.631,1.55,.992,1.57,.002);
 slope.pressing('key',grip,-.018);
 slope.polygon('flight',[[.773,1.574,.011],[.833,1.574,.011],[.795,1.621,.011],
  [.757,1.69,.011],[.714,1.69,.011]]);
 slope.polygon('teal',[[.704,1.685,.011],[.772,1.697,.011],[.667,1.91,.011],[.611,1.899,.011]]);
 for(const y of [1.73,1.77,1.81]){
  const d=.70-(y-1.73)*.445;
  slope.polygon('ink',[[d,y,.012],[d+.046,y+.011,.012],[d+.041,y+.022,.012],[d-.005,y+.011,.012]]);
 }
}
