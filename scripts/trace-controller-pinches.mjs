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

const col=new Colliders();
 const bv=d=>{const r=m.geometries[d.geometry],g=new T.BufferGeometry();if(r.bounds)g.boundingBox=new T.Box3(...r.bounds.map(v=>new T.Vector3(...v)));const a=r.attributes.position;g.setAttribute('position',new T.BufferAttribute(decode(a.array),3,a.normalized));if(r.index!==null)g.setIndex(new T.BufferAttribute(decode(r.index),1));
  return MeshBVH.deserialize({version:d.version,roots:d.roots.map(k=>{const a=decode(k);return a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength);}),index:d.index===null?null:decode(d.index),indirectBuffer:d.indirect===null?null:decode(d.indirect)},g,{setIndex:false});};
for(const [k,d]of m.colliders.bands.filter(([k])=>k>=0&&k<=20)){const bvh=bv(d);col.bands.set(k,{band:k,bvh,geometry:bvh.geometry});}

const dir='../output/ship-room-review/architecture/',rows=JSON.parse(fs.readFileSync(dir+'controller-passages.json')),seen=new Map(),hash=tri=>tri.map(q=>q.map(v=>Math.round(v*500)).join(',')).sort().join('/');
for(const r of rows.filter(r=>r.category!=='cabin approach'&&r.minSampleWidth<5.3)){const y=r.narrow.at[1],band=Math.floor((y+41.7)/4);const B=col.bands.get(band),g=B.geometry,p=g.attributes.position,I=g.index;
 for(const h of r.narrow.sides){if(!h||h.owner||h.group)continue;const f=h.face,tri=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,I?I.getX(f*3+j):f*3+j).toArray()),k=hash(tri);seen.set(k,{room:r.id,band,hit:h.at,tri,exact:[],near:[]});}
}
for(const k of seen.values())console.log(k.room,k.band,k.hit,k.tri);
const v=new T.Vector3(),vec=new T.Vector3(),box=new T.Box3();const targets=[...seen.values()];
for(const [n,B]of m.bands){for(const node of B.nodes){const g=m.geometries[node.geometry],rs=g?.userData.preparedRanges;if(!rs||node.instanceMatrix!=null)continue;
 const P=decode(g.attributes.position.array),I=g.index!=null?decode(g.index):null,M=new T.Matrix4().fromArray(node.matrixWorld);if(g.bounds)box.set(new T.Vector3(...g.bounds[0]),new T.Vector3(...g.bounds[1])).applyMatrix4(M);
 const near=targets.filter(t=>box.distanceToPoint(v.fromArray(t.hit))<2.9);if(!near.length)continue;
 for(const r of rs){for(let f=r.start*3;f<(r.start+r.count)*3;f+=3){const q=v.fromArray(P,3*(I?I[f]:f)).applyMatrix4(M);if(!near.some(t=>Math.abs(q.x-t.hit[0])<60&&Math.abs(q.y-t.hit[1])<8&&Math.abs(q.z-t.hit[2])<48))continue;
  const tri=[0,1,2].map(j=>v.fromArray(P,(I?I[f+j]:f+j)*3).applyMatrix4(M).toArray()),a=seen.get(hash(tri));if(a)a.exact.push([r.name,r.finish,r.patchOwner,r.owner,r.userData]);
  for(const t of near){if(t.exact.length||t.near.length>12)continue;const tt=new T.Triangle(...tri.map(q=>new T.Vector3(...q)));const hit=new T.Vector3(...t.hit);if(tt.closestPointToPoint(hit,vec).distanceTo(hit)<.014&&!t.near.some(v=>v[0]===r.name&&v[1]===r.finish))t.near.push([r.name,r.finish,r.patchOwner,r.owner,r.userData]);}
 }}
}arrays.clear();parts.clear();}
fs.writeFileSync(dir+'controller-pinch-sources.json',JSON.stringify(targets,null,1));for(const k of targets)console.log(k.room,k.exact[0]||k.near.slice(0,2));
