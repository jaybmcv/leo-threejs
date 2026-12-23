import {buildInTurns} from '../v2/yield-to-page.js';
import {mountWorkroomTitle} from './ship-workroom-hang.js';
import {workroomFrames,workrooms} from './ship-workroom-plan.js';
import {storePoint} from './ship-supply-plan.js';
import {inspectionPoint} from './ship-inspection-layout.js';
import {packPoint} from './ship-pack-register.js';
import {benchPoint} from './ship-bench-register.js';
import {doorFront} from './transit-sign-mounts.js';
import {openKeelApertures} from './ship-transit-apertures.js';
import {pilotFrontages} from './ship-passage-pilot-fronts.js';
import {outerCabinSteps} from './ship-passage-cabin-collision.js';
import {activateDesktopClubhouse} from '../plan/clubhouse-passage.js';
import {looseFrontSteps} from './ship-passage-fronts.js';
import {refitCabinEnvelopes} from './ship-passage-cabin-envelopes.js';
import {passageFeature,featurePoint} from './ship-passage-features.js';
import * as T from 'three';
import plan from '../plan/desktop-passage-data.json' with {type:'json'};
import {passageAxis,AXES} from '../plan/desktop-passage-plan.js';
const idOf=v=>typeof v==='string'?v.split('|')[0]:v?.room??v?.id;
const key=(d,x,z)=>d+':'+Math.floor(x/8)+':'+Math.floor(z/8);
const rMap=(r,x,z)=>[passageAxis(x,r.b[0],r.b[1],r.cut[0],r.cut[1]),r.shiftZ?z+r.shiftZ:passageAxis(z,r.b[2],r.b[3],r.cut[2],r.cut[3])];
const V=new T.Vector3(),M=new T.Matrix4(),I=new T.Matrix4(),X=new T.Matrix4(),Q=new T.Matrix4();
// Keep matching compressor fittings and case trim with their equipment rows.
function legacyPoint(r,x,z){
 const store=storePoint(r,x,z);if(store)return store;
 const assembly=inspectionPoint(r,x,z);if(assembly)return assembly;
 const load=packPoint(r,x,z);if(load)return load;
 const station=benchPoint(r,x,z);if(station)return station;
 const p=rMap(r,x,z);
 // The east stack and its books used to compress through the last writing desk.
 // Give them a separate reading bay and translate the proxies with the furniture.
 if(r.id==='d16-new-1'){
  if(x>-147.36&&Math.abs(z-42.87)<.56)return [x-3.4,z+6.65];
  if(x>-147&&Math.abs(z-41.87)<.35)return [x-4.94,z+7.65];
  if(x>-150.02&&x<=-147.36&&z<48)return [x,z];
 }
 // Keep each tool bank together when an aisle has pushed its wall inward.
 if(r.id==='d01-new-2'&&x<-105.77&&z>-68)return [x+1.15,z];
 if(r.id==='d01-launch-d-04'&&x>-64)return [x,z>-46?z-1.15:z];
 // Translate the display, drawer, seat and top as a unit at the cargo walls.
 if(r.id==='d01-launch-d-11'&&x>158)return [x-.72,z];
 if(r.id==='d01-new-3'){
  // Leave the last locker in line with its two neighbours and give the pot
  // its own space between the lockers and the writing desk.
  if(x>9.6&&Math.abs(z-68.658)<.41)return [x-4.81,z+.54];
  if(x>6&&z>68)return [x,z];
 }
 if(r.id==='d01-new-4'){
  if(x>8.9&&Math.abs(z+69.658)<.45)return [x-3.9,z-3.34];
  if(x>9&&Math.abs(z+68.658)<.35)return [x-1.96,z-4.34];
  if(x>=6&&x<=8.9&&z>-70.5)return [x,z];
 }
 // A single counter has separate drawer, display and desk instances.
 // Near a pinched wall they must share the top's translation.
 if(r.id==='d02-launch-d-19'&&x<110&&z<-13)return [x,z];
 if(r.id==='d02-launch-d-20'&&z<-64&&x>139)return [x,z];
 if(r.id==='d02-launch-d-27'&&x<58&&z>9)return [x,z];
 if(r.id==='d02-launch-d-30'&&z>48&&x<-50)return [x+.41,z];
 // The narrow orchard room's last table was inset through its monitor.
 // Translate the complete end bay; the front two stools retain their spacing.
 if(r.id==='d03-launch-d-27'){
  if(z>32)return [x,z-1.31];
  if(z>9)return [x,z];
 }
 if(r.id==='d03-launch-d-17'&&z>-32&&x>-77)return [x,z-.481];
 if(r.id==='d03-launch-d-18'&&z<-16&&x>96)return [x,z+.218];
 if(r.id==='d03-launch-d-28'&&x>98&&z<51)return [x-.43,z+.392];
 // Preserve the monitor offset and legroom at the two short gallery ends.
 if(r.id==='d05-launch-d-20')return [x>24?x-.42:x,z];
 if(r.id==='d05-launch-d-32'){
  if(x<68&&z<44)return [x,z+2.4];
  if(x>68&&z<44)return [x-.24,z+1.224];
  return [x,z];
 }
 if(r.id==='d04-air-1'&&z<-20)p[1]+=.45;
 // The side cases do not fit between the new partitions and the desks.
 // Move the west case as one assembly into the gap between the two desks.
 if((r.id==='d04-new-6'||r.id==='d05-new-7')&&x<72){
  const depth=r.id==='d04-new-6'?-74.989:75.293;
  if(x<67.27&&Math.abs(z-depth)<.45)return [x+6.91,z];
  if(x<67&&Math.abs(z-depth)<1.16)return [x+6.91,z];
  return [x,z];
 }
 if(r.id==='d05-new-2'&&x>-53.5){
  if(x>-48.9&&z<-73)return [x-1.07,z+.34];
  return [x,z];
 }
 // The passage field moves wall vertices individually. Inside its falloff,
 // translate each assembly rigidly, including its original collision proxies.
 // These limits are in the original room, before the new walls are inset.
 if(r.id==='d04-launch-d-19'&&Math.abs(x-100.7)<1.25&&z<-46)p[0]=x-.48;
 if(r.id==='d03-launch-d-29'&&Math.abs(x+6.1)<.75&&Math.abs(z-42.3)<1.4)p[1]=z+2.24;
 if(r.id==='d17-launch-d-03'&&Math.abs(z+48.6)<.7&&x>135.9)p[0]=x;
 if(r.id==='d16-launch-d-06'&&z>29&&Math.abs(x+84.7)<.7)p[0]=x+2.58;
 if((r.id==='d16-launch-d-03'||r.id==='d16-launch-d-04')&&z<-33&&Math.abs(x-r.b[1]+3.2)<.6)p[0]=x-.90;
 if(r.id==='d16-launch-d-01'&&x>145.9&&z<-30)p[0]=x-3.08;
 if(r.id==='d16-launch-d-02'&&x<127&&z>28)p[0]=x+.82;
 if(r.id==='d16-launch-d-07'&&x<-13.4&&z>28)p[0]=x+.82;
 return p;
}
function cabinTransform(c){
 const [x,,z]=c.center,dx=c.door.center[0]-x,dz=c.door.center[2]-z,len=Math.hypot(dx,dz);if(!len)return;
 const nx=dx/len,nz=dz/len,depth=c.depth||7.4;
 const retract=(AXES-2.6)/2, scale=1-retract/depth,ax=x-nx*depth/2,az=z-nz*depth/2;
 const k=scale-1;
 return new T.Matrix4().set(1+k*nx*nx,0,k*nx*nz,-k*nx*(nx*ax+nz*az),0,1,0,0,k*nx*nz,0,1+k*nz*nz,-k*nz*(nx*ax+nz*az),0,0,0,1);
}
// The desktop passage field translates the metal stand, never the painting.
// A normal shift larger than the gap can put the display face in front of
// its canvas. Fold the sheet back between the two end rails. The rear,
// collision envelope, stand matrix and both community anchors stay put.
// Source geometry can share a vertex pool with thousands of other shapes.
export function recessDisplayFace(mesh,advance){
 if(mesh.name!=='P4_community_display_wall'||mesh.count!==1||advance<=.022)return;
 const bounds=mesh.geometry.boundingBox;
 if(!bounds)return;
 const size=bounds.getSize(new T.Vector3());
 if(advance>size.z-.003||size.x<1)return;
 const pan=new T.BoxGeometry(size.x,size.y,size.z,5);
 const points=pan.attributes.position;
 for(let i=0;i<points.count;i++){
  const x=points.getX(i),margin=size.x*.5-Math.abs(x);
  if(margin<size.x*.1)continue;
  // First station holds the lip. Fold the second and the central
  // span back to the original face in the direction of the picture.
  const recess=margin>size.x*.3;
  points.setX(i,Math.sign(x)*(size.x*.5-(recess?.168:.081)));
  if(recess&&points.getZ(i)>0)points.setZ(i,points.getZ(i)-advance);
 }
 pan.computeVertexNormals();pan.computeBoundingBox();pan.computeBoundingSphere();
 mesh.geometry=pan;
}
function place(o){o.updateMatrix();o.updateWorldMatrix(true,true);}
export function refitDesktopPassages(loaded,res,layout,turn=null){
 return buildInTurns(passageSteps(loaded,res,layout),turn);
}
function* passageSteps(loaded,res,layout){
 const ship=loaded.ship;openKeelApertures(ship);const rooms=new Map(plan.rooms.map(s=>[s.id,s])),cab=new Map(),changed=new WeakSet(),attributes=new WeakMap(),instancesDone=new WeakSet(),cells=new Map(),report={rooms:rooms.size,pairs:plan.pairs.length,widened:plan.pairs.filter(p=>p.after>=AXES-.001).length,aligned:plan.lines.length,roomDrawVertices:0,roomCollisionVertices:0,cabinInstances:0,cabinColliders:0};
 const parents=new Set();
 const collect=o=>{if(o.isInstancedMesh&&o.userData.ownerRuns?.length)parents.add(o);};
 ship.root.traverse(collect);
 for(const band of ship.v2PreparedBake.bands.values())band.traverse(collect);
 const frames=workroomFrames(parents,rooms);
 const fixturePoint=(r,x,z)=>frames.move(r.id,x,z)||legacyPoint(r,x,z);
 yield;
 activateDesktopClubhouse();const commitFronts=yield* looseFrontSteps(ship);
 for(const r of plan.rooms)for(let x=Math.floor((r.b[0]-.32)/8);x<=Math.floor((r.b[1]+.32)/8);x++)for(let z=Math.floor((r.b[2]-.32)/8);z<=Math.floor((r.b[3]+.32)/8);z++){const k=r.d+':'+x+':'+z;(cells.get(k)||cells.set(k,[]).get(k)).push(r);}
 for(const c of layout.cabins)if(['inner','outer','wing'].includes(c.row)){const m=cabinTransform(c);if(m)cab.set(c.id,m);}
 const commitCabinCollision=yield* outerCabinSteps(ship.v2PreparedColliders,layout.cabins,cab);
 yield;
 report.cabinEnvelopes=refitCabinEnvelopes(ship.root,layout.cabins,cab);
 yield;
 const spatial=(d,x,z)=>(cells.get(key(d,x,z))||[]).find(r=>x>=r.b[0]-.18&&x<=r.b[1]+.18&&z>=r.b[2]-.18&&z<=r.b[3]+.18);
 function verts(g,ranges,collision=false){if(changed.has(g)||!ranges?.length||!g.attributes.position)return;
  if(!collision)report.deckTwoFrontageVertices=(report.deckTwoFrontageVertices||0)+pilotFrontages(g,ranges,spatial,rMap,attributes);
  const list=ranges.map(t=>[rooms.get(idOf(t.patchOwner)||idOf(t.owner)||t.userData?.room),cab.get(idOf(t.patchOwner)||idOf(t.owner)),t,passageFeature(idOf(t.patchOwner)||idOf(t.owner))]).filter(([r,c,t,feature])=>r||c||feature);if(!list.length)return;
  changed.add(g);const p=g.attributes.position,ix=g.index;let done=attributes.get(p.array);if(!done){done=new Uint8Array(Math.ceil(p.count/8));attributes.set(p.array,done);}
  for(const [r,c,t,feature] of list){let lo=t.start*3,hi=(t.start+t.count)*3;
   if(!collision&&r&&t.name==='P4_menu_sign'&&mountWorkroomTitle(r,p,ix,lo,hi,done)){
    report.workroomTitles=(report.workroomTitles||0)+1;g.computeBoundingBox();g.computeBoundingSphere();continue;
   }
   // In the desktop bake room signs are ranges inside a shared sign sheet.
   // Move each sign as a unit so the passage field cannot stretch the lettering.
   if(!collision&&t.name==='P4_menu_sign'&&(r?.id==='d05-new-2'||r?.id==='d05-launch-d-20'||r?.id==='d05-launch-d-32')){
    for(let j=lo;j<hi;j++){
     const i=ix?ix.getX(j):j,byte=i>>3,bit=1<<(i&7);
     if(done[byte]&bit)continue;
     done[byte]|=bit;
     if(r.id==='d05-launch-d-20')p.setXYZ(i,p.getX(i)-.78,p.getY(i)+.139,p.getZ(i)-1.69);
     else if(r.id==='d05-launch-d-32')p.setXYZ(i,p.getX(i),p.getY(i)+.139,p.getZ(i)+1.636);
     else p.setXYZ(i,p.getX(i),p.getY(i)+.459,p.getZ(i)+10.047);
    }
    g.computeBoundingBox();g.computeBoundingSphere();continue;
   }
   // Room and street fields were cut from the same ship-wide sheet. Moving a
   // private field with a wall opens a bare strip or puts two floor faces together.
   const pilot=!collision&&r?.d===2&&/^D02_Liner_/.test(t.name);let fixed=false;
   for(let j=lo;j<hi;j++){if(pilot&&j%3===0){const a=p.getY(ix?ix.getX(j):j),b=p.getY(ix?ix.getX(j+1):j+1),c=p.getY(ix?ix.getX(j+2):j+2);
    fixed=Math.max(a,b,c)-Math.min(a,b,c)<.001&&(Math.abs(a+35.675)<.018||Math.abs(a+32.38)<.016);if(fixed)report.fixedDeckFields=(report.fixedDeckFields||0)+1;}
    if(fixed)continue;const i=ix?ix.getX(j):j;const byte=i>>3,bit=1<<(i&7);if(done[byte]&bit)continue;let x=p.getX(i),z=p.getZ(i),u,v;if(feature)[u,v]=featurePoint(feature,x,z);else if(r)[u,v]=rMap(r,x,z);else{V.set(x,0,z).applyMatrix4(c);u=V.x;v=V.z;}if(Math.abs(x-u)+Math.abs(z-v)<.000001)continue;done[byte]|=bit;p.setXYZ(i,u,p.getY(i),v);if(collision)report.roomCollisionVertices++;else report.roomDrawVertices++;}}
  p.needsUpdate=true;if(g.boundingBox)g.boundingBox.expandByScalar(5);if(g.boundingSphere)g.boundingSphere.radius+=5;return true;
 }
 function instances(o){if(!o.isInstancedMesh||instancesDone.has(o))return;instancesDone.add(o);const ids=o.userData.cabinIds;if(!ids?.length){const rr=o.userData.ownerRuns;if(!rr?.length)return;let placed=0;I.copy(o.matrixWorld).invert();for(const range of rr){const r=rooms.get(range.room);if(!r)continue;for(let i=range.start;i<Math.min(o.count,range.start+range.count);i++){o.getMatrixAt(i,M);X.multiplyMatrices(o.matrixWorld,M);V.setFromMatrixPosition(X);const [x,z]=fixturePoint(r,V.x,V.z);if(Math.abs(x-V.x)+Math.abs(z-V.z)<.00001)continue;
   if(o.name==='P4_community_display_wall'){
    const face=new T.Vector3().setFromMatrixColumn(X,2).normalize();
    recessDisplayFace(o,(x-V.x)*face.x+(z-V.z)*face.z);
   }
   X.elements[12]=x;X.elements[14]=z;M.multiplyMatrices(I,X);o.setMatrixAt(i,M);placed++;}}if(placed){o.instanceMatrix.needsUpdate=true;o.computeBoundingBox();o.computeBoundingSphere();report.roomFixtureInstances=(report.roomFixtureInstances||0)+placed;}return;}let n=0;I.copy(o.matrixWorld).invert();for(let i=0;i<Math.min(ids.length,o.count);i++){const m=cab.get(ids[i]);if(!m)continue;o.getMatrixAt(i,M);X.copy(I).multiply(m).multiply(o.matrixWorld).multiply(M);o.setMatrixAt(i,X);n++;}if(n){o.instanceMatrix.needsUpdate=true;o.computeBoundingBox();o.computeBoundingSphere();report.cabinInstances+=n;}}
 function placePart(o){
  if(o.isInstancedMesh)instances(o);else if(o.geometry)verts(o.geometry,o.geometry.userData.preparedRanges);
  if(o.userData?.cabinIds||o.geometry?.userData?.preparedRanges?.length)return;
  // Move the original family-care sign up to the head of its entrance.
  // It was suspended in the middle of the nursery, behind the cot.
  if(o.name==='P4_menu_sign'&&o.userData?.room==='d05-launch-d-20'){
   o.position.set(16.22,-21.061,15.01);place(o);return;
  }
  if(o.name==='P4_menu_sign'&&o.userData?.room==='d05-launch-d-32'){
   o.position.set(61.3,-21.061,47.636);place(o);return;
  }
  if(o.name==='P4_menu_sign'&&o.userData?.room==='d05-new-2'){
   o.position.set(-56,-20.641,-63.838);place(o);return;
  }
  if(o.isMesh&&/room.*(sign|label)|wayfinding/i.test(o.name)){const w=o.getWorldPosition(V),r=spatial(1+Math.floor((w.y+39.71)/4),w.x,w.z);if(r){const [x,z]=rMap(r,w.x,w.z);V.set(x,w.y,z);o.parent?.worldToLocal(V);o.position.copy(V);place(o);}}
 }
 // Keep the same Three traversal order, even where a render band
 // contains every cabin on a deck. Pause outside the traversal.
 const parts=[];
 for(const root of [...ship.v2PreparedBake.bands.values(),ship.root,ship.v2PreparedSigns,ship.v2PreparedFacade,res.frost]){
  if(!root)continue;
  root.updateWorldMatrix(true,true);
  root.traverse(o=>parts.push(o));
  for(let i=0;i<parts.length;i++){
   const o=parts[i];placePart(o);
   if(o.isMesh||(i&127)===0)yield;
  }
  parts.length=0;
  yield;
 }
 function* coll(col,md){if(!col||!md)return;for(const [band,b] of md.bands){
   yield;const v=col.bands.get(band);if(v&&typeof __WALK_DEBUG__!=="undefined"&&__WALK_DEBUG__)v.bvh.desktopOwners=b.ownerSpans;if(v&&verts(v.geometry,b.ownerSpans,true))v.bvh.refit();}
  for(const g of col.groups){yield;let any=false;for(const item of g.items){const id=idOf(item.owner),m=cab.get(id),r=rooms.get(id);if(!m&&!r)continue;if(m){item.matrix.premultiply(m);report.cabinColliders++;}else{V.setFromMatrixPosition(item.matrix);const [x,z]=fixturePoint(r,V.x,V.z);if(Math.abs(x-V.x)+Math.abs(z-V.z)<.000001)continue;item.matrix.elements[12]=x;item.matrix.elements[14]=z;report.roomFixtureColliders=(report.roomFixtureColliders||0)+1;}item.inverse.copy(item.matrix).invert();const box=g.bvh.geometry.boundingBox;if(!box)g.bvh.geometry.computeBoundingBox();item.box.copy(g.bvh.geometry.boundingBox).applyMatrix4(item.matrix);any=true;}
  if(any){g.cells.clear();for(const item of g.items){const {min,max}=item.box;for(let x=Math.floor(min.x/8);x<=Math.floor(max.x/8);x++)for(let y=Math.floor(min.y/8);y<=Math.floor(max.y/8);y++)for(let z=Math.floor(min.z/8);z<=Math.floor(max.z/8);z++){const k=[x,y,z].join(',');(g.cells.get(k)||g.cells.set(k,[]).get(k)).push(item);}}}}
  yield* coll(col.v2Ground,md.ground);
 }
 yield* coll(ship.v2PreparedColliders,loaded.manifest.colliders);
 report.nativeFronts=yield* commitFronts();
 report.cabinFrontCollision=yield* commitCabinCollision();
 for(const entry of res.manifest.privacy){const m=cab.get(entry.id);if(m&&entry.matrix)entry.matrix=M.fromArray(entry.matrix).premultiply(m).toArray();}
 const two=(p,f)=>{const [x,z]=f(p[0],p.at(-1));p[0]=x;p[p.length-1]=z;};
 ship.applyDesktopPassageLayout=()=>{for(const r of [...layout.rooms,...layout.fixedRooms||[],...layout.cabins]){const s=rooms.get(r.id),m=cab.get(r.id);if(!s&&!m)continue;const f=s?(x,z)=>rMap(s,x,z):(x,z)=>{V.set(x,0,z).applyMatrix4(m);return [V.x,V.z]};const seen=new Set();const upd=p=>{if(!p||seen.has(p))return;seen.add(p);two(p,f);};for(const v of r.polygon||[])upd(v);for(const d of new Set([r.door,r.fittingDoor,...r.galleryDoors||[],...r.bayAccessDoors||[]])){if(!d?.center||seen.has(d.center))continue;if(s&&d.width>0&&d.outward){const front=doorFront(s,d);d.center[0]=front.center[0];d.center[2]=front.center[2];d.width=front.width;seen.add(d.center);}else upd(d.center);}
  if(s){if(Number.isFinite(r.width))r.width-=s.cut[0]+s.cut[1];if(Number.isFinite(r.depth))r.depth-=s.cut[2]+s.cut[3];if(r.center){r.center[0]+=(s.cut[0]-s.cut[1])/2;r.center[2]+=(s.cut[2]-s.cut[3])/2;}}else{upd(r.center);if(Number.isFinite(r.depth))r.depth-=(AXES-2.6)/2;}
  if(r.center){r.x=r.center[0];r.z=r.center[2];}
 }
 };
 for(const seat of ship.v2PreparedRest||[]){const p=seat.point||seat.position||seat.at;if(!p)continue;const cm=cab.get(idOf(seat.room)||seat.room);if(cm&&p.isVector3){p.applyMatrix4(cm);continue;}const a=Array.isArray(p)?p:[p.x,p.y,p.z];if(!a.every(Number.isFinite))continue;const r=spatial(1+Math.floor((a[1]+39.71)/4),a[0],a[2]);if(r){const [x,z]=workrooms.has(r.id)||/^(?:d01-new-[234]|d01-launch-d-(?:04|11|15|23)|d02-launch-d-(?:19|20|27|30)|d03-launch-d-(?:17|18|27|28)|d04-new-6|d05-new-[27])$/.test(r.id)?fixturePoint(r,a[0],a[2]):rMap(r,a[0],a[2]);if(Array.isArray(p)){p[0]=x;p[2]=z;}else{p.x=x;p.z=z;}}}
 ship.root.userData.desktopPassages=report;return report;
}
