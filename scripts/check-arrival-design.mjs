import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import * as T from 'three';
import {createCanvas,ImageData,loadImage} from '@napi-rs/canvas';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {finishArrivalDesign,arrivalEnvelopeMaterial} from '../src/v2/arrival-design.js';
import {polygonGeometry} from '../src/v2/geometry.js';
import {opals} from '../src/walk/terminal-light.js';

installWalkCanvas(createCanvas);
const root=new T.Group(),inside=new T.Group();root.add(inside);
const hall=new T.Group();hall.name='Area_d02-arrival-1';inside.add(hall);
const shell=new T.Group();shell.name='V2_shell_d02-arrival-1';inside.add(shell);
const shared=new T.MeshStandardMaterial({name:'V2_lining',color:0xabcdef});
for(const name of ['V2_room_floor','V2_room_ceiling','V2_wall']){const o=new T.Mesh(new T.BoxGeometry(1,1,1),shared);o.name=name;shell.add(o);}
for(const [name,mat]of [['Atrium_curved_seat','Atrium_cream'],['Atrium_curved_back','Atrium_sage'],['Atrium_seat_base','Atrium_wood'],['Atrium_ceiling_seam','Atrium_ceiling_slat']]){const o=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({name:mat}));o.name=name;hall.add(o);}
hall.children.at(-1).material.side=T.DoubleSide;
const lounge=new T.Mesh(new T.BoxGeometry(),shared),exterior=new T.Mesh(new T.BoxGeometry(),shared);inside.add(lounge);root.add(exterior);
const assembly=new T.Group();assembly.name='Arrival_garden_atrium';hall.add(assembly);
const retiredNames=['Atrium_cat_shelf','Atrium_shelf_bracket','Atrium_cat_cubby','Atrium_cubby_hole_inlay'];
const retainedNames=['Cat_tree_platform','Cat_tree_bridge','Atrium_pot','Atrium_side_table','Atrium_welcome_sign'];
const named=(owner,name)=>{const m=new T.Mesh(new T.BoxGeometry(),shared);m.name=name;owner.add(m);return m;};
for(const name of [...retiredNames,...retainedNames])named(assembly,name);
const outsideShelf=named(lounge,'Atrium_cat_shelf');
const before=hall.children.filter(o=>o.isMesh).map(o=>({o,g:o.geometry,p:Array.from(o.geometry.attributes.position.array)}));
const report=finishArrivalDesign({root,inside});
for(const name of retiredNames)assert.equal(hall.getObjectByName(name),undefined,'Legacy wall fitting remains in the refitted hall: '+name);
for(const name of retainedNames)assert.equal(assembly.getObjectByName(name)?.parent,assembly,'Removed neighboring furnishing: '+name);
assert.equal(outsideShelf.parent,lounge,'Removal must be local to the refitted hall');
console.log('PASS no wall shelves, brackets, cubbies or inlays in the refitted hall. Tree platforms, bridge, pots, tables and sign remain.');
assert.equal(report.materials,6);
assert.equal(shared.color.getHex(),0xabcdef);assert.equal(lounge.material,shared);assert.equal(exterior.material,shared);
assert.equal(hall.getObjectByName('Atrium_ceiling_seam').visible,false);
assert.equal(hall.getObjectByName('Atrium_seat_base').material.name,'Arrival_Retro_warm_porcelain');
for(const {o,g,p}of before){assert.equal(o.geometry,g);assert.deepEqual(Array.from(o.geometry.attributes.position.array),p);}
assert.equal(finishArrivalDesign({root,inside}),null);
console.log('PASS Arrival material isolation, original seat geometry and idempotence');

// The same slab geometry factory used by the room build, with indexed faces
// and ownership attributes, verifies the pre-batch finish cannot move surfaces.
const envelope=polygonGeometry([[-141,-80],[-89,-80],[-89,-70],[-141,-70]],[],-35.7,.14);
envelope.setIndex(Array.from({length:envelope.attributes.position.count},(_,i)=>i));
envelope.setAttribute('_leo_owner',new T.Uint16BufferAttribute(new Uint16Array(envelope.attributes.position.count).fill(2),1));
envelope.setAttribute('_leo_finish',new T.Uint16BufferAttribute(new Uint16Array(envelope.attributes.position.count).fill(1),1));
envelope.userData.finishParts=[{start:0,count:envelope.attributes.position.count,name:'V2_hull_room_floor',room:'d02-arrival-1'}];
const original=new T.MeshStandardMaterial({name:'Unchanged_shared_lining',color:0xdce1db,side:T.DoubleSide});
const attributes=Object.fromEntries(Object.entries(envelope.attributes).map(([k,a])=>[k,{reference:a,array:Array.from(a.array)}])),index=envelope.index,indices=Array.from(index.array),metadata=JSON.stringify(envelope.userData);
for(const room of ['commons-1','observation-lounge','d02-arrival-6','exterior']){
 assert.equal(arrivalEnvelopeMaterial(room,'floor',envelope,original),original);
 assert.equal(envelope.attributes.uv,undefined);
}
for(const kind of ['glass_collision','exterior'])assert.equal(arrivalEnvelopeMaterial('d02-arrival-1',kind,envelope,original),original);
assert.equal(arrivalEnvelopeMaterial('d02-arrival-1','window_reveal',envelope,original).color.getHex(),0x5a4d41);
const floorFinish=arrivalEnvelopeMaterial('d02-arrival-1','floor',envelope,original);
assert.equal(floorFinish.name,'Arrival_Retro_deck_plates_side_2');assert.equal(floorFinish.side,T.DoubleSide);assert.equal(floorFinish.map,null);
assert.equal(arrivalEnvelopeMaterial('d02-arrival-1','floor',envelope,original),floorFinish,'Repeated owners reuse material and texture');
for(const [name,{reference,array}]of Object.entries(attributes)){assert.equal(envelope.attributes[name],reference);assert.deepEqual(Array.from(reference.array),array);}
assert.equal(envelope.index,index);assert.deepEqual(Array.from(index.array),indices);assert.equal(JSON.stringify(envelope.userData),metadata);
for(let i=0;i<envelope.attributes.position.count;i++){
 assert.equal(envelope.attributes.uv.getX(i),Math.fround((envelope.attributes.position.getX(i)+141)/3.30));
 assert.equal(envelope.attributes.uv.getY(i),Math.fround((envelope.attributes.position.getZ(i)+69.5175106)/2.75));
}
assert.equal(original.color.getHex(),0xdce1db);assert.equal(original.map,null);
const roofFinish=arrivalEnvelopeMaterial('d02-arrival-1','ceiling',envelope,original);
assert.equal(roofFinish.map,null);
assert.equal(arrivalEnvelopeMaterial('d02-arrival-1','hull_wall',envelope,original).color.getHex(),0xf0e7d5);
console.log('PASS pre-batch exact-owner material/UV isolation; indexed slab positions, normals, indices, ownership and metadata unchanged');

