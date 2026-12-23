import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';import {MeshoptDecoder} from 'meshoptimizer/decoder';const native=process.argv[2]; if(!native)throw Error('Give the native desktop prepared world directory'); const unpack=b=>b[0]===40?zlib.zstdDecompressSync(b):zlib.gunzipSync(b),read=n=>fs.readFileSync(path.join(native,n));
 const m=JSON.parse(unpack(read('world.bin'))),starts=[],chunks=new Map();let cursor=0;for(const p of m.parts){starts.push(cursor);cursor+=p.bytes;}
 const part=i=>{if(!chunks.has(i))chunks.set(i,unpack(read(m.parts[i].name)));return chunks.get(i);};
 const arrays=new Map();await MeshoptDecoder.ready;
 const decode=id=>{if(arrays.has(id))return arrays.get(id);const r=m.arrays[id];let bytes;
  if(!r.bytes)bytes=new Uint8Array();else{const i=r.part??starts.findLastIndex(s=>s<=r.start),off=r.offset??r.start-starts[i];
   if(off+r.bytes<=part(i).length)bytes=part(i).subarray(off,off+r.bytes);else{bytes=new Uint8Array(r.bytes);let k=0,j=i,st=off;while(k<bytes.length){const avail=part(j),size=Math.min(bytes.length-k,avail.length-st);bytes.set(avail.subarray(st,st+size),k);k+=size;j++;st=0;}}}
  let a;if(r.encoding){const out=new Uint8Array(r.count*r.stride);if(r.count)(r.encoding==='meshopt-sequence'||r.encoding==='meshopt-tuple'?MeshoptDecoder.decodeIndexSequence:MeshoptDecoder.decodeVertexBuffer)(out,r.count,r.stride,bytes);
   if(r.encoding==='meshopt-tuple'){const dict=decode(r.dictionary),v=new Uint32Array(dict.buffer,dict.byteOffset,dict.byteLength/4),codes=new Uint32Array(out.buffer),w=new Uint32Array(r.decodedBytes/4);for(let i=0;i<codes.length;i++)for(let j=0;j<3;j++)w[i*3+j]=v[codes[i]*3+j];a=new Float32Array(w.buffer);}else if(r.rawStride===r.stride)bytes=out;else{bytes=new Uint8Array(r.decodedBytes);for(let i=0;i<r.count;i++)for(let j=0;j<r.rawStride;j++)bytes[i*r.rawStride+j]=out[i*r.stride+j];}}
  const Type=globalThis[r.type];if(!a){if(bytes.byteOffset%Type.BYTES_PER_ELEMENT)bytes=Uint8Array.from(bytes);a=new Type(bytes.buffer,bytes.byteOffset,bytes.byteLength/Type.BYTES_PER_ELEMENT);}
  arrays.set(id,a);return a;};
import * as T from 'three';import {MeshBVH} from 'three-mesh-bvh';import {createCanvas} from '@napi-rs/canvas';import assert from 'node:assert/strict';
import {Colliders} from '../src/walk/collision.js';import {refitDesktopPassages} from '../src/walk/ship-passage-refit.js';
import {createShipFixtureFinish} from '../src/walk/ship-fixture-finish.js';import {boundsFor} from '../src/walk/ship-fixture-geometry.js';import {contains} from '../src/plan/geometry-v2.js';
import {renderPurposeModels} from './render-native-cabins.mjs';
import {purposeAnchorFor} from '../src/walk/ship-fixture-purpose.js'; import {applyDesktopRoomRelayout} from '../src/walk/ship-fixture-room-relayout.js';
const out=path.resolve(process.argv[3]||'../output/ship-room-review/cabin-audit');fs.mkdirSync(out,{recursive:true});
const layout=JSON.parse(fs.readFileSync(new URL('../output/leo-interior-v02/layout.json',import.meta.url))),ship={root:new T.Group(),v2PreparedBake:{bands:new Map()},v2PreparedRest:[]},all=new Map(layout.cabins.map(c=>[c.id,c])),sourceData=new Map(),geos=new Map(),materials=new Map(),privacy=new Map(m.privacy.map(p=>[p.id,p]));
const originalPose=new Map(layout.cabins.map(c=>[c.id,c.center.slice()]));
for(const [key]of m.bands)ship.v2PreparedBake.bands.set(key,new T.Group());
function geometry(id){if(geos.has(id))return geos.get(id);const raw=m.geometries[id],g=new T.BufferGeometry();for(const [k,a]of Object.entries(raw.attributes))g.setAttribute(k,new T.BufferAttribute(decode(a.array),a.itemSize,a.normalized));if(raw.index!=null)g.setIndex(new T.BufferAttribute(decode(raw.index),1));g.userData=raw.userData||{};if(raw.bounds)g.boundingBox=new T.Box3(new T.Vector3(...raw.bounds[0]),new T.Vector3(...raw.bounds[1]));if(raw.sphere)g.boundingSphere=new T.Sphere(new T.Vector3(...raw.sphere[0]),raw.sphere[1]);geos.set(id,g);return g;}
function material(id){if(materials.has(id))return materials.get(id);const raw=m.materials[id],mt=new T.MeshStandardMaterial({name:raw.name,color:typeof raw.color==='number'?raw.color:Array.isArray(raw.color)?new T.Color(...raw.color):0xc9c9ba,transparent:!!raw.transparent,opacity:raw.opacity??1});materials.set(id,mt);return mt;}
for(const n of m.source.nodes){if(n.instanceMatrix==null||!n.userData?.ownerRuns?.some(r=>purposeAnchorFor(r.room,n.name)))continue;
 const o=new T.InstancedMesh(geometry(n.geometry),material(n.material),n.count);o.name=n.name;o.userData=n.userData;o.instanceMatrix.array.set(decode(n.instanceMatrix));new T.Matrix4().fromArray(n.matrixWorld).decompose(o.position,o.quaternion,o.scale);ship.root.add(o);}
