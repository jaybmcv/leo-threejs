import * as T from 'three';
import {poseMaterial} from './packet-poses.js';
const O=T.Object3D.prototype;
// Keep each native attribute and its type. Small indexed pieces imported from
// a large GLB accessor copy only the vertices their draw can actually read.
export function collectRepeatedMeshes(scene,limit=48*1048576){
 const records=new WeakMap(),carriers=[],forms=new Map(),mats=new Map(),eligible=[],shapeCache=new WeakMap();
 function ok(o){const g=o.geometry,m=o.material;return o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh&&!o.isBatchedMesh&&!o.userData.bandMerged&&o.onBeforeRender===O.onBeforeRender&&o.onAfterRender===O.onAfterRender&&g&&!g.isInstancedBufferGeometry&&!Object.keys(g.morphAttributes).length&&!o.morphTexture&&!Array.isArray(m)&&poseMaterial(m)&&m.depthTest&&m.depthWrite&&m.visible&&!m.transparent&&!m.stencilWrite&&m.onBeforeRender===T.Material.prototype.onBeforeRender&&m.normalMapType!==T.ObjectSpaceNormalMap;}
 scene.traverse(o=>{if(ok(o)){eligible.push(o);mats.set(o.material,(mats.get(o.material)||0)+1);}});
 for(const o of eligible){const m=o.material;if(mats.get(m)<2)continue;const g=o.geometry;let row=shapeCache.get(g);
  if(!row){const attrs=Object.entries(g.attributes).sort(([a],[b])=>a.localeCompare(b)),p=g.attributes.position,i=g.index,l=i?.count??p?.count;
   if(!p||l<3||l%3||l>1300000||attrs.some(([,a])=>!a.array||a.count!==p.count||a.isInstancedBufferAttribute||a.isFloat16BufferAttribute||a.isInterleavedBufferAttribute||a.usage!==T.StaticDrawUsage)||i&&(!i.array||i.itemSize!==1||i.usage!==T.StaticDrawUsage))continue;
   const key=attrs.map(([k,a])=>[k,a.itemSize,a.array.constructor.name,a.gpuType,a.normalized].join('/')).join('|');
   row={g,i,l,attrs,p,key,rows:[],weight:0};shapeCache.set(g,row);let form=forms.get(key);if(!form)forms.set(key,form=[]);form.push(row);
  }
  const name=m.name||'';row.weight=Math.max(row.weight,(/botanical|Arboretum|P6_atrium_gardens|Ship_fitted_furniture|architecture|evergreen|reef/i.test(name)?6:1)*Math.min(15,mats.get(m)));row.rows.push(o);
 }
 const ordered=[...forms.values()].flat().sort((a,b)=>(b.weight*Math.sqrt(b.rows.length)/Math.sqrt(b.l))-(a.weight*Math.sqrt(a.rows.length)/Math.sqrt(a.l)));
 let total=0;const plans=new Map();for(const r of ordered){
  const bpp=r.attrs.reduce((s,[,a])=>s+a.itemSize*a.array.BYTES_PER_ELEMENT,0);
  if(total+4*r.l+bpp*Math.min(r.p.count,r.l,64)>limit)continue;
  const ids=new Map(),src=r.i?.array,mark=src?2**(src.BYTES_PER_ELEMENT*8)-1:-1;let valid=true;
  for(let i=0;i<r.l;i++){const j=src?src[i]:i;if(j===mark||j>=r.p.count){valid=false;break;}if(!ids.has(j))ids.set(j,ids.size);}
  const cost=ids.size*bpp+4*r.l;if(!valid||cost+total>limit)continue;total+=cost;
  let list=plans.get(r.key);if(!list)plans.set(r.key,list=[]);list.push([r,ids]);}
 for(const list of plans.values()){if(list.reduce((n,[r])=>n+r.rows.length,0)<2)continue;
  const g=new T.InstancedBufferGeometry(),N=list.reduce((n,[r])=>n+r.l,0),V=list.reduce((n,[,ids])=>n+ids.size,0);g.instanceCount=0;
  const all=new Uint32Array(N);g.setIndex(new T.BufferAttribute(all,1));const set={packet:g,width:4};
  for(const [k,a] of list[0][0].attrs){const attr=new T.BufferAttribute(new a.array.constructor(V*a.itemSize),a.itemSize,a.normalized);attr.gpuType=a.gpuType;g.setAttribute(k,attr);}
  let vo=0,io=0;for(const [r,ids] of list){for(const [k,a] of r.attrs){const d=g.attributes[k].array,s=a.itemSize;for(const [j,l] of ids){const to=(l+vo)*s,from=j*s;for(let z=0;z<s;z++)d[to+z]=a.array[from+z];}}
   for(let j=0;j<r.l;j++)all[io+j]=vo+ids.get(r.i?r.i.array[j]:j);
   const guard=r.attrs.map(([k,a])=>[k,a,a.version]);for(const o of r.rows)records.set(o,{g:r.g,i:r.i,version:r.i?.version,attrs:guard,off:io,count:r.l,mat:o.material,mv:o.material.version,side:o.material.side,set});
   vo+=ids.size;io+=r.l;
  }const carrier=new T.Mesh(g,[]);carrier.name='Desktop repeated mesh vertex buffers';carrier.frustumCulled=false;carrier.userData={renderOnly:true,noCollide:true};carriers.push(carrier);
 }return {records,carriers,bytes:total};
}
