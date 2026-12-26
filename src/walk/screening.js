import {roomEnamel} from './room-enamel.js';
import {paint as p,fonts} from '../album.js';

// The desk edge of the room is the side with the only door. The
// centre is always an unobstructed way back from the collection belts.
export const screeningRoom='d02-security-2';
export const lanes=[-10,-5,5,10];

export function screening(rooms,bands,compact=false){
 const room=rooms.find(r=>r.id===screeningRoom);
 if(!room)return [];
 const shop=roomEnamel(room,bands,compact,[
  'ink','ocean','sky','flight','teal','paper','lavender','frost','opal','orange','gilt','custard'
 ]);
 if(!shop)return [];
 const letters=positions(shop.sheet);
 const intake=stepPlate(shop.sheet,1,'INTAKE');
 for(let lane=0;lane<4;lane+=2){
  intakeHeader(shop,(lanes[lane]+lanes[lane+1])*.5,letters.slice(lane,lane+2),intake);
 }
 return shop.finish();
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
function intakeHeader(shop,x,letters,name){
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
