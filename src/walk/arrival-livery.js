import * as T from 'three';
import {paint,paw} from './arrival-decor.js';
import {paint as stock} from '../album.js';

// Both pressure skins have matching local coordinates. Only the straight
// broadside gets a finish. Stern, hatch, emergency instructions and ports stay free.
const ports=[-9,-6,-2,2,6,9],length=21.49,height=2.49;
function broadside(){
 return paint(4096,512,(c,W,H)=>{
  c.translate(W/2,H);c.scale(W/length,-H/height);c.translate(0,-.24);
  const {ink,ocean,paper,porcelain,lavender,opal,sky,teal}=stock;
  function fill(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function circle(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
  function lock(x,y,r=.033){
   circle(x,y,r,ink);
   circle(x,y+.003,r*.692,porcelain);
   fill(ocean,x-r*.37,y-.003,r*.74,.008);
  }
  fill(paper,-10.75,.24,21.5,2.49);
  fill(porcelain,-10.75,2.45,21.5,.28);
  fill(ocean,-10.75,.24,21.5,.43);
  fill(ink,-10.75,.647,21.5,.023);
  fill(teal,-10.75,.67,21.5,.018);
  for(const u of [-10.36,-7.5,-4,0,4,7.5,10.36]){
   fill(ink,u-.007,.68,.014,2.05);
   for(const y of [.79,1.52,2.553])for(const s of [-1,1])lock(u+.082*s,y);
  }
  for(const v of [1.419,2.449,2.63])fill(ocean,-10.75,v,21.5,.013);
  for(const u of ports){
   // A seating step below each bronze bezel, indexed against the
   // pressure ring inside. Keep the full area of the port clear.
   circle(u+.031,1.81,.494,lavender);
   circle(u,1.86,.483,ink);
   circle(u,1.86,.465,porcelain);
   for(let j=0;j<4;j++){
    c.save();c.translate(u,1.86);c.rotate(Math.PI*(j*.5+.25));
    fill(ink,-.074,.413,.148,.127);
    fill(sky,-.059,.42,.118,.107);lock(0,.48,.03);
    c.restore();
   }
   fill(teal,u-.069,2.291,.138,.045);
  }
  // Access to the outer seal. A slotted keeper, two hinges, a captive
  // latch and its witness mark beside the port next to the hatch.
  const a=-8.119;
  fill(lavender,a-.346,1.469,.804,.849);
  fill(ink,a-.384,1.516,.769,.846);
  fill(porcelain,a-.36,1.54,.722,.796);
  fill(ink,a-.342,2.18,.681,.135);
  circle(a,2.245,.049,teal);circle(a,2.245,.027,ink);
  for(const sign of [-1,1])fill(paper,a+.184*sign-.076,2.235,.152,.02);
  for(const y of [1.662,2.086]){
   fill(ink,a-.405,y,.112,.051);fill(sky,a-.388,y+.011,.078,.029);
  }
  for(let j=0;j<4;j++)fill(ocean,a-.25,1.668+j*.051,.337,.026);
  fill(ocean,a+.172,1.731,.121,.317);
  fill(ink,a+.18,1.745,.102,.29);
  fill(stock.lit,a+.193,1.778,.041,.219);
  lock(a+.285,1.6);lock(a-.286,1.6);
  function patch(path,col){
   c.fillStyle=col;c.strokeStyle='#f7c46b';c.lineWidth=.024;
   const p=new Path2D(path);c.fill(p);c.stroke(p);
  }
  patch('M-3.78 1.373 C-1.6 1.44 -1.65 .88 2.34 .706 C5.85 .58 6.56 1.327 10.44 1.411 C6.47 1.18 7.74 .696 2.97 .667 C-1.2 .623 -.72 1.233 -3.78 1.373Z','#b44b1c');
  patch('M-2.95 1.311 C.6 .916 .18 1.528 3.01 1.398 S6.19 1.068 9.68 1.393 C6.5 1.207 5.89 .638 2.77 .674 C-.48 .709 .23 .986 -2.95 1.311Z','#07343d');
  // Vector silhouette, including the split hind feet, streaming tail and tucked ear.
  c.save();c.translate(2.54,1.043);c.scale(1.42,.93);
  c.fillStyle='#ffdf9e';
  c.fill(new Path2D('M-.5 .085 C-.96 .087 -1.35 -.133 -1.74 .084 Q-1.97 .225 -1.82 .235 C-1.44 -.126 -1.04 .21 -.54 .162 C-.34 .294 -.076 .185 .177 .097 Q.445 .096 .613 .196 L.654 .335 L.727 .262 L.799 .358 L.835 .237 L.958 .149 L.929 .083 L.751 .054 Q.922 -.087 1.19 -.082 L1.393 -.135 Q1.448 -.202 1.345 -.195 L1.112 -.154 L.762 -.145 L1.078 -.239 L1.343 -.252 Q1.396 -.318 1.268 -.303 L1.032 -.296 L.605 -.157 Q.451 -.195 .281 -.09 C.09 -.108 -.047 -.003 -.247 -.032 L-.532 -.207 L-.88 -.267 Q-.958 -.232 -.846 -.19 L-.581 -.136 L-.399 .036 L-.73 -.076 L-1.13 -.152 Q-1.211 -.132 -1.122 -.086 L-.794 -.003 Z'));
  c.restore();
  circle(10,1.908,.345,'#e9ad4a');circle(10,1.908,.309,'#082a32');
  c.save();c.scale(1,-1);paw(c,10,-1.908,.51,'#ffcd6e');c.restore();
  for(let i=0;i<7;i++){c.fillStyle='#463a33';c.fillRect(9.34,.764+i*.053,.78,.025)}
  for(const x of [-9.96,-6.02,0,6,9.96]){
   fill(ink,x-.276,.249,.55,.211);
   fill(sky,x-.251,.264,.503,.172);
   fill(ink,x-.216,.283,.432,.124);
   fill(opal,x-.194,.294,.388,.095);
   for(const k of [-1,1])lock(x+k*.24,.354,.025);
  }
  c.strokeStyle='#bc8f54';c.lineWidth=.033;c.strokeRect(-7.745,.69,3.889,.738);
  c.clearRect(-7.708,.711,3.82,.695);
  c.globalCompositeOperation='destination-out';
  for(const x of ports)circle(x,1.86,.372,'black');
 });
}
export function fleet(scene,layout,make){
 const ink=new T.MeshBasicMaterial({map:broadside(),alphaTest:.48,side:T.DoubleSide,toneMapped:false});
 const prototype=new T.Group(),b=make(prototype,'Boat / rolled bronze portholes');
 // One reusable profile, with a dark gasket, bright lip and a real clear centre.
 const skin=new T.Mesh(new T.PlaneGeometry(length,height),ink);
 skin.name='Boat / enamel';skin.position.set(0,1.485,4.004);prototype.add(skin);
 for(const x of ports){
  for(const [a,d,z,c] of [[.337,.367,4.026,0x39261d],[.367,.405,4.039,0xedbf89],[.405,.438,4.019,0x734827]]){
   const g=new T.RingGeometry(a,d,20);for(let i=21;i<42;i++)g.attributes.position.setZ(i,-.012);
   b.add(g,x,1.86,z,c);
  }
 }
 b.finish();
 // A warm strip light over the two arrival-side namesakes,
 // aligned with the long hull. The Ocean Liner ceiling stays in place.
 const canopy=paint(2048,128,(c,W,H)=>{
  c.fillStyle=stock.ink;c.beginPath();c.roundRect(0,0,W,H,H/2);c.fill();
  c.fillStyle=stock.warmPool;c.beginPath();c.roundRect(13,16,W-26,H-32,(H-32)/2);c.fill();
  for(let i=0;i<9;i++){
   const x=116+227*i;
   c.fillStyle=stock.opal;c.fillRect(x-86,32,172,60);
   if(i){c.fillStyle=stock.ink;c.fillRect(x-117,0,9,H);}
  }
 });
 const downlight=new T.Mesh(new T.PlaneGeometry(20.66,1.13).rotateX(Math.PI/2),new T.MeshBasicMaterial({map:canopy,alphaTest:.53,toneMapped:false}));
 const boats=[];
 for(const craft of layout.shuttles){
  const g=new T.Group();g.name='Liner / '+craft.id;g.position.set(craft.x,craft.y,craft.z);g.rotation.y=craft.yaw;
  for(const s of [-1,1]){
   const side=prototype.clone();side.scale.z=s;g.add(side);
   if(craft.deck===2&&s*craft.yaw>0&&/-2$/.test(craft.id)){const light=downlight.clone();light.position.set(0,3.2,4.81);side.add(light)}
  }
  scene.add(g);boats.push(g);
 }
 return (p,active)=>{
  for(const boat of boats){
   const d=Math.hypot(p.x-boat.position.x,p.z-boat.position.z);
   boat.visible=Math.abs(p.y-boat.position.y)<3.53&&d<84;if(!boat.visible)continue;
   const sideX=(p.x-boat.position.x)*Math.sin(boat.rotation.y);
   for(const side of boat.children){
    side.visible=side.scale.z*sideX>3.97;
    side.children[1].visible=d<36;
   }
  }
 };
}

