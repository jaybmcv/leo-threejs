import './v2-output.mjs';
import * as T from 'three';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const signedArea=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2;
const bounds=p=>[Math.min(...p.map(q=>q[0])),Math.max(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[1]))];
function overlapArea(subject,mask){let p=subject;const sign=Math.sign(signedArea(mask));for(let i=0;i<3&&p.length;i++){const a=mask[i],b=mask[(i+1)%3],distance=q=>sign*((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0])),out=[];for(let j=0;j<p.length;j++){const u=p[j],v=p[(j+1)%p.length],du=distance(u),dv=distance(v);if(du>=0)out.push(u);if((du>=0)!==(dv>=0)){const t=du/(du-dv);out.push(u.map((x,k)=>x+(v[k]-x)*t))}}p=out;}return p.length>=3?Math.abs(signedArea(p)):0;}
// The original lounge has no intermediate structural slab in its occupied
// projection. Its real approach ramp and stairs are named meshes and remain.
export async function checkRoomSlabVoids(root,layout,{artifact=null,buildIdentity=null,reportPath='output/phase3b/room-slab-voids.json'}={}){
 const r=layout.rooms.find(r=>r.id==='observation-lounge');assert(r,'Missing observation lounge');
 const poly=r.polygon.map(p=>p.map(Math.fround)),mask=T.ShapeUtils.triangulateShape(poly.map(p=>new T.Vector2(...p)),[]).map(t=>{const p=t.map(i=>poly[i]);return{p,b:bounds(p)}}),failures=[],v=new T.Vector3();let triangles=0,intersections=0,maximumArea=0,totalArea=0;
 root.updateMatrixWorld(true);root.traverse(o=>{if(!o.isMesh||!/^Deck_slab$|^V2_distribution_ceiling$/.test(o.name))return;const p=o.geometry.attributes.position,ix=o.geometry.index;if(!p)return;for(let i=0;i<(ix?.count??p.count);i+=3){const t=[0,1,2].map(k=>v.fromBufferAttribute(p,ix?ix.getX(i+k):i+k).applyMatrix4(o.matrixWorld).toArray());if(t.some(q=>q[1]<=r.y+.4||q[1]>=r.y+r.height-.2))continue;const flat=t.map(q=>[q[0],q[2]]),b=bounds(flat);if(Math.abs(signedArea(flat))<1e-10)continue;triangles++;let area=0;for(const m of mask){if(b[0]>=m.b[1]||b[1]<=m.b[0]||b[2]>=m.b[3]||b[3]<=m.b[2])continue;area+=overlapArea(flat,m.p)}maximumArea=Math.max(maximumArea,area);totalArea+=area;if(area>.0001){intersections++;if(failures.length<20)failures.push({mesh:o.name,triangle:t,area});}}});
 const report={status:intersections?'FAIL':'PASS',artifact,buildIdentity,room:r.id,triangles,intersections,maximumArea,totalArea,roundingArea:.0001,method:'Finite projected intersection of every actual intermediate structural slab/distribution-ceiling triangle with the full occupied lounge projection. Float32 joint residue at most 1 cm2 per face; no change to the 5 cm exterior contact rule. Explicit approach ramps, stairs and promenade meshes are retained.',failures};if(reportPath)await fs.writeFile(reportPath,JSON.stringify(report,null,2));assert.equal(report.status,'PASS','Old slab islands remain inside the full-height observation lounge; see room-slab-voids.json');return report;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {default:layout}=await import('../src/plan/selected-layout.js');
 const {ATRIUM_STAGE}=await import('../src/plan/atrium-v2.js');
 const {atriumFloorGeometry}=await import('../src/v2/atrium-surfaces.js');
 const {addAtriumStage,stageGeometry,addStageDecor}=await import('../src/v2/atrium-stage.js');
 const {buildRoomShell}=await import('../src/v2/room-shell.js');
 const {buildPhase4Fitout,addPhase4Colliders}=await import('../src/v2/phase4-fitout.js');
 const {polygonGeometry}=await import('../src/v2/geometry.js');
 const {STAGE_LIFT,stageLiftOpening,stageLiftPlacement}=await import('../src/v2/stage-lift-opening.js');
 const {selectViewerLayout}=await import('../src/v2/viewer-data.js');
 const {createDeckView,disposeView}=await import('../src/v2/viewer-decks.js');
 const {createStageLift}=await import('../src/walk/stage-lift.js');
 const {Colliders}=await import('../src/walk/collision.js');
 const {Controller}=await import('../src/walk/controller.js');
 const {installGround}=await import('../src/v2/ground.js');
 const {PreparedWriter}=await import('../src/v2/prepared-codec.js');
 const {installPreparedColliders,readPreparedWorld}=await import('../src/v2/prepared-codec.public.js');
 const {encodePreparedWalk}=await import('./encode-prepared-walk-v2.mjs');
 const {room}=STAGE_LIFT,d=layout.decks[5],d5=layout.decks[4],r=layout.rooms.find(r=>r.id===room),liftPlace=stageLiftPlacement(layout),{x,z,top:y}=liftPlace;
 const cut=stageLiftOpening(liftPlace),holes=d.slab.holes.map(h=>h.polygon),root=new T.Group(),mat=new T.MeshBasicMaterial({side:T.DoubleSide});
 const mesh=(name,g,at=[0,0,0])=>{const o=new T.Mesh(g,mat);o.name=name;o.position.set(...at);root.add(o);o.updateMatrixWorld(true);return o;};
 const slab=mesh('Deck_slab',atriumFloorGeometry(d.slab.outline,[...holes,cut],d.y,d.atrium.outline));
 const distribution=mesh('V2_distribution_ceiling',polygonGeometry(d5.slab.outline,[...holes,cut],d5.y+3.72,.08));
 const parts=[],decor=[];addAtriumStage({parts,rests:[],y:d.y,layout});addStageDecor(decor,layout);
 const p=parts.find(p=>p.part==='p6_stage_platform'),stage=mesh(p.part,stageGeometry(p),p.at);
 const boards=mesh('Stage_boards',decor[0]);
 const ship={root,inside:root,cutaway:new Set()};buildRoomShell(ship,r,root);
 const shell=root.getObjectByName('V2_shell_'+r.id),ceiling=shell.getObjectByName('V2_room_ceiling');
 const fit=buildPhase4Fitout(ship,layout,{rooms:[room]}),mirror=fit.meshes.find(o=>o.name==='P4_green_room_ceiling_finish');
 mirror.material=mat;
 root.updateMatrixWorld(true);
 const ray=new T.Raycaster(new T.Vector3(x,y+.2,z),new T.Vector3(0,-1,0),0,2);
 for(const o of [slab,distribution,stage,boards,ceiling,mirror]){
  for(const [dx,dz] of [[0,0],[1.45,0],[-1.45,0],[0,1.45],[0,-1.45]]){
   ray.ray.origin.set(x+dx,y+.2,z+dz);assert.equal(ray.intersectObject(o,false).length,0,o.name+' covers the lift opening');
  }
  ray.ray.origin.set(x,y+.2,z+1.75);assert(ray.intersectObject(o,false).length,o.name+' loses the floor or lining beside the lift');
 }
 root.remove(boards);
 const authored=new Colliders(),ground=new Colliders();addPhase4Colliders(ship,authored,ground);
 installGround(authored,ground);createStageLift(authored);
 authored.addStatic(root);authored.commit();
 // The public pack shares vertex arrays and remaps the indices of the baked movers.
 const dir='output/leo-interior-v02/stage-lift-check',writer=new PreparedWriter(),empty=()=>writer.graph(new T.Group());
 await fs.mkdir(dir,{recursive:true});
 await fs.unlink(dir+'/world.bin').catch(e=>{if(e.code!=='ENOENT')throw e;});
 const packed=writer.colliders({bands:new Map(),groups:[],movers:authored.movers.splice(0)});
 const saved=await writer.save((name,bytes)=>fs.writeFile(dir+'/'+name,new Uint8Array(bytes)),
  {source:empty(),ship:{},bands:[],haze:empty(),facade:empty(),lounge:empty(),frost:empty(),colliders:packed,rest:[],seats:[],bake:{sources:0,meshes:0}});
 await fs.writeFile(dir+'/complete.json',JSON.stringify(saved));
 await fs.writeFile(dir+'/integrity.json','{}');
 await encodePreparedWalk(dir);
 const loaded=await readPreparedWorld(pathToFileURL(dir+'/'),{metadataName:'world.bin',fetchBytes:name=>fs.readFile(dir+'/'+name)});
 authored.v2PreparedMovers=loaded.ship.v2PreparedColliders.v2PreparedMovers;
 const parkedIris=authored.v2PreparedMovers.get('stage-lift-iris')[0].bvh.geometry;
 assert(parkedIris.index,'The public fixture must exercise pooled vertex indices');
 const col=installPreparedColliders(new Colliders(),authored),lift=createStageLift(col),cat=new Controller(col);
 const walk=(seconds,v=new T.Vector3())=>{for(let i=0;i<Math.round(seconds*120);i++){lift.update(1/120,cat);if(!lift.riding)cat.step(1/120,v);}};
 const place=(xx,yy,zz)=>cat.place(new T.Vector3(xx,yy,zz));
 const use=label=>{const t=lift.target(cat.position);assert.equal(t?.label,label);lift.use(t.stop);};
 const stands=yy=>assert(cat.grounded&&Math.abs(cat.position.y-yy)<.025,'Expected support at '+yy+': '+cat.position.toArray());
 const support=(dx,dz)=>col.raycastGround(new T.Ray(new T.Vector3(x+dx,y+.18,z+dz),new T.Vector3(0,-1,0)),.35);
 place(x,y,z-2);walk(1.8,new T.Vector3(0,0,2.25));stands(y);assert(cat.position.z>z+1.8);
 use('Call the stage lift');walk(.35);walk(.43,new T.Vector3(0,0,-2.25));stands(y);
 assert(cat.position.z<z+1.2&&cat.position.z>z+.65);
 const opening=lift.aperture;assert(opening>.04&&opening<.4);
 assert(!support(0,0),'The open centre must clear the stage');
 for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]])assert(Math.abs((support(dx,dz)?.point.y??0)-y)<.001,'Visible blades must support feet during ascent');
 walk(.55,new T.Vector3(0,0,2.25));walk(4);assert.equal(lift.aperture,1);stands(y);
 walk(.9,new T.Vector3(0,0,-2.25));stands(y);use('Ride to the Green Room');walk(4);stands(r.y);assert.equal(lift.aperture,0);
 walk(1.85,new T.Vector3(-2.25,0,0));stands(r.y);assert(cat.position.x<x-3.6,'Walk out through the Green Room portal');
 place(x,r.y,z);use('Ride to the '+ATRIUM_STAGE.name);walk(4);stands(y);assert.equal(lift.aperture,1);
 // A visitor can leave the underside safely even after entering while the platform descends.
 place(x-2.15,r.y,z);use('Call the stage lift');walk(1.48);
 const closing=lift.aperture;assert(closing>.2&&closing<.65);
 assert(support(0,1.15)&&!support(0,0),'The iris supports its blades and clears the centre during descent');
 place(x,r.y,z);walk(4);stands(r.y);assert(cat.position.x<x-1.9,'Clear the descending platform through the doorway');
 // A fall into the opening while the platform is in transit still finds its floor.
 place(x,y,z+2.1);use('Call the stage lift');walk(1.3);place(x,y-.65,z);walk(4);stands(y);assert.equal(lift.aperture,1);
 const movedRoom={...r,fittingFrame:{origin:[r.x-1.4,r.y,r.z+.4],yaw:Math.PI/32}};
 const movedLayout={...layout,rooms:layout.rooms.map(o=>o===r?movedRoom:o)};
 const moved=stageLiftPlacement(movedLayout),view=selectViewerLayout(movedLayout);
 const upper=createDeckView(view,6),lower=createDeckView(view,5);
 upper.updateMatrixWorld(true);lower.updateMatrixWorld(true);
 const movedCol=new Colliders(),movedLift=createStageLift(movedCol,moved);
 const insideRay=new T.Ray(new T.Vector3(moved.x,y+.3,moved.z),new T.Vector3(0,-1,0));
 const sight=new T.Raycaster(insideRay.origin,insideRay.direction,0,1);
 for(const deck of [upper,lower]){
  const model=deck.getObjectByName('Common_stage_lift');
  assert.deepEqual(model.position.toArray(),movedLift.group.position.toArray());
  assert.equal(model.rotation.y,movedRoom.fittingFrame.yaw);
 }
 assert(Math.hypot(moved.x-x,moved.z-z)>1,'The fixture must move the bore');
 assert.equal(sight.intersectObject(upper.getObjectByName('V2_viewer_slab')).length,0);
 assert.equal(sight.intersectObject(upper.getObjectByName('V2_viewer_stage_platform')).length,0);
 assert(sight.intersectObject(upper.getObjectByName('Stage_lift_six_blade_iris')).some(h=>Math.abs(h.point.y-y)<.01),'The viewer stage shows the parked iris flush');
 assert(Math.abs(movedCol.raycast(insideRay,.35).point.y-y)<.001,'The support shares the moved bore');
 assert(lower.getObjectByName('Stage_lift_door_frame')&&lower.getObjectByName('Stage_lift_platform'));
 disposeView(upper);disposeView(lower);
 console.log('PASS stage lift: cut layers, moving iris support, both rides, doorway clearance, shaft recovery and parked viewer geometry');
}
