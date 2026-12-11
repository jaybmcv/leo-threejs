import {positionsKept} from './shader-hooks.js';
import * as T from 'three';
// Bound each static guide triangle in space before comparing it with the live
// opaque field. Preserve every triangle, including fragments the guide might discard.
// A shifted vertex moves at most 18 mm in world space. Near such triangles
// we use both sides and inflate the receiver by a further margin.
const axes=['x','y','z'],grid=4,unit=new T.Matrix4();
export function guideSpatialLeaves(all=false){
 const cache=new WeakMap(),camPos=new T.Vector3(),A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),N=new T.Vector3(),tmp=new T.Box3();let allocated=0;
 const work=[];let handle=false;
 function pump(deadline){
  handle=false;let left=18000;while(left>0&&work.length&&(deadline.didTimeout||deadline.timeRemaining()>1)){
   const t=work[0],a=t.ix?.array,p=t.p.array,tags=t.tags?.array;if(t.ix&&!a||!p||t.tags&&!tags||t.p.version!==t.pv||t.tags?.version!==t.tv||t.ix?.version!==t.iv){work.shift();continue;}
   const end=Math.min(t.end,t.at+Math.min(3000,left));left-=end-t.at;
   for(let j=t.at;j<end;j+=3){
    const i=a?a[j]:j,k=a?a[j+1]:j+1,l=a?a[j+2]:j+2;if(a&&(i===t.stop||k===t.stop||l===t.stop)||i>=t.p.count||k>=t.p.count||l>=t.p.count){t.bad=true;break;}
    A.fromArray(p,i*3);B.fromArray(p,k*3);C.fromArray(p,l*3);
    N.subVectors(B,A);B.sub(A);C.sub(A);N.cross(C);B.add(A);C.add(A);const length=N.length();
    if(!Number.isFinite(A.lengthSq()+B.lengthSq()+C.lengthSq()+length)){t.bad=true;break;}
    const shift=tags&&[tags[i],tags[k],tags[l]].some(v=>v===253||v>=64&&v<192);
    if(length===0&&!shift)continue;
    const noFace=shift||length<1e-8;if(!noFace)N.multiplyScalar(1/length);
    const d=noFace?0:-N.dot(A),sx=Math.floor((A.x+B.x+C.x)/(3*grid)),sy=Math.floor((A.y+B.y+C.y)/(3*grid)),sz=Math.floor((A.z+B.z+C.z)/(3*grid));
    let dir=6;if(!noFace){const n=[N.x,N.y,N.z],h=n.map(Math.abs),axis=h.indexOf(Math.max(...h));dir=axis*2+(n[axis]>0?1:0);}
    const key=sx+'/'+sy+'/'+sz+'/'+dir;let q=t.map.get(key);if(!q){if(t.map.size>=3000||allocated>=120000){t.bad=true;break;}
     t.map.set(key,q={box:new T.Box3(),l:[Infinity,Infinity,Infinity,Infinity],h:[-Infinity,-Infinity,-Infinity,-Infinity],noFace});allocated++;}
    q.box.expandByPoint(A).expandByPoint(B).expandByPoint(C);if(!noFace){const v=[N.x,N.y,N.z,d];for(let k=0;k<4;k++){q.l[k]=Math.min(q.l[k],v[k]);q.h[k]=Math.max(q.h[k],v[k]);}}
   }
   t.at=end;if(t.bad||t.at===t.end){work.shift();if(!t.bad){t.leaves=[...t.map.values()];for(const q of t.leaves)q.box.expandByScalar(.063);}else allocated-=t.map.size;t.map=null;}
  }if(work.length)schedule();
 }
 function schedule(){if(handle)return;handle=true;if(typeof requestIdleCallback==='function')requestIdleCallback(pump,{timeout:100});else setTimeout(()=>pump({didTimeout:true}),8);}
 return (c,g,m,o,group,frustum,budget,blocked)=>{
  const guide=m.onBeforeCompile?.shipPlateOffsets&&m.onBeforeCompile.solidPlateWitness;
  if(!guide&&(!all||!positionsKept(m)||m.isShaderMaterial||m.isRawShaderMaterial))return false;
  if(!blocked||!c?.isPerspectiveCamera||!o.isMesh||o.isSkinnedMesh||o.isBatchedMesh||o.isInstancedMesh||o.morphTexture||g.isInstancedBufferGeometry||Object.keys(g.morphAttributes).length||!o.matrixWorld.equals(unit)||m.wireframe||m.displacementMap||o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||o.onAfterRender!==T.Object3D.prototype.onAfterRender||m.onBeforeRender!==T.Material.prototype.onBeforeRender)return false;
  const p=g.attributes.position,ix=g.index,tags=guide?g.attributes.shipPart:null;if(!(p?.array instanceof Float32Array)||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||p.usage!==T.StaticDrawUsage||ix&&(!ix.array||ix.itemSize!==1||ix.usage!==T.StaticDrawUsage)||guide&&(!tags?.array||tags.itemSize!==1||tags.normalized||tags.isInterleavedBufferAttribute||tags.count!==p.count))return false;
  const start=Math.max(0,g.drawRange.start,group?.start??0),end=Math.min(ix?.count??p.count,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);
  if(start%3||end%3||end<=start||end-start>650000)return false;
  let ranges=cache.get(g);if(!ranges)cache.set(g,ranges=new Map());const key=start+'/'+end+'/'+!!guide;let t=ranges.get(key);
  if(!t||p!==t.p||p.version!==t.pv||ix!==t.ix||ix?.version!==t.iv||tags!==t.tags||tags?.version!==t.tv){if(work.length>=160||ranges.size>20||allocated>=(all?190000:120000))return false;
   ranges.set(key,t={p,pv:p.version,tags,tv:tags?.version,ix,iv:ix?.version,stop:ix?2**(8*ix.array.BYTES_PER_ELEMENT)-1:-1,last:0,at:start,end,map:new Map()});work.push(t);schedule();return false;}
  if(!t.leaves)return false;
  const proj=c.projectionMatrix.elements,orient=!proj[3]&&!proj[7]&&proj[11]===-1&&!proj[15]&&!proj[12]&&!proj[13]&&proj[0]*proj[5]-proj[1]*proj[4]>0&&c.matrixWorld.determinant()>0;
  const eye=camPos.setFromMatrixPosition(c.matrixWorld);const sign=m.side===T.BackSide?-1:1,n=t.leaves.length,x=sign*eye.x,y=sign*eye.y,z=sign*eye.z;
  for(let i=0;i<n;i++){const j=(i+t.last)%n,q=t.leaves[j];if(--budget.left<0)return false;
   if(orient&&!q.noFace&&m.side!==T.DoubleSide){const l=q.l,h=q.h,high=x*(x<0?l[0]:h[0])+y*(y<0?l[1]:h[1])+z*(z<0?l[2]:h[2])+(sign<0?-l[3]:h[3]);if(high<-(.012+3.e-5*(1+Math.abs(x)+Math.abs(y)+Math.abs(z)+Math.max(Math.abs(l[3]),Math.abs(h[3])))))continue;}
   if(frustum.intersectsBox(q.box)&&!blocked(tmp.copy(q.box))){t.last=j;return false;}
  }return true;
 };
}
