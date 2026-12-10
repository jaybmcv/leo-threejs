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
const layout=JSON.parse(fs.readFileSync('output/leo-interior-v02/layout.json')),root=new T.Group(),bands=new Map(),samples=[],names={};
for(const [i,b]of m.bands){if(i!==1&&i!==0)continue;const group=new T.Group();bands.set(i,group);for(const n of b.nodes){const gs=m.geometries[n.geometry],rs=gs?.userData.preparedRanges||[];if(!rs.some(r=>/Arrival_Liner|D02_Liner|P4_menu_sign/.test(r.name))||n.instanceMatrix!=null)continue;const g=new T.BufferGeometry(),a=gs.attributes.position,p=new T.BufferAttribute(decode(a.array),3),ix=gs.index==null?null:new T.BufferAttribute(decode(gs.index),1);g.setAttribute('position',p);if(ix)g.setIndex(ix);g.userData.preparedRanges=rs;const o=new T.Mesh(g);o.matrix.fromArray(n.matrixWorld).decompose(o.position,o.quaternion,o.scale);group.add(o);
 for(const r of rs){if(!/Arrival_Liner|D02_Liner|P4_menu_sign/.test(r.name))continue;for(let k=r.start*3;k<(r.start+r.count)*3;k++){const v=ix?ix.getX(k):k,x=p.getX(v),z=p.getZ(v),y=p.getY(v);if(y< -35.60||y>-31.9)continue;const id=x>31.45&&x<47.54&&Math.abs(z-4)<.155?'d02-new-5':x>71.22&&x<86.4&&Math.abs(z+4)<.155?'d02-new-6':null;if(!id)continue;samples.push({id,p,v,z,name:r.name});}}
}}
const result=refitDesktopPassages({ship:{root,v2PreparedBake:{bands},v2PreparedRest:[]},manifest:{}},{manifest:{privacy:[]}},layout);
const by={};for(const t of samples){const expect=t.id==='d02-new-5'?1.1:-1.1,delta=t.p.getZ(t.v)-t.z;const n=t.id+' / '+t.name.replace(/^D02_Liner_.*/,'D02_Liner batches');const q=by[n]||= {expected:expect,correct:0,wrong:0};if(Math.abs(delta-expect)<.04)q.correct++;else q.wrong++;}
console.log(result.deckTwoFrontageVertices,by);fs.writeFileSync('../output/recording-225030/transit/pilot-fronts.json',JSON.stringify({ownerless:result.deckTwoFrontageVertices,by},null,1));
if(Object.keys(by).length!==3||Object.values(by).some(t=>t.wrong||!t.correct))throw Error('Deck 2 storefront no longer follows the surveyed frontage');
