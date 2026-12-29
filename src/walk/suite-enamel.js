import {roomEnamel} from './room-enamel.js';
import {suiteBeam,carriers} from './suite-light.js';
import {procedureScreens,suiteDoor} from './suite-partitions.js';
import {buildInTurns} from '../v2/yield-to-page.js';
import {fonts,paint} from '../album.js';
import {footLabel,foot,signalGlass,signal,hood,capsuleFittings} from './suite-controls.js';

// All marks use the existing Deck 5 print. The beds are aligned to
// room X and Z, one quarter turn from the across-aisle convention.
export function suiteEnamel(rooms,bands,compact,bays){
 return buildInTurns(suiteSteps(rooms,bands,compact,bays));
}
export function* suiteSteps(rooms,bands,compact,bays){
 const room=rooms.find(r=>r.id==='d05-surgery-2');
 if(!room)return [];
 const frame={...room.frame,yaw:room.frame.yaw+Math.PI/2};
 const shop=roomEnamel({...room,frame},bands,compact,[
  'ink','key','ocean','sky','flight','lavender','paper','frost',
  'teal','mint','opal','orange','ochre','watchBlue','porcelain','sand'
 ]);
 if(!shop)return [];
 const badges=numbers(shop.sheet,bays),supplies=packets(shop.sheet);
 const bed=footLabel(shop.sheet),status=signalGlass(shop.sheet);
 yield;
 const legend=shop.sheet(g=>{
  g.fillStyle=paint.teal;
  g.font='900 91px '+fonts.title+',sans-serif';
  g.fillText('TRAY',14,96,278);
  g.fillStyle=paint.paper;
  g.fillText('0',318,96);
 })(0,0,380,128);
 for(const [i,[x,z]] of bays.entries()){
  yield;
  cart(shop,x+2,z-1,compact,badges[i]);
  tray(shop,x+2,z-1,compact,badges[i],legend);
  stockTray(shop,x+2,z-1,supplies,i);
  foot(shop,x,z,bed,badges[i]);
  signal(shop,x,z,status,badges[i]);
  hood(shop,x,z,badges[i]);
 }
 yield;
 suiteBeam(shop,bays,compact);
 carriers(shop,bays);
 yield;
 procedureScreens(shop,bays,badges,bed,compact);
 suiteDoor(shop,bed,compact);
 yield;
 capsuleFittings(shop,bays,badges);
 const pieces=shop.finish();
 for(const piece of pieces)piece.printed=true;
 return pieces;
}

function numbers(sheet,bays){
 const stamp=sheet(g=>{
  g.textAlign='center';
  g.fillStyle=paint.paper;
  g.font='900 102px '+fonts.title+',sans-serif';
  for(let i=0;i<bays.length;i++)g.fillText(String(i+1),38+i*84,101,72);
 });
 return bays.map((v,i)=>stamp(i*84,0,76,127));
}

// The mobile payload keeps the original 16-sided drum. Its bands
// fold round the flats. The full kit uses the wheeled drawer instead.
function cart(shop,x,z,compact,id){
 if(compact){
  for(let i=0;i<16;i++){
   const a=(i+.5)*Math.PI/8,dx=Math.sin(a),dz=Math.cos(a);
   const d=.45*Math.cos(Math.PI/16)+.001,u=.45*Math.sin(Math.PI/16);
   const rim=shop.upright(x+dx*d,z+dz*d,dx,dz);
   rim.rect('ocean',-u,.598,u,.757);
   rim.rect('ink',-u,.579,u,.598);
   rim.rect('teal',-u,.752,u,.773);
   rim.rect('ink',-u,.061,u,.095);
   if(i%4===0)rim.rect('sky',-u,.095,u,.579);
   if(i===0||i===8)rim.rect(id,-.04,.61,.04,.743,.002);
  }
 }else{
  for(const [nx,nz] of [[0,1],[0,-1],[1,0],[-1,0]]){
   const drawer=shop.upright(x+nx*.449,z+nz*.445,nx,nz);
   drawer.rect('ink',-.392,.602,.392,.752);
   drawer.rect('ocean',-.382,.613,.38,.739,.001);
   drawer.rect('key',-.184,.637,.184,.713,.002);
   drawer.rect('sky',-.146,.664,.146,.707,.003);
   drawer.rect('paper',-.146,.691,.146,.707,.004);
   if(nz){
    drawer.rect(id,-.365,.615,-.293,.735,.003);
    drawer.rect('teal',.274,.647,.34,.707,.003);
   }
  }
 }
}

