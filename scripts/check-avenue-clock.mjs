// The avenue clock lives in the original roof sweep, well clear of the
// walk. Verify the dial from both approaches and its cast on the real slab.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas} from '@napi-rs/canvas';
import * as T from 'three';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {clockHands,addClock,clockSite} from '../src/walk/atrium-clock.js';
import {galleryEdges,roofBows} from '../src/walk/atrium-cornice.js';
import {crossings,skyBridges} from '../src/walk/atrium-crossings.js';
import {plazaLightField} from '../src/walk/atrium-inlays.js';
import {roomKeys} from '../src/walk/light-sources.js';

installWalkCanvas(createCanvas);
const layout=JSON.parse(readFileSync(process.argv[2]||'output/leo-interior-v02/layout.json','utf8'));
const roof=layout.decks.find(d=>d.number===20),plaza=layout.decks.find(d=>d.number===6);
const outline=roof.atrium.outline,xs=outline.map(v=>v[0]);
const lo=Math.min(...xs),hi=Math.max(...xs),w=Math.max(...outline.map(p=>Math.abs(p[1])));
const count=Math.round((hi-lo)/12.4),top=roof.y+3.57;
const site=clockSite(lo,hi,count,top,w,plaza.y);
const raw={position:[],color:[],uv:[],index:[]};
// Inspect the sweep all the way around the atrium, not just the clock.
const gallery=galleryEdges(layout,{value:1}),rim=gallery.geometry;
assert.equal(gallery.userData.levels.length,14);
for(const {deck,metres} of gallery.userData.levels){
 assert.ok(metres>300,'missing gallery on '+deck);
}
const lip=rim.getAttribute('position');
assert(lip.array.every(Number.isFinite)&&rim.index.array.every(i=>i<lip.count));
assert.equal(rim.getAttribute('uv').count,lip.count);
assert(rim.index.count/3<=112000,'gallery profile exceeds the open-volume budget');
console.log('Gallery rims',rim.index.count/3,'triangles in one sweep over 14 levels');
// A single wayfinding mark on one exposed end wall per wing.
// No markers in passenger rooms, on toy park objects or on the glass.
const ends=gallery.userData.ends;
assert.equal(ends.length,100);
assert.equal(new Set(ends.map(v=>v.face)).size,100);
for(let i=6;i<16;i++)for(const s of [-1,1]){
 const bank=ends.filter(e=>e.deck===i&&e.side===s);
 assert.equal(bank.length,5);
 // The plaza gives a full reading at every gallery. Higher up,
 // two vertical columns flank each side of the court.
 assert.equal(bank.filter(e=>e.small).length,i===6?0:3);
 for(const e of bank){
  assert.equal(e.w<1.4,e.small);
  if(!e.small){
   assert.ok(e.h>=(i===6?1.42:1.59));
   assert.ok(e.w>=(i===6?3.4:i===10||i===15?4.2:2.7));
  }
 }
}
for(const {id,x,z,w,h,top,deck,side} of ends){
 const c=layout.cabins.find(c=>c.id===id),xs=c.polygon.map(p=>p[0]);
 assert.equal(c.deck,deck);
 assert.equal(c.row,'wing');
 assert.equal(c.view,'atrium');
 assert.equal(c.door.outward[0],-side);
 assert(x-w/2>Math.min(...xs)&&x+w/2<Math.max(...xs));
 // Along the market the high cornice puts the clear address
 // below eye level. Leave a visible foot at the floor joint.
 const market=side>0&&deck<=12;
 assert(top<c.y+3.4&&top-h>c.y+(market?.49:.9));
 if(market&&w>2)assert(top<c.y+2.55);
 assert(Math.abs(Math.abs(c.z-z)-1.717)<.001);
}
console.log('100 wing ends. Numbers clear of all doors and window walls.');
rim.dispose();gallery.material.dispose();
const tris=addClock(raw,site);
const sweep=roofBows(layout,{value:0});
assert.deepEqual(sweep.userData.clock,site);
assert.equal(sweep.userData.clockTriangles,tris);
assert(tris<3000&&tris>0);
assert(raw.index.every(v=>Number.isInteger(v)&&v>=0&&v<raw.position.length/3));
assert(raw.position.every(Number.isFinite));
assert.equal(raw.uv.length/2,raw.position.length/3);
assert.equal(raw.color.length,raw.position.length);
const bounds=new T.Box3().setFromArray(raw.position);
assert(bounds.min.y>plaza.y+5.9,'low in the garden canopy');
assert(bounds.max.y<top&&bounds.min.z>-w&&bounds.max.z<w);
for(const p of [...layout.circulation.bridges,...layout.circulation.towers,...layout.circulation.lifts]){
 if(p.deck<7||!p.polygon?.length)continue;
 const deck=layout.decks.find(d=>d.number===p.deck);
 const box=new T.Box3();
 for(const [x,z] of p.polygon)for(const h of [-.3,3.8])box.expandByPoint(new T.Vector3(x,deck.y+h,z));
 assert(!box.intersectsBox(bounds),p.id+' crosses suspension');
}
// The actual curved bow, excluding all the appended clock geometry.
const body=sweep.geometry,ind=body.index,vertices=body.attributes.position;
const last=ind.count-tris*3;
for(const {p,top} of site.rods){
 let fit=false;
 const hit=new T.Box3(new T.Vector3(site.x-.093,top-.4,p-.093),new T.Vector3(site.x+.093,top,p+.093));
 const t=new T.Triangle();
 for(let i=0;i<last&&!fit;i+=3){
  t.a.fromBufferAttribute(vertices,ind.getX(i));
  t.b.fromBufferAttribute(vertices,ind.getX(i+1));
  t.c.fromBufferAttribute(vertices,ind.getX(i+2));
  fit=hit.intersectsTriangle(t);
 }
 assert(fit,'rod misses the daylight bow');
}
// Apply the same signed rotation as the vertex shader to the two tips.
const hands=new T.Vector4();
for(const [minute,hourX,hourY,mX,mY] of [[0,0,1,0,1],[180,1,0,0,1],[390,-.258819,-.965926,0,-1],[555,-.991445,.130526,1,0]]){
 clockHands(minute,hands);
 for(const side of [-1,1])for(const [tag,east,north] of [[-4,hourX,hourY],[-5,mX,mY]]){
  let tip=0,offset;
  for(let i=0;i<raw.uv.length/2;i++){
   if(raw.uv[i*2]!==side||raw.uv[i*2+1]!==tag)continue;
   const u=raw.position[3*i+1]-site.y;
   if(u>tip){tip=u;offset=raw.position[3*i+2]-site.z;}
  }
  assert(tip>2.5&&Math.abs(offset)<1e-6);
  const [c,s]=tag===-4?[hands.x,hands.y]:[hands.z,hands.w];
  const z=-side*tip*s;
  assert(Math.abs(-side*z/tip-east)<1e-5&&Math.abs(c-north)<1e-5);
 }
}
const [dx,dz]=roomKeys.promenade.ray;
const map=plazaLightField(plaza,[],site),{width,height,data}=map.image;
const dark=(h,offset)=>{
 const x=site.x+h*dx,z=site.z+offset+h*dz;
 return data[2*(Math.floor(height/2+z*height/128)*width+Math.floor(width/2+x*width/256))+1]>127;
};
const h=site.y-plaza.y;
for(const offset of [-3,0,3])assert(dark(h,offset),'case misses the deck');
for(const {sign} of site.rods)assert(dark(h+1,sign*site.arm),'detached trunnion');
assert(!dark(h+site.r+2,0),'cast exceeds the open case');
assert(!dark(h-1,site.arm+1.8),'cast fills the avenue beyond the cradle');
map.dispose();
sweep.traverse(o=>{o.material?.map?.dispose();o.material?.dispose();o.geometry?.dispose()});
console.log('Avenue clock',tris,'triangles, both rods attached, both dials and raked cast verified.');

