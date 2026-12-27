// The forward landing still has its closed end in the phone ship.
// Mark the turns from either side. The open desktop landing and
// Deck 2's workshop have no stop here, so they must have no plate.
import {roomEnamel} from './room-enamel.js';
import {bandOf} from './collision.js';
import {fonts,paint} from '../album.js';

const stock=['ink','paper','flight','sky','ocean','key','teal','frost','sand','enamel','returnFace'];

// Each numeral uses most of the height of a sign sheet. Ten digits
// serve both hands of every landing, including the two-digit decks.
function figures(shop){
 for(const first of [0,5]){
  const block=shop.sheet(g=>{
   g.fillStyle=paint.key;g.fillRect(0,0,512,128);
   g.font='bold 144px '+fonts.title;
   g.fillStyle=paint.paper;
   for(let j=0;j<5;j++){
    const text=String(first+j),m=g.measureText(text);
    const h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
    g.fillText(text,102.4*j+(102.4-Math.min(m.width,84))/2,64+h/2-m.actualBoundingBoxDescent,84);
   }
  });
  // Print one digit on centre. The other four have the same outline
  // rectangle and an exact fifth-page offset along the sheet.
  shop.face((u,v,d)=>[d,v,-u]).rect(block(1,0,100.4,128),-.315,1.484,.315,2.314,.018);
 }
}

function jamb(shop,side){
 const line=shop.inset(g=>{
  g.fillStyle=paint.key;g.fillRect(0,0,248,128);
  g.textAlign='center';g.textBaseline='middle';
  g.fillStyle=paint.frost;g.font='bold 64px '+fonts.body;
  g.fillText('DECK',123,66,210);
  g.fillStyle=paint.paper;g.fillText('LIFTS',384,66,214);
 });
 // Looking back down the stairs, +u is the right hand. Open to
 // port on the left, starboard on the right. Reverse the folds,
 // but never the two words.
 const wall=shop.face((u,v,d)=>[d,v,-u]);
 function strip(ink,a,y,b,h,t){
  if(side<0)wall.rect(ink,-b,y,-a,h,t);
  else wall.rect(ink,a,y,b,h,t);
 }
 function cut(ink,t,...points){
  wall.polygon(ink,points.map(([u,v])=>[u*side,v,t]));
 }

 // The copper bead crosses this wall 7 mm off its centre face on
 // Deck 6. Leave clearance for it even with the packed tower offset.
 strip('paper',-2.56,.02,2.56,3.359,.011);
 strip('flight',-2.56,.02,2.56,1.058,.012);
 strip('ocean',-2.56,.023,2.56,.132,.014);
 strip('ink',-2.56,.949,2.56,1.074,.014);
 strip('sky',-2.56,.971,2.56,1.038,.016);
 strip('sand',-2.56,1.044,2.56,1.06,.016);
 for(const s of [-1,1]){
  strip('ocean',2.52*s-.03,.025,2.52*s+.03,3.354,.017);
  strip('ink',2.047*s-.007,1.07,2.047*s+.007,3.354,.014);
  strip('returnFace',.995*s-.011,1.07,.995*s+.011,3.354,.014);
  strip('key',2.048*s-.038,.886,2.048*s+.038,1.133,.018);
 }
 strip('sky',-2.56,3.09,2.56,3.359,.013);
 strip('ink',-2.56,3.072,2.56,3.09,.013);

 // A switchback let into the return panel follows the stairs.
 const start=-1.877;
 for(let i=0;i<4;i++){
  const u=start+i*.176,h=2.268-.156*i;
  strip('ocean',u,h,u+.18,h+.054,.016);
  if(i)strip('ocean',u,h,u+.054,h+.164,.016);
 }
 cut('teal',.016,[start,2.555],[-1.171,1.931],[-1.171,2.044],[start,2.668]);

 // Deck plate, with its open end bent out into a direction finger.
 cut('sky',.013,[-.806,1.075],[.826,1.075],[.826,2.664],[.67,2.82],[-.806,2.82]);
 cut('key',.016,[-.749,1.125],[.754,1.125],[.754,2.623],[.608,2.769],[-.749,2.769]);
 strip(line(0,0,246,128),-.469,2.286,.469,2.72,.018);
 strip('teal',-.531,1.294,.531,1.348,.018);
 cut('ink',.015,[.728,1.548],[1.941,1.548],[2.163,1.85],[1.941,2.144],[.728,2.144]);
 strip(line(256,0,256,128),.771,1.604,1.682,2.077,.016);
 for(const u of [1.692,1.836]){
  cut('teal',.018,[u,1.665],[u+.064,1.665],[u+.226,1.85],[u+.162,1.85]);
  cut('teal',.018,[u,2.035],[u+.064,2.035],[u+.226,1.85],[u+.162,1.85]);
 }
}

