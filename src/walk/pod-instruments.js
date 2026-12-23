import {paint as stock,fonts} from '../album.js';

// One ink sheet shared by all the escape craft. Coordinates run from
// top left. The empty 32 px square gives the other cabin faces white
// paper for their baked vertex colours.
export const W=2048,H=3648;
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

// The pressure shell has six 16-sided ports per side. Turn their
// existing through-holes into seated glass with a retaining ring and
// toggle locks. Keep the clear circle (r = .33 m) completely open.
function shellRings(quad){
 for(const s of [-1,1])for(const x of [-9,-6,-2,2,6,9]){
  const p=(j,r,d)=>{
   const a=j*Math.PI/8;
   return [x+r*Math.cos(a),1.86+r*Math.sin(a),s*(3.63-d)];
  };
  for(let i=0;i<16;i++){
   const fillet=(r0,d0,r1,d1,t)=>quad(p(i,r0,d0),p(i+1,r0,d0),p(i+1,r1,d1),p(i,r1,d1),t);
   fillet(.33,.002,.385,.024,'ink');
   fillet(.385,.024,.431,.031,i<8?'paper':'lavender');
   fillet(.431,.031,.448,.002,'ink');
  }
  for(const j of [2,6,10,14])quad(p(j-.19,.359,.032),p(j+.19,.359,.032),p(j+.19,.459,.033),p(j-.19,.459,.033),'ocean');
  quad(p(3.06,.352,.033),p(4.66,.352,.033),p(4.66,.363,.034),p(3.06,.363,.034),'teal');
 }
}

// Four banks of 25, with a single supply trunk, repeating knees and
// inspection ports. Port light rail matches the pool in deckPlates.
function shellRoof(quad){
 const flat=(x,y,z,w,d,paint)=>quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],paint);
 const along=(l,r,y1,z1,y2,z2,s)=>quad([l,y1,z1],[r,y1,z1],[r,y2,z2],[l,y2,z2],s);
 const section=(l,r,y1,z1,y2,z2,s)=>quad([l,y1,z1],[l,y1,z2],[r,y2,z2],[r,y2,z1],s);
 flat(0,2.916,0,21.36,6.34,'paper');
 // A shallow duct closed with removable plates and two return grilles.
 along(-10.68,10.68,2.916,.932,2.856,.875,'returnFace');
 along(-10.68,10.68,2.916,.268,2.856,.331,'lavender');
 flat(0,2.856,.603,21.36,.55,'ink');
 const bulkheads=[-10.594,-5.16,-.41,4.34,9.09,10.57];
 for(let i=0;i<bulkheads.length-1;i++){
  const x=bulkheads[i],l=bulkheads[i+1]-x;
  flat(x+l/2,2.851,.603,l-.14,.518,'enamel');
  if(i===0||i===3)for(let j=-2;j<=2;j++)flat(x+l*.44+j*.063,2.846,.603,.029,.407,'ocean');
 }
 for(const x of bulkheads){
  // Shadow belongs to the vertical return, never the ceiling panel.
  for(const k of [-1,1])section(x+.068*k,x+.068*k,2.915,-3.17,2.818,3.17,k<0?'lavender':'sky');
  flat(x,2.818,0,.137,6.34,'ink');
  flat(x,2.813,0,.102,6.34,'enamel');
  for(const s of [-1,1]){
   // The bow inspection header closes the return on this side.
   if(s<0&&x===bulkheads[bulkheads.length-1])continue;
   for(const d of [-.069,.069]){
    quad([x+d,2.817,s*2.537],[x+d,2.82,s*3.16],[x+d,2.413,s*3.16],[x+d,2.462,s*3.074],'ocean');
   }
   along(x-.069,x+.069,2.817,s*2.537,2.462,s*3.074,'ink');
   along(x-.052,x+.052,2.812,s*2.537,2.458,s*3.074,'sky');
  }
 }
 // Key and low-level guide. Shades, metal rims and the cross pieces
 // between lamps, all above the existing reading lights and latches.
 for(const s of [-1,1]){
  const z=2.26*s,k=s<0;
  const a=k?-10.42:-10.54,b=k?9.1:10.56;
  const y=k?2.769:2.79,r=k?.199:.112;
  for(const side of [-1,1])along(a,b,2.916,z+side*r,y,z+side*r,side*s<0?'ocean':'sky');
  for(const x of [a,b])section(x,x,2.914,z-r,y,z+r,'ink');
  flat((a+b)/2,y,z,b-a,r*2,'ink');
  for(let i=0;i<4;i++){
   const l=bulkheads[i],dx=bulkheads[i+1]-l,mid=l+dx/2;
   if(k){
    flat(mid+.03,y-.002,z,dx-.324,.283,'opal');
    flat(mid+.03,y-.003,z-.113,dx-.324,.023,'warmPool');
   }else{
    flat(mid,y-.002,z,dx-.283,.162,'weft');
    flat(l+.458,y-.004,z,.424,.059,'frost');
   }
  }
  for(const x of bulkheads){
   if(x<a||x>b)continue;
   flat(x,y-.003,z,.112,2*r+.047,'sky');
   flat(x,y-.007,z,.052,2*r+.023,'ink');
  }
 }
}

