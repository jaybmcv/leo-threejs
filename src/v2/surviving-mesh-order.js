import * as T from 'three';
import {indexedDrawBox} from './indexed-draw-box.js';
import {packetOrder,poolOrder} from './opaque-packet-order.js';
import {positionsKept} from './shader-hooks.js';
import {poseMaterial} from './packet-poses.js';
const objects=T.Object3D.prototype,materials=T.Material.prototype;
// Only plain opaque draws with stock side effects may cross. Multi-draw carrier
// setup, external hooks, depth queries and other render passes are boundaries.
export function lateOpaqueRow(g,m,o,wide=false){
 return o.isMesh&&!o.isInstancedMesh&&!o.isBatchedMesh&&!o.isSkinnedMesh&&!o.morphTexture&&!g.isInstancedBufferGeometry&&!Object.keys(g.morphAttributes).length
  &&o.onBeforeRender===objects.onBeforeRender&&o.onAfterRender===objects.onAfterRender&&m.onBeforeRender===materials.onBeforeRender&&(poseMaterial(m)||wide&&positionsKept(m)&&!m.wireframe&&!m.transparent&&!m.transmission&&!m.clippingPlanes)&&(!m.onBeforeCompile?.shipPlateOffsets||wide&&m.onBeforeCompile?.solidPlateWitness)&&!m.stencilWrite
  &&!m.alphaHash&&!m.alphaToCoverage&&!m.polygonOffset&&!m.stencilWrite&&m.colorWrite&&m.depthTest&&m.depthWrite
  &&(m.blending===T.NoBlending||m.blending===T.NormalBlending)&&(m.depthFunc===T.LessDepth||m.depthFunc===T.LessEqualDepth);
}
export function survivingMeshOrder(getRecord,submit,getOptions=null){
 const rows=[],cache=new WeakMap(),ids=new WeakMap(),orders=new Map();let serial=0,num=0,previous='',have=new Set(),repeat=false;
 const id=q=>{if(!ids.has(q))ids.set(q,++num);return ids.get(q);};
 function drain(){if(!rows.length)return;const draw=(r)=>{const [c,, , ,o]=r.args;o.modelViewMatrix.multiplyMatrices(c.matrixWorldInverse,o.matrixWorld);o.normalMatrix.getNormalMatrix(o.modelViewMatrix);submit(...r.args);};
  if(repeat&&rows.length>2){const sig=rows.map(r=>r.stamp).join('.');let order=orders.get(sig);if(!order){order=getOptions?poolOrder(rows):packetOrder(rows);if(orders.size>=256)orders.delete(orders.keys().next().value);orders.set(sig,order);}for(const i of order)draw(rows[i]);}else for(const r of rows)draw(r);
  rows.length=0;repeat=false;have.clear();
 }
 return {drain,push(c,w,g,m,o,range){
  if(!lateOpaqueRow(g,m,o,!!getOptions))return false;
  const p=g.attributes.position,i=g.index;if(!p?.array||p.isInterleavedBufferAttribute||p.itemSize!==3||p.normalized||p.isFloat16BufferAttribute||p.usage!==T.StaticDrawUsage)return false;
  let groupOrder=0;for(let q=o.parent;q;q=q.parent)if(q.isGroup){groupOrder=q.renderOrder;break;}
  const boundary=groupOrder+'/'+o.renderOrder;
  if(rows.length&&(!getOptions&&previous!==boundary||rows.length>=(getOptions?160:80)))drain();previous=boundary;
  const rec=getRecord(o),key=rec?[id(rec.set),m.type,m.map?.id,m.side,m.onBeforeCompile?.finishAtlas?.id,o.receiveShadow].join('/'):null;
  const hooks=m.onBeforeCompile;const kinds=getOptions?getOptions(o).filter(Boolean).map(r=>[id(r.set),m.constructor.name,m.side,!!m.alphaTest,!!m.map,m.depthFunc,!!o.receiveShadow,hooks.finishLight? id(hooks.finishLight):0].join('/')):null;
  const stamp=kinds?.join('|')??'';let r=cache.get(o);if(!r||r.g!==g||r.m!==m||r.key!==key||r.kinds!==stamp||r.p!==p||r.pv!==p.version||r.i!==i||r.iv!==i?.version||r.a!==g.drawRange.start||r.b!==g.drawRange.count||r.s!==range?.start||r.n!==range?.count||!r.mx.equals(o.matrixWorld)){
   let shape=indexedDrawBox(g,range,true);if(!shape&&p.count<=250000)shape=new T.Box3().setFromBufferAttribute(p);if(!shape||shape.isEmpty())return false;
   const box=shape.clone().applyMatrix4(o.matrixWorld).expandByScalar(.20);
   if(!Number.isFinite(box.min.x+box.min.y+box.min.z+box.max.x+box.max.y+box.max.z))return false;
   r={g,m,key,kinds:stamp,p,pv:p.version,i,iv:i?.version,a:g.drawRange.start,b:g.drawRange.count,s:range?.start,n:range?.count,mx:o.matrixWorld.clone(),box,stamp:++serial};cache.set(o,r);
  }
  rows.push({key,keys:kinds,box:r.box,stamp:r.stamp,args:[c,w,g,m,o,range?{...range}:null]});for(const k of kinds||[key])if(k){repeat||=have.has(k);have.add(k);}return true;
 }};
}
