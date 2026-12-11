import {Box3,Matrix4,Vector3,StaticDrawUsage,Object3D} from 'three';
import {clusteredBounds} from './clustered-bounds.js';
import {geometryKept} from './shader-hooks.js';
const cache=new WeakMap(),world=new WeakMap(),matrix=new Matrix4(),point=new Vector3();
// Divide a sparse drawing into spatial boxes. Each triangle belongs in one
// box with all three vertices. No triangle is cut and cavities stay empty.
function localPieces(g,fine=false){
 const p=g?.attributes.position,i=g?.index;
 if(!p||!i||p.usage!==StaticDrawUsage||i.usage!==StaticDrawUsage||!i.array||i.count>(fine?300000:60000)||!p.array||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||!(p.array instanceof Float32Array)||g.drawRange.start!==0||g.drawRange.count!==Infinity||i.count%3||g.isInstancedBufferGeometry||Object.keys(g.morphAttributes).length)return null;
 const old=cache.get(g);if(old&&(!fine||old.fine)&&old.p===p&&old.i===i&&old.pv===p.version&&old.iv===i.version)return old;
 const cells=new Map(),v=new Vector3(),whole=new Box3(),t=new Box3();
 for(let j=0;j<i.count;j+=3){t.makeEmpty();
  for(let k=0;k<3;k++){const a=i.array[j+k];if(a>=p.count)return null;point.fromBufferAttribute(p,a);if(!Number.isFinite(point.x+point.y+point.z))return null;t.expandByPoint(point);}
  whole.union(t);t.getCenter(v);const key=Math.floor(v.x/4)+'/'+Math.floor(v.y/3)+'/'+Math.floor(v.z/4);let b=cells.get(key);if(!b)cells.set(key,b=new Box3());b.union(t);
 }const boxes=clusteredBounds([...cells.values()],fine?32:8)||[whole];
 const row={fine,p,i,pv:p.version,iv:i.version,whole,boxes};cache.set(g,row);return row;
}
const guide=m=>!!m?.onBeforeCompile?.shipPlateOffsets&&m.onBeforeCompile.solidPlateWitness===true&&!m.isShaderMaterial&&!m.displacementMap;
export function piecesUnchanged(o,r){
 if(o.isSkinnedMesh||o.isBatchedMesh||o.geometry?.isInstancedBufferGeometry||Object.keys(o.geometry?.morphAttributes??{}).length||o.onAfterRender!==Object3D.prototype.onAfterRender)return false;
 return r.g===o.geometry&&r.p===o.geometry.attributes.position&&r.i===o.geometry.index&&r.pv===r.p.version&&r.iv===r.i.version&&o.geometry.drawRange.start===0&&o.geometry.drawRange.count===Infinity&&r.mat===o.material&&r.hook===r.mat.onBeforeCompile&&r.m.equals(o.matrixWorld)&&r.im===o.instanceMatrix&&r.imv===r.im?.version&&o.count===r.n&&!o.morphTexture&&!o.userData.occlusionBox&&o.onBeforeRender===Object3D.prototype.onBeforeRender&&(geometryKept(r.mat)||r.guide&&guide(r.mat));
}
export function memberPieces(o,wide=false){
 if(o.onAfterRender!==Object3D.prototype.onAfterRender)return null;
 if(!o.isMesh||o.isBatchedMesh||o.isSkinnedMesh||o.morphTexture||Array.isArray(o.material)||!geometryKept(o.material)&&!(wide&&guide(o.material))||o.userData.occlusionBox||o.onBeforeRender!==Object3D.prototype.onBeforeRender||Object.keys(o.geometry.morphAttributes).length)return null;
 let row=world.get(o);if(row&&(!wide||row.wide)&&piecesUnchanged(o,row))return row;
 const l=localPieces(o.geometry,wide);if(!l)return null;
 let boxes=[];if(o.isInstancedMesh){const im=o.instanceMatrix,n=o.count;if(!im?.array||!(n>=1&&n<=Math.min(128,im.count)))return null;
  for(let j=0;j<n;j++){o.getMatrixAt(j,matrix);matrix.premultiply(o.matrixWorld);if(!matrix.elements.every(Number.isFinite))return null;boxes.push(l.whole.clone().applyMatrix4(matrix));}
  boxes=clusteredBounds(boxes,16)||boxes;
 }else if(l.boxes.length>1)boxes=l.boxes.map(b=>b.clone().applyMatrix4(o.matrixWorld));
 if(boxes.length<2)return null;
 const shifted=wide&&guide(o.material);if(shifted)for(const box of boxes)box.expandByScalar(.06);
 row={wide,guide:shifted,g:o.geometry,p:l.p,i:l.i,pv:l.pv,iv:l.iv,boxes,mat:o.material,hook:o.material.onBeforeCompile,m:o.matrixWorld.clone(),im:o.instanceMatrix,imv:o.instanceMatrix?.version,n:o.count};world.set(o,row);return row;
}