// Pressed rim, with the two retaining clips on the side nearest
// the equipment. The working area inside it is the height of the
// existing cart, even where the footprint changes.
function tray(shop,x,z,compact,id,legend){
 const {rect,polygon}=shop.floor(x,z,-1);
 if(compact){
  for(const [ink,r,y] of [['ink',.448,.802],['flight',.424,.803],['ocean',.388,.804]]){
   polygon(ink,Array.from({length:16},(_,i)=>[r*Math.cos(i*Math.PI/8),r*Math.sin(i*Math.PI/8),y]));
  }
  for(const side of [-1,1]){
   const u=side*.393;
   rect('ink',u-.027,-.07,u+.027,.075,.805);
   rect('sky',u-.015,-.055,u+.015,.066,.806);
  }
 }else{
  for(const [ink,r,y] of [['ink',.405,.802],['flight',.392,.803],['ocean',.354,.804]]){
   const s=r-.035;
   polygon(ink,[[-s,-r],[s,-r],[r,-s],[r,s],[s,r],[-s,r],[-r,s],[-r,-s]].map(([u,v])=>[u,v,y]));
  }
  for(const v of [-.161,.161]){
   rect('ink',-.404,v-.058,-.313,v+.058,.805);
   rect('sky',-.395,v-.04,-.332,v+.04,.806);
   rect('paper',-.38,v-.04,-.37,v+.04,.807);
  }
 }
 rect(legend,-.146,.208,.092,.293,.805);
 rect(id,.092,.211,.142,.29,.805);
 const r=compact ? .286 : .306;
 for(const v of [-.105,.081]){
  rect('ink',-r,v-.081,r,v+.081,.805);
  rect('sky',-r+.006,v-.075,r-.006,v+.075,.806);
  rect('flight',-r+.006,v-.075,r-.006,v+.055,.807);
  rect('paper',-r+.024,v-.058,-r+.042,v+.048,.808);
 }
}

// The three working ends of the lamp, packed beside the release
// key. The blue seal follows the asymmetric corner of each pouch.
function packets(sheet){
 function pouch(tool){
  const stamp=sheet(g=>{
   const stroke=(colour,width,d)=>{
    g.strokeStyle=paint[colour];g.lineWidth=width;g.stroke(new Path2D(d));
   };
   const fill=(colour,d)=>{g.fillStyle=paint[colour];g.fill(new Path2D(d))};
   fill('flight','M4 4H508V124H4Z');
   fill('paper','M21 10H470L493 34V118H21Z');
   fill('teal','M422 10H470L493 34V118H422Z');
   fill('ink','M441 46H455V30L480 64L455 98V82H441Z');
   stroke('sky',3,'M28 19H414M28 109H414');
   for(const x of [8,16,497,504])stroke('sky',3,'M'+x+' 12V116');
   if(tool){
    fill('lavender','M86 42L159 61H361L378 81L360 94H155L79 102L43 83Z');
    fill('ink','M40 38H65L82 54L111 44L119 24H141L139 41L158 48H368L391 64L368 81H155L117 93L74 90L40 64Z');
    fill('sky','M54 43H65L80 61L117 49L127 31H135L132 55H366L377 65L365 75H149L117 87L78 82L49 62Z');
    fill('opal','M56 48L77 66L120 54L189 55L181 62H111L76 72L50 59Z');
    fill('ocean','M202 55H335V75H202Z');
    for(let x=222;x<327;x+=23)stroke('sky',5,'M'+x+' 58l-7 14');
    stroke('ink',11,'M360 65h2');
   }else{
    for(let i=0;i<3;i++){
     g.save();g.translate(79+119*i,64);
     fill('lavender','M-30 31L-41 5L-18 -25L55 -23L57 26H28L11 39Z');
     fill('ink','M-38 -13L-12 -38H14L29 -16H57V16H28L14 37H-12L-38 14Z');
     fill('sky','M-30 -9L-12 -30H12L24 -9H52V9H23L11 29H-10L-30 10Z');
     g.beginPath();g.arc(-2,0,15,0,2*Math.PI);g.fillStyle=paint.ink;g.fill();
     g.beginPath();g.arc(-2,0,9,0,2*Math.PI);g.fillStyle=paint.frost;g.fill();
     stroke('opal',5,'M-24 -9L-12 -24H10');
     g.restore();
    }
   }
  });
  return stamp();
 }
 const slip=sheet(g=>{
  g.fillStyle=paint.custard;g.fillRect(4,4,504,120);
  g.fillStyle=paint.ink;g.font='900 65px '+fonts.label+',monospace';
  g.fillText('KIT',64,89,112);
  g.lineWidth=8;g.strokeStyle=paint.ink;
  g.stroke(new Path2D('M188 26l36 -5 -26 27Q248 64 187 90M232 103L283 17M306 26l39 -8 -26 30Q371 59 302 88'));
  g.strokeStyle=paint.pine;
  g.stroke(new Path2D('M376 68l21 25q36 -65 75 -78'));
 });
 return {key:pouch(true),sockets:pouch(false),slip:slip()};
}
function stockTray(shop,x,z,supplies,i){
 const f=shop.floor(x,z,-1);
 function seal(stamp,u,v,w,h,a,y){
  const s=Math.sin(a),c=Math.cos(a);
  const points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([l,t])=>[
   u+(l*w*c-t*h*s)*.5,v+(l*w*s+t*h*c)*.5,y,l*.5+.5,t*.5+.5
  ]);
  f.polygon('ink',points.map(([x,z,d])=>[x-.011,z+.012,d-.001]));
  f.polygon(stamp,points);
 }
 const spread=[-.018,.014,.002,-.009,.01,-.02][i];
 seal(supplies.key,spread,-.105,.474,.119,spread*2,.81);
 if(i!==4)seal(supplies.sockets,-spread,.081,.471,.119,-spread,.81);
 // The last tally slip sits across the checked kit, under a
 // single retaining tab. One empty nest in the opposite row.
 if(i===3){
  seal(supplies.slip,.091,.016,.277,.085,.177,.812);
  // The tape crosses only the blank left margin. Leave 3/3
  // and the inspector's mark in the open, even on the phone.
  f.polygon('sand',[[-.086,-.036,.813],[-.035,-.047,.813],[-.02,.012,.813],[-.071,.023,.813]]);
 }
}
