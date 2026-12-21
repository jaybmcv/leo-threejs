import {basketCentres} from './arrival-botany.js';
import {arbor,collector,outlet,timber,trap} from './grow-return.js';
import {nurseryLabels,orchard,seedRing} from './seed-ring.js';
import {castSheet} from './cast-sheet.js';
import {roomKeys} from './light-sources.js';
import * as T from 'three';
import {paint,fonts} from '../album.js';
import {albumKit,fixtureStops} from './album-kit.js';
import {growX,growZ,stageAt} from './light-sources.js';

// Feed from the instrument side to the two west beds. Branches split
// at the pressure pair. Standard elbows keep the joints concentric.
function feedStation({box,pipe,add,label},cast,cx,cz,colliders,floor){
 const x=cx-20.615;
 const {ray:[dx,dz]}=roomKeys.grow;
 // Both branches run along existing rack tops before turning inwards.
 // This is the only new service crossing over the public aisle.
 const span=(x1,z1,x2,z2,r,h,tone)=>{
  if(x1===x2&&r>.1){
   // The strips meet edge to edge, from highlight to shadow.
   const roll=[[-Math.PI,-1.74,tone,5],[-1.74,-1.64,'mint',1],
    [-1.64,-.81,tone,3],[-.81,.81,'ink',6],[.81,Math.PI,tone,8]];
   for(const [start,end,swatch,n] of roll){
    const g=new T.CylinderGeometry(r,r,Math.abs(z2-z1),n,1,true,start,end-start);
    add(g.rotateX(Math.PI*.5),x1,h,(z1+z2)/2,swatch);
   }
  }else pipe([x1,h,z1],[x2,h,z2],r,tone);
  cast.top((x1+x2)/2,(z1+z2)/2,Math.abs(x2-x1)+2*r,Math.abs(z2-z1)+2*r,h);
 };
 const elbow=(q,t,u,v,h,r,tone)=>{
  const arc=new T.QuadraticBezierCurve3(new T.Vector3(q+u,h,t),new T.Vector3(q,h,t),new T.Vector3(q,h,t+v));
  add(new T.TubeGeometry(arc,6,r,10,false),0,0,0,tone);
  for(let i=0;i<6;i++){
   const a=arc.getPointAt(i/6),b=arc.getPointAt((i+1)/6);
   const offset=(p,w)=>[p.x+w*Math.sign(v)*r+dx*h,p.z+w*Math.sign(u)*r+dz*h];
   cast.print([offset(a,-1),offset(a,1),offset(b,1),offset(b,-1)]);
  }
 };
 const h=2.987,r=.144,u=cz-5.42,f=cx-15.514,a=cz+1.834;
 span(x,cz+6.52,x,a-.381,r,h,'ocean');
 span(x,u+.438,x,a-.381,r,h,'pine');
 pipe([x,h,a-.497],[x,h,a-.281],.178,'ink');
 elbow(x,u,.438,.438,h,r,'pine');
 span(x+.438,u,f-.438,u,r,h,'pine');
 elbow(f,u,-.438,-.438,h,r,'pine');
 span(f,u-.438,f,cz-6.6,r,h,'pine');
 // The shorter leg supplies the adjacent header.
 const takeoff=cz-4.81;
 pipe([x,h,takeoff-.131],[x,h,takeoff+.131],.179,'ocean');
 span(x,takeoff,cx-18.05,takeoff,.086,h,'ocean');
 for(const q of [x+.28,cx-18.33])pipe([q-.083,h,takeoff],[q+.083,h,takeoff],.141,'teal');
 for(const q of [x+.525,f-.5])pipe([q-.09,h,u],[q+.09,h,u],.165,'ink');
 // Two straps take the load. A bleed union breaks the long drop.
 for(const z of [cz-3.24,cz+.76,cz+5.76]){
  box(x,3.36,z,.51,.196,.293,'ocean',0,true);
  box(x,3.171,z,.247,.243,.183,'ink');
  pipe([x,h,z-.097],[x,h,z+.097],.211,'ink');
  pipe([x,h,z-.035],[x,h,z+.035],.222,'ochre');
 }
 // Cutoff on the aisle side of the first hanger. A three-spoke wheel
 // leaves the trunnion visible through it from both approaches.
 const valve=cz-3.24;
 pipe([x-.44,h,valve],[x,h,valve],.062,'key');
 add(new T.TorusGeometry(.218,.032,6,24).rotateY(-Math.PI/2),x-.407,h,valve,'clay');
 for(let n=0;n<3;n++){
  const theta=2*Math.PI*n/3;
  pipe([x-.407,h,valve],[x-.407,h+.211*Math.sin(theta),valve+.211*Math.cos(theta)],.024,'walnut');
 }
 pipe([x-.48,h,valve],[x-.38,h,valve],.071,'ink');
 const rim=(a,r)=>{
  const height=h+Math.sin(a)*r;
  return [x-.407+dx*height,valve+Math.cos(a)*r+dz*height];
 };
 for(let i=0;i<16;i++){
  const a=Math.PI*i/8,b=Math.PI*(i+1)/8;
  cast.print([rim(a,.185),rim(a,.248),rim(b,.248),rim(b,.185)]);
 }
 cast.top(x-.22,valve,.47,.119,h);
 // Membrane vessels hang clear of the operator's sightline to the desk.
 const body=(q,w,r0,r1,b,t,tone)=>add(new T.CylinderGeometry(r1,r0,t-b,18),q,(t+b)/2,w,tone);
 const filters=[];
 for(const [w,paper] of [[a-.381,true],[a+.391,false]]){
  const y=paper?2.256:2.379;
  filters.push([x,floor+y-.06,w]);
  body(x,w,.166,.166,2.808,3.029,'key');
  body(x,w,.306,.306,2.776,2.878,'ocean');
  body(x,w,.271,.271,y+.116,2.778,paper?'mint':'teal');
  body(x,w,.287,.287,y+.079,y+.174,'ink');
  body(x,w,.14,.262,y,y+.087,'ocean');
  body(x,w,.101,.101,y-.06,y,'key');
  for(let i=0;i<3;i++)box(x-.271,y+.206+i*.037,w,.022,.013,.092-i*.018,'ink');
  if(paper){
   box(x-.104,y+.032,w,.185,.074,.056,'ink');
   box(x-.245,y+.032,w,.167,.079,.139,'lit',.018,true);
  }
  cast.oval(x,w,.301,.301,y+.106);
  cast.oval(x,w,.301,.301,2.839);
  cast.block(x,w,.388,.388,2.97,y+.182);
 }
 fixtureStops(colliders,'Filter_caps',filters);
 fixtureStops(colliders,'Feed_crossover',[[x,floor+h-r,cz+.66]]);
 fixtureStops(colliders,'Feed_branch',[[(x+f)*.5,floor+h-r,u]]);
 fixtureStops(colliders,'Feed_wheel',[[x-.24,floor+h-.25,valve]]);
 box(x-.315,2.739,a,.114,.277,1.261,'ink',.033,true);
 label([0,1230,980,135],x-.377,2.735,a,1.181,.167,-Math.PI/2);
}