if(!existsSync('output/leo-interior-v02/layout.json')){
 console.log('SKIP frame-based lighting check: build the v2 layout first');
}else{
 const {default:layout}=await import('../src/plan/selected-layout.js');
 const {buildRoomShell}=await import('../src/v2/room-shell.js');
 const {roomPatchOwner}=await import('../src/v2/room-owner.js');
 const {chartPoint,worldPoint}=await import('../src/plan/hull-skin-v2.js');
 const {patchDepth}=await import('../src/v2/patch-sampler.js');
 const {Colliders,solid}=await import('../src/walk/collision.js');
 const {Colliders:AuthoringColliders}=await import('../src/walk/collision.authoring.js');
 const {colliderDigest}=await import('../src/v2/atrium-pvs-key.js');
 const {groundMesh}=await import('../src/v2/ground.js');
 const {PreparedWriter}=await import('../src/v2/prepared-codec.js');
 const {createFinishKit}=await import('../src/v2/finish-kit.js');
 const {bakeForWalking}=await import('../src/walk/render-bake.js');
 const {cutChartMany}=await import('../src/v2/chart-cut.js');
 const {arrivalWindowVisualCuts,clearArrivalFacadeVisual}=await import('../src/v2/arrival-glazing-visuals.js');
 const {mergeGeometries}=await import('three/addons/utils/BufferGeometryUtils.js');
 const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');
 const {ATRIUM}=await import('../src/walk/arrival-atrium.js');
 const {toWorld,v1Frame}=await import('../src/plan/rooms.js');
 const room=layout.rooms.find(r=>r.id==='d02-arrival-1');
 const facade=layout.hullPrototypes.prototypes.find(p=>p.ownerId===room.id&&p.kind==='room');
 const nativeRoot=new T.Group(),nativeInside=new T.Group(),nativeHall=new T.Group(),structure=new T.Group();
 nativeRoot.add(nativeInside);nativeInside.add(nativeHall,structure);
 nativeHall.name='Area_'+room.id;nativeHall.position.fromArray(v1Frame(room.id).origin);
 const mockAtrium=(name,geometry)=>{
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial());
  mesh.name=name;nativeHall.add(mesh);return mesh;
 };
 const {a,b,margin,x:cx}=ATRIUM;
 const outer=[[-a-margin,-b-margin],[a+margin,-b-margin],[a+margin,b+margin],[-a-margin,b+margin]];
 const oldShape=new T.Shape(outer.map(([x,z])=>new T.Vector2(x,z)));
 oldShape.holes.push(new T.Path(Array.from({length:96},(_,i)=>{
  const t=i*Math.PI/48;
  return new T.Vector2(a*Math.cos(t),b*Math.sin(t));
 })));
 const oldCollar=mockAtrium('Atrium_ceiling',new T.ShapeGeometry(oldShape).rotateX(Math.PI/2).translate(cx,3.30,0));
 mockAtrium('Atrium_rim',new T.CylinderGeometry(1,1,.70,96,1,true).scale(ATRIUM.a,1,ATRIUM.b).translate(ATRIUM.x,3.65,0));
 const nativeShip={root:nativeRoot,inside:nativeInside,cutaway:new Set()};
 buildRoomShell(nativeShip,room,structure);
 const shell=nativeInside.getObjectByName('V2_shell_'+room.id),baseCeiling=shell.getObjectByName('V2_room_ceiling');
 const originalCeiling=baseCeiling.geometry,originalCollar=oldCollar.geometry;
 const neighbor=layout.rooms.find(r=>r.id==='d02-arrival-6');
 buildRoomShell(nativeShip,neighbor,structure);
 const otherGlass=nativeInside.getObjectByName('V2_shell_'+neighbor.id).children.filter(o=>o.material?.name==='V2_smart_glass');
 assert.ok(otherGlass.length);
 nativeRoot.updateMatrixWorld(true);
 assert.ok(nativeHall.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(...room.frame.origin))<1e-6);
 const collisionSnapshot=(mesh,CollisionType,ray)=>{
  const colliders=new CollisionType();
  assert.ok(colliders.addStatic(mesh)>0);
  colliders.commit();
  const writer=new PreparedWriter();
  return {
   triangleCount:colliders.triangles,
   digest:colliderDigest(colliders),
   sightDistance:colliders.raycastSight(ray,1)?.distance,
   physicalDistance:colliders.raycast(ray,1)?.distance,
   flags:[...colliders.bands.values()].flatMap(band=>{
    const encoded=writer.bvh(band.bvh);
    assert.ok(encoded.windowFlags!==null);
    assert.equal(writer.arrays[encoded.windowFlags],band.windowFlags);
    return Array.from(band.windowFlags);
   }),
  };
 };
 const [roomX,roomY,roomZ]=room.frame.origin,up=new T.Vector3(0,1,0);
 const ceilingWitnesses=[
  [baseCeiling,new T.Ray(new T.Vector3(roomX-18,roomY+3.0,roomZ),up)],
  [oldCollar,new T.Ray(new T.Vector3(roomX+cx+8,roomY+3.0,roomZ+3),up)],
 ];
 const ceilingCollision=ceilingWitnesses.map(([mesh,ray])=>collisionSnapshot(mesh,Colliders,ray));
 for(const record of ceilingCollision){
  assert.ok(record.flags.length&&record.flags.every(flag=>flag===0));
  assert.equal(record.sightDistance,record.physicalDistance);
  assert.ok(Number.isFinite(record.sightDistance));
 }
 const probeWall=new T.Ray(new T.Vector3(roomX+25.55,roomY+1.613,roomZ+3.14),new T.Vector3(1,0,0));
 const originalHallCollision=collisionSnapshot(shell,Colliders,probeWall);
 assert.ok(originalHallCollision.physicalDistance&&!originalHallCollision.sightDistance);
 const fit=finishArrivalDesign(nativeShip,layout);nativeRoot.updateMatrixWorld(true);
 assert.equal(fit.windows.count,15);assert.ok(fit.ceiling.ribs>=5);assert.ok(fit.ceiling.covers===4 && fit.ceiling.covers===fit.ceiling.kit.bays.filter(b=>b.feature==='cover').length);
 assert.equal(fit.windows.panels,31);assert.ok(fit.ceiling.kit.fixtures.length>=8);
 const lenses=fit.ceiling.kit.bays.filter(b=>b.feature==='opal');
 assert.equal(lenses.length,opals.length);
 for(const [i,j,helm] of opals){
  const x=roomX-26+(i+.5)*4.285,z=roomZ-1.9+4.65*j;
  assert.ok(lenses.some(b=>Math.hypot(x-b.center[0],z-b.center[1])<.004&&!!helm===(b.size==='helm')),'Arrival light offset at '+[i,j]);
 }
 assert.ok(fit.glassTriangles>0);
 assert.equal(baseCeiling.geometry,originalCeiling);assert.equal(oldCollar.geometry,originalCollar);
 assert.ok(!baseCeiling.visible&&solid(baseCeiling));assert.ok(!oldCollar.visible&&solid(oldCollar));
 for(const [i,[mesh,ray]] of ceilingWitnesses.entries()){
  assert.ok(!groundMesh(mesh),mesh.name+' is overhead and must remain outside the ground bake');
  for(const CollisionType of [Colliders,AuthoringColliders]){
   const result=collisionSnapshot(mesh,CollisionType,ray);
   const before=ceilingCollision[i];
   assert.equal(result.triangleCount,before.triangleCount,mesh.name+' collision count changed');
   assert.equal(result.physicalDistance,before.physicalDistance,mesh.name+' physical ray result changed');
   assert.equal(result.sightDistance,before.sightDistance,mesh.name+' lost its opaque sight classification');
   assert.deepEqual(result.flags,before.flags,mesh.name+' prepared flags changed');
   assert.equal(result.digest,before.digest,mesh.name+' changed the atrium PVS collider key');
  }
 }
 console.log('PASS both hidden ceiling sources keep their sight rays, prepared flags and atrium PVS collider keys');
 const panes=shell.children.filter(o=>o.name==='V2_glass_wall'&&o.material?.name==='Arrival_Liner_clear_glass');
 assert.ok(panes.length&&panes.every(o=>o.material.transparent&&o.material.opacity<.23&&!o.visible&&solid(o)));
 assert.ok(otherGlass.every(o=>o.material.name==='V2_smart_glass'&&o.material.opacity===.23));
 const opticalPane=shell.getObjectByName('Arrival_Liner_single_glazing');
 assert.ok(opticalPane.material.forceSinglePass);
 assert.deepEqual(collisionSnapshot(shell,Colliders,probeWall),originalHallCollision);
 for(const side of [-1,1]){
  const ray=new T.Raycaster(probeWall.origin.clone().setX(roomX+26+side*.45),new T.Vector3(-side,0,0),0,.9);
  const hits=ray.intersectObject(opticalPane,false);
  assert.equal(hits.length,1);
  assert.ok(Math.abs(hits[0].distance-.45)<.0001);
 }
 console.log('PASS single centered glass surface from both sides with original hall static and sight collision');
 const collar=nativeHall.getObjectByName('Arrival_Liner_garden_ceiling_return');
 const windows=shell.getObjectByName('Arrival_Liner_window_fittings');
 const partitions=shell.getObjectByName('Arrival_Liner_partition_fittings');
 const roof=shell.getObjectByName('Arrival_Liner_ceiling_skin');
 const roofFittings=shell.getObjectByName('Arrival_Liner_ceiling_fittings');
 const panels=shell.getObjectByName('Arrival_Liner_window_panel_fittings');
 const diffusers=shell.getObjectByName('Arrival_Liner_ceiling_diffusers');
 assert.equal(panels.material,roof.material,'Headers and ceiling must share the bridge coating');
 const panelUV=panels.geometry.attributes.uv,headerTiles=new Set();
 for(let i=0;i<panelUV.count;i++)headerTiles.add(Math.floor(panelUV.getY(i)*4)*4+Math.floor(panelUV.getX(i)*4));
 for(const t of [5,6,8,15])assert.ok(headerTiles.has(t),'Bridge header tile '+t+' missing');
 let count=0;
 for(const mesh of [shell.getObjectByName('Arrival_Liner_lower_panel_fittings'),collar,windows,partitions,roof,roofFittings,panels,diffusers,opticalPane]){
  assert.equal(roomPatchOwner(mesh),room.id+(mesh===collar?'|source':'|shell'));
  assert.ok(!solid(mesh));
  count+=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3;
 }
 console.log('Kit triangle counts',count,fit.ceiling.kit.roofTriangles,fit.ceiling.kit.ribTriangles,fit.ceiling.kit.diffuserTriangles,fit.ceiling.kit.deckTriangles);
 assert.ok(count-fit.ceiling.kit.roofTriangles-fit.ceiling.kit.ribTriangles-fit.ceiling.kit.diffuserTriangles<18000,'Existing joinery budget');
 const hit=(o,origin,dir,far)=>new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...dir),0,far)
  .intersectObject(o,false)[0];
 const {position,normal,color}=partitions.geometry.attributes;
 // Project a walking-height slice of the actual welcome-wall mesh onto its
 // centre plane. Daylight between twin face strips is invisible head-on.
 const wallX=roomX+26,ySlice=roomY+1.613;
 function silhouette(slope){
  const segments=[];
  for(let i=0;i<position.count;i+=3){
   const p=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(position,i+k).applyMatrix4(partitions.matrixWorld));
   if(p.some(v=>Math.abs(v.x-wallX)>.20))continue;
   const z=[];
   for(let k=0;k<3;k++){
    const a=p[k],b=p[(k+1)%3];
    if((a.y>ySlice)===(b.y>ySlice))continue;
    const v=a.clone().lerp(b,(ySlice-a.y)/(b.y-a.y));
    z.push(v.z-(v.x-wallX)*slope);
   }
   if(z.length===2)segments.push(z.sort((a,b)=>a-b));
  }
  const bands=[];
  for(const [a,b] of segments.sort((a,b)=>a[0]-b[0])){
   if(bands.length&&a<=bands.at(-1)[1]+.0001)bands.at(-1)[1]=Math.max(bands.at(-1)[1],b);
   else bands.push([a,b]);
  }
  return bands;
 }
 const stations=silhouette(0).map(([a,b])=>(a+b)/2).filter(z=>Math.abs(z-roomZ)<10);
 assert.ok(stations.length>=3,'Missing central welcome-wall uprights');
 for(const slope of [-2,2]){
  const bands=silhouette(slope);
  for(const z of stations){
   const crossing=bands.filter(([a,b])=>a<z+.50&&b>z-.50);
   assert.equal(crossing.length,1,'Split frame at welcome-wall station '+z+' at oblique slope '+slope);
   assert.ok(crossing[0][0]<z&&crossing[0][1]>z);
  }
 }
 // Hit both broad faces and both narrow returns, without crossing daylight.
 for(const z of stations){
  for(const side of [-1,1]){
   const face=hit(partitions,[wallX+side*.40,ySlice,z],[-side,0,0],.41);
   assert.ok(face&&Math.abs(face.point.x-wallX)<=.036,'Mullion face stands away from central glazing');
   for(const offset of [-.018,0,.018]){
    const flank=hit(partitions,[wallX+offset,ySlice,z+side*.30],[0,0,-side],.31);
    assert.ok(flank&&Math.abs(flank.point.z-z)<.065,'Open mullion side');
   }
  }
 }
 console.log('PASS one uninterrupted bevelled mullion at',stations.length,'welcome-wall stations, both oblique directions and both returns');
 const markColor=new T.Color(0xf7f0df).toArray().map(Math.fround);
 const markWitnesses=new Map();
 for(let i=0;i<position.count;i+=3){
  if(!markColor.every((c,j)=>color.getComponent(i,j)===c)||Math.abs(normal.getZ(i))<.999)continue;
  const point=new T.Vector3().fromBufferAttribute(position,i)
   .add(new T.Vector3().fromBufferAttribute(position,i+1))
   .add(new T.Vector3().fromBufferAttribute(position,i+2)).divideScalar(3).applyMatrix4(partitions.matrixWorld);
  if(Math.abs(point.z-roomZ-room.depth/2)>.10)continue;
  const side=Math.sign(normal.getZ(i));
  markWitnesses.set(side,point);
 }
 for(const side of [-1,1]){
  const point=markWitnesses.get(side);
  assert.ok(point,'The inboard glazing lacks marks facing '+(side<0?'the hall':'the corridor'));
  const witness=hit(partitions,[point.x,point.y,point.z+side*.30],[0,0,-side],.35);
  assert.ok(witness&&Math.abs(witness.distance-.30)<.0001&&Math.sign(witness.face.normal.z)===side,
   'The visibility mark must draw from its side of the glazing');
 }
 console.log('PASS inboard glazing visibility marks face the hall and corridor');
 const v=facade.chart.v;
 let rays=0;
 for(const [a,b,lo,hi]of facade.openings){
  for(const u of [a+.008,(a+b)/2,b-.008])for(const y of [lo+.008,(lo+hi)/2,hi-.008]){
   const depth=patchDepth(facade.inner,u,y);
   assert.ok(!hit(windows,worldPoint(facade.chart,[u,y,depth-.4]),v,.8),'Window casing enters the aperture at '+u+', '+y);
   assert.ok(![panels,shell.getObjectByName('Arrival_Liner_lower_panel_fittings')].some(o=>hit(o,worldPoint(facade.chart,[u,y,depth-.4]),v,.8)),'Recessed cassettes enter the aperture at '+u+', '+y);
   rays++;
  }
  const u=(a+b)/2,y=lo-.144,depth=patchDepth(facade.inner,u,y);
  const sill=hit(windows,worldPoint(facade.chart,[u,y,depth-.4]),v,.4);
  assert.ok(sill&&chartPoint(facade.chart,sill.point.toArray())[2]<depth-.08);
  for(const height of [.165,2.99]){
   const v0=patchDepth(facade.inner,u,height);
   const inset=hit(height<lo? shell.getObjectByName('Arrival_Liner_lower_panel_fittings'):panels,worldPoint(facade.chart,[u,height,v0-.45]),v,.45);
   assert.ok(inset&&chartPoint(facade.chart,inset.point.toArray())[2]<v0-.025);
  }
 }
 const applyClip=(guards)=>{
  const group=new T.Group(),[u0,u1,lo]=facade.openings[7],u=(u0+u1)/2;
  const other=facade.rect[1]+1.6,y=guards?lo+.37:lo+.19,depth=patchDepth(facade.inner,u,y)-.40;
  const fixtureBox=u=>new T.BoxGeometry(.80,.15,.065).translate(...worldPoint(facade.chart,[u,y,depth]));
  const g=mergeGeometries([fixtureBox(u),fixtureBox(other)]);
  const mat=new T.MeshStandardMaterial({transparent:guards,opacity:guards?.23:1,side:T.DoubleSide});
  const main=new T.Mesh(g,mat);main.name=guards?'V2_guard_glass':'V2_lower_hull_wall_return';
  group.add(main);
  const rayAt=u=>new T.Ray(new T.Vector3(...worldPoint(facade.chart,[u,y,depth-.4])),new T.Vector3(...v));
  const witness=rayAt(u),baseline=collisionSnapshot(group,Colliders,witness);
  const bytes=g.attributes.position.array.slice();
  assert.ok(clearArrivalFacadeVisual(main,arrivalWindowVisualCuts(layout,guards),cutChartMany)>0);
  assert.equal(main.geometry,g);assert.deepEqual(g.attributes.position.array,bytes);
  assert.ok(!main.visible&&solid(main));
  assert.deepEqual(collisionSnapshot(group,Colliders,witness),baseline);
  group.updateMatrixWorld(true);
  const display=group.children.find(o=>o.visible);
  assert.ok(display&&display.userData.noCollide);
  assert.ok(!hit(display,witness.origin.toArray(),v,1),'Arrival aperture obstruction remained visible');
  assert.ok(hit(display,rayAt(other).origin.toArray(),v,1),'Neighbor detail was clipped');
 };
 applyClip(false);applyClip(true);
 const knee=arrivalWindowVisualCuts(layout)[0].rect;assert.deepEqual(knee.slice(0,2),facade.rect.slice(0,2));assert.ok(knee[2]<=0&&knee[3]>.80);
 const wood=shell.getObjectByName('Arrival_Liner_parquet');assert.ok(wood?.userData.noCollide&&wood.material===roof.material);assert.ok(wood.geometry.attributes.normal.getY(0)>.99);const woodUV=wood.geometry.attributes.uv;for(let i=0;i<woodUV.count;i++){assert.equal(Math.floor(woodUV.getX(i)*4),2);assert.equal(Math.floor(woodUV.getY(i)*4),0);}
 const generic=new T.Group(),kit=createFinishKit(generic);
 const wall={deck:room.deck,a:[0,0],b:[4,0],y:room.y,opaque:false};
 kit.wall({...wall,owner:room.id});
 assert.equal(kit.stats.walls,0);
 kit.wall({...wall,owner:neighbor.id});
 assert.equal(kit.stats.walls,1);
 kit.finish();
 assert.ok(generic.children.length&&generic.children.every(o=>o.userData.roomOwners.includes(neighbor.id)));
 console.log('PASS hull knee and guard visual clearances, adjacent retained faces, generic wall owner isolation, and collision identity');
 const [x,y,z]=room.door.center,[dx,dz]=room.door.outward;
 for(const t of [-room.door.width/2+.012,0,room.door.width/2-.012])for(const h of [.045,1.2,2.48]){
  for(const side of [-1,1])assert.ok(!hit(partitions,[x+side*dx*.6-t*dz,y+h,z+side*dz*.6+t*dx],[-side*dx,0,-side*dz],1.2),'Trim enters the doorway at '+t+', '+h);
 }
 const [hx,hy,hz]=room.frame.origin;
 for(const theta of Array.from({length:16},(_,k)=>k*Math.PI/8)){
  const px=hx+ATRIUM.x+Math.cos(theta)*(ATRIUM.a-.03),pz=hz+Math.sin(theta)*(ATRIUM.b-.03);
  for(const mesh of [collar,roof,roofFittings])assert.ok(!hit(mesh,[px,hy+2.8,pz],[0,1,0],.75),mesh.name+' enters the oval');
 }

 {const kit=fit.ceiling.kit;assert.equal(kit.fixtures.length,kit.bays.filter(b=>b.feature==='opal').length);
 for(const {at:[x,y,z],width,depth,recess} of kit.fixtures){
  const host=kit.bays.find(b=>b.feature==='opal'&&x>=b.extent[0]&&x<=b.extent[2]&&z>=b.extent[1]&&z<=b.extent[3]);
  assert.ok(host);const [a,b,A,B]=host.extent;
  assert.ok(Math.abs(x-host.center[0])<1e-6&&Math.abs(z-host.center[1])<1e-6);
  assert.ok(width===1.9&&depth===.40||width===3.47&&depth===1.29);assert.equal(recess,.046);
  const origin=[x,y-.22,z],lens=hit(diffusers,origin,[0,1,0],.32);
  assert.ok(lens&&Math.abs(lens.point.y-y-.046)<.0001);
  assert.ok(!hit(roof,origin,[0,1,0],.32)&&!hit(roofFittings,origin,[0,1,0],.32));
 }
 for(const rib of kit.ribs){
  assert.equal(rib.width,.286);assert.equal(rib.drop,.067);
  const y=kit.fixtures[0].at[1],z=(rib.working0+rib.working1)*.5,h=hit(roofFittings,[rib.x,y-.30,z],[0,1,0],.4);
  assert.ok(h&&Math.abs(h.point.y-(y-.067))<.0001);
 }
 for(const {at:[x,y,z]}of kit.covers){const cover=hit(roof,[x,y-.20,z],[0,1,0],.3);assert.ok(cover&&Math.abs(cover.point.y-y-.010)<.0001);}
 assert.ok(kit.bays.some(b=>b.field===6)&&kit.bays.some(b=>b.field===8)&&kit.bays.some(b=>b.field===15));
 assert.ok(kit.whole>=55&&kit.cut>0&&kit.bays.filter(b=>b.feature).every(b=>b.source),'Feature panels must be exact complete bridge masters');
 assert.ok(kit.fixtures.filter(s=>s.width===3.47).length>=3,'Arrival must include the full-size three-piece helm lamps');assert.ok(kit.hull.floorExtension.some(v=>v>1.5)&&kit.hull.ceilingExtension.some(v=>v>1.5));assert.equal(kit.route.width,6.54);assert.equal(kit.padStations.length,4);assert.ok(kit.floorSources[2]>20&&kit.floorSources[0]>60&&kit.floorSources[12]>0&&kit.floorSources[13]>0&&kit.floorSources[14]>0);
 for(const t of [12,13,14])assert.equal(kit.markedStations.filter(q=>q.tile===t).length,kit.floorSources[t]);
 const exclusion=[[kit.centralLanding.center,kit.centralLanding.width/2,kit.centralLanding.depth/2],...kit.padStations.map(pt=>[pt,2.95,3.43])];
 for(const {extent:[x,z,X,Z]}of kit.markedStations)for(const [[cx,cz],a,b]of exclusion)assert.ok(X<=cx-a||x>=cx+a||Z<=cz-b||z>=cz+b,'A labelled or directional plate is clipped by wood');
 const floorKit=shell.getObjectByName('Arrival_Liner_guide_deck');assert.equal(floorKit.material,roof.material);
 const parquet=shell.getObjectByName('Arrival_Liner_parquet'),borders=shell.getObjectByName('Arrival_Liner_border');
 const probe=(m,x,z)=>hit(m,[x,room.y+.24,z],[0,-1,0],.28);
 shell.traverse(o=>{if(o===floorKit||o.material!==floorKit.material||!o.geometry?.attributes.uv)return;
  const uv=o.geometry.attributes.uv;for(let i=0;i<uv.count;i++){const tile=Math.floor(uv.getX(i)*4)+Math.floor(uv.getY(i)*4)*4;assert.ok(![4,7,10].includes(tile),'Reserved floor marking appears on '+o.name)}
 });
 const L=kit.centralLanding,west=L.center[0]-L.width/2,east=L.center[0]+L.width/2;
 for(const [px,pz] of kit.padStations){const dx=Math.max(west-(px+2.95),(px-2.95)-east,0),dz=Math.max(L.center[1]-L.depth/2-(pz+3.43),pz-3.43-(L.center[1]+L.depth/2),0);assert.ok(Math.hypot(dx,dz)>=.42-1e-6,'Seating pad crosses the apron or its 42 cm tile reveal');}
 const [px,pz]=kit.padStations[1],padEnd=px+2.95;
 for(const z of [pz-2.96,pz-2.34,pz-1.94,pz-1.55])for(const u of [.17,.45,.79]){const x=padEnd+(west-padEnd)*u;assert.ok(probe(floorKit,x,z)&&!probe(parquet,x,z)&&!probe(borders,x,z),'Gap must expose actual ivory, without either brass or parquet underneath');}
 for(const tile of [1,3,4,7,10])assert.ok(kit.floorSources[tile]>=4,'Missing repeated promenade design '+tile);
 const whole=kit.ivoryStations.filter(q=>{const [x,z,X,Z]=q.extent;return X<=kit.route.to+.001&&Z<=room.polygon.reduce((h,p)=>Math.max(h,p[1]),-Infinity)+.001&&kit.hull.floor.filter(([u])=>u>=x-.51&&u<=X+.51).every(([,v])=>z>=v+.001)&&exclusion.every(([[cx,cz],a,b])=>X<=cx-a||x>=cx+a||Z<=cz-b||z>=cz+b)});
 const outerSt=whole.filter(q=>q.dir===-1&&q.k>=2);
 assert.ok(outerSt.length>=50&&outerSt.filter(q=>q.tile!==0).length/outerSt.length>=.48,'Window-side field lacks enough detailed plates');
 for(const q of kit.ivoryStations.filter(q=>[4,7,10].includes(q.tile))){const [x,z,X,Z]=q.extent;for(const [[cx,cz],a,b] of exclusion)assert.ok(X<=cx-a||x>=cx+a||Z<=cz-b||z>=cz+b,'Promenade engraving clipped by a timber landing');}
 console.log('PASS all four pad clearances, exposed tile at lantern, and window-side detail density',outerSt.filter(q=>q.tile!==0).length,'/',outerSt.length);
 const [treeX,treeZ,rr]=kit.route.garden;
 assert.ok(probe(parquet,treeX+.4,treeZ+rr+.41),'Timber apron must reach round the retained garden ring');
 assert.ok(!probe(parquet,treeX+.4,treeZ+rr-.35),'Timber apron may not cover the native inlay');
 for(const [dx,dz]of [[-13,-9.5],[-12.5,9.5],[13,-9.5],[13.5,9.5]]){
  const x=room.center[0]+dx,z=room.center[2]+dz-Math.sign(dz)*1.6,tableX=x-Math.sign(dx)*2.7;
  for(const t of [0,1,2,3])assert.ok(probe(borders,tableX+.36*Math.cos(t*Math.PI/2),z+.36*Math.sin(t*Math.PI/2)),'Table edge missed its parquet pad');
 }
 for(const dx of [1.3,48])for(const dz of [-1.15,1.15])assert.ok(probe(parquet,kit.route.from+dx,kit.route.axisZ+dz),'Door route lost an aisle half');
 const aisleJoint=probe(borders,kit.route.from+1.52,kit.route.axisZ+1.09);
 assert.ok(aisleJoint&&Math.abs(aisleJoint.point.y-(room.y+.025-kit.timberBacking.offsetBelowTile))<.0001,'Dark timber backing must be visible through a native joint');
 assert.ok(!probe(parquet,kit.route.from+1.52,kit.route.axisZ+1.09),'Tiles must retain the native gap');
 const apronBed=probe(borders,treeX+.4,treeZ+rr+.41),insideRing=probe(borders,treeX+.4,treeZ+rr-.35);
 assert.ok(apronBed&&insideRing&&kit.timberBacking.triangles===84,'Backing belongs to the parquet apron and two aisle wings only');
 const tint=new T.Color(kit.timberBacking.tint),tcol=borders.geometry.attributes.color;
 assert.ok(Math.abs(tcol.getX(aisleJoint.face.a)-tint.r)<1e-6&&Math.abs(tcol.getY(aisleJoint.face.a)-tint.g)<1e-6,'Timber joints must reveal brown backing');
 for(const side of [-1,1])for(const dx of [1.7,3.25,7.6,47.5]){
 const x=kit.route.from+dx,z=kit.route.axisZ+side*(3.27-.075);
 assert.ok(probe(borders,x,z)&&!probe(parquet,x,z)&&!probe(floorKit,x,z),'Gold ribbon must have exclusive ownership');
 }
 for(const [x,z] of kit.hull.floor.filter((_,i)=>i%10===5)){const taps=[-.08,.021,.11].map(d=>probe(floorKit,x+d,z+.08));assert.ok(taps.some(Boolean),'Hull floor return missing at '+[x,z]);}
 assert.ok(kit.deckTriangles+kit.woodTriangles+kit.borderTriangles<7000,'Arrival deck finish budget');
 console.log('All visible fitted trim and surface triangles',count+kit.deckTriangles+kit.woodTriangles+kit.borderTriangles);
 console.log('PASS street-to-garden route, outer timber apron, preserved circular inlay, and complete table pad coverage');
 const stored=new PreparedWriter();const renderRoot=new T.Group();renderRoot.add(roof.clone(),floorKit.clone(),diffusers.clone());
 for(const band of bakeForWalking(renderRoot).bands.values())stored.graph(band);
 const {plates}=await import('../src/v2/liner-kit/atlas.mjs');
 const encoded=Object.values(stored.meta.images).map(i=>i.url);
 const hd=await import('../src/v2/liner-kit/arrival-finish-hd.mjs');assert.equal(hd.detailInfo.albedoSize,4096);for(const k of ['map','normalMap','roughnessMap']){const bytes=Buffer.from(hd.plates[k].split(',')[1],'base64');assert.equal((await import('node:crypto')).createHash('sha256').update(bytes).digest('hex'),hd.detailInfo[k==='map'?'colorSha256':k==='normalMap'?'normalSha256':'roughnessSha256']);}for(const url of Object.values(hd.plates))assert.ok(encoded.includes(url),'Encoded guide image missing from native prepared packet');
 const {createHash}=await import('node:crypto'),{readFileSync}=await import('node:fs'),provenance=JSON.parse(readFileSync(new URL('../src/v2/liner-kit/provenance.json',import.meta.url)));
 for(const [k,file]of Object.entries({map:'kit-maps/liner.jpg',normalMap:'bridge/coating-normals.webp',roughnessMap:'bridge/coating-roughness.webp'})){
  const bytes=Buffer.from(plates[k].split(',')[1],'base64');assert.equal(createHash('sha256').update(bytes).digest('hex'),provenance[file]);const im=await loadImage(bytes);assert.ok(im.width>=1024);
  if(k==='map'){
   const ctx=createCanvas(im.width,im.height).getContext('2d');ctx.drawImage(im,0,0);
   const channel=(tile,x,y,w,h)=>{const a=ctx.getImageData((tile%4)*512+x,Math.floor(tile/4)*512+y,w,h).data;
    return Array.from({length:w*h},(_,i)=>a[4*i+1]);};
   const rays=row=>{const sorted=row.slice().sort((a,b)=>a-b),ink=sorted[Math.floor(row.length*.90)]-18;
    return row.filter((v,i)=>v<ink&&(i===0||row[i-1]>=ink)).length;};
   // Nine rays within the approved single stamp. Ceramic above and below it.
   for(const [y,n] of [[323,0],[380,9],[414,0]])assert.equal(rays(channel(6,140,y,233,1)),n,'Duplicate fan ink at '+y);
   // A grille slat continues from edge to centre at the same height.
   const profile=x=>{const v=channel(5,x,158,1,182),m=v.reduce((a,b)=>a+b)/v.length;
    const u=v.map(q=>q-m),len=Math.hypot(...u);return u.map(q=>q/len);};
   const a=profile(98),b=profile(210);assert.ok(a.reduce((v,k,i)=>v+k*b[i],0)>.97,'Misregistered second grille');
  }
 }
 if(process.env.LEO_ARRIVAL_KIT_RECEIPT)(await import('node:fs')).writeFileSync(process.env.LEO_ARRIVAL_KIT_RECEIPT,JSON.stringify(kit,null,2));
 console.log('PASS guide artwork identity, emitted host panels, centered recessed opal lenses, service covers, physical wing ribs, garden and pane clearance; '+rays+' aperture rays');
 }
 const {createArrivalMood}=await import('../src/walk/arrival-mood.js');
 const scene=new T.Scene(),hemi=new T.HemisphereLight(0xeef4ff,0x4f5d68,1),fill=new T.DirectionalLight(0xf2f6ff,.55);
 scene.environmentIntensity=.85;scene.add(hemi,fill);
 const snapshot=()=>[hemi.intensity,fill.intensity,scene.environmentIntensity,...hemi.color.toArray(),...hemi.groundColor.toArray()];
 const baseline=snapshot(),mood=createArrivalMood({root,inside},{hemi,fill,scene});
 const eye=p=>new T.Vector3(...toWorld('d02-arrival-1',p));
 for(let i=0;i<120;i++)mood.update(1/60,eye([0,1.65,0]));
 assert.equal(mood.active,true);assert.ok(hemi.intensity<baseline[0]*.95);
 assert.equal(scene.getObjectByName('Arrival_practical_lights').visible,true);
 // A normal doorway exit, vertical departure, and a distant teleport each
 // restore every changed value in the same frame, not over a lingering fade.
 for(const p of [[26.5,1.65,0],[0,5,0],[1000,1.65,1000]]){
  mood.update(1/60,eye([0,1.65,0]));mood.update(1/60,eye(p));
  assert.equal(mood.active,false);assert.deepEqual(snapshot(),baseline);
  assert.equal(scene.getObjectByName('Arrival_practical_lights').visible,false);
 }
 // The fitted hull extends beyond the legacy rectangular furnishing footprint.
 mood.update(1/60,eye([0,1.65,-20]));assert.equal(mood.active,true,'window-side extension belongs to Arrival');
 mood.update(1/60,eye([0,1.65,-40]));assert.equal(mood.active,false,'outside fitted hull must restore lighting');assert.deepEqual(snapshot(),baseline);
 mood.update(1/60,eye([0,3.4,0]));assert.equal(mood.active,true,'selected 3.5m room height is covered');
 mood.update(1/60,eye([0,3.51,0]));assert.equal(mood.active,false,'room above keeps its lighting');assert.deepEqual(snapshot(),baseline);
 // While outside, Arrival must not overwrite another room's mood controller.
 hemi.intensity=.123;mood.update(1/60,eye([1000,1.65,1000]));assert.equal(hemi.intensity,.123);
 mood.dispose();assert.equal(scene.getObjectByName('Arrival_practical_lights'),undefined);
 console.log('PASS Arrival real-frame entry, doorway exit, vertical exit, teleport restore and other-room non-interference');

 // A painted transom uses the room fade without changing the number of lights.
 const printed=createArrivalMood({root,inside},{hemi,fill,scene,painted:true}),before=snapshot();
 assert.equal(printed.lamps,null);
 printed.update(.1,eye([0,1.65,0]));assert.equal(printed.active,true);
 assert.ok(hemi.intensity<before[0]);
 assert.equal(scene.getObjectByName('Arrival_practical_lights'),undefined);
 printed.update(.1,eye([1000,1.65,1000]));assert.deepEqual(snapshot(),before);
 printed.update(.1,eye([0,1.65,0]));printed.dispose();assert.deepEqual(snapshot(),before);

 // Exercise the actual neighboring mood implementation in main's order:
 // update Arrival, update the outgoing room, then reapply active Arrival.
 const {createRecoveryMood}=await import('../src/walk/recovery.js');
 const recoveryRoom=new T.Group();recoveryRoom.name='Area_d20-recovery-aft';root.add(recoveryRoom);
 hemi.intensity=baseline[0];
 const arrival=createArrivalMood({root,inside},{hemi,fill,scene}),recovery=createRecoveryMood({root},{hemi,fill,scene});
 const recEye=new T.Vector3(...toWorld('d20-recovery-aft',[10,1.65,0])),arrivalEye=eye([0,1.65,0]),dt=1/60;
 const tick=p=>{arrival.update(dt,p);recovery.update(dt,p);arrival.apply();};
 for(let i=0;i<180;i++)tick(recEye);
 assert.ok(hemi.intensity<baseline[0]*.41);
 for(let i=0;i<180;i++){
  tick(arrivalEye);const amount=1-Math.exp(-3*dt*(i+1));
  assert.ok(Math.abs(hemi.intensity-T.MathUtils.lerp(baseline[0],baseline[0]*.9,amount))<1e-10,'outgoing Recovery fade overwrote Arrival');
 }
 arrival.update(dt,recEye);recovery.update(dt,recEye);const recoveryOwns=snapshot();arrival.apply();assert.deepEqual(snapshot(),recoveryOwns);
 assert.equal(arrival.active,false);arrival.dispose();
 console.log('PASS actual Recovery → Arrival cross-fade and Arrival → Recovery ownership sequence');
}
