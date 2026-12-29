import * as T from 'three';
import {paint as p} from '../album.js';
import {bandOf} from './collision.js';
import {ROOM_ENTRY_HEIGHT,FREIGHT_AIRLOCK_ROOM} from '../v2/room-entries.js';

// Existing room signs supply the words. The ceramic beside the
// opening gives a visitor something to recognise at a glancing angle.
// Match public food counters and the library before testing garden
// or service terms in their names. A missing match gets a neutral die.
export function activity(room){
 if(room.kind==='childcare')return 7;
 if(['stores','cold','baggage','cargo','logistics'].includes(room.kind))return 4;
 const label=(room.kind+' '+room.name).toLowerCase();
 if(/dining|caf[eé]|restaurant|coffee|galley|kitchen|bakery|meal|mess|food (hall|court)|canteen/.test(label))return 2;
 if(/library|book|study|reading|archive|learn|tutoring/.test(label))return 6;
 if(/medical|clinic|surgery|\bward|surgical|health|counsel|pharmacy|therap|diagnos|physio|maternity|care|outpatient|rehabilit|sterile|dental/.test(label))return 0;
 if(/farm|garden|seed|nursery|harvest|crop|cultiv|plant|microgreen|nutrient|produce/.test(label))return 1;
 if(/mission|communicat|navigation|briefing|data center|captain|radio|tracking/.test(label))return 5;
 if(/cargo|logistics|hold|stores?|freight|suppl|parcel|dispatch|spare|baggage|equipment|packing|pallet/.test(label))return 4;
 if(/control|engineering|machine|tools?|repair|water|power|atmosphere|thermal|workshop|maintenance|filter|laundry|linen|recycle|processing/.test(label))return 3;
 return 7;
}

// One extra layer alongside the existing signs. A full-height jamb and
// the brighter enamel shoe share the top strip. The bottom supplies the enamel colours.
function casingArt(){
 const sheet=document.createElement('canvas');
 sheet.width=512;sheet.height=128;
 const g=sheet.getContext('2d');
 function box(col,x,y,w,h){g.fillStyle=col;g.fillRect(x,y,w,h);}
 function path(col,points){
  g.beginPath();
  for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.fillStyle=col;g.fill();
 }
 function dot(col,x,y,r){
  g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=col;g.fill();
 }
 box(p.ink,0,0,512,128);
 box(p.ocean,4,3,494,32);
 box(p.paper,75,8,312,21);
 box(p.lavender,76,8,311,4);
 box(p.sky,31,3,22,29);
 box(p.sky,6,6,16,26);
 box(p.lavender,188,8,13,3);
 box(p.sky,212,9,26,3);
 for(const x of [68,389,477]){
  box(p.ink,x-4,4,12,30);dot(p.sky,x+2,12,3);dot(p.sky,x+2,26,3);
 }
 for(let x=398;x<439;x+=10)path(p.frost,[x,11,x+5,11,x+12,26,x+7,26]);
 box(p.teal,452,5,12,28);
 for(const [i,colour] of [p.ink,p.key,p.ocean,p.sky,p.lavender,p.paper,p.teal,p.opal].entries())
  box(colour,i*64+1,40,62,21);
 return sheet;
}

// Dies are small enough to hold in one hand. A texture stretched to
// fill the view at the jamb made the symbols blur. Cut each outline once,
// then pass the same ink coordinates through the sign array as the enamel.
function emblemPaths(){
 const circle=(x,y,r,n)=>Array.from({length:n},(_,i)=>{
  const a=i*Math.PI*2/n;
  return [x+r*Math.cos(a),y+r*Math.sin(a)];
 });
 const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
 const paths=[
  // Clinic cross
  [[[[-6,16],[6,16],[6,6],[16,6],[16,-6],[6,-6],[6,-16],[-6,-16],[-6,-6],[-16,-6],[-16,6],[-6,6]]]],
  // Seed leaf, split down the vein
  [[[[-13,-7],[-15,4],[-11,12],[17,17],[13,-2],[7,-10],[-5,-10],[10,10]]],
   [[[-17,-13],[-2,1],[-8,-10],[-14,-16]]]],
  // Enamel cup
  [[[[-14,8],[16,8],[16,-5],[10,-5],[10,-9],[-14,-9]],rect(10,-2,3,7)],
   [rect(-12,-14,20,3)],[rect(-8,11,3,6)],[rect(-1,11,3,6)]],
  // Spanner and its hanging eye
  [[[[-17,-10],[-16,-14],[-10,-17],[2,-5],[8,-6],[14,-3],[17,3],[17,7],[11,1],[6,2],[4,8],[11,15],[7,16],[2,15],[-3,10],[-4,5],[-3,2]],circle(-11,-11,2.6,9)]],
  // Crate
  [[[[-16,9],[0,17],[16,9],[0,2]]],[[[-17,6],[-2,-1],[-2,-15],[-17,-7]]],[[[17,6],[2,-1],[2,-15],[17,-7]]]],
  // Compass
  [[circle(0,0,17,24),circle(0,0,14,24)],[[[8,11],[3,-2],[-8,-11],[-3,2]]]],
  // Open book
  [-1,1].map(s=>[[[2,10],[13,15],[17,15],[17,-6],[2,-12]].map(([x,y])=>[s*x,y])]),
  // Help and common rooms
  [[[[-17,11],[-12,16],[17,16],[17,-3],[12,-8],[-2,-8],[-12,-16],[-12,-8],[-17,-8]],...[-9,0,9].map(x=>circle(x,4,2.4,8))]]
 ];
 return paths;
}

