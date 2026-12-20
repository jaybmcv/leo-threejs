// Exercise just the room generator and the desktop replacement, including
// the range ownership used by the prepared walk. No renderer or full build.
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import * as T from 'three';
import {SHIP_AREAS,createShipArea} from '../src/areas.js';
import {BODY,Colliders} from '../src/walk/collision.js';
import {findRestSpots,solidSpots,spotIndex} from '../src/walk/rest.js';
import {FollowCamera} from '../src/walk/camera.js';
import {albumKit} from '../src/walk/album-kit.js';
import {fitDiningGallery} from '../src/walk/dining-gallery.js';
import {grandDining} from '../src/walk/ship-grand-dining.js';

const id='d16-dining-7',room=createShipArea(SHIP_AREAS.find(a=>a.id===id));
const spots=findRestSpots(room.root);
const group=new T.Group();
room.fit.traverse(o=>{
 if(!o.isMesh||!['Seat','Back','Shared_table','Service_counter'].includes(o.name))return;
 const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
 g.userData.preparedRanges=[{owner:{room:id},name:o.name,start:0,count:(g.index?.count??g.attributes.position.count)/3}];
 group.add(new T.Mesh(g,o.material));
});
const stats={},contacts=[],mat=new T.MeshBasicMaterial({side:T.DoubleSide});
grandDining({bands:new Map([[15,group]]),stats,contacts,omit:new Set(),mat,canvasFactory:()=>createCanvas(1,1)});
assert.deepEqual(stats.grandDining,{tables:22,chairs:88,pendants:66});
assert.equal(spots.length,88);
const seatMeshes=['chairs','carry'].map(kind=>group.getObjectByName('Ship_grand_dining_'+kind));
const pose=new T.Matrix4(),dir=new T.Vector3(),eye=new T.Vector3();
const matched=new Set();
for(const mesh of seatMeshes){
 assert.ok(mesh?.isInstancedMesh);
 mesh.geometry.computeBoundingBox();
 for(let j=0;j<mesh.count;j++){
  mesh.getMatrixAt(j,pose);
  dir.set(0,0,-1).transformDirection(pose);
  eye.set(0,.54,0).applyMatrix4(pose);
  const seat=spots.find(s=>s.point.distanceTo(eye)<.002);
  assert.ok(seat&&seat.facing.dot(dir)>.999&&seat.room===id,'Expected a seat under the sitter at '+eye.toArray());
  assert.ok(!matched.has(seat),'Repeated seat');
  matched.add(seat);
  for(const [x,z] of [[20,33.14972],[18,48.14972],[40,48.14972],[40,53.14972]]){
   if(Math.hypot(x-eye.x,z-eye.z)<.002){
    assert.equal(mesh.name,'Ship_grand_dining_chairs','A pocket would come through a coat here');
   }
  }
  // Verify the pad, not just its origin. Allow the few millimetres of
  // loft in the uncompressed cushion above the rest point.
  const ray=new T.Raycaster(eye.clone().add(new T.Vector3(0,.1,0)),new T.Vector3(0,-1,0),0,.13);
  const pad=ray.intersectObject(mesh,false)[0];
  assert.ok(pad?.instanceId===j&&Math.abs(pad.point.y-eye.y)<.028);
 }
}
assert.equal(matched.size,spots.length);
// Sample the occupied section of a moving tail under the two backs.
// Axes are local to each chair, with +Z pointing through its back.
for(const mesh of seatMeshes){
 const back=new T.Mesh(mesh.geometry,mat);
 for(const x of [-.127,-.086,0,.086,.127])for(const y of [.696,.761,.826,.872]){
  const ray=new T.Raycaster(new T.Vector3(x,y,.65),new T.Vector3(0,0,-1),0,.45);
  assert.equal(ray.intersectObject(back,false).length,0,mesh.name+' tail contact at '+x+', '+y);
 }
}
// Positive and negative control for the carry handle.
const grip=new T.Mesh(seatMeshes[1].geometry,mat);
function hit(x,y){
 const ray=new T.Raycaster(new T.Vector3(x,y,.51),new T.Vector3(0,0,-1),0,.35);
 return ray.intersectObject(grip,false).length;
}
for(const x of [-.091,0,.091]){
 assert.equal(hit(x,1.027),0,'The grip should be cut through');
 assert.ok(hit(x,.975)&&hit(x,1.079),'The grip must be bound on both edges');
}
console.log('Dining seating, back directions, cushions and open grips pass',stats.grandDining);

