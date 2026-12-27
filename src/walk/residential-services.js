import {airingBay} from './laundry-line.js';
import {washShelf} from './laundry-shelf.js';
import {laundryPair} from './laundry-cycles.js';
import {bayReturn} from './service-return.js';
import {parcelStation} from './parcel-station.js';
import {bandOf} from './collision.js';
import {registerBay,serviceLight,sortingLamp,washLamp} from './service-light.js';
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

export function* serviceSteps(rooms,bands,compact,colliders){
 const pages=[],masters=new Map();
 for(const room of rooms){
  const kind=/^neighborhood-\d+-(parcels|laundry)$/.exec(room.id)?.[1];
  if(!kind||room.door?.outward?.[0]!==1)continue;
  const band=bands.get(bandOf(room.y+.25));
  if(!band)continue;
  const back=Math.min(...room.polygon.map(p=>p[0])),zs=room.polygon.map(p=>p[1]);
  const centre=(Math.min(...zs)+Math.max(...zs))*.5;
  // The refit can move a room without moving its old frame. The supply
  // shelf is on the new centre. Only print a full-depth cabinet when
  // addServiceFurnishings actually found a clear site underneath.
  if(!compact){
   const body=colliders?.groups.find(g=>g.name==='ship-finish-service-'+kind);
   const fitted=body?.items.some(({matrix:{elements:m}})=>
    Math.abs(m[13]-room.y)<.01&&Math.abs(m[12]-back-.55)<.01&&Math.abs(m[14]-centre)<.01);
   if(!fitted)continue;
  }
  const lamp=kind==='parcels'?sortingLamp:washLamp;
  registerBay(room,lamp);
  if(!masters.has(kind)){
   // Local +Z goes from the cabinet to the mouth, local +X across.
   const frame={origin:[0,0,0],yaw:Math.PI};
   const shop=roomEnamel({...room,frame},bands,compact,stocks,{pool:lamp.deck});
   if(kind==='parcels'){
    yield* parcelCase(shop,compact);
    yield;
    const walls=wallKit(shop);
    parcelStation(walls,room);
    bayReturn(walls,room);
   }else{
    const lower=cabinet(shop,compact);
    yield* laundryPair(shop,lower);
    yield;
    yield* washShelf(shop,lower);
    yield;
    const walls=wallKit(shop);
    airingBay(walls);
    bayReturn(walls,room);
   }
   serviceLight(shop,compact,lamp);
   masters.set(kind,shop.finish());
  }
  for(const page of masters.get(kind)){
   const geometry=page.o.geometry.clone().translate(back,room.y,centre);
   pages.push({...page,band,printed:true,lining:page.platePrint,o:{...page.o,geometry}});
  }
  yield;
 }
 return pages;
}

