import * as T from 'three';
import {paint,paw} from './arrival-decor.js';

// Both pressure skins have matching local coordinates. Only the straight
// broadside gets a finish. Stern, hatch, emergency instructions and ports stay free.
const ports=[-9,-6,-2,2,6,9],length=21.49,height=2.49;
function broadside(){
 return paint(4096,512,(c,W,H)=>{
  c.translate(W/2,H);c.scale(W/length,-H/height);c.translate(0,-.24);
  const g=c.createLinearGradient(0,.24,0,2.73);
  for(const [a,v] of [[0,'#162027'],[.149,'#303335'],[.17,'#4b4033'],[.174,'#8f7761'],[.184,'#d3c2ab'],[.53,'#eee5d7'],[.875,'#f9f1e2'],[1,'#c6bfb1']])g.addColorStop(a,v);
  c.fillStyle=g;c.fillRect(-10.75,.24,21.5,2.49);
  function circle(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
  for(const u of [-10.36,-7.5,-4,0,4,7.5,10.36]){
   c.fillStyle='#897865';c.fillRect(u,.68,.014,2.05);c.fillStyle='#fff6e4';c.fillRect(u+.014,.68,.012,2.05);
   for(const y of [.76,1.328,1.513,2.399,2.572])for(const s of [-1,1]){
    circle(u+.081*s,y,.027,'#7e6a52');circle(u+.081*s,y+.006,.017,'#e1ccae');circle(u+.081*s,y,.009,'#493c32')
   }
  }
  for(const v of [.662,1.419,2.449,2.63]){
   c.fillStyle='#81725c';c.fillRect(-10.75,v,21.5,.011);c.fillStyle='#fffbea';c.fillRect(-10.75,v-.012,21.5,.01)
  }
  for(const u of ports){
   const g=c.createRadialGradient(u,1.86,.34,u,1.86,.583);
   g.addColorStop(0,'#191413');g.addColorStop(1,'#35291900');circle(u,1.86,.583,g);
   for(let i=0;i<10;i++){const a=i*.6283185;circle(u+.48*Math.sin(a),1.86+.48*Math.cos(a),.018,'#815b34')}
  }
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
   const g=c.createRadialGradient(x,.374,0,x,.374,.59);g.addColorStop(0,'#ffb441');g.addColorStop(1,'#ffc68300');circle(x,.374,.59,g);
   c.fillStyle='#241b17';c.fillRect(x-.235,.258,.47,.19);c.fillStyle='#fff2af';c.fillRect(x-.158,.302,.316,.095);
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
  for(const [a,d,z,c] of [[.337,.367,4.026,0x39261d],[.367,.405,4.039,0xe8a648],[.405,.438,4.019,0x734827]]){
   const g=new T.RingGeometry(a,d,20);for(let i=21;i<42;i++)g.attributes.position.setZ(i,-.012);
   b.add(g,x,1.86,z,c);
  }
 }
 b.finish();
 // A warm elliptical downlight over the two arrival-side namesakes,
 // aligned with the long hull. The Ocean Liner ceiling stays in place.
 const canopy=paint(2048,128,(c,W,H)=>{
  const g=c.createLinearGradient(0,0,0,H);
  for(const [v,col] of [[0,'#523827'],[.12,'#eeae5b'],[.21,'#fff5ad'],[.28,'#916040'],[.48,'#ffedbd'],[.75,'#f4c170'],[1,'#543322']])g.addColorStop(v,col);
  c.fillStyle=g;c.beginPath();c.roundRect(0,0,W,H,H/2);c.fill();
  for(let i=0;i<9;i++){c.fillStyle='#fffde6';c.beginPath();c.ellipse(116+227*i,64,14,11,0,0,Math.PI*2);c.fill()}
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

