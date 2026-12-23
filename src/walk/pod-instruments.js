import {paint as stock,fonts} from '../album.js';

// One ink sheet shared by all the escape craft. Coordinates run from
// top left. The empty 32 px square gives the other cabin faces white
// paper for their baked vertex colours.
export const W=2048,H=2048;
const main=[40,8,2000,480],meters=[[8,504,1000,547],[1032,504,1000,547]];
const consoleTop=[8,1068,1280,478],card=[1312,1076,370,246];

function pen(c){
 const fill=s=>c.fillStyle=stock[s]||s;
 const rect=(s,x,y,w,h)=>{fill(s);c.fillRect(x,y,w,h);};
 const start=(s,t)=>{c.beginPath();if(t){c.lineWidth=t;c.strokeStyle=stock[s]||s;}else fill(s);};
 const path=(s,t,p)=>{
  start(s,t);c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  if(t)c.stroke();else c.fill();
 };
 const rule=(s,t,...p)=>path(s,t,p);
 const cut=(s,...p)=>path(s,0,p);
 const ring=(s,t,x,y,r,a=0,b=2*Math.PI)=>{
  start(s,t);c.arc(x,y,r,a,b);if(t)c.stroke();else c.fill();
 };
 const type=(s,n,x,y,text,f=fonts.label,align='left')=>{
  c.font='bold '+n+'px '+f+',sans-serif';c.textBaseline='middle';c.textAlign=align;
  fill(s);c.fillText(text,x,y);
 };
 const pin=(x,y,r)=>{
  ring('ink',0,x,y,r);ring('returnFace',0,x,y-r*.08,r*.73);
  rule('ink',r*.27,x-r*.37,y+r*.25,x+r*.33,y-r*.4);
 };
 return {rect,cut,rule,ring,type,pin};
}

// Profile of this craft. Six ports, the clamped service end and the
// boarding collar. Show the lock even from the centre of the cabin.
function docking(c){
 const {rect,cut,rule,ring,type,pin}=pen(c);
 rect('ink',0,0,2000,480);
 rect('ocean',9,8,1982,464);
 rect('ink',20,18,1960,444);
 rect('teal',36,37,13,406);
 type('paper',41,83,105,'ESCAPE POD',fonts.body);
 type('frost',99,78,205,'DOCKED',fonts.title);
 rule('teal',4,85,279,451,279);
 for(const x of [104,153]){
  ring('teal',6,x,349,24);ring('frost',0,x,349,10);
 }
 type('paper',35,210,350,'LOCKS  2/2');
 // Draw the pressure hull in elevation, with a cut line on the bow
 // and the docking seals squeezing the outer ring.
 c.save();c.translate(508,70);
 const line=(...p)=>rule('ink',6,...p);
 rect('weft',0,145,990,3);
 for(let x=16;x<980;x+=48)rect('ripple',x,137,3,16);
 rect('teal',11,64,21,167);rect('ocean',34,75,56,144);
 for(const y of [64,196]){
  rect('frost',36,y,81,31);rect('teal',44,y+10,66,10);
 }
 cut('sky',86,100,123,63,790,63,836,87,893,87,920,110,920,176,894,201,807,201,773,222,124,222,86,189);
 cut('paper',86,98,123,63,790,63,833,87,892,87,912,108,912,149,102,149,86,129);
 cut('lavender',109,150,912,150,912,173,889,192,817,192,781,207,131,207,109,186);
 rect('ink',117,91,688,91);rect('teal',128,100,663,71);
 for(const x of [174,267,396,525,654,747]){
  ring('ink',0,x,135,26);ring('frost',0,x,135,17);
  line(x-18,160,x+19,109);
 }
 for(const x of [222,327,460,594,704]){
  line(x,64,x,91);line(x,182,x,211);
 }
 rect('ink',828,79,13,118);
 for(const x of [860,879,898])rect('ocean',x,106,7,66);
 line(117,206,790,206);
 rect('teal',925,89,31,103);rect('paper',931,101,18,79);
 rule('teal',4,86,63,114,25,268,25);
 ring('frost',0,89,62,9);
 type('paper',30,282,23,'HATCH');
 rule('teal',4,932,206,899,254,750,254);
 ring('frost',0,933,205,9);
 type('paper',30,737,252,'COUPLING',fonts.label,'right');
 c.restore();
 rect('ripple',1536,61,4,342);
 type('teal',37,1590,108,'CAPACITY');
 type('paper',108,1585,213,'100',fonts.title);
 type('paper',31,1779,233,'SEATS');
 // Five banks in twenty rows, matching the actual seat plan.
 for(let i=0;i<20;i++)for(let j=0;j<5;j++)rect('teal',1593+i*16,306+j*18,10,10);
 for(const y of [34,445])pin(1962,y,10);
}

