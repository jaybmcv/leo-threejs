import assert from 'node:assert/strict';
import * as T from 'three';
import layout from '../src/plan/selected-layout.js';
import {buildRoomShell} from '../src/v2/room-shell.js';
import {BODY,Colliders} from '../src/walk/collision.js';
import {BRIDGES,createCatTree} from '../src/walk/cat-tree.js';
import {phase6Programme} from '../src/v2/phase6-programme.js';
import {planVoidGuards} from '../src/v2/void-guards.js';
import {polygonGeometry} from '../src/v2/geometry.js';
import {createShipArea,SHIP_AREAS} from '../src/areas.js';
import {toWorld} from '../src/plan/rooms.js';
import {installGround} from '../src/v2/ground.js';
import {openArrivalAtrium,TREE} from '../src/walk/arrival-atrium.js';
const parts=phase6Programme(layout).parts,tree=createCatTree(null);

// Each Great Cat Tree bridge lands on its bow cafe's aft wall: the cafe's real shell (src/v2/room-shell.js) must leave a
// doorway a walker fits through where the bridge meets it, while the rest of that wall stays solid.
const cafe={9:'nose-commons-04',12:'nose-commons-07',15:'nose-commons-10'};
for(const b of BRIDGES){
 const r=layout.rooms.find(r=>r.id===cafe[b.deck]),door=(r.galleryDoors||[]).find(d=>/cat-tree-bridge/.test(d.id));
 assert(door,`${r.id} has no Great Cat Tree doorway`);
 const root=new T.Group(),ship={root,inside:root,cutaway:new Set()},structure=new T.Group();root.add(structure);buildRoomShell(ship,r,structure);root.updateMatrixWorld(true);
 const col=new Colliders();col.addStatic(root);col.commit();
 const seg=new T.Line3(),clear=(x,z)=>{seg.start.set(x,r.y+.75,z);seg.end.set(x,r.y+1.65,z);return !col.overlaps(seg,.35);};
 const x0=door.center[0];
 for(const z of [-.4,0,.4])for(let x=b.x1-.6;x<=x0+1.5;x+=.1)assert(clear(x,z),`Deck ${b.deck}: wall blocks the bridge doorway at x ${x.toFixed(1)}, z ${z}`);
 assert(!clear(x0,4)&&!clear(x0,-4),`Deck ${b.deck}: the cafe's aft wall is missing beside the doorway`);
 assert(Math.abs(b.x1-x0)<.5,`Deck ${b.deck}: bridge ends ${(x0-b.x1).toFixed(2)} m short of the cafe wall`);
 // nothing of the cafe's fit-out stands in the 2.5 m inside the doorway
 const inside=parts.filter(p=>p.room===r.id&&!p.noCollide&&p.at[0]-p.size[0]/2<x0+2.5&&p.at[0]+p.size[0]/2>x0&&Math.abs(p.at[2])-p.size[2]/2<door.width/2+.3);
 assert.equal(inside.length,0,`Deck ${b.deck}: cafe fit-out blocks the doorway: ${inside.map(p=>p.part).join(', ')}`);
 // and the atrium edge's guard stops at the bridge's sides instead of crossing its end: plan the void guards on this deck with its slab, the cafe and the tree
 const d=layout.decks[b.deck-1],slab=new T.Mesh(polygonGeometry(d.slab.outline,d.slab.holes.map(h=>h.polygon),d.y,.3));slab.name='Deck_floor';root.add(slab);root.add(tree.solid);root.updateMatrixWorld(true);
 const all=new Colliders();all.addStatic(root,o=>o.isMesh);all.commit();
 const rows=planVoidGuards({...layout,decks:[d]},all).filter(row=>{const [,ax,a0,a1,at,,z1]=row,xa=ax===1?at:a0,xb=ax===1?at:a1,za=ax===2?at:ax===1?a0:at,zb=ax===2?z1:ax===1?a1:at;return Math.min(xa,xb)<b.x1+1&&Math.max(xa,xb)>b.x1-1.5&&Math.min(za,zb)<b.width/2-.1&&Math.max(za,zb)>-b.width/2+.1;});
 assert.equal(rows.length,0,`Deck ${b.deck}: an atrium-edge guard crosses the bridge's landing: ${JSON.stringify(rows)}`);
 console.log(`PASS Deck ${b.deck} bridge lands in a ${door.width} m doorway in ${r.id} (wall solid either side, no fit-out or edge guard in the way)`);
}

