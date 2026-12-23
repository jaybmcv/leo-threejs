import assert from 'node:assert/strict';
import * as T from 'three';
import layout from '../src/plan/selected-layout.js';
import {buildRoomShell} from '../src/v2/room-shell.js';
import {applyPublicFinishKit,createFinishKit} from '../src/v2/finish-kit.js';
import {wallJoints} from '../src/v2/wall-joints.js';
import {roomWallBoundary} from '../src/v2/rounded-room-walls.js';
// Since #797 the public finish kit leaves Deck 2 to the Deck 2 liner (applyPublicFinishKit's selected() skips it;
// check-deck-two-liner covers that finish), so its trim, panel and light layers are expected only on Deck 1. Deck 2
// rooms keep their shell, corner face and door checks here.
const publicLayers=r=>r.deck!==2;
import {buildShuttleWalls} from '../src/v2/shuttle-shell.js';
import {fitoutGeometry} from '../src/v2/phase4-mesh-kit.js';
import {phase4Programme} from '../src/v2/phase4-programme.js';
import {entrySegments,entryHeader} from '../src/v2/room-entries.js';
import {createShuttleDoors,shuttleDoorways,HALF,CASING,HEIGHT,DEEP,CASING_SETBACK,SHOULDER_HEIGHT} from '../src/walk/shuttle-doors.js';
import {Colliders,BODY} from '../src/walk/collision.js';
import {coplanarOverlaps} from '../src/plan/coplanar-v2.js';
import {clipPolygon,triangulate} from '../src/plan/hull-skin-v2.js';

