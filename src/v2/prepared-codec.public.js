async function loadPreparedMetadataParts(fetchBytes,name){const data=await fetchBytes(name);if(!name.endsWith('.parts.json'))return data;const spec=JSON.parse(new TextDecoder().decode(data));if(spec.format!=='leo-prepared-metadata-parts-v1'||!Number.isSafeInteger(spec.bytes)||spec.bytes<=0||spec.bytes>128*1024*1024||!Array.isArray(spec.parts)||spec.parts.length>16)throw Error('Invalid prepared metadata transport');const out=new Uint8Array(spec.bytes);let offset=0;const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');for(const part of spec.parts)if(!/^world-meta-\d+[.]bin$/.test(part.name)||part.bytes>16*1024*1024)throw Error('Invalid prepared metadata part');const asked=spec.parts.map(part=>fetchBytes(part.name));for(const p of asked)p.catch(()=>{});for(const [i,part] of spec.parts.entries()){const b=new Uint8Array(await asked[i]);if(b.length!==part.bytes||offset+b.length>out.length||await sha(b)!==part.sha256)throw Error('Prepared metadata part integrity failed');out.set(b,offset);offset+=b.length;}if(offset!==out.length||await sha(out)!==spec.sha256)throw Error('Prepared metadata integrity failed');return out;}
import {ZSTDDecoder} from 'three/addons/libs/zstddec.module.js';
import {MeshoptDecoder} from 'meshoptimizer/decoder';
import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {Colliders} from '../walk/collision.js';
import {loadPreparedSections} from './prepared-sections.js';
import {yieldToPage} from './yield-to-page.js';
const preparedSha256=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
let preparedZstd=null;const inflatePrepared=async bytes=>{const view=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);if(view[0]===0x28&&view[1]===0xb5){preparedZstd??=new ZSTDDecoder();await preparedZstd.init();return preparedZstd.decode(view);}return new Uint8Array(await new Response(new Blob([view]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());};
const yieldFrame=yieldToPage;
const arrayTypes={Float32Array,Float64Array,Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array};
function preparedShipAccess(ship){ship.ensureAft=()=>ship.aft;ship.ensureTransit=()=>ship.transit;ship.ensureObservation=()=>ship.observation;ship.ensureGardens=()=>{};ship.ensureResidentialDeck=n=>ship.residentialDecks.get(n);ship.ensureServiceDeck=n=>ship.serviceDecks.get(n);}
const preparedGroundCaster=col=>(...args)=>col.v2Ground.raycast(...args);
export class PreparedWriter{
 constructor(){this.arrays=[];this.arrayIds=new Map();this.geometries=[];this.geometryIds=new Map();this.materials=[];this.materialIds=new Map();this.meta={textures:{},images:{}};this.nodeIds=new Map();this.nodes=[];}
 array(a){if(!a)return null;let id=this.arrayIds.get(a);if(id!==undefined)return id;id=this.arrays.length;this.arrayIds.set(a,id);this.arrays.push(a);return id;}
 geometry(g,full=true){const key=g.uuid+(full?'':'-bounds');let id=this.geometryIds.get(key);if(id!==undefined)return id;id=this.geometries.length;this.geometryIds.set(key,id);const attributes={};if(full)for(const [k,a]of Object.entries(g.attributes)){let data=a.array;if(a.isInterleavedBufferAttribute){data=new a.data.array.constructor(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)data[i*a.itemSize+j]=a.data.array[i*a.data.stride+a.offset+j];}attributes[k]={array:this.array(data),itemSize:a.itemSize,normalized:a.normalized,usage:a.usage,instanced:!!a.isInstancedBufferAttribute,meshPerAttribute:a.meshPerAttribute,gpuType:a.gpuType};}if(!g.boundingBox)g.computeBoundingBox();if(!g.boundingSphere&&g.attributes.position)g.computeBoundingSphere();this.geometries.push({name:g.name,type:g.type,parameters:g.parameters,attributes,index:full&&g.index?this.array(g.index.array):null,groups:g.groups,bounds:g.boundingBox?[g.boundingBox.min.toArray(),g.boundingBox.max.toArray()]:null,sphere:g.boundingSphere?[g.boundingSphere.center.toArray(),g.boundingSphere.radius]:null,userData:this.value(g.userData)});return id;}
 material(m){if(Array.isArray(m))return m.map(m=>this.material(m));let id=this.materialIds.get(m);if(id!==undefined)return id;id=this.materials.length;this.materialIds.set(m,id);const environment=m.envMap;m.envMap=null;try{this.materials.push(m.toJSON(this.meta));}finally{m.envMap=environment;}return id;}
 value(v,seen=new Set()){
  if(v===null||typeof v!=='object')return typeof v==='function'?undefined:v;
  if(v.isObject3D)return {$node:v.uuid};if(v.isVector2)return {$vector2:v.toArray()};if(v.isVector3)return {$vector3:v.toArray()};if(v.isMatrix4)return {$matrix4:v.toArray()};if(v.isColor)return {$color:v.toArray()};if(v.isBox3)return {$box3:[v.min.toArray(),v.max.toArray()]};if(ArrayBuffer.isView(v))return {$array:this.array(v)};if(v instanceof Map)return {$map:[...v].map(([k,x])=>[this.value(k),this.value(x)])};if(v instanceof Set)return {$set:[...v].map(x=>this.value(x))};if(seen.has(v))return undefined;seen.add(v);let out;if(Array.isArray(v))out=v.map(x=>this.value(x,seen));else{out={};for(const [k,x]of Object.entries(v))if(k!=='near'&&typeof x!=='function')out[k]=this.value(x,seen);}seen.delete(v);return out;
 }
 graph(root,{source=false,required=new Set()}={}){
  const records=[];root.traverse(o=>{const full=!source||o.isInstancedMesh||this.live(o)||/^Hammock$|^Lounge_door_/.test(o.name)||o.material?.name==='Lounge_maze_mist';if(source&&!required.has(o.uuid)&&o.isMesh&&!full&&!o.children.length&&!o.userData.room&&!/^(Treadmill|Fitness_display|Activity_floor|Shared_telescope_base|Stair_tread_up|Stair_tread_return|Aft_stair_up|Aft_stair_return|Gallery_stair|Soft_back|Garden_bench_back|Circadian_light)$/.test(o.name)&&!/^Lounge_(neon_glow|additive_glow)$/.test(o.material?.name||''))return;const r={uuid:o.uuid,name:o.name,type:o.type,parent:o===root?null:o.parent.uuid,position:o.position.toArray(),quaternion:o.quaternion.toArray(),scale:o.scale.toArray(),visible:o.visible,frustumCulled:o.frustumCulled,renderOrder:o.renderOrder,layers:o.layers.mask,up:o.up.toArray(),matrixAutoUpdate:o.matrixAutoUpdate,matrixWorldAutoUpdate:o.matrixWorldAutoUpdate,matrix:o.matrix.toArray(),matrixWorld:o.matrixWorld.toArray(),userData:this.value(o.userData)};if(o.isMesh){r.geometry=this.geometry(o.geometry,full);r.material=this.material(o.material);r.castShadow=o.castShadow;r.receiveShadow=o.receiveShadow;if(o.isInstancedMesh){r.count=o.count;r.instanceMatrix=this.array(o.instanceMatrix.array);r.instanceColor=o.instanceColor?this.array(o.instanceColor.array):null;}}else if(o.isLight){r.color=o.color.toArray();r.intensity=o.intensity;r.distance=o.distance;r.decay=o.decay;r.angle=o.angle;r.penumbra=o.penumbra;}records.push(r);this.nodeIds.set(o.uuid,o);});return {root:root.uuid,nodes:records};
 }
 live(o){for(let p=o;p;p=p.parent)if(p.userData.keepLive)return true;return false;}
 bvh(bvh){const serialized=MeshBVH.serialize(bvh,{cloneBuffers:false});return {version:serialized.version,windowFlags:this.array(bvh.leoWindowFlags),geometry:this.geometry(bvh.geometry),roots:serialized.roots.map(b=>this.array(new Uint8Array(b))),index:this.array(serialized.index),indirect:this.array(serialized.indirectBuffer)};}
 colliders(col){return {bands:[...col.bands].map(([band,b])=>[band,this.bvh(b.bvh)]),groups:col.groups.map(g=>({name:g.name,bvh:this.bvh(g.bvh),items:g.items.map(x=>({i:x.i,owner:x.owner,matrix:this.value(x.matrix),inverse:this.value(x.inverse),box:this.value(x.box)})),cells:[...g.cells].map(([k,v])=>[k,v.map(x=>x.i)])})),movers:col.movers.map(m=>({name:m.name,bvh:this.bvh(m.bvh),matrix:this.value(m.matrix),enabled:m.enabled})),ground:col.v2Ground?this.colliders({...col.v2Ground,movers:[],v2Ground:null}):null};}
 async save(post,extra,{metadata=null}={}){const records=[],parts=[];let chunk=[],bytes=0,total=0;const flush=async()=>{if(!bytes)return;const b=new Uint8Array(bytes);let at=0;for(const p of chunk){b.set(p,at);at+=p.length;}const zipped=await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(),name='geometry-'+parts.length+'.bin';await post(name,zipped);parts.push({name,bytes,zipped:zipped.byteLength});chunk=[];bytes=0;await yieldFrame();};for(const a of this.arrays){records.push({type:a.constructor.name,start:total,bytes:a.byteLength});const view=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);for(let at=0;at<view.length;){const n=Math.min(view.length-at,8*1024*1024-bytes);chunk.push(view.subarray(at,at+n));bytes+=n;total+=n;at+=n;if(bytes===8*1024*1024)await flush();}}await flush();const manifest={version:1,geometryEncoding:'lossless-original-typed-arrays',parts,arrays:records,geometries:this.geometries,materials:this.materials,textures:Object.values(this.meta.textures),images:Object.values(this.meta.images),...extra};const ids=new Map();const canonical=v=>{if(typeof v==='string'){const suffix=v.match(/(?:^|[|])([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i);if(suffix){const id=suffix[1];if(!ids.has(id))ids.set(id,'00000000-0000-4000-8000-'+ids.size.toString(16).padStart(12,'0'));return v.slice(0,v.length-id.length)+ids.get(id);}}if(Array.isArray(v))return v.map(canonical);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,canonical(x)]));return v;};if(metadata){const metadataBytes=await metadata(manifest);return {parts:parts.length,geometryBytes:total,compressedBytes:parts.reduce((n,p)=>n+p.zipped,0),metadataBytes,nodes:extra.source.nodes.length};}const text=JSON.stringify(canonical(manifest));await post('world.json.gz',await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());return {parts:parts.length,geometryBytes:total,compressedBytes:parts.reduce((n,p)=>n+p.zipped,0),metadataBytes:text.length,nodes:extra.source.nodes.length};}
}
// The desktop manifest is mostly single-byte data. Decode up to one
// complete table at a time so Unicode in a room name need not widen
// every vertex record.
// Missing boundaries, nested lookalikes and other writers take the
// ordinary reader below if we cannot validate a top-level split.
const markers=[
 ',"geometries":[{"name":',',"materials":',',"source":{"root":',',"ship":',',"colliders":{"bands":',',"rest":'
];
function* tableText(bytes){
 const decoder=new TextDecoder('utf-8',{ignoreBOM:true}),step=8*1024*1024;
 let pending=[],next=0;
 for(let pos=0;pos<bytes.length;){
  // Each marker starts at a comma and contains no other comma. A
  // cut just before one cannot split a marker or a UTF-8 character.
  const at=bytes.indexOf(44,pos+step);
  const end=at<0?bytes.length:at;
  const text=decoder.decode(bytes.subarray(pos,end));pos=end;
  let start=0;
  while(next<markers.length){
   const boundary=text.indexOf(markers[next],start);
   if(boundary<0)break;
   pending.push(text.slice(start,boundary));
   const section=pending.join('');pending=[];
   yield section;
   start=boundary+1;next++;
  }
  pending.push(text.slice(start));
 }
 yield next===markers.length?pending.join(''):null;
}
// Try only complete sections. A mismatched boundary is a reason to
// use the original parser. A rejected UI turn must still propagate.
function section(text){
 try{return JSON.parse(text);}
 catch(e){if(e instanceof SyntaxError)return;throw e;}
}
// Very long geometry lists can exceed the budget on their own.
// Split only between complete geometry records.
async function geometryTable(value,turn){
 const entries=[],size=8*1024*1024;
 let from=1;
 while(from+size<value.length){
  const end=value.indexOf(',{"name":"","type":"BufferGeometry","attributes":',from+size);
  if(end<0)break;
  const group=section('['+value.slice(from,end)+']');
  if(!group)return;
  for(const g of group)entries.push(g);
  from=end+1;await turn();
 }
 if(from===1)return section(value);
 const tail=section('['+value.slice(from));
 if(tail)return entries.concat(tail);
}

