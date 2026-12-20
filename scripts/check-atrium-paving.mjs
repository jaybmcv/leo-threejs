// Run without the renderer. Check a receiver at both winding orders,
// one raked cabinet, a gap, and a planted crown at its registered height.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import crowns from '../src/walk/atrium-crowns.json' with {type:'json'};
import {createCanvas} from '@napi-rs/canvas';
import {LinearMipmapLinearFilter,RGFormat} from 'three';
import {ATRIUM_BOULEVARD_TREES} from '../src/plan/atrium-v2.js';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {plazaLightField} from '../src/walk/atrium-inlays.js';
import {roomKeys} from '../src/walk/light-sources.js';

installWalkCanvas(createCanvas);
const y=-19.7,outline=[[-79,-12],[79,-12],[79,12],[-79,12]];
const [dx,dz]=roomKeys.promenade.ray;
assert.deepEqual(crowns.ray,[dx,dz]);
const {x,z,canopyHeight:h}=ATRIUM_BOULEVARD_TREES[0];
for(const turn of [0,Math.PI/2]){
 const map=plazaLightField({y,atrium:{outline}},[
  {part:'counter_body',at:[0,y+1,0],size:[.4,2,2.8],yaw:turn},
  {part:'p6_tree_trunk',at:[x,y+1.4,z],size:[.44,2.8,.44],yaw:0},
  {part:'p6_reflection_waterline',at:[-6,y+.08,0],size:[2,.4,2],yaw:0}
 ]);
 const {width:w,height:b,data}=map.image;
 assert.equal(map.format,RGFormat);
 assert.equal(map.minFilter,LinearMipmapLinearFilter);
 assert.equal(map.generateMipmaps,true);
 const at=(x,z,k=1)=>data[2*(Math.floor((.5+z/128)*b)*w+Math.floor((.5+x/256)*w))+k];
 assert.equal(at(0,0,0),255);
 assert.equal(at(0,14,0),0);
 assert.ok(at(0,0)>127);
 assert.equal(at(-6,0),0);
 assert.ok(at(dx*1.8,dz*1.8)>127);
 assert.equal(at(-dx*1.8,-dz*1.8),0);
 assert.equal(at(0,.95)>127,!turn);
 assert.ok(at(x,z)>127);
 assert.ok(at(x+.74*dx*h,z+.74*dz*h)>127);
 map.dispose();
 outline.reverse();
}
console.log('Promenade • two orientations and one crown. Ink stays on the floor sheet.');

// The chief light comes from a real continuous opal under the Deck 13
// gallery. With a prepared plan, verify the throw clears every intervening
// balcony en route to a crown on the boulevard.
if(process.argv[2]){
 const layout=JSON.parse(readFileSync(process.argv[2],'utf8'));
 const cove=layout.decks[12],crown=ATRIUM_BOULEVARD_TREES.find(t=>t.x===14);
 const high=cove.y-.435,low=y+.74*crown.canopyHeight;
 const X=crown.x-dx*(high-low),Z=crown.z-dz*(high-low);
 const edge=cove.atrium.outline.find(([u,v])=>Math.abs(u-X)<.3&&v>0);
 assert.ok(edge&&Math.abs(edge[1]-.36-Z)<.002,'missing emitting sill');
 for(const d of layout.decks.slice(6,12)){
  const l=crown.x-dx*(d.y-low),m=crown.z-dz*(d.y-low);
  const p=d.atrium.outline.find(([u,v])=>Math.abs(u-l)<.3&&v>0);
  assert.ok(p&&m<p[1]-.6,`deck ${d.number} covers tree`);
 }
 console.log('Deck 13 opal • clear to the boulevard at',X.toFixed(2),Z.toFixed(2));
}

// Rasterise each tree alone. Every piece of shade must have a path to
// its own foot, even before the planter and adjacent trees are printed.
const lamps=plazaLightField({y,atrium:{outline}},[]);
for(const [x,z,u,v] of crowns.profiles){
 const map=plazaLightField({y,atrium:{outline}},[
  {part:'p6_tree_trunk',at:[x,y+1.4,z],size:[.44,2.8,.44],yaw:0}
 ]);
 const {width:w,height:h,data}=map.image;
 const index=(x,z)=>Math.floor((.5+z/128)*h)*w+Math.floor((.5+x/256)*w);
 const first=index(x,z),last=index(x+u*.01,z+v*.01),queue=[first];
 const visited=new Set([first]);
 for(let i=0;i<queue.length;i++)for(const d of [-w-1,-w,-w+1,-1,1,w-1,w,w+1]){
  const k=queue[i]+d;
  if(data[k*2+1]>127&&!visited.has(k)){visited.add(k);queue.push(k)}
 }
 assert.ok(visited.has(last),'crown detached from trunk at '+[x,z]);
 // A whole island may be separated by even a single thin gap.
 let detached=0;
 for(let i=1;i<data.length;i+=2)if(data[i]>127&&lamps.image.data[i]<=127&&!visited.has(i>>1))detached++;
 assert.equal(detached,0,'detached shade at '+[x,z]);
 map.dispose();
}
lamps.dispose();
console.log(crowns.profiles.length,'separate avenue and garden casts connected at the root.');
