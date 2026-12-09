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
import * as T from 'three';import {boundsFor} from '../src/walk/ship-fixture-geometry.js';
const rows=[],names=new Map(),rbox=new T.Box3(),v=new T.Vector3(),M=new T.Matrix4(),vec=v=>v.toArray().map(x=>+x.toFixed(2)),select=(id,name)=>/d0[13]-(expedition-bow|inspection-aft|farm-[12]|nursery-3)|d05-shelter-8|neighborhood-0?5-linen/.test(id)||/crown|boulder|sculpt|meteor|moon_rock|eng.*nozzle|nozzle|engine.*fairing|engine|drive|propulsion|turbine|shaft|linen.*(frame|door)|tree.*(trunk|canopy)/i.test(name);
for(const [key,band] of m.bands)for(const node of band.nodes){
 const raw=m.geometries[node.geometry],r=raw?.userData?.preparedRanges;if(!r?.some(t=>select(t.patchOwner||t.owner||t.userData?.room||t.userData?.owner,t.name)))continue;const p=decode(raw.attributes.position.array),ix=raw.index!=null?decode(raw.index):null;
 for(const t of r){if(!select(t.patchOwner||t.owner||t.userData?.room||t.userData?.owner,t.name))continue;const id=t.patchOwner||t.owner||t.userData?.room||t.userData?.owner||'';if(!names.has(id))names.set(id,new Set());names.get(id).add(t.name);
 if(/d05-shelter-8|crown|inspection-aft|expedition-bow|farm-1/.test(String(id))||/nozzle|Stylized_tree|Crown_(boulder|plant)|Machinery|Turbine|Exhaust|Engine|drive|Power_conditioning/i.test(t.name)){
 rbox.makeEmpty();for(let j=t.start*3;j<(t.start+t.count)*3;j++){const i=ix?ix[j]:j;rbox.expandByPoint(v.fromArray(p,i*3));}
 rows.push([key,id,t.name,vec(rbox.min),vec(rbox.max),t.count,t.source]);}}
}
for(const n of m.source.nodes){if(n.instanceMatrix==null)continue;const rs=n.userData?.ownerRuns??[],p=rs.filter(t=>select(t.room,n.name));if(!p.length)continue;const a=decode(n.instanceMatrix),g=m.geometries[n.geometry];for(const t of p){if(!names.has(t.room))names.set(t.room,new Set());names.get(t.room).add(n.name);for(let j=t.start;j<t.start+t.count;j++){M.fromArray(a,j*16);const bb=new T.Box3(new T.Vector3(...g.bounds[0]),new T.Vector3(...g.bounds[1])).applyMatrix4(M);rows.push(['inst',t.room,n.name,vec(bb.min),vec(bb.max),j]);}}}
const out='../output/recording-225030/furnishings';fs.writeFileSync(out+'/native.json',JSON.stringify(rows));fs.writeFileSync(out+'/names.txt',[...names].map(([k,s])=>[k,[...s].join(' ')].join('  ')).join('\n'));
