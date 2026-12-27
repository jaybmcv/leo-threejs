import {BufferGeometry} from 'three';
import finish from '../plan/ship-finish-register.json' with {type:'json'};
import {wingTools} from './wing-tools.js';
import {fitsWing,wingHousekeeping} from './wing-housekeeping.js';
import {frontFits,phoneBayFront,wingEntry} from './service-front.js';
import {linenWalls} from './linen-walls.js';
import {linenCounter} from './linen-counter.js';
import {airingBay} from './laundry-line.js';
import {washShelf} from './laundry-shelf.js';
import {laundryPair} from './laundry-cycles.js';
import {bayReturn} from './service-return.js';
import {parcelStation} from './parcel-station.js';
import {bandOf} from './collision.js';
import {registerBay,serviceLight,sortingLamp,washLamp,linenLamp,wingLamp} from './service-light.js';
import {roomEnamel} from './room-enamel.js';
import {buildInTurns} from '../v2/yield-to-page.js';
import {paint,fonts} from '../album.js';

// The service rooms face +X. u runs to the visitor's right, v up,
// d from the rear wall into the room. Build once per type and share
// both the pictured sheets and the swatches across neighbourhoods.
const stocks=[
 'key','ink','paper','porcelain','sky','flight','lavender','ocean',
 'teal','mint','frost','opal','orange','sand','clay','walnut','stoneware'
];

export function serviceEnamel(rooms,bands,colliders){
 return buildInTurns(serviceSteps(rooms,bands,false,colliders));
}

// The desktop merger and isolated room checks consume world coordinates.
export function serviceSteps(rooms,bands,compact,colliders){
 return placements(rooms,bands,compact,colliders,false);
}

// The late phone merger writes the final position array itself. Carry
// one local copy of each sheet to that point, even for a hundred rooms.
export function phoneServiceSteps(rooms,bands){
 return placements(rooms,bands,true,null,true);
}

function* placements(rooms,bands,compact,colliders,local){
 const pages=[],masters=new Map();
 for(const room of rooms){
  const wing=/^d\d+-housekeeping-/.test(room.id);
  const kind=wing?'housekeeping':/^neighborhood-\d+-(parcels|laundry|linen)$/.exec(room.id)?.[1];
  if(!kind||room.door?.outward?.[0]!==1)continue;
  const band=bands.get(bandOf(room.y+.25));
  if(!band)continue;
  const back=Math.min(...room.polygon.map(p=>p[0])),zs=room.polygon.map(p=>p[1]);
  const centre=(Math.min(...zs)+Math.max(...zs))*.5;
  const span=Math.max(...zs)-Math.min(...zs);
  const length=room.door.center[0]-back;
  if(wing&&!fitsWing(room,length,span,centre,compact))continue;
  // The refit can move a room without moving its old frame. The supply
  // shelf is on the new centre. Only print a full-depth cabinet when
  // addServiceFurnishings actually found a clear site underneath.
  if(!compact){
   const body=colliders?.groups.find(g=>g.name==='ship-finish-service-'+kind);
   const fitted=body?.items.some(({matrix:{elements:m}})=>
    Math.abs(m[13]-room.y)<.01&&Math.abs(m[12]-back-.55)<.01&&Math.abs(m[14]-centre)<.01);
   if(!fitted)continue;
  }
  const lamp=wing?wingLamp:kind==='parcels'?sortingLamp:kind==='linen'?linenLamp:washLamp;
  registerBay(room,lamp);
  // A runner can meet the hall only through the wide central
  // opening. Never borrow one from another deck on a shifted bay.
  const centred=(compact||kind==='linen')&&frontFits(room,back,centre);
  const lined=compact&&centred,toHall=!compact&&centred&&kind==='linen';
  const master=lined?kind+'-lined':toHall?kind+'-hall':kind;
  if(!masters.has(master)){
   // Local +Z goes from the cabinet to the mouth, local +X across.
   const frame={origin:[0,0,0],yaw:Math.PI};
   const palette=lamp===linenLamp?stocks.concat('causeway'):stocks;
   const shop=roomEnamel({...room,frame},bands,compact,palette,{pool:lamp.deck},kind==='parcels'||kind==='laundry'||compact&&kind==='linen');
   const walls=wallKit(shop,lined||wing&&compact);
   if(wing){
    yield* wingHousekeeping(shop,cabinet(shop,compact),compact);
    yield;
    wingTools(walls,span/2);
   }else if(kind==='parcels'){
    yield* parcelCase(shop,compact);
    yield;
    parcelStation(walls,room);
   }else if(kind==='linen'){
    const marks=yield* linenCounter(shop,cabinet(shop,compact),compact);
    yield;
    linenWalls(walls,marks);
   }else{
    const lower=cabinet(shop,compact);
    yield* laundryPair(shop,lower,compact);
    yield;
    const title=yield* washShelf(shop,lower,compact);
    yield;
    airingBay(walls,title);
   }
   if(!wing)bayReturn(walls,room);
   serviceLight(shop,compact,lamp,span/2,length,toHall);
   if(lined)phoneBayFront(shop,room);
   const sheets=shop.finish();
   if(wing){
    // The counter stays on the room centre. Move only the jambs and
    // return with the door. The mobile lining belongs to the centred
    // door in that layout, so there too one template fits both hands.
    const entry=roomEnamel({...room,frame},bands,compact,stocks);
    bayReturn(wallKit(entry),room);
    wingEntry(entry,room,compact,length);
    sheets.push(...entry.finish().map(page=>({...page,atDoor:true})));
   }
   masters.set(master,sheets);
  }
  const origin=[back,room.y,centre];
  const door=wing ? [back,room.y,room.door.center[2]] : origin;
  for(const page of masters.get(master)){
   // Only the white residential decks break their blue street at
   // this landing. Deck 6's public band is already continuous and
   // the upper liner decks change to sand. Phone halls keep tile.
   if(page.platePrint==='landing'&&finish.decks[room.deck]!=='white')continue;
   const at=page.atDoor?door:origin;
   const entry={...page,band,printed:true,lining:!!page.platePrint};
   if(local)entry.printOrigin=at;
   else entry.o={...page.o,geometry:movePrint(page.o.geometry,...at)};
   pages.push(entry);
  }
  yield;
 }
 return pages;
}