// Lay out the boarding plates in boat metres. The port run of opals at
// z = -2.26 is the key. Its throw puts a stripe down the left inner
// aisle. The seat, headrest and buckle cast in this same direction.
const walkingDeck=[8,2056,2032,688];
const deckY=.138,throwX=.22,throwZ=.55;
function deckPlates(c,seats){
 const {rect,rule,cut}=pen(c);
 const [,,w,h]=walkingDeck;
 c.save();c.scale(w/21.36,h/7.23);c.translate(10.68,3.615);
 rect('flight',-11,-4,22,8);
 for(const z of [-3.1,-1.55,0,1.55,3.1]){
  rect('causeway',-9.91,z-.321,19.11,.642);
 }
 // At the two open ends, transverse metal sill and ribbed steps.
 for(const [u,v,n] of [[-10.67,0,1.83],[10.26,-2.65,1.16]]){
  rect('ink',u,v-n/2,.415,n);
  for(let j=0;j<7;j++)rect('seaSalt',u+.041+j*.052,v-n/2+.054,.031,n-.108);
 }
 // Clear route from threshold to flight controls. Ends follow the
 // tip of the first and last diffuser housing.
 const q=2.769-deckY,d=throwX*q,z=-2.26+throwZ*q;
 const a=-10.42+d,b=9.1+d;
 cut('opal',a,z-.306,a+.13,z-.461,b-.12,z-.461,b,z-.357,b,z+.388,b-.101,z+.461,
     a+.13,z+.461,a,z+.307);
 for(const l of [-5.16,-.41,4.34]){
  rect('flight',l+d-.061,z-.465,.139,.93);
 }
 // A single broken line on the inspection route to the side opening.
 for(const u of [-10.06,-5.19,-.43,4.24,9.63]){
  for(const side of [-1,1]){
   rect('weft',u,2.32*side-.193,.054,.386);
   rect('weft',u+.103,2.32*side-.193,.029,.386);
  }
 }
 // Trace the cast of the attached foot, pan, back and narrower rail.
 // Hull the projection of each box separately. An envelope around the
 // whole seat would fill in the notch under the arms in every row.
 function cast(u,v,minY,maxY,baseW,baseD){
  const l=u-baseW/2,r=u+baseW/2,t=v-baseD/2,b=v+baseD/2;
  const dx=(minY-deckY)*throwX,dz=(minY-deckY)*throwZ;
  const ex=(maxY-deckY)*throwX,ez=(maxY-deckY)*throwZ;
  cut('lavender',l+dx,t+dz,r+dx,t+dz,r+ex,t+ez,r+ex,b+ez,l+ex,b+ez,l+dx,b+dz);
 }
 for(const {local:[x,,s]} of seats){
  cast(x,s,deckY,.5,.23,.34);
  cast(x,s,.42,.58,.58,.48);
  cast(x-.28,s,.545,1.28,.13,.48);
  cast(x-.274,s,1.27,1.512,.15,.425);
  for(const side of [-1,1])cast(x,s+side*.248,.634,.697,.464,.047);
  rect('ink',x-.13,s-.184,.26,.368);
 }
 cast(9.85,0,deckY,1.075,.68,1.7);
 rect('ink',9.469,-.88,.736,1.76);
 for(const side of [-1,1]){
  rect('weft',9.399,.847*side-.049,.072,.098);
  for(let j=0;j<3;j++)rule('shade',.016,9.306-j*.065,side*.518,9.245-j*.065,side*.675);
 }
 for(const k of [-1,1]){
  cast(-10.618,1.48*k,deckY,2.427,.116,.656);
  rect('ink',-10.67,1.48*k-.351,.14,.704);
 }
 for(const seatRow of [-3.1,-1.55,0,1.55,3.1]){
  for(const side of [-1,1]){
   const z=seatRow+side*.319;
   rect('ocean',-9.91,z-.009,19.11,.018);
   for(const x of [-9.91,-5.16,-.41,4.34]){
    rect('teal',x,z-.032,.495,.064);
    rect('ink',x+.36,z-.029,.017,.058);
   }
  }
 }
 for(const x of [-9.91,-5.16,-.41,4.34,9.2]){
  rule('sky',.013,x,-3.62,x,3.62);
  for(const s of [-1.55,0,1.55])for(const side of [-1,1])rect('ink',x+.024,s+side*.277-.011,.032,.022);
 }
 // A short set of wear strokes below the boarding step and by the
 // flight desk. Keep the lit part of the route clear.
 cut('seaSalt',-10.03,.378,-8.09,.798,-9.604,.746);
 cut('seaSalt',-8.778,.945,-6.35,.849,-7.686,.85);
 cut('seaSalt',7.855,.703,9.137,.744,9.287,.848);
 cut('opal',8.417,.614,9.033,.775,8.993,.722);
 c.restore();
}

