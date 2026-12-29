import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import * as T from 'three';
import layout from 'v2-layout';
export {V2_PLACES as runtimePlaces} from '../src/v2/wayfinding.js';
import {bandOf} from '../src/walk/collision.js';
import {addWayfindingGuides} from '../src/v2/wayfinding-guides.js';
import {guideSchedule} from '../src/v2/wayfinding-guide-data.js';
export function checkGuideRendering(){
 const original=globalThis.document;globalThis.document={createElement:()=>createCanvas(1,1)};
 try{const parent=new T.Group(),roots=addWayfindingGuides(parent),schedule=new Map(guideSchedule(layout).map(r=>[r.id,r]));assert.equal(parent.children.length,20,'Guides must be attached per deck');assert.equal(roots.length,20);
 const bandErrors=()=>roots.filter(g=>bandOf(g.position.y)!==g.userData.deck-1);
 assert.equal(bandErrors().length,0,'Guides assigned to the wrong walk band');
 const moved=roots[4],y=moved.position.y;moved.position.y=0;assert(bandErrors().includes(moved),'Cross-deck root mutation escaped render-band check');moved.position.y=y;
 parent.updateMatrixWorld(true);let labels=0,boards=0,arrows=0;
 for(const root of roots)for(const mesh of root.children){if(mesh.name==='V2_lobby_deck_directory'){boards++;assert.equal(bandOf(mesh.getWorldPosition(new T.Vector3()).y),root.userData.deck-1);}
 if(mesh.name==='V2_floor_guides'){
  arrows++;
  const routes=[...schedule.values()].filter(r=>r.deck===root.userData.deck);
  assert.deepEqual(mesh.userData.destinations,routes.map(r=>r.id),'Every scheduled room needs its floor guide');
  const {normal:n,position:p}=mesh.geometry.attributes;
  for(let i=0;i<n.count;i++)assert(n.getY(i)>.999,'Floor guide faces into the slab');
  // Cross-hall trim in finish-kit. Exercise the actual merged guides,
  // from the flat back of each arrow to its point at the service door.
  for(const r of routes.filter(r=>/^neighborhood-\d+-(linen|laundry|parcels)$/.test(r.id))){
   const xs=[];
   for(let i=0;i<p.count;i++){
    const x=p.getX(i);
    if(Math.abs(p.getZ(i)-r.from[2])>.201||x>r.from[0]+.001||x<r.to[0]-.001)continue;
    xs.push(x);
    assert(p.getY(i)>.018+.015/2&&p.getY(i)<.034,'Enamel clear of trim and close to deck '+r.id);
   }
   assert(Math.abs(Math.min(...xs)-r.to[0])<.001&&Math.abs(Math.max(...xs)-r.from[0])<.001,'Retain full arrow '+r.id);
  }
 }
 if(mesh.name!=='V2_corridor_room_guides')continue;const position=mesh.geometry.attributes.position,normal=mesh.geometry.attributes.normal;
 assert.equal(mesh.material.side,T.FrontSide,'Room text must not read mirrored through glass');assert.equal(mesh.userData.noCollide,true,'Room signs must not block a doorway');
 for(const [i,label]of mesh.userData.labels.entries()){
  const r=schedule.get(label.id),corners=Array.from({length:4},(_,j)=>new T.Vector3().fromBufferAttribute(position,i*4+j).applyMatrix4(mesh.matrixWorld));
  const height=Math.max(...corners.map(p=>p.y))-Math.min(...corners.map(p=>p.y));
  assert(Math.abs(height-r.height)<.0001,'Rendered plaque ignores its fitted height '+r.id);
  assert(Math.abs(corners[0].distanceTo(corners[1])-r.width)<.0001,'Rendered plaque ignores its fitted width '+r.id);
  for(const p of corners)assert(Math.abs((p.x-r.at[0])*Math.sin(r.yaw)+(p.z-r.at[2])*Math.cos(r.yaw))<.0001,'Plaque is tilted out from the wall '+r.id);
 }
 for(const [i,label]of mesh.userData.labels.entries()){const r=schedule.get(label.id),centre=new T.Vector3();for(let j=0;j<4;j++)centre.add(new T.Vector3().fromBufferAttribute(position,i*4+j));centre.multiplyScalar(.25).applyMatrix4(mesh.matrixWorld);assert(centre.distanceTo(new T.Vector3(...r.at))<.0001,'Plaque moved in world space '+r.id);const face=new T.Vector3(normal.getX(i*4),normal.getY(i*4),normal.getZ(i*4));assert(face.dot(new T.Vector3(Math.sin(r.yaw),0,Math.cos(r.yaw)))>.999,'Plaque faces away from corridor');labels++;}
 }
 assert.equal(labels,[...schedule.values()].filter(r=>r.plaque).length);assert.equal(boards,39);assert.equal(arrows,new Set([...schedule.values()].map(r=>r.deck)).size,'Exactly one arrow batch per deck with scheduled rooms');
 assert(!roots.flatMap(g=>g.children).some(o=>o.userData.labels?.some(r=>r.id==='commons-1')),'The jaguar entrance must have no room plaque');
 // Desktops share the pictures across decks in pages (pageSize): each plaque and board face must show the same pixels,
 // at the same size, from its page as from its own picture.
 const pictured=list=>{const out=[];for(const root of list)root.traverse(o=>{if(o.name==='V2_corridor_room_guides'||o.name==='V2_lobby_deck_directory_faces')out.push(o);});return out;};
 const single=pictured(roots),shared=pictured(addWayfindingGuides(new T.Group(),{pageSize:4096})),pages=new Set(shared.map(o=>o.material));
 assert.equal(shared.length,single.length);assert(pages.size<=3,'Shared wayfinding pictures need at most three pages, not '+pages.size);
 const area=(o,first)=>{const uv=o.geometry.attributes.uv,image=o.material.map.image;let u0=1,v0=1,u1=0,v1=0;for(let i=first;i<first+4;i++){u0=Math.min(u0,uv.getX(i));u1=Math.max(u1,uv.getX(i));v0=Math.min(v0,uv.getY(i));v1=Math.max(v1,uv.getY(i));}
  return image.getContext('2d').getImageData(Math.round(u0*image.width),Math.round((1-v1)*image.height),Math.round((u1-u0)*image.width),Math.round((v1-v0)*image.height));};
 let faces=0;for(const [k,o] of shared.entries())for(let first=0;first<o.geometry.attributes.uv.count;first+=4){const a=area(single[k],first),b=area(o,first);faces++;
  assert(a.width===b.width&&a.height===b.height&&Buffer.compare(Buffer.from(a.data.buffer,a.data.byteOffset,a.data.byteLength),Buffer.from(b.data.buffer,b.data.byteOffset,b.data.byteLength))===0,'A shared picture differs from its own: '+o.name+' face '+first/4);}
 return {status:'PASS',deckRoots:roots.length,labels,boards,arrowBatches:arrows,sharedPages:pages.size,sharedPictures:faces,negativeFixture:'A single zero-height cross-deck root is rejected'};
 }finally{globalThis.document=original;}
}