// Only positions change along the wing. One copy of the UVs and
// index per original page lasts until the signs are packed. No room
// objects from this step live in the scene.
function movePrint(source,x,y,z){
 const geometry=new BufferGeometry();
 geometry.setAttribute('uv',source.attributes.uv);
 geometry.setIndex(source.index);
 const position=source.attributes.position.clone(),a=position.array;
 for(let i=0;i<a.length;i+=3){
  a[i]+=x;
  a[i+1]+=y;
  a[i+2]+=z;
 }
 return geometry.setAttribute('position',position);
}

// There is 35 cm between the body centre and the inside of a
// service-bay wall. In first person the lens advances by 12 cm.
// Performance's 20 cm near plane still needs to see the label
// at a full stop. Seat the wall fittings in the cavity and keep
// each printed layer in its authored order across the last 18 mm.
function wallKit(shop,lined=false){
 // Move the backing prints above the 52.8 mm phone lining. Meet
 // the old curve exactly at 75 mm, leaving the handles in place.
 const reveal=d=>lined&&d<.075 ? .0535+.08*(d-.05) : .051+.18*(d-.05);
 return {
  sheet:shop.sheet,inset:shop.inset,
  upright:(x,z,nx,nz)=>shop.upright(x,z,nx,nz,reveal)
 };
}

// At a phone wall the walker can get within 40 cm of the structure.
// Return the enamel into a shallow recess. Desktop has the full case,
// handles, shelf and collision stops. Keep all trims inside their depth.
function cabinet(shop,compact){
 // The room boundary is the mid-plane of a 100 mm wall. Begin the
 // shallow case on its inner face so even the shelf back is visible.
 const side=shop.face((u,v,d)=>[compact ? .05+d*.085 : d,v,-u]);
 function casing(left,bottom,right,top,d,rear,front,edge='ocean'){
  side.rect(front,left,bottom,right,top,d);
  for(const x of [left,right]){
   const a=x===left?rear:d,b=x===left?d:rear;
   side.polygon(edge,[[x,bottom,a],[x,bottom,b],[x,top,b],[x,top,a]]);
  }
 }
 function box(left,bottom,right,top,d,rear,front,edge='ocean',lip='flight'){
  casing(left,bottom,right,top,d,rear,front,edge);
  side.polygon(lip,[[left,top,d],[right,top,d],[right,top,rear],[left,top,rear]]);
  side.polygon('ink',[[left,bottom,rear],[right,bottom,rear],[right,bottom,d],[left,bottom,d]]);
 }
 return {...side,casing,box};
}

