import {MeshBVH} from 'three-mesh-bvh';import {Colliders} from '../src/walk/collision.js';import {createKeelClub} from '../src/walk/keel-club.public.js';
import {createHash} from 'node:crypto';import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';import assert from 'node:assert/strict';
import * as T from 'three';import {MeshoptDecoder} from 'meshoptimizer/decoder';
import {createCanvas} from '@napi-rs/canvas';
import {workroomPart} from '../src/walk/ship-workroom-models.js';
import {checkWorkroomLayout,checkWorkroomModels} from './check-workroom-layout.mjs';
import {checkAssemblies} from './check-ship-assembly-alignment.mjs';
import {createShipFixtureFinish} from '../src/walk/ship-fixture-finish.js';
import {applyDesktopRoomRelayout} from '../src/walk/ship-fixture-room-relayout.js';
import {stationModel,stationsForRoom} from '../src/walk/ship-fixture-stations.js';

import {equipmentPart,equipmentNativeNames} from '../src/walk/ship-fixture-equipment.js';
import {publicPiece} from '../src/walk/ship-public-fittings.js';
import {fieldPart} from '../src/walk/ship-flight-bay.js';
import {harvestPart} from '../src/walk/ship-harvest-fittings.js';
import {quietPart} from '../src/walk/ship-quiet-bays.js';
import {portPart} from '../src/walk/ship-terminal-desks.js';
import {dispatchPart} from '../src/walk/ship-dispatch-desks.js';
import {makerPart} from '../src/walk/ship-maker-rooms.js';
import {bevelBox,boundsFor} from '../src/walk/ship-fixture-geometry.js';
import register from '../src/plan/ship-finish-register.json' with {type:'json'};
const labels={white:'White Refit',flight:'Flight Test',liner:'Ocean Liner',observatory:'Observatory',preserve:'Preserve'};
const lookup=(id,d)=>labels[register.rooms[id]||register.decks[d]];
{
 const standard=stationModel('lounge'),ring=stationModel('lounge',true);
 assert.deepEqual(ring.collision,standard.collision);
 assert.deepEqual(ring.sits,standard.sits);
 assert.deepEqual(ring.geometry.boundingBox,standard.geometry.boundingBox);
 assert(ring.geometry.attributes.uv.array.every(Number.isFinite));
 ring.geometry.dispose();standard.geometry.dispose();
}
const root=new T.Group(),ship={root,v2PreparedBake:{bands:new Map()}},layout=JSON.parse(fs.readFileSync(new URL('../output/leo-interior-v02/layout.json',import.meta.url)));
const tri=g=>(g.index?.count??g.attributes.position.count)/3,cv=()=>createCanvas(16,16);
const checkG=g=>{assert(g.attributes.position.count);for(const name of ['position','normal','uv'])for(const v of g.attributes[name].array)assert(Number.isFinite(v));for(const v of g.index.array)assert(v<g.attributes.position.count);};
const bev=bevelBox(1,.25,.7,.05);assert.equal(tri(bev),44);const vv=[new T.Vector3(),new T.Vector3(),new T.Vector3()];for(let i=0;i<bev.index.count;i+=3){for(let j=0;j<3;j++)vv[j].fromBufferAttribute(bev.attributes.position,bev.index.getX(i+j));const v=vv[1].clone().sub(vv[0]).cross(vv[2].clone().sub(vv[0]));assert(v.dot(vv[0])>0);}
const native=process.argv.find(x=>x.startsWith('--native='))?.slice(9);
const report=process.argv.find(x=>x.startsWith('--report='))?.slice(9);
const protectedCraft=new Set(),protectedTemplates=new Map();
const byteHash=a=>createHash('sha256').update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
let colliders=null,keelClub=null;const tags=new Map(),before=new Map(),ids=new Set(),mats=new Map(),geos=new Map(),keepGlass=[];
if(native){
 const unpack=b=>b[0]===40?zlib.zstdDecompressSync(b):zlib.gunzipSync(b),read=n=>fs.readFileSync(path.join(native,n));
 const m=JSON.parse(unpack(read('world.bin'))),starts=[],parts=new Map();let cursor=0;for(const p of m.parts){starts.push(cursor);cursor+=p.bytes;}
 const part=i=>{if(!parts.has(i))parts.set(i,unpack(read(m.parts[i].name)));return parts.get(i);};
 const arrays=new Map();await MeshoptDecoder.ready;
 const decode=id=>{if(arrays.has(id))return arrays.get(id);const r=m.arrays[id];let bytes;
  if(!r.bytes)bytes=new Uint8Array();else{const i=r.part??starts.findLastIndex(s=>s<=r.start),off=r.offset??r.start-starts[i];
   if(off+r.bytes<=part(i).length)bytes=part(i).subarray(off,off+r.bytes);else{bytes=new Uint8Array(r.bytes);let k=0,j=i,st=off;while(k<bytes.length){const avail=part(j),size=Math.min(bytes.length-k,avail.length-st);bytes.set(avail.subarray(st,st+size),k);k+=size;j++;st=0;}}}
  let a;if(r.encoding){const out=new Uint8Array(r.count*r.stride);if(r.count)(r.encoding==='meshopt-sequence'||r.encoding==='meshopt-tuple'?MeshoptDecoder.decodeIndexSequence:MeshoptDecoder.decodeVertexBuffer)(out,r.count,r.stride,bytes);
   if(r.encoding==='meshopt-tuple'){const dict=decode(r.dictionary),v=new Uint32Array(dict.buffer,dict.byteOffset,dict.byteLength/4),codes=new Uint32Array(out.buffer),w=new Uint32Array(r.decodedBytes/4);for(let i=0;i<codes.length;i++)for(let j=0;j<3;j++)w[i*3+j]=v[codes[i]*3+j];a=new Float32Array(w.buffer);}else if(r.rawStride===r.stride)bytes=out;else{bytes=new Uint8Array(r.decodedBytes);for(let i=0;i<r.count;i++)for(let j=0;j<r.rawStride;j++)bytes[i*r.rawStride+j]=out[i*r.stride+j];}}
  const Type=globalThis[r.type];if(!a){if(bytes.byteOffset%Type.BYTES_PER_ELEMENT)bytes=Uint8Array.from(bytes);a=new Type(bytes.buffer,bytes.byteOffset,bytes.byteLength/Type.BYTES_PER_ELEMENT);}
  arrays.set(id,a);return a;};
 const make=n=>{if(!geos.has(n.geometry)){const raw=m.geometries[n.geometry],g=new T.BufferGeometry();for(const [k,a] of Object.entries(raw.attributes))g.setAttribute(k,new T.BufferAttribute(decode(a.array),a.itemSize,a.normalized));if(raw.index!==null)g.setIndex(new T.BufferAttribute(decode(raw.index),1));g.boundingBox=raw.bounds?new T.Box3(new T.Vector3(...raw.bounds[0]),new T.Vector3(...raw.bounds[1])):null;g.boundingSphere=raw.sphere?new T.Sphere(new T.Vector3(...raw.sphere[0]),raw.sphere[1]):null;g.userData=raw.userData;geos.set(n.geometry,g);}
  if(!mats.has(n.material)){const mtl=m.materials[n.material];mats.set(n.material,new T.MeshStandardMaterial({name:mtl.name,transparent:!!mtl.transparent}));}
  const g=geos.get(n.geometry),ma=mats.get(n.material),o=n.instanceMatrix!=null?new T.InstancedMesh(g,ma,n.count):new T.Mesh(g,ma);
  if(o.isInstancedMesh)o.instanceMatrix.array.set(decode(n.instanceMatrix));o.name=n.name;o.userData=n.userData;o.visible=n.visible;return o;};
 const isDeckTwoCraft=n=>n.userData?.v2Deck===2&&n.userData?.ownerRuns?.some(r=>r.component?.includes('-escape-'));
 for(const n of m.source.nodes)if(n.instanceMatrix!=null&&(isDeckTwoCraft(n)||publicPiece(n.name)||makerPart(n.name)||dispatchPart(n.name)||portPart(n.name)||quietPart(n.name)||harvestPart(n.name)||fieldPart(n.name)||workroomPart(n.name)||equipmentPart(n.name)||/^(Cabin_v2_(?:fit_Residential_|mattress)|P4_(?:sofa_arm|sofa_plinth|tool$|cabinet_handle|e_stage_platform|e_stage_screen|e_foyer_counter|tool_panel|keyboard_case|bookshelf_body|atmosphere_cabinet_core|atmosphere_terminal_shelf|counter|oven|workbench|suit_locker|desk_|cold_cabinet|crew_locker|prep_bench|wash_bench|steriliser|p6_service_cabinet|table_|kitchen_|community_table|rack_shelf|play_table|bookshelf_shelf|low_table|seat_|shuttle_seat_|shuttle_headrest|lounger_|treatment_|cot_))/.test(n.name))){const o=make(n);root.add(o);tags.set(o,o.geometry);if(isDeckTwoCraft(n)){protectedTemplates.set(o,{geometry:o.geometry,material:o.material,count:o.count,matrix:byteHash(o.instanceMatrix.array),ranges:JSON.stringify(o.userData.ownerRuns)});for(const r of o.userData.ownerRuns)if(r.component?.includes('-escape-'))protectedCraft.add(r.component);}if(n.name.startsWith('Cabin'))for(const id of n.userData.cabinIds||[])ids.add(id);}
 for(const [k,band] of m.bands){const grp=new T.Group();grp.userData=band.nodes[0].userData;ship.v2PreparedBake.bands.set(k,grp);
  for(const n of band.nodes){const raw=m.geometries[n.geometry],rs=raw?.userData?.preparedRanges;if(!rs?.some(r=>/^(d20-|d16-dining-7|d07-enginecontrol-3|d04-control-8|d14-(laundry|parcels)-aft)/.test(r.patchOwner||r.owner?.room||r.owner)||r.patchOwner==='d16-arena-1|source'||r.patchOwner==='d03-kitchen-5|source'||equipmentNativeNames.has(r.name)||/Crown_bar_worktop|Shared_telescope_base|Crown_lounge_table|Crown_curved_banquette|stair|tread|seat|counter|table|locker|worktop|bench|cabinet|^Mattress$|Transit_handrail|Engine_inspection_hatch|Pump_skid|Helm_mode_strip|V2_guard_glass|^Shelf$|Mission_equipment_case|Supply_crate/i.test(r.name)))continue;const o=make(n);grp.add(o);before.set(o,{tri:tri(o.geometry),ranges:o.geometry.userData.preparedRanges});if(rs.some(r=>r.name==='V2_guard_glass'))keepGlass.push(o);}
 }
 colliders=new Colliders();keelClub=createKeelClub({v2Layout:true});
 const bv=d=>{const r=m.geometries[d.geometry],g=new T.BufferGeometry();const a=r.attributes.position;g.setAttribute('position',new T.BufferAttribute(decode(a.array),3,a.normalized));if(r.index!==null)g.setIndex(new T.BufferAttribute(decode(r.index),1));
  return MeshBVH.deserialize({version:d.version,roots:d.roots.map(k=>{const a=decode(k);return a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength);}),index:d.index===null?null:decode(d.index),indirectBuffer:d.indirect===null?null:decode(d.indirect)},g,{setIndex:false});};
 for(const [key,d] of m.colliders.bands.filter(([k])=>k>=1&&k<=20)){const bvh=bv(d);colliders.bands.set(key,{bvh,geometry:bvh.geometry});}
 colliders.addInstances=()=>{throw Error("Prepared replay forbids instance compilation");};
 const relevant=layout.rooms.filter(r=>stationsForRoom(r).length||r.id.includes('housekeeping')||/^neighborhood-\d+-(laundry|linen|parcels)$/.test(r.id)).map(r=>new T.Box3(new T.Vector3(r.x-r.width/2,r.y+.005,r.z-r.depth/2),new T.Vector3(r.x+r.width/2,r.y+2,r.z+r.depth/2)));
 for(const gr of m.colliders.groups){const items=gr.items.map(it=>{const [a,b]=it.box.$box3,box=new T.Box3(new T.Vector3(...a),new T.Vector3(...b));return {box,inverse:new T.Matrix4().fromArray(it.inverse.$matrix4),matrix:new T.Matrix4().fromArray(it.matrix.$matrix4)};});if(!items.some(i=>relevant.some(b=>b.intersectsBox(i.box))))continue;
 colliders.groups.push({name:gr.name,bvh:bv(gr.bvh),items,cells:new Map(gr.cells.map(([k,v])=>[k,v.map(j=>items[j])]))});}
 if(process.argv.includes('--relayout')){
  ship.v2PreparedRest=m.rest.filter(s=>s.room==='d16-arena-1').map(s=>({...s,point:new T.Vector3(...s.point.$vector3),facing:s.facing?.$vector3?new T.Vector3(...s.facing.$vector3):null}));
  ship.v2PreparedColliders=colliders;colliders.v2Ground=new Colliders();for(const [k,d] of m.colliders.ground.bands.filter(([k])=>[2,3,15,16].includes(k))){const tree=bv(d);colliders.v2Ground.bands.set(k,{geometry:tree.geometry,bvh:tree});}
  const arena=layout.rooms.find(r=>r.id==='d16-arena-1'),galley=layout.rooms.find(r=>r.id==='d03-kitchen-5'),base=arena.center,world=(o,x,y,z)=>new T.Vector3(o[0]+x,o[1]+y,o[2]+z);
  const down=(o,x,z)=>{const p=world(o,x,1.58,z),h=colliders.raycast(new T.Ray(p,new T.Vector3(0,-1,0)),1.75);return h?+(h.point.y-o[1]).toFixed(3):null;},wall=(o,x,z)=>{const p=world(o,x,1.28,z);return colliders.overlaps(new T.Line3(p,p.clone().add(new T.Vector3(0,.1,0))),.12);};
  const readings=()=>({oldStandee:wall(base,-32.55,-1.20),sideStandee:wall(base,4.8,15.50),doorCentre:wall(base,0,16.80),cardAtDoor:wall(base,-1.10,16.8),stageAtFront:down(base,4,7.6),oldOuterStage:down(base,15.3,2),originalPartition:wall(base,-19,9.08),tierAtSide:down(base,-11.32,3),oldCabinet:wall(galley.center,0,-14.47),relocatedCabinet:wall(galley.center,4,-11.27),frontStageStep:down(base,4,8.52)});
  const before=readings(),r=applyDesktopRoomRelayout({ship,manifest:m},layout),after=readings();console.log('Native room transform',JSON.stringify({before,after,r}));assert(r.visual.turn&&r.visual.gallery&&r.visual.entrance&&r.visual.partition&&r.visual.cabinet&&r.ground.turn&&r.collision.turn&&r.seats>50);assert.equal(before.oldStandee,true);assert.equal(after.oldStandee,false);assert.equal(after.sideStandee,true);assert.equal(after.doorCentre,false);assert.equal(after.cardAtDoor,false);assert.equal(before.originalPartition,true);assert.equal(after.originalPartition,false);assert.equal(before.oldCabinet,true);assert.equal(after.oldCabinet,false);assert.equal(after.relocatedCabinet,true);assert(Math.abs(after.stageAtFront-.45)<.02);assert(Math.abs(after.frontStageStep-.22)<.02);assert(after.oldOuterStage<.12);assert(after.tierAtSide>.65);if(process.env.ROOM_REFIT_REPORT)fs.writeFileSync(process.env.ROOM_REFIT_REPORT,JSON.stringify({before,after,r},null,2));
 }
 parts.clear();arrays.clear();
}else{
 const add=(name,rooms,d,count)=>{const g=new T.BoxGeometry(.72,.84,.5);g.computeBoundingBox();g.computeBoundingSphere();const o=new T.InstancedMesh(g,new T.MeshStandardMaterial(),count);o.name=name;o.userData={phase4:true,v2Deck:d,ownerRuns:rooms.map((room,start)=>({start,count:1,room})),roomOwners:rooms};for(let i=0;i<count;i++)o.setMatrixAt(i,new T.Matrix4().makeTranslation(i*4,0,0));root.add(o);tags.set(o,g);return o;};
 add('P4_desk_cabinet',['d01-spares-aft','d01-launch-d-36'],1,2);add('P4_seat_back',['d02-new-2'],2,1);
}
const keelBaseline=keelClub?.group.children.map(o=>[o,o.geometry,o.material]);const targets={'d01-cargo-2':'Secured_cargo_container','d01-stores-3':'Supply_crate','d05-pharmacy-3':'Supply_crate','d03-stores-7':'Supply_crate','d04-water-2':'Water_treatment_vessel','d02-security-2':'Tray_conveyor','d01-launch-d-17':'P4_pallet','d03-launch-d-06':'P4_desk_top','d04-launch-d-01':'P4_cold_cabinet','d20-data-6':'Flight_computer_rack','d20-briefing-5':'Meeting_table','d02-launch-d-04':'P4_seat_cushion','d16-voyage-forum-bow':'P4_e_lectern'};
const inspection={};if(process.env.FITTING_INSPECT)for(const [m] of before)for(const r of m.geometry.userData.preparedRanges||[]){const id=String(r.patchOwner||'').split('|')[0];if(!['d16-arena-1','d03-kitchen-5'].includes(id)||!r.count)continue;const b=boundsFor(m.geometry,r.start*3,r.count*3);const record=((inspection[id]??={})[r.name]??=[]);record.push([r.source,r.count,b.min.toArray(),b.max.toArray()]);}if(process.env.FITTING_INSPECT)fs.writeFileSync(process.env.FITTING_INSPECT,JSON.stringify(inspection));
const probes={},spot=(id,name,b)=>{if(targets[id]!==name)return;const r=layout.rooms.find(r=>r.id===id),point=b.getCenter(new T.Vector3()),at=new T.Vector3(...r.door.center);let score=point.distanceTo(at)+Math.abs(point.y-r.y-1.38)*1.9;if(probes[id]?.score<=score)return;probes[id]={id,name,score,floor:r.y,point:point.toArray(),size:b.getSize(new T.Vector3()).toArray(),door:at.toArray()};};
for(const [mesh] of before)for(const r of mesh.geometry.userData.preparedRanges||[]){const id=String(r.patchOwner||'').split('|')[0];if(targets[id]===r.name)spot(id,r.name,boundsFor(mesh.geometry,r.start*3,r.count*3));}
for(const [o,g] of tags)if(o.name.startsWith('P4_')){for(const r of o.userData.ownerRuns||[])if(targets[r.room]===o.name){for(let i=r.start;i<r.start+r.count;i++){const M=new T.Matrix4();o.getMatrixAt(i,M);spot(r.room,o.name,(g.boundingBox||boundsFor(g,0,g.index.count)).clone().applyMatrix4(M));}}}
if(native){checkAssemblies(tags.keys());checkWorkroomLayout(tags.keys());}
const phone=createShipFixtureFinish({phone:true,ship,layout,finishForRoom:lookup,canvasFactory(){assert.fail('phone created desktop artwork');}});
assert.equal(phone.material,undefined);
assert.deepEqual(phone.stats.equipment,{});
// Identify the prepared plan independently, before the finish replaces the joinery.
const hasWindowBooths=[...ship.v2PreparedBake.bands.values()].some(group=>
 group.children.some(o=>o.geometry?.userData?.preparedRanges?.some(r=>r.name==='Bay_screen')));
