import * as T from 'three';
// A padded attribute is allowed only when the original native shader never
// reads it. Preserve the RGB/RGBA distinction used by Three's alpha shader.
const lengths={position:3,normal:3,color:3,uv:2};
const guideLengths={...lengths,shipPart:1,shipPanelUV:2};
const definedZero=v=>v===undefined||Array.isArray(v)&&v.every(x=>x===0);
const coated=m=>m.onBeforeCompile?.shipPlateOffsets===true&&m.onBeforeCompile?.solidPlateWitness===true&&m.onBeforeCompile?.orderedMultiDraw===true;
export function uniformVertexLayout(g,m,guide=false,unified=false){
 const a=g.attributes,shape=guide?guideLengths:lengths;if(!a.position||m.constructor!==T.MeshBasicMaterial&&m.constructor!==T.MeshStandardMaterial||
  m.onBeforeCompile!==T.Material.prototype.onBeforeCompile&&m.onBeforeCompile?.poseMatrices!==true&&!(guide&&coated(m))||m.displacementMap||m.flatShading||m.normalMapType===T.ObjectSpaceNormalMap)return null;
 if(guide&&coated(m)&&(!a.normal||!a.shipPart||!a.shipPanelUV&&!definedZero(m.defaultAttributeValues?.shipPanelUV)))return null;
 if(Object.keys(a).some(k=>!(k in shape))||!a.normal&&(!m.isMeshBasicMaterial||m.envMap)||!a.color&&m.vertexColors||!a.uv&&Object.values(m).some(v=>v?.isTexture&&v!==m.envMap))return null;
 for(const [k,v] of Object.entries(a)){
  if(!v.array||v.itemSize!==shape[k]&&!(k==='color'&&v.itemSize===4)||v.count!==a.position.count||v.isInstancedBufferAttribute||v.isFloat16BufferAttribute||v.isGLBufferAttribute||v.gpuType===T.IntType||
   (v.isInterleavedBufferAttribute?v.data:v).usage!==T.StaticDrawUsage||![Float32Array,Int16Array,Uint16Array,Int8Array,Uint8Array,Uint8ClampedArray].includes(v.array.constructor))return null;
 }return (guide&&(unified||a.shipPart||a.shipPanelUV||coated(m))?'guide-':'')+(a.color?.itemSize===4?'rgba':'rgb');
}
export function retainedVertexPool(scene,limit,instances=false,slices=false,unified=false){
 const records=new WeakMap(),carriers=[],rows=new Map(),kinds=new Map(),O=T.Object3D.prototype;
 scene.traverse(o=>{const g=o.geometry,ms=Array.isArray(o.material)?o.material:null,sl=!!(slices&&ms?.length&&o.parent?.name==='V2_phone_band_merges'),m=sl?ms[0]:o.material;if(!o.isMesh||instances!==null&&!!o.isInstancedMesh!==instances||o.isSkinnedMesh||o.isBatchedMesh||o.userData.bandMerged&&!sl||!g||g.isInstancedBufferGeometry||o.morphTexture||Object.keys(g.morphAttributes).length||Array.isArray(m)||!m||m.transparent||!m.depthTest||!m.depthWrite||m.onBeforeRender!==T.Material.prototype.onBeforeRender||o.onBeforeRender!==O.onBeforeRender||o.onAfterRender!==O.onAfterRender)return;
  const layout=uniformVertexLayout(g,m,slices,unified);
  if(sl&&ms.some(v=>!v||v.transparent||!v.depthTest||!v.depthWrite||v.onBeforeRender!==T.Material.prototype.onBeforeRender||uniformVertexLayout(g,v,slices,unified)!==layout))return;
  const ix=g.index,pc=g.attributes.position?.count,size=ix?.count??pc;
  if(!layout||size<3||size%3||size>(sl?850000:160000)||ix&&(!ix.array||ix.itemSize!==1||ix.usage!==T.StaticDrawUsage))return;
  let r=rows.get(g);if(!r){r={g,layout,ix,pc,size,members:[]};rows.set(g,r);}if(r.layout!==layout)return;r.members.push({o,m,sl});kinds.set(m,(kinds.get(m)||0)+1);
 });
 let used=0;const bank={rgb:[],rgba:[],'guide-rgb':[],'guide-rgba':[]};const rank=r=>r.members.reduce((n,{o,m,sl})=>n+Math.min(28,kinds.get(m)||1)*(sl?5:instances===null&&o.isInstancedMesh?3:1),0)/Math.sqrt(r.size);
 for(const r of [...rows.values()].sort((a,b)=>rank(b)-rank(a))){const ids=new Map(),ix=r.ix?.array,stop=ix&&2**(ix.BYTES_PER_ELEMENT*8)-1,bpp=(r.layout.endsWith('rgba')?48:44)+(r.layout.startsWith('guide-')?12:0);if(used+4*r.size>limit)continue;
  let ok=true;for(let t=0;t<r.size;t++){const i=ix?ix[t]:t;if(i===stop||i>=r.pc){ok=false;break;}if(!ids.has(i))ids.set(i,ids.size);}
  const cost=4*r.size+ids.size*bpp;if(!ok||cost+used>limit)continue;used+=cost;bank[r.layout].push({r,ids});
 }
 for(const [form,list] of Object.entries(bank)){if(!list.length)continue;const g=new T.InstancedBufferGeometry(),nv=list.reduce((n,q)=>n+q.ids.size,0),ni=list.reduce((n,q)=>n+q.r.size,0),all=new Uint32Array(ni);g.instanceCount=0;g.setIndex(new T.BufferAttribute(all,1));const set={packet:g,width:4};
  for(const [k,v] of Object.entries(form.startsWith('guide-')?guideLengths:lengths)){const w=k==='color'&&form.endsWith('rgba')?4:v;g.setAttribute(k,new T.BufferAttribute(new Float32Array(nv*w),w));}
  let vo=0,io=0;for(const {r,ids} of list){for(const [k,src] of Object.entries(r.g.attributes)){
   const d=g.attributes[k];for(const [old,l] of ids){const j=(l+vo)*d.itemSize;d.array[j]=src.getX(old);if(d.itemSize>=2)d.array[j+1]=src.getY(old);if(d.itemSize>=3)d.array[j+2]=src.getZ(old);if(d.itemSize===4)d.array[j+3]=src.getW(old);}}
   for(let i=0;i<r.size;i++)all[io+i]=vo+ids.get(r.ix?r.ix.array[i]:i);
   const attrs=Object.entries(r.g.attributes).map(([k,v])=>[k,v,(v.data||v).version]);
   for(const {o,m,sl} of r.members)records.set(o,{guide:slices,unified,slice:sl,g:r.g,i:r.ix,version:r.ix?.version,mat:m,mv:m.version,side:m.side,attrs,layout:form,off:io,count:r.size,set});io+=r.size;vo+=ids.size;}
  const holder=new T.Mesh(g,[]);holder.userData={noCollide:true,renderOnly:true};holder.name='Desktop native vertex pool';holder.frustumCulled=false;carriers.push(holder);
 }
 return {records,carriers,bytes:used};
}
export function layoutStill(r,g,m){
 return !r.layout||(r.slice||r.mat===m&&m.version===r.mv)&&uniformVertexLayout(g,m,r.guide,r.unified)===r.layout&&Object.keys(g.attributes).length===r.attrs.length&&r.attrs.every(([k,a,v])=>g.attributes[k]===a&&(a.data||a).version===v);
}