// Draw the *same* three parcels as the shallow upper rack. The middle
// one lost its band. Someone has tied it again and kept the counterfoil
// on drawer 02. All twelve drawers keep their original pull centres.
function* parcelCase(shop,compact){
 const {rect,box,polygon}=cabinet(shop,compact);
 const head=shop.sheet(parcelTitle);
 const front=shop.sheet(g=>drawerFaces(g,compact)),numbers=shop.sheet(drawerNumbers);
 yield;
 const parcels=shop.sheet(wrappers),ends=shop.inset(cartonEnds);
 const slip=shop.sheet(counterfoil);
 // Splayed head, with the sorting shelf set back into its shadow.
 box(-.998,2.064,.998,2.716,.331,.09,'ink','sky');
 rect(head(),-.983,2.077,.983,2.704,.338);
 rect('ocean',-.86,2.721,.36,2.761,.21);
 rect('paper',-.79,2.73,-.35,2.75,.22);
 // The inset has rails, posts and a back wall. No need to close
 // a second box behind it. The desktop retains the full recess.
 if(compact)rect('key',-.58,1.18,.58,2.062,.161);
 else box(-.58,1.18,.58,2.062,.161,.085,'key');
 for(const s of [-1,1]){
  const x=s*.54;
  // Bring the front posts to the rolled shelf edge. At a close
  // oblique view they must stand in front of the cartons.
  box(x-.026,1.61,x+.026,2.071,.437,.11,'ocean','sky');
  const wing=[[s*.566,1.609,.196],[s*.776,1.609,.196],[s*.945,2.064,.196],[s*.566,2.064,.196]];
  polygon('ink',s>0?wing:wing.reverse());
  const flank=[[s*.58,1.62,.202],[s*.766,1.62,.202],[s*.921,2.051,.202],[s*.58,2.051,.202]];
  polygon('sky',s>0?flank:flank.reverse());
 }
 for(const y of [1.65,2.05]){
  box(-.58,y-.024,.58,y+.024,.435,.14,'ink','ocean','flight');
  rect('flight',-.565,y-.011,.565,y+.018,.441);
 }
 // Let each parcel sit on the rail it came in on. No. 02
 // has been brought forward to be tied again. Its string
 // continues across the two returns behind the knot. Keep all
 // three wrappers out in front of the original desktop tape.
 const rack=[
  [-.334,.147,1.906,.383,'porcelain'],
  [-.005,.157,1.918,.423,'sand'],
  [.334,.148,1.964,.392,'sand']
 ];
 const ledge=1.65+.024;
 for(const [i,[x,w,top,d,lip]] of rack.entries()){
  const l=x-w,r=x+w;
  rect('walnut',l,ledge,r,top,d);
  polygon(lip,[[l,top,d],[r,top,d],[r,top,.173],[l,top,.173]]);
  polygon('ink',[[l,ledge,.173],[r,ledge,.173],[r,ledge,d],[l,ledge,d]]);
  rect(parcels(i*170+3,3,164,122),l,ledge+.003,r,top-.002,d+.002);
  for(const s of [-1,1]){
   const end=i===1?(s<0?1:2):i===0?0:3;
   const u=x+s*w;
   const flap=[[u,ledge,d,0,0],[u,ledge,.173,1,0],[u,top,.173,1,1],[u,top,d,0,1]];
   // Account for the ink left at the top and bottom of the face.
   const a=122/(top-ledge-.005);
   polygon(ends(128*end+3,3-.002*a,122,122+.005*a),s>0?flap:flap.reverse());
  }
 }
 yield;
 if(compact){
  // Inside the shallow phone case give the drawers a common pair of
  // metal runners. The left lip catches the lamp, the right rolls
  // back into the side. Keep them behind the handles at a full stop.
  box(-1.033,.045,1.033,1.627,.682,.02,'ink','ocean','ink');
  rect('key',-.995,.041,.995,.117,.695);
  // Turn the return up to meet the worktop. Leave daylight between
  // the foremost edge and the high corner of the pinned ticket.
  rect('ocean',-1.031,1.606,1.031,1.618,.906);
  polygon('sky',[[-1.031,1.618,.906],[1.031,1.618,.906],[1.031,1.627,.682],[-1.031,1.627,.682]]);
  for(const s of [-1,1]){
   const edge=[[s*.994,.13,.905],[s*1.033,.069,.682],[s*1.033,1.627,.682],[s*.994,1.606,.905]];
   polygon(s<0?'sky':'ocean',s<0?edge.reverse():edge);
  }
 }else{
  // One rolled lip across all three files. Cover the individual
  // chamfer returns just behind the faces of the top drawers.
  polygon('ink',[[-1.033,1.618,.893],[1.033,1.618,.893],
   [1.033,1.629,.834],[-1.033,1.629,.834]]);
  rect('key',-1.033,1.612,1.033,1.618,.893);
 }
 // Seat the face 15 mm behind the runner on phones. The hand
 // still reaches the polished lip, now bent out from each pocket.
 const face=compact ? .712 : .892;
 for(let i=0;i<12;i++){
  const col=i%3,row=Math.floor(i/3),u=(col-1)*.69,y=1.44-row*.38;
  rect(front(4+(col===1?256:0),1,248,126),u-.332,y-.178,u+.332,y+.178,face);
  // On the blue drawers cut the thin ink edge of the plate
  // at the same scale as the numerals sitting on it.
  if(col===1){
   rect('ink',u-.264,y+.035,u-.074,y+.141,face+.0015);
   if(i===1)rect('ink',.219,y+.059,.301,y+.127,face+.0015);
  }
  const n=i>1?i-1:i;
  const label=i===1?numbers(347,7,162,114):numbers(n%6*56+1,Math.floor(n/6)*42+2,54,38);
  rect(label,u-(col===1 ? .247:.286),y+.047,u-(col===1 ? .156:.18),y+.129,face+.003);
  rect(numbers(i%4*84+3,87+Math.floor(i/4)*14,72,8),u-(col===1 ? .147:.169),y+.064,u-(col===1 ? .085:.077),y+.112,face+.003);
  if(i===1){
   const under=face+.004,lip=face+.010,t=y-(compact ? .016:0);
   polygon('ink',[[-.017,t+.039,under],[.203,t+.058,under],[.192,t+.148,under],[-.028,t+.129,under]]);
   polygon(slip(4,4,504,120),[[-.031,t+.054,lip,0,0],[.191,t+.073,lip,1,0],[.18,t+.162,lip,1,1],[-.042,t+.143,lip,0,1]]);
   rect('flight',.229,y+.091,.291,y+.117,face+.006);
   rect('orange',.229,y+.069,.291,y+.093,face+.007);
  }
  // Let the real grip project into this recess on desktop.
  if(compact)polygon('paper',[[u-.076,y-.0305,.911],[u+.076,y-.0305,.911],
   [u+.076,y-.0135,.715],[u-.076,y-.0135,.715]]);
  else rect('paper',u-.076,y-.0305,u+.076,y-.0135,.9165);
 }
}

