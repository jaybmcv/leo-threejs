import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {illustration} from './ship-supply-illustrations.js';

// Centres on the finished side partitions. Avoid the signs on the wall
// opposite each entrance. Widths leave clear space past the end posts.
export const hangings={
 'd01-launch-d-08':[-58.79,20.4,-1,0,6.21],
 'd01-launch-d-10':[-87.1,16.8,-1,0,6.21],
 'd01-launch-d-31':[-15.66,-10.37,1,0,5.55],
 'd02-launch-d-10':[72.1,13.9,1,0,6.09],
 'd02-launch-d-22':[131.88,-9.1,0,-1,5.91],
 'd05-launch-d-07':[-53.21,48.67,1,0,5.61],
 'd05-launch-d-18':[48.1,66.97,1,0,6.09],
  'd05-launch-d-30':[65.66,19.8,-1,0,5.67]
};

const ids=Object.keys(hangings);
export const heightOfPrints=384*4;

export function drawPrints(context,top){
 for(let i=0;i<ids.length;i++){
  context.save();context.translate(i%2*1152,top+Math.floor(i/2)*384);
  context.scale(.96,.96);illustration(context,i);context.restore();
 }
}

// Place one framed panorama on each solid end wall. Share both the print
// texture and its draw with the inventory labels from that deck.
export function fitPrints(group,owners,mat,stats,canvas,top,p,uv,ix){
 const deck=Number([...owners][0].slice(1,3));
 const look=deck===1?'Flight Test':deck===2?'Ocean Liner':'White Refit';
 const {box,d}=kit(look),v=new T.Vector3();
 const metal=deck===2?'brass':'aluminium',wood=deck===5?'oak':deck===2?'walnut':'graphite';
 for(const id of owners){
  const spec=hangings[id],slot=ids.indexOf(id);if(!spec)continue;
  const [x,z,dx,dz,w]=spec,h=w/3;
  const pose=new T.Matrix4().makeRotationY(Math.atan2(dx,dz)).setPosition(x,-39.7+(deck-1)*4+1.805,z);
  const a=d.p.length,first=p.length/3;
  box(0,0,.117,w+.182,h+.182,.172,wood,.037);
  box(0,0,.199,w+.109,h+.108,.036,metal,.017);
  box(0,0,.217,w+.064,h+.064,.021,'graphite',.01);
  for(const s of [-1,1]){
   box(0,s*(h/2+.087),.189,w-.241,.016,.029,metal);
   for(const t of [-1,1]){
    box(t*(w/2+.087),s*(h/2-.084),.188,.024,.217,.041,metal,.009);
    box(t*(w/2-.039),s*(h/2+.082),.19,.26,.022,.047,metal,.01);
   }
  }
  for(let i=a;i<d.p.length;i+=3){
   v.fromArray(d.p,i).applyMatrix4(pose).toArray(d.p,i);
   v.fromArray(d.n,i).transformDirection(pose).toArray(d.n,i);
  }
  for(const [u,t] of [[0,0],[1,0],[1,1],[0,1]]){
   v.set((u-.5)*w,(t-.5)*h,.232).applyMatrix4(pose);p.push(v.x,v.y,v.z);
   uv.push((slot%2*1152+3+1146*u)/canvas.width,1-(top+Math.floor(slot/2)*384+3+378*(1-t))/canvas.height);
  }
  ix.push(first,first+1,first+2,first,first+2,first+3);
  (stats.storePrints??=[]).push(id);
 }
 if(d.ix.length){
  const frame=new T.Mesh(finishBucket(d),mat);
  frame.userData={noCollide:true,shipFixtureFinish:true};
  frame.name='Ship_stores_gallery_frame';group.add(frame);stats.staticDraws++;
 }
}
