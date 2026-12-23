import * as T from 'three';
import {paint as p,fonts} from '../album.js';
import {fixtureStops} from './album-kit.js';
import {roomKeys} from './light-sources.js';

// A roll of observing sheets. The large blue proof is an unfinished
// drawing of the planet, separate from both the sky and the compass.
const plate=[1370,10,660,778],leader=[868,434,461,161];

export function transitSheet(g){
 g.save();
 g.translate(plate[0]+plate[2],plate[1]);
 g.rotate(Math.PI/2);
 const line=(x,y,a,b,col=p.ink,w=3)=>{
  g.strokeStyle=col;g.lineWidth=w;
  g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();
 };
 const circle=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,2*Math.PI);};
 const text=(s,x,y,h,c=p.key,f=fonts.label)=>{
  g.fillStyle=c;g.font='800 '+h+'px '+f;g.fillText(s,x,y);
 };
 g.textAlign='left';g.lineCap='round';g.lineJoin='round';
 g.fillStyle=p.paper;g.fillRect(0,0,778,660);
 for(const x of [19,758]){
  for(let i=0;i<21;i++){
   g.fillStyle=p.ocean;g.fillRect(x-6,21+31*i,12,11);
  }
  line(x===19?35:742,0,x===19?35:742,661,p.sky,2);
 }
 g.fillStyle=p.key;g.fillRect(52,86,446,440);
 g.fillStyle=p.ink;g.fillRect(516,86,206,8);
 text('MARS',516,157,58,p.key,fonts.title);
 text('D 17',520,198,31,p.pine);
 for(const h of [221,293,365,437,504])line(518,h,721,h,p.sky);
 g.save();
 g.translate(275,303);g.rotate(-.183);
 circle(0,0,175);g.fillStyle=p.sky;g.fill();
 g.save();g.clip();
 // The thin crescent on the left is left in the paper's blue.
 g.beginPath();g.moveTo(-61,-179);
 g.bezierCurveTo(-161,-91,-121,104,17,176);
 g.lineTo(224,184);g.lineTo(216,-179);g.closePath();
 g.fillStyle=p.chalkBlue;g.fill();
 const wash=()=>{
  g.beginPath();g.moveTo(-149,49);
  g.bezierCurveTo(-17,-6,-58,46,23,17);
  g.bezierCurveTo(71,1,87,73,132,16);
  g.lineTo(208,33);g.lineTo(220,210);g.lineTo(-173,220);g.closePath();
  g.fillStyle=p.ocean;g.fill();
 };
 wash();
 g.fillStyle=p.key;g.beginPath();
 g.moveTo(-72,-74);g.quadraticCurveTo(-26,-112,69,-63);
 g.lineTo(49,-57);g.lineTo(10,-68);g.lineTo(-21,-57);g.closePath();g.fill();
 line(-2,-11,26,-18,p.paper,9);line(25,-18,86,-10,p.paper,5);
 for(const y of [-76,0,76]){
  g.beginPath();g.moveTo(-185,y);
  g.quadraticCurveTo(0,y+38,185,y);g.strokeStyle=p.teal;g.lineWidth=2;g.stroke();
 }
 g.beginPath();g.ellipse(0,0,99,175,0,0,Math.PI*2);
 g.strokeStyle=p.teal;g.stroke();
 for(let j=0;j<6;j++)line(-169+j*8,-47+j*20,-145+j*10,-70+j*20,p.key,4);
 g.restore();
 circle(0,0,175);g.lineWidth=5;g.strokeStyle=p.paper;g.stroke();
 line(0,-196,0,195,p.paper,2);
 for(const s of [-1,1])line(151*s,0,202*s,0,p.paper,6);
 text('N',17,-179,28,p.paper);
 g.restore();
 // Grease pencil, sighting time and a second shift, by hand.
 g.save();g.translate(530,232);g.rotate(-.094);
 g.strokeStyle=p.key;g.lineWidth=7;g.beginPath();
 g.ellipse(12,33,12,23,.2,0,2*Math.PI);
 g.moveTo(41,21);g.bezierCurveTo(78,-14,64,33,37,57);g.lineTo(62,55);
 g.moveTo(83,29);g.lineTo(84,27);g.moveTo(81,48);g.lineTo(82,46);
 g.moveTo(101,26);g.lineTo(117,12);g.lineTo(110,55);
 g.moveTo(156,31);g.bezierCurveTo(116,15,181,-6,160,24);
 g.bezierCurveTo(105,73,197,58,156,31);g.stroke();
 line(0,69,186,64,p.pine,4);
 g.translate(-9,94);
 g.beginPath();g.moveTo(49,16);g.bezierCurveTo(40,-1,-8,27,26,34);
 g.bezierCurveTo(84,54,31,71,7,58);g.moveTo(62,58);g.lineTo(63,56);
 g.moveTo(91,20);g.bezierCurveTo(134,-20,126,21,83,62);
 g.lineTo(126,57);g.strokeStyle=p.pine;g.lineWidth=8;g.stroke();
 g.restore();
 g.beginPath();g.moveTo(589,461);g.quadraticCurveTo(512,505,431,444);
 g.lineTo(456,447);g.moveTo(431,444);g.lineTo(441,470);
 g.lineWidth=6;g.strokeStyle=p.teal;g.stroke();
 line(54,550,594,550,p.ink,4);
 for(let i=0;i<=40;i++)line(58+13*i,550,58+13*i,550+(i%5?12:28),p.ink,3);
 text('LIMB',615,568,36,p.ink,fonts.title);
 // Shade immediately below the feed wheel and the paper guides.
 g.fillStyle=p.lavender;
 g.beginPath();g.moveTo(0,34);g.lineTo(778,34);g.lineTo(778,73);
 g.lineTo(0,64);g.closePath();g.fill();
 g.fillRect(0,471,48,7);g.fillRect(731,471,47,7);
 g.restore();
 // Earlier sight, crossed out, torn diagonally across the feed.
 g.save();g.translate(...leader.slice(0,2));g.textAlign='left';
 g.fillStyle=p.custard;g.fillRect(0,0,461,161);
 g.fillStyle=p.key;
 for(let i=0;i<5;i++)g.fillRect(15,31*i+13,12,12);
 line(42,0,42,161,p.sky);
 text('01',63,125,76,p.key);
 text('58',190,125,76,p.key);
 g.fillStyle=p.key;g.fillRect(166,87,10,10);g.fillRect(166,114,10,10);
 line(53,133,303,64,p.pine,9);
 line(93,146,276,41,p.pine,5);
 g.fillStyle=p.lavender;g.fillRect(0,0,461,29);
 g.restore();
}