// Stern, both pressure-door magazines and the inspection opening beside
// the flight deck. The moving leaves slide behind the magazines.
const out=[8,2758,1024,228],service=[1048,2758,576,180],seal=[1640,2758,400,196];
function exits(tile){
 tile(out,c=>{
  const {rect,type,cut,rule,pin}=pen(c);
  rect('ink',0,0,1024,228);
  rect('teal',19,18,986,9);
  rect('teal',19,202,986,9);
  for(const x of [32,994])for(const y of [50,177])pin(x,y,9);
  type('opal',162,496,120,'EXIT',fonts.title,'center');
  for(const k of [-1,1]){
   c.save();c.translate(502+k*340,117);c.scale(k,1);
   rect('frost',-62,-62,122,130);rect('ink',-47,-47,92,116);
   cut('frost',-15,-34,14,-34,14,6,37,6,0,49,-37,6,-15,6);
   rect('opal',-117,58,12,10);rect('opal',-93,58,12,10);
   c.restore();
  }
 });
 tile(service,c=>{
  const {rect,type,rule}=pen(c);
  rect('ink',0,0,576,180);rect('warmPool',20,18,14,143);
  type('paper',48,54,61,'INSPECTION',fonts.body);
  type('frost',43,56,128,'ACCESS');
  rule('teal',18,492,42,492,133,445,87);
  rule('teal',18,492,133,539,87);
 });
 tile(seal,c=>{
  const {rect,type,ring,rule,pin}=pen(c);
  rect('paper',0,0,400,196);rect('ink',0,0,400,52);
  type('paper',27,90,23,'DOOR  /  SEAL');
  ring('ink',9,85,120,41);
  rule('pine',11,62,121,80,138,107,100);
  type('ink',28,158,112,'CHECKED');
  rule('sky',4,158,145,315,145);
  for(const x of [21,379])pin(x,25,11);
 });
}
function doorGear(quad){
 const face=(x,y,z,w,h,t)=>{
  const a=x<0?-1:1,l=z-a*w/2,r=z+a*w/2,b=y-h/2,u=y+h/2;
  quad([x,u,l],[x,u,r],[x,b,r],[x,b,l],t);
 };
 const panel=(u,y,v,w,h,d,t,r='lavender')=>{
  const a=u<0?1:-1;
  const x=u+a*d,b=y-h/2,k=y+h/2,l=v-w/2,m=v+w/2;
  face(x,y,v,w,h,t);
  for(const z of [l,m])quad([u,b,z],[x,b,z],[x,k,z],[u,k,z],r);
  for(const j of [b,k])quad([u,j,l],[u,j,m],[x,j,m],[x,j,l],j===b?'ink':'paper');
 };
 panel(-10.676,2.633,0,2.063,.458,.102,out,'ocean');
 for(const s of [-1,1]){
  const z=1.48*s;
  // Tapered lobby cheeks keep the retracting door clear.
  panel(-10.675,1.284,z,.656,2.286,.11,'ink','ocean');
  face(-10.561,1.317,z,.604,2.165,'flight');
  face(-10.558,1.461,z-.221*s,.083,1.759,'ocean');
  for(const y of [.678,1.93])face(-10.554,y,z-.221*s,.048,.311,'teal');
  face(-10.557,.372,z+.054*s,.433,.255,'sky');
  for(let i=0;i<3;i++)face(-10.552,.312+i*.058,z+.054*s,.292,.024,'ink');
  panel(-10.554,1.113,z+.053*s,.331,.608,.015,'lavender');
  panel(-10.538,1.139,z+.053*s,.299,.576,.018,'ink');
  face(-10.514,1.135,z+.053*s,.251,.539,'weft');
  face(-10.51,1.129,z+.103*s,.096,.38,'ink');
  panel(-10.517,1.15,z+.057*s,.073,.379,.052,s>0?'lit':'teal','ocean');
  face(-10.462,1.15,z+.049*s,.013,.345,'paper');
  face(-10.54,.177,z,.688,.054,'ink');
 }
 panel(-10.677,1.588,2.39,.627,.334,.043,'ink');
 face(-10.632,1.589,2.39,.599,.305,seal);
 panel(10.674,2.62,-2.65,1.21,.595,.042,'ink','ocean');
 face(10.624,2.598,-2.65,1.173,.377,service);
}