// Probe the separate arrival tree's top perch and bridge on the shipwide walk audit's lattice.
const root=new T.Group(),ship={root,inside:root,cutaway:new Set()},structure=new T.Group();root.add(structure);
for(const id of ['d02-arrival-1','d03-farm-1']){
 root.add(createShipArea(SHIP_AREAS.find(a=>a.id===id)).root);
 buildRoomShell(ship,layout.rooms.find(r=>r.id===id),structure);
}
assert(openArrivalAtrium(ship));root.updateMatrixWorld(true);
const col=installGround(new Colliders(),new Colliders());col.addStatic(root);col.commit();
const [,top]=TREE.platforms.at(-1),[px,py,pz]=toWorld('arrival-assembly',[TREE.x,top,TREE.z+TREE.reach]);
const bridge=new T.Box3().setFromObject(root.getObjectByName('Cat_tree_bridge'));
const [sx,,sz]=toWorld('d02-arrival-1',[-20,0,0]),G=.35,{radius:R,height:H,step:STEP,maxSlope}=BODY;
const snap=(x,start)=>start+Math.round((x-start)/G)*G;
const gridX=snap(px,sx),gridZ=snap(pz,sz),ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0)),seg=new T.Line3();
const ground=(x,y,z,up,reach)=>{ray.origin.set(x,y+up,z);const h=col.raycastGround(ray,reach);return h&&h.normal.y>=Math.cos(maxSlope*Math.PI/180)?h.point.y:null;};
const feet=[[.18,0],[-.18,0],[0,.18],[0,-.18]],floor=(x,y,z)=>{
 const probe=(x,z)=>ground(x,y,z,STEP+.05,2*STEP+.1),center=probe(x,z);
 if(center!==null&&Math.abs(center-y)<=STEP)return center;
 return [center,...feet.map(([dx,dz])=>probe(x+dx,z+dz))].reduce((best,h)=>h!==null&&(best===null||h>best)?h:best,null);
};
const stands=(x,y,z)=>{seg.start.set(x,y+STEP+R,z);seg.end.set(x,y+H-R,z);return !col.overlaps(seg,R);};
assert(stands(px,py,pz),'Arrival cushion is blocked');
for(const side of [-1,1])assert(!stands(px+side*TREE.radius,py,pz),'Arrival cushion flank has no guard');
for(let z=pz;z<=bridge.max.z+.35;z+=.1){
 const y=floor(px,py,z);assert(y!==null&&Math.abs(y-py)<.02&&stands(px,y,z),'Arrival bridge centre is blocked at z '+z);
}
let samples=0,standable=0,probes=0;
for(let i=-3;i<=3;i++)for(let j=-3;j<=4;j++){
 const x=gridX+i*G,z=gridZ+j*G;
 if(Math.hypot(x-px,z-pz)>TREE.radius+.18&&(x<bridge.min.x||x>bridge.max.x||z<pz||z>bridge.max.z+.15))continue;
 samples++;
 const y=floor(x,py,z);if(y===null||Math.abs(y-py)>.02||!stands(x,y,z))continue;
 standable++;
 // The audit uses only cardinal edges to record falls.
 for(const [dx,dz] of [[G,0],[-G,0],[0,G],[0,-G]]){
  const nx=x+dx,nz=z+dz;probes++;
  if(floor(nx,y,nz)!==null||!stands(nx,y,nz))continue;
  const landing=ground(nx,y,nz,STEP,120),drop=landing===null?Infinity:y-landing;
  assert(drop<=1,`Arrival perch or bridge has a ${drop.toFixed(2)} m drop at ${nx.toFixed(2)}, ${nz.toFixed(2)}`);
 }
}
assert(standable>1,'No arrival perch and bridge supports on the audit grid');
console.log(`PASS Arrival perch and bridge: ${samples} grid samples, ${standable} standable, ${probes} cardinal probes, no drops over 1 m`);