// The old places are a contract, including the way the sitter faces.
for(const x of [8,19,30,41])for(const z of [34,39,49,54])for(const u of [-1,1])for(const v of [-1,1]){
 const p=new T.Vector3(x+u,20.84,z+.39972+v*1.25);
 const s=spots.find(q=>q.point.distanceTo(p)<.002);
 assert(s&&s.facing.z*-v>.999,'Moved an original table setting '+p.toArray());
}
assert.equal(group.getObjectByName('Ship_grand_dining_trestle').count,4);
assert.equal(group.getObjectByName('Ship_grand_dining_table').count,18);
const stage=new Colliders(),count={};
stage.addStatic(room.fit,o=>{
 if(!/^(Table_leaf|Shared_table|Table_leg|Seat|Back|Bay_screen|Service_counter|Countertop|Meal_service_station)$/.test(o.name))return false;
 count[o.name]=(count[o.name]||0)+1;
 return true;
});
stage.commit();
assert.equal(solidSpots(spots,stage).length,88,'Every place needs a solid seat');
assert.equal(count.Bay_screen,8);
assert.equal(count.Table_leaf,3);
const clear=(x,z)=>{
 const foot=new T.Vector3(x,20.31+BODY.radius,z),head=foot.clone().setY(20.3+BODY.height-BODY.radius);
 return !stage.overlaps(new T.Line3(foot,head),BODY.radius);
};
for(const [x,z,u,v] of [[25,27.5,25,58.34],[4.4,43,4.4,66.86],[45.91,43,45.91,66.86],
 [4.4,44.2,45.91,44.2],[4.4,61.37,45.91,61.37],[4.4,66.86,45.91,66.86]]){
 for(let i=0;i<=500;i++)assert.ok(clear(x+(u-x)*i/500,z+(v-z)*i/500),'Blocked lane '+[x,z,u,v]+' at '+i);
}
const chairs=spotIndex(spots);
let added=0;
for(const {point:p} of spots){
 if(!(p.z>62||p.x>10&&p.x<17&&p.z>47&&p.z<52))continue;
 const side=Math.sign(p.z-(p.z>62?64.19972:49.39972)),a=p.clone().setY(20.31);
 a.z+=side*1.07;
 assert(clear(a.x,a.z),'No access to chair from '+a.toArray());
 const pick=chairs.pick(a,new T.Vector3(0,0,-side));
 assert.ok(pick&&pick.point.distanceTo(p)<.002,'Cannot sit from '+a.toArray());
 added++;
}
assert.equal(added,24);
console.log('64 old places retained, 24 new places reachable, six routes clear.');

// The two extra lights at the joined table and four at the glass
// each have three pendants. Sample the actual meshes and head stops.
const lens=new FollowCamera(new T.PerspectiveCamera(),stage).furniture;
const kit=albumKit(20.3,new T.Texture());
fitDiningGallery(kit,stage,lens,{center:[25,20.3,44.39972],y:20.3},i=>[i,0,120,120]);
const art=kit.finish(),screens=lens.rows.flatMap(q=>q.items);
assert.equal(screens.length,8);
for(const [name,expected] of [['Dining_hood',18],['Dining_yoke',6]]){
 const hits=stage.groups.filter(q=>q.name==='album-'+name).flatMap(q=>q.items);
 assert.equal(hits.length,expected);
 for(const {box} of hits){
  const centre=box.getCenter(new T.Vector3());
  assert(box.min.y>=20.3+BODY.height+.2);
  const cast=new T.Raycaster(centre.setY(22.48),new T.Vector3(0,1,0),0,1.31);
  assert(cast.intersectObject(art,false).some(h=>h.point.y>=box.min.y-.03&&h.point.y<=box.max.y+.03),
   'Hanging stop lacks a fitting at '+centre.toArray());
 }
}
// At a low eye, a table apron can hide half the digits. Probe the
// lettering across the width of each front plate and through the
// next folded interval of the claret strip.
for(const x of [11+2/3,15+1/3])for(const h of [.589,.64,.704])for(const dx of [-.08,.04]){
 const ray=new T.Raycaster(new T.Vector3(x+dx,20.3+h,49.39972-1.1),new T.Vector3(0,0,1),0,.4);
 const first=ray.intersectObjects([art,group.getObjectByName('Ship_grand_dining_trestle')],false)[0];
 assert(first?.object===art&&Math.abs(first.point.z-(49.39972-.9025))<.001,'Number inside the apron');
}
for(const panel of screens){
 const p=panel.getCenter(new T.Vector3());
 assert(!clear(p.x+.26,p.z),'The slot camera guard should have a matching wall');
 const ray=new T.Raycaster(p.clone().add(new T.Vector3(0,0,-2)),new T.Vector3(0,0,1),0,.42);
 assert.ok(ray.intersectObject(art,false).length,'Empty screen at '+p.toArray());
}
console.log('All eight partitions, six yokes and eighteen pendants fit.');