// The collar is identical on all craft. Identifiers and capacity on the
// large metal plates are still the vessel's own, through the openings.
const coupler=[8,3004,1264,212],jamb=[1280,3004,760,206];
function collarPrint(tile){
 tile(coupler,c=>{
  const {rect,rule,ring,cut,pin}=pen(c);
  rect('ink',0,0,1264,212);rect('weft',9,8,1246,196);
  for(const x of [25,1237])for(const y of [29,177])pin(x,y,11);
  rect('ocean',51,27,357,158);
  for(let i=0;i<5;i++){
   const y=44+29*i;
   rect('ink',68,y,323,18);rect('sky',68,y,311,4);
  }
  rect('ink',432,14,6,184);rect('ink',797,14,6,184);
  // Recessed shore power socket and captive cover.
  rect('ink',477,42,279,128);rect('returnFace',489,53,255,106);
  cut('lavender',512,54,712,54,712,99,680,146,586,146);
  ring('ink',0,599,105,49);ring('ocean',0,599,105,34);
  for(const [x,y] of [[585,111],[612,111],[599,89]])ring('opal',0,x,y,6);
  rect('ocean',660,66,55,79);rect('ink',666,70,40,62);
  rect('teal',666,75,30,48);rule('paper',5,674,81,674,115);
  rect('ink',866,39,323,137);rect('sky',892,60,272,92);
  rect('opal',903,72,251,63);rect('warmPool',903,124,251,11);
 });
 tile(jamb,c=>{
  const {rect,type,pin,cut}=pen(c);
  rect('ink',0,0,760,206);
  rect('flight',9,10,742,186);
  cut('lavender',9,10,751,10,751,49,98,49,9,161);
  for(const x of [38,721])for(const y of [38,166])pin(x,y,12);
  rect('ink',92,39,82,119);
  for(let x=0;x<3;x++)rect('teal',105+x*22,56,12,88);
  type('ink',65,207,102,'UMBILICAL',fonts.body);
 });
}

