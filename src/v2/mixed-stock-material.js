import * as T from 'three';
// With no auxiliary maps, stock MeshBasic's indirect white light gives
// exactly diffuseColor.rgb before the common output, fog and tone mapping.
const M=T.Material.prototype;
const ignore=new Set(['id','uuid','name','version','userData','_listeners','color','defines','defaultAttributeValues','onBeforeCompile','customProgramCacheKey']);
const safe=m=>(m?.constructor===T.MeshStandardMaterial||m?.constructor===T.MeshBasicMaterial)&&m.onBeforeCompile===M.onBeforeCompile&&m.onBeforeRender===M.onBeforeRender&&m.customProgramCacheKey===M.customProgramCacheKey&&!m.transparent&&m.depthTest&&m.depthWrite&&!m.alphaTest&&!m.alphaHash&&!m.alphaToCoverage&&!m.stencilWrite&&!m.polygonOffset&&!m.wireframe&&!m.clippingPlanes&&!(m.defines&&Object.keys(m.defines).some(k=>k!=='STANDARD'))&&!Object.values(m).some(v=>v?.isTexture&&v!==m.map)&&!m.flatShading;
export function stockPair(a,b,same,flags){
 if(a.constructor===b.constructor||!safe(a)||!safe(b))return false;
 for(const k of Object.keys(a))if(k in b&&!ignore.has(k)&&!same(a[k],b[k])){
  if(k==='vertexColors'&&flags.tinted||k==='side'&&flags.sided&&[T.FrontSide,T.DoubleSide].includes(a.side)&&[T.FrontSide,T.DoubleSide].includes(b.side)||k==='map'&&flags.mapOK)continue;return false;
 }
 return JSON.stringify(a.defaultAttributeValues)===JSON.stringify(b.defaultAttributeValues);
}
export function stockShading(s,slots,n){
 s.uniforms.deckUnlit={value:slots};
 const v='flat varying highp int deckBasic;\n';
 s.vertexShader='uniform highp int deckUnlit['+n+'];\n'+v+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n deckBasic=deckUnlit[gl_DrawID];');
 s.fragmentShader=v+s.fragmentShader.replace('#include <opaque_fragment>','if(deckBasic==1)outgoingLight=diffuseColor.rgb;\n#include <opaque_fragment>');
}
