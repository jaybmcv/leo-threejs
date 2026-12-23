import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {escapeSeatPlan} from '../plan/shuttle-seats-v2.js';
import {paint} from './arrival-decor.js';
import {paint as stock} from '../album.js';
import {W,H,cabinSheet,instruments,collarFaces} from './pod-instruments.js';

const teal=0x10323a,ink=0x10232d,gold=0xe8a648,pearl=0xeee3c9,glow=0xffebae;
const copper=0xa37449,sea=0x287071,blue=0x80d9d1;
export function panel(width,height){
 // Reused by desks, bridge instruments and the two pilot stations.
 const map=paint(1024,480,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#103945');g.addColorStop(1,'#061721');c.fillStyle=g;c.fillRect(0,0,w,h);
  c.fillStyle='#ffdc9d';c.font='600 26px "Segoe UI",sans-serif';c.fillText('L E O    /    T E R M I N A L',36,49);
  c.font='21px Consolas,monospace';c.fillStyle='#79dbce';c.fillText('●   LINK STABLE',788,49);
  for(let j=0;j<4;j++){
   const y=108+j*89;c.fillStyle='#def5e9';c.fillText(['CABIN','TRANSIT','PRESSURE','UPLINK'][j],40,y+14);
   for(let i=0;i<21;i++){c.fillStyle=i<18-j%3?'#7edcd6':'#224653';c.fillRect(40+15*i,y+36,11,9)}
   c.fillStyle='#ffdd9b';c.fillText(['01','06','101 kPa','98%'][j],364,y+14);
  }
  c.save();c.translate(741,262);c.strokeStyle='#49747a';c.lineWidth=2;
  for(let i=1;i<=4;i++){c.beginPath();c.ellipse(0,0,i*62,i*42,0,0,Math.PI*2);c.stroke()}
  for(let i=0;i<12;i++){c.beginPath();c.moveTo(0,0);c.lineTo(225*Math.cos(i*.524),153*Math.sin(i*.524));c.stroke()}
  c.rotate(-.43);c.strokeStyle='#ffd082';c.lineWidth=4;c.beginPath();c.ellipse(0,0,207,83,0,0,Math.PI*2);c.stroke();
  c.fillStyle='#95e8d8';c.beginPath();c.arc(0,0,36,0,Math.PI*2);c.fill();c.restore();
 });
 return new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,toneMapped:false}));
}
export function display(owner,proto,x,y,z,w,h,yaw=0,tilt=0){
 const m=proto.clone();m.position.set(x,y,z);m.rotation.order='YXZ';m.rotation.set(tilt,yaw,0);m.scale.set(w,h,1);owner.add(m);return m;
}
function exterior(make,material){
 const g=new T.Group(),b=make(g,'Pod • boarding collar and service end'),{box,add}=b;
 // Lower rub rail, flush side cheeks and paired marker lamps. Leave the
 // placard cutouts open, since every pod has its own printed identifier.
 for(const e of [-1,1]){
  for(const s of [-1,1]){
   const z=s*2.505;
   if(e>0&&s<0){
    // Phase 4 leaves v = -3.25 to -2.05 open for inspection. A second
    // full-width louvre here used to hide the path through to the hull.
    box(10.943,2.517,-2.65,.324,.363,1.223,teal);
    box(11.112,2.49,-2.65,.023,.064,.853,glow);
    for(const [left,right] of [[-3.74,-3.25],[-2.05,-1.265]]){
     const mid=(left+right)/2,w=right-left;
     box(10.907,1.426,mid,.33,2.589,w,pearl);
     box(11.084,.437,mid,.039,.587,w,teal);
     box(11.089,1.597,mid,.043,1.502,w-.091,ink);
     for(let i=0;i<7;i++)box(11.113,1.083+i*.164,mid,.029,.069,w-.154,sea);
     box(11.111,2.528,mid,.043,.048,w-.121,blue);
    }
    continue;
   }
   box(e*10.993,.438,z,.04,.449,2.515,teal);
   for(const y of [.651,2.69])box(e*11.022,y,z,.044,.037,2.525,teal);
   for(const v of [1.275,3.72])box(e*11.03,1.67,s*v,.048,2.03,.035,ink);
   for(const y of [.811,2.46])for(const v of [1.361,3.642])box(e*11.045,y,s*v,.037,.069,.069,0x8daac9);
   if(e<0){
    for(const [y,h] of [[.818,.306],[2.487,.41]])box(-10.996,y,z,.025,h,2.48,pearl);
    for(const v of [1.278,3.704])box(-10.994,1.632,s*v,.022,1.325,.045,pearl);
    box(-11.012,1.425,s*1.129,.047,2.48,.262,teal);
    box(-11.036,.611,s*1.112,.057,.892,.179,0x426675);
    box(-11.034,2.499,s*1.129,.094,.314,.217,sea);
   }else{
    box(11.001,1.67,z,.04,2.01,2.47,pearl);
    box(11.038,1.58,z,.047,1.44,1.99,ink);
    box(11.025,.447,s*3.417,.08,.211,.42,ink);
    box(11.071,.447,s*3.417,.014,.098,.283,glow);
    box(11.067,1.58,z,.024,1.38,1.93,teal);
    for(let j=0;j<9;j++)box(11.09,1.1+j*.12,z,.045,.043,1.47,0x507372);
   }
  }
  // Follow the sloped shoulder instead of boxing off the roof.
  box(e*10.907,2.965,0,.03,.479,7.37,pearl,e*.373);
  box(e*10.907,3.04,0,.045,.046,7.35,sea,e*.373);
 }
 box(11.014,1.49,0,.08,2.38,2.43,ink);
 for(const [a,c,col] of [[.85,1.03,0x87a6bf],[.795,.86,pearl],[.58,.77,teal],[.52,.58,glow]]){
  add(new T.RingGeometry(a,c,32).rotateY(Math.PI/2),11.072,1.49,0,col);
 }
 for(let i=0;i<8;i++)box(11.12,1.49+.946*Math.sin(i*.7854),.946*Math.cos(i*.7854),.17,.101,.107,pearl);
 const collar=b.finish();
 cabinFinish(collar,material,collarFaces);
 // The walk stops 0.35 m beyond the bow bulkhead. Recess the service
 // fittings into its reveal as a unit. Even the tallest dog must clear
 // both the foot of the walker and the near plane at the inspection stop.
 const p=collar.geometry.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i);
  if(x>10.7)p.setX(i,10.81+(x-10.73)*.355);
 }
 return g;
}

