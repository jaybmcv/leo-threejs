import * as T from 'three';
// These transparent draws can share all GPU state except tint, roughness,
// emission, metalness and opacity. They retain their exact native blend order.
const O=T.Object3D.prototype,M=T.Material.prototype;
export function glassMaterial(m){return !!m && (m.constructor===T.MeshBasicMaterial||m.constructor===T.MeshStandardMaterial)&&m.transparent&&!m.depthWrite&&m.depthTest&&m.blending===T.NormalBlending&&!m.polygonOffset&&!m.stencilWrite&&!m.alphaToCoverage&&!m.alphaHash&&!m.alphaTest&&!m.wireframe&&!m.transmission&&!m.clippingPlanes?.length&&
 (m.side!==T.DoubleSide||m.forceSinglePass)&&!m.flatShading&&!m.vertexColors&&!Object.values(m).some(a=>a?.isTexture)&&
 (m.onBeforeCompile===M.onBeforeCompile||m.onBeforeCompile?.poseMatrices&&m.onBeforeCompile.cornerShade)&&m.onBeforeRender===M.onBeforeRender;}
export function glassRecordOK(g,r){return !!r&&g===r.g&&g.index===r.i&&g.index?.version===r.iv&&r.guard.every(([k,a,v])=>g.attributes[k]===a&&a.version===v);}
export function collectGlass(scene,maxBytes=32*1048576){
 const records=new WeakMap(),carriers=[],groups=new Map(),form=new Map();let used=0;
 scene.traverse(o=>{if(!o.isMesh||o.isBatchedMesh||o.isInstancedMesh||o.isSkinnedMesh||o.onBeforeRender!==O.onBeforeRender||o.onAfterRender!==O.onAfterRender)return;
  const g=o.geometry,ms=[].concat(o.material??[]);if(!ms.length||!ms.some(m=>glassMaterial(m))||!g||g.isInstancedBufferGeometry||Object.keys(g.morphAttributes).length)return;
  const p=g.attributes.position,n=g.attributes.normal,i=g.index,attrs=[p,n];if(!p||!n||attrs.some(a=>a.itemSize!==3||a.isInterleavedBufferAttribute||a.isFloat16BufferAttribute||a.isInstancedBufferAttribute||!(a.array instanceof Float32Array)||a.normalized||a.usage!==T.StaticDrawUsage)||n.count!==p.count||i&&(!i.array||i.itemSize!==1||i.usage!==T.StaticDrawUsage))return;
  const l=i?.count??p.count;if(l<3||l>700000||l%3)return;
  let key=form.get(p);if(!key)form.set(p,key=new Map());let By=key.get(n);if(!By)key.set(n,By=new Map());let rec=By.get(i);
  if(!rec){rec={p,n,i,l,os:[],indexed:!!i};By.set(i,rec);groups.set(rec,rec);}rec.os.push([o,g]);});
 const selections=[];let nv=0,ni=0;
 for(const r of [...groups.values()].sort((a,b)=>b.os.length/b.l-a.os.length/a.l)){
  if(r.l*4+used>maxBytes)continue;
  const ids=new Map(),ix=r.i?.array,sentinel=ix?2**(ix.BYTES_PER_ELEMENT*8)-1:-1;let valid=true;for(let j=0;j<r.l;j++){const id=ix?ix[j]:j;if(id===sentinel||id>=r.p.count){valid=false;break;}if(!ids.has(id))ids.set(id,ids.size);}
  const cost=ids.size*24+r.l*4;if(!valid||cost+used>maxBytes)continue;selections.push({r,ids,io:ni,vo:nv});nv+=ids.size;ni+=r.l;used+=cost;
 }
 if(!ni)return {records,carriers,bytes:0};
 const pack=new T.InstancedBufferGeometry(),ip=new Uint32Array(ni),p=new Float32Array(nv*3),n=new Float32Array(nv*3);pack.instanceCount=0;
 pack.setIndex(new T.BufferAttribute(ip,1));pack.setAttribute('position',new T.BufferAttribute(p,3));pack.setAttribute('normal',new T.BufferAttribute(n,3));const set={packet:pack,width:4};
 for(const {r,ids,io,vo} of selections){for(const [old,k] of ids){const a=old*3,b=(vo+k)*3;for(let j=0;j<3;j++){p[b+j]=r.p.array[a+j];n[b+j]=r.n.array[a+j];}}
  for(let k=0;k<r.l;k++)ip[io+k]=vo+ids.get(r.i?r.i.array[k]:k);
  for(const [o,g] of r.os)records.set(o,{g,i:g.index,iv:g.index?.version,guard:[['position',r.p,r.p.version],['normal',r.n,r.n.version]],set,off:io,count:r.l,slice:true,glass:true});
 }
 const c=new T.Mesh(pack,[]);c.name='Desktop glazing vertex buffers';c.userData={renderOnly:true,noCollide:true};c.frustumCulled=false;carriers.push(c);return {records,carriers,bytes:used};
}