// Locked to the same local origin as the two original hull stencils.
// These parts stay within the rub rail. The strip below each printed ID
// sits on the adapter, leaving its code and the capacity unobscured.
// Eight keeper dogs around the hull coupling. The two witness marks on
// the spindle align with the fixed index on the housing when docked.
const spindle=[8,3232,400,400],witness=[432,3232,699,204],logSlip=[1160,3232,436,280];
function jack(tile){
 tile(spindle,c=>{
  const {rect,type,rule,ring,pin,cut}=pen(c);
  rect('ink',0,0,400,400);
  ring('paper',4,200,200,189);
  ring('ocean',0,200,200,173);
  for(let i=0;i<32;i++){
   c.save();c.translate(200,200);c.rotate(i*Math.PI/16);
   rect(i%8?'returnFace':'paper',-3, -171,6,i%4?12:25);
   c.restore();
  }
  cut('lit',184,20,216,20,200,55);cut('paper',188,73,212,73,200,53);
  ring('ink',0,200,200,121);ring('teal',3,200,200,114);
  type('frost',36,199,145,'SEALED',fonts.body,'center');
  rect('sky',117,178,166,48);rect('paper',125,179,154,26);
  pin(141,202,13);pin(258,202,13);
  rule('ink',5,175,181,175,213,222,213,222,181);
  type('paper',25,201,258,'01 + 02',fonts.label,'center');
 });
 tile(witness,c=>{
  const {rect,type,rule,pin}=pen(c);
  rect('ink',0,0,699,204);
  rect('paper',6,6,687,192);rect('lavender',6,6,687,17);
  type('ink',53,72,81,'COUPLING',fonts.body);
  type('ocean',34,74,144,'ALIGN MARKS');
  for(const x of [31,665])pin(x,101,13);
  for(const x of [508,576]){
   rule('ocean',9,x-18,77,x,98,x+18,77);
   rule('ocean',9,x-18,129,x,108,x+18,129);
  }
 });
 tile(logSlip,c=>{
  const {rect,type,ring,rule,cut}=pen(c);
  rect('ink',0,0,436,280);rect('chalk',6,6,424,268);
  rect('weft',6,6,424,56);
  type('paper',32,34,37,'SEAL TEST',fonts.body);
  for(let y=87;y<258;y+=47)ring('ink',0,23,y,6);
  type('frost',24,306,36,'S. 02');
  for(const [n,y] of [['01',123],['02',204]]){
   type('ink',41,58,y,n);
   rect('sky',52,y+31,308,3);
   rule('pine',13,150,y+4,172,y+19,212,y-24);
  }
  rule('ink',6,260,181,284,138,275,188,302,152,293,188,357,156,331,196,305,198);
  rule('ocean',5,250,219,373,206);
  cut('lavender',372,274,430,229,430,274);
  cut('paper',367,274,367,224,427,224);
 });
}