for(const [k,b] of m.bands)for(const n of b.nodes){const raw=m.geometries[n.geometry],rs=raw?.userData?.preparedRanges;if(!rs?.some(r=>{const owner=r.patchOwner||r.owner||r.userData?.room,id=typeof owner==='string'?owner.split('|')[0]:owner?.room;return purposeAnchorFor(id,r.name);}))continue;const o=new T.Mesh(geometry(n.geometry),material(n.material));o.name=n.name;o.userData=n.userData;new T.Matrix4().fromArray(n.matrixWorld).decompose(o.position,o.quaternion,o.scale);ship.v2PreparedBake.bands.get(k).add(o);}
function tree(d){const raw=m.geometries[d.geometry],a=raw.attributes.position,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(decode(a.array),3,a.normalized));if(raw.index!=null)g.setIndex(new T.BufferAttribute(decode(raw.index),1));if(raw.bounds)g.boundingBox=new T.Box3(new T.Vector3(...raw.bounds[0]),new T.Vector3(...raw.bounds[1]));return MeshBVH.deserialize({version:d.version,roots:d.roots.map(k=>{const a=decode(k);return a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength);}),index:d.index==null?null:decode(d.index),indirectBuffer:d.indirect==null?null:decode(d.indirect)},g,{setIndex:false});}
const col=new Colliders();ship.v2PreparedColliders=col;
const ground=new Colliders();col.v2Ground=ground;
for(const [dest,raw]of[[col,m.colliders],[ground,m.colliders.ground]]){for(const [k,d]of raw.bands){const bvh=tree(d);dest.bands.set(k,{geometry:bvh.geometry,bvh});}
for(const gr of raw.groups){const bvh=tree(gr.bvh),items=gr.items.map(it=>{const [a,b]=it.box.$box3;return{owner:it.owner,i:it.i,box:new T.Box3(new T.Vector3(...a),new T.Vector3(...b)),matrix:new T.Matrix4().fromArray(it.matrix.$matrix4),inverse:new T.Matrix4().fromArray(it.inverse.$matrix4)};});dest.groups.push({name:gr.name,bvh,items,cells:new Map(gr.cells.map(([k,v])=>[k,v.map(j=>items[j])]))});}
}
applyDesktopRoomRelayout({ship,manifest:m},layout);
const passage=refitDesktopPassages({ship,manifest:m},{manifest:{privacy:m.privacy}},layout);
ship.applyDesktopPassageLayout();ship.root.updateMatrixWorld(true);for(const b of ship.v2PreparedBake.bands.values())b.updateMatrixWorld(true);
const {stats,material:atlas,extraSeats}=createShipFixtureFinish({ship,layout,colliders:col,finishForRoom:()=> 'White Refit',canvasFactory:()=>createCanvas(16,16)});
const rooms=['d01-expedition-bow','d03-farm-1','d03-inspection-aft','d16-voyage-forum-bow'];
const selected=stats.stations.filter(s=>rooms.includes(s.room)),sideSeats=stats.forumSideSeats;
const checks=Object.fromEntries(rooms.map(id=>[id,selected.filter(s=>s.room===id).map(s=>[s.station,s.position.map(x=>+x.toFixed(3)),+s.yaw.toFixed(3)])]));
const numeric=v=>v.map(x=>+x.toFixed(3));
fs.writeFileSync(path.join(out,'recording-placements.json'),JSON.stringify({checks,sideSeats:sideSeats.map(numeric),clickableSeats:extraSeats.filter(s=>rooms.includes(s.room)).length,unplaced:stats.stationUnplaced.filter(([id])=>rooms.includes(id))},null,1));
console.log(Object.fromEntries(Object.entries(checks).map(([id,v])=>[id,v.length])),sideSeats.length);
assert(checks[rooms[0]].length>=4);assert(checks[rooms[1]].length>=8);assert(checks[rooms[2]].length>=6);assert(sideSeats.length>=54);
