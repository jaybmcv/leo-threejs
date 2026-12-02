import assert from 'node:assert/strict';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {installWalkCanvas} from '../src/walk/canvas.js';
import layout from '../src/plan/selected-layout.js';
import {createGardenCommons} from '../src/model.js';
import {resolveRoomFrames} from '../src/plan/rooms.js';
import {buildRoomShell} from '../src/v2/room-shell.js';
import {fitPrototypeStructure} from '../src/v2/hull-prototypes.js';
import {patchDepth,worldPoint} from '../src/plan/hull-skin-v2.js';
import {createVaultLift} from '../src/walk/vault-lift.js';
import {VAULT_LIFT} from '../src/walk/vault.js';
import {prepareClubhouseAccess} from '../src/v2/clubhouse-access.js';
import {BODY,Colliders,solid} from '../src/walk/collision.js';
import {groundMesh} from '../src/v2/ground.js';
import {Controller} from '../src/walk/controller.js';
import {mesh,polygonGeometry} from '../src/v2/geometry.js';
import {prepareLoungeFalls,createLoungeFalls} from '../src/walk/lounge-falls.js';
import {findRestSpots,solidSpots,spotIndex} from '../src/walk/rest.js';
import {prepareV2LoungeFalls} from '../src/v2/lounge-falls-fit.js';
import {LANDING} from '../src/v2/lounge-falls-layout.js';
import {SYNTHWAVE_MURAL} from '../src/v2/community-routes.js';
import {LOUNGE_WALKWAY_WALL as W,loungeWalkwayWallLine,loungeWalkwayEdgeZ} from '../src/v2/lounge-walkway-wall.js';

// The Deck 18 walkway wall and its doorway use the real room shell, clubhouse lift and fitted waterfall pond.
installWalkCanvas(createCanvas);
const r=layout.rooms.find(r=>r.id==='commons-1'),root=new T.Group(),source=createGardenCommons(1);
root.add(source.root);resolveRoomFrames(root);
const structure=new T.Group();structure.name='V2_structure';root.add(structure);
const ship={root,inside:root,exterior:new T.Group(),cutaway:new Set()};buildRoomShell(ship,r,structure);
// The lounge's own Deck 17 floor and the gap slab, as in check-lounge-layout-v2.mjs.
{const deck=layout.decks.find(d=>d.number===r.deck),box=p=>[Math.min(...p.map(q=>q[0])),Math.max(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[1]))],b=box(r.polygon);
 const openings=deck.slab.holes.map(h=>h.polygon).filter(p=>{const o=box(p);return o[1]>b[0]&&o[0]<b[1]&&o[3]>b[2]&&o[2]<b[3];});
 mesh(root,'Lounge_deck_slab',polygonGeometry(r.polygon,openings,r.y,.24));}
mesh(root,'Deck_slab',polygonGeometry([[-88,-61.9],[-86,-61.9],[-86,-24],[-88,-24]],[],r.y,.24));
const garden=layout.hullPrototypes.prototypes.find(p=>p.id===r.id);
fitPrototypeStructure(ship,{...layout,hullPrototypes:{...layout.hullPrototypes,prototypes:[garden]}});
const col=new Colliders(),lift=createVaultLift(col);prepareClubhouseAccess(ship,VAULT_LIFT);root.add(lift.group);
// As the walk does (scripts/v2-waterfall-target.mjs): the pond replaces the kitchen island, and its bench joins the lounge.
prepareLoungeFalls(ship);const pond=prepareV2LoungeFalls(ship,()=>createLoungeFalls(ship));assert(pond,'No waterfall pond');pond.group.updateMatrixWorld(true);pond.solid.updateMatrixWorld(true);
root.updateMatrixWorld(true);col.addStatic(root);col.addStatic(lift.solid,()=>true);col.addStatic(pond.solid,()=>true);col.commit();
const ground=new Colliders();ground.addStatic(root,o=>solid(o)&&groundMesh(o));ground.addStatic(pond.solid,()=>true);ground.commit();col.raycastGround=(...a)=>ground.raycast(...a);

