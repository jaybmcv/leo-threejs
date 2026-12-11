import * as T from 'three';
import {desktopRunSet} from './draw-runs.js';
import {positionsKept} from './shader-hooks.js';
import {projectBounds,orderGlass} from './glass-order.js';
import {decorationBounds} from './decoration-bounds.js';
const O=T.Object3D.prototype,M=T.Material.prototype;
// Sort only disjoint screen footprints. Every pair sharing a possible covered
// sample retains its original ordering, including panes in different rooms.
export function orderTransparentQuads(renderer,scene,camera,active){
 const list=renderer.renderLists.get(scene,0),sort=list.sort,vp=new T.Matrix4(),world=new T.Box3(),b=new T.Box3(),mat=new T.Matrix4(),cache=new WeakMap(),viewport=new T.Vector4(),deco=decorationBounds();
 function shape(g){const p=g?.attributes.position;if(!p?.array||p.isFloat16BufferAttribute||p.itemSize!==3||p.isGLBufferAttribute||p.count>300000)return null;const a=p.isInterleavedBufferAttribute?p.data:p;if(a.usage!==T.StaticDrawUsage)return null;let q=cache.get(p);if(!q||q.ver!==a.version){cache.set(p,q={ver:a.version,box:new T.Box3().setFromBufferAttribute(p)});}return q.box;}
 function bounds(r){
  const {object:o,geometry:g,material:m}=r;if(o.onBeforeRender!==O.onBeforeRender||o.onAfterRender!==O.onAfterRender||m.onBeforeRender!==M.onBeforeRender||m.stencilWrite||m.alphaHash||m.clippingPlanes?.length||m.isShaderMaterial||m.isRawShaderMaterial||m.transmission||m.displacementMap||!m.visible||m.wireframe||!m.transparent||m.depthWrite||m.polygonOffset||!m.depthTest)return null;
  if(!o.isMesh){if(!deco(o,g,m,camera,renderer,world))return null;return world;}
  if(o.isSkinnedMesh||o.isBatchedMesh||g.isInstancedBufferGeometry||Object.keys(g.morphAttributes).length||o.morphTexture||!positionsKept(m))return null;
  const q=shape(g);if(!q)return null;if(o.isInstancedMesh){if(!o.instanceMatrix?.array||o.count===0||o.count>128||o.count>o.instanceMatrix.count)return null;world.makeEmpty();for(let j=0;j<o.count;j++){o.getMatrixAt(j,mat);world.union(b.copy(q).applyMatrix4(mat));}}else world.copy(q);
  return world.applyMatrix4(o.matrixWorld).expandByScalar(.065);
 }
 list.sort=function(){sort.apply(this,arguments);if(!active()||!camera.isPerspectiveCamera||scene.overrideMaterial||renderer.clippingPlanes?.length)return;
  renderer.getCurrentViewport(viewport);if(viewport.z<=0||viewport.w<=0)return;vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const px=.0001+4/viewport.z,py=.0001+4/viewport.w,refs=this.transparent;let start=0,rows=[],keys=new Set(),repeated=false;
  function end(){if(repeated&&rows.length>=3){const order=orderGlass(rows);for(let j=0;j<order.length;j++)refs[start+j]=order[j];}rows=[];keys.clear();repeated=false;}
  for(let k=0;k<refs.length;k++){const r=refs[k],o=r.object,m=r.material;
   if(rows.length&&(r.groupOrder!==rows[0].ref.groupOrder||r.renderOrder!==rows[0].ref.renderOrder||rows.length>=96))end();
   const b=bounds(r),rect=b&&projectBounds(b,vp,px,py);if(!rect){end();continue;}if(!rows.length)start=k;
   const key=desktopRunSet.get(o)||(o.isSprite?m.map||m:m);if(keys.has(key))repeated=true;keys.add(key);rows.push({ref:r,rect,key});
  }end();
 };
}
