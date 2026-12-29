import {readingRail} from './ship-salon-joinery.js';
import {atlasWheel,wheelPlates,stackRibs,newTitles,newBooks,titleRail,indexLights} from './library-wheel.js';
import {bookDrop,dropPlates} from './library-drop.js';
import {castSheet,crop} from './cast-sheet.js';
import * as T from 'three';
import {paint as p,fonts} from '../album.js';
import {albumKit,fixtureStops} from './album-kit.js';
import {fittings,roomKeys} from './light-sources.js';

const header=[0,0,2000,334],reading=[0,408,2000,334],card=[0,1000,996,680],ledger=[1010,1000,638,442];
// One folded check slip turned back to face the aisle. The second
// line is in marker. Keep both ones separate and draw the eight in
// a single stroke, including the overrun at the crossing.
const keep=[1658,1000,366,263];
function pageNumber(g){
 g.save();g.translate(keep[0],keep[1]);
 g.fillStyle=p.chalk;g.fillRect(0,0,keep[2],keep[3]);
 g.fillStyle=p.pine;g.fillRect(0,0,keep[2],60);
 g.fillStyle=p.chalk;g.font='800 33px '+fonts.label;g.fillText('HOLD   /   07',36,44,290);
 g.lineWidth=3;g.strokeStyle=p.clay;
 g.beginPath();g.moveTo(0,203);g.lineTo(366,203);g.stroke();
 g.lineCap=g.lineJoin='round';
 g.strokeStyle=p.ink;g.lineWidth=14;
 g.transform(1,-.061,-.113,1,46,103);
 g.beginPath();
 g.moveTo(4,26);g.lineTo(6,124);
 g.moveTo(7,49);g.bezierCurveTo(45,-9,84,75,38,91);g.quadraticCurveTo(19,95,8,85);
 g.moveTo(83,92);g.lineTo(81,96);
 g.moveTo(112,35);g.lineTo(142,5);g.lineTo(138,96);
 g.moveTo(114,99);g.lineTo(156,98);
 g.moveTo(177,33);g.lineTo(204,-1);g.lineTo(207,95);
 g.moveTo(186,99);g.lineTo(222,97);
 g.moveTo(255,47);g.bezierCurveTo(344,93,257,129,246,86);
 g.bezierCurveTo(239,50,310,36,289,7);
 g.bezierCurveTo(271,-10,223,15,260,50);
 g.stroke();
 g.lineWidth=6;g.strokeStyle=p.pine;
 g.beginPath();g.moveTo(107,128);g.quadraticCurveTo(183,114,299,121);g.lineTo(218,128);g.stroke();
 g.restore();
}
function heldPage({box,label,pipe,beginSection},cast,a,b,colliders,floor){
 const x=a-.482,z=b+.411,y=fittings.reader.top;
 const w=.395,h=.28,turn=-1.116,tilt=.341;
 const lift=h*Math.cos(tilt),toe=h*Math.sin(tilt);
 const finish=beginSection();
 // Stand the check sheet on its fold. The reverse still carries
 // the return details when seen from across the table.
 for(const side of [1,-1]){
  const yaw=side===1?0:Math.PI;
  const angle=new T.Quaternion().setFromEuler(new T.Euler(-tilt,yaw,0,'YXZ'));
  const cy=y+lift/2,cz=side*toe/2;
  box(0,cy,cz,w,h,.006,'sand',0,false,angle);
  label(side===1?keep:ledger,0,cy+.004*Math.sin(tilt),cz+.004*side*Math.cos(tilt),
   w-.006,h-.005,yaw,0,-tilt);
 }
 pipe([-w/2,y+lift,0],[w/2,y+lift,0],.004,'walnut');
 // A narrow folded cloth tab marks the top corner.
 box(.155,y+lift+.005,0,.052,.014,.042,'clay',.003);
 for(const sign of [-1,1]){
  const pitch=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-sign*tilt);
  box(.155,y+lift-.018,.017*sign,.052,.048,.007,'ochre',0,false,pitch);
 }
 finish(new T.Matrix4().makeRotationY(turn).setPosition(x,0,z));
 // A jump from the end lands on the desk. Let the feet step onto
 // the fold, clear of the chairs on both sides.
 fixtureStops(colliders,'Library_hold_card',[[x,floor+y,z,0,turn]]);
 const [dx,dz]=roomKeys.library.ray,c=Math.cos(turn),s=Math.sin(turn);
 // The folded edge falls behind the ticket in the same direction
 // as the lamp stem. Terminate on the edge of the writing leather.
 const projected=[[-1,1,0],[1,1,0],[1,0,lift],[-1,0,lift],[-1,-1,0]]
  .map(([r,t,k])=>[x+r*w*.5*c+t*toe*s+k*dx,z-r*w*.5*s+t*toe*c+k*dz]);
 cast.print(crop(projected,p=>b+.6495-p[1]),'lavender',y+.003);
}

