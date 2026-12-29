import {entryOrder,exitDoor,direction} from './screening-route.js';
import {readers} from './screening-desk.js';
import {conveyors} from './screening-belts.js';
import {screeningBeam} from './screening-light.js';
import {counterFaces} from './screening-counter.js';
import {lampTrim,joinRibs} from './screening-wells.js';
import {roomEnamel} from './room-enamel.js';
import {buildInTurns} from '../v2/yield-to-page.js';
import {paint as p,fonts} from '../album.js';

// The desk edge of the room is the side with the only door. The
// centre is always an unobstructed way back from the collection belts.
export const screeningRoom='d02-security-2';
export const lanes=[-10,-5,5,10];

export function screening(rooms,bands,compact=false){
 return buildInTurns(screeningSteps(rooms,bands,compact));
}
export function* screeningSteps(rooms,bands,compact){
 const room=rooms.find(r=>r.id===screeningRoom);
 if(!room)return [];
 const shop=roomEnamel(room,bands,compact,[
  'ink','ocean','sky','flight','teal','paper','lavender','frost','opal','orange','gilt','custard','chalk','warmPool',
  'cedar','walnut','clay','oak'
 ]);
 if(!shop)return [];
 yield;
 const letters=positions(shop.sheet);
 const intake=stepPlate(shop.sheet,1,'INTAKE');
 const exit=stepPlate(shop.sheet,3,'EXIT');
 exitDoor(shop,exit);
 for(let lane=0;lane<4;lane+=2){
  intakeHeader(shop,(lanes[lane]+lanes[lane+1])*.5,letters.slice(lane,lane+2),intake,exit);
 }
 yield;
 const sense=stepPlate(shop.sheet,2,'INSPECTION');
 entryOrder(shop,[intake,sense,exit]);
 for(const [i,x] of lanes.entries()){
  inspectionGate(shop,x,letters[i],sense);
  postFace(shop,x);
 }
 yield;
 readers(shop,lanes,letters);
 yield;
 conveyors(shop,lanes,letters);
 yield;
 screeningBeam(shop,lanes);
 counterFaces(shop,lanes);
 yield;
 lampTrim(shop,room);
 joinRibs(shop,room);
 // The opal print meets the deck and the projected walker shadows.
 // All three need the same lavender and the same display whites.
 yield;
 const pieces=shop.finish();
 for(const piece of pieces)piece.printed=true;
 return pieces;
}

// The mark on the counter is the punched corner of a boarding slip.
// Follow the same cut at each of the three parts of the trip. Numbers
// are steps. The letter above the desk stays with the gate and belt.
function stepPlate(sheet,step,title){
 const face=sheet(g=>{
  g.fillStyle=p.teal;
  g.fill(new Path2D('M11 11H109V41Q88 48 109 63V91L85 115H11Z'));
  g.textAlign='center';
  g.fillStyle=p.ink;g.font='900 99px '+fonts.title;
  g.fillText(String(step),58,98,77);
  g.fillStyle=p.paper;g.font='900 94px '+fonts.title;
  g.fillText(title,310,98,359);
 });
 return face(2,4,506,119);
}

function positions(sheet){
 const marks=sheet(g=>{
  g.font='900 114px '+fonts.title;
  g.textAlign='center';g.fillStyle=p.paper;
  for(let i=0;i<4;i++)g.fillText('ABCD'[i],63+128*i,105,108);
 });
 return [0,1,2,3].map(i=>marks(128*i+2,2,124,124));
}