function seedSheet(){
 const c=document.createElement('canvas');c.width=c.height=globalThis.LEO_WALK_PHONE?1024:2048;
 const g=c.getContext('2d');g.scale(c.width/2048,c.width/2048);
 g.fillStyle='white';g.fillRect(0,0,2048,2048);
 for(const [j,heading] of ['SPROUT','GROW','HARVEST'].entries()){
  const y=258*j;g.fillStyle=paint.ink;g.fillRect(0,y,2048,246);
  g.fillStyle=[paint.shoot,paint.mint,paint.ochre][j];g.fillRect(14,y+14,240,218);
  g.fillStyle=paint.ink;g.font='800 144px '+fonts.title;g.fillText('0'+(j+1),43,y+173);
  g.fillStyle=paint.paper;g.font='800 155px '+fonts.title;g.fillText(heading,330,y+179,903);
  g.fillStyle=paint.frost;g.font='bold 71px '+fonts.label;g.fillText('HYDROPONICS   /   A',1304,y+144,677);
 }
 for(const [i,text] of ['NUTRIENTS  ↓','RETURN  ↑','PH   6.0','FEED  /  A'].entries()){
  const y=807+141*i;
  g.fillStyle=i%2?paint.pine:paint.ocean;g.fillRect(0,y,980,135);
  g.fillStyle=i%2?paint.chalk:paint.frost;g.font='bold 95px '+fonts.label;g.fillText(text,43,y+102,874);
 }
 // The unused pH stripe is just wide enough to set the upper and
 // lower halves of a folded job card alongside each other.
 g.fillStyle=paint.chalk;g.fillRect(0,1089,980,135);
 g.fillStyle=paint.ink;g.fillRect(16,1114,164,92);
 g.fillStyle=paint.chalk;g.font='bold 76px '+fonts.label;g.fillText('02',52,1188);
 g.fillStyle=paint.clay;g.fillRect(202,1114,263,92);
 g.fillStyle=paint.ink;g.font='bold 71px '+fonts.label;g.fillText('06:12',224,1185,225);
 g.save();
 g.translate(511,1151);g.rotate(-.05);
 g.font='italic 85px '+fonts.body;g.fillText('rinse',2,35,243);
 // Grease pencil. Ring the second rinse and leave the last box open.
 g.lineCap='round';g.lineWidth=9;g.strokeStyle=paint.pine;
 g.beginPath();g.moveTo(271,0);g.lineTo(314,39);g.moveTo(308,-6);g.lineTo(268,40);
 g.moveTo(347,-2);g.quadraticCurveTo(362,-36,393,-16);
 g.bezierCurveTo(412,9,376,18,347,47);g.lineTo(410,43);g.stroke();
 g.lineWidth=6;
 g.beginPath();g.ellipse(378,14,64,49,-.39,.24,Math.PI*2.13);g.stroke();
 g.restore();
 // Feed and return split either side of the sample drop.
 g.save();g.translate(822,1297);g.fillStyle=paint.frost;
 g.beginPath();g.moveTo(0,-52);g.bezierCurveTo(0,-46,37,-11,37,10);
 g.arc(0,10,37,0,Math.PI);g.bezierCurveTo(-37,-11,0,-46,0,-52);g.fill();
 for(const s of [-1,1]){
  g.fillRect(52*s,-6,43*s,12);g.fillRect(84*s,-6,12*s,33);
  g.beginPath();g.moveTo(90*s-21,23);g.lineTo(90*s,47);g.lineTo(90*s+21,23);g.fill();
 }
 g.restore();
 g.fillStyle=paint.ink;g.fillRect(1030,813,1012,591);
 g.strokeStyle=paint.teal;g.lineWidth=12;
 for(let i=0;i<3;i++){
  g.beginPath();g.arc(1226+307*i,1198,117,.44,5.89);g.stroke();
  g.fillStyle=paint.frost;g.font='bold 76px '+fonts.label;g.fillText(['6.0','20°','84%'][i],1154+307*i,1223);
 }
 g.fillStyle=paint.frost;g.font='bold 80px '+fonts.label;g.fillText('PH   TEMP   LEVEL',1136,990);
 g.fillStyle=paint.chalk;g.fillRect(0,1432,765,608);g.fillStyle=paint.ink;
 g.font='bold 74px '+fonts.label;g.fillText('TRAY  03',67,1531);g.fillRect(65,1569,620,6);
 g.font='italic 87px '+fonts.body;
 for(const [i,line] of ['Keep for seed','Do not trim','— 02'].entries())g.fillText(line,66,1703+i*129,640);
 g.save();
 g.translate(812,0);g.scale(902/1217,1);g.translate(-812,0);
 g.fillStyle=paint.pine;g.fillRect(812,1480,1217,361);g.fillStyle=paint.chalk;
 g.font='800 213px '+fonts.title;g.fillText('GARDEN',871,1738,858);
 g.fillStyle=paint.frost;g.font='800 297px '+fonts.title;g.fillText('A',1760,1764);
 g.restore();
 nurseryLabels(g);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}