function meter(c,left){
 const {rect,cut,rule,ring,type,pin}=pen(c);
 rect('ink',0,0,1000,547);
 rect('pewter',6,6,988,535);
 rect('paper',6,6,988,486);
 cut('lavender',6,6,994,6,994,64,940,99,6,99);
 rect('ocean',66,55,865,398);
 rect('ink',81,73,835,356);
 rect('weft',81,73,835,44);
 const word=(n,x,y,s)=>type('paper',n,x,y,s,fonts.title);
 type('frost',28,107,99,left?'01   /   AIR':'02   /   RADIO');
 type('frost',28,900,99,'LEO',fonts.label,'right');
 for(const x of [33,967])for(const y of [35,507])pin(x,y,16);
 rect('ink',215,473,266,42);rect('teal',227,483,86,18);
 for(let i=0;i<4;i++)rect('current',325+i*39,483,29,18);
 for(let i=0;i<8;i++)rule('weft',9,555+i*38,515,569+i*38,475);
 if(left){
  word(47,122,182,'CABIN');
  word(119,117,289,'101');
  type('teal',43,338,310,'kPa');
  // A dual scale with a single needle and a stop pin.
  const x=681,y=326;
  ring('weft',31,x,y,161,-3.34,.2);
  ring('teal',31,x,y,161,-2.2,-.86);
  for(let i=0;i<=30;i++){
   const t=-3.34+i*.118,dx=Math.cos(t),dy=Math.sin(t),r=i%5===0?122:138;
   rule('paper',i%5===0?6:3,x+dx*r,y+dy*r,x+dx*172,y+dy*172);
  }
  cut('ochre',x-13,y+5,x+26,y-150,x+13,y+3);
  ring('teal',0,x,y,24);ring('ink',0,x,y,13);
  type('teal',24,679,387,'PRESSURE',fonts.label,'center');
 }else{
  word(46,124,184,'UPLINK');
  word(110,118,288,'98');
  type('teal',52,268,306,'%');
  // Signal bearing and the received pulse train.
  for(let i=0;i<3;i++)ring(i===2?'weft':'teal',8,570,273,43+40*i,-2.85,1.02);
  ring('frost',0,570,273,19);
  rule('paper',7,450,366,535,299);
  rule('teal',4,404,380,451,380,474,354,515,354,529,374,661,374);
  for(let i=0;i<16;i++){
   const r=[22,39,61,35,17,57,24,6][i%8];
   rect(i%8===2?'paper':'teal',741+i*9,231-r,6,r*2);
  }
 }
}

function tray(c){
 const {rect,rule,ring,type,pin,cut}=pen(c);
 rect('ink',0,0,1280,478);rect('seaSalt',7,8,1266,441);
 rect('paper',20,18,1240,413);
 cut('lavender',20,18,1260,18,1260,84,1032,84,998,117,623,117,570,85,20,85);
 for(const x of [53,1227])for(const y of [48,398])pin(x,y,13);
 for(const x of [85,842]){
  rect('ink',x,125,343,249);
  rect('ocean',x+6,132,331,48);
  type('paper',28,x+22,157,x<100?'CABIN':'BEACON');
  for(let i=0;i<3;i++){
   const u=x+46+100*i;
   rect('weft',u,206,63,120);
   rect('ink',u+6,215,51,96);
   rect('teal',u+10,281-i*17,44,30);
   rect('mint',u+10,281-i*17,44,6);
   type('frost',21,u+22,348,'0'+(i+1));
  }
 }
 type('ink',30,640,147,'HEADING',fonts.label,'center');
 for(let k=-10;k<=10;k++){
  const t=k*.2618;
  rule('ink',k%5===0?6:3,640+85*Math.sin(t),281-85*Math.cos(t),640+100*Math.sin(t),281-100*Math.cos(t));
 }
 ring('ink',0,640,281,77);ring('lavender',0,640,281,68);
 ring('current',0,640,270,65);rule('frost',7,640,212,640,236);
}

