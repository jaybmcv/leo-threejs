import * as T from 'three';
import {contains} from '../plan/geometry-v2.js';
import {boundsFor} from './ship-fixture-geometry.js';
import {purposeModel} from './ship-fixture-purpose-models.js';
import {placeServiceCollisions} from './ship-fixture-service.js';
import records from './ship-fixture-purpose-bvh.json' with {type:'json'};
// Positions below are offsets from measured native furniture, in its current
// desktop position. The room register supplies only the floor and doorway.
const specs={
 'd01-workshop-5':['loadBench','Equipment_cabinet',2,'floor',0,[[0,3.2],[1.8,4.4],[-1.8,4.4],[0,7.8],[3,9],[-3,9],[0,11],[4,12],[-4,12],[0,15],[4,15],[-4,15]]],
 'd03-harvest-4':['grading','Countertop',4,'floor',Math.PI/2,[[2.5,0],[-2.5,0],[3.80,0],[-3.80,0],[5,2],[-5,2],[2.9,-3],[-2.9,-3]]],
 'd03-cold-6':['coldRack','Countertop',3,'floor',0,[[-4.65,1.8],[4.65,1.8],[-4.65,-1.8],[4.65,-1.8],[0,3.8],[0,-3.8],[-6.65,4.2],[6.65,4.2],[-6.65,-4.2],[6.65,-4.2]]],
 'd03-kitchen-5':['galleyPass','Countertop',4,'floor',0,[[0,3.65],[0,-3.65],[2.4,3.6],[-2.4,-3.6]]],
 'd04-air-1':['airFilters','P4_atmosphere_cabinet_core',4,'top',0,[[0,1.87],[0,-1.87],[0,.85],[0,-.85]]],
 'd05-ward-1':['careCart','Bedside_cabinet',6,'floor',0,[[1.22,0],[-1.22,0],[.5,1.12],[-.5,-1.12]]],
 'd07-reactor-1':['reactorCrowns','Shielded_power_module',3,'floor',0,[[0,-4.3],[0,4.3],[2.3,-5.3],[-2.3,-5.3],[2.3,5.3],[-2.3,5.3],[0,-7.2],[0,7.2]]],
 'd07-drivefeed-2':['pumpCutaway','Drive_feed_pump',6,'top',0,[[0,0],[0,-.39],[0,.39]]],
 'd07-enginecontrol-3':['conning','Console_body',4,'floor',0,[[1.87,-.18],[-1.87,-.18],[1.70,-1.2],[-1.70,-1.2],[2.37,1.40],[-2.37,1.40]]],
 'd07-engineworkshop-4':['shopVise','Engine_workbench',4,'top',0,[[-2.25,.34],[-2.2,-.30],[-1.7,.38]]],
 'd07-engineaccess-5':['inspection','Maintenance_staging',2,'top',0,[[0,0],[1.2,0],[-1.2,0]]],
 'd16-childcare-6':['maze','Play_rug',3,'top',0,[[0,.8],[-1.3,-.6],[1.3,-.6]]],
 'd16-training-aft':['briefing','P4_gaming_bar_countertop',1,'floor',Math.PI/2,[[3.1,0],[4.8,0],[3.5,2],[3.5,-2],[5.4,3],[5.4,-3],[7.9,1.4]]],
};
export const purposeAnchorFor=(id,name)=>specs[id]?.[1]===name;
// These work areas sit in measured clear spaces beside the eight native
// galley islands. Keep the central door axis and the transverse aisles free.
const galleyZones=[
 ['galleyRange',2,[[-129,54.4],[-101,56.6]]],
 ['breadRack',2,[[-126,47.2],[-107,58.6]]]
];
const identity=new T.Matrix4();
export function measurePurposeAnchors({objects,bands}){
 const out=new Map(),add=(id,n,b)=>{if(!purposeAnchorFor(id,n))return;let entries=out.get(id);if(!entries){entries=[];out.set(id,entries);}const C=b.getCenter(new T.Vector3());if(!entries.some(e=>e.c.distanceTo(C)<.05))entries.push({c:C,b});};
 const M=new T.Matrix4();
 for(const o of objects){if(!o.isInstancedMesh||!o.name.startsWith('P4_'))continue;const g=o.geometry;for(const r of o.userData.ownerRuns||[]){if(!purposeAnchorFor(r.room,o.name))continue;const b=g.boundingBox||boundsFor(g,0,g.index?.count||g.attributes.position.count);for(let i=r.start;i<r.start+r.count;i++){o.getMatrixAt(i,M);add(r.room,o.name,b.clone().applyMatrix4(M).applyMatrix4(o.matrixWorld));}}}
 for(const band of bands.values())for(const o of band.children){if(!o.geometry||o.isInstancedMesh)continue;const g=o.geometry;for(const r of g.userData.preparedRanges||[]){const own=r.patchOwner||r.owner||r.userData?.room,id=typeof own==='string'?own.split('|')[0]:own?.room;if(!purposeAnchorFor(id,r.name))continue;add(id,r.name,boundsFor(g,r.start*3,r.count*3).applyMatrix4(o.matrixWorld));}}
 return out;
}
export function addPurposeFixtures({layout,bands,colliders,anchors,mat,stats}){
 const groups=new Map(),results=[],misses=[],index=new Map([...(layout.rooms||[]),...(layout.fixedRooms||[])].map(r=>[r.id,r]));
 const blocked=(b)=>{for(const [t,inv]of colliders.near(b)){if(t.intersectsBox(b,inv||identity))return true;}return false;};
 const galleyTops=['prepBoard','plating'].map((role,v)=>['d03-kitchen-5',[role,'Countertop',4,'top',0,[[2.45,0]],null,v]]);
 const allSpecs=[...Object.entries(specs),...galleyZones.map(([role,goal,points])=>['d03-kitchen-5',[role,'Countertop',goal,'floor',0,[[0,0]],points]]),...galleyTops];
 for(const [id,[role,support,goal,mode,yaw,candidates,measured,parity]]of allSpecs){
  const r=index.get(id),as=anchors.get(id)||[],band=r&&(bands.get(r.deck-1)||bands.get(String(r.deck-1)));if(!band||!as.length||!colliders?.near){misses.push({id,reason:'native mount unavailable'});continue;}
  const f=purposeModel(role),g=f.geometry,placed=[],recordsHere=[];let candidatesTried=0;const skipped={},skip=n=>(skipped[n]=(skipped[n]||0)+1);
  // Spread repeated stations across the native equipment line, including its far side.
  as.sort((a,b)=>a.c.x-b.c.x||a.c.z-b.c.z);const first=as.length<2?[0]:Array.from({length:Math.min(goal,as.length)},(_,j)=>Math.round(j*(as.length-1)/Math.max(1,Math.min(goal,as.length)-1)));const order=[...new Set([...first,...as.keys()])];
  const gg=colliders.v2Ground||colliders;
  for(const a of order){if(placed.length>=goal)break;if(parity!==undefined&&a%2!==parity)continue;const e=as[a];const offsets=measured?measured.filter(([x,z])=>e===as.reduce((n,v)=>Math.hypot(x-v.c.x,z-v.c.z)<Math.hypot(x-n.c.x,z-n.c.z)?v:n)).map(([x,z])=>[x-e.c.x,z-e.c.z]):candidates;for(const [dx,dz]of offsets){
    candidatesTried++;if(placed.length>=goal)break;const x=e.c.x+dx,z=e.c.z+dz;let y=e.b.max.y;
    if(mode==='floor'){const floor=gg.raycast(new T.Ray(new T.Vector3(x,r.y+.30,z),new T.Vector3(0,-1,0)),.5);if(!floor||Math.abs(floor.point.y-r.y)>.15){skip('ground');continue;}y=floor.point.y;}
    const M=new T.Matrix4().makeRotationY(yaw).setPosition(x,y+.003,z),b=g.boundingBox.clone().applyMatrix4(M);
    if(![[b.min.x,b.min.z],[b.max.x,b.max.z],[b.min.x,b.max.z],[b.max.x,b.min.z]].every(p=>contains(r.polygon,p))){skip('perimeter');continue;}
    if(mode==='top'&&(b.min.x<e.b.min.x-.035||b.max.x>e.b.max.x+.035||b.min.z<e.b.min.z-.035||b.max.z>e.b.max.z+.035)){skip('mount');continue;}
    const door=r.door;if(door){const [u,v]=door.outward,Dx=x-door.center[0],Dz=z-door.center[2],along=-(Dx*u+Dz*v),across=Math.abs(-Dx*v+Dz*u);if(Math.hypot(Dx,Dz)<4.3||((mode==='floor'||role==='maze')&&along>0&&across<(door.width||3)*.5+1.25)){skip('door');continue;}}
    if(b.max.y>r.y+(r.height||3.6)-.10){skip('ceiling');continue;}
    const test=b.clone().expandByScalar(.055);test.min.y=Math.max(test.min.y,y+(mode==='floor'?.16:.095));
    if(test.max.y>test.min.y&&blocked(test)){skip('occupied');continue;}
    const spacing=(mode==='floor'?1.05:.42);if(recordsHere.some(k=>k.clone().expandByScalar(spacing).intersectsBox(b))){skip('spacing');continue;}
    placed.push(M);recordsHere.push(b);const c=b.getCenter(new T.Vector3());results.push({id,role,support,source:e.c.toArray(),base:[x,y+.003,z],target:c.toArray(),yaw,mode,size:b.getSize(new T.Vector3()).toArray(),triangles:g.index.count/3});if(id!=='d03-cold-6')break;
  }}
  if(placed.length){const o=new T.InstancedMesh(g,mat,placed.length);o.name='Ship_purpose_'+role;o.userData.shipFixtureFinish=true;o.userData.room=id;placed.forEach((m,i)=>o.setMatrixAt(i,m));o.computeBoundingBox();o.computeBoundingSphere();band.add(o);stats.staticDraws++;stats.rooms.add(id);placeServiceCollisions(colliders,role,f.collision,placed,records,'ship-purpose-');}else g.dispose();
  if(placed.length<goal)misses.push({id,role,placed:placed.length,requested:goal,candidatesTried,skipped});
 }
 stats.purposeFixtures=results;stats.purposeUnplaced=misses;return results;
}
