// Reorder only ordinary opaque submissions whose geometric depths cannot tie.
// Every passed item is separated from the moving item by a world-space gap.
// Group order, custom callbacks, transparent content and depth-query barriers
// retain their original positions. Three still performs every normal draw test.
import * as T from 'three';
import {indexedDrawBox} from './indexed-draw-box.js';
import {positionsKept} from './shader-hooks.js';
const O=T.Object3D.prototype,M=T.Material.prototype;
export function commutePackets(renderer,scene,records,active){
 const list=renderer.renderLists.get(scene,0),sort=list.sort,boxes=new WeakMap(),ord=new WeakMap();let serial=0,folds=0;
 function span(ref){
  const {object:o,geometry:g,material:m,group}=ref;if(!o.isMesh||o.isBatchedMesh||o.isSkinnedMesh||o.isInstancedMesh||o.onBeforeRender!==O.onBeforeRender||o.onAfterRender!==O.onAfterRender||!g||g.isInstancedBufferGeometry||Object.keys(g.morphAttributes).length)return null;
  if(!m||m.onBeforeRender!==M.onBeforeRender||!(m.isMeshStandardMaterial||m.isMeshBasicMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial)||m.transparent||m.polygonOffset||m.stencilWrite||m.wireframe||m.transmission||m.displacementMap||m.alphaHash||!m.depthWrite||!m.colorWrite||!m.depthTest||m.blending!==T.NormalBlending&&m.blending!==T.NoBlending||m.depthFunc!==T.LessEqualDepth&&m.depthFunc!==T.LessDepth||!positionsKept(m)&&!m.onBeforeCompile?.shipPlateOffsets)return null;
  const shape=indexedDrawBox(g,group)||g.boundingBox;if(!shape)return null;
  let b=boxes.get(ref);if(!b)boxes.set(ref,b=new T.Box3());return b.copy(shape).applyMatrix4(o.matrixWorld).expandByScalar(.1);
 }
 function run(rows,first,end){
  for(let i=first;i<end-1;i++){const a=rows[i],r=records.get(a.object);if(!r)continue;
   if(rows[i+1].material===a.material&&records.get(rows[i+1].object)?.set===r.set)continue;
   for(let j=i+2;j<Math.min(end,i+26);j++){const b=rows[j];if(b.material!==a.material||records.get(b.object)?.set!==r.set)continue;const bounds=boxes.get(b);let ok=true;
    for(let k=i+1;k<j;k++)if(boxes.get(rows[k]).intersectsBox(bounds)){ok=false;break;}
    if(!ok)continue;for(let k=j;k>i+1;k--)rows[k]=rows[k-1];rows[i+1]=b;folds++;break;
   }
  }
 }
 list.sort=function(){sort.apply(this,arguments);if(!active()||renderer.clippingPlanes?.length||!renderer.capabilities.reversedDepthBuffer&&!renderer.capabilities.logarithmicDepthBuffer)return;
  const rows=this.opaque;let begin=0;for(let j=0;j<=rows.length;j++){const q=rows[j],next=q&&span(q);
   if(!next||j>begin&&(q.groupOrder!==rows[begin].groupOrder||q.renderOrder!==rows[begin].renderOrder)){if(j-begin>2)run(rows,begin,j);begin=next?j:j+1;}
  }
 };
 return ()=>folds;
}