export const easel={x:202.72,z:4.52,yaw:-2.05};

export function transitRoll({box,add,pipe},cast,colliders,deck){
 const {x,z,yaw}=easel,c=Math.cos(yaw),s=Math.sin(yaw);
 const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);
 const lean=-.174,tilted=q.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),lean));
 const at=(i,y,j)=>[x+i*c+j*s,y,z+j*c-i*s];
 const slab=(a,y,b,w,h,d,col,r=0,line=false,turn=q)=>box(...at(a,y,b),w,h,d,col,r,line,turn);
 const spool=(a,b,h,t,r,col,n=28)=>add(new T.CylinderGeometry(r,r,b-a,n).rotateZ(Math.PI/2),
  ...at((a+b)/2,h,t),col,false,q);
 const shade=(a,b,w,d,h,base=0)=>{
  const [u,,v]=at(a,0,b);
  cast.block(u,v,w,d,h,base,yaw);
 };
 // A two-legged rack. The paper is pinched between the rollers.
 // The perforations and the actual feed guides line up down both sides.
 for(const side of [-1,1]){
  const u=.566*side;
  slab(u,.052,0,.281,.101,.562,'key',.026);
  slab(u,.121,-.017,.191,.091,.385,'ocean',.023);
  slab(u,.462,-.055,.092,.717,.12,'ocean',0,true);
  slab(u-.017,.44,.008,.034,.459,.012,'sky');
  shade(u,0,.281,.562,.104);
  shade(u,-.055,.092,.12,.83);
  const j=.699*side;
  slab(j,1.327,-.076,.114,1.246,.235,'key',.026,true,tilted);
  slab(j,1.323,.045,.071,.78,.025,'sky',0,false,tilted);
  shade(j,-.08,.112,.221,1.904,.697);
 }
 slab(0,.293,-.095,1.107,.113,.093,'key');
 shade(0,-.095,1.109,.093,.35,.236);
 slab(0,1.325,-.071,1.371,1.162,.134,'ocean',.03,true,tilted);
 // The diagonal brace and the back of the feed mechanism.
 const panel=(i,h,j,w,height,d,col,b=0,seam=false)=>
  slab(i,h,j+Math.tan(lean)*(h-1.325),w,height,d,col,b,seam,tilted);
 panel(0,1.32,-.144,1.114,.964,.032,'watchBlue',.009,true);
 panel(0,1.258,-.163,1.053,.684,.015,'ocean',0,true);
 for(const side of [-1,1]){
  panel(side*.585,1.316,-.167,.068,1.015,.044,'sky',.01);
  for(const h of [.827,1.766]){
   panel(side*.585,h,-.189,.151,.098,.034,'key');
   panel(side*.585,h,-.213,.04,.039,.011,'ochre');
  }
 }
 // The back carries the spare roll. Its two restraints latch into
 // the axle of the frame, next to the winding handle.
 spool(-.446,.411,1.056,-.202,.073,'vellum');
 for(const i of [-.329,.298])spool(i-.036,i+.036,1.056,-.193,.105,'key');
 for(const h of [1.29,1.383,1.476])panel(-.206,h,-.18,.497,.031,.032,'key');
 panel(.307,1.397,-.173,.301,.32,.09,'key',.023,true);
 panel(.307,1.397,-.225,.199,.201,.017,'sky',0,true);
 panel(.307,1.397,-.253,.054,.133,.054,'ochre',.013);
 panel(0,1.702,-.172,.681,.056,.039,'ink',.013);
 panel(0,1.702,-.197,.457,.027,.014,'teal');
 // Project the corners of the inclined board, preserving the window
 // of light between its feet.
 const [dx,dz]=roomKeys.lounge.ray;
 cast.print([[-.695,.716],[.695,.716],[.695,1.938],[-.695,1.938]].map(([a,h])=>{
  const [u,,v]=at(a,h,-.071+Math.tan(lean)*(h-1.325));
  return [u+dx*h,v+dz*h];
 }));
 spool(-.684,.684,1.897,-.103,.097,'stoneware');
 spool(-.703,.703,.745,.094,.111,'key');
 for(const k of [-1,1]){
  const a=.647*k,b=.742*k;
  spool(Math.min(a,b),Math.max(a,b),1.897,-.103,.111,'ocean');
  spool(Math.min(a,b),Math.max(a,b),.745,.094,.131,'ocean');
  slab(.585*k,1.085,.102,.079,.188,.064,'key',.013,true,tilted);
  slab(.585*k,1.086,.138,.051,.105,.012,'ochre',0,false,tilted);
 }
 spool(.73,.768,1.897,-.103,.082,'ochre');
 spool(-.836,-.738,.745,.094,.099,'ochre');
 spool(-.856,-.807,.745,.094,.083,'key');
 spool(-.863,-.848,.745,.094,.044,'teal');
 // Wrap the same sheet across the feed lip and the return drum.
 // The atlas rectangle is stored a quarter turn clockwise.
 const paper=new T.PlaneGeometry(1.226,1,1,24);
 const {position,uv}=paper.attributes;
 for(let i=0;i<position.count;i++){
  const u=uv.getX(i),v=uv.getY(i),t=1-v;
  const curl=Math.max(0,t-.83)/.17,h=1.88-t*1.113;
  position.setXYZ(i,(u-.5)*1.226,h,.026+Math.tan(lean)*(h-1.325)+.063*curl*curl);
  uv.setXY(i,v,1-u);
 }
 paper.computeVertexNormals();
 add(paper,...at(0,0,0),null,'flat',q,plate);
 // A short tab hangs over the bottom roller, still curling. Keep
 // the sheet and its return inside the footprint of the rack.
 const tail=new T.PlaneGeometry(.72,.28,8,7);
 const {position:t,uv:st}=tail.attributes;
 const tear=[.076,.08,.083,.087,.112,.124,.163,.235,.256];
 for(let i=0;i<t.count;i++){
  const u=st.getX(i),v=st.getY(i),h=.728+(.289-tear[i%9])*(v-1);
  const fall=(.728-h)/.235;
  st.setY(i,1+ (h-.728)/.229);
  t.setXYZ(i,-.615+u*.762,h,.185+.128*fall*fall-.028*fall);
 }
 tail.computeVertexNormals();
 const reverse=tail.clone();
 // The reverse carries no type.
 const index=reverse.index.array;
 for(let i=0;i<index.length;i+=3)[index[i],index[i+1]]=[index[i+1],index[i]];
 reverse.computeVertexNormals();
 add(reverse,...at(0,0,-.002), 'lavender','flat',q);
 add(tail,...at(0,0,0),null,'flat',q,leader);
 // A pencil in the right-hand clip, a torn piece of masking tape
 // and an empty left clip. A single safety catch on the upper roll.
 slab(-.472,1.885,.001,.152,.125,.039,'orange',.009);
 slab(-.462,1.905,.024,.089,.023,.015,'key');
 slab(.698,1.204,.122,.142,.071,.191,'ocean',.009,true);
 pipe(at(.686,1.076,.186),at(.735,1.659,.084),.021,'ochre');
 pipe(at(.735,1.656,.084),at(.741,1.732,.07),.023,'teal');
 const tipA=new T.Vector3(...at(.686,1.076,.186)),tipB=new T.Vector3(...at(.678,.994,.201));
 const tipAxis=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),tipB.clone().sub(tipA).normalize());
 add(new T.ConeGeometry(.022,tipA.distanceTo(tipB),9),...tipA.lerp(tipB,.5).toArray(),'chalk',false,tipAxis);
 slab(-.459,.848,.159,.186,.064,.012,'sand',0,false,tilted);
 fixtureStops(colliders,'Lounge_transit',[[x,deck,z,0,yaw]]);
}