// Beds and post spacing follow areas.js. Nothing crosses the central path
// below the lettering. The fig, glass floor and Chinampa stay independent.
export function growFittings(layout,colliders){
 const room=layout.rooms.find(r=>r.id==='d03-farm-1');
 const {box,pipe,add,label,finish}=albumKit(room.y,seedSheet());
 const {x:cx,z:cz}=room;
 const face=-Math.PI/2;
 // The upper room opens straight into the arrival hall. A canopy
 // shadow stops at that balustrade. Walkers can climb through.
 const key=roomKeys.grow;
 const cast=castSheet(key,{add},{...key,opening:[cx-4,cz,9.5,4.1]});
 feedStation({box,pipe,add,label},cast,cx,cz,colliders,room.y);
 seedRing({box,pipe,add,label},cast,colliders,room);
 orchard({box,pipe,add,label},cast,colliders,room);
 collector({box,pipe},cast,colliders,room);
 trap({box,pipe,add},cast,colliders,room);
 // The three steel stays end 12 cm off-axis. Draw the washer on
 // the ceiling above the slats, all within the existing hardware mesh.
 for(const [x,z] of basketCentres()){
  add(new T.CircleGeometry(.153,20).rotateX(Math.PI/2),cx+x,3.261,cz+z,'ink');
  add(new T.CircleGeometry(.094,16).rotateX(Math.PI/2),cx+x,3.258,cz+z,'clay','flat');
 }
 const supports={floor:room.y,post:[],foot:[],tray:[]};
 for(const dx of growX)for(const dz of growZ){
  const x=cx+dx,z=cz+dz,s=Math.sign(dz);
  // These four occupy the positions of the original tree beds.
  if((dx===-9||dx===0)&&Math.abs(dz)===7){
   timber({box},x,z);
   arbor({box,pipe},cast,x,z,supports);continue;
  }
  const stage=stageAt(dx,dz);
  outlet({box,label},cast,x,z,dx===9&&dz===7);
  // Lamellae under the trays run across the direction of throw. Let
  // the exposed leaf tips break the edge of the top tray silhouette.
  cast.block(x-2.486,z,.114,1.65,2.79);
  for(const h of [-1,1])cast.block(x+2.455,z+h*.737,.145,.171,2.802);
  for(const y of [.30,1.18,2.06])cast.top(x,z,5.08,1.655,y);
  cast.block(x-2.615,z,.186,1.102,2.71);
  // The cap rails crop the trays into two long silhouettes. Only
  // mature groups reach the edge. Round clusters replace the comb
  // of small individually triangulated leaf tips.
  cast.top(x,z+.827,5.19,.151,2.967);
  cast.top(x,z-.827,5.19,.151,2.967);
  if(stage===2){
   cast.oval(x-.826,z+.82,.516,.205,2.06);
   cast.oval(x-.21,z+.876,.278,.173,2.06);
  }
  const side=s===1?Math.PI:0;
  // Capped trunk above each rack and two low-voltage lamp strips.
  box(x,2.967,z,5.19,.288,1.81,'pine',.059,true);
  box(x,2.797,z,4.96,.073,1.607,'frost');
  for(const d of [-1,1]){
   if(d<0)box(x+d*2.486,1.651,z,.114,2.69,1.661,'porcelain',0,true);
   box(x+d*2.49,2.966,z,.235,.323,1.85,'ocean',.048,true);
   box(x+d*2.483,3.276,z,.117,.397,.157,'ocean');
  }
  for(let j=0;j<3;j++){
   const y=.3+j*.88;
   const u=z-s*.85;
   // The 60 mm tray sits on a 100 mm shelf. Fold the front
   // over its pale rim up to the 1.34 m nutrient film. Turn
   // down 6 mm past the lamp. Keep face, pips and status strip
   // in their seats. See TRAY, FILM and LIP in hydroponics.js.
   const face=.85+.109/2,back=1.34/2;
   const rim=.05+.06+.006,lip=.089+.053/2+.006;
   // One pale lip between the end brackets. Keep its full
   // return the same colour so the edge holds even when its
   // top face alone would be less than one pixel deep.
   const rise=.097,end=.191,field=5.09-2*end;
   const h=y+(rim+rise)/2,v=z-s*(face+back)/2;
   box(x,y+(rise-lip)/2,v,5.09,rise+lip,face-back,'pine');
   for(const a of [-1,1])box(x+a*(field+end)/2,h,v,end,rim-rise,face-back,'pine');
   box(x,h,v,field,rim-rise,face-back,'chalkBlue');
   box(x,y+.048,u-s*.056,4.8,.041,.017,'teal');
   if(j)box(x,y-.089,z,4.85,.053,1.59,'frost');
   for(let i=0;i<6;i++)box(x-2+i*.8,y,u-s*.066,.295,.079,.012,'mint');
  }
  const head=[0,258*stage,2048,246];
  label(head,x,2.96,z-s*.911,2.395,.274,side);
  // Two risers with separate collars and a bleed valve. At the end
  // of each bank the operator can read the meters from the cross aisle.
  const fx=x-2.615;
  for(const d of [-1,1]){
   pipe([fx,.177,z+.56*d],[fx,2.98,z+.56*d],.068,d>0?'teal':'ocean');
   for(const y of [.3,1.18,2.06,2.858])box(fx,y,z+.56*d,.167,.117,.168,'key',.021);
   if(d===s){
    // Pipes crossing from one bank to the next stay over head height.
    if(Math.abs(dz)===7)pipe([fx,2.928,z+.56*d],[fx,2.928,cz+s*11.44],.044,'teal');
    else pipe([fx,.171,z+.56*d],[fx,.171,cz+s*14],.044,'teal');
   }
  }
  box(fx,1.78,z,.177,1.615,1.041,'ocean',.061,true);
  label([1030,813,1012,591],fx-.094,2.185,z,.952,.536,face);
  for(let i=0;i<2;i++)label([0,807+i*141,980,135],fx-.096,1.771-.206*i,z,.929,.122,face);
  box(fx-.093,1.262,z,.047,.284,.835,'key',.024,true);
  for(let i=0;i<4;i++)box(fx-.139,1.261,z-.29+.194*i,.094,.128,.132,i===stage?'lit':'mint',.022);
  if(dx===-18){
   box(fx,2.838,z,.192,.463,1.837,'pine',.05,true);
   label(head,fx-.1,2.841,z,1.76,.201,face);
   if(dz===-7){
    box(x-.715,1.653,z+.914,.645,.534,.049,'paper');
    label([0,1432,765,608],x-.715,1.653,z+.941,.631,.508,0);
    box(x-.694,1.895,z+.951,.205,.081,.034,'ochre');
   }
  }
 }
 fixtureStops(colliders,'Arbor_tray',supports.tray);
 fixtureStops(colliders,'Arbor_post',supports.post);
 fixtureStops(colliders,'Arbor_foot',supports.foot);
 // The back of the desk display faces the approach. Repeat the same
 // telemetry on the operator side above the original chair.
 const desk=cx-21,front=cz+3.75;
 cast.block(desk,front,1.84,.82,.93);
 box(desk,1.231,front,1.069,.62,.125,'ocean',.028,true);
 for(const d of [-1,1])label([1030,813,1012,591],desk,1.239,front+d*.067,.968,.544,d<0?Math.PI:0);
 box(desk,.991,front,.37,.049,.157,'key');
 box(desk+.801,.962,front+.3,.433,.16,.414,'pine',.022,true);
 for(let i=0;i<3;i++)add(new T.CylinderGeometry(.055,.049,.164,9),desk+.677+i*.119,1.122,front+.29,i===1?'teal':'mint');
 // Flush flashing around the existing oval floor cutout. The new
 // skin sits outside the timber guard. Keep the climbing hole open.
 const ox=cx-4;
 const oval=(a,b)=>Array.from({length:96},(_,i)=>{
  const t=2*Math.PI*i/96;
  return new T.Vector2(a*Math.cos(t),b*Math.sin(t));
 });
 const flashing=new T.Shape([[-10.1,-4.7],[10.1,-4.7],[10.1,4.7],[-10.1,4.7]].map(p=>new T.Vector2(...p)));
 flashing.holes.push(new T.Path(oval(9.57,4.17)));
 // Take the ordinary deck joints and brass guides into one perimeter
 // seam. Key the UVs to the four straight edges, never the fan of
 // triangles around the opening or the timber ring on the other side.
 const flange=new T.ShapeGeometry(flashing).rotateX(-Math.PI/2);
 const {position,uv}=flange.attributes;
 for(let i=0;i<position.count;i++)
  uv.setXY(i,.5+position.getX(i)/20.2,.5+position.getZ(i)/9.4);
 add(flange,ox,.009,cz,'celadon',true);
 const base=new T.Shape(oval(10.09,4.69));
 base.holes.push(new T.Path(oval(9.67,4.27)));
 add(new T.ShapeGeometry(base).rotateX(-Math.PI/2),ox,.014,cz,'pine');
 // The transverse pipe rack shares the lamp housings at each end.
 const a=cx-18;
 box(a,3.129,cz,.26,.267,12.32,'ink',.043,true);
 box(a-.135,3.143,cz,.024,.067,12.17,'teal');
 for(const d of [-1,1])box(a,3.305,cz+1.25*d,.205,.33,.133,'ocean');
 box(a-.194,2.875,cz-1.58,.202,.644,2.122,'pine',.062,true);
 for(const d of [-1,1])label([812,1480,902,361],a-.194+d*.103,2.876,cz-1.58,2.06,.594,d*Math.PI/2);
 cast.top(a,cz,.26,12.32,3.13);
 cast.block(a-.194,cz-1.58,.202,2.122,3.197,2.553);
 return finish();
}