export async function readMetadata(bytes,turn){
 const ordinary=()=>JSON.parse(new TextDecoder().decode(bytes));
 if(!turn||bytes.byteLength<8*1024*1024)return ordinary();
 const fields=[];
 let i=0;
 await turn();
 for(const block of tableText(bytes instanceof Uint8Array?bytes:new Uint8Array(bytes))){
  const first=i===0,last=i===markers.length;
  if(!block||(first&&!block.startsWith('{'))||(last&&!block.endsWith('}')))return ordinary();
  if(i===1){
   const geometries=await geometryTable(block.slice('"geometries":'.length),turn);
   if(!geometries)return ordinary();
   fields.push(['geometries',geometries]);
  }else{
   const group=section((first?'':'{')+block+(last?'':'}'));
   if(!group)return ordinary();
   for(const entry of Object.entries(group))fields.push(entry);
  }
  if(!last)await turn();
  i++;
 }
 return Object.fromEntries(fields);
}

export async function readPreparedWorld(base,{status=()=>{},manifestTurn=null,readImages=(loader,entries)=>loader.parseImagesAsync(entries),skipImages=false,prefetch=1,metadataName='world.json.gz',verifyArrays=false,collisionsOnly=false,fetchBytes=async name=>{const r=await fetch(new URL(name,base));if(!r.ok)throw Error('Prepared walk download failed: '+name);return r.arrayBuffer();}}={}){
 status('Loading prepared rooms…');let manifest,parts=[],lazy=null;
 // A sectioned publish (prepared-sections.js) merges back into the same manifest, one part per section payload.
 if(metadataName.endsWith('sections.json'))({manifest,parts}=await loadPreparedSections(fetchBytes,metadataName,inflatePrepared,{status,sha256:preparedSha256}));
 else{manifest=await readMetadata(await inflatePrepared(await loadPreparedMetadataParts(fetchBytes,metadataName)),manifestTurn);lazy=manifest.parts;if(manifest.arrays.some(r=>r.part!==undefined)){for(const p of lazy)parts.push(await inflatePrepared(await fetchBytes(p.name)));lazy=null;}}
 // The live game uses the walk's collision artifact without loading its render meshes or materials.
 const collisionGeometry=collisionsOnly?new Set():null,collisionArrays=collisionsOnly?new Set():null;
 if(collisionsOnly){const collect=r=>{for(const b of [...r.bands.map(([,b])=>b),...r.groups.map(g=>g.bvh),...r.movers.map(m=>m.bvh)]){
  collisionGeometry.add(b.geometry);for(const id of [...b.roots,b.index,b.indirect,b.windowFlags])if(id!=null)collisionArrays.add(id);
 }if(r.ground)collect(r.ground);};collect(manifest.colliders);
 for(const id of collisionGeometry){const g=manifest.geometries[id];if(g.index!==null)collisionArrays.add(g.index);for(const a of Object.values(g.attributes))collisionArrays.add(a.array);}
 for(const id of collisionArrays){const dictionary=manifest.arrays[id].dictionary;if(dictionary!==undefined)collisionArrays.add(dictionary);}
 }
 const starts=[];let length=0;for(const p of lazy||parts){starts.push(length);length+=lazy?p.bytes:p.length;}await MeshoptDecoder.ready;
 // Parts come one at a time, the next `prefetch` downloading meanwhile (one, or two on a desktop so the link isn't idle
 // for each part's round trip: prepared-resource.public.js), and each is dropped once the last array that reads it is
 // decoded (arrays come nearly in part order): unpacking all 27 parts (221 MB on the phone ship) before decoding put them
 // on top of the decoded arrays (572 MB) at the load's peak. need() drops the parts no later array reads, then loads the
 // parts this one spans.
 const lastUse=lazy?new Int32Array(lazy.length).fill(-1):null;if(lazy)manifest.arrays.forEach((r,id)=>{if(!r.bytes||collisionArrays&&!collisionArrays.has(id))return;for(let i=Math.floor(r.start/8388608);i<=Math.floor((r.start+r.bytes-1)/8388608)&&i<lastUse.length;i++)lastUse[i]=id;});
 let loaded=0;const fetched=[];const fetchPart=i=>{if(i>=lazy.length)return null;if(!fetched[i]){fetched[i]=fetchBytes(lazy[i].name);fetched[i].catch(()=>{});}return fetched[i];};
 const need=async(r,id)=>{if(!lazy||!r.bytes)return;const last=Math.floor((r.start+r.bytes-1)/8388608);
  for(let i=0;i<loaded;i++)if(parts[i]&&lastUse[i]<id)parts[i]=undefined;
  while(loaded<=last){if(loaded>=lazy.length)throw Error('Invalid prepared patch array');if(lastUse[loaded]<id){fetched[loaded++]=undefined;continue;}const bytes=await fetchPart(loaded);for(let k=1;k<=prefetch;k++)fetchPart(loaded+k);const part=await inflatePrepared(bytes);fetched[loaded]=undefined;
   if(part.length!==lazy[loaded].bytes)throw Error('Prepared walk part '+loaded+' has the wrong size');parts[loaded++]=part;status('Loading prepared rooms… '+Math.round(loaded/lazy.length*100)+'%');await yieldFrame();}};
 const arrays=[],tupleArrays=[];const slice=r=>{if(!r.bytes)return new Uint8Array();if(r.part!==undefined){let i=r.part,offset=r.offset;const p=parts[i];if(!p||!Number.isSafeInteger(offset)||offset<0||offset>p.length)throw Error('Invalid prepared patch array');if(offset+r.bytes<=p.length)return p.subarray(offset,offset+r.bytes);const b=new Uint8Array(r.bytes);let at=0;while(at<r.bytes){const q=parts[i];if(!q)throw Error('Invalid prepared patch array');const n=Math.min(q.length-offset,r.bytes-at);b.set(q.subarray(offset,offset+n),at);at+=n;i++;offset=0;}return b;}let i=Math.floor(r.start/8388608),offset=r.start-starts[i];if(offset+r.bytes<=parts[i].byteLength)return parts[i].subarray(offset,offset+r.bytes);const b=new Uint8Array(r.bytes);let at=0;while(at<r.bytes){const n=Math.min(parts[i].length-offset,r.bytes-at);b.set(parts[i].subarray(offset,offset+n),at);at+=n;i++;offset=0;}return b;};
 for(let id=0;id<manifest.arrays.length;id++){if(collisionArrays&&!collisionArrays.has(id)){arrays.push(null);continue;}const r=manifest.arrays[id];await need(r,id);let bytes=slice(r);if(r.encoding){const decoded=new Uint8Array(r.count*r.stride);if(r.count){if(r.encoding==='meshopt-sequence'||r.encoding==='meshopt-tuple')MeshoptDecoder.decodeIndexSequence(decoded,r.count,r.stride,bytes);else MeshoptDecoder.decodeVertexBuffer(decoded,r.count,r.stride,bytes);}if(r.encoding==='meshopt-tuple'){tupleArrays.push({id,dictionary:r.dictionary,codes:new Uint32Array(decoded.buffer),bytes:r.decodedBytes});arrays.push(null);continue;}if(r.rawStride===r.stride)bytes=decoded;else{bytes=new Uint8Array(r.decodedBytes);for(let i=0;i<r.count;i++)for(let k=0;k<r.rawStride;k++)bytes[i*r.rawStride+k]=decoded[i*r.stride+k];}}else if(lazy)bytes=bytes.slice();if(bytes.byteOffset%arrayTypes[r.type].BYTES_PER_ELEMENT||collisionsOnly&&!r.encoding&&!lazy)bytes=bytes.slice();arrays.push(new arrayTypes[r.type](bytes.buffer,bytes.byteOffset,bytes.byteLength/arrayTypes[r.type].BYTES_PER_ELEMENT));if(id%50===0)await yieldFrame();}
 parts.length=0;fetched.length=0;
 for(const r of tupleArrays){const d=arrays[r.dictionary],words=new Uint32Array(d.buffer,d.byteOffset,d.byteLength/4),out=new Uint32Array(r.bytes/4);for(let i=0;i<r.codes.length;i++){const at=r.codes[i]*3;out[i*3]=words[at];out[i*3+1]=words[at+1];out[i*3+2]=words[at+2];if(i%250000===0)await yieldFrame();}arrays[r.id]=new Float32Array(out.buffer);}
 if(verifyArrays){for(let id=0;id<arrays.length;id++){if(collisionArrays&&!collisionArrays.has(id))continue;const expected=manifest.arrays[id].sha256;if(!expected)throw Error('Missing prepared array checksum '+id);const a=arrays[id],bytes=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');if(hash!==expected)throw Error('Prepared decoded array changed '+id);if(id%50===0)await yieldFrame();}}
 for(const id of new Set(tupleArrays.map(r=>r.dictionary)))arrays[id]=null;tupleArrays.length=0;parts.length=0;
 const attributeCache=new WeakMap();const attribute=(array,itemSize,normalized,usage,instanced=false,meshPerAttribute=1,gpuType=undefined)=>{let by=attributeCache.get(array);if(!by)attributeCache.set(array,by=new Map());const key=[itemSize,normalized,usage,instanced,meshPerAttribute,gpuType].join('|');if(by.has(key))return by.get(key);const a=instanced?new T.InstancedBufferAttribute(array,itemSize,normalized,meshPerAttribute):new T.BufferAttribute(array,itemSize,normalized);if(usage)a.setUsage(usage);if(gpuType!==undefined)a.gpuType=gpuType;by.set(key,a);return a;};const geometries=[];for(let i=0;i<manifest.geometries.length;i++){if(collisionGeometry&&!collisionGeometry.has(i)){geometries.push(null);continue;}const r=manifest.geometries[i],g=new T.BufferGeometry();g.name=r.name;g.type=r.type;g.parameters=r.parameters;for(const [k,a]of Object.entries(r.attributes)){g.setAttribute(k,attribute(arrays[a.array],a.itemSize,a.normalized,a.usage,a.instanced,a.meshPerAttribute,a.gpuType));}if(r.index!==null)g.setIndex(attribute(arrays[r.index],1,false));g.groups=r.groups||[];if(r.bounds)g.boundingBox=new T.Box3(new T.Vector3(...r.bounds[0]),new T.Vector3(...r.bounds[1]));if(r.sphere)g.boundingSphere=new T.Sphere(new T.Vector3(...r.sphere[0]),r.sphere[1]);if(!g.attributes.position&&g.boundingBox){g.computeBoundingBox=()=>{};g.computeBoundingSphere=()=>{};}geometries.push(g);if(i%300===0)await yieldFrame();}
 const nodes=new Map();const value=v=>{if(v===null||typeof v!=='object')return v;if(v.$node)return nodes.get(v.$node);if(v.$vector2)return new T.Vector2(...v.$vector2);if(v.$vector3)return new T.Vector3(...v.$vector3);if(v.$matrix4)return new T.Matrix4().fromArray(v.$matrix4);if(v.$color)return new T.Color().fromArray(v.$color);if(v.$box3)return new T.Box3(new T.Vector3(...v.$box3[0]),new T.Vector3(...v.$box3[1]));if(v.$array!==undefined)return arrays[v.$array];if(v.$map)return new Map(v.$map.map(([k,x])=>[value(k),value(x)]));if(v.$set)return new Set(v.$set.map(value));if(Array.isArray(v))return v.map(value);return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,value(x)]));};
 const deserializeBvh=r=>{const g=geometries[r.geometry],s={version:r.version,roots:r.roots.map(i=>arrays[i].byteOffset===0&&arrays[i].byteLength===arrays[i].buffer.byteLength?arrays[i].buffer:arrays[i].buffer.slice(arrays[i].byteOffset,arrays[i].byteOffset+arrays[i].byteLength)),index:r.index===null?null:arrays[r.index],indirectBuffer:r.indirect===null?null:arrays[r.indirect]};const bvh=MeshBVH.deserialize(s,g,{setIndex:false});bvh.leoWindowFlags=r.windowFlags===null||r.windowFlags===undefined?null:arrays[r.windowFlags];return bvh;};
 const collider=async r=>{const col=new Colliders();Object.defineProperty(col,'triangles',{get(){let n=0;for(const b of this.bands.values())n+=(b.geometry.index?.count??b.geometry.attributes.position.count)/3;return n;}});for(const [key,b]of r.bands){const bvh=deserializeBvh(b);col.bands.set(key,{band:key,bvh,geometry:bvh.geometry,windowFlags:bvh.leoWindowFlags});await yieldFrame();}for(const g of r.groups){const items=g.items.map(value),group={name:g.name,bvh:deserializeBvh(g.bvh),items,cells:new Map(g.cells.map(([k,ids])=>[k,ids.map(i=>items[i])]))};col.groups.push(group);await yieldFrame();}col.v2PreparedMovers=new Map();for(const m of r.movers){const list=col.v2PreparedMovers.get(m.name)||[];list.push({bvh:deserializeBvh(m.bvh),matrix:value(m.matrix),enabled:m.enabled});col.v2PreparedMovers.set(m.name,list);}if(r.ground){col.v2Ground=await collider(r.ground);col.v2Ground.movers=col.movers;col.raycastGround=preparedGroundCaster(col);}return col;};
 if(collisionsOnly){const colliders=await collider(manifest.colliders);arrays.length=0;geometries.length=0;return {colliders};}
 status('Loading prepared finishes…');const loader=new T.ObjectLoader(),images=skipImages?{}:await readImages(loader,manifest.images),textures=skipImages?Object.fromEntries(manifest.textures.map(t=>[t.uuid,new T.Texture()])):loader.parseTextures(manifest.textures,images),materialLoader=new T.MaterialLoader().setTextures(textures),materials=manifest.materials.map(m=>materialLoader.parse(m));
 const graph=async data=>{const list=[];for(let i=0;i<data.nodes.length;i++){const r=data.nodes[i];let o;if(r.geometry!==undefined){const mat=Array.isArray(r.material)?r.material.map(i=>materials[i]):materials[r.material];o=r.instanceMatrix!==undefined?new T.InstancedMesh(geometries[r.geometry],mat,arrays[r.instanceMatrix].length/16):new T.Mesh(geometries[r.geometry],mat);if(r.instanceMatrix!==undefined){o.instanceMatrix=new T.InstancedBufferAttribute(arrays[r.instanceMatrix],16);o.count=r.count;if(r.objectBounds)o.boundingBox=new T.Box3(new T.Vector3(...r.objectBounds[0]),new T.Vector3(...r.objectBounds[1]));if(r.objectSphere)o.boundingSphere=new T.Sphere(new T.Vector3(...r.objectSphere[0]),r.objectSphere[1]);if(r.instanceColor!==null)o.instanceColor=new T.InstancedBufferAttribute(arrays[r.instanceColor],3);}o.castShadow=r.castShadow;o.receiveShadow=r.receiveShadow;}else if(/Light$/.test(r.type)&&T[r.type]){o=new T[r.type]();o.color.fromArray(r.color);o.intensity=r.intensity;for(const k of ['distance','decay','angle','penumbra'])if(r[k]!==undefined)o[k]=r[k];}else o=new T.Group();o.uuid=r.uuid;o.name=r.name;o.position.fromArray(r.position);o.quaternion.fromArray(r.quaternion);o.scale.fromArray(r.scale);o.visible=r.visible;o.frustumCulled=r.frustumCulled;o.renderOrder=r.renderOrder;o.layers.mask=r.layers??1;if(r.up)o.up.fromArray(r.up);o.matrixAutoUpdate=r.matrixAutoUpdate;o.matrixWorldAutoUpdate=r.matrixWorldAutoUpdate??true;if(r.matrixWorld)o.matrixWorld.fromArray(r.matrixWorld);if(!o.matrixAutoUpdate){if(r.matrix)o.matrix.fromArray(r.matrix);else o.updateMatrix();}nodes.set(r.uuid,o);list.push(o);if(i%1000===0)await yieldFrame();}for(let i=0;i<list.length;i++){const r=data.nodes[i],o=list[i];o.userData=value(r.userData);if(r.parent)nodes.get(r.parent).add(o);if(i%1500===0)await yieldFrame();}return nodes.get(data.root);};
 status('Placing prepared rooms…');const source=await graph(manifest.source),bands=new Map();for(const [key,data]of manifest.bands)bands.set(key,await graph(data));const haze=await graph(manifest.haze),facade=await graph(manifest.facade),lounge=await graph(manifest.lounge),signs=manifest.signs?await graph(manifest.signs):new T.Group();const ship=value(manifest.ship);Object.assign(ship,{root:source,v2Prepared:true,v2PreparedBake:{bands,sources:manifest.bake.sources,meshes:manifest.bake.meshes},v2PreparedHaze:haze,v2PreparedFacade:facade,v2PreparedLounge:lounge,v2PreparedSigns:signs,v2PreparedRest:value(manifest.rest),v2PreparedSeats:manifest.seats});preparedShipAccess(ship);ship.root.updateMatrixWorld(true);
 status('Loading prepared collisions…');ship.v2PreparedColliders=await collider(manifest.colliders);ship.v2RoomFeatureSupports=value(manifest.roomFeatureSupports||[]);for(let i=0;i<geometries.length;i++)geometries[i].userData=value(manifest.geometries[i].userData);const geometryTemplates=new Map((manifest.geometryTemplates||[]).map(([key,id])=>[key,geometries[id]]));// Closures made here (the colliders' triangle count, stand-in bounds) keep this whole scope alive, so release() empties
 // what it holds once the caller has built its last graph: otherwise every decoded array stays in memory after the
 // meshes have dropped theirs.
 const release=()=>{arrays.length=0;geometries.length=0;nodes.clear();};
 return {ship,manifest,nodes,graph,geometryTemplates,release};
}
export function installPreparedColliders(target,source){Object.assign(target,source);target.addStatic=()=>0;target.addInstances=()=>{throw Error('Prepared walk attempted to compile new instance collisions');};target.commit=()=>{};target.addMover=function(name,positions,matrix=new T.Matrix4()){const list=this.v2PreparedMovers.get(name),cached=list?.shift();if(!cached)throw Error('Missing prepared movable collision: '+name);const bvh=cached.bvh;if(!bvh.geometry.boundingBox)bvh.geometry.computeBoundingBox();const mover={name,bvh,matrix:new T.Matrix4(),inverse:new T.Matrix4(),local:bvh.geometry.boundingBox,box:new T.Box3(),enabled:true,place(m){this.matrix.copy(m);this.inverse.copy(m).invert();this.box.copy(this.local).applyMatrix4(m);}};mover.place(matrix);this.movers.push(mover);return mover;};return target;}

export function addPreparedMover(target,name,bvh,matrix=new T.Matrix4()){if(!bvh.geometry.boundingBox)bvh.geometry.computeBoundingBox();const mover={name,bvh,matrix:new T.Matrix4(),inverse:new T.Matrix4(),local:bvh.geometry.boundingBox,box:new T.Box3(),enabled:true,place(m){this.matrix.copy(m);this.inverse.copy(m).invert();this.box.copy(this.local).applyMatrix4(m);}};mover.place(matrix);target.movers.push(mover);return mover;}
