import {paint as p,fonts} from '../album.js';

// The pass has the same punched corner on the reader, on the keys
// and at the opening. No identity data, even in small type.
function ticketTools(sheet){
 const display=sheet(g=>{
  g.fillStyle=p.frost;g.font='900 67px '+fonts.title;
  g.fillText('GATE',8,91,194);
  g.fillStyle=p.teal;g.fillRect(3,3,197,7);g.fillRect(3,112,197,7);
  g.translate(214,0);
  g.fillStyle=p.paper;
  g.fill(new Path2D('M8 12H121L156 48V117H8V76Q29 64 8 52Z'));
  g.fillStyle=p.ink;
  g.fillRect(117,35,6,67);
  g.fillRect(35,37,64,11);g.fillRect(35,58,44,10);
  for(const x of [35,43,58,66,83,97])g.fillRect(x,82,x%2===0?4:8,16);
  g.fillStyle=p.teal;g.fill(new Path2D('M143 69L162 50L189 77L249 15L271 34L190 116Z'));
 });
 const keys=sheet(g=>{
  for(let i=0;i<4;i++){
   g.save();g.translate(128*i,0);
   g.fillStyle=i===3?p.teal:p.flight;
   g.fillRect(3,3,122,122);
   g.fillStyle=p.ink;
   g.fill(new Path2D([
    'M22 27H81L106 51V99H22V76Q43 65 22 53Z',
    'M23 23H78V38H38V82H23ZM49 51H105V105H49Z',
    'M20 49H83L64 31L74 21L106 55L74 88L64 78L83 60H20ZM21 93H104V106H21Z',
    'M19 68L33 54L51 73L95 27L110 41L51 103Z'
   ][i]));
   g.restore();
  }
 });
 return {gate:display(2,2,202,122),ok:display(215,2,277,123),
  buttons:[0,1,2,3].map(i=>keys(128*i+3,3,122,122))};
}

export function readers(shop,lanes,letters){
 const plate=ticketTools(shop.sheet);
 stations(shop,lanes);
 for(const [i,x] of lanes.entries()){
  const f=shop.upright(x-.25,12,1,0),back=shop.upright(x-.25,12,-1,0);
  const r=f.rect;
  // Face the chair. Leave the base and both sides of the pedestal in place.
  r('ink',-.498,.927,.498,1.474,.052);
  r('ocean',-.475,.947,.475,1.443,.055);
  r('ink',-.453,1.043,.453,1.422,.058);
  r('sky',-.446,1.392,.446,1.406,.061);
  r(plate.ok,-.441,1.139,-.036,1.337,.063);
  r('sky',-.006,1.123,.004,1.366,.063);
  r(plate.gate,.029,1.151,.274,1.314,.063);
  r(letters[i],.29,1.147,.432,1.32,.063);
  r('teal',.355,.989,.428,1.008,.06);
  r('ink',-.369,.977,.016,1.01,.061);
  r('sky',-.365,.984,-.061,.998,.064);
  for(const side of [-1,1]){
   const u=.474*side;
   r('flight',u-.009,1.404,u+.009,1.422,.058);
   r('ink',u-.01,.948,u+.01,.968,.058);
   const strip=shop.upright(x-.25,12-side*.498,0,-side);
   strip.rect('ink',-.054,.929,.054,1.475,.005);
   strip.rect('sky',-.023,1.013,-.009,1.45,.009);
  }
  shop.floor(x-.25,12).rect('ink',-.052,-.5,.052,.5,1.477);
  back.rect('ink',-.495,.928,.495,1.473,.05);
  back.rect('ocean',-.467,.95,.467,1.445,.054);
  back.rect('ink',-.432,1.03,-.105,1.394,.058);
  back.rect(letters[i],-.406,1.068,-.132,1.366,.06);
  for(let j=0;j<5;j++)back.rect('ink',.03,1.119+j*.042,.392,1.137+j*.042,.063);
  back.rect('teal',.281,1.015,.396,1.049,.061);

  const deck=shop.face((u,v,h)=>shop.point(x-v,h,12-u));
  // Folded mounting foot under the display post.
  deck.rect('ink',-.235,.088,.235,.382,.885);
  deck.rect('sky',-.222,.101,.222,.369,.89);
  deck.rect('ocean',-.218,.102,.218,.135,.893);
  for(const a of [-.182,.182])deck.rect('ink',a-.017,.17,a+.017,.204,.893);
  deck.rect('ink',-.666,-.319,.666,-.099,.907);
  for(const [j,key] of plate.buttons.entries()){
   const k=-.48+j*.312;
   deck.rect('ink',k-.106,-.282,k+.106,-.139,.929);
   deck.rect(key,k-.094,-.269,k+.094,-.148,.932);
  }
 }
}

