import {castSheet} from './cast-sheet.js';
import {roomKeys} from './light-sources.js';
import * as T from 'three';
import {paint,fonts} from '../album.js';
import {albumKit} from './album-kit.js';
import {growX,growZ,stageAt} from './light-sources.js';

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
 g.fillStyle=paint.pine;g.fillRect(812,1480,1217,361);g.fillStyle=paint.chalk;
 g.font='800 213px '+fonts.title;g.fillText('GARDEN',871,1738,858);
 g.fillStyle=paint.frost;g.font='800 297px '+fonts.title;g.fillText('A',1760,1764);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}

// Beds and post spacing follow areas.js. Nothing crosses the central path
// below the lettering. The fig, glass floor and Chinampa stay independent.
export function growFittings(layout){
 const room=layout.rooms.find(r=>r.id==='d03-farm-1');
 const {box,pipe,add,label,finish}=albumKit(room.y,seedSheet());
 const {x:cx,z:cz}=room;
 const face=-Math.PI/2;
 const cast=castSheet(roomKeys.grow,{add});
 for(const dx of growX)for(const dz of growZ){
  const x=cx+dx,z=cz+dz,s=Math.sign(dz);
  const stage=stageAt(dx,dz);
  // Lamellae under the trays run across the direction of throw. Let
  // the exposed leaf tips break the edge of the top tray silhouette.
  for(const h of [-1,1])cast.block(x+h*2.486,z,.114,1.65,2.79);
  for(const y of [.30,1.18,2.06])cast.top(x,z,5.08,1.655,y);
  cast.block(x-2.615,z,.186,1.102,2.71);
  for(let j=0;j<11;j++){
   const u=x-2.3+j*.45+.094*Math.sin(j*8+dx),v=z+.73,h=2.06;
   const size=(.161+.088*stage)*(.94+.42*Math.cos(j*7.94+dz));
   for(const k of [-1,1]){
    const angle=1.35+.71*k+.49*Math.sin(j*11+dz),vx=Math.cos(angle)*size,vy=Math.sin(angle)*size;
    const [sx,sz]=roomKeys.grow.ray;
    const a=u+sx*h,b=v+sz*h;
    cast.print([[a,b],[a+.4*vx-.37*vy,b+.4*vy+.37*vx],[a+1.27*vx,b+1.27*vy],[a+.64*vx+.28*vy,b+.64*vy-.28*vx]]);
   }
  }
  const side=s===1?Math.PI:0;
  // Capped trunk above each rack and two low-voltage lamp strips.
  box(x,2.967,z,5.19,.288,1.81,'pine',.059,true);
  box(x,2.797,z,4.96,.073,1.607,'frost');
  for(const d of [-1,1]){
   box(x+d*2.486,1.651,z,.114,2.69,1.661,'porcelain',0,true);
   box(x+d*2.49,2.966,z,.235,.323,1.85,'ocean',.048,true);
   box(x+d*2.483,3.276,z,.117,.397,.157,'ocean');
  }
  for(let j=0;j<3;j++){
   const y=.3+j*.88;
   const u=z-s*.85;
   box(x,y,u,5.09,.16,.109,'pine');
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
 // The back of the desk display faces the approach. Repeat the same
 // telemetry on the operator side above the original chair.
 const desk=cx-21,front=cz+3.75;
 cast.block(desk,front,1.84,.82,.93);
 box(desk,1.231,front,1.069,.62,.125,'ocean',.028,true);
 for(const d of [-1,1])label([1030,813,1012,591],desk,1.239,front+d*.067,.968,.544,d<0?Math.PI:0);
 box(desk,.991,front,.37,.049,.157,'key');
 box(desk+.801,.962,front+.3,.433,.16,.414,'pine',.022,true);
 for(let i=0;i<3;i++)add(new T.CylinderGeometry(.055,.049,.164,9),desk+.677+i*.119,1.122,front+.29,i===1?'teal':'mint');
 // Paper flashing around the existing oval floor cutout. The new
 // skin sits outside the timber guard. Keep the climbing hole open.
 const ox=cx-4;
 const oval=(a,b)=>Array.from({length:96},(_,i)=>{
  const t=2*Math.PI*i/96;
  return new T.Vector2(a*Math.cos(t),b*Math.sin(t));
 });
 const flashing=new T.Shape([[-10.1,-4.7],[10.1,-4.7],[10.1,4.7],[-10.1,4.7]].map(p=>new T.Vector2(...p)));
 flashing.holes.push(new T.Path(oval(9.57,4.17)));
 add(new T.ShapeGeometry(flashing).rotateX(-Math.PI/2),ox,.009,cz,'paper');
 const base=new T.Shape(oval(10.09,4.69));
 base.holes.push(new T.Path(oval(9.67,4.27)));
 add(new T.ShapeGeometry(base).rotateX(-Math.PI/2),ox,.014,cz,'pine');
 // The transverse pipe rack shares the lamp housings at each end.
 const a=cx-18;
 box(a,3.129,cz,.26,.267,12.32,'ink',.043,true);
 box(a-.135,3.143,cz,.024,.067,12.17,'teal');
 for(const d of [-1,1])box(a,3.305,cz+1.25*d,.205,.33,.133,'ocean');
 box(a-.194,2.768,cz-3.928,.202,.723,2.46,'pine',.062,true);
 for(const d of [-1,1])label([812,1480,1217,361],a-.194+d*.103,2.769,cz-3.928,2.39,.683,d*Math.PI/2);
 return finish();
}
