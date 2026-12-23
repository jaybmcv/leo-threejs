import {observationScales,trackingHead,bearingLamp,horizonRail,readingContact,nightLogs,floorSight,starLight,lantern} from './observation-sight.js';
import {skyFinder,finderCard,watchCard} from './sky-finder.js';
import {transitRoll,transitSheet} from './lounge-roll.js';
import {berthPrint,rideBerth} from './ride-berth.js';
import {deckTransfer,stencil,sweep,cover} from './deck-transfer.js';
import {castSheet} from './cast-sheet.js';
import {roomKeys,loungeHeaders,headerFeet,headerLegs} from './light-sources.js';
import * as T from 'three';
import {paint as p,fonts} from '../album.js';
import {albumKit,fixtureStops} from './album-kit.js';
import {readingTables} from './destination-lights.js';

// A small run of etched table numbers, a fold-out star finder and
// an index for the paired observation chairs. Static, on one sheet.
const tagScale=.68;
const tag=(...rect)=>rect.map(n=>n*tagScale);
function nightSheet(){
 const c=document.createElement('canvas');
 c.width=c.height=globalThis.LEO_WALK_PHONE?512:2048;
 const g=c.getContext('2d');g.scale(c.width/2048,c.width/2048);
 g.fillStyle='white';g.fillRect(0,0,2048,2048);
 g.fillStyle=p.ink;g.fillRect(0,0,2000,1880);
 g.save();g.scale(tagScale,tagScale);
 g.fillStyle=p.frost;g.font='800 142px '+fonts.title;
 g.fillText('OBSERVATION',82,216);
 g.fillStyle=p.paper;g.font='700 131px '+fonts.label;g.fillText('17',1440,215);
 g.strokeStyle=p.teal;g.lineWidth=5;
 for(let i=0;i<21;i++){
  const x=1640+i*17;
  g.fillRect(x,128,7,i%5?32:74);
 }

 for(let i=0;i<9;i++){
  g.fillStyle=p.paper;g.font='800 115px '+fonts.label;
  g.fillText(String(i+1).padStart(2,'0'),i*220+35,534);
  g.fillStyle=p.teal;g.fillRect(i*220+36,564,140,10);
 }
 g.restore();
 transitSheet(g);
 finderCard(g);
 watchCard(g);
 berthPrint(g);
 observationScales(g);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return map;
}
// These pairs are fitted into spare bays after testing the prepared
// clearances. Match the installed seats, including their orientation
// and the inset table, even when a bay is skipped by station placement.
export function watchSeats(cast,room,stations){
 for(const {room:id,station,position,yaw} of stations){
  if(id!==room.id||station!=='lounge')continue;
  const [x,y,z]=position,base=y-room.y,c=Math.cos(yaw),s=Math.sin(yaw);
  for(const side of [-1,1]){
   const u=x+side*.99*c,v=z-side*.99*s;
   cast.block(u,v,.81,.74,base+.53,0,yaw);
   cast.block(u+s*.31,v+c*.31,.84,.12,base+1.025,base+.495,yaw);
   for(const face of [-1,1]){
    const a=u+face*.408*c+.015*s,b=v-face*.408*s+.015*c;
    cast.block(a,b,.112,.63,base+.681,base+.415,yaw);
   }
  }
  const u=x-s*.08,v=z-c*.08;
  cast.oval(u,v,.21,.21,base+.04);
  cast.block(u,v,.107,.107,base+.475,.035);
  cast.oval(u,v,.37,.37,base+.5275);
  cast.block(x-s*.06,z-c*.06,.066,.066,base+.803,base+.52);
  cast.oval(x-s*.06,z-c*.06,.164,.132,base+.85);
 }
}

