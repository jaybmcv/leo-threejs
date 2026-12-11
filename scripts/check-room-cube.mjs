import assert from 'node:assert/strict';
import {Box3,Vector3,MeshStandardMaterial,Texture,UVMapping,MeshBasicMaterial} from 'three';
import {makeRoomCube,roomCubeHides} from '../src/v2/room-depth-cube.js';
import {sweepPlanes} from '../src/v2/plane-sweep.js';
import {sameMapUV,packetTextureShader} from '../src/v2/packet-textures.js';
import {nativeFinishFamily} from '../src/v2/native-finish-family.js';
const e=[-.4,-.3,-.5,.3,.4,.2],rows=[[0,6,-1,-9,10,-8,7],[0,-3,1,-3,3,-6,6],[1,4,0,-18,-.1,-16,16],[1,4,0,.1,18,-16,16],[2,8,-1,-6,6,-4,6],[2,-4,1,-5,5,-5,5]],ps=sweepPlanes(Float64Array.from(rows.flat())),D=makeRoomCube(e,ps,()=>false,32);
let seed=12579;const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
let rays=0;const hits=(o,dir,z)=>rows.some(([n,d,side,l,h,b,t])=>{if(side&&side*(o[n]-d)<=0)return false;const f=(d-o[n])/dir[n],u=(n+1)%3,v=(n+2)%3;return f>0&&f<=z+.0001&&o[u]+dir[u]*f>=l&&o[u]+dir[u]*f<=h&&o[v]+dir[v]*f>=b&&o[v]+dir[v]*f<=t;});
for(let k=0;k<D.depth.length;k++){const z=D.depth[k];if(!Number.isFinite(z))continue;for(let h=0;h<12;h++){const f=Math.floor(k/1024),y=(k>>5)%32,x=k%32,a=f>>1,U=(a+1)%3,V=(a+2)%3,dir=[],o=[0,1,2].map(j=>e[j]+(e[j+3]-e[j])*rnd());dir[a]=f%2?1:-1;dir[U]=((x+rnd())/32*2-1)*D.scale;dir[V]=((y+rnd())/32*2-1)*D.scale;assert(hits(o,dir,z));rays++;}}
const target=(x,y,z,r=.2)=>new Box3(new Vector3(x-r,y-r,z-r),new Vector3(x+r,y+r,z+r));
assert(rays>18000);assert(roomCubeHides(D,[0,0,0],target(10,0,0),.25,120));assert(!roomCubeHides(D,[0,0,0],target(10,0,0),.81,120));assert(!roomCubeHides(D,[0,0,0],target(0,12,0),.25,120));assert(!roomCubeHides(D,[0,0,0],target(4,0,0),.25,120));
const a=new MeshBasicMaterial({map:new Texture()}),b=a.clone();b.map=new Texture();a.map.mapping=b.map.mapping=UVMapping;
assert(sameMapUV(a,b));b.map.offset.x=.1;assert(!sameMapUV(a,b));b.map.offset.x=0;
const fam=nativeFinishFamily({capabilities:{maxTextures:16}},true);fam.set(0,a);assert(fam.compatible(a,b));fam.set(1,b);
const m=fam.material(a),s={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>'};m.onBeforeCompile(s);assert.equal(s.uniforms.deckPicture1.value,b.map);assert.deepEqual([...s.uniforms.deckMapIndex.value.slice(0,2)],[0,1]);assert(s.fragmentShader.includes('textureGrad(map'));assert(!fam.compatible(a,new MeshStandardMaterial()));
console.log(rays,'moving-eye ray checks, slit, near clip and native sampler checks passed.');