const t0=performance.now(),{stats,material}=createShipFixtureFinish({ship,layout,colliders,keelClub,finishForRoom:lookup,canvasFactory:cv});const elapsed=performance.now()-t0;assert(material.map.image.width===768);
import {observatoryTableMaterial} from '../src/walk/ship-observatory-fittings.js';
import {pendantMaterial} from '../src/walk/ship-practical-lighting.js';
const lamps=observatoryTableMaterial(material),touchSets={};let changed=0;
assert.equal(lamps.map,material.map);
const expectedMaterial=o=>o.name==='P4_pendant_shade'?pendantMaterial(material):o.name==='P4_low_table'&&o.userData.ownerRuns?.every(r=>['waiting','reading','overlook'].some(k=>stats.equipment[r.room]?.[k+'/table']))?lamps:material;
for(const [o,old] of tags){if(protectedTemplates.has(o))assert.equal(o.geometry,old,'Deck 2 craft fixture touched');if(o.geometry!==old){changed++;assert.equal(o.material,expectedMaterial(o));checkG(o.geometry);}}
// Split batches can have geometry absent from the original instance list.
for(const o of root.children.filter(o=>o.name.startsWith('P4_')&&(o.material===lamps||o.material===material||o.material===pendantMaterial(material)))){
 assert.equal(o.material,expectedMaterial(o));checkG(o.geometry);
}
for(const o of root.children.filter(o=>o.name.startsWith('P4_'))){const total=o.userData.ownerRuns.reduce((n,r)=>n+r.count,0);assert.equal(total,o.count);for(const r of o.userData.ownerRuns){const look=lookup(r.room,o.userData.v2Deck);if(look==='Preserve'||r.component?.startsWith('d2-escape-'))assert.notEqual(o.material,material);if(o.material===material)(touchSets[o.userData.v2Deck]??=new Set()).add(r.room);}}
const signaturePositions={};let staticGeometry=0;for(const group of ship.v2PreparedBake.bands.values())for(const mesh of group.children){if(/^Ship_cafe_\d+_diffusers$/.test(mesh.name)){signaturePositions[mesh.name]=mesh.geometry.boundingBox.getCenter(new T.Vector3()).toArray();}if(mesh.material===material){checkG(mesh.geometry);staticGeometry+=tri(mesh.geometry)*(mesh.isInstancedMesh?mesh.count:1);continue;}if(!before.has(mesh))continue;
 const orig=before.get(mesh),after=mesh.geometry.userData.preparedRanges;
 for(const r of after){assert(r.start>=0&&r.count>=0&&r.start+r.count<=tri(mesh.geometry));}
 for(const name of ['Lift_side_enclosure','Stair_outer_wall']){assert.equal(after.filter(r=>r.name===name).reduce((v,r)=>v+r.count,0),orig.ranges.filter(r=>r.name===name).reduce((v,r)=>v+r.count,0));}
}
for(const [obj,p] of protectedTemplates){assert.equal(obj.geometry,p.geometry);assert.equal(obj.material,p.material);assert.equal(obj.count,p.count);assert.equal(byteHash(obj.instanceMatrix.array),p.matrix);assert.equal(JSON.stringify(obj.userData.ownerRuns),p.ranges);}
assert(changed>0);
const result={...stats,probes,deck2PreservedCraft:[...protectedCraft].sort(),deck2UnchangedTemplateBatches:protectedTemplates.size,signaturePositions,rooms:[...stats.rooms].sort(),craft:[...stats.craft].sort(),cabins:stats.cabins.size,deckP4Rooms:Object.fromEntries(Object.entries(touchSets).map(([d,ids])=>[d,ids.size])),staticGeometry,elapsedMs:+elapsed.toFixed(1),nativeFixtureMeshesChanged:changed,manifest:native?path.join(native,'world.bin'):null};
if(native){assert.equal(stats.telescopeOptics,1);assert.equal(stats.crownCoffeeService,1);assert.equal(stats.equipment['crown-lounge'].Crown_bar_stool_seat,8);assert.equal(stats.equipment['d05-pharmacy-3']['crate/medical'],360);assert.equal(stats.stations.filter(s=>s.room==='d05-rehabilitation-bow').length,36);assert.equal(stats.stations.filter(s=>s.room==='d20-recovery-aft').length,6);for(const group of colliders.groups.filter(g=>g.name.startsWith('ship-room-equipment-'))){for(const item of group.items){const bounds=group.bvh.geometry.boundingBox.clone(),vp=new T.Vector3((bounds.min.x+bounds.max.x)/2,bounds.min.y+.06,bounds.min.z+.09).applyMatrix4(item.matrix);const test=new T.Box3().setFromCenterAndSize(vp,new T.Vector3(1,.30,1));assert([...colliders.near(test)].some(([tree])=>tree===group.bvh));}}assert.equal(protectedCraft.size,20);assert.equal(protectedTemplates.size,35);assert.equal(stats.cabins.size,5028);assert.equal(stats.craft.size,80);assert(stats.rooms.size>100);assert(stats.stairFaces>1000);assert(stats.stairGlassFaces>100);assert(stats.guardPosts>100);assert.equal(stats.keelSteps,0);assert.equal(stats.keelBenches,0);assert.deepEqual(keelClub.group.children,keelBaseline.map(([o])=>o));for(const [o,g,m] of keelBaseline){assert.strictEqual(o.geometry,g);assert.strictEqual(o.material,m);}assert.equal(colliders.groups.filter(g=>g.name.startsWith("ship-finish-service-")).reduce((n,g)=>n+g.items.length,0),stats.serviceRooms.length);for(const group of colliders.groups.filter(g=>g.name.startsWith("ship-finish-service-"))){const item=group.items[0],w=new T.Vector3(0,.4,-.34).applyMatrix4(item.matrix);assert(colliders.overlaps(new T.Line3(w,w.clone().add(new T.Vector3(0,.06,0))),.16));}assert.equal(stats.signatureRooms.length,9);assert.equal(stats.helmStations,2);assert(stats.littleOrbitsSill);assert.equal(stats.expeditionRacks,18);assert.equal(stats.expeditionCrates,324);assert.equal(stats.expeditionCases,16);assert(stats.landingGlassFaces>0&&stats.landingGuardRuns>0);const untouched=keepGlass.flatMap(o=>o.geometry.userData.preparedRanges).filter(r=>r.name==="V2_guard_glass").reduce((s,r)=>s+r.count,0);const originalGuards=keepGlass.flatMap(o=>before.get(o).ranges).filter(r=>r.name==='V2_guard_glass').reduce((n,r)=>n+r.count,0);assert.equal(untouched+stats.landingGlassFaces,originalGuards);assert(untouched>0);assert.equal(stats.serviceRooms.length+stats.serviceOccupied.length,130);assert(stats.serviceRooms.length>0);}
if(native){
 checkWorkroomModels(stats.equipment);
 assert.equal(stats.workroomBases,692);
 // The hull-side extension adds three complete rack assemblies at Spare-parts racks.
 const racks=stats.equipment['d01-new-6'];
 for(const [part,count] of Object.entries({rack_back:9,rack_post:18,rack_shelf:27}))
  assert.equal(racks['workroom/couplings/'+part],count,part);
 const studies=stats.studies;
 assert.equal(stats.flightPrints,6);
 const field={
  'd01-new-2':{rover_body:1,rover_canopy:1,rover_wheel:4,suit_body:3,suit_visor:3,suit_boot:6,wheelBench:4,wheelKit:12},
  'd01-new-4':{sofa_plinth:4,sofa_arm:8,seat_back:10,low_table:4,bookshelf_body:2,book_spine:48},
  'd01-launch-d-04':{meterBench:24,meterKit:72}
 };
 for(const [id,counts] of Object.entries(field))for(const [part,n] of Object.entries(counts))
  assert.equal(stats.equipment[id]['field/'+part],n,id+' '+part);
 for(const [id,items] of Object.entries(stats.equipment))
  if(Object.keys(items).some(k=>k.startsWith('field/')))assert(id in field,id);
 const harvest={'07':['citrus',16],'18':['greens',3],'28':['root',1],'06':['growth',16],'14':['quality',6],'17':['flora',6],'27':['orchard',5]};
 for(const [suffix,[part,n]] of Object.entries(harvest)){
  const id='d03-launch-d-'+suffix,items=stats.equipment[id];
  assert.equal(items['harvest/'+part],n,id);
  if(['07','18','28'].includes(suffix))assert.equal(items['harvest/head'],n*3,id);
  else assert.equal(items['harvest/display'+part],n,id);
 }
 for(const [id,items] of Object.entries(stats.equipment))
  if(Object.keys(items).some(k=>k.startsWith('harvest/')))assert(id.startsWith('d03-launch-d-')&&id.slice(-2) in harvest,id);
 const refuge={
  'd05-counseling-7':Object.fromEntries(['sand','sea'].flatMap(t=>Object.entries({partition:4,carpet:4,chair:16,conference:4,foot:64,back:8,backReverse:8}).map(([k,n])=>[t+'/'+k,n]))),
  'd05-new-2':{'shell/settee':1,'shell/linen':12,'shell/storage':2,'shell/shelf':6,'shell/cradle':1,'shell/post':4,'shell/rail':2,'shell/cotPad':1,'shell/reception':1,'shell/receptionTop':1},
  'd04-new-6':{'rust/settee':4,'rust/tea':4,'rust/case':2,'rust/books':48,'rust/writing':2},
  'd05-new-7':{'moss/settee':4,'moss/tea':4,'moss/case':2,'moss/books':48,'moss/writing':2}
 };
 for(const [id,counts] of Object.entries(refuge))for(const [part,n] of Object.entries(counts))
  assert.equal(stats.equipment[id]['quiet/'+part],n,id+' '+part);
 for(const [id,items] of Object.entries(stats.equipment))
  if(Object.keys(items).some(k=>k.startsWith('quiet/')))assert(id in refuge,id);
 assert.deepEqual(stats.systemsBay,{chairs:14,terminals:10,displays:5,tables:1,charts:35});
 assert.deepEqual(stats.counterPlates,{help:18,guide:13,crew:4,check:3,lost:6,docs:3});
 const desks={'02':['help',18],'03':['guide',9],'14':['crew',3],'15':['check',3],'17':['guide',3],'19':['lost',6],'20':['docs',2],'25':['crew',1],'27':['guide',1],'30':['docs',1]};
 for(const [suffix,[kind,n]] of Object.entries(desks)){
  const id='d02-launch-d-'+suffix,items=stats.equipment[id];
  assert.equal(items['port/desk/'+kind],n,id);
  assert.equal(items['port/drawers'],n,id);
  for(const part of ['seat','back'])assert.equal(items['port/'+part+'/'+kind],n+2,id);
 }
 for(const [id,items] of Object.entries(stats.equipment))
  if(Object.keys(items).some(k=>k.startsWith('port/')))assert(id.startsWith('d02-launch-d-')&&id.slice(-2) in desks,id);
 assert.deepEqual(stats.dispatchModels,{gantry:3,hauler:3,line:2,parcel:4});
 const briefs={'d01-launch-d-11':8,'d01-new-3':4};
 for(const [id,n] of Object.entries(briefs)){
  const items=stats.equipment[id];
  for(const part of ['frame','instrument','pedestal'])assert.equal(items['dispatch/'+part],n,id+' '+part);
  for(const part of ['seat','back','foot'])assert.equal(items['dispatch/'+part],n+(id==='d01-new-3'?0:2),id+' '+part);
 }
 for(const [part,n] of Object.entries({rack:3,shelf:9,case:18,end:6}))assert.equal(stats.equipment['d01-new-3']['dispatch/'+part],n,part);
 for(const [id,items] of Object.entries(stats.equipment))
  if(Object.keys(items).some(k=>k.startsWith('dispatch/')))assert(id in briefs,id);
 const alcoves={'d01-launch-d-34':'freight','d01-launch-d-35':'packing',
  'd04-launch-d-28':'gears','d05-launch-d-35':'shore','d05-launch-d-36':'wheels'};
 assert.deepEqual(stats.alcoveWalls,Object.fromEntries(Object.entries(alcoves).map(([id,k])=>[id,k==='post'?5:3])));
 for(const [id,k] of Object.entries(alcoves))for(const part of ['foot','seat','back'])
  assert.equal(stats.equipment[id]['alcove/'+k+'/'+part],2,id);
 assert.deepEqual(stats.orchard,{models:[3,3,3,3],frames:8,prints:20});
 assert.deepEqual(stats.packRooms,{open:80,covered:54,returns:18,desk:8,readers:8});
 const packers={'01':45,'04':16,'11':6,'12':0,'16':4,'22':3,'26':2};
 for(const [code,n] of Object.entries(packers)){
  const id='d03-launch-d-'+code,items=stats.equipment[id];
  for(const k of ['seat','back','foot'])assert.equal(items['packing/'+k],n?2:10,id);
  if(n){
   assert.equal(items['packing/pallet'],n,id);
   assert.equal(items['packing/'+(['11','22'].includes(code)?'return':'produce')],n*2,id);
  }else for(const k of ['reader','desk','drawers'])assert.equal(items['packing/'+k],8,id);
 }
 const stores={
  'd01-launch-d-08':['mail',10],'d01-launch-d-10':['cargo',9],
  'd02-launch-d-10':['liner',4],'d02-launch-d-22':['liner',3],
  'd05-launch-d-07':['linen',14],'d05-launch-d-18':['linen',6],'d05-launch-d-30':['linen',5]
 };
 assert.deepEqual([...stats.storePrints].sort(),Object.keys(stores).sort());
 assert.deepEqual(stats.stores.typeIndex,{mail:20,cargo:18,liner:14,linen:50});
 for(const [id,[kind,n]] of Object.entries(stores)){
  const counts=kind==='linen'?{rack:n,folds:2*n,bin:2*n}:{skid:n,case:2*n};
  assert.equal(stats.stores.counts[id],n*2);
  for(const [k,v] of Object.entries({...counts,foot:2,back:2,seat:2}))assert.equal(stats.equipment[id]['stores/'+kind+'/'+k],v,id+' '+k);
 }
 const inspection={'d01-launch-d-09':10,'d02-launch-d-07':9,
  'd04-launch-d-10':10,'d04-launch-d-12':14,'d04-launch-d-21':6,'d04-launch-d-23':2};
 assert.deepEqual(stats.inspection,{models:[4,3,3,9,8,8,8,8],rooms:inspection});
 for(const [id,n] of Object.entries(inspection)){
  const suite=id.startsWith('d01')?'flight':id.startsWith('d02')?'liner':'service';
  const items=stats.equipment[id],prefix='inspection/'+suite+'/';
  for(const k of ['foot','seat','back'])assert.equal(items[prefix+k],n+2,id);
  for(const k of ['frame','instrument','pedestal'])assert.equal(items[prefix+k],n,id);
 }
 const motion={'d05-launch-d-20':4,'d05-launch-d-26':4,'d05-launch-d-32':2};
 assert.deepEqual(stats.movement,{models:[2,2,3,3],prints:23});
 for(const [id,n] of Object.entries(motion)){
  const items=stats.equipment[id];
  for(const k of ['seat','back','foot'])assert.equal(items['movement/'+k],n+2,id);
  for(const k of ['reader','desk','drawers'])assert.equal(items['movement/'+k],n,id);
 }
 const workshops={
  'd04-launch-d-05':24,'d04-launch-d-07':15,'d04-launch-d-09':6,'d04-launch-d-15':6,
  'd04-launch-d-16':8,'d04-launch-d-18':6,'d04-launch-d-20':6,
  'd05-launch-d-03':30,'d05-launch-d-12':5,'d05-launch-d-14':4,'d05-launch-d-19':3,
  'd05-launch-d-24':4,'d05-launch-d-31':2
 };
 assert.deepEqual(stats.workshopSamples,workshops);
 for(const [id,n] of Object.entries(workshops)){
  const prefix='serviceBay/'+(id.startsWith('d04-')?'marine/':'care/');
  for(const part of ['case','top','board','tools'])
   assert.equal(stats.equipment[id][prefix+part],n*(part==='tools'?3:1),id+' '+part);
 }
 const orchard={'d03-launch-d-13':8,'d03-launch-d-24':4};
 for(const [id,n] of Object.entries(orchard)){
  for(const part of ['foot','seat','back'])assert.equal(stats.equipment[id]['fruitStudy/'+part],n+2,id);
  for(const part of ['desk','drawers','reader'])assert.equal(stats.equipment[id]['fruitStudy/'+part],n,id);
 }
 for(const [id,items] of Object.entries(stats.equipment)){
  for(const k of Object.keys(items)){
   if(k.startsWith('alcove/'))assert(id in alcoves,id);
   if(k.startsWith('fruitStudy/'))assert(id in orchard,id);
   if(k.startsWith('stores/'))assert(id in stores,id);
   if(k.startsWith('inspection/'))assert(id in inspection,id);
   if(k.startsWith('movement/'))assert(id in motion,id);
   if(k.startsWith('serviceBay/'))assert(id in workshops,id);
   if(k.startsWith('packing/'))assert(id.startsWith('d03-launch-d-')&&id.slice(-2) in packers,id);
  }
 }
 assert.deepEqual(stats.aftExchange,{washer:16,jackets:1,towels:1,linen:2,parcels:1,seat:1,basket:2,fold:3,press:3,wrap:2,pack:2,bank:12,returns:3,counter:1,board:1,numbers:216,replacedNumerals:216});
 const makers={
  'd16-community-8':{railway:2,cutter:2,flight:2,schooner:2},
  'd15-repair-aft':{sewing:4,seam:4,service:6,motor:6,stool:10},
  'd15-library-aft':{case:2,desk:1},
  'd16-recreation-4':{game:5,rail:12,leg:36,coffee:2,bench:2},
  'd16-new-1':{sofa:4,reader:4,stack:2,shelf:8,books:48,urn:2,pendant_shade:2}
 };
 assert.equal(stats.readingPrints,4);
 for(const [id,counts] of Object.entries(makers))for(const [part,n] of Object.entries(counts))
  assert.equal(stats.equipment[id]['makers/'+part],n,id+' '+part);
 for(const [id,items] of Object.entries(stats.equipment))
  if(Object.keys(items).some(k=>k.startsWith('makers/')))assert(id in makers,id);
 assert.equal(stats.mobilityDocks,4);
 const required={
  'd02-launch-d-11':{'park/pallet':4,'park/supply_crate':8},
  'd03-new-2':{'bake/bread_loaf':9,'bake/pastry_tray':1,'bake/counter_top':1,'bake/kitchen_hood':3},
  'd03-new-5':{'prep/bread_loaf':9,'prep/prep_bench':3,'prep/counter_top':1,'prep/hob':3},
  'd04-launch-d-08':{'blue/cold_cabinet':15,'blue/cabinet_screen':30},
  'd04-launch-d-19':{'port/cold_cabinet':6,'port/cabinet_screen':12},
  'd04-launch-d-29':{'green/cold_cabinet':1,'green/cabinet_screen':2},
  'd05-new-4':{'spa/lounger_frame':4,'spa/lounger_head':4,'spa/pool_rim':4,'spa/towel_rack':1}
 };
 for(const [id,items] of Object.entries(required))for(const [part,n] of Object.entries(items))
  assert.equal(stats.equipment[id]['public/'+part],n,id+' '+part);
 for(const [id,items] of Object.entries(stats.equipment))if(Object.keys(items).some(k=>k.startsWith('public/')))assert(id in required,id);
 assert.equal(studies.length,11);
 assert.deepEqual([...new Set(studies.map(s=>s.id.slice(0,3)))].sort(),['d03','d16','d17']);
 assert(studies.every(s=>/^d(03|16|17)-launch-d-\d\d$/.test(s.id)&&s.prints>=4));
 assert.equal(stats.studyLabels.length,7);
 assert.equal(studies.reduce((n,s)=>n+s.exhibits,0),12);
 for(const {id,type,exhibits} of studies){
  const kit=stats.equipment[id];
  if(type==='seed'){
   assert.equal(kit['study/post'],kit['study/archive']*2);
   assert.equal(kit['study/tray'],kit['study/archive']*3);
   assert.equal(kit['study/shelf'],kit['study/tray']);
  }else if(type==='piano'||type==='organ'){
   assert.equal(kit['study/'+type],5);assert.equal(kit['study/score'],5);
  }else if(exhibits){
   assert.equal(kit.galleryLabel,exhibits);assert.equal(kit['study/base'],exhibits);
  }else assert.equal(kit['desk/office'],kit[type==='waves'?'screen/monitor':'screen/nav']);
 }
 assert.equal(stats.galleryPlinthLabels.length,5);assert.equal(stats.equipment['d16-launch-d-06'].galleryLabel,5);assert(stats.galleryPlinthLabels.every(s=>s.label[1]<s.original[1]-1));assert.equal(stats.bowGallery.length,10);assert(stats.bowGallery.every(r=>r.triangles>200&&r.triangles<6500));assert(stats.bowGallery.find(r=>r.id==='d16-voyage-forum-bow').foyer.length===2);
 const laundry=stats.equipment['d04-launch-d-01'],data=stats.equipment['d20-data-6'],brief=stats.equipment['d20-briefing-5'];
 assert.equal(laundry['workroom/laundry/cold_cabinet'],50);
 assert.equal(laundry['workroom/laundry/cabinet_screen'],laundry['workroom/laundry/cold_cabinet']*2,'One circular window per drum');
 for(const [id,k,n] of [['02','folding',40],['24','press',4]]){
  const station=stats.equipment['d04-launch-d-'+id];
  assert.equal(station['workroom/'+k+'/cold_cabinet'],n);
  assert.equal(station['workroom/'+k+'/cabinet_screen'],n*2);
  assert(!station.washer&&!station.porthole);
 }
 const total=counts=>Object.values(counts).reduce((a,b)=>a+b,0);
 assert.equal(total(stats.herbarium),98);
 assert.equal(total(stats.consultation),114);
 assert.equal(total(stats.freightTickets),255);
 for(const [id,count] of Object.entries(stats.freightTickets)){
  const loads=Object.entries(stats.equipment[id]).filter(([key])=>key.startsWith('workroom/load/'));
  assert.equal(loads.reduce((sum,[,n])=>sum+n,0),count*2,id);
  assert(loads.length>=2,id+' needs mixed cargo');
 }
 assert.equal(data.electronics,24);assert.equal(data.signalConsole,1);
 assert(brief.briefingTable);assert.equal(brief.orbitConsole,2);assert(stats.equipment['d16-voyage-forum-bow'].lectern);
 assert.equal(stats.crownSalons,4);
 assert.equal(stats.equipment['d04-air-1'].airBank,8);
 assert.equal(stats.equipment['d04-power-5'].switchgear,32);
 const thermal=stats.equipment['d04-thermal-3'],recycle=stats.equipment['d04-recycle-4'];
 assert.equal(thermal.exchanger,8);assert.equal(thermal.riser,8);
 assert.equal(recycle.reclaimer,8);assert.equal(recycle.hopper,8);assert.equal(recycle.sorting,16);
 assert.deepEqual(stats.command,{chairs:82,desks:36,walls:6});
 assert.equal(stats.equipment['d07-drivefeed-2']['drive/pump'],6);
 assert.equal(stats.equipment['d07-reactor-1']['drive/drum'],3);
 assert.equal(stats.equipment['d07-enginecontrol-3'].signalConsole,8);
 for(const name of ['bench','press','bearing'])assert.equal(stats.equipment['d07-engineworkshop-4']['drive/'+name],6);
 assert.deepEqual(stats.grandDining,hasWindowBooths?{tables:22,chairs:88,pendants:66}:{tables:16,chairs:64,pendants:48});
 assert.deepEqual(stats.library,{tables:8,chairs:32,stacks:10});
 const bindings=[...ship.v2PreparedBake.bands.values()].flatMap(g=>g.children)
  .filter(o=>o.name==='Ship_library_bindings');
 assert.equal(bindings.length,1,'one binding draw for the library');
 const {material:{map},geometry:{attributes:{uv}}}=bindings[0];
 assert.equal(bindings[0].count,stats.library.stacks);
 assert.equal(map.mipmaps[0],map.image);
 assert.equal(map.mipmaps.length,1+Math.floor(Math.log2(Math.max(map.image.width,map.image.height))));
 for(const [level,m] of map.mipmaps.entries()){
  assert.equal(m.width,Math.max(1,map.image.width>>level));
  assert.equal(m.height,Math.max(1,map.image.height>>level));
 }
 // The distant warm and cool groups must have identical original
 // foil, numerals and binding cloth at reading distance.
 const paper=map.image.getContext('2d');
 const rows=[0,384].map(y=>paper.getImageData(0,y,1152,384).data);
 assert(rows[0].every((byte,i)=>byte===rows[1][i]),'unfiltered bindings must match');
 const selected=new Set();
 for(let j=0;j<uv.count;j+=4){
  const row=Math.floor(2*uv.getY(j));selected.add(row);
  for(let k=j+1;k<j+4;k++)assert.equal(Math.floor(2*uv.getY(k)),row,'one mip strip per volume');
 }
 assert.equal(selected.size,2);
 assert.equal(stats.finLounge,6);
 assert.equal(stats.exerciseMats,8);
 assert.equal(stats.equipment['d16-gym-3'].treadmill,6);
 const dental=stats.equipment['d05-new-3'];
 for(const detail of ['arm','lens','chair','plinth','headrest','screen'])assert.equal(dental['clinic/'+detail],2);
 for(const n of [2,5])assert.equal(stats.equipment['d05-new-'+n]['clinic/pad'],2);
 assert.equal(stats.equipment['d05-new-4']['clinic/screen'],1);
 for(const id of ['d04-water-2','d04-water-6']){
  const room=stats.equipment[id];assert.equal(room.tank,8);assert.equal(room.manifold,8);assert.equal(room.filter,8);
 }
}
if(process.env.LOW_TABLE_STUDY){const {renderLowTables}=await import('./render-native-cabins.mjs');renderLowTables(root,layout,material,process.env.LOW_TABLE_STUDY);}
if(process.env.BOW_STUDY){const {renderBowGalleryStudy}=await import('./render-bow-gallery-study.mjs');renderBowGalleryStudy({bands:ship.v2PreparedBake.bands,stats,out:process.env.BOW_STUDY});}
if(report)fs.writeFileSync(report,JSON.stringify(result,null,2));console.log(JSON.stringify({...result,equipment:Object.keys(result.equipment).length,rooms:result.rooms.length,craft:result.craft.length,serviceRooms:result.serviceRooms.length,serviceOccupied:result.serviceOccupied.length},null,2));