// One wall mesh, solid, matte and opaque, from inside the deck slab to inside the walkway slab.
const walls=structure.getObjectsByProperty('name','Lounge_walkway_wall');assert.equal(walls.length,1,'Exactly one walkway wall');
const wall=walls[0],plan=loungeWalkwayWallLine(r),box=new T.Box3().setFromObject(wall,true),[lo,hi]=W.door;
assert.equal(wall.material.name,'Lounge_walkway_wall_black');assert(!wall.material.transparent&&wall.material.opacity===1&&wall.material.roughness>=.9,'Matte, opaque black');
assert(solid(wall)&&!wall.userData.noCollide&&wall.userData.room==='commons-1','The wall collides and belongs to the lounge');
const close=(a,b,e=.002)=>assert(Math.abs(a-b)<e,`${a} != ${b}`);
close(plan.underside,28.02);close(box.min.y,r.y-W.foot);close(box.max.y,plan.underside+W.top);assert(box.max.y<28.3-.1,'The top stays inside the walkway slab');
close(box.min.x,SYNTHWAVE_MURAL.x,1e-4);close(box.max.x,W.to,1e-4);
assert(lo>W.formerGap[0]&&hi<W.formerGap[1],'Doorway stays inside the former opening');
close(hi-lo,2);close(W.lintel-LANDING.top,2.6);
const aftEdge=x=>-51.1270888+(x+139)*(-.1540521/.5);
close(loungeWalkwayEdgeZ(plan.line,SYNTHWAVE_MURAL.x),aftEdge(SYNTHWAVE_MURAL.x));
console.log('PASS one opaque matte black colliding wall, y',box.min.y.toFixed(2),'to',box.max.y.toFixed(2),'x',W.from,'to',W.to);

// Every face points out of the wall. Only the doorway has jambs and a soffit.
const loungeEdges=[];
{const p=wall.geometry.attributes.position,t=new T.Triangle(),n=new T.Vector3(),c=new T.Vector3(),counts={top:0,front:0,back:0,jamb:0,soffit:0};
 for(let i=0;i<p.count;i+=3){t.setFromAttributeAndIndices(p,i,i+1,i+2);t.getNormal(n);t.getMidpoint(c);
  if(n.y>.9){close(c.y,box.max.y);counts.top++;continue;}
  if(n.y<-.9){close(c.y,W.lintel);assert(c.x>lo&&c.x<hi,'Soffit outside the doorway');counts.soffit++;continue;}
  assert(Math.abs(n.y)<1e-3,'Sloping wall face');
  if(Math.abs(n.x)>.99){close(c.x,n.x>0?lo:hi);assert(c.y<W.lintel,'Jamb sticks up into the lintel');counts.jamb++;continue;}
  const e=loungeWalkwayEdgeZ(plan.line,c.x),d=c.z-e;
  if(d<W.inset+W.thickness/2){assert(n.z<0&&Math.abs(d-W.inset)<.003,'Open-floor face '+c.toArray());counts.front++;continue;}
  assert(n.z>0&&Math.abs(d-W.inset-W.thickness)<.02,'Lounge face '+c.toArray());counts.back++;
  // The top edges follow the actual lounge face, including the mitres and the lintel.
  const edge=[t.a,t.b,t.c].filter(p=>p.y===box.max.y);
  if(edge.length===2){const [a,b]=edge.sort((a,b)=>a.x-b.x);loungeEdges.push({from:a.x,to:b.x,z:a.z,slope:(b.z-a.z)/(b.x-a.x)});}
 }
 assert(counts.top&&counts.front&&counts.back&&counts.soffit&&counts.jamb===4,'Faces '+JSON.stringify(counts));console.log('PASS outward faces',JSON.stringify(counts));
}

// Both wall faces stay on the edge line. Probe beside each join and jamb, and directly above and below the lintel.
{const ray=new T.Raycaster();let probes=0;
 const xs=[...W.formerGap,...W.door].flatMap(x=>[x-.004,x+.004]);
 for(let x=W.from+.05;x<W.to-.01;x+=.25)xs.push(x);
 for(const x of xs){const e=loungeWalkwayEdgeZ(plan.line,x);
  for(const y of [r.y+.02,LANDING.top+1,W.lintel-.02,W.lintel+.02,plan.underside-.02]){
   const open=x>lo&&x<hi&&y<W.lintel;
   for(const dir of [1,-1]){ray.set(new T.Vector3(x,y,e-dir),new T.Vector3(0,0,dir));ray.far=1.5;const hits=ray.intersectObject(wall);
    assert.equal(hits.length,open?0:1,'Wall at '+[x,y,dir]);if(!open)close(hits[0].point.z,e+W.inset+(dir===1?0:W.thickness),dir===1?.003:.02);probes++;}}}
 for(const y of [r.y+.05,r.y+1.5,r.y+3,plan.underside-.03]){
  const x=SYNTHWAVE_MURAL.x+.002;ray.set(new T.Vector3(x,y,aftEdge(x)-.2),new T.Vector3(0,0,1));
  const hit=ray.intersectObject(wall)[0];assert(hit,'Wall face reaches the mural plane at height '+y);close(hit.point.z,aftEdge(x)+W.inset);
 }
 console.log('PASS continuous wall and single doorway with lintel,',probes,'probes and the mural seam');
}