// From the lobby the same turn is on the other hand. The sign is
// centred on the visitor, clear of the entrance round the corner.
function stairSide(shop,side){
 const word=shop.sheet(g=>{
  g.fillStyle=paint.key;g.fillRect(0,0,512,128);
  g.font='bold 108px '+fonts.title;g.textAlign='center';
  g.fillStyle=paint.paper;g.fillText('STAIRS',256,103,435);
 });
 const back=shop.face((u,v,d)=>[-.14-d,v,u]);
 const bar=(name,a,y,b,h,t)=>back.rect(name,a,y,b,h,t);
 const cut=(name,t,...points)=>back.polygon(name,points.map(([u,v])=>[-u*side,v,t]));

 // Top cap and the return of the low wall rail. One pair of dark
 // full-height joints picks up the folded side of the sign.
 bar('flight',-2.561,.023,2.561,1.04,.009);
 bar('ocean',-2.559,.023,2.559,.13,.011);
 bar('sky',-2.56,3.11,2.56,3.359,.009);
 bar('ink',-2.56,.949,2.56,1.074,.011);
 bar('sky',-2.56,.971,2.56,1.038,.013);
 bar('sand',-2.56,1.044,2.56,1.06,.013);
 for(const u of [-1.32,1.32]){
  bar('ocean',u-.008,1.07,u+.008,3.118,.009);
  bar('key',u-.038,.886,u+.038,1.133,.014);
 }

 // Interrupted rails on the blind side align with the short stair
 // graphic. Read the bank of steps even on a grazing approach.
 for(let i=0;i<4;i++){
  const u=-2.286+.229*i,h=1.246+.187*i;
  cut('ocean',.012,[u,h],[u+.233,h],[u+.233,h+.062],[u,h+.062]);
  if(i)cut('ocean',.012,[u,h-.187],[u+.062,h-.187],[u+.062,h],[u,h]);
 }
 cut('teal',.012,[-2.286,1.546],[-1.367,2.296],[-1.367,2.417],[-2.286,1.667]);
 cut('sky',.010,[-1.076,1.194],[.846,1.194],[1.284,1.62],[.846,2.054],[-1.076,2.054]);
 cut('key',.012,[-1.039,1.262],[.825,1.262],[1.224,1.652],[.825,2.031],[-1.039,2.031]);
 bar(word(2,2,508,124),.169*side-.647,1.483,.169*side+.647,1.808,.014);
 for(const u of [.572,.785]){
  cut('teal',.014,[u,1.438],[u+.104,1.438],[u+.307,1.65],[u+.203,1.65]);
  cut('teal',.014,[u,1.862],[u+.104,1.862],[u+.307,1.65],[u+.203,1.65]);
 }
}

export function* phoneStairReturns(layout,bands){
 const out=[],hands=new Map(),digits=[];
 for(const stair of layout.circulation.stairs){
  const {id,deck,x0,z0,z1}=stair;
  if(deck<3||!id.startsWith('forward_stairs_'))continue;
  const y=layout.decks[deck-1].y,band=bands.get(bandOf(y+.25));
  if(!band)continue;
  const z=(z0+z1)*.5,side=Math.sign(z);
  if(!hands.has(side)){
   const shop=roomEnamel({y,frame:{origin:[0,0,0],yaw:0}},bands,true,stock,{},true);
   jamb(shop,side);
   stairSide(shop,side);
   if(!digits.length)figures(shop);
   const [frame,word,...sets]=shop.finish();
   // Opposite hands differ only in geometry. Keep the same four
   // layers even with the extra legend on the back of the wall.
   const other=hands.get(-side);
   if(other){
    frame.map=other.frame.map;
    word.map=other.word.map;
   }
   hands.set(side,{frame,word});
   yield;
   for(const set of sets){
    for(let j=0;j<5;j++){
     const geometry=set.o.geometry.clone(),uv=geometry.attributes.uv;
     for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)+j/5);
     digits.push({...set,o:{...set.o,geometry}});
    }
   }
  }
  // The foot of the flight has a 2 m landing inside its own wall
  // (transit.js). Leave the floor, landing and collision untouched.
  const place=(element,u=0)=>out.push({...element,band,printed:true,printOrigin:[x0-2,y,z-u]});
  const {frame,word}=hands.get(side);
  place(frame);
  place(word);
  place(digits[Math.floor(deck/10)],-.321);
  place(digits[deck%10],.321);
  yield;
 }
 return out;
}