// The crossing's own gallery box contains the complete flight.
// New faces stay on the void side of the prepared glass rail. The
// only new geometry away from the three sign landings is at the two
// corners. Leave the middle clear from the landing above.
const span=crossings(layout),lift=new T.Group();
assert.equal(skyBridges(lift,layout,{value:1},span),14);
assert.equal(lift.children.length,2);
const [landingShell,signs]=lift.children.map(c=>c.geometry);
const cost=(landingShell.index.count+signs.index.count)/3;
assert(cost<=51660,'two existing crossing draws must cover the whole assembly');
const front=[];
for(const g of [landingShell,signs]){
 const p=g.attributes.position;
 assert(g.index.array.every(i=>i<p.count));
 assert(p.array.every(Number.isFinite));
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(x>=span[0].nose-.10)continue;
  assert(y>span[0].y-.32&&y<layout.decks.at(-1).y+.89);
  assert(Math.abs(z)<9.17);
  if(Math.abs(z)<8.73)assert(span.some(q=>q.deck===7&&y>q.y-.32&&y<q.y+.89));
  if(g===signs)front.push([x,y,z]);
 }
}
assert.equal(front.length,8);
assert.equal(signs.index.count,6*(span.length+2));
assert(front.every(([x,y,z])=>span.some(q=>x<q.nose-.1&&q.deck===7&&y>q.y-.21&&y<q.y+.78&&Math.abs(z)<2.45)));
console.log('Three compasses and one two-sided lift header, '+cost+' triangles across both crossing draws.');