function catalogue(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=2048;
 const g=canvas.getContext('2d');
 const block=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 function type(s,x,y,h,c,font=fonts.label){
  g.fillStyle=c;g.font='800 '+h+'px '+font;g.fillText(s,x,y);
 }
 block(0,0,2048,2048,'#fff');
 dropPlates(g);
 wheelPlates(g);
 newTitles(g);
 block(...header,p.ink);
 for(const side of [-1,1]){
  g.save();g.translate(202,185);g.scale(side,1);
  g.beginPath();g.moveTo(9,68);g.lineTo(9,-70);g.lineTo(105,-109);g.lineTo(105,28);g.closePath();
  g.fillStyle=side>0?p.teal:p.paper;g.fill();g.restore();
 }
 type('VOYAGE LIBRARY',356,224,160,p.paper,fonts.title);
 block(...reading,p.ink);
 type('16',81,634,155,p.teal);
 type('QUIET READING',408,633,158,p.paper,fonts.title);
 block(...card,p.ink);
 type('16  /  STACKS',61,1129,83,p.teal);
 type('RETURNS',58,1380,176,p.paper,fonts.title);
 block(67,1457,860,10,p.teal);
 type('SORT BY SECTION',64,1595,77,p.paper);
 pageNumber(g);
 g.save();g.translate(1010,1000);g.scale(.65,.65);g.translate(-1010,-1000);
 block(1010,1000,982,680,p.chalk);
 type('CHECK IN    /    16',1060,1122,68,p.ink);
 for(let i=0;i<5;i++){
  block(1060,1166+i*92,853,4,p.cedar);
  type(['03    291        OK','08    155        OK','02    308        OK','07    122        --','04    014        --'][i],1060,1235+i*92,51,p.ink);
 }
 g.translate(1775,1493);g.rotate(-.18);
 g.strokeStyle=p.pine;g.lineWidth=12;g.strokeRect(-136,-57,276,122);type('S. 3',-102,29,77,p.pine);
 g.restore();
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return map;
}

