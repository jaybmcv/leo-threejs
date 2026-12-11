// Bounds for the exact pose being submitted by Three. Each skin vertex is a
// convex combination of the same transformed vertex in up to four bones.
// The union of those bone support boxes encloses the blend for any pose.
import * as T from 'three';
const v=new T.Vector3(),m=new T.Matrix4(),n=new T.Matrix4(),part=new T.Box3(),cache=new WeakMap();
export function posedSkinBox(o,g,out){
 if(!o?.isSkinnedMesh||o.geometry!==g||Object.keys(g.morphAttributes||{}).length||o.isInstancedMesh||g.isInstancedBufferGeometry||o.bindMode!==T.AttachedBindMode&&o.bindMode!==T.DetachedBindMode)return false;
 const sk=o.skeleton,p=g.attributes.position,id=g.attributes.skinIndex,w=g.attributes.skinWeight,ix=g.index;
 if(!sk||!sk.bones?.length||sk.bones.length>256||!p||!id||!w||p.itemSize!==3||w.itemSize!==4||id.itemSize!==4||[p,w,id].some(a=>!a.array||a.isInterleavedBufferAttribute)||ix&&!ix.array)return false;
 const count=ix?ix.count:p.count;if(!count||count>250000||id.count!==p.count||w.count!==p.count)return false;
 let r=cache.get(g);if(!r||r.id!==id||r.w!==w||r.p!==p||r.ix!==ix||r.idv!==id.version||r.wv!==w.version||r.pv!==p.version||r.iv!==ix?.version){
  r={id,w,p,ix,idv:id.version,wv:w.version,pv:p.version,iv:ix?.version,boxes:new Map(),ok:true};cache.set(g,r);const seen=new Set();
  for(let k=0;k<count;k++){const j=ix?ix.getX(k):k;if(seen.has(j))continue;seen.add(j);if(!Number.isInteger(j)||j<0||j>=p.count){r.ok=false;break;}
   v.fromBufferAttribute(p,j);if(!Number.isFinite(v.x+v.y+v.z)){r.ok=false;break;}let sum=0;
   for(let s=0;s<4;s++){const weight=w.getComponent(j,s);if(!Number.isFinite(weight)||weight<0){r.ok=false;break;}sum+=weight;if(!weight)continue;const bone=id.getComponent(j,s);if(!Number.isInteger(bone)||bone<0||bone>255){r.ok=false;break;}let b=r.boxes.get(bone);if(!b)r.boxes.set(bone,b=new T.Box3());b.expandByPoint(v);}
   if(!r.ok||Math.abs(sum-1)>2e-7){r.ok=false;break;}
  }
 }
 if(!r.ok||!r.boxes.size||!(sk.boneMatrices instanceof Float32Array)||sk.boneTexture&&sk.boneTexture.image?.data!==sk.boneMatrices)return false;out.makeEmpty();
 n.multiplyMatrices(o.matrixWorld,o.bindMatrixInverse);const tr=n.elements;
 if(!Number.isFinite(tr[12]+tr[13]+tr[14])||Math.max(Math.abs(tr[12]),Math.abs(tr[13]),Math.abs(tr[14]))>20000)return false;
 for(const [j,b] of r.boxes){if(!sk.bones[j]||!sk.boneInverses[j])return false;
  m.multiplyMatrices(sk.bones[j].matrixWorld,sk.boneInverses[j]);for(let i=0;i<16;i++)if(Math.fround(m.elements[i])!==sk.boneMatrices[j*16+i])return false;m.fromArray(sk.boneMatrices,j*16).multiply(o.bindMatrix).premultiply(n);
  const e=m.elements;if(e[3]!==0||e[7]!==0||e[11]!==0||e[15]!==1)return false;
  out.union(part.copy(b).applyMatrix4(m));}
 const a=out.min,h=out.max;if(!Number.isFinite(a.x+a.y+a.z+h.x+h.y+h.z)||Math.max(h.x,h.y,h.z,-a.x,-a.y,-a.z)>20000)return false;
 out.expandByScalar(.045);return true;
}