export function collarFaces(quad){
 const tag=(x,z,y,w,h,s,flip=false)=>{
  const a=z-w/2,b=z+w/2,t=y+h/2,k=y-h/2;
  if(flip)quad([x,t,b],[x,t,a],[x,k,a],[x,k,b],s);
  else quad([x,t,a],[x,t,b],[x,k,b],[x,k,a],s);
 };
 for(const side of [-1,1]){
  const z=side*2.5;
  tag(-11.041,z,.439,2.433,.412,coupler,side<0);
  tag(-11.036,z,2.471,2.42,.208,'paper');
  tag(-11.038,z,2.564,2.42,.017,'sky');
  for(const d of [-1,1]){
   const pos=z+d*1.142;
   for(const y of [2.46,.825])tag(-11.064,pos,y,.031,.012,'ink');
   tag(-11.036,z+d*1.231,1.626,.025,1.743,'sky');
  }
  // Four captive studs and a locking pawl at the head of the seal.
  for(const y of [.708,1.835,2.391]){
   tag(-11.061,side*1.122,y,.129,.162,'ink');
   tag(-11.062,side*1.122,y,.061,.123,'frost');
  }
  tag(-11.065,side*1.129,1.282,.172,.464,'ocean');
  tag(-11.077,side*1.125,1.289,.083,.344,'teal');
  // The boot strip covers the real shoulder of the plate. Its return
  // stops at the edge of the door opening.
  const a=side*.998,b=side*3.772;
  quad([-11.027,.288,a],[-11.027,.288,b],[-11.018,.029,b],[-11.018,.029,a],'ocean');
  quad([-11.039,.059,a],[-11.039,.059,b],[-11.039,.026,b],[-11.039,.026,a],'ink');
  quad([-11.018,.041,a],[-11.021,.041,b],[-11.316,.041,b+side*.054],[-11.218,.041,a],'lavender');
  quad([-11.023,.044,a],[-11.024,.044,b],[-11.067,.044,b],[-11.067,.044,a],'ink');
 }
 tag(-11.073,-2.52,2.465,.576,.156,jamb);
 tag(11.062,0,1.49,1.024,1.024,spindle,true);
 tag(11.067,0,2.631,.692,.202,witness,true);
 tag(11.119,2.227,1.386,.518,.331,'ink');
 tag(11.133,2.257,1.417,.518,.331,logSlip,true);
 tag(11.136,2.411,1.583,.091,.046,'teal');
 tag(11.137,2.41,1.581,.056,.009,'frost');
 // Lower sill with a small tapered lip onto the passenger deck.
 quad([-10.952,.108,-.992],[-10.952,.108,.992],[-11.255,.026,.992],[-11.255,.026,-.992],'ink');
 quad([-10.991,.102,-.953],[-10.991,.102,.953],[-11.21,.041,.953],[-11.21,.041,-.953],'porcelain');
 for(const z of [-.809,.809])quad([-11.023,.099,z-.054],[-11.023,.099,z+.054],[-11.202,.05,z+.054],[-11.202,.05,z-.054],'teal');
}

export function cabinSheet(c,seats){
 const tile=([x,y,w,h],fn)=>{
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x,y);fn(c);c.restore();
 };
 c.fillStyle=stock.ink;c.fillRect(0,0,W,H);
 c.fillStyle='#fff';c.fillRect(0,0,32,32);
 c.lineCap='round';c.lineJoin='round';
 tile(main,docking);
 meters.forEach((r,i)=>tile(r,x=>meter(x,i===0)));
 tile(consoleTop,tray);tile(card,checkSlip);
 instructions(tile);exits(tile);collarPrint(tile);jack(tile);
 tile(walkingDeck,c=>deckPlates(c,seats));
}

export function instruments(quad,seats){
 seatEnds(quad,seats);
 shellRings(quad);shellRoof(quad);doorGear(quad);
 quad([-10.68,deckY,-3.615],[10.68,deckY,-3.615],[10.68,deckY,3.615],[-10.68,deckY,3.615],walkingDeck);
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