// Hand letter the reminder beside the ticket slot, sharing its sheet with a
// tally sheet and the paper test strip.
function counterPaper(sheet){
 const card=sheet(g=>{
  g.fillStyle=p.custard;g.fillRect(1,1,156,125);
  g.lineJoin=g.lineCap='round';g.save();g.translate(17,19);g.transform(1,-.048,-.077,1,0,0);
  const ink=(x,y,d,width=5)=>{
   g.save();g.translate(x,y);g.strokeStyle=p.ink;g.lineWidth=width;g.stroke(new Path2D(d));g.restore();
  };
  const letters={
   L:'M1 0L0 37L20 36',A:'M0 37L11 0L22 37M5 24L18 24',
   S:'M20 3Q3 -4 1 9Q0 15 12 18Q23 20 21 30Q15 41 0 33',
   T:'M0 1L22 0M11 1L11 37',R:'M1 36L1 1Q23 -3 21 11Q20 19 3 19L21 36',
   O:'M9 0Q23 -3 22 19Q21 40 10 37Q-2 37 0 15Q1 1 9 0'
  };
  for(const [row,s] of ['LAST','ROLL'].entries())
   [...s].forEach((ch,i)=>ink(31*i+5,48*row+(i*5%4),letters[ch]));
  ink(0,0,'M5 92L123 90L89 94',3.5);
  g.restore();
  g.fillStyle=p.paper;g.fillRect(164,1,165,125);
  g.fillStyle=p.teal;g.fillRect(164,1,165,25);
  g.fillStyle=p.ink;g.font='900 36px '+fonts.title;
  g.fillText('02',175,69,46);g.fillRect(233,42,84,9);g.fillRect(233,62,51,7);
  for(let i=0;i<14;i++)g.fillRect(177+i*10,84,i%3===0?4:7,29);
  g.fillStyle=p.flight;g.fillRect(336,1,171,125);
  g.fillStyle=p.ocean;
  g.fillRect(349,12,145,20);
  for(const y of [49,71,93])g.fillRect(349,y,115,4);
  ink(355,44,'M0 1L8 5L26 -6M3 21L12 27L29 11M89 45L98 32L104 47L132 40',3.5);
 });
 return {note:card(2,2,154,123),ticket:card(166,3,161,121),tally:card(338,3,167,121)};
}
// A friction feed on the free end of each desk. Half a ticket remains
// in the slot at A. Desk B has a new roll in place. The stamped
// sheets lie at the other hand on the far pair of desks.
function drawer(shop,x,u,stock,i){
 const f=shop.upright(x+.063,12-u,1,0),b=shop.upright(x-.348,12-u,-1,0);
 const cap=shop.face((w,v,h)=>shop.point(x-v,h,12-u-w));
 const [l,r]=[-.196,.196];
 // The rubber foot is a little wider than the case.
 cap.rect('ink',l-.018,-.086,r+.018,.361,.884);
 for(const a of [f,b]){
  a.rect('ink',l,.888,r,1.112);
  a.rect('flight',l+.013,.914,r-.013,1.099,.004);
  a.rect('ocean',l+.013,.91,r-.013,.946,.008);
 }
 for(const s of [-1,1]){
  const end=shop.upright(x-.142,12-u-s*.196,0,-s);
  end.rect('ink',-.206,.887,.206,1.111);
  end.rect('sky',-.196,.909,.196,1.083,.003);
  end.rect('flight',-.19,1.062,.192,1.089,.006);
  for(let j=0;j<3;j++)end.rect('ink',-.061,.943+j*.033,.133,.96+j*.033,.007);
 }
 cap.rect('ink',l,-.064,r,.349,1.112);
 cap.rect('paper',l+.012,-.051,r-.012,.337,1.116);
 cap.rect('ink',l+.012,.181,r-.012,.192,1.118);
 cap.rect('flight',l+.012,.196,r-.012,.336,1.119);
 cap.rect('ink',-.157,.023,.157,.125,1.12);
 cap.rect('teal',-.134,.041,.134,.061,1.122);
 if(i===0||i===2){
  const h=i===0?1.256:1.218;
  const v=shop.face((w,y,d)=>shop.point(x-.076+(y-1.12)*.32+d,y,12-u-w));
  v.rect('ink',-.124,1.12,.124,h);
  v.rect(stock.ticket,-.116,1.123,.116,h-.006,.002);
  // Give the projecting slip a blank back. Phone signs draw both sides.
  const back=shop.face((w,y,d)=>shop.point(x-.078+(y-1.12)*.32-d,y,12-u+w));
  back.rect('paper',-.123,1.121,.123,h-.003);
 }
 f.rect('ink',-.148,.981,.148,1.036,.009);
 f.rect('teal',-.134,.991,.134,1.015,.012);
 b.rect('ink',-.107,.968,.104,1.067,.009);
 for(let j=0;j<3;j++)b.rect('sky',-.087,.979+j*.025,.093,.991+j*.025,.012);
}