// Shallow cassettes over the two pairs of desks, with letters on the
// desk centrelines. The ceiling carries their weight. There is no added
// foot in the queue or in the seated operator's space.
const intakeRail={at:12.34,half:3.52,front:.38,low:2.478};
function intakeHeader(shop,x,letters,name,exit){
 const {at,half,front,low}=intakeRail;
 const soffit=shop.face((u,v,h)=>shop.point(x+u,h,at+v));
 const panel=shop.upright(x,at+front,0,1);
 const rear=shop.upright(x,at-front,0,-1);
 const {rect:r}=panel;
 for(const s of [-1,1]){
  const end=shop.upright(x+s*half,at,s,0);
  end.rect('ink',-front,low,front,3.414);
  end.rect('flight',-.318,low+.075,.318,3.234,.007);
  end.rect('sky',-.32,3.14,.32,3.196,.012);
  end.rect('ocean',-.232,2.73,.232,2.928,.013);
  end.rect('teal',-.225,2.77,.206,2.886,.017);
 }
 for(const face of [panel,rear]){
  face.rect('ink',-half,low,half,3.414);
  face.rect('flight',-half+.012,3.278,half-.012,3.409,.008);
  face.rect('sky',-half+.012,3.283,half-.012,3.321,.011);
  face.rect('ocean',-half+.065,low+.021,half-.065,low+.079,.013);
  for(const s of [-1,1]){
   const c=s*3.265;
   face.rect('sky',c-.089,low+.051,c+.089,3.41,.017);
   face.rect('flight',c-.072,low+.059,c+.059,3.408,.019);
   for(const y of [2.648,3.141])face.rect('ink',c-.035,y-.035,c+.035,y+.035,.023);
  }
 }
 r(name,-1.61,2.526,1.61,3.251,.018);
 // Reverse face reads from the belts. On the way back screen right
 // points to port, so +x lanes point right towards the middle.
 const turn=Math.sign(x);
 rear.rect(exit,-1.067-.301*turn,2.57,1.067-.301*turn,3.223,.018);
 direction(rear,1.336*turn,2.89,turn,.632,.023);
 // Hinged lane indicators can be read in either direction.
 for(const [i,l] of letters.entries()){
  const side=i*2-1,a=side*2.5;
  for(const f of [panel,rear]){
   const c=f===panel?a:-a;
   f.rect('sky',c-.468,2.531,c+.468,3.244,.015);
   f.rect('ink',c-.448,2.549,c+.448,3.222,.018);
   f.rect(l,c-.325,2.567,c+.325,3.206,.022);
   f.rect('teal',c-.283,2.511,c+.283,2.576,.027);
  }
  r('sky',side*1.745-.013,2.641,side*1.745+.013,3.13,.021);
 }
 soffit.rect('ink',-half,-front,half,front,low);
 soffit.rect('ocean',-3.15,-.29,3.15,.29,low-.006);
 soffit.rect('teal',-2.927,-.21,2.927,.21,low-.011);
 soffit.rect('frost',-2.87,-.16,2.87,.16,low-.014);
}

// The sensor heads stop at the original header. The underside of
// the bar is at 2.525 and the nominal gap between the two posts is 2.20 m.
function inspectionGate(shop,x,letter,label){
 const head=shop.upright(x,0,0,1),tail=shop.upright(x,0,0,-1);
 for(const f of [head,tail]){
  const {rect:r}=f;
  r('ink',-1.516,2.526,1.516,2.90,.207);
  r('sky',-1.51,2.84,1.51,2.881,.212);
  r('ocean',-1.51,2.54,1.51,2.62,.214);
  r('ink',-1.119,2.528,1.119,2.968,.221);
  r('flight',-1.085,2.925,1.085,2.949,.225);
  r('teal',-.84,2.531,.84,2.553,.227);
  if(f===head)r(label,-1.025,2.563,1.025,2.913,.228);
  else returnLens(f,Math.sign(x));
  for(const hand of [-1,1]){
   const c=1.3*hand;
   r('ink',c-.199,2.25,c+.199,2.903,.224);
   r('sky',c-.197,2.428,c+.197,2.859,.227);
   r('ink',c-.185,2.443,c+.185,2.844,.232);
   r(letter,c-.173,2.472,c+.173,2.818,.237);
   r('teal',c-.172,2.281,c+.172,2.393,.228);
   r('frost',c-.152,2.326,c+.152,2.393,.232);
  }
 }
 // Closed edges instead of a floating display face. Edge-on
 // the reveal remains visible all the way to the frame.
 for(const dir of [-1,1]){
  const e=shop.upright(x+dir*1.515,0,dir,0);
  e.rect('ink',-.225,2.251,.225,2.902);
  e.rect('ocean',-.147,2.356,.147,2.773,.004);
  e.rect('teal',-.16,2.45,.16,2.516,.008);
  shop.upright(x+dir*1.119,0,dir,0).rect('ink',-.221,2.859,.221,2.965);
 }
 shop.floor(x,0).rect('ocean',-1.119,-.221,1.119,.221,2.968);
 const lip=shop.face((u,v,h)=>shop.point(x+u,h,v));
 lip.rect('ink',-1.104,-.221,1.104,.221,2.521);
 lip.rect('ocean',-1.067,-.172,1.067,.172,2.516);
 lip.rect('teal',-.911,-.059,.911,.059,2.513);
 lip.rect('frost',-.869,-.036,.869,.036,2.509);
}

