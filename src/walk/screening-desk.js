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
  deck.rect('ink',-.666,-.319,.666,-.099,.907);
  for(const [j,key] of plate.buttons.entries()){
   const k=-.48+j*.312;
   deck.rect('ink',k-.106,-.282,k+.106,-.139,.929);
   deck.rect(key,k-.094,-.269,k+.094,-.148,.932);
  }
 }
}
