import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {placeTags,saveSignFaces,signRows} from '../src/walk/nameplates.js';

const tag=(rank,cx,cy,width=64,height=20)=>({rank,width,height,cx,cy});
function disjoint(cards,width,height){
 placeTags(cards,width,height);
 for(const a of cards){
  if(a.omitted){assert.equal(a.rank,2);continue;}
  assert(a.x-a.width*.5>=0&&a.x+a.width*.5<=width&&a.y-a.height>=0&&a.y<=height);
  for(const b of cards){
   if(b===a||b.omitted)continue;
   assert(Math.abs(a.x-b.x)>=(a.width+b.width)*.5||a.y-a.height>=b.y||a.y<=b.y-b.height);
  }
 }
}

for(const [w,h] of [[1920,1080],[844,390]]){
 const y=h/2,mid=w/2,first=tag(0,mid+18,y,219,56);
 const second=tag(0,mid-63,y-13,126,56);
 const signed=tag(1,mid-100,y-22,89);
 const repeated=[tag(2,mid+177,y),tag(2,mid+185,y-4)];
 const all=[...repeated,signed,first,second];
 disjoint(all,w,h);
 assert.equal(first.y,y);
 assert(!signed.omitted&&!first.omitted&&!second.omitted);
 assert.equal(repeated.filter(t=>t.omitted).length,1);
 // Names reappear after the pair separates.
 repeated[1].cx=w-30;
 disjoint(all,w,h);
 assert(all.every(t=>!t.omitted));
 const corner=[tag(0,10,8,144,76),tag(0,25,12,230,66)];
 disjoint(corner,w,h);
 assert(corner.every(t=>t.x-t.width*.5>=232));
 const close=[tag(0,mid,165,124,58),tag(0,mid-94,181,232,58),tag(2,mid-90,185)];
 disjoint(close,w,h);
 assert(close[2].omitted);
 assert(close.slice(0,2).every(t=>t.y-58>=116||t.x-t.width*.5>=232));
}
// Reserve the projected face behind a nearby visitor. An anonymous
// copy can disappear. Neither chat nor an identified visitor can.
{
 const camera=new PerspectiveCamera(66,16/9,.05,450);
 camera.position.set(0,1.6,0);camera.updateMatrixWorld();
 const scene={},other={};
 saveSignFaces(scene,[
  {at:[0,1.6,-12],size:[4,.7],yaw:.15},
  {at:[0,1.6,12],size:[4,.7]},
  {at:[0,12,-12],size:[4,.7]},
  {at:[0,1.6,-50],size:[4,.7]},
 ]);
 for(const [w,h] of [[1920,1080],[844,390]]){
  assert.equal(signRows(other,camera,w,h).length,0);
  const boards=signRows(scene,camera,w,h);
  assert.equal(boards.length,1);
  const a=boards[0],echo=tag(2,a.x,a.y);
  placeTags([echo],w,h,boards);assert(echo.omitted);
  const cards=[tag(0,a.x,a.y,136,54),tag(1,a.x+25,a.y)];
  placeTags(cards,w,h,boards);
  for(const b of cards){
   assert(!b.omitted);
   assert(Math.abs(a.x-b.x)>=(a.width+b.width)*.5||b.y<=a.y-a.height||a.y<=b.y-b.height);
  }
  placeTags([echo],w,h);assert(!echo.omitted);
 }
}
console.log('Two speakers, a named visitor, duplicate guests and the screen edge pass at desktop and compact widths.');