// There is 35 cm between the body centre and the inside of a
// service-bay wall. In first person the lens advances by 12 cm.
// Performance's 20 cm near plane still needs to see the label
// at a full stop. Seat the wall fittings in the cavity and keep
// each printed layer in its authored order across the last 18 mm.
function wallKit(shop){
 const reveal=d=>.051+.18*(d-.05);
 return {
  sheet:shop.sheet,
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
 function box(left,bottom,right,top,d,rear,front,edge='ocean',lip='flight'){
  side.rect(front,left,bottom,right,top,d);
  for(const x of [left,right]){
   const a=x===left?rear:d,b=x===left?d:rear;
   side.polygon(edge,[[x,bottom,a],[x,bottom,b],[x,top,b],[x,top,a]]);
  }
  side.polygon(lip,[[left,top,d],[right,top,d],[right,top,rear],[left,top,rear]]);
  side.polygon('ink',[[left,bottom,rear],[right,bottom,rear],[right,bottom,d],[left,bottom,d]]);
 }
 return {...side,box};
}

// Draw the *same* three parcels as the shallow upper rack. The middle
// one lost its band. Someone has tied it again and kept the counterfoil
// on drawer 02. All twelve drawers keep their original pull centres.
function* parcelCase(shop,compact){
 const {rect,box,polygon}=cabinet(shop,compact);
 const head=shop.sheet(parcelTitle);
 const front=shop.sheet(drawerFaces),numbers=shop.sheet(drawerNumbers);
 yield;
 const parcels=shop.sheet(wrappers);
 const slip=shop.sheet(counterfoil);
 // Splayed head, with the sorting shelf set back into its shadow.
 box(-.998,2.064,.998,2.498,.331,.09,'ink','sky');
 rect(head(),-.983,2.077,.983,2.486,.338);
 rect('ocean',-.86,2.502,.36,2.55,.21);
 rect('paper',-.79,2.511,-.35,2.53,.22);
 box(-.58,1.18,.58,2.062,.161,.085,'key');
 for(const s of [-1,1]){
  const x=s*.54;
  box(x-.026,1.61,x+.026,2.071,.245,.11,'flight');
  const wing=[[s*.566,1.609,.196],[s*.776,1.609,.196],[s*.945,2.064,.196],[s*.566,2.064,.196]];
  polygon('ink',s>0?wing:wing.reverse());
  const flank=[[s*.58,1.62,.202],[s*.766,1.62,.202],[s*.921,2.051,.202],[s*.58,2.051,.202]];
  polygon('sky',s>0?flank:flank.reverse());
 }
 for(const y of [1.65,2.05]){
  box(-.58,y-.024,.58,y+.024,.435,.14,'ink','ocean','flight');
  rect('flight',-.565,y-.011,.565,y+.018,.441);
 }
 for(let i=0;i<3;i++){
  const x=(i-1)*.3335;
  // Edges of the physical kraft boxes stand slightly in front of the
  // uprights. Printed flaps meet the tape across the folded return.
  box(x-.145,1.689,x+.145,1.901,.378,.173,'walnut',i===1?'clay':'sand','sand');
  rect(parcels(i*170+3,3,164,122),x-.142,1.692,x+.142,1.899,.382);
 }
 yield;
 if(compact)box(-1.033,.045,1.033,1.627,.862,.02,'ink','ocean','ink');
 for(let i=0;i<12;i++){
  const col=i%3,row=Math.floor(i/3),u=(col-1)*.69,y=1.44-row*.38;
  rect(front(4+(col===1?256:0),1,248,126),u-.331,y-.177,u+.331,y+.177,.894);
  const n=i>1?i-1:i;
  const label=i===1?numbers(347,7,162,114):numbers(n%6*56+1,Math.floor(n/6)*42+2,54,38);
  rect(label,u-(i===1 ? .255:.285),y+.047,u-(i===1 ? .162:.182),y+.129,.898);
  rect(numbers(i%4*84+3,87+Math.floor(i/4)*14,72,8),u-(i===1 ? .151:.174),y+.064,u-.053,y+.112,.898);
  if(i===1){
   polygon('ink',[[u-.018,y+.035,.896],[u+.181,y+.051,.896],[u+.174,y+.139,.896],[u-.025,y+.123,.896]]);
   polygon(slip(4,4,504,120),[[-.033,y+.054,.902,0,0],[.188,y+.072,.902,1,0],[.182,y+.139,.902,1,1],[-.039,y+.121,.902,0,1]]);
   rect('flight',.204,y+.089,.277,y+.116,.898);
   rect('orange',.204,y+.067,.277,y+.092,.899);
  }
  // Let the real grip project into this recess on desktop.
  rect('paper',u-.076,y-.0305,u+.076,y-.0135,compact ? .911 : .9165);
 }
}

function parcelTitle(g){
 g.fillStyle=paint.key;g.fillRect(0,0,512,128);
 g.fillStyle=paint.ochre;g.fillRect(0,0,110,128);
 g.translate(55,64);
 // A parcel, one unfastened fold and the stripe of its paper band.
 g.strokeStyle=paint.key;g.lineWidth=5;
 g.beginPath();g.moveTo(-33,-15);g.lineTo(0,-34);g.lineTo(33,-15);
 g.lineTo(33,20);g.lineTo(0,39);g.lineTo(-33,20);g.closePath();
 g.moveTo(-33,-15);g.lineTo(0,4);g.lineTo(33,-15);
 g.moveTo(0,4);g.lineTo(0,39);g.moveTo(-33,-15);
 g.lineTo(-43,-30);g.lineTo(-10,-49);g.lineTo(0,-34);g.stroke();
 g.beginPath();g.moveTo(14,-23);g.lineTo(-17,-6);g.lineTo(-17,8);
 g.lineWidth=9;g.stroke();
 g.fillStyle=paint.paper;g.font='900 75px '+fonts.title;
 g.fillText('PARCELS',79,5,342);
 g.font='bold 24px '+fonts.label;
 g.fillStyle=paint.mint;g.fillText('COLLECTION',82,43);
 g.fillStyle=paint.sky;g.fillRect(247,24,4,22);
 g.font='bold 17px '+fonts.label;g.fillStyle=paint.flight;g.fillText('RESIDENT SERVICES',266,41,159);
}

function drawerFaces(g){
 for(const dark of [false,true]){
  g.save();g.translate(dark?256:0,0);
  g.fillStyle=paint.ink;g.fillRect(0,0,256,128);
  g.fillStyle=dark?paint.sky:paint.opal;g.fillRect(5,2,246,124);
  g.fillStyle=dark?paint.ocean:paint.lavender;g.fillRect(5,8,246,118);
  g.fillStyle=dark?paint.key:paint.paper;g.fillRect(8,5,240,115);
  g.fillStyle=paint.ink;g.fillRect(18,18,95,31);g.fillRect(201,20,31,15);
  g.fillStyle=dark?paint.sky:paint.flight;g.fillRect(205,24,23,7);
  g.fillStyle=dark?paint.ocean:paint.lavender;
  g.beginPath();g.moveTo(94,70);g.lineTo(165,70);g.lineTo(178,98);g.lineTo(108,98);g.fill();
  g.fillStyle=paint.ink;g.fillRect(91,60,74,27);
  g.fillStyle=paint.sky;g.fillRect(94,83,68,3);
  g.fillStyle=paint.flight;g.fillRect(98,73,60,5);
  for(const u of [22,230]){
   g.fillStyle=dark?paint.sky:paint.ocean;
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
 g.fillStyle=paint.ink;g.font='bold 32px '+fonts.label;
 g.fillText('SHIFT',370,55);g.fillText('02',393,95);
 g.fillStyle=paint.clay;
 for(let y=8;y<120;y+=15)g.fillRect(338,y,4,8);
 g.translate(36,32);g.transform(1,-.03,-.18,1,0,0);
 g.lineWidth=6;g.strokeStyle=paint.ocean;
 g.beginPath();
 g.moveTo(8,68);g.lineTo(9,7);g.quadraticCurveTo(77,-6,14,36);g.lineTo(50,71);
 g.moveTo(104,40);g.lineTo(130,38);g.moveTo(135,7);g.lineTo(176,5);
 g.moveTo(153,7);g.lineTo(154,67);g.moveTo(200,7);g.lineTo(198,66);
 for(const x of [58,219]){
  g.moveTo(x+19,8);g.lineTo(x,8);g.lineTo(x,65);g.lineTo(x+27,64);
  g.moveTo(x,34);g.lineTo(x+17,33);
 }
 g.moveTo(261,65);g.lineTo(262,8);g.bezierCurveTo(318,8,302,68,261,65);g.stroke();
}
