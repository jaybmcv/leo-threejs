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
import {crossings} from '../src/walk/atrium-crossings.js';
import {roofBows} from '../src/walk/atrium-cornice.js';
import {roomKeys,avenueLamp,avenueJoint,landingOpal} from '../src/walk/light-sources.js';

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
 // The rotated counter reaches 1.4 m back. Sample outside its bevel.
 assert.ok(at(-dx*1.8,-dz*1.8)<128);
 assert.equal(at(-dx*3,-dz*3),0);
 assert.equal(at(0,.95)>127,!turn);
 assert.ok(at(x,z)>127);
 assert.ok(at(x+.74*dx*h,z+.74*dz*h)>127);
 map.dispose();
 outline.reverse();
}
console.log('Promenade • two orientations and one crown. Ink stays on the floor sheet.');

// A single continuous fitting at the roof slot throws light past the
// clock. Test the actual swept section, both edges of the cut and the
// opaque crossing at the forward lift, rather than a second drawing.
if(process.argv[2]){
 const layout=JSON.parse(readFileSync(process.argv[2].replace(/^--layout=/,''),'utf8'));
 const roof=roofBows(layout,{value:1}),slot=roof.userData.opal;
 const p=roof.geometry.attributes.position,u=roof.geometry.attributes.uv;
 const ends=[];
 for(let i=0;i<u.count;i++)if(u.getY(i)>5)ends.push([p.getX(i),p.getY(i),p.getZ(i)]);
 assert.equal(ends.length,4);
 for(const x of [slot.x-slot.width*.5,slot.x+slot.width*.5]){
  const pair=ends.filter(a=>Math.abs(a[0]-x)<.001);
  assert.equal(pair.length,2);
  for(const [i,v] of [[1,slot.y],[2,slot.z]])assert(Math.abs((pair[0][i]+pair[1][i])*.5-v)<.001);
 }
 const crown=ATRIUM_BOULEVARD_TREES.find(t=>t.x===14);
 const h=y+.74*crown.canopyHeight,drop=slot.y-h;
 const X=crown.x-dx*drop,Z=crown.z-dz*drop;
 assert(Math.abs(X-slot.x)<slot.width*.5&&Math.abs(Z-slot.z)<drop*avenueLamp.spread);
 for(const d of layout.decks.slice(6)){
  if(d.y<=h||d.y>=slot.y)continue;
  const f=(d.y-h)/drop,x=crown.x+(X-crown.x)*f,z=crown.z+(slot.z-crown.z)*f;
  const p=d.atrium.outline.find(([u,v])=>Math.abs(u-x)<.3&&v>0);
  assert.ok(p&&z<p[1]-.6,`deck ${d.number} covers tree`);
 }
 const map=plazaLightField(layout.decks[5],[],null,{opal:slot,bridges:crossings(layout)});
 const {width:w,height:b,data}=map.image;
 const tap=(x,z,channel=0)=>data[2*(Math.floor((.5+z/128)*b)*w+Math.floor((.5+x/256)*w))+channel];
 const center=slot.z+(slot.y-y)*dz,edge=avenueLamp.spread*(slot.y-y);
 for(let x=-95;x<=100;x+=.5){
  assert.equal(tap(x,center),255,'interrupted light');
  for(const sign of [-1,1]){
   assert.equal(tap(x,center+sign*(edge-.4)),255);
   assert.equal(tap(x,center+sign*(edge+.4)),160);
  }
 }
 assert.equal(tap(119,1,1),0,'crossing outside the lamp');
 assert.ok(tap(93,1,1)>127,'missing lift crossing');
 assert.equal(tap(80,1,1),0,'crossing overshoot');
 assert.equal(tap(13.5,0,1),0,'key wrote to cast field');
 // A diagonal cut through the source, a clear pane either side and
 // the full backlit rose, all registered on the same ray.
 const bend=slot.joint.first+slot.joint.pitch*2+dx*(slot.y-y);
 for(const u of [-.7,0,.7]){
  const sx=bend-u*avenueJoint.skew,sz=center+edge*u;
  assert.ok(tap(sx,sz,1)>127,'missing saddle across the opal');
  for(const s of [-1,1])assert.equal(tap(sx+2*s,sz,1),0,'saddle spread into the next pane');
 }
 const a=landingOpal(crossings(layout)),lx=a.x+dx*(a.y-y),lz=a.z+dz*(a.y-y);
 for(const side of [-1,1]){
  for(let offset=0;offset<=a.span-.25;offset+=.125){
   assert.equal(tap(lx,lz+side*offset),255,'interrupted landing opal');
  }
  assert.equal(tap(lx,lz+side*(a.span+.4)),160,'missed end of the frame');
  for(const sign of [-1,1]){
   assert.equal(tap(lx+sign*(a.reach-.4),lz+side*4),255,'lost lamp shoulder');
   assert.equal(tap(lx+sign*(a.reach+.4),lz+side*4),160,'light past the shoulder');
   assert.ok(tap(lx+sign*(a.reach-.14),lz+side*(a.span-.14))<182,'filled the mitre');
  }
 }
 console.log('Skylight • real opal, 391 continuous cuts, backlit landing and clear sight to crown');
 // A market wing stands on the deck and extends into the same
 // throw as a cart or a crown. Use both cheeks, including the gap
 // between them. Neither the source nor the lake receives new ink.
 const wings=layout.cabins.filter(c=>c.deck===6&&c.view==='atrium'&&c.row==='wing'&&c.z>0);
 const lower=plazaLightField(layout.decks[5],[],null,
  {opal:slot,bridges:crossings(layout),wings,gallery:layout.decks[9].y});
 const cast=lower.image.data;
 const px=(x,z)=>2*(Math.floor((.5+z/128)*b)*w+Math.floor((.5+x/256)*w))+1;
 const addresses=new Set(wings.map(c=>c.corridor));
 assert(addresses.size>0);
 for(const id of addresses){
  const group=wings.filter(c=>c.corridor===id);
  const xs=group.flatMap(c=>c.polygon.map(p=>p[0]));
  const a=Math.min(...xs),b=Math.max(...xs);
  const end=Math.min(...group.flatMap(c=>c.polygon.map(p=>p[1])));
  for(const x of [a+.5,(a+b)/2,b-.5]){
   const i=px(x+dx*10,end+dz*10);
   assert(data[i]<128&&cast[i]>127,`missing tower shadow at ${id}`);
  }
  assert.equal(cast[px(b+2,end-1)],0,'shadow toward the key');
 }
 for(let k=0;k<cast.length;k+=2){
  if(cast[k]!==data[k])assert.fail('wing changed the opal');
  if(k<cast.length*.5&&cast[k+1]!==data[k+1])assert.fail('wing escaped the market');
 }
 lower.dispose();
 console.log(addresses.size,'market wings cast. Light and opposite bank unchanged.');
 roof.traverse(o=>{o.material?.map?.dispose();o.material?.dispose();o.geometry?.dispose();});
 map.dispose();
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