// A used pass or a stack of tally cards, never extra walking geometry.
function logSlip(shop,x,stock,i){
 const u=[.728,.75,-.962,-.893][i],v=[.265,.279,.017,-.08][i];
 const slant=[.18,-.126,-.214,.085][i],a=Math.cos(slant),b=Math.sin(slant);
 const f=shop.face((w,z,h)=>shop.point(x-v-z*a-w*b,h,12-u-w*a+z*b));
 f.rect('ink',-.164,-.219,.168,.207,.885);
 f.rect(i===1?'gilt':'flight',-.155,-.193,.155,.199,.888);
 f.rect(stock.tally,-.13,-.116,.128,.132,.89);
 f.rect('ink',-.077,.15,.077,.195,.893);
 f.rect('paper',-.051,.164,.051,.183,.895);
 if(i!==1)f.rect(stock.ticket,.011,-.167,.145,-.067,.896);
}

// A fresh roll at B, with the cut end threaded into the slot.
// An axle, wound edge and loose end show how the punched slips are fed.
function feed(shop,x,u){
 const v=.219,h=1.233,r=.114;
 const edge=shop.face((w,a,d)=>shop.point(x-v+d*Math.cos(a),h+d*Math.sin(a),12-u-w));
 const n=16,step=2*Math.PI/n;
 for(let i=0;i<n;i++){
  const a=i*step,b=a+step;
  edge.polygon(i<3?'opal':i<8?'custard':i<15?'lavender':'paper',
   [[-.124,a,r],[.124,a,r],[.124,b,r],[-.124,b,r]]);
 }
 for(const s of [-1,1]){
  const cap=shop.upright(x-v,12-u-.124*s,0,-s);
  const disc=(tone,R,d)=>cap.polygon(tone,Array.from({length:n},(_,i)=>
   [Math.cos(step*i)*R,h+Math.sin(step*i)*R,d]));
  disc('ink',r,0);
  disc('paper',.102,.003);
  disc('ink',.057,.006);
  disc('gilt',.043,.009);
  disc('ocean',.028,.012);
 }
 const slip=shop.face((w,y,d)=>shop.point(x-.083-.13*(y-1.122)+d,y,12-u-w));
 slip.rect('paper',-.113,1.12,.115,h);
 slip.rect('teal',-.112,1.136,.113,1.156,.003);
}

function rollCover(shop,x){
 // The monitor clip holds a torn square at one corner. The loose
 // lower edge tilts forward from the clip towards the seat.
 const tape=shop.upright(x-.173,12.476,1,0);
 tape.rect('ink',-.17,1.394,.052,1.452);
 tape.rect('sky',-.162,1.405,.048,1.443,.002);
 const page=(u,v,h)=>shop.point(x-.166-.177*v+h,1.446+v+.051*u,12.467-u-.044*v);
 const back=shop.face((u,v,h)=>page(-u,v,-h));
 back.rect('ink',-.01,-.242,.288,.016,.001);
 back.rect('custard',-.004,-.235,.281,.011,.003);
 back.rect('gilt',.022,-.014,.126,.032,.006);
 return shop.face(page);
}

function stations(shop,lanes){
 const stock=counterPaper(shop.sheet);
 for(const [i,x] of lanes.entries()){
  drawer(shop,x,i<2?-.89:.903,stock,i);
  logSlip(shop,x,stock,i);
  if(i===1)feed(shop,x,-.89);
  if(i===0){
   const page=rollCover(shop,x);
   page.rect('ink',-.288,-.242,.01,.016);
   page.rect(stock.note,-.281,-.235,.004,.011,.002);
   page.rect('gilt',-.126,-.014,-.022,.032,.005);
  }
 }
}
