import {MeshBVH} from 'three-mesh-bvh';import {Colliders} from '../src/walk/collision.js';import {createKeelClub} from '../src/walk/keel-club.public.js';
import {createHash} from 'node:crypto';import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';import assert from 'node:assert/strict';
import * as T from 'three';import {MeshoptDecoder} from 'meshoptimizer/decoder';
import {createCanvas} from '@napi-rs/canvas';
import {createShipFixtureFinish} from '../src/walk/ship-fixture-finish.js';
import {bevelBox} from '../src/walk/ship-fixture-geometry.js';
import register from '../src/plan/ship-finish-register.json' with {type:'json'};
const labels={white:'White Refit',flight:'Flight Test',liner:'Ocean Liner',observatory:'Observatory',preserve:'Preserve'};
const lookup=(id,d)=>labels[register.rooms[id]||register.decks[d]];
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
 for(const n of m.source.nodes)if(n.instanceMatrix!=null&&(isDeckTwoCraft(n)||/^(Cabin_v2_(?:fit_Residential_|mattress)|P4_(?:tool_panel|keyboard_case|bookshelf_body|atmosphere_cabinet_core|atmosphere_terminal_shelf|counter|oven|workbench|suit_locker|desk_|cold_cabinet|crew_locker|prep_bench|wash_bench|steriliser|p6_service_cabinet|table_|kitchen_|community_table|rack_shelf|play_table|bookshelf_shelf|low_table|seat_|shuttle_seat_|shuttle_headrest|lounger_|treatment_|cot_))/.test(n.name))){const o=make(n);root.add(o);tags.set(o,o.geometry);if(isDeckTwoCraft(n)){protectedTemplates.set(o,{geometry:o.geometry,material:o.material,count:o.count,matrix:byteHash(o.instanceMatrix.array),ranges:JSON.stringify(o.userData.ownerRuns)});for(const r of o.userData.ownerRuns)if(r.component?.includes('-escape-'))protectedCraft.add(r.component);}if(n.name.startsWith('Cabin'))for(const id of n.userData.cabinIds||[])ids.add(id);}
 for(const [k,band] of m.bands){const grp=new T.Group();grp.userData=band.nodes[0].userData;ship.v2PreparedBake.bands.set(k,grp);
  for(const n of band.nodes){const raw=m.geometries[n.geometry],rs=raw?.userData?.preparedRanges;if(!rs?.some(r=>/stair|tread|seat|counter|table|locker|worktop|bench|cabinet|^Mattress$|Transit_handrail|Engine_inspection_hatch|Pump_skid|Helm_mode_strip|V2_guard_glass|^Shelf$|Mission_equipment_case|Supply_crate/i.test(r.name)))continue;const o=make(n);grp.add(o);before.set(o,{tri:tri(o.geometry),ranges:o.geometry.userData.preparedRanges});if(rs.some(r=>r.name==='V2_guard_glass'))keepGlass.push(o);}
 }
 colliders=new Colliders();keelClub=createKeelClub({v2Layout:true});
 const bv=d=>{const r=m.geometries[d.geometry],g=new T.BufferGeometry();const a=r.attributes.position;g.setAttribute('position',new T.BufferAttribute(decode(a.array),3,a.normalized));if(r.index!==null)g.setIndex(new T.BufferAttribute(decode(r.index),1));
  return MeshBVH.deserialize({version:d.version,roots:d.roots.map(k=>{const a=decode(k);return a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength);}),index:d.index===null?null:decode(d.index),indirectBuffer:d.indirect===null?null:decode(d.indirect)},g,{setIndex:false});};
 for(const [key,d] of m.colliders.bands.filter(([k])=>k>=5&&k<=15)){const bvh=bv(d);colliders.bands.set(key,{bvh,geometry:bvh.geometry});}
 colliders.addInstances=()=>{throw Error("Prepared replay forbids instance compilation");};
 const relevant=layout.rooms.filter(r=>r.id.includes('housekeeping')||/^neighborhood-\d+-(laundry|linen|parcels)$/.test(r.id)).map(r=>new T.Box3(new T.Vector3(r.x-r.width/2,r.y+.005,r.z-r.depth/2),new T.Vector3(r.x+r.width/2,r.y+2,r.z+r.depth/2)));
 for(const gr of m.colliders.groups){const items=gr.items.map(it=>{const [a,b]=it.box.$box3,box=new T.Box3(new T.Vector3(...a),new T.Vector3(...b));return {box,inverse:new T.Matrix4().fromArray(it.inverse.$matrix4),matrix:new T.Matrix4().fromArray(it.matrix.$matrix4)};});if(!items.some(i=>relevant.some(b=>b.intersectsBox(i.box))))continue;
 colliders.groups.push({name:gr.name,bvh:bv(gr.bvh),items,cells:new Map(gr.cells.map(([k,v])=>[k,v.map(j=>items[j])]))});}
 parts.clear();arrays.clear();
}else{
 const add=(name,rooms,d,count)=>{const g=new T.BoxGeometry(.72,.84,.5);g.computeBoundingBox();g.computeBoundingSphere();const o=new T.InstancedMesh(g,new T.MeshStandardMaterial(),count);o.name=name;o.userData={phase4:true,v2Deck:d,ownerRuns:rooms.map((room,start)=>({start,count:1,room})),roomOwners:rooms};for(let i=0;i<count;i++)o.setMatrixAt(i,new T.Matrix4().makeTranslation(i*4,0,0));root.add(o);tags.set(o,g);return o;};
 add('P4_desk_cabinet',['d01-spares-aft','d01-launch-d-36'],1,2);add('P4_seat_back',['d02-new-2'],2,1);
}
const t0=performance.now(),{stats,material}=createShipFixtureFinish({ship,layout,colliders,keelClub,finishForRoom:lookup,canvasFactory:cv});const elapsed=performance.now()-t0;assert(material.map.image.width===768);
const touchSets={};let changed=0;
for(const [o,old] of tags){if(o.userData.v2Deck===2)assert.equal(o.geometry,old,'Deck 2 native fixture touched');if(o.geometry!==old){changed++;assert.equal(o.material,material);checkG(o.geometry);}}
for(const o of root.children.filter(o=>o.name.startsWith('P4_'))){const total=o.userData.ownerRuns.reduce((n,r)=>n+r.count,0);assert.equal(total,o.count);for(const r of o.userData.ownerRuns){const look=lookup(r.room,o.userData.v2Deck);if(look==='Preserve'||o.userData.v2Deck===2)assert.notEqual(o.material,material);if(o.material===material)(touchSets[o.userData.v2Deck]??=new Set()).add(r.room);}}
const signaturePositions={};let staticGeometry=0;for(const group of ship.v2PreparedBake.bands.values())for(const mesh of group.children){if(/^Ship_cafe_\d+_diffusers$/.test(mesh.name)){signaturePositions[mesh.name]=mesh.geometry.boundingBox.getCenter(new T.Vector3()).toArray();}if(mesh.material===material){checkG(mesh.geometry);staticGeometry+=tri(mesh.geometry)*(mesh.isInstancedMesh?mesh.count:1);continue;}if(!before.has(mesh))continue;
 const orig=before.get(mesh),after=mesh.geometry.userData.preparedRanges;
 for(const r of after){assert(r.start>=0&&r.count>=0&&r.start+r.count<=tri(mesh.geometry));}
 for(const name of ['Lift_side_enclosure','Stair_outer_wall']){assert.equal(after.filter(r=>r.name===name).reduce((v,r)=>v+r.count,0),orig.ranges.filter(r=>r.name===name).reduce((v,r)=>v+r.count,0));}
}
for(const [obj,p] of protectedTemplates){assert.equal(obj.geometry,p.geometry);assert.equal(obj.material,p.material);assert.equal(obj.count,p.count);assert.equal(byteHash(obj.instanceMatrix.array),p.matrix);assert.equal(JSON.stringify(obj.userData.ownerRuns),p.ranges);}
assert(changed>0);
const result={...stats,deck2PreservedCraft:[...protectedCraft].sort(),deck2UnchangedTemplateBatches:protectedTemplates.size,signaturePositions,rooms:[...stats.rooms].sort(),craft:[...stats.craft].sort(),cabins:stats.cabins.size,deckP4Rooms:Object.fromEntries(Object.entries(touchSets).map(([d,ids])=>[d,ids.size])),staticGeometry,elapsedMs:+elapsed.toFixed(1),nativeFixtureMeshesChanged:changed,manifest:native?path.join(native,'world.bin'):null};
if(native){assert.equal(protectedCraft.size,20);assert.equal(protectedTemplates.size,35);assert.equal(stats.cabins.size,5028);assert.equal(stats.craft.size,80);assert(stats.rooms.size>100);assert(stats.stairFaces>1000);assert(stats.stairGlassFaces>100);assert(stats.guardPosts>100);assert(stats.keelSteps>150);assert(stats.keelBenches>0);assert.equal(colliders.groups.filter(g=>g.name.startsWith("ship-finish-service-")).reduce((n,g)=>n+g.items.length,0),stats.serviceRooms.length);for(const group of colliders.groups.filter(g=>g.name.startsWith("ship-finish-service-"))){const item=group.items[0],w=new T.Vector3(0,.4,-.34).applyMatrix4(item.matrix);assert(colliders.overlaps(new T.Line3(w,w.clone().add(new T.Vector3(0,.06,0))),.16));}assert.equal(stats.signatureRooms.length,9);assert.equal(stats.helmStations,2);assert(stats.littleOrbitsSill);assert.equal(stats.expeditionRacks,18);assert.equal(stats.expeditionCrates,324);assert.equal(stats.expeditionCases,16);assert(stats.landingGlassFaces>0&&stats.landingGuardRuns>0);const untouched=keepGlass.flatMap(o=>o.geometry.userData.preparedRanges).filter(r=>r.name==="V2_guard_glass").reduce((s,r)=>s+r.count,0);assert(untouched>stats.landingGlassFaces*5);assert.equal(stats.serviceRooms.length+stats.serviceOccupied.length,130);assert(stats.serviceRooms.length>0);}
if(report)fs.writeFileSync(report,JSON.stringify(result,null,2));console.log(JSON.stringify({...result,rooms:result.rooms.length,craft:result.craft.length,serviceRooms:result.serviceRooms.length,serviceOccupied:result.serviceOccupied.length},null,2));
