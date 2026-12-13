// A room's depth cube (src/v2/room-depth-cube.js, which the room optics in owner-hiding.js still open): every stored
// depth has a wall in front of it for every eye in the cell, a slit between two wall pieces stays open, and a receiver is
// hidden only behind the walls and past the near distance. The planes are six wall rectangles swept into five planes,
// one of them with a 0.2 m slit (the sweep itself is gone with the layers that used it; this is what it gave).
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {makeRoomCube,roomCubeHides} from '../src/v2/room-depth-cube.js';
const e=[-.4,-.3,-.5,.3,.4,.2],rows=[[0,6,-1,-9,10,-8,7],[0,-3,1,-3,3,-6,6],[1,4,0,-18,-.1,-16,16],[1,4,0,.1,18,-16,16],[2,8,-1,-6,6,-4,6],[2,-4,1,-5,5,-5,5]];
const ps=[{n:0,u:1,v:2,d:6,sign:-1,l:-9,h:10,b:-8,t:7,area:285,edges:[-9,10],strips:[[-8,7]]},{n:0,u:1,v:2,d:-3,sign:1,l:-3,h:3,b:-6,t:6,area:72,edges:[-3,3],strips:[[-6,6]]},
 {n:1,u:2,v:0,d:4,sign:0,l:-18,h:18,b:-16,t:16,area:1145.6,edges:[-18,-.1,.1,18],strips:[[-16,16],[],[-16,16]]},{n:2,u:0,v:1,d:8,sign:-1,l:-6,h:6,b:-4,t:6,area:120,edges:[-6,6],strips:[[-4,6]]},
 {n:2,u:0,v:1,d:-4,sign:1,l:-5,h:5,b:-5,t:5,area:100,edges:[-5,5],strips:[[-5,5]]}],D=makeRoomCube(e,ps,()=>false,32);
let seed=12579;const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
let rays=0;const hits=(o,dir,z)=>rows.some(([n,d,side,l,h,b,t])=>{if(side&&side*(o[n]-d)<=0)return false;const f=(d-o[n])/dir[n],u=(n+1)%3,v=(n+2)%3;return f>0&&f<=z+.0001&&o[u]+dir[u]*f>=l&&o[u]+dir[u]*f<=h&&o[v]+dir[v]*f>=b&&o[v]+dir[v]*f<=t;});
for(let k=0;k<D.depth.length;k++){const z=D.depth[k];if(!Number.isFinite(z))continue;for(let h=0;h<12;h++){const f=Math.floor(k/1024),y=(k>>5)%32,x=k%32,a=f>>1,U=(a+1)%3,V=(a+2)%3,dir=[],o=[0,1,2].map(j=>e[j]+(e[j+3]-e[j])*rnd());dir[a]=f%2?1:-1;dir[U]=((x+rnd())/32*2-1)*D.scale;dir[V]=((y+rnd())/32*2-1)*D.scale;assert(hits(o,dir,z));rays++;}}
const target=(x,y,z,r=.2)=>new Box3(new Vector3(x-r,y-r,z-r),new Vector3(x+r,y+r,z+r));
assert(rays>18000);assert(roomCubeHides(D,[0,0,0],target(10,0,0),.25,120));assert(!roomCubeHides(D,[0,0,0],target(10,0,0),.81,120));assert(!roomCubeHides(D,[0,0,0],target(0,12,0),.25,120));assert(!roomCubeHides(D,[0,0,0],target(4,0,0),.25,120));
console.log(rays,'moving-eye ray checks, the slit and the near distance passed.');