export function rimFittings(layout,colliders,stations=[]){
 const room=layout.rooms.find(r=>r.id==='observation-lounge');
 const kit=albumKit(room.y,nightSheet());
 const {box,pipe,label,finish,add}=kit;
 const cast=castSheet(roomKeys.lounge,{add});
 watchSeats(cast,room,stations);
 // Aft grille facing the bow, above the clear height of the opening.
 box(170.38,4.86,0,.41,.452,16.4,'key',.048);
 box(170.61,4.86,0,.06,.281,16.26,'frost');
 for(let i=-4;i<=4;i++)box(170.66,4.86,i*1.78,.112,.37,.096,'ocean');
 // Keep the original rests and their approach lanes. A bent shell and
 // a brass reveal around each of the two inward-looking seats.
 for(const [i,[x,z]] of readingTables.entries()){
  const s=Math.sign(z),n=Math.floor(i/2);
  const lined=Math.abs(z)===11||Math.abs(z)===16;
  const ink=lined?'ocean':'pine';
  readingContact(cast,x,z,.136);
  cast.top(x,z,1.21,1.17,.788);
  cast.block(x,z,.69,.72,.71);
  for(const u of [-1,1]){
   cast.block(x+u*1.15,z,.64,.74,.5);
   cast.block(x+u*1.45,z,.185,.735,1.06,.22);
   cast.block(x,z+u*1.28,.77,.321,1.02);
   box(x+u*1.149,.166,z,.53,.274,.57,'key',.044);
   box(x+u*1.45,.757,z,.185,.588,.735,ink,.066);
   box(x+u*1.538,.835,z,.043,.081,.65,'ochre');
   for(const h of [-1,1]){
    box(x+u*1.218,.598,z+h*.343,.59,.192,.092,ink,.039);
    box(x+u*1.218,.697,z+h*.343,.48,.024,.078,'sky');
   }
   box(x,.711,z+u*1.348,.77,.637,.162,ink,.063);
   box(x,.976,z+u*1.335,.71,.117,.173,'porcelain',.053);
   box(x,.82,z+u*1.425,.72,.041,.029,'ochre');
  }
  // Roll the table edge into an instrument rail. The old lamp and
  // actual tabletop stay exposed.
  box(x,.752,z,.99,.063,1.057,'cedar',.019);
  label(tag(n*220,373,208,229),x,.691,z-s*1.44,.182,.18,s>0?Math.PI:0);
  if(n===1||n===3||n===6||n===7){
   label([52,658,1104,1104],x+.29,.81,z+s*.243,.307,.307,0,s*.14,-Math.PI/2);
   readingContact(cast,x-.355,z-.15,.083);
   const cup=(a,b,r,c)=>pipe([x-.355,a,z-.15],[x-.355,b,z-.15],r,c);
   cup(.802,.822,.083,'key');
   cup(.821,.973,.083,'paper');
   cup(.972,.98,.085,'ocean');
   cup(.98,.981,.072,'walnut');
   // Turn the handles out towards the available side.
   add(new T.TorusGeometry(.05,.013,6,14).rotateY(Math.PI/2),x-.355,.897,z-.15+s*.087,'ocean');
  }
  if(!lined)continue;
  // A crescent rail and dark cradle clasp the lamp, leaving an
  // uninterrupted amber shade above the book.
  add(new T.TorusGeometry(.222,.017,6,24).rotateX(Math.PI/2),x,1.155,z,'key');
  box(x,.24,z,1.11,.088,.73,'ink',.035);
 }
 // Outer pair stations and short book bays in launch-e-fitout.
 for(const s of [-1,1]){
  for(const z of [16,27,38])cast.block(173.2,s*z,.5,5.6,2.1);
  for(const [x,z] of [[175,45],[180,42],[195,28.75],[200,22.25]]){
   cast.block(x,s*(z-1.8),1,.7,.47);
   for(const shift of [-.65,.65])cast.block(x+shift,s*z,.63,.57,.97);
  }
  cast.block(203,s*18,.63,.58,.97);
 }
 // Laminated caps on the two original aisle signs. Pair the wayfinding
 // below with a fan of etched bearing marks. Nothing crosses the centre.
 for(const [x,z,w] of loungeHeaders)cast.block(x,z,w,.04,3,2.4);
 for(const [x,z] of headerFeet){
  for(const [w,d,lo,hi] of headerLegs)cast.block(x,z,w,d,hi,lo);
 }
 const charts=[[175,5],[190,-5]];
 fixtureStops(colliders,'Lounge_chart_rails',charts.map(([x,z])=>[x,room.y,z]));
 for(const [x,z] of charts){
  const s=Math.sign(z);
  cast.block(x,z,4.68,.16,1.2,1.032);
  cast.block(x,z,2.1,.14,1.53,1.11);
  for(const a of [-2.28,2.28]){
   cast.block(x+a,z,.222,.212,.36);
   cast.block(x+a,z,.095,.095,1.12);
   box(x+a,.709,z,.079,.859,.081,'ink');
   box(x+a,.191,z,.222,.364,.212,'ink',.024);
   box(x+a,.352,z,.213,.051,.22,'teal');
  }
  box(x,1.119,z,4.68,.174,.13,'ink',.027);
  box(x,1.204,z,4.66,.027,.132,'sky');
  box(x,1.335,z,2.1,.405,.14,'key',.03);
  label(tag(0,0,2000,330),x,1.342,z-.078*s,2,.344,s>0?Math.PI:0);
 }
 // Dress the original 1.1 m telescope pedestal. A contrasting cuff
 // separates its blue faces from the scale under the sight line.
 const R=203;
 cast.block(R,0,1.13,1.13,.64);
 cast.block(R,0,.26,.29,1.4,.59);
 cast.top(R,0,1.52,.48,1.49);
 box(R,.083,0,1.182,.124,1.18,'key',.024);
 box(R,.575,0,1.143,.117,1.141,'cedar',.02);
 box(R,.641,0,1.144,.021,1.143,'ochre');
 for(const s of [-1,1]){
  box(R,.343,s*.557,1.036,.326,.047,'sky',.02,true);
  for(let i=0;i<6;i++)box(R-.341+i*.129,.336,s*.583,.052,.179,.011,'key');
  box(R-.554,.349,s*.496,.039,.372,.052,'porcelain');
 }
 box(R-.548,.371,0,.068,.238,.883,'ink',.022);
 label(tag(0,0,2000,330),R-.585,.377,0,.838,.155);
 pipe([R,1.26,.269],[R,1.26,.351],.096,'ochre');
 pipe([R,1.26,.35],[R,1.26,.365],.054,'key');
 skyFinder(kit,cast,colliders,room.y);
 trackingHead(kit,cast);
 transitRoll(kit,cast,colliders,room.y);
 bearingLamp(kit,cast);
 horizonRail(kit,colliders,room.y);
 nightLogs(kit,cast);
 starLight(kit,cast);
 fixtureStops(colliders,'Lounge_star_lamp',[[lantern[0],room.y+.465,lantern[1]]]);
 const mesh=finish();
 // The garden at the other end of the deck borrows the lower
 // strip of this chart. Keep its footprint independently culled.
 mesh.add(rideBerth(mesh.material));
 deckTransfer(mesh,roomKeys.lounge,patch=>{
  floorSight(patch);
  // Centre the bearing beside the sight line, within one plate.
  patch(180.96,-3.42,2.03,2.64,g=>{
   sweep(g,.82,.11,1.64,3,3.98);sweep(g,.82,.11,1.53,3.13,3.83,p.sky,.041);
   stencil(g,'017',.034,.197,.44);stencil(g,'CHART',.059,.585,.263);
  },178);
  patch(189.59,-4.05,1.29,2.66,g=>cover(g,.861,2.287,'17 B',1,p.orange));
  patch(191.87,4.74,3.04,1.22,g=>{
   // The starboard socket supplies the reading lamps.
   cover(g,2.65,.84,'LAMP   /   17',1);
  },144,Math.PI);
  patch(201.39,1.02,1.57,1.16,g=>{
   cover(g,1.26,.82,'AZ',-1);stencil(g,'0°',-.002,.547,.144);
  });
 });
 mesh.name='Observation / rim seating and star charts';
 return mesh;
}
