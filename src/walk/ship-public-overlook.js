// Desktop-only access above the Voyage Forum. These are the native 4 m wide
// observation ramp and its matching Deck 18 headroom opening, not the hull windows.
import * as T from 'three';
import {buildInTurns} from '../v2/yield-to-page.js';
import {trackRefit} from '../v2/collision-refit.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {placeServiceCollisions} from './ship-fixture-service.js';
import collisionTable from '../plan/public-overlook-collision.json' with {type:'json'};
import {installGardenStairs} from './ship-public-garden-stairs.js';
import {installObservationEntry} from './ship-observation-entry.js';
const Y=28.302,X0=148,X1=170,C0=157.4,C1=160.6,Z=2.025;
const slope=x=>24.30+(x-146)/12;
export const OVERLOOK_CROSSING={x0:C0,x1:C1,z0:-2.12,z1:2.12,y:Y};
const meshNames=new Set(['V2_observation_ramp_guard','V2_observation_ramp_rail','V2_guard_glass','V2_guard_cap']);
const flatBox=new T.Box3(),A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3();
function measuredKind(box){
 const {min:m,max:M}=box,s=Math.sign((m.z+M.z)*.5),Zmin=Math.min(s*m.z,s*M.z),Zmax=Math.max(s*m.z,s*M.z);
 if(m.x>147.92&&M.x<170.06&&m.y>=28.28&&M.y<29.46&&Zmin>1.96&&Zmax<2.09)return 'upper';
 // Transverse returns at the low end of the ramp, between forum and hall.
 if(m.x>146.40&&M.x<146.55&&m.y>=24.28&&M.y<25.47&&Zmin>2.21&&Zmax<9.04)return 'landing';
 return '';
}
function pieces(){
 const rail=[],glass=[],floor=[],obs=[],unit=new T.BoxGeometry(1,1,1).toNonIndexed(),up=new T.Vector3(0,1,0);
 function run(a,b,r=.042,d=8){const pa=new T.Vector3(...a),pb=new T.Vector3(...b),v=pb.clone().sub(pa),g=new T.CylinderGeometry(r,r,v.length(),d,1,false).toNonIndexed();
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize()));g.translate(...pa.lerp(pb,.5).toArray());rail.push(g);}
 function solidBox(x,y,z,sx,sy,sz,list){const g=unit.clone().scale(sx,sy,sz).translate(x,y,z);list.push(g);}
 function railLine(x0,z0,y0,x1,z1,y1){const L=Math.hypot(x1-x0,z1-z0),N=Math.ceil(L/1.50);
  for(const h of [.53,1.075])run([x0,y0+h,z0],[x1,y1+h,z1],h>.6?.044:.026);
  for(let i=0;i<=N;i++){const t=i/N,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t;run([x,y+.016,z],[x,y+1.075,z],.032);solidBox(x,y+.022,z,.105,.044,.105,rail);}
 }
 for(const side of [-1,1]){
  railLine(146,side*2.04,slope(146),170,side*2.04,slope(170));
  railLine(146.475,side*2.25,24.302,146.475,side*9,24.302);
  railLine(170,side*2.04,26.30,170,side*9,26.30);
  solidBox(170,26.85,side*5.52,.072,1.10,6.96,obs);
  for(const [lo,hi]of [[X0,C0],[C1,X1]]){
   railLine(lo,side*Z,Y,hi,side*Z,Y);solidBox((lo+hi)/2,Y+.55,side*Z,hi-lo,1.10,.072,obs);}
 }
 for(const x of [C0,C1]){
  railLine(x,-Z,Y,x,Z,Y);solidBox(x,Y+.55,0,.072,1.10,4.05,obs);
  solidBox(x,Y-.047,0,.092,.10,4.24,rail);}
 // The crossing is flush with existing seating floors and clears the ramp below.
 solidBox((C0+C1)/2,Y-.048,0,C1-C0,.096,4.24,glass);
 for(const z of [-1.99,0,1.99])solidBox((C0+C1)/2,Y-.102,z,C1-C0,.035,.06,rail);
 // Only its flat top is registered as ground. Guard volumes cannot become a floor.
 const base=new T.PlaneGeometry(C1-C0,4.24).rotateX(-Math.PI/2).translate((C0+C1)/2,Y,0).toNonIndexed();floor.push(base);
 return {rail,glass,floor,obs};
}
function bake(list){const g=mergeGeometries(list);for(const old of list)old.dispose();g.computeBoundingBox();g.computeBoundingSphere();return g;}
export function publicOverlookParts(){const p=pieces();return {rails:bake(p.rail),glass:bake(p.glass),ground:bake(p.floor),staticGuard:bake(p.obs)};}
function solid(col,name,g){if(col)placeServiceCollisions(col,name,g.attributes.position.array,[new T.Matrix4()],collisionTable,'public-overlook-');}
// Unshare this draw's indices so removal never changes another band or an owner range.
function retire(o,ordinals){if(!ordinals.length)return;const old=o.geometry,g=new T.BufferGeometry();
 for(const [n,a]of Object.entries(old.attributes))g.setAttribute(n,a);
 const ix=old.index?.clone()||new T.Uint32BufferAttribute(Uint32Array.from({length:old.attributes.position.count},(_,i)=>i),1);
 for(const i of ordinals){ix.setX(i+1,ix.getX(i));ix.setX(i+2,ix.getX(i));}g.setIndex(ix);
 for(const q of old.groups)g.addGroup(q.start,q.count,q.materialIndex);g.drawRange={...old.drawRange};g.userData={...old.userData};g.boundingBox=old.boundingBox;g.boundingSphere=old.boundingSphere;o.geometry=g;
}
function retireCollision(b,edits,nodes){const g=b.geometry,pos=g.attributes.position,ng=new T.BufferGeometry(),indices=g.index?.clone()??new T.Uint32BufferAttribute(Uint32Array.from({length:pos.count},(_,i)=>i),1);
 for(const k of edits){indices.setX(k+1,indices.getX(k));indices.setX(k+2,indices.getX(k));}
 ng.setAttribute('position',pos);ng.setIndex(indices);ng.boundingBox=g.boundingBox;ng.boundingSphere=g.boundingSphere;b.geometry=ng;b.bvh.geometry=ng;b.bvh.refit(nodes);}