function parcelTitle(g){
 g.fillStyle=paint.key;g.fillRect(0,0,512,128);
 g.fillStyle=paint.ochre;g.fillRect(0,0,146,128);
 g.save();g.translate(73,59);g.scale(1.2,.88);
 // A parcel, one unfastened fold and the stripe of its paper band.
 g.strokeStyle=paint.key;g.lineWidth=5;
 g.beginPath();g.moveTo(-33,-15);g.lineTo(0,-34);g.lineTo(33,-15);
 g.lineTo(33,20);g.lineTo(0,39);g.lineTo(-33,20);g.closePath();
 g.moveTo(-33,-15);g.lineTo(0,4);g.lineTo(33,-15);
 g.moveTo(0,4);g.lineTo(0,39);g.moveTo(-33,-15);
 g.lineTo(-43,-30);g.lineTo(-10,-49);g.lineTo(0,-34);g.stroke();
 g.beginPath();g.moveTo(14,-23);g.lineTo(-17,-6);g.lineTo(-17,8);
 g.lineWidth=9;g.stroke();
 g.restore();
 g.font='bold 20px '+fonts.label;
 g.fillStyle=paint.ink;g.fillText('COLLECTION',10,118,128);
 g.font='bold 29px '+fonts.label;
 g.fillStyle=paint.mint;g.fillText('RESIDENT SERVICES',166,36,324);
 g.fillStyle=paint.paper;g.font='900 76px '+fonts.title;
 g.fillText('PARCELS',162,109,329);
}

