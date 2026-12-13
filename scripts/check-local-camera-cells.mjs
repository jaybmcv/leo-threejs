import assert from 'node:assert/strict';
import {Ray,Vector3} from 'three';
import {buildLocalField,validLocalField,movingTileOK} from '../src/v2/local-optical-cells.js';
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
// The second supporting wall: where a field keeps a rear wall, it is another wall than the front one, no nearer, and
// every ray from the eye cell meets it before its stored depth; a moving tile may lean on it only when asked to.
{const E=[-.08,-.08,-.08,.08,.08,.08],objects={secondary:true,plates:[[0,2,-4,0,-30,30,-30,30],[1,2,-8,0,-40,40,-40,40]],slopes:[[2,2,-5,-5,-6,5,-5,-6,0,6,-6]]};
 const field=buildLocalField(objects,E,makeRoomCube,addHullDepth);assert(field.rearOwner&&field.rearDepth);let n=0,slopes=0;
 for(let k=0;k<field.depth.length;k++)if(Number.isFinite(field.rearDepth[k])){
  const f=(k/field.size**2)|0,axis=f>>1,s=f%2?1:-1,u=(axis+1)%3,v=(axis+2)%3;
  assert.notEqual(field.owner[k],field.rearOwner[k]);assert(field.rearDepth[k]>=field.depth[k]);
  assert(movingTileOK(field,k,id=>id!==field.owner[k],true));assert(!movingTileOK(field,k,id=>id!==field.owner[k]));
  for(const half of [0,1])for(const x of [0,1])for(const y of [0,1]){
   const d=[0,0,0];d[axis]=s;d[u]=((k%field.size+x)*2/field.size-1)*field.scale;d[v]=((((k/field.size)|0)%field.size+y)*2/field.size-1)*field.scale;
   const X=E.slice(half*3,half*3+3),id=field.rearOwner[k],height=[-4,-8,-6][id],distance=(height-X[2])/d[2];
   assert(distance>.65&&distance<=field.rearDepth[k]+1e-5);const px=X[0]+distance*d[0],py=X[1]+distance*d[1];
   if(id===2){assert(py>=-5-1e-5&&py<=6.00001&&Math.abs(px)<=(6-py)*5/11+1e-5);slopes++;}else assert(Math.abs(px)<=40.0001&&Math.abs(py)<=40.0001);n++;}}
 assert(n>1000&&slopes>0);console.log(n,'second-wall rays, including',slopes,'against a sloping source, met their wall before its stored depth.');}
// The hull's six-face depth atlas: every stored depth has a real triangle in front of it along every ray from the eye
// cell through that texel, corners included.
{const E=[-.35,-.35,-.35,.35,.35,.35],v=a=>new Vector3(...a),corners=B=>Array.from({length:8},(_,k)=>v([B[k&1?3:0],B[k&2?4:1],B[k&4?5:2]]));
 let seed=192;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const triangles=[[-6,-4,-5,8,-4,-9,0,9,-6],[6,-3,-2,5,1,6,7,6,3],[-6,-2,-6,-4,7,0,-2,4,-10],[2,-3,4,-4,-1,2,8,1,6]],size=32,depth=new Float32Array(6*size*size).fill(Infinity);
 const cube={size,scale:1.32,depth},flat=new Float64Array(triangles.flatMap(t=>[2,...t])),gts=triangles.map(t=>[0,3,6].map(k=>v(t.slice(k,k+3))));
 assert(addHullDepth(cube,flat,E)>50);let count=0;
 for(let k=0;k<depth.length;k++){if(!Number.isFinite(depth[k]))continue;const f=Math.floor(k/(size*size)),a=f>>1,x=k%size,y=Math.floor(k/size)%size;
  for(const e of corners(E))for(let j=0;j<5;j++){const d=[];d[a]=f%2?1:-1;d[(a+1)%3]=((x+(j===4?rand():(j&1)))/size*2-1)*cube.scale;d[(a+2)%3]=((y+(j===4?rand():(j>>1)))/size*2-1)*cube.scale;
   const ray=new Ray(e,v(d).normalize());assert(gts.some(vs=>{const hit=ray.intersectTriangle(...vs,false,new Vector3());return hit&&Math.abs(hit.getComponent(a)-e.getComponent(a))<depth[k];}));count++;}}
 assert(count>2000);console.log(count,'rays passed the six-face hull atlas, texel and eye corners included.');}