function permitCrossing(col){
 if(!col)return 0;let changed=0;const window=new T.Box3(new T.Vector3(147.9,Y-.04,-2.10),new T.Vector3(170.06,Y+1.18,2.10));
 for(const b of col.bands.values()){const g=b.geometry;if(g.boundingBox&&!g.boundingBox.intersectsBox(window))continue;
  const edits=[],nodes=new Set();
  b.bvh.shapecast({intersectsBounds:trackRefit(nodes,q=>q.intersectsBox(window)),intersectsTriangle:(tri,id)=>{flatBox.setFromPoints([tri.a,tri.b,tri.c]);if(measuredKind(flatBox)==='upper')edits.push(id*3);return false;}});
  if(edits.length){retireCollision(b,edits,nodes);changed+=edits.length;}
 }return changed;
}
export function installPublicOverlookRails(scene,ship,colliders=ship.v2PreparedColliders,turn=null){
 return buildInTurns(overlook(scene,ship,colliders),turn);
}
function* overlook(scene,ship,colliders){
 if(scene.userData.publicOverlookRailsInstalled)return scene.userData.publicOverlookRailsInstalled;
 const stats={drawTriangles:0,rampTriangles:0,upperTriangles:0,landingTriangles:0,collisionTriangles:0,groundTriangles:0,crossing:{...OVERLOOK_CROSSING}};
 const roots=new Set([...(ship.v2PreparedBake?.bands?.values()||[]),ship.v2PreparedFacade,ship.v2PreparedHaze].filter(Boolean));const visited=new Set();
 for(const root of roots)root.traverse(o=>{if(visited.has(o))return;visited.add(o);const g=o.geometry,rs=g?.userData?.preparedRanges;if(!rs?.length||o.isInstancedMesh)return;
  const pp=g.attributes.position,ix=g.index,t=[];
  for(const r of rs){if(!meshNames.has(r.name))continue;for(let j=r.start*3;j<(r.start+r.count)*3;j+=3){
   const k=jv=>ix?ix.getX(j+jv):j+jv;A.fromBufferAttribute(pp,k(0));B.fromBufferAttribute(pp,k(1));C.fromBufferAttribute(pp,k(2));flatBox.setFromPoints([A,B,C]);
   const kind=r.name.startsWith('V2_observation_ramp_')?'ramp':measuredKind(flatBox);
   if(!kind)continue;t.push(j);stats[kind+'Triangles']++;}}
  retire(o,t);stats.drawTriangles+=t.length;
 });
 const col=colliders;stats.collisionTriangles=permitCrossing(col);stats.groundTriangles=permitCrossing(col?.v2Ground);
 const {rails,glass,ground,staticGuard}=publicOverlookParts();
 const root=new T.Group();root.name='Forum and garden overlook handrails';
 const frame=new T.Mesh(rails,new T.MeshStandardMaterial({name:'Observatory brushed rail',color:0x657982,metalness:.47,roughness:.37}));frame.name='Public overlook posts and handrails';
 const tread=new T.Mesh(glass,new T.MeshPhysicalMaterial({name:'Laminated glass crossing',color:0xabcfd6,transparent:true,opacity:.40,roughness:.32,metalness:.13,side:T.FrontSide,depthWrite:false}));
 tread.name='Deck 18 garden overlook glass crossing';root.add(frame,tread);scene.add(root);
 // A thin finished walking surface sits above the original sloped hex sheet;
 // the prepared ramp remains the sole ground surface.
 const skin=new T.BufferGeometry(),at=(x,z)=>[x,slope(x)+.016,z],nearX=146.003,farX=169.997,half=1.997;
 skin.setAttribute('position',new T.Float32BufferAttribute([at(nearX,-half),at(nearX,half),at(farX,half),at(nearX,-half),at(farX,half),at(farX,-half)].flat(),3));skin.computeVertexNormals();skin.computeBoundingSphere();skin.computeBoundingBox();
 const deck=new T.Mesh(skin,new T.MeshStandardMaterial({name:'Observation ramp deck',color:0xffffff,roughness:.76}));deck.name='V2_observatory_ramp_tread';deck.userData.noCollide=true;root.add(deck);
 solid(col,'guards',staticGuard);solid(col,'span',glass);solid(col?.v2Ground,'ground',ground);
 staticGuard.dispose();ground.dispose();
 // These three crossings can be installed independently. Each has both
 // a complete floor and its collision before the arrival hall draws again.
 yield;
 stats.gardenStairs=installGardenStairs(scene,roots,col,retire,retireCollision);
 yield;
 stats.loungeEntry=installObservationEntry(roots,col,retireCollision);
 scene.userData.publicOverlookRailsInstalled=stats;return stats;
}
