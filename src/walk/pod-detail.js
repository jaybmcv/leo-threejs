import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {escapeSeatPlan} from '../plan/shuttle-seats-v2.js';
import {paint} from './arrival-decor.js';
import {paint as stock} from '../album.js';
import {W,H,cabinSheet,instruments} from './pod-instruments.js';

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
function exterior(make){
 const g=new T.Group(),b=make(g,'Pod • boarding collar and service end'),{box,add}=b;
 // Lower rub rail, flush side cheeks and paired marker lamps. Leave the
 // placard cutouts open, since every pod has its own printed identifier.
 for(const e of [-1,1]){
  for(const s of [-1,1]){
   const z=s*2.505;
   box(e*10.993,.438,z,.04,.449,2.515,teal);
   for(const y of [.265,.651,2.69])box(e*11.022,y,z,.044,.037,2.525,gold);
   box(e*11.025,.447,s*3.417,.08,.211,.42,ink);
   box(e*11.071,.447,s*3.417,.014,.098,.283,glow);
   for(let i=0;i<5;i++)box(e*11.044,.362+i*.043,s*1.73,.023,.019,.52,copper);
   for(const v of [1.275,3.72])box(e*11.03,1.67,s*v,.048,2.03,.035,gold);
   for(const y of [.804,2.46])for(const v of [1.41,3.56])box(e*11.045,y,s*v,.037,.055,.055,copper);
   if(e<0){
    for(const [y,h] of [[.818,.306],[2.487,.41]])box(-10.996,y,z,.025,h,2.48,pearl);
    for(const v of [1.278,3.704])box(-10.994,1.632,s*v,.022,1.325,.045,pearl);
    box(-11.012,1.425,s*1.129,.047,2.48,.262,teal);
    for(const y of [.72,1.82,2.41])box(-11.04,y,s*1.129,.026,.12,.116,glow);
   }else{
    box(11.001,1.67,z,.04,2.01,2.47,pearl);
    box(11.038,1.58,z,.047,1.44,1.99,copper);
    box(11.067,1.58,z,.024,1.38,1.93,teal);
    for(let j=0;j<9;j++)box(11.09,1.1+j*.12,z,.045,.043,1.47,0x507372);
   }
  }
  // Follow the sloped shoulder instead of boxing off the roof.
  box(e*10.907,2.965,0,.03,.479,7.37,pearl,e*.373);
  box(e*10.907,3.04,0,.045,.046,7.35,gold,e*.373);
 }
 box(11.014,1.49,0,.08,2.38,2.43,ink);
 for(const [a,c,col] of [[.85,1.03,copper],[.795,.86,gold],[.58,.77,teal],[.52,.58,glow]]){
  add(new T.RingGeometry(a,c,32).rotateY(Math.PI/2),11.072,1.49,0,col);
 }
 for(let i=0;i<8;i++)box(11.12,1.49+.946*Math.sin(i*.7854),.946*Math.cos(i*.7854),.17,.101,.107,pearl);
 b.finish();return g;
}