// A radio check slip pushed under the lower bezel. Use pen strokes
// for the check and the two digits. Leave the machinery type on the panel.
function checkSlip(c){
 const {rect,cut,rule,ring,type}=pen(c);
 rect('sunleaf',0,0,370,246);
 rect('teal',0,0,370,54);
 type('ink',26,53,29,'RADIO CHECK');
 for(let i=0;i<5;i++)ring('ink',0,16,25+i*48,7);
 rect('sky',44,182,272,3);
 rule('ink',8,50,154,70,84,79,132,115,84,101,154);
 rule('ink',8,144,82,129,154);
 rule('ink',8,205,99,200,87,184,85,169,97,154,144,170,155,191,147);
 rule('pine',12,236,126,260,149,326,77);
 rule('ocean',6,58,208,189,199,165,216,214,203);
 type('weft',25,264,211,'S.2');
 cut('lavender',322,246,370,206,370,246);
 cut('paper',322,246,322,206,370,206);
}

// Numbered as in the seating plan, from the hatch forward. Only the
// two digits change along most of the run. The five-row divisions are
// visible on the grab rails even when looking back towards the hatch.
function folio(n){
 return [9+102*((n-1)%20),1564+96*Math.floor((n-1)/20),92,78];
}
const restraint=[1697,1072,337,472],tackle=[1312,1336,366,202];
const indexColor=['teal','sky','pine','watchBlue'];
function instructions(tile){
 for(let n=1;n<=100;n++)tile(folio(n),c=>{
  const {rect,type}=pen(c);
  rect('ink',0,0,92,78);
  type('paper',n===100?43:56,46,40,String(n).padStart(2,'0'),fonts.body,'center');
 });
 tile(restraint,c=>{
  const {rect,type,cut,rule,pin,ring}=pen(c);
  rect('ink',0,0,337,472);
  rect('paper',5,5,327,462);
  cut('lavender',6,6,331,6,331,28,62,28,6,76);
  rect('ink',34,51,269,253);
  type('frost',27,52,84,'RESTRAINT',fonts.body);
  // A tongue with a rectangular eye slides into the clasp. The
  // cutaway latch below shows where to press to release it.
  for(const i of [0,1]){
   const x=i?245:92;
   rule('teal',15,x+(i?29:-29),118,x,160,x,238);
   rule('paper',7,x,239,x+(i?-17:17),239);
   const a=i?-1:1;
   rule('frost',6,x-a*11,177,x+a*20,177,x+a*9,166);
   rule('frost',6,x+a*20,177,x+a*9,188);
  }
  rect('flight',100,212,43,56);rect('flight',137,227,30,26);rect('ink',145,234,12,12);
  rect('paper',192,207,51,62);rect('teal',203,219,29,37);
  rect('ink',39,334,263,6);
  type('ink',26,66,378,'PUSH TO OPEN',fonts.body);
  for(const x of [21,316])for(const y of [22,451])pin(x,y,11);
  for(const x of [72,95,118])rule('sky',5,x,433,x+12,415);
  ring('ocean',4,266,428,13);rule('ocean',4,259,428,265,434,277,421);
 });
 tile(tackle,c=>{
  const {rect,type,rule,ring}=pen(c);
  rect('ocean',0,0,366,202);rect('chalk',4,4,358,194);
  rect('sky',5,6,356,44);type('paper',28,29,30,'CLIP TEST',fonts.label);
  rule('ink',6,28,153,191,153);
  for(let i=0;i<4;i++)rule('ocean',6,39+i*31,134,56+i*31,72);
  rule('ocean',6,24,128,160,91);
  ring('pine',6,273,117,51);rule('pine',10,243,115,267,139,303,91);
  type('ink',23,33,177,'S. 2');
 });
}
function seatEnds(quad,seats){
 for(const seat of seats){
  const [x,,z]=seat.local;
  const n=(seat.row-1)*5+seat.column;
  const band=indexColor[Math.floor((seat.row-1)/5)];
  const plate=(u,y,v,w,h,color)=>{
   const l=z+v-w/2,r=l+w,b=y-h/2,t=y+h/2;
   quad([x+u,t,l],[x+u,t,r],[x+u,b,r],[x+u,b,l],color);
  };
  // Feet, grab rail and retaining clips are in the solid mesh. The
  // enamel number sits above a pocket with a printed release diagram.
  plate(-.343,1.38,0,.196,.166,folio(n));
  plate(-.361,1.034,0,.354,.462,restraint);
  plate(-.363,.859,0,.281,.056,'ocean');
  plate(-.384,.87,0,.211,.022,band);
  if(n===4||n===33||n===81){
   const a=z+(n===33?-.033:.045),y=.935;
   quad([x-.385,y+.071,a-.094],[x-.385,y+.05,a+.107],[x-.367,y-.062,a+.094],[x-.367,y-.04,a-.107],tackle);
  }
  for(const k of [-1,1]){
   plate(-.345,1.38,.157*k,.022,.115,band);
   // Woven straps over the two solid anchors, a fold, and the
   // fastening tabs running down to the existing centre buckle.
   plate(-.196,.953,.14*k,.057,.538,'ocean');
   plate(-.195,1.13,.14*k,.046,.016,'teal');
   const a=z+k*.14,b=z+k*.051;
   quad([x-.193,.912,a-k*.031],[x-.193,.899,a+k*.032],[x-.182,.746,b],[x-.182,.815,b],'ink');
  }
  plate(-.181,.779,0,.064,.039,'teal');
 }
}

