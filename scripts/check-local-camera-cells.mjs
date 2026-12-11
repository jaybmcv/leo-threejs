import assert from 'node:assert/strict';
import {buildLocalField,validLocalField} from '../src/v2/local-optical-cells.js';
import {makeRoomCube,roomCubeHides} from '../src/v2/room-depth-cube.js';
import {addHullDepth} from '../src/v2/hull-depth-atlas.js';
const E=[-.24,-.27,-.12,.25,.19,.30],slopes=[[1,2,-7,-8,-5,12,-7,-8,3,11,-10]],plates=[[0,2,-13,0,-25,-2,-25,25],[2,2,-13,0,2,25,-25,25]],g={plates,slopes};
assert(validLocalField(g,3));assert(!validLocalField(g,2));assert(!validLocalField({plates:[[1,1,3,0,2,1,1,4]],slopes:[]},3));
const c=buildLocalField(g,E,makeRoomCube,addHullDepth);let seed=400214;
const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/2**32);
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function witness(id,O,D){if(id===0||id===2){const [,,d,,l,h,b,t]=plates[id===0?0:1],a=(d-O[2])/D[2],x=O[0]+a*D[0],y=O[1]+a*D[1];return x>=l&&x<=h&&y>=b&&y<=t?a:Infinity;}
 const v=slopes[0].slice(2),A=v.slice(0,3),U=sub(v.slice(3,6),A),V=sub(v.slice(6),A),h=cross(D,V),d=dot(U,h),s=sub(O,A),u=dot(s,h)/d,q=cross(s,U),w=dot(D,q)/d;
 return Math.abs(d)>1e-9&&u>=0&&w>=0&&u+w<=1?dot(V,q)/d:Infinity;}
let n=0,types=new Set();for(let i=0;i<c.depth.length;i++){if(!Number.isFinite(c.depth[i]))continue;const owner=c.owner[i],f=Math.floor(i/(96*96)),x=i%96,y=Math.floor(i/96)%96,k=f>>1;types.add(owner);
 for(let t=0;t<6;t++){const O=E.slice(0,3).map((x,j)=>x+(E[j+3]-x)*(t===0?0:t===1?1:rand())),D=[0,0,0];D[k]=f%2?1:-1;D[(k+1)%3]=((x+(t===2?0:t===3?1:rand()))/96*2-1)*c.scale;D[(k+2)%3]=((y+(t===2?1:t===3?0:rand()))/96*2-1)*c.scale;
  const z=witness(owner,O,D);assert(z>.65&&z<=c.depth[i]+1e-5,'a supporting wall must intersect every sample before the stored depth');n++;}}
assert(n>1000);assert.equal(types.size,3);
const b={min:{x:-.12,y:-.12,z:-22.2},max:{x:.12,y:.12,z:-21.9}};assert(roomCubeHides(c,[0,0,0],b,.2,120,i=>c.owner[i]===1));assert(!roomCubeHides(c,[0,0,0],b,.2,120,i=>c.owner[i]!==1));
console.log(n,'continuous rays hit the matching opaque source, including eye-cell edges and a sloping surface over an open doorway.');