// An acoustic canopy between the two central banks of desks. A folded
// spine carries the air return. The curved timber leaves rise off it
// and clip to the ends of the existing brass diffuser housings.
// Bend a subdivided box rather than outlining each facet of the arc.
function readingVault({box,add,pipe},cast,x,z,colliders,floor){
 const leaves=[],pins=[];
 // The first row is hung on its own pair. At the cross aisle
 // the hinge pins bridge the spaces between each pair of desks.
 const spans=[[x+2,z+13],[x+2,z+8],[x-5.53,z-.97],[x-10,z+8],[x+14,z+8]];
 const span=4.62;
 for(const [row,[gutter,b]] of spans.entries()){
  // Keep the middle leaf above the title. The third pair spans the
  // cross aisle at the stacks and carries its own brass suspension.
  const middle=row===1;
  function height(s){
   const u=Math.max(0,Math.min(1,s/span));
   if(middle)return 3.155+.047*u+.536*u*(1-u);
   if(row>2)return 2.748+.058*u+1.49*u*(1-u);
   if(row===2)return 2.81+.118*u+1.49*u*(1-u);
   return 2.614+.143*u+2.18*u*(1-u);
  }
  for(const sign of [-1,1]){
   // Four chords follow the canopy underside. Leave the air beneath
   // the high part of each arch available when a visitor jumps.
   for(let j=0;j<4;j++){
    const l=span*j/4,r=span*(j+1)/4,drop=height(r)-height(l);
    leaves.push([gutter+sign*(l+r)*.5,floor+(height(l)+height(r))*.5-.156,b,
     sign*Math.atan2(drop,r-l)]);
   }
   function strip(depth,h,dy,dz,tone,ink=false){
    const g=new T.BoxGeometry(span,h,depth,16);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
     const u=span/2+p.getX(i)*sign;
     p.setY(i,p.getY(i)+height(u)+dy);
    }
    add(g,gutter+sign*span/2,0,b+dz,tone,ink);
   }
   strip(.575,.224,0,0,'pine',true);
   strip(.634,.072,-.098,0,'ink');
   strip(.313,.029,-.142,0,'opal');
   strip(.602,.032,.063,0,'oak');
   if(row>2){
    // A pair of short retainers picks out the hinge at the turn
    // of the reading lights, clear of both original lamp rods.
    for(const f of [.228,.792]){
     const q=f*span;
     box(gutter+sign*q,height(q)-.081,b,.106,.145,.681,'walnut',.019,true);
     box(gutter+sign*q,height(q)-.161,b,.104,.036,.677,'oak');
    }
   }
   // Timber end shoe on the light housing. The other two supports
   // carry the load up through the rail at the crown of each arch.
   const end=gutter+sign*span,seat=height(span);
   if(row===1){
    box(end+sign*.196,3.044,b,.214,.259,.278,'pine',0,true);
    box(end+sign*.306,2.859,b,.431,.176,.361,'walnut');
   }
   if(row===2){
    box(end,3.079,b,.209,.664,.324,'pine',0,true);
    box(end,3.431,b,.487,.104,.518,'walnut');
   }
   box(end,seat,b,.386,.283,.708,'walnut',.03,true);
   pipe([end,seat,b-.376],[end,seat,b+.376],.091,'oak');
   const cap=gutter+sign*span*.52;
   box(cap,3.326,b,.457,.306,.785,'ink',.022,true);
   if(!middle)box(cap,3.159,b,.235,.225,.661,'clay');
   cast.block(end,b,.392,.703,seat+.142,seat-.142);
   // The lamp is below the flange. Project both rims as one shape
   // using this room's ray, including the changing height at the crown.
   const [dx,dz]=roomKeys.library.ray;
   const edge=(u,w)=>{
    const y=height(u)+w*.11;
    return [gutter+sign*u+y*dx,b+y*dz+.311*w];
   };
   for(let i=0;i<8;i++){
    const l=i*span/8,r=(i+1)*span/8;
    cast.print([edge(l,-1),edge(r,-1),edge(r,1),edge(l,1)]);
   }
  }
  // Recessed screen and a brass pin through the centre shoe.
  const y=height(0);
  box(gutter,(y+3.4)*.5,b,.526,3.4-y,.483,'ink',.024,true);
  for(let j=1;j<(middle?2:row===2?5:6);j++)
   box(gutter,y+.118*j,b,.384,.043,.51,'oak');
  pipe([gutter,y,b-.476],[gutter,y,b+.476],.234,'ink');
  pipe([gutter,y,b-.486],[gutter,y,b+.486],.146,'clay');
  pipe([gutter,y,b-.5],[gutter,y,b+.5],.077,'ink');
  cast.block(gutter,b,.522,.913,3.39,y-.232);
  pins.push([gutter,floor+y-.234,b]);
 }
 fixtureStops(colliders,'Reading_leaves',leaves);
 fixtureStops(colliders,'Reading_pins',pins);
}

export function readingLampStops(colliders,centres=fittings.reader.centres,floor=roomKeys.library.y,yaw=0){
 // A jump via the chair can put the walker on the table. Bound the
 // diffuser and cap, leaving both end gaps and the whole chair row clear.
 const foot=floor+fittings.reader.bar-.092;
 return fixtureStops(colliders,'Reading_opal',centres.map(([x,z])=>[x,foot,z,0,yaw]));
}

