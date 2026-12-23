import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';import {MeshoptDecoder} from 'meshoptimizer/decoder';const native=process.argv[2]; if(!native)throw Error('Give the native desktop prepared world directory'); const unpack=b=>b[0]===40?zlib.zstdDecompressSync(b):zlib.gunzipSync(b),read=n=>fs.readFileSync(path.join(native,n));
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
import * as T from 'three';import {MeshBVH} from 'three-mesh-bvh';import {Colliders} from '../src/walk/collision.js';import {openDesktopStairs} from '../src/walk/ship-open-stairs.js';import assert from 'node:assert/strict';

import {installWallFrames,surveyWallSpans} from '../src/walk/ship-wall-frames.js';
const root=new T.Group(),baked={bands:new Map()},layout=JSON.parse(fs.readFileSync('output/leo-interior-v02/layout.json'));
const scene=new T.Scene();const mats=new Map(),geom=new Map();
for(const[k,b]of m.bands){const group=new T.Group();baked.bands.set(k,group);scene.add(group);for(const n of b.nodes){const g=m.geometries[n.geometry];if(!g?.userData?.preparedRanges?.some(r=>/wall|partition|bulkhead|lining|enclosure|panel/i.test(r.name)))continue;
 if(!geom.has(n.geometry)){const geo=new T.BufferGeometry(),p=g.attributes.position;geo.setAttribute('position',new T.BufferAttribute(decode(p.array),3));if(g.index!=null)geo.setIndex(new T.BufferAttribute(decode(g.index),1));geo.userData=g.userData;geom.set(n.geometry,geo);}
 if(!mats.has(n.material))mats.set(n.material,new T.MeshStandardMaterial({name:m.materials[n.material].name,transparent:!!m.materials[n.material].transparent}));
 group.add(new T.Mesh(geom.get(n.geometry),mats.get(n.material)));}}
const facade=new T.Group();for(const n of m.facade.nodes.filter(n=>n.name==='P6_tower_architecture')){const raw=m.geometries[n.geometry];if(!raw?.attributes.position)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(decode(raw.attributes.position.array),3));if(raw.index!=null)g.setIndex(new T.BufferAttribute(decode(raw.index),1));const o=new T.Mesh(g);o.name=n.name;o.applyMatrix4(new T.Matrix4().fromArray(n.matrixWorld));facade.add(o);}
const col=new Colliders();
 const bv=d=>{const r=m.geometries[d.geometry],g=new T.BufferGeometry();const a=r.attributes.position;g.setAttribute('position',new T.BufferAttribute(decode(a.array),3,a.normalized));if(r.index!==null)g.setIndex(new T.BufferAttribute(decode(r.index),1));
  return MeshBVH.deserialize({version:d.version,roots:d.roots.map(k=>{const a=decode(k);return a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength);}),index:d.index===null?null:decode(d.index),indirectBuffer:d.indirect===null?null:decode(d.indirect)},g,{setIndex:false});};
for(const [k,d]of m.colliders.bands.filter(([k])=>k>=0&&k<=20)){const bvh=bv(d);col.bands.set(k,{band:k,bvh,geometry:bvh.geometry});}
const ray=(x,y,z,dx,dy,dz,l=10)=>col.raycast(new T.Ray(new T.Vector3(x,y,z),new T.Vector3(dx,dy,dz)),l)?.distance??null;
const collision=()=>({forwardEye:ray(143,-29.6,10.8,0,0,-1),aftEye:ray(-133,-13.25,18.5,0,0,-1),forwardRim:ray(143,-31.16,10.8,0,0,-1),aftRim:ray(-133,-15.1,18.5,0,0,-1),forwardLanding:ray(137.7,-30.6,5.3,0,-1,0),aftLanding:ray(-136.5,-14.6,13.5,0,-1,0)});
const before=collision(),stairs=openDesktopStairs({root:scene,v2PreparedFacade:facade,v2PreparedColliders:col},baked),after=collision();console.log('Native stair faces',stairs, before,after);
const report=installWallFrames(baked,layout);console.log('Partitions',report.surveyed,report.glassBays,report.cornerPosts,report.glassSolidJoints);
const result={native,stairs,before,after,report};fs.mkdirSync('../output/ship-room-review/architecture',{recursive:true});fs.writeFileSync('../output/ship-room-review/architecture/wall-frame-native.json',JSON.stringify(result,null,2));assert(report.glassBays>0&&report.glassSolidJoints>0);assert.equal(report.decks[0].spans,0);assert.equal(after.forwardLanding,before.forwardLanding);assert.equal(after.aftLanding,before.aftLanding);assert(stairs.collisionTriangles>0);