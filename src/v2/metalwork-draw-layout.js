// Identity of a shader authored in atrium-metalwork. First-party geometry
// stores UV, the profile index, and linear vertex colour even without normals.
export const metalworkMaterials=new WeakMap();
export function metalworkState(m){
 const rec=metalworkMaterials.get(m);return rec&&rec.hook===m.onBeforeCompile&&m.onBeforeRender===rec.render&&m.isMeshBasicMaterial&&m.depthTest&&m.depthWrite&&m.colorWrite&&!m.wireframe&&!m.transparent&&!m.alphaTest&&!m.clippingPlanes&&!m.polygonOffset&&!m.stencilWrite&&!m.map&&!m.envMap&&m.vertexColors&&Number.isFinite(rec.night?.value)?rec:null;
}
const skip=new Set(['uuid','name','version','userData','_listeners','onBeforeCompile','customProgramCacheKey']);
export function likeMetalwork(a,b){
 const A=metalworkState(a),B=metalworkState(b);if(!A||!B||A.night.value!==B.night.value||a.customProgramCacheKey()!==b.customProgramCacheKey())return false;
 if(a===b)return true;for(const k of Object.keys(a)){if(skip.has(k))continue;const x=a[k],y=b[k];if(x===y||x?.isColor&&y?.isColor&&x.equals(y)||x?.isEuler&&y?.isEuler&&x.equals(y)||x?.isVector2&&y?.isVector2&&x.equals(y))continue;
  if(x&&y&&Object.getPrototypeOf(x)===Object.prototype&&Object.getPrototypeOf(y)===Object.prototype&&Object.keys(x).length===0&&Object.keys(y).length===0)continue;return false;}
 return Object.keys(b).every(k=>skip.has(k)||Object.hasOwn(a,k));
}