export function libraryFittings(layout,colliders,readingDesks){
 const room=layout.rooms.find(r=>r.id==='d16-library-2');
 if(readingDesks?.tables===fittings.reader.centres.length)readingLampStops(colliders);
 const {box,pipe,label,finish,add,beginSection}=albumKit(room.y,catalogue());
 const {x,z}=room;
 const cast=castSheet(roomKeys.library,{add});
 bookDrop({box,pipe,label,beginSection},cast,colliders,room);
 readingVault({box,add,pipe},cast,x,z,colliders,room.y);
 atlasWheel({box,pipe,add,label,beginSection},cast,room,colliders);
 stackRibs({box,add,pipe},cast,room,colliders);
 newBooks({add,box,label,pipe,beginSection},cast,room,colliders);
 titleRail({box,pipe},room,cast,colliders);
 indexLights({box,pipe},room,colliders);
 // A continuous task light and its jointed dark return above each bank.
 for(const a of [8,13]){
  box(x-.615,3.393,z+a,46.23,.144,.54,'walnut',.032);
  box(x,3.312,z+a,45,.041,.282,'chalk');
  for(let k=-20;k<=20;k+=4)box(x+k,3.302,z+a,.171,.117,.561,'pine');
 }
 // A second reading slit on the near flange of each task rail.
 // The brass toe and short opal clear the curved housings. At the
 // end of the bank the cantilever bears on the last pendant clamp.
 const {shift,lens,height}=fittings.reader.slot;
 for(const [a,b] of fittings.reader.centres){
  const u=a+shift[0],v=b+shift[1];
  box(u,height+.13,v,2.145,.173,.351,'pine',.025,true);
  box(u,height+.059,v,1.939,.069,.306,'oak');
  box(u,height+.017,v,lens[0]*2,.034,lens[1]*2,'opal',0,'flat');
  for(const h of [-1,1]){
   box(u+.956*h,height+.146,v+.327,.131,.141,.86,'walnut');
   box(u+.954*h,height+.079,v-.184,.086,.073,.032,'oak');
  }
 }
 for(const u of [-18,-9,0,9,18])for(const v of [-12,-7]){
  cast.block(x+u,z+v,5.02,1.68,2.55);
 }
 // The first lamp rail carries a two-sided enamel lintel.
 const beam=z+5.4,centre=x-.32;
 box(centre,2.94,beam,6.02,.928,.244,'pine',.037);
 for(const side of [-1,1]){
  box(centre+side*2.68,3.37,beam+1.29,.145,.171,2.68,'ink');
  label(side>0?header:reading,centre,2.949,beam+side*.13,5.89,.908,side===1?0:Math.PI);
 }
 box(centre,2.476,beam,5.92,.062,.238,'chalk');
 const trucks=[],ladders=[];
 // Book trucks parked against the short ends of the study tables.
 for(const [u,v,s] of [[-4,8,1],[8,13,-1]]){
  const a=x+u+s*2.153,b=z+v;
  trucks.push([a,room.y,b+.041]);
  cast.block(a,b,.77,1.214,1.23);
  for(const h of [-1,1])for(const j of [-1,1]){
   const t=a+h*.33,l=b+j*.556;
   pipe([t-.049,.113,l],[t+.049,.113,l],.107,'key');
   pipe([t,.147,l],[t,1.11,l],.03,'teal');
  }
  for(const y of [.255,.67,1.046]){
   box(a,y,b,.766,.063,1.184,'ink',.018);
   box(a,y+.033,b,.703,.023,1.127,'cedar');
   for(let k=0;k<6;k++){
    const h=.198+(k*7%5)*.019;
    const left=a-.27+k*.099;
    box(left,y+.045+h/2,b-.192,.085,h,.55,['ocean','pine','walnut','ochre'][(k+v)%4],.007);
    box(left,y+.084,b+.09,.068,.019,.012,'paper');
   }
  }
  box(a,.703,b+.61,.732,.544,.048,'cedar',.012);
  label(card,a,.703,b+.638,.702,.48,0);
  for(const h of [-1,1])pipe([a+h*.33,1.1,b+.556],[a+h*.33,1.273,b+.693],.028,'teal');
  pipe([a-.33,1.273,b+.693],[a+.33,1.273,b+.693],.031,'ink');
  label(ledger,a,1.107,b+.313,.51,.342,0,-.08,-Math.PI/2);
 }
 // A ladder hangs back against the rolling rail of each open stack.
 for(const [u,v,dx] of [[0,-7,1.66],[-18,-7,-.5],[9,-12,-1.58]]){
  const a=x+u,b=z+v;
  ladders.push([a+dx,room.y,b+1.292]);
  for(const s of [-1,1])cast.block(a+dx+s*.326,b+1.31,.09,.19,2.55);
  pipe([a-2.4,2.54,b+.99],[a+2.4,2.54,b+.99],.036,'ink');
  for(const side of [-1,1]){
   const rail=a+dx+side*.326;
   pipe([rail,.074,b+1.52],[rail,2.64,b+.987],.048,'cedar');
   pipe([rail-.073,2.557,b+1.015],[rail+.073,2.557,b+1.015],.113,'key');
   box(rail,.065,b+1.52,.142,.13,.164,'ink',.019);
  }
  for(let i=0;i<8;i++)cast.top(a+dx,b+1.477-i*.061,.649,.154,.286+.292*i);
  for(let i=0;i<8;i++)box(a+dx,.286+.292*i,b+1.477-i*.061,.649,.052,.154,'ochre',.008,true);
 }
 // Existing banker lamps, folios and pencils remain. Add paper tabs,
 // return slips and an enamel flask to individual reading places.
 for(const [i,[a,b]] of fittings.reader.centres.entries()){
  cast.top(a,b,3.415,1.515,.835);
  for(const h of [-1,1]){
   cast.block(a+h*1.35,b,.226,1.06,.778);
   cast.block(a+h*1.35,b,.272,1.108,.092);
   for(const s of [-1,1]){
    const u=a+h,v=b+s*1.25;
    // Sweep the circular brass rim up to the cushion. A single
    // projected disc left daylight between the feet and a seat.
    const [du,dv]=roomKeys.library.ray;
    const angle=Math.atan2(dv*.141-.036*s,du*.141);
    const arc=(height,radius,dy,side)=>Array.from({length:13},(_,j)=>{
     const t=angle+(j/12+side*.5)*Math.PI;
     return [u+du*height+radius*Math.cos(t),v+dv*height+radius*Math.sin(t)+dy];
    });
    cast.print([...arc(.374,.343,0,1),...arc(.515,.332,-.036*s,-1)]);
    for(const side of [-1,1])for(const leg of [-1,1]){
     const x=u+.256*side,z=v+.247*leg;
     const X=u+.229*side+du*.402,Z=v+.22*leg+dv*.402;
     cast.print([[x-.023,z-.023],[x+.023,z-.023],[X+.034,Z-.034],
      [X+.034,Z+.034],[X-.034,Z+.034],[x-.023,z+.023]]);
    }
    // The open arch leaves two slender feet in the reading light.
    for(const side of [-1,1])cast.block(u+side*.261,v+.26*s,.084,.115,.917,.438);
    const corner=(i,t)=>{
     const p=readingRail((i-3)*1.06/3,t,(t-.5)*s*.086);
     return [u+p.x+p.y*du,v+p.z*s+p.y*dv];
    };
    // The projected corners reverse order at the two grazing ends.
    // Split at the same diagonal as the curved rail before clipping.
    for(let j=0;j<6;j++){
     const p=corner(j,0),q=corner(j+1,1);
     cast.print([p,corner(j,1),q]);cast.print([p,q,corner(j+1,0)]);
    }
   }
  }
  box(a+.605,.902,b+.055,.034,.006,.225,i%2?'teal':'lit');
  if(i===1)heldPage({box,label,pipe,beginSection},cast,a,b,colliders,room.y);
  else if(i%3===1)label(ledger,a-.57,.854,b+.422,.405,.277,0,-.164,-Math.PI/2);
  if(i===2||i===5){
   pipe([a+1.32,.842,b+.407],[a+1.32,1.21,b+.407],.092,'teal');
   pipe([a+1.32,1.197,b+.407],[a+1.32,1.25,b+.407],.091,'key');
  }
  if(i%3===0||i===2){
   box(a+.54,.859,b-.23,1.01,.007,.652,'sand');
   box(a+.58,.864,b-.16,.596,.006,.398,'cedar');
  }
 }
 fixtureStops(colliders,'Library_book_trucks',trucks);
 fixtureStops(colliders,'Library_stack_ladders',ladders);
 const mesh=finish();mesh.name='Library / lending desks and stack rails';
 return mesh;
}