// Inspect actual shell and finish triangles around every Deck 1 and Deck 2 room vertex.
function cornerFaces(root,q){
 const faces=[],v=new T.Vector3();root.updateMatrixWorld(true);
 root.traverse(o=>{if(!o.isMesh||!/^V2_(glass_wall|shuttle_door_casings|public_finish_(panel|trim|light))$/.test(o.name))return;const p=o.geometry.attributes.position,ix=o.geometry.index;
  for(let i=0;i<(ix?.count??p.count);i+=3){let poly=[0,1,2].map(k=>v.fromBufferAttribute(p,ix?ix.getX(i+k):i+k).applyMatrix4(o.matrixWorld).toArray());
   for(const [axis,value,side]of[[0,q[0]-.24,1],[0,q[0]+.24,-1],[2,q[1]-.24,1],[2,q[1]+.24,-1]])poly=clipPolygon(poly,axis,value,side);
   for(const triangle of triangulate(poly))faces.push({name:o.name,triangle});
  }
 });return faces;
}
const ring=p=>p.filter((q,i)=>Math.hypot(q[0]-p[(i+p.length-1)%p.length][0],q[1]-p[(i+p.length-1)%p.length][1])>1e-6);
let rooms=0,corners=0,rays=0,sectionCorners=0,doorPaths=0,shuttles=0,jambJoins=0;const decks={1:0,2:0};
// Check both incident edges and both visible sides, including stepped envelopes.
function checkEnds(root,poly,i,pieces,y,levels,id,ends=[0,1]){
 const a=poly[i],b=poly[(i+1)%poly.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]),t=[(b[0]-a[0])/len,(b[1]-a[1])/len],n=[t[1],-t[0]];
 for(const [aa,bb]of pieces)for(const [end,slope]of wallJoints(poly,i,aa,bb).entries()){
  if(!ends.includes(end)||slope===null||Math.abs(slope)<.01)continue;const q=end?bb:aa;
  for(const [rise,d,kind]of levels){const side=Math.sign(d),along=slope*d*((end?1:-1)*slope*d>0?.5:1.5),start=new T.Vector3(q[0]+t[0]*along+n[0]*(d+side*.2),y+rise,q[1]+t[1]*along+n[1]*(d+side*.2)),ray=new T.Raycaster(start,new T.Vector3(-side*n[0],0,-side*n[1]),0,.201);
   assert(ray.intersectObject(root,true).some(h=>h.object.name===kind&&Math.abs(h.distance-.2)<.0001),id+' open '+kind+' side '+side+' at '+q+' height '+rise);rays++;
  }
 }
}
function checkDoors(root,doors,id){
 const colliders=new Colliders();colliders.addStatic(root,o=>o.isMesh&&o.name==='V2_glass_wall');colliders.commit();
 for(const d of doors){if(!d.outward)continue;const n=d.outward,t=[-n[1],n[0]],half=d.width/2-BODY.radius-.01;
  for(const across of [-half,0,half])for(let step=0;step<=12;step++){const along=-.6+step*.1,p=new T.Vector3(d.center[0]+t[0]*across+n[0]*along,d.center[1],d.center[2]+t[1]*across+n[1]*along),segment=new T.Line3(p.clone().add(new T.Vector3(0,BODY.step+BODY.radius,0)),p.clone().add(new T.Vector3(0,BODY.height-BODY.radius,0)));
   assert(!colliders.overlaps(segment,BODY.radius),id+' blocked doorway '+d.id);doorPaths++;
  }
 }
}
// Each opaque stern panel reaches just inside the jamb, between its two faces.
function checkHatchJambs(root,casing,d){
 const visible=new Map();root.traverseVisible(o=>{if(o.isMesh&&o.material.visible&&!o.material.transparent&&!o.userData.collisionOnly)visible.set(o.name,o);});
 const n=new T.Vector3(Math.sin(d.yaw),0,Math.cos(d.yaw)),t=new T.Vector3(n.z,0,-n.x);
 for(const edge of [-1,1])for(const [rise,name] of [[.1,'lower_band'],[.4,'lower_band'],[1.4,'skin'],[HEIGHT-.01,'skin'],[(HEIGHT+SHOULDER_HEIGHT)/2,'skin']]){
  const p=new T.Vector3(d.x,d.y+rise,d.z).addScaledVector(t,edge*(HALF+CASING-.001));
  const front=new T.Raycaster(p.clone().addScaledVector(n,-.2),n,0,.4),back=new T.Raycaster(p.clone().addScaledVector(n,.2),n.clone().negate(),0,.4);
  const panel=visible.get('V2_shuttle_'+name),hullHit=panel&&front.intersectObject(panel)[0];
  const frameFront=front.intersectObject(casing)[0],frameBack=back.intersectObject(casing)[0],where=d.id+' jamb '+edge+' at '+rise+' m';
  assert(hullHit,where+' missing visible '+name+' at casing');
  assert(frameFront&&frameBack&&frameFront.distance+.0001<hullHit.distance&&hullHit.distance+.0001<.4-frameBack.distance,where+' visible hull does not meet casing in depth');
  assert(frameFront.distance>=.2-.0001,where+' casing outside doorway plane');
  jambJoins++;
 }
}
function checkDeck2(root,r){
 const doors=[r.door,r.fittingDoor,...(r.galleryDoors||[]),...(r.bayAccessDoors||[])].filter(Boolean),poly=roomWallBoundary(r,r.polygon).polygon,sign=Math.sign(T.ShapeUtils.area(poly.map(q=>new T.Vector2(...q))));
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],front=r.outer||r.publicFront&&[a,b].every(q=>Math.abs((q[0]-r.door.center[0])*r.door.outward[0]+(q[1]-r.door.center[2])*r.door.outward[1])<.02);let pieces=[[a,b]];for(const d of doors)pieces=pieces.flatMap(([a,b])=>entrySegments(a,b,d.center,d.width+.16));
  const levels=publicLayers(r)?[sign].flatMap(side=>[[.1,.0845*side,'trim'],[3.22,.106*side,'light'],[3.28,.14*side,'trim'],...(!front?[[1.4,.052*side,'panel']]:[])]):[];
  if(r.kind==='new')levels.push(...levels.map(([h,d,k])=>[h,-d,k]));
  checkEnds(root,poly,i,pieces,r.y,levels.map(([h,d,k])=>[h,d,'V2_public_finish_'+k]),r.id);
 }
 for(const s of r.envelope||[{rise:0,height:r.height,polygon:r.polygon}]){const poly=roomWallBoundary(r,s.polygon).polygon,active=doors.filter(d=>d.center[1]<r.y+s.rise+s.height&&d.center[1]+2.5>r.y+s.rise);
  for(let i=0;i<poly.length;i++){let pieces=[[poly[i],poly[(i+1)%poly.length]]];for(const d of active)pieces=pieces.flatMap(([a,b])=>entrySegments(a,b,d.center,d.width));
   const levels=[[s.height/2,.05,'V2_glass_wall'],[s.height/2,-.05,'V2_glass_wall']];checkEnds(root,poly,i,pieces,r.y+s.rise,levels,r.id);
   for(const d of active){const upper=Math.max(r.y+s.rise,d.center[1]+2.5),header=entryHeader(poly[i],poly[(i+1)%poly.length],d.center,d.width);if(header&&upper<r.y+s.rise+s.height)checkEnds(root,poly,i,[header],upper,[[.01,.05,'V2_glass_wall'],[.01,-.05,'V2_glass_wall']],r.id+' header');}
   if(Math.abs(wallJoints(poly,i)[0])<.01)continue;assert.deepEqual(coplanarOverlaps(cornerFaces(root,poly[i]),{distance:.0001}),[],r.id+' overlapping envelope corner '+poly[i]);sectionCorners++;
  }
 }
 checkDoors(root,doors,r.id);
}
for(const r of layout.rooms.filter(r=>[1,2].includes(r.deck)&&!r.aggregate&&!r.openPlan)){
 const root=new T.Group(),ship={root,inside:root,cutaway:new Set()};buildRoomShell(ship,r,root);
 applyPublicFinishKit(ship,{...layout,rooms:[r],circulation:{...layout.circulation,corridors:[]}},{decks:[r.deck]});root.updateMatrixWorld(true);
 const poly=r.polygon.filter((q,i,p)=>Math.hypot(q[0]-p[(i+p.length-1)%p.length][0],q[1]-p[(i+p.length-1)%p.length][1])>1e-6);
 for(let i=0;i<poly.length;i++){
  const q=poly[i],prev=poly[(i+poly.length-1)%poly.length],next=poly[(i+1)%poly.length],u=new T.Vector2(q[0]-prev[0],q[1]-prev[1]).normalize(),t=new T.Vector2(next[0]-q[0],next[1]-q[1]).normalize();
  if(Math.abs(u.cross(t))<.01)continue;
  // Resolve coincident faces to 0.1 mm; the existing skirting back is 0.5 mm inside the shell.
  assert.deepEqual(coplanarOverlaps(cornerFaces(root,q),{distance:.0001}),[],r.id+' has overlapping corner faces at '+q);corners++;
  // A perpendicular ray in the old open slot must now hit each finish layer.
  const slope=wallJoints(poly,i)[0];if(slope>=-.1||r.deck===2&&roomWallBoundary(r,r.polygon).corners.some(c=>Math.hypot(c.at[0]-q[0],c.at[1]-q[1])<1e-6))continue;
  for(const [rise,d,kind]of[[.1,.0845,'trim'],[1.4,.052,'panel'],[3.22,.106,'light'],[3.28,.14,'trim'],[2,.05,'shell']]){
   if(kind==='shell'&&r.envelope||kind!=='shell'&&!publicLayers(r))continue;
   if(kind==='panel'&&(r.outer||r.publicFront&&Math.abs((q[0]-r.door.center[0])*r.door.outward[0]+(q[1]-r.door.center[2])*r.door.outward[1])<.02))continue;
   const along=slope*d*.5,n=[t.y,-t.x],start=new T.Vector3(q[0]+t.x*along+n[0]*(d+.2),r.y+rise,q[1]+t.y*along+n[1]*(d+.2)),ray=new T.Raycaster(start,new T.Vector3(-n[0],0,-n[1]),0,.4),name=kind==='shell'?'V2_glass_wall':'V2_public_finish_'+kind;
   assert(ray.intersectObject(root,true).some(h=>h.object.name===name),r.id+' open '+kind+' corner at '+q);rays++;
  }
 }if(r.deck===2)checkDeck2(root,r);rooms++;decks[r.deck]++;
}
// Concave and reversed rings must also meet without overlapping trim or panels.
const concave=[[0,0],[6,0],[6,3],[3,3],[3,6],[0,6]];
for(const poly of [concave,concave.slice().reverse()]){
 const root=new T.Group(),kit=createFinishKit(root),sign=Math.sign(T.ShapeUtils.area(poly.map(q=>new T.Vector2(...q))));
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);for(const side of [1,-1])kit.wall({deck:1,owner:'fixture',a,b,y:0,normal:[side*sign*(b[1]-a[1])/len,-side*sign*(b[0]-a[0])/len],joints:wallJoints(poly,i)});}
 kit.finish();for(const q of poly)assert.deepEqual(coplanarOverlaps(cornerFaces(root,q),{distance:.0001}),[],'Concave/reversed corner overlap');
}
// Deck 2 retains the fitted wall corners and the full boarding clearance.
for(const s of layout.shuttles.filter(s=>s.deck===2)){
 const root=new T.Group();buildShuttleWalls(root,s);const doorways=shuttleDoorways([s]);createShuttleDoors(o=>root.add(o),doorways);root.updateMatrixWorld(true);
 for(let i=1;i<4;i++){const a=s.polygon[i],b=s.polygon[(i+1)%4],centre=[(a[0]+b[0])/2,s.y,(a[1]+b[1])/2],pieces=i===3&&s.hullEnvelope?entrySegments(a,b,centre,2*(HALF+CASING)):[[a,b]];
  // The pressure facade closes edge 0; only the two glass-to-glass corners mitre.
  for(const q of (i===2?[a,b]:[]))assert.deepEqual(coplanarOverlaps(cornerFaces(root,q),{distance:.0001}),[],s.id+' overlapping glass corner');
  checkEnds(root,s.polygon,i,pieces,s.y,[[1.4,.05,'V2_glass_wall'],[1.4,-.05,'V2_glass_wall']],s.id,i===1?[1]:i===3?[0]:[0,1]);
 }
 for(const d of doorways){const n=[Math.sin(d.yaw),Math.cos(d.yaw)],t=[Math.cos(d.yaw),-Math.sin(d.yaw)];
  for(const side of [-1,1]){const q=[d.x+t[0]*side*(HALF+CASING/2),d.z+t[1]*side*(HALF+CASING/2)];assert.deepEqual(coplanarOverlaps(cornerFaces(root,q),{distance:.0001}),[],s.id+' overlapping casing join');}
  for(const edge of [-1,1])for(const delta of [-.005,.005])for(const side of [-1,1])for(const rise of [.1,1.4,(HEIGHT+SHOULDER_HEIGHT)/2]){
   const along=edge*(HALF+CASING+delta),depth=(delta<0?CASING_SETBACK+(side>0?DEEP:0):side*.05)+side*.2,name=delta<0?'V2_shuttle_door_casings':'V2_glass_wall',start=new T.Vector3(d.x+t[0]*along+n[0]*depth,d.y+rise,d.z+t[1]*along+n[1]*depth),ray=new T.Raycaster(start,new T.Vector3(-side*n[0],0,-side*n[1]),0,.201);
   assert(ray.intersectObject(root,true).some(h=>h.object.name===name&&Math.abs(h.distance-.2)<.0001),s.id+' gap at '+name+' beside casing');rays++;
  }
  checkDoors(root,[{id:d.id,center:[d.x,d.y,d.z],width:HALF*2,outward:n}],s.id);
 }shuttles++;
}
const hatchBands=new Map(),craftDoors=shuttleDoorways(),hatches=createShuttleDoors(g=>hatchBands.set(g.position.y,g),craftDoors),fitout=phase4Programme(layout);
assert.equal(craftDoors.length,layout.shuttles.length);
assert.equal(new Set(craftDoors.map(d=>d.id)).size,craftDoors.length);
const seatCounts=new Map();
for(const rest of fitout.rests)if(rest.kind==='sit')seatCounts.set(rest.component,(seatCounts.get(rest.component)||0)+1);
const shuttleById=new Map(layout.shuttles.map(s=>[s.id,s]));
for(const door of craftDoors){
 const s=shuttleById.get(door.id),root=new T.Group(),band=hatchBands.get(s.y),casing=band.getObjectByName('V2_shuttle_door_casings');
 assert.equal(s.seats.length,100,s.id);assert.equal(seatCounts.get(s.id),100,s.id);
 assert(casing&&band.visible&&casing.visible&&casing.material.visible&&!casing.material.transparent&&!casing.userData.collisionOnly,s.id+' missing visible casing');
 buildShuttleWalls(root,s);root.updateMatrixWorld(true);casing.updateWorldMatrix(true,false);
 checkHatchJambs(root,casing,door);
}
for(const deck of [1,2,3,4,5]){
 const door=hatches.doors.find(d=>d.deck===deck),s=layout.shuttles.find(s=>s.id===door.id),root=new T.Group();
 buildShuttleWalls(root,s);root.updateMatrixWorld(true);
 const hull=root.getObjectByName('V2_shuttle_hull_skin'),bounds=new T.Box3().setFromObject(hull,true),pol=s.polygon;
 for(const [axis,key] of [[0,'x'],[1,'z']]){
  assert(bounds.min[key]>=Math.min(...pol.map(p=>p[axis]))-1e-4,s.id+' hull outside footprint');
  assert(bounds.max[key]<=Math.max(...pol.map(p=>p[axis]))+1e-4,s.id+' hull outside footprint');
 }
 assert(bounds.max.y<=s.y+s.height+1e-4,s.id+' hull above ceiling');
 const casing=hatchBands.get(s.y).getObjectByName('V2_shuttle_door_casings');
 casing.geometry.computeBoundingBox();assert(casing.geometry.boundingBox.max.y<=SHOULDER_HEIGHT+1e-4,s.id+' casing clips shoulder');
 casing.updateWorldMatrix(true,false);
 const sign=fitout.parts.find(p=>p.component===s.id&&p.boatLit),toward=new T.Vector3(door.sin,0,door.cos);
 const signRay=new T.Raycaster(new T.Vector3(...sign.at).addScaledVector(toward,-1),toward,0,1);
 assert.equal(signRay.intersectObject(casing).length,0,s.id+' casing obscures hatch sign');
 const skin=hull.getObjectByName('V2_shuttle_skin'),glass=hull.getObjectByName('V2_shuttle_port_glass');
 const lining=new T.Mesh(fitoutGeometry({part:'shuttle_side_wall',size:[21.36,2.804,.12]}),new T.MeshBasicMaterial());
 for(const side of [-1,1]){
  const origin=new T.Vector3(-6,1.86,4.2*side),inward=new T.Vector3(0,0,-side);
  const ray=new T.Raycaster(hull.localToWorld(origin.clone()),inward.clone().transformDirection(hull.matrixWorld),0,1);
  assert.equal(ray.intersectObject(skin).length,0,s.id+' blind hull port');
  assert(ray.intersectObject(glass).length,s.id+' missing port glazing');
  ray.set(new T.Vector3(origin.x,.332,side),inward);assert.equal(ray.intersectObject(lining).length,0,s.id+' blind lining port');
  const outside=hull.localToWorld(new T.Vector3(-11.4,3.028,side*3.748)),fore=new T.Vector3(1,0,0).transformDirection(hull.matrixWorld);
  const seam=new T.Raycaster(outside,fore,0,.6);
  assert(seam.intersectObject(hull.getObjectByName('V2_shuttle_shoulder')).length,s.id+' cabin ceiling clips shoulder');
 }
 const n=[door.sin,door.cos],p=new T.Vector3(),put=z=>p.set(door.x+z*n[0],door.y,door.z+z*n[1]),
  tick=(z,n)=>{put(z);for(let i=0;i<n;i++)hatches.update(1/60,p);};
 assert.equal(door.leaves.length,2);
 for(const side of [-1,1]){
  tick(side*4.4,110);assert.equal(door.open,0,s.id+' closes away from hatch');
  tick(side*1.9,35);assert.equal(door.open,1,s.id+' opens from either side');
  door.root.updateWorldMatrix(true,true);
  assert(new T.Box3().setFromObject(door.root,true).max.y<s.y+SHOULDER_HEIGHT,s.id+' open leaves clip shoulder');
  tick(0,110);assert.equal(door.open,1,s.id+' stays open at threshold');
 }
 tick(-4.4,110);assert.equal(door.open,0,s.id+' closes after departure');
 checkDoors(root,[{id:door.id,center:[door.x,door.y,door.z],width:HALF*2,outward:n}],s.id);
}
console.log(JSON.stringify({status:'PASS',rooms,decks,corners,sectionCorners,rays,doorPaths,shuttles,hatches:craftDoors.length,jambJoins,seatsPerShuttle:100,concaveAndReversed:true}));
