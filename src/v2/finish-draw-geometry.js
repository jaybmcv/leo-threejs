import {shareDeckSlices} from './shared-deck-slices.js';
import * as T from 'three';

const identity=new T.Matrix4(),plain=T.Object3D.prototype;
const prepared=/^Walk_merged_/, fitted=/^(?:Guide_(?:ceiling_C_ribs|door_and_window_casing|fitted_wall_frame)|Ship_fitted_native_furniture_and_stairs|Ship garden \/ (?:Atrium|Neighborhood) trees (?:bark|canopy))$/;
const roomCraft=/^Ship_(?:studies_d|cafe_|bow_craft_|service_|fitted_|workroom_|museum_|public_|linen_|station_|market_|dispatch_|kitchen_|engine_|flight_|packing_|stock_|provision_)/;
const restart=a=>2**(8*a.BYTES_PER_ELEMENT)-1;
export function prepareFinishPackets(bands,scene,{localLimit=104*1024*1024,sharedLimit=112*1024*1024,broad=false,crossDeck=false,secondary=false,shareSlices=false}={}){
 const ids=new Map(),id=a=>{if(!ids.has(a))ids.set(a,ids.size);return ids.get(a);};
 const seen=new WeakSet(),shared=new Map(),local=new Map(),records=new WeakMap(),carriers=[];
 const stats={sources:0,packets:0,bytes:0,localBytes:0,folded:0};
 function add(o){
  if(seen.has(o))return;seen.add(o);const g=o.geometry,m=o.material;
  if(secondary&&(!o.isMesh||!g||g.attributes.position?.count>12000||g.index&&g.index.count>18000))return;
  if(!o.isMesh||o.isBatchedMesh||o.isInstancedMesh||o.isSkinnedMesh||o.userData.bandMerged||
     (!broad&&!prepared.test(o.name)&&!fitted.test(o.name)&&!roomCraft.test(o.name))||Array.isArray(m)||!m||m.wireframe||m.transmission||
     !g?.attributes.position||g.isInstancedBufferGeometry||Object.keys(g.morphAttributes).length||
     !crossDeck&&!o.matrixWorld.equals(identity)||o.userData.renderOnly||o.onBeforeRender!==plain.onBeforeRender||o.onAfterRender!==plain.onAfterRender)return;
  const attrs=Object.entries(g.attributes).sort(([a],[b])=>a.localeCompare(b)),ix=g.index;
  if(ix&&(!(ix.array instanceof Uint32Array||ix.array instanceof Uint16Array||ix.array instanceof Uint8Array)||ix.itemSize!==1)||
     attrs.some(([,a])=>!a.array||a.isInterleavedBufferAttribute||a.isFloat16BufferAttribute||a.isInstancedBufferAttribute||a.usage!==T.StaticDrawUsage))return;
  // Short slices of a large GLB can share a packet even when their source
  // attribute owners differ. Copy only the vertices actually referenced.
  const compact=crossDeck&&ix&&ix.count<=12000&&g.attributes.position.count>ix.count*2;
  const pool=!secondary&&!compact&&(prepared.test(o.name)||broad&&ix&&g.attributes.position.count>ix.count*2)?shared:local;
  if(pool===shared&&!ix||pool===local&&!compact&&g.attributes.position.count>(ix?.count??g.attributes.position.count)*2)return;
  const key=pool===shared?attrs.map(([k,a])=>k+id(a)).join('|')+'|'+ix.array.BYTES_PER_ELEMENT:
   (broad?'format':m.id)+'|'+attrs.map(([k,a])=>[k,a.itemSize,a.normalized,a.gpuType,a.array.constructor.name].join(':')).join('|');
  let f=pool.get(key);if(!f)pool.set(key,f=[]);f.push(o);
 }
 for(const band of bands.values())if(/^Walk_band_/.test(band.name))band.children.forEach(add);
 for(const root of scene?.children||[])if(root.name.startsWith('Ship garden / '))root.traverse(add);
 if(broad)scene[crossDeck?'traverse':'traverseVisible'](o=>{if(o.isMesh&&o.geometry?.index?.count<=20000)add(o);});
 // Existing band pieces sometimes share both vertices and indices. Borrow those buffers and keep each live material range.
 const slices=new Map();for(const o of (secondary?[]:scene?.getObjectByName('V2_phone_band_merges')?.children)||[]){
  const g=o.geometry,i=g?.index;if(!g?.userData.desktopRunBounds&&!(broad&&Array.isArray(o.material)&&o.material.length===1)||!o.isMesh||o.isInstancedMesh||!i?.array||!o.matrixWorld.equals(identity)||Object.keys(g.morphAttributes).length)continue;
  const attrs=Object.entries(g.attributes),key=attrs.map(([k,a])=>k+id(a)).join('|')+'|'+id(i);let set=slices.get(key);
  if(!set){const packet=new T.InstancedBufferGeometry();packet.attributes={...g.attributes};packet.setIndex(i);packet.instanceCount=0;set={packet,width:i.array.BYTES_PER_ELEMENT};slices.set(key,set);stats.packets++;}
  records.set(o,{g,i,version:i.version,mat:o.material[0],mv:o.material[0]?.version,side:o.material[0]?.side,off:0,set,slice:true,attrs:attrs.map(([k,a])=>[k,a,null]),count:i.count});stats.sources++;
 }
 if(shareSlices&&!secondary){const out=shareDeckSlices(scene.getObjectByName('V2_phone_band_merges')?.children||[],records,carriers,Math.min(48*1048576,localLimit/2));stats.sliceBytes=out.bytes;stats.sliceSources=out.sources;}
 const addSet=(f,packet,index,offsets,copied)=>{
  packet.instanceCount=0;packet.setIndex(new T.BufferAttribute(index,1));const set={packet,width:index.BYTES_PER_ELEMENT};
  for(const o of f){const g=o.geometry,i=g.index;records.set(o,{g,i,version:i?.version,mat:o.material,mv:o.material.version,side:o.material.side,off:offsets.get(copied?g:i),set,
    attrs:Object.entries(g.attributes).map(([k,a])=>[k,a,copied?a.version:null]),count:i?.count??g.attributes.position.count});}
  stats.sources+=f.length;stats.packets++;
 };
 for(const f of shared.values()){
  if(f.length<2)continue;
  const entries=new Map();let total=0;for(const o of f){const ix=o.geometry.index;if(!entries.has(ix)){entries.set(ix,total);total+=ix.count;}}
  const first=f[0].geometry,Type=first.index.array.constructor;
  if(!total||total*Type.BYTES_PER_ELEMENT>=0x7fffffff||stats.bytes+total*Type.BYTES_PER_ELEMENT>sharedLimit)continue;
  // Preserve the exact element type, including its primitive restart value.
  const index=new Type(total);for(const [a,off] of entries)index.set(a.array,off);
  const packet=new T.InstancedBufferGeometry();packet.attributes={...first.attributes};addSet(f,packet,index,entries,false);stats.bytes+=index.byteLength;
 }
 // Fitted furniture and foliage have small private vertex arrays. Join those only
 // within a bounded budget. Original geometry, bounds and collision remain intact.
 const localGroups=[],remaps=new Map();
 const fit=g=>{
  const n=g.attributes.position.count,i=g.index;if(!crossDeck||!i||n<=i.count*2||i.count>12000)return null;
  let map=remaps.get(g);if(map)return map;
  const used=new Map(),src=i.array,r=restart(src);
  for(const v of src){if(v===r)continue;if(v>=n)return null;if(!used.has(v))used.set(v,used.size);}
  remaps.set(g,used);return used;
 };
 const sizeOf=g=>fit(g)?.size??g.attributes.position.count;
 for(const group of local.values()){
  if(!broad){localGroups.push(group);continue;}
  const parts=new Map();for(const o of group){let a=parts.get(o.geometry);if(!a)parts.set(o.geometry,a=[]);a.push(o);}
  let chunk=[],size=0;
  for(const [g,a] of [...parts].sort((a,b)=>b[1].length/Math.max(1,b[0].attributes.position.count)-a[1].length/Math.max(1,a[0].attributes.position.count))){
   const cost=sizeOf(g)*Object.values(g.attributes).reduce((n,v)=>n+v.itemSize*v.array.BYTES_PER_ELEMENT,0)+(g.index?.count??g.attributes.position.count)*4;
   if(size+cost>Math.min(localLimit,24*1048576)&&chunk.length){localGroups.push(chunk);chunk=[];size=0;}
   chunk.push(...a);size+=cost;
  }if(chunk.length)localGroups.push(chunk);
 }
 for(const f of localGroups.sort((a,b)=>b.length-a.length)){
  if(f.length<2)continue;
  const gs=[...new Set(f.map(o=>o.geometry))],attrs=Object.entries(gs[0].attributes);
  const vertices=gs.reduce((s,g)=>s+sizeOf(g),0),count=gs.reduce((s,g)=>s+(g.index?.count??g.attributes.position.count),0);
  const Index=vertices<=65535?Uint16Array:Uint32Array;
  const bytes=attrs.reduce((s,[,a])=>s+a.itemSize*a.array.BYTES_PER_ELEMENT,0)*vertices+count*Index.BYTES_PER_ELEMENT;
  if(!count||bytes+stats.localBytes>localLimit||gs.some(g=>Object.values(g.attributes).some(a=>a.count!==g.attributes.position.count)))continue;
  const packet=new T.InstancedBufferGeometry(),ix=new Index(count),off=new Map();
  for(const [k,a] of attrs){const p=new T.BufferAttribute(new a.array.constructor(vertices*a.itemSize),a.itemSize,a.normalized);p.gpuType=a.gpuType;packet.setAttribute(k,p);}
  let vo=0,io=0;for(const g of gs){off.set(g,io);const used=fit(g),n=sizeOf(g);
   for(const [k,a] of attrs){const dest=packet.attributes[k].array,src=g.attributes[k].array,s=a.itemSize;
    if(!used)dest.set(src,vo*s);else for(const [orig,v] of used)for(let d=0;d<s;d++)dest[(vo+v)*s+d]=src[orig*s+d];}
   if(g.index){const a=g.index.array,r=restart(a);for(let j=0;j<a.length;j++)ix[io++]=a[j]===r?restart(ix):vo+(used?used.get(a[j]):a[j]);}
   else for(let j=0;j<n;j++)ix[io++]=vo+j;
   vo+=n;
  }
  addSet(f,packet,ix,off,true);stats.localBytes+=bytes;
  // WebGLRenderer uploads attributes while projecting this mesh. An empty
  // material list never enters a render list, even for a secondary camera.
  const carrier=new T.Mesh(packet,[]);carrier.name='Desktop finish vertex buffers';carrier.frustumCulled=false;
  carrier.userData={noCollide:true,renderOnly:true};carriers.push(carrier);
 }
 return {records,stats,carriers};
}