// The blank reverse of the sensor has room for one instruction.
// Follow the lit chevrons back to the open centre. On the way
// back from trays the room's +x is the viewer's left.
function returnLens(panel,hand){
 for(const j of [-1,0,1]){
  const c=hand*(j*.39);
  const iris=j===1?'frost':'teal';
  for(const side of [-1,1]){
   const a=[c-.156*hand,2.732+.141*side,.229];
   const b=[c+.016*hand,2.732+.141*side,.229];
   const d=[c+.177*hand,2.732,.229];
   const e=[c+.005*hand,2.732,.229];
   panel.polygon(iris,side*hand>0?[e,d,b,a]:[a,b,d,e]);
  }
 }
}

// The four lights in each prepared scanner are a vertical set of
// photocells. Use their heights here as well as in the plain mobile
// post. Retain the pale rolled edge of the existing housing.
function postFace(shop,x){
 for(const side of [-1,1]){
  const c=x+side*1.3;
  const front=shop.upright(c,0,0,1),back=shop.upright(c,0,0,-1);
  for(const f of [front,back]){
   const r=f.rect;
   r('ink',-.181,.034,.181,2.266,.211);
   r('ocean',-.161,.24,.161,2.104,.214);
   r('ink',-.136,.384,.136,2.061,.216);
   for(let i=0;i<4;i++){
    const h=(.32+i*.105)*2.6;
    r('sky',-.114,h-.087,.114,h+.087,.219);
    r('ink',-.106,h-.074,.106,h+.074,.222);
    r('teal',-.086,h-.045,.086,h+.052,.224);
    r(i===3?'opal':'frost',-.086,h+.018,.086,h+.052,.227);
   }
   r('teal',-.008,.533,.008,.714,.223);
   f.polygon('teal',[[-.094,.606,.223],[0,.701,.223],[0,.754,.223],[-.094,.66,.223]]);
   f.polygon('teal',[[0,.701,.223],[.094,.606,.223],[.094,.66,.223],[0,.754,.223]]);
   // A removable plinth with a toe guard and two keeper screws.
   r('sky',-.188,.07,.188,.28,.218);
   r('flight',-.189,.238,.189,.265,.221);
   for(const dx of [-.117,.117])r('ink',dx-.022,.127,dx+.022,.172,.223);
   r('teal',-.105,1.896,.105,1.935,.222);
  }
  for(const dir of [-1,1]){
   const f=shop.upright(c+dir*(dir===side ? .201 : .186),0,dir,0);
   const r=f.rect;
   r('ink',-.169,.054,.169,.275,.003);
   r('sky',-.17,.084,.17,.225,.006);
   r('ink',-.179,2.279,.179,2.501,.004);
   if(side===dir){
    r('ocean',-.134,.36,.134,2.207,.006);
    r('flight',-.108,.398,.108,2.189,.008);
    for(let i=0;i<4;i++)r('sky',-.076,.52+i*.083,.076,.566+i*.083,.011);
   }else receiver(f);
  }
 }
}

// A narrow receiver runs between the real four sensor stations. Along
// the inner side the visible enamel is at 200 mm from the post axis.
// The prepared scanner's own lens projects to 204.5 mm. Keep even
// the topmost print layer within that profile in both payloads.
function receiver(face){
 const r=face.rect;
 r('ink',-.128,.35,.128,2.208,.0155);
 r('sky',-.107,.399,.107,2.132,.0161);
 r('ocean',-.094,.412,.094,2.106,.0165);
 r('teal',-.017,.479,.017,2.066,.0169);
 for(let i=0;i<4;i++){
  const h=(.32+i*.105)*2.6;
  r('ink',-.107,h-.079,.107,h+.079,.0173);
  r('teal',-.077,h-.042,.077,h+.045,.0178);
  r('opal',-.077,h-.012,.077,h+.02,.0182);
 }
}