function punch(parts){
 return parts.map(loops=>{
  const [outline,...holes]=loops.map(row=>row.map(([x,y])=>new T.Vector2(x,y)));
  const indices=T.ShapeUtils.triangulateShape(outline,holes).flat();
  return {points:[outline,...holes].flat(),indices};
 });
}

// The phone service rooms use these same cuts in their thinner
// skins, including the eye in the handle of the spanner.
export function jambSymbol(room){
 return punch(emblemPaths()[activity(room)]);
}

// A freestanding threshold would change the walkable envelope. Seat each
// cheek directly on the existing jamb, with the head completely above its
// clear height. A set of jambs travels with the same draw as the signs.
function publicEntry(r){
 // Deck 2's pilot comes with moulded casings built into both sides
 // of the prepared walls. Only its arrival hall uses the thin brass bead.
 if(r.deck===2&&r.id!=='d02-arrival-1')return false;
 if(!r.door||r.aggregate||r.closed||r.openPlan||!r.kind)return false;
 if(r.id===FREIGHT_AIRLOCK_ROOM||r.id==='d05-shelter-8')return false;
 // Custom fronts already have their own trim, including the community
 // gardens, forum, partner arcade, transfer bay and marine entrance.
 if(/^(?:commons-|nose-commons-|d16-voyage-forum|d05-aquarium-gallery)/.test(r.id))return false;
 if(['garden','bridge','arena','hangar','lounge','gallery'].includes(r.kind))return false;
 const d=r.door;
 return d.width>=2.5&&d.width<=5.1&&d.outward&&Math.abs(d.center[1]-r.y)<.1;
}

export function gangwayFaces(rooms,bands){
 const floors=new Map(),dies=emblemPaths().map(punch),map={image:casingArt()};
 for(const r of rooms){
  if(!publicEntry(r))continue;
  const {center:[x,y,z],outward:[nx,nz],width}=r.door;
  const band=bands.get(bandOf(y+.25));
  if(!band)continue;
  if(!floors.has(band))floors.set(band,{xyz:[],tex:[],index:[],doors:[],first:[]});
  const {xyz,tex,index,doors,first}=floors.get(band);
  doors.push(r.id);first.push(xyz.length/3);
  const h=ROOM_ENTRY_HEIGHT,b=width/2+.004;
  const pos=(u,v,d)=>[x+u*nz+d*nx,y+v,z-u*nx+d*nz];
  function quad(a,b,c,e,fill,up=false){
   const first=xyz.length/3;
   xyz.push(...a,...b,...c,...e);index.push(first,first+1,first+2,first,first+2,first+3);
   const [l,t,w,k]=Array.isArray(fill)?fill:[fill*64+28,48,6,5];
   const uv=[[l,t+k],[l+w,t+k],[l+w,t],[l,t]];
   for(const i of up?[0,3,2,1]:[0,1,2,3])tex.push(uv[i][0]/512,1-uv[i][1]/128);
  }
  function plate(l,t,u,v,d,fill,up){
   quad(pos(l,t,d),pos(u,t,d),pos(u,v,d),pos(l,v,d),fill,up);
  }
  // A thin raised shell with two returns. All positions in the local
  // door frame. Its outside face never covers the name above the sign.
  function shell(lo,hi,bot,top,d,fill,up=false){
   plate(lo,bot,hi,top,d,fill,up);
   // On a glazed partition the inside of a casing is visible too.
   // Face a plain enamel back into the room, so the printed symbol
   // is legible on approach and never appears reversed on exit.
   const back=.045;
   plate(hi,bot,lo,top,back,2);
   quad(pos(lo,bot,back),pos(lo,bot,d),pos(lo,top,d),pos(lo,top,back),2);
   quad(pos(hi,bot,d),pos(hi,bot,back),pos(hi,top,back),pos(hi,top,d),1);
   quad(pos(lo,bot,back),pos(hi,bot,back),pos(hi,bot,d),pos(lo,bot,d),4);
   quad(pos(lo,top,d),pos(hi,top,d),pos(hi,top,back),pos(lo,top,back),3);
  }
  for(const side of [-1,1]){
   const m=side*(b+.087);
   shell(m-.086,m+.086,.009,h+.032,.094,[1,1,499,36],true);
   const u=side*(b+.162);
   shell(u-.158,u+.158,h-.26,h+.14,.111,1);
   plate(u-.128,h-.233,u+.128,h+.112,.115,2);
   plate(u-.121,h-.18,u+.121,h-.067,.117,6);
   plate(u-.102,h-.165,u+.102,h-.086,.12,7);
   plate(u-.117,h+.022,u+.117,h+.044,.117,3);
  }
  // Tucked under the existing name, leaving its 20 mm clearance.
  shell(-b,b,h+.001,h+.067,.097,1);
  plate(-b+.247,h+.024,b-.247,h+.057,.101,3);
  plate(-b+.411,h+.024,b-.411,h+.057,.104,7);
  const k=-b-.168;
  shell(k-.165,k+.165,1.282,1.612,.114,2);
  plate(k-.147,1.3,k+.147,1.594,.116,1);
  plate(k-.128,1.316,k+.128,1.332,.12,6);
  for(const {points,indices} of dies[activity(r)]){
   const offset=xyz.length/3;
   for(const {x,y} of points){
    xyz.push(...pos(k+x*.0054,1.455+y*.0054,.12));
    tex.push((64*5+31)/512,1-50/128);
   }
   for(const i of indices)index.push(offset+i);
  }
 }
 const entries=[];
 for(const [band,{xyz,index,tex,doors,first}] of floors){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
  g.setIndex(index);
  entries.push({band,o:{geometry:g,matrixWorld:new T.Matrix4()},side:T.FrontSide,map,doors,first});
 }
 return entries;
}