// Keep the nearest pod a single draw. Its existing vertex-coloured
// shapes sample solid white. The worked faces use the same sheet.
function cabinFinish(mesh){
 const pos=[],uv=[],rgb=[],tint=new T.Color();
 const quad=(a,b,c,d,s)=>{
  const [x,y,w,h]=Array.isArray(s)?s:[16,16,0,0];
  tint.set(Array.isArray(s)?0xffffff:stock[s]);
  for(const [p,u,v] of [[a,0,0],[b,1,0],[c,1,1],[a,0,0],[c,1,1],[d,0,1]]){
   pos.push(...p);uv.push((x+u*w)/W,1-(y+v*h)/H);rgb.push(tint.r,tint.g,tint.b);
  }
 };
 instruments(quad);
 const shell=mesh.geometry,face=new T.BufferGeometry();
 const vt=shell.attributes.uv;
 for(let i=0;i<vt.count;i++)vt.setXY(i,16/W,1-16/H);
 const attr=(k,a,n=3)=>face.setAttribute(k,new T.Float32BufferAttribute(a,n));
 attr('position',pos);attr('uv',uv,2);attr('color',rgb);face.computeVertexNormals();
 mesh.geometry=mergeGeometries([shell,face]);
 mesh.material=new T.MeshBasicMaterial({map:paint(W,H,cabinSheet),vertexColors:true,side:T.DoubleSide,toneMapped:false});
 shell.dispose();face.dispose();
}
function inside(make,seats){
 const g=new T.Group(),b=make(g,'Pod • cabin and seat backs'),{box,add}=b;
 box(0,.133,0,21.36,.01,7.23,0x223d43);
 for(const z of [-2.325,-.775,.775,2.325]){
  box(-.63,.145,z,19.84,.009,.87,0x375658);
  for(const dz of [-.4,.4])box(-.63,.153,z+dz,19.84,.007,.023,gold);
 }
 for(let j=0;j<11;j++){
  const x=-9.65+1.93*j;
  box(x,2.916,0,1.916,.018,6.19,pearl);
  box(x,2.892,0,1.775,.018,1.244,0xd6c5a8);
  box(x,2.876,0,1.711,.017,1.187,pearl);
  if(j%3===1)for(let i=-4;i<=4;i++)box(x,2.859,i*.055,.72,.016,.025,0x9e917a);
  for(const z of [-2.26,2.26]){
   box(x,2.884,z,1.68,.051,.255,teal);box(x,2.85,z,1.57,.032,.162,glow);
  }
  for(const s of [-1,1]){
   box(x,2.73,s*2.986,1.91,.251,.21,teal);
   box(x,2.668,s*2.874,1.91,.025,.029,gold);
   box(x,.53,s*3.61,1.91,.78,.028,pearl);
   box(x,.92,s*3.579,1.91,.024,.059,gold);
  }
 }
 for(const seat of seats){
  const [x,,z]=seat.local;
  box(x-.342,1.03,z,.033,.481,.434,pearl);
  box(x-.364,1.105,z,.021,.212,.346,ink);
  // The back of the status strip is buried in the shell.
  add(new T.PlaneGeometry(.251,.017).rotateY(-Math.PI/2),x-.385,1.147,z,blue);
  box(x-.379,1.094,z+.034,.012,.013,.183,gold);
  box(x-.369,.879,z,.037,.071,.255,copper);
  box(x-.28,1.499,z,.128,.023,.411,copper);
  for(const s of [-1,1]){
   box(x-.25,1.377,z+s*.217,.183,.2,.037,teal);
   box(x,.665,z+s*.248,.478,.063,.046,ink);
   box(x-.18,.565,z+s*.248,.058,.16,.043,copper);
  }
 }
 for(const s of [-1,1]){
  if(s<0)continue; // Keep the outboard inspection access clear.
  box(10.58,1.41,s*2.93,.05,2.4,1.15,teal);
  for(const y of [.42,.57,2.39])box(10.519,y,s*2.93,.099,.037,1.04,gold);
 }
 cabinFinish(b.finish());return g;
}
function hatchTrim(scene,make){
 // Keep both leaves eligible for the moving feature batch. Children would
 // force up to two separate draws per craft, even behind the other decks.
 const models=[-1,1].map(sign=>{
  const g=new T.Group(),b=make(g,'Pod • enamel hatch leaf');
  b.box(0,1.31,0,.93,2.60,.075,teal);
  for(const f of [-1,1]){
   const skin=(x,y,w,h,d,col)=>b.add(new T.PlaneGeometry(w,h).rotateY(f<0?Math.PI:0),sign*x,y,f*(d-.027),col);
   skin(0,1.307,.862,2.487,.069,ink);
   skin(0,1.327,.777,2.284,.081,pearl);
   skin(0,.527,.706,.555,.097,teal);
   skin(0,.846,.767,.048,.101,gold);
   skin(-.264,1.365,.12,.619,.098,teal);
   b.box(-sign*.264,1.365,f*.089,.052,.435,.037,gold);
   skin(0,2.225,.624,.133,.097,teal);
   skin(0,2.225,.478,.04,.113,blue);
   for(let i=-1;i<=1;i++)skin(.055,1.04+i*.061,.382,.024,.103,copper);
   for(let i=-1;i<=1;i++)skin(.033,1.792+i*.032,.464,.011,.103,copper);
  }
  return mergeVertices(b.finish().geometry);
 });
 scene.traverse(o=>{
  if(o.name==='V2_shuttle_door_leaf')o.geometry=models[o.position.x>0?1:0];
 });
}
export function podDetail(scene,layout,make){
 hatchTrim(scene,make);
 const ends=exterior(make),cabin=inside(make,layout.shuttles[0].seats??escapeSeatPlan(layout.shuttles[0],layout.shuttles[0].id));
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