// Keep the nearest pod a single draw. Its existing vertex-coloured
// shapes sample solid white. The worked faces use the same sheet.
function cabinFinish(mesh,material,draw){
 const pos=[],uv=[],rgb=[],tint=new T.Color();
 const quad=(a,b,c,d,s)=>{
  const [x,y,w,h]=Array.isArray(s)?s:[16,16,0,0];
  tint.set(Array.isArray(s)?0xffffff:stock[s]);
  for(const [p,u,v] of [[a,0,0],[b,1,0],[c,1,1],[a,0,0],[c,1,1],[d,0,1]]){
   pos.push(...p);uv.push((x+u*w)/W,1-(y+v*h)/H);rgb.push(tint.r,tint.g,tint.b);
  }
 };
 draw(quad);
 const shell=mesh.geometry,face=new T.BufferGeometry();
 const vt=shell.attributes.uv;
 for(let i=0;i<vt.count;i++)vt.setXY(i,16/W,1-16/H);
 const attr=(k,a,n=3)=>face.setAttribute(k,new T.Float32BufferAttribute(a,n));
 attr('position',pos);attr('uv',uv,2);attr('color',rgb);face.computeVertexNormals();
 mesh.geometry=mergeGeometries([shell,face]);
 mesh.material=material;
 shell.dispose();face.dispose();
}
function inside(make,seats,material){
 const g=new T.Group(),b=make(g,'Pod • cabin and seat backs'),{box}=b;
 for(const s of [-1,1]){
  box(0,.53,s*3.61,21.05,.78,.028,pearl);
  box(0,.92,s*3.579,21.05,.024,.059,sea);
 }
 for(const seat of seats){
  const [x,,z]=seat.local;
  box(x-.342,1.03,z,.033,.481,.394,ink);
  box(x-.371,.857,z,.023,.046,.271,teal);
  box(x-.28,1.501,z,.125,.027,.425,0xc5dee0);
  for(const s of [-1,1]){
   box(x-.25,1.378,z+s*.217,.183,.209,.037,teal,-.115);
   box(x,.665,z+s*.248,.478,.063,.046,ink);
   box(x-.18,.565,z+s*.248,.058,.16,.043,sea);
  }
 }
 for(const s of [-1,1]){
  if(s<0)continue; // Keep the outboard inspection access clear.
  box(10.58,1.41,s*2.93,.05,2.4,1.15,teal);
  for(const y of [.42,.57,2.39])box(10.519,y,s*2.93,.099,.037,1.04,gold);
 }
 cabinFinish(b.finish(),material,q=>instruments(q,seats));return g;
}
function hatchTrim(scene,make){
 // Keep both leaves eligible for the moving feature batch. Children would
 // force up to two separate draws per craft, even behind the other decks.
 const models=[-1,1].map(sign=>{
  const g=new T.Group(),b=make(g,'Pod • enamel hatch leaf');
  b.box(0,1.31,0,.93,2.60,.075,teal);
  for(const f of [-1,1]){
   const skin=(x,y,w,h,d,col,tilt=0)=>b.add(new T.PlaneGeometry(w,h).rotateY(f<0?Math.PI:0).rotateZ(sign*tilt),sign*x,y,f*d,col);
   skin(0,1.306,.875,2.493,.042,ink);
   skin(.019,1.307,.794,2.338,.048,pearl);
   skin(.019,.437,.763,.559,.057,teal);
   skin(.018,.671,.753,.032,.061,blue);
   skin(-.229,1.364,.216,.723,.056,0xaaa3c6);
   skin(-.269,1.398,.15,.65,.065,ink);
   b.box(-sign*.269,1.398,f*.089,.062,.44,.037,0xff802c);
   skin(.018,2.041,.744,.366,.056,ink);
   skin(.016,2.067,.616,.168,.063,sea);
   skin(.041,2.075,.383,.085,.071,blue);
   skin(.018,1.835,.624,.025,.057,0x718ead);
   // An arrow on each leaf points outboard along the sliding track.
   for(const k of [-1,1])skin(.197,1.4+k*.081,.27,.073,.056,teal,-k*.742);
   skin(.299,.302,.083,.21,.061,sea);
  }
  return mergeVertices(b.finish().geometry);
 });
 scene.traverse(o=>{
  if(o.name==='V2_shuttle_door_leaf')o.geometry=models[o.position.x>0?1:0];
 });
}
export function podDetail(scene,layout,make){
 hatchTrim(scene,make);
 const first=layout.shuttles[0],seats=first.seats??escapeSeatPlan(first,first.id);
 const material=new T.MeshBasicMaterial({map:paint(W,H,c=>cabinSheet(c,seats)),vertexColors:true,side:T.DoubleSide,toneMapped:false});
 const ends=exterior(make,material),cabin=inside(make,seats,material);
 // The nearest cabin owns the detail model. Unique seating and the door
 // controllers remain on the authored hulls at all distances.
 scene.add(cabin);cabin.visible=false;
 const boats=layout.shuttles.map(s=>{
  const g=ends.clone();g.position.set(s.x,s.y,s.z);g.rotation.y=s.yaw;
  g.visible=false;scene.add(g);return g;
 });
 return p=>{
  let closest=null,best=Infinity;
  for(const g of boats){
   const a=g.position,dy=p.y-a.y,dx=Math.abs(p.x-a.x),dz=Math.abs(p.z-a.z);
   g.visible=dy>-.4&&dy<3.55&&dx<62&&dz<77;
   if(g.visible&&dx<4.32&&dz<17&&dx+dz<best){closest=g;best=dx+dz}
  }
  cabin.visible=!!closest;
  if(closest){cabin.position.copy(closest.position);cabin.rotation.copy(closest.rotation)}
 };
}