// Keep the landing, bench, pond and light washes 1 mm behind the lounge face from foot to top.
// Continue that line under the lintel to keep the doorway clear.
{let checked=0;const t=new T.Triangle(),v=new T.Vector3();
 for(const group of [pond.group,pond.solid,root.getObjectByName('Lounge_falls_bench')])group.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,ix=o.geometry.index,count=ix?.count??p.count;
  for(let i=0;i<count;i+=3){const at=k=>ix?ix.getX(i+k):i+k;t.a.fromBufferAttribute(p,at(0)).applyMatrix4(o.matrixWorld);t.b.fromBufferAttribute(p,at(1)).applyMatrix4(o.matrixWorld);t.c.fromBufferAttribute(p,at(2)).applyMatrix4(o.matrixWorld);
   // Samples every 5 cm or so across each triangle.
   const N=Math.min(40,Math.ceil(Math.max(t.a.distanceTo(t.b),t.b.distanceTo(t.c),t.c.distanceTo(t.a))/.05));
   for(let u=0;u<=N;u++)for(let w=0;w<=N-u;w++){v.copy(t.a).multiplyScalar(1-(u+w)/N).addScaledVector(t.b,u/N).addScaledVector(t.c,w/N);
    if(v.y<box.min.y||v.y>box.max.y||v.x<box.min.x||v.x>box.max.x)continue;
    const edge=loungeEdges.find(e=>v.x>=e.from&&v.x<=e.to);
    assert(edge,'Missing lounge face at x '+v.x);
    assert(v.z>=edge.z+(v.x-edge.from)*edge.slope+.001,'Pond part lacks wall clearance: '+o.name+' '+v.toArray().map(n=>n.toFixed(3)));
    checked++;}}
 });
 console.log('PASS at least 1 mm of clearance for the landing, bench, pond and light over the full wall height,',checked,'samples');
}

// The bench keeps its alignment and clearance to the extended line of the original aft run.
{const end=W.formerGap[0],edge=loungeWalkwayEdgeZ(plan.line,end),slope=(edge-loungeWalkwayEdgeZ(plan.line,end-.1))/.1;
 const normal=new T.Vector3(-slope,0,1).normalize(),face=new T.Vector3(end,0,edge).addScaledVector(normal,W.inset+W.thickness);
 const bench=root.getObjectByName('Lounge_falls_bench'),axis=new T.Vector3(1,0,0).transformDirection(bench.matrixWorld);
 close(axis.dot(normal),0,.0001);
 let gap=Infinity;const v=new T.Vector3();bench.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;
  for(let i=0;i<p.count;i++)gap=Math.min(gap,v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).sub(face).dot(normal));});
 close(gap,.05);
 const cushion=bench.getObjectByName('Garden_bench_cushion'),seat=cushion.localToWorld(new T.Vector3(0,.04,0));
 const spots=findRestSpots(root).filter(s=>s.kind==='sit'&&s.point.distanceTo(seat)<1);
 assert(spots.length===3&&groundMesh(cushion)&&solidSpots(spots,col).length===3&&spots.every(s=>s.facing?.dot(normal)>.999),'Three supported bench seats face the bridge');
 const index=spotIndex(spots);
 for(const spot of spots){
  const x=spot.point.x,z=loungeWalkwayEdgeZ(plan.line,x)+W.inset-BODY.radius;
  assert(!index.pick(new T.Vector3(x,r.y,z),normal),'Bench cannot be used through the wall');
  const approach=spot.point.clone().addScaledVector(normal,.5).setY(LANDING.top);
  assert.equal(index.pick(approach,normal.clone().negate()),spot,'Bench seat stays in reach from the landing');
 }
 console.log('PASS three bench seats in reach from the landing and out of reach through the wall');}

// The back and posts stay solid but cannot hold the walker above the landing.
{const bench=root.getObjectByName('Lounge_falls_bench'),parts=bench.children.filter(o=>/back|post/.test(o.name)),ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0));
 assert.equal(parts.length,3);
 for(const o of parts){assert(solid(o)&&!groundMesh(o),'Bench back and posts are solid barriers');
  o.localToWorld(ray.origin.set(0,o.geometry.parameters.height/2,0)).y+=.45;
  assert(col.raycast(ray,3)?.point.y>r.y+1,'The bench still has body collision at '+o.name);
  assert(col.raycastGround(ray,3)?.point.y<=r.y+1,'The bench never holds feet above a one-metre drop at '+o.name);}
 console.log('PASS bench back and posts block the body and never support a step');}

