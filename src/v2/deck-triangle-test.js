// Geometry-only fallback for draws spanning a doorway, a window or both sides
// of a wall. Reject only when every submitted triangle is independently proven
// outside the frustum, back-facing, or completely behind solid geometry.
import {Box3, Vector3, Matrix4, FrontSide, BackSide} from 'three';
export function deckTriangleTest(){
 const a=new Vector3(),b=new Vector3(),c=new Vector3(),u=new Vector3(),v=new Vector3(),eye=new Vector3(),inv=new Matrix4(),box=new Box3();
 return (o,g,m,group,camEye,frustum,hidden,hint,work,screenTest)=>{
  const p=g.attributes.position,ix=g.index,idx=ix?.array,data=p?.array;
  if(!data||!p.isBufferAttribute||p.isInterleavedBufferAttribute||p.isFloat16BufferAttribute||p.normalized||p.itemSize!==3||!(data instanceof Float32Array)||ix&&!idx)return false;
  const start=Math.max(g.drawRange.start,group?.start??0),end=Math.min(ix?.count??p.count,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);
  if(start<0||start%3||!Number.isSafeInteger(end)||end<=start||(end-start)%3||(end-start)>15000)return false;
  const hook=m.onBeforeCompile,plainShape=!hook.shipPlateOffsets,det=o.matrixWorld.determinant();
  if(!Number.isFinite(det)||Math.abs(det)<1e-9)return false;
  eye.fromArray(camEye).applyMatrix4(inv.copy(o.matrixWorld).invert());
  const side=plainShape?(m.side===FrontSide?1:m.side===BackSide?-1:0):0,N=(end-start)/3;
  // Only complete original triangles are addressed. A primitive restart may
  // alter triangle assembly; without a restart scan this range is ineligible.
  if(ix){if(hint.ix!==ix||hint.version!==ix.version){hint.ix=ix;hint.version=ix.version;hint.restart=idx.includes(2**(idx.BYTES_PER_ELEMENT*8)-1);}if(hint.restart)return false;}
  let j=(hint.tri??0)%N;
  for(let q=0;q<N;q++,j=(j+1)%N){if(--work.left<0)return false;const i=start+3*j;
   a.fromArray(data,3*(idx?idx[i]:i));b.fromArray(data,3*(idx?idx[i+1]:i+1));c.fromArray(data,3*(idx?idx[i+2]:i+2));
   if(side){u.subVectors(b,a).cross(v.subVectors(c,a));const len=u.length();if(len>1e-9&&side*u.dot(v.subVectors(eye,a))<-.06*len)continue;}
   box.min.set(Math.min(a.x,b.x,c.x),Math.min(a.y,b.y,c.y),Math.min(a.z,b.z,c.z));
   box.max.set(Math.max(a.x,b.x,c.x),Math.max(a.y,b.y,c.y),Math.max(a.z,b.z,c.z));
   // The supplied test already checks the expanded world-space frustum.
   if(hidden(box))continue;
   if(plainShape&&screenTest&&work.pixels>0&&screenTest(a.applyMatrix4(o.matrixWorld),b.applyMatrix4(o.matrixWorld),c.applyMatrix4(o.matrixWorld),work))continue;
   hint.tri=j;return false;
  }return true;
 };
}