export function cabinSheet(c){
 const tile=([x,y,w,h],fn)=>{
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x,y);fn(c);c.restore();
 };
 c.fillStyle=stock.ink;c.fillRect(0,0,W,H);
 c.fillStyle='#fff';c.fillRect(0,0,32,32);
 c.lineCap='round';c.lineJoin='round';
 tile(main,docking);
 meters.forEach((r,i)=>tile(r,x=>meter(x,i===0)));
 tile(consoleTop,tray);tile(card,checkSlip);
 instructions(tile);
}

export function instruments(quad,seats){
 seatEnds(quad,seats);
 // Local X goes forward towards the coupling, Z is right when seated.
 const face=(u,y,v,w,h,s,roll=0)=>{
  const pt=(j,k)=>[u,y+Math.cos(roll)*k+Math.sin(roll)*j,v+Math.cos(roll)*j-Math.sin(roll)*k];
  quad(pt(-w/2,h/2),pt(w/2,h/2),pt(w/2,-h/2),pt(-w/2,-h/2),s);
 };
 const hood=(u,y,v,w,h,d)=>{
  const l=v-w/2,r=v+w/2;
  face(u-d,y+.006,v,w,.021,'ink');
  quad([u,y+.016,l],[u,y+.016,r],[u-d,y+.016,r],[u-d,y+.016,l],'paper');
  quad([u-d,y,l],[u-d,y,r],[u,y,r],[u,y,l],'ocean');
  for(const [k,dir] of [[l,1],[r,-1]]){
   quad([u-d,y+.016,k],[u,y+.016,k],[u,y-h,k],[u-d,y-h*.42,k],'ocean');
   face(u-d-.001,y-h*.18,k+dir*.006,.013,h*.46,'ink');
  }
 };
 face(10.594,1.86,0,3.56,.88,main);
 hood(10.6,2.325,0,3.706,.21,.144);
 for(let j=0;j<2;j++){
  const k=j ? .43 : -.43;
  face(10.13,1.38,k,.758,.447,meters[j]);
  hood(10.136,1.609,k,.768,.193,.069);
  // A narrow cut of light over each screen. The deeper return
  // carries the shade over the top lip and the inset screws.
  face(10.064,1.615,k-.266,.153,.008,'teal');
 }
 face(10.128,1.312,.732,.172,.14,'ink',.087);
 face(10.097,1.321,.746,.229,.151,card,.087);
 face(10.089,1.396,.740,.047,.019,'weft',.087);
 face(10.087,1.397,.740,.03,.007,'sky',.087);
 // Follow the 0.38 rad slope of the flight display in phase4-programme.
 const reach=(i,j,h=.029)=>{
  const dx=(.5-j/478)*.56;
  return [9.67+dx*Math.cos(.38)-h*Math.sin(.38),1.15+dx*Math.sin(.38)+h*Math.cos(.38),(i/1280-.5)*1.502];
 };
 quad(reach(0,0),reach(1280,0),reach(1280,478),reach(0,478),consoleTop);
 for(const x of [85,842])for(let i=0;i<3;i++){
  const a=x+56+100*i,b=a+44,y=281-i*17;
  quad(reach(a,y+30),reach(b,y+30),reach(b,y+30,.051),reach(a,y+30,.051),'ocean');
  quad(reach(a,y,.051),reach(b,y,.051),reach(b,y+30,.051),reach(a,y+30,.051),'teal');
  for(const k of [a,b])quad(reach(k,y),reach(k,y+30),reach(k,y+30,.051),reach(k,y,.051),'weft');
 }
}
