import * as T from 'three';
import {positionsKept,geometryKept} from './shader-hooks.js';
// Conservative bounds for the plane equations of every complete triangle in
// a draw range, separated into groups. A group whose bounds straddle the
// frustum is still empty if every native triangle faces away from this eye.
export function faceClusterTest(){
 const cache=new WeakMap(),O=T.Object3D.prototype,position=new T.Vector3(),local=new T.Vector3(),m=new T.Matrix4(),inverse=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),world=new T.Box3();let built=0;
 function shape(g,p,ix,lo,hi,budget){
  let rec=cache.get(g);if(!rec||p!==rec.p||ix!==rec.i||p.version!==rec.pv||ix?.version!==rec.iv){cache.set(g,rec={p,i:ix,pv:p.version,iv:ix?.version,rows:new Map()});}
  const key=lo+'/'+hi;if(rec.rows.has(key))return rec.rows.get(key);
  if(rec.rows.size>=20||hi-lo>budget.build||built>140000)return null;budget.build-=hi-lo;
  const rows=[];const stride=3*Math.max(24,Math.ceil((hi-lo)/192));const mark=ix?2**(ix.array.BYTES_PER_ELEMENT*8)-1:-1;
  for(let j=lo;j<hi;j+=stride){const box=new T.Box3(),l=[Infinity,Infinity,Infinity,Infinity],h=[-Infinity,-Infinity,-Infinity,-Infinity];let n=0;
   for(let k=j;k<Math.min(hi,j+stride);k+=3){const i=ix?ix.array[k]:k,I=ix?ix.array[k+1]:k+1,J=ix?ix.array[k+2]:k+2;
    if([i,I,J].some(z=>z===mark||z>=p.count)){rec.rows.set(key,null);return null;}
    a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,I);c.fromBufferAttribute(p,J);box.expandByPoint(a);box.expandByPoint(b);box.expandByPoint(c);
    b.sub(a).cross(c.sub(a));const len=b.length();if(!Number.isFinite(len)){rec.rows.set(key,null);return null;}if(len===0)continue;if(len<1e-9){rec.rows.set(key,null);return null;}b.multiplyScalar(1/len);
    const v=[b.x,b.y,b.z,-b.dot(a)];for(let t=0;t<4;t++){l[t]=Math.min(l[t],v[t]);h[t]=Math.max(h[t],v[t]);}n++;}
   if(n)rows.push({l,h,box});
  }built+=rows.length;rec.rows.set(key,rows);return rows;
 }
 return (camera,g,mat,o,group,frustum,budget,blocked=null)=>{
  const p=g.attributes.position,ix=g.index,side=mat.side;
  if(!camera?.isPerspectiveCamera||side!==T.FrontSide&&side!==T.BackSide&&(!blocked||side!==T.DoubleSide)||!o.isMesh||o.isSkinnedMesh||o.isBatchedMesh||o.morphTexture||g.isInstancedBufferGeometry||Object.keys(g.morphAttributes).length||mat.wireframe||mat.displacementMap||!(geometryKept(mat)||positionsKept(mat))||mat.onBeforeRender!==T.Material.prototype.onBeforeRender||o.onBeforeRender!==O.onBeforeRender||o.onAfterRender!==O.onAfterRender||
   !p?.array||p.itemSize!==3||p.isInterleavedBufferAttribute||p.isFloat16BufferAttribute||p.usage!==T.StaticDrawUsage||ix&&(!ix.array||ix.usage!==T.StaticDrawUsage)||o.isInstancedMesh&&(o.count<1||o.count>128||o.count>o.instanceMatrix.count))return false;
  const q=camera.projectionMatrix.elements;if(q[3]||q[7]||q[11]!==-1||q[15]||q[12]||q[13]||q[0]*q[5]-q[1]*q[4]<=0||camera.matrixWorld.determinant()<=0)return false;
  const lo=Math.max(0,g.drawRange.start,group?.start??0),hi=Math.min(ix?.count??p.count,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);if(lo%3||hi%3||hi<=lo||hi-lo>260000)return false;
  const leaves=shape(g,p,ix,lo,hi,budget);if(!leaves)return false;
  position.setFromMatrixPosition(camera.matrixWorld);const det=o.matrixWorld.determinant();
  for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){if(o.isInstancedMesh){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);}else m.copy(o.matrixWorld);
   const D=m.determinant(),v=m.elements;if(!Number.isFinite(D)||Math.abs(D)<1e-9||v[3]||v[7]||v[11]||v[15]!==1)return false;
   inverse.copy(m).invert();local.copy(position).applyMatrix4(inverse);if(!Number.isFinite(local.x+local.y+local.z))return false;
   const flip=(side===T.BackSide)!==(det*D<0),s=flip?-1:1,x=s*local.x,y=s*local.y,z=s*local.z;
   for(const leaf of leaves){if(--budget.tests<0)return false;const {l,h,box}=leaf;
    const high=x*(x<0?l[0]:h[0])+y*(y<0?l[1]:h[1])+z*(z<0?l[2]:h[2])+(flip?-l[3]:h[3]);
    if(side!==T.DoubleSide&&high<-(.008+2.e-5*(1+Math.abs(x)+Math.abs(y)+Math.abs(z)+Math.max(Math.abs(l[3]),Math.abs(h[3])))))continue;
    if(frustum.intersectsBox(world.copy(box).applyMatrix4(m).expandByScalar(.06))&&!blocked?.(world))return false;
   }
  }return true;
 };
}
