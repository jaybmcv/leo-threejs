import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {alcoves} from './ship-alcove-chairs.js';
import {printQuads,designSheet} from './ship-alcove-art.js';
import {mechanical,mobility} from './ship-display-wheels.js';
import {postWall,freightWall,packingWall} from './ship-post-shelves.js';

const sides=[-1,1],pi=Math.PI;
function reeds(p,x,height,scale){
 const {lathe,roll,solid,link}=p,y=.547;
 lathe(x,y,.204,[[0,0],[.079,0],[.109,.028],[.136,.17],[.128,.215],[.074,.258],[.057,.287],[.064,.31],[.049,.317],[.047,.268],[0,.262]],'enamel',20);
 roll(x,y+.289,.204,.061,.015,'brass');
 for(let i=0;i<13;i++){
  const a=i*2.4,r=(.123+Math.sin(i*5)*.097)*scale,dx=r*Math.cos(a),dz=.064*Math.sin(a),h=height*(.6+.39*Math.sin(3*i));
  const v=[x+dx,y+.36+h,.204+dz];
  link([x,y+.277,.204],v,.004,'juniper',5);
  solid(new T.SphereGeometry(1,6,4).scale(.052,.127,.026).rotateZ(-dx*1.88).rotateY(i*3.43).translate(...v),['sage','cropOuter','juniper','sage'][i%4]);
  if(i%3===0){
   const [u,b,z]=v;
   for(let j=0;j<5;j++)solid(new T.SphereGeometry(1,6,4).scale(.03,.049,.033).rotateZ(j*1.257).translate(u-.037*Math.sin(j*1.257),b+.102+.037*Math.cos(j*1.257),z),'paper');
   roll(u,b+.101,z+.027,.021,.035,'ochre','z',.021,9);
  }
 }
}
function spa(p){
 const {box,roll}=p;
 // The outer flutes are part of the joinery. They sit well inside the end seams.
 for(const s of sides){
  const x=6.427*s;
  box(x,1.546,.074,2.231,2.824,.121,'walnut',.048);
  for(let i=-9;i<=9;i++)box(x+i*.108,1.549,.155,.069,2.679,.067,'oak',.025);
  box(x,1.516,.194,.403,1.482,.091,'walnut',.043);
  roll(x,1.504,.273,.128,1.283,'opal','y',.128,16);
  for(const a of sides){
   roll(x,1.504+a*.677,.273,.143,.129,'brass');
   roll(x,1.504+a*.746,.273,.107,.049,'juniper');
   roll(x,1.504+a*.582,.273,.138,.034,'brass');
  }
 }
 const w=3.418,h=2.109;
 for(let i=0;i<3;i++){
  const x=(i-1)*(w+.138);
  box(x,1.689,.064,w+.111,h+.121,.133,'walnut',.036);
  box(x,1.689,.139,w+.063,h+.066,.033,'brass',.014);
  box(x,1.689,.162,w+.032,h+.032,.019,'juniper',.009);
  p.face('coast',x,1.689,.176,w,h,i/3,(i+1)/3);
 }
 box(0,.281,.111,10.843,.433,.211,'walnut',.041);
 box(0,.147,.223,10.815,.034,.037,'brass');
 box(0,.482,.186,10.994,.128,.373,'oak',.045);
 for(const s of sides){
  reeds(p,4.771*s,.39,1.47);
  for(let i=0;i<3;i++){
   const dx=(4.231-i*.157)*s,h=.151+.067*i;
   roll(dx,.557,.23,.073,.022,'brass');
   roll(dx,.568+h/2,.23,.059,h,'enamel');
   roll(dx,.566+h,.23,.049,.009,'opal');
   roll(dx,.578+h,.23,.003,.019,'walnut','y',.003,6);
   roll(dx,.598+h,.23,.014,.043,'opal','y',.001,8);
  }
 }
}
const schemes={shore:spa,post:postWall,packing:packingWall,freight:freightWall,gears:mechanical,wheels:mobility};
function mount(p,art){
 const {box}=p;
 p.face=art.face;
 p.plate=(id,x,y,z,w)=>{
  const h=w*156/512;
  box(x,y,z-.029,w+.049,h+.052,.062,'brass',.028);
  p.face(id,x,y,z+.006,w,h);
 };
 p.print=(id,x,y,w,h)=>{
  box(x,y,.079,w+.16,h+.16,.164,'flightBlue',.054);
  box(x,y,.17,w+.089,h+.078,.04,'aluminium',.017);
  box(x,y,.195,w+.037,h+.034,.016,'graphite',.008);
  p.face(id,x,y,.209,w,h);
  for(const s of sides){
   box(x+s*(w*.5+.072),y,.146,.019,h-.235,.039,'amber');
   box(x+s*w*.39,y-h*.5-.097,.126,.229,.083,.188,'graphite',.032);
  }
 };
}
export function fitAlcoves({bands,layout,roomIndex,mat,stats,finishForRoom,canvasFactory}){
 const designs=Object.entries(alcoves).filter(([id])=>roomIndex.get(id)?.door?.outward&&bands.has(roomIndex.get(id).deck-1));
 if(!designs.length)return;
 const art=designSheet(canvasFactory,layout);if(!art)return;
 stats.alcoveWalls={};
 for(const [id,k] of designs){
  const r=roomIndex.get(id),group=bands.get(r.deck-1);
  const [dx,dz]=r.door.outward,xs=r.polygon.map(v=>v[0]),zs=r.polygon.map(v=>v[1]);
  // The desktop passage pass has already inset the partitions. Fit the whole
  // composition to the opposite wall in that new envelope, facing the door.
  const x=dx>0?Math.min(...xs):dx<0?Math.max(...xs):(Math.min(...xs)+Math.max(...xs))*.5;
  const z=dz>0?Math.min(...zs):dz<0?Math.max(...zs):(Math.min(...zs)+Math.max(...zs))*.5;
  const pose=new T.Matrix4().makeRotationY(Math.atan2(dx,dz)).setPosition(x+.145*dx,r.y,z+.145*dz);
  // At the elbow in the short packing room the camera can be half a metre
  // from the partition. Recess both the shallow racks and their printed faces.
  if(k==='packing')pose.scale(new T.Vector3(1,1,.61));
  const p=kit(finishForRoom(id,r.deck)),print=printQuads(art);
  mount(p,print);schemes[k](p);
  const faces=print.geometry();
  for(const [g,m,n] of [[finishBucket(p.d),mat,'fittings'],[faces,art.material,'print']]){
   const o=new T.Mesh(g.applyMatrix4(pose),m);o.name='Ship_alcove_'+k+'_'+n;
   o.userData={noCollide:true,shipFixtureFinish:true,room:id};group.add(o);stats.staticDraws++;
  }
  stats.alcoveWalls[id]=faces.index.count/6;
 }
}