// Walking: the open floor is stopped by the wall and can walk away; the causeway through the falls still joins the open
// floor and the lounge both ways; the Haze Maze door is reached from the open floor by it and the walk returns.
const walker=new Controller(col);
const walk=(wish,seconds)=>{for(let i=0;i<Math.round(seconds*60);i++)walker.step(1/60,new T.Vector3(...wish),false);};
const reach=(x,z,label)=>{let steps=0;while(Math.hypot(walker.position.x-x,walker.position.z-z)>.2&&steps++<1800){const wish=new T.Vector3(x-walker.position.x,0,z-walker.position.z).normalize().multiplyScalar(2.25);walker.step(1/60,wish,false);}
 assert(steps<1800,label+': cannot reach '+[x,z]+', stopped at '+walker.position.toArray().map(n=>n.toFixed(2)));};
for(const x of [-140.4,-136,-131,-126,-121,-116,-110,-105.5,-100.5,-99,-97,-94.5,-90.5]){
 const e=loungeWalkwayEdgeZ(plan.line,x);walker.place(new T.Vector3(x,r.y,e-3));walk([0,0,2.25],4);
 // The edge slopes, so the walker slides along it in x: hold it to the edge where it stopped.
 assert(walker.position.z<loungeWalkwayEdgeZ(plan.line,walker.position.x)-.2,'Walked through the wall at x '+x+': '+walker.position.toArray().map(n=>n.toFixed(2)));const stop=walker.position.z;
 walk([0,0,-2.25],1.5);assert(walker.position.z<stop-2,'Cannot walk away from the wall at x '+x);
}
// The reported outside view can face the new solid wall, run into it and walk away parallel to it.
{const start=new T.Vector3(-104.25,r.y,-60.64),a=45*Math.PI/180;
 walker.place(start);walk([2.25*Math.sin(a),0,2.25*Math.cos(a)],3.15);
 const p=walker.position,e=loungeWalkwayEdgeZ(plan.line,p.x);
 assert(p.x>hi+.35&&p.x<W.formerGap[1]&&p.z>e-.4&&p.z<e-.25,'Stopped at the new wall: '+p.toArray());
 const x=p.x;walk([-2.25,0,0],1.5);assert(p.x<x-2&&p.z<loungeWalkwayEdgeZ(plan.line,p.x),'Walks away along the outer floor');}
// The previous standing spot, walking straight at the Haze Maze sign, then back.
{const start=new T.Vector3(-132.07,r.y,-60.39),sign=new T.Vector3(-129.5,r.y,-42),dir=sign.clone().sub(start).normalize().multiplyScalar(2.25);
 walker.place(start);walk(dir.toArray(),8);const e=loungeWalkwayEdgeZ(plan.line,walker.position.x);assert(walker.position.z<e,'Reached past the wall toward the Haze Maze');
 reach(start.x,start.z,'Back to the standing spot');console.log('PASS existing wall and infill stop walkers who can then walk away');}
// Step onto the landing beside the bench and turn onto the causeway from its front.
const doorX=(lo+hi)/2,outer=[doorX,-62.5],landing=[doorX,-55.3];
walker.place(new T.Vector3(outer[0],r.y,outer[1]));
reach(...landing,'Through the doorway');close(walker.position.y,LANDING.top);
for(const [x,z] of [[-99.7,-55.3],[-99.7,-46.5],[-108.75,-47.5],[-129.5,-49],[-129.5,-43.6]])reach(x,z,'Open floor over the causeway to the Haze Maze door');
for(const [x,z] of [[-129.5,-49],[-108.75,-47.5],[-99.7,-46.5],[-99.7,-55.3],landing])reach(x,z,'Haze Maze door back over the causeway');
reach(...outer,'Back through the doorway');close(walker.position.y,r.y);
console.log('PASS doorway and stone step both ways, from the hull-side floor to the Haze Maze over the causeway and back');

// The actual hull seat stays in reach and there is a standing sightline to the window.
reach(-114,-62.5,'Hull-side seat approach');
const seat=solidSpots(findRestSpots(root),col).find(s=>s.kind==='sit'&&Math.hypot(s.point.x+114,s.point.z+63)<1.2),p=walker.position;
assert(seat&&walker.grounded&&Math.hypot(p.x-seat.point.x,p.z-seat.point.z)<1.5,'The hull-side seat can be used');
const [u0,u1]=garden.window.rect,u=(u0+u1)/2,eye=p.clone().add(new T.Vector3(0,1.65,0));
const sight=new T.Vector3(...worldPoint(garden.chart,[u,1.65,patchDepth(garden.surface,u,1.65)])).sub(eye);
assert(!col.raycastSight(new T.Ray(eye,sight.clone().normalize()),sight.length()-.08),'The hull window has a clear standing approach');
console.log('PASS hull-side seat and standing window approach reachable from the doorway');