function drawerFaces(g,compact){
 for(const dark of [false,true]){
  g.save();g.translate(dark?256:0,0);
  // The real drawer supplies the rim. Return only its top and foot
  // in the print so there is no second outline inset from the bevel.
  g.fillStyle=dark?paint.watchBlue:paint.paper;g.fillRect(0,0,256,128);
  g.fillStyle=dark?paint.flight:paint.opal;g.fillRect(0,0,256,5);
  g.fillStyle=dark?paint.ocean:paint.lavender;g.fillRect(0,122,256,6);
  if(compact){
   // The phone shell has no drawer mouldings. Cut a bevel out
   // of the left edge and return it into the shaded underside.
   g.fillStyle=dark?paint.sky:paint.flight;
   g.beginPath();g.moveTo(0,0);g.lineTo(14,9);g.lineTo(14,118);g.lineTo(0,127);g.fill();
   g.fillStyle=dark?paint.ink:paint.sky;
   g.beginPath();g.moveTo(252,0);g.lineTo(252,128);
   g.lineTo(3,128);g.lineTo(13,119);g.lineTo(243,119);g.lineTo(243,8);g.fill();
   g.fillStyle=dark?paint.flight:paint.opal;g.fillRect(11,7,2,113);
  }
  if(dark){
   // The .219 to .301 marker sits in the same window on the
   // three drawers below 02. Clear its frame inside the bevel.
   g.fillStyle=paint.ink;g.fillRect(210,19,30,24);
   g.fillStyle=paint.sky;g.fillRect(214,23,22,11);
  }else{
   g.fillStyle=paint.ink;g.fillRect(17,15,87,36);g.fillRect(217,21,23,15);
   g.fillStyle=paint.flight;g.fillRect(220,24,17,7);
  }
  g.fillStyle=dark?paint.ocean:paint.lavender;
  g.beginPath();g.moveTo(94,70);g.lineTo(165,70);g.lineTo(178,98);g.lineTo(108,98);g.fill();
  g.fillStyle=paint.ink;g.fillRect(91,59,74,27);
  g.fillStyle=paint.sky;g.fillRect(94,84,68,2);
  for(const u of [22,230]){
   g.fillStyle=dark?paint.flight:paint.ocean;
   g.beginPath();g.arc(u,104,3,0,2*Math.PI);g.fill();
  }
  g.restore();
 }
}

function drawerNumbers(g){
 // The visitor can put their nose against No. 02. Give that number
 // the full page height. The code bars only need a few rows of pixels.
 g.fillStyle=paint.key;g.fillRect(0,0,512,128);
 for(let i=0;i<12;i++){
  const key=i===1,s=i>1?i-1:i;
  g.save();
  if(key){
   g.translate(344,1);g.scale(3,3);
  }else{
   g.translate(s%6*56,Math.floor(s/6)*42);
  }
  g.fillStyle=key?paint.ochre:paint.paper;g.fillRect(2,3,52,36);
  g.font='900 34px '+fonts.title;
  g.fillStyle=paint.ink;g.fillText(String(i+1).padStart(2,'0'),6,33,43);
  g.restore();
  g.fillStyle=paint.flight;
  const x=i%4*84+5,y=86+Math.floor(i/4)*14;
  const code=(i+1)<<1|0b1001000001;
  for(let k=0;k<10;k++)g.fillRect(x+k*7,y,code&(1<<k)?5:3,10);
 }
}

// Turn the same fold round each box. Four cuts from the swatch page
// suffice. The outer boxes use a single pattern on both ends. On the
// middle one the line climbs to the knot at a different height on
// each side. Start at the cut edges of the front (x = 3 and 167).
function cartonEnds(g){
 const colors=[paint.biscuit,paint.sand,paint.sand,paint.ochre];
 for(let i=0;i<4;i++){
  g.save();g.translate(i*128,0);
  g.fillStyle=colors[i];g.fillRect(0,0,128,128);
  g.fillStyle=paint.tuck;
  g.beginPath();g.moveTo(0,97);g.lineTo(24,119);g.lineTo(112,119);
  g.lineTo(128,94);g.lineTo(128,128);g.lineTo(0,128);g.fill();
  g.lineWidth=2;g.strokeStyle=paint.walnut;
  g.beginPath();g.moveTo(0,24);g.lineTo(128,24);
  g.moveTo(0,11);g.lineTo(18,24);g.lineTo(68,74);g.lineTo(119,24);g.stroke();
  if(i===1||i===2){
   const h=i===1?73-6*3/51:57+10*3/119;
   for(const core of [false,true]){
    g.lineWidth=core?3:7;g.strokeStyle=core?paint.paper:paint.walnut;
    g.beginPath();g.moveTo(0,h);g.lineTo(3,h);g.lineTo(125,64);g.lineTo(128,64);g.stroke();
   }
  }
  g.restore();
 }
}

