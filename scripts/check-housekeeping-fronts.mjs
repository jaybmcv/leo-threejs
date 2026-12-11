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
import * as T from 'three';
import assert from 'node:assert/strict';
import plan from '../src/plan/desktop-passage-data.json' with {type:'json'};
import {refitDesktopPassages} from '../src/walk/ship-passage-refit.js';
const rooms=new Map(plan.rooms.filter(r=>r.id.includes('housekeeping')).map(r=>[r.id,r]));
const root=new T.Group(),bands=new Map(),samples=new Map(),id=v=>typeof v==='string'?v.split('|')[0]:v?.room;
for(const [i,b]of m.bands){const group=new T.Group();bands.set(i,group);
 for(const o of b.nodes){const gs=m.geometries[o.geometry],ranges=gs?.userData.preparedRanges||[],selected=ranges.filter(r=>rooms.has(id(r.patchOwner)||id(r.owner)||r.userData?.room));
  if(!selected.length||o.instanceMatrix!=null)continue;
  const geom=new T.BufferGeometry(),a=gs.attributes.position,p=new T.BufferAttribute(decode(a.array),3),ix=gs.index==null?null:new T.BufferAttribute(decode(gs.index),1);geom.setAttribute('position',p);if(ix)geom.setIndex(ix);geom.userData.preparedRanges=selected;const mesh=new T.Mesh(geom);mesh.matrix.fromArray(o.matrixWorld);assert.deepEqual(mesh.matrix.elements,new T.Matrix4().elements);group.add(mesh);
  for(const s of selected){const r=rooms.get(id(s.patchOwner)||id(s.owner)||s.userData.room),points=samples.get(r.id)||[null,null,null,null],b=r.b,side=b[2]+b[3]<0?2:3;
   for(let k=s.start*3,end=k+s.count*3;k<end;k++){const j=ix?ix.getX(k):k,x=p.getX(j),z=p.getZ(j);for(const f of [0,1,2,3]){if(points[f]||Math.abs((f<2?x:z)-b[f])>.09)continue;points[f]={p,j,n:f<2?x:z,target:(f===1||f===side)?(f%2?-1:1)*r.cut[f]:0};}}
   samples.set(r.id,points);}
 }}
const loaded={ship:{root,v2PreparedBake:{bands},v2PreparedRest:[]},manifest:{}};refitDesktopPassages(loaded,{manifest:{privacy:[]}},{cabins:[]});
const records=[];for(const [id,points]of samples){const deltas=points.map((s,f)=>s?(f<2?s.p.getX(s.j):s.p.getZ(s.j))-s.n:null);for(let f=0;f<4;f++)if(points[f])assert(Math.abs(deltas[f]-points[f].target)<.015,id+' face '+f+' shifted '+deltas[f]);records.push([id,deltas]);}
assert.equal(samples.size,rooms.size);assert.equal(records.filter(([,d])=>d.every(x=>x!==null)).length,rooms.size);
fs.writeFileSync('../output/ship-room-review/architecture/housekeeping-native-fronts.json',JSON.stringify(records));console.log(samples.size,'four-sided native housekeeping meshes measured after refit');