function wrappers(g){
 for(let i=0;i<3;i++){
  g.save();g.translate(i*170,0);
  g.fillStyle=[paint.biscuit,paint.sand,paint.ochre][i];
  g.fillRect(0,0,170,128);
  g.fillStyle=paint.tuck;
  g.beginPath();g.moveTo(0,99);g.lineTo(22,119);g.lineTo(143,119);
  g.lineTo(170,89);g.lineTo(170,128);g.lineTo(0,128);g.fill();
  g.strokeStyle=paint.walnut;g.lineWidth=2;
  g.beginPath();g.moveTo(0,10);g.lineTo(18,24);g.lineTo(155,24);g.lineTo(166,15);
  g.moveTo(0,24);g.lineTo(170,24);g.stroke();
  if(i===1){
   g.fillStyle=paint.cedar;
   g.beginPath();g.moveTo(94,0);g.lineTo(133,0);g.lineTo(133,40);
   g.lineTo(115,31);g.lineTo(108,40);g.lineTo(94,36);g.fill();
   // A second band of twine and a short end where it was tied.
   for(const t of [false,true]){
    g.strokeStyle=t?paint.paper:paint.walnut;g.lineWidth=t?3:7;
    g.beginPath();g.moveTo(60,0);g.lineTo(51,67);g.lineTo(59,128);
    g.moveTo(0,73);g.lineTo(51,67);g.lineTo(170,57);
    g.moveTo(26,93);g.lineTo(51,67);g.bezierCurveTo(14,18,3,75,51,67);
    g.bezierCurveTo(93,26,92,85,51,67);g.lineTo(69,103);g.stroke();
   }
   g.translate(95,69);g.rotate(-.09);
   g.fillStyle=paint.paper;g.fillRect(0,0,58,42);
   g.fillStyle=paint.ink;g.font='900 35px '+fonts.title;g.fillText('02',7,34,47);
  }else{
   g.fillStyle=i?paint.sand:paint.walnut;g.fillRect(i?30:102,0,31,i?128:100);
   g.translate(i?87:19,i?48:41);g.rotate(i?-.05:.06);
   g.fillStyle=paint.vellum;g.fillRect(0,0,62,52);
   g.strokeStyle=paint.walnut;g.lineWidth=4;
   g.beginPath();
   if(i){
    g.moveTo(16,12);g.lineTo(48,12);g.quadraticCurveTo(48,28,32,29);
    g.quadraticCurveTo(16,28,16,12);g.moveTo(32,29);g.lineTo(32,41);
    g.moveTo(21,41);g.lineTo(43,41);
   }else{
    for(const x of [19,43]){
     g.moveTo(x-8,19);g.lineTo(x,10);g.lineTo(x+8,19);
     g.moveTo(x,11);g.lineTo(x,34);
    }
    g.moveTo(9,42);g.lineTo(53,42);
   }
   g.stroke();
  }
  g.restore();
 }
}

// A pencilled line on the tear-off claim check.
function counterfoil(g){
 g.fillStyle=paint.sand;g.fillRect(0,0,512,128);
 g.fillStyle=paint.chalk;g.fillRect(10,9,492,110);
 g.fillStyle=paint.ink;g.font='bold 37px '+fonts.label;
 g.fillText('SHIFT',374,51,113);g.fillText('02',403,101);
 g.fillStyle=paint.clay;
 for(let y=9;y<120;y+=18)g.fillRect(357,y,5,10);
 g.translate(37,25);g.transform(1,-.025,-.142,1.15,0,0);
 g.lineJoin='round';g.lineCap='round';g.lineWidth=12.5;g.strokeStyle=paint.key;
 g.beginPath();
 // Keep the diagonal of the R clear of the next downstroke.
 g.moveTo(4,68);g.lineTo(5,7);g.quadraticCurveTo(73,-6,10,36);g.lineTo(42,70);
 g.moveTo(105,40);g.lineTo(126,38);g.moveTo(139,7);g.lineTo(180,5);
 g.moveTo(157,7);g.lineTo(158,67);g.moveTo(200,7);g.lineTo(198,66);
 for(const x of [62,219]){
  g.moveTo(x+19,8);g.lineTo(x,8);g.lineTo(x,65);g.lineTo(x+27,64);
  g.moveTo(x,34);g.lineTo(x+17,33);
 }
 g.moveTo(266,65);g.lineTo(267,8);g.bezierCurveTo(319,8,315,68,266,65);g.stroke();
}
