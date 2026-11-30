import {Box3, Frustum, Matrix4, Vector3} from 'three';
import {plainAttribute} from './draw-bounds.js';

// The four side planes alone decide visibility. A block that crosses a plane, including
// primitives crossing the near plane or containing the eye, is drawn in its original order.
const BLOCK=64, CELL=16, PAD=.025;
const box=new Box3(), matrix=new Matrix4(), inverse=new Matrix4(), eye=new Vector3(), frustum=new Frustum();

export function describeMesh(geometry,front){
 const p=geometry.attributes.position,ix=geometry.index;
 if(!p?.array||p.itemSize!==3||!plainAttribute(p)||p.isInterleavedBufferAttribute||
    ix&&(!ix.array||ix.itemSize!==1||!plainAttribute(ix))||Object.keys(geometry.morphAttributes).length)return null;
 const count=ix?.count??p.count;
 if(!count||count%3)return null;
 const blocks=Math.ceil(count/(3*BLOCK)),boxes=new Float64Array(blocks*6),source=ix?.array,pa=p.array;
 const ids=front?new Uint32Array(count/3):null,table=new Map(),planes=[0,0,0,0];
 for(let b=0;b<blocks;b++){
  const end=Math.min(count,(b+1)*3*BLOCK),k=b*6;
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
  for(let i=b*3*BLOCK;i<end;i+=3){
   const a=3*(source?source[i]:i),c=3*(source?source[i+1]:i+1),d=3*(source?source[i+2]:i+2);
   const x=pa[a],y=pa[a+1],z=pa[a+2],cx=pa[c],cy=pa[c+1],cz=pa[c+2],dx=pa[d],dy=pa[d+1],dz=pa[d+2];
   x0=Math.min(x0,x,cx,dx);y0=Math.min(y0,y,cy,dy);z0=Math.min(z0,z,cz,dz);
   x1=Math.max(x1,x,cx,dx);y1=Math.max(y1,y,cy,dy);z1=Math.max(z1,z,cz,dz);
   if(!ids)continue;
   const nx=(cy-y)*(dz-z)-(cz-z)*(dy-y),ny=(cz-z)*(dx-x)-(cx-x)*(dz-z),nz=(cx-x)*(dy-y)-(cy-y)*(dx-x);
   const len=Math.hypot(nx,ny,nz);
   if(!len)continue;
   const u=nx/len,v=ny/len,w=nz/len,h=-(nx*x+ny*y+nz*z)/len,key=u+','+v+','+w+','+h;
   let id=table.get(key);
   if(id===undefined){id=planes.length/4;table.set(key,id);planes.push(u,v,w,h);}
   ids[i/3]=id;
  }
  if(!Number.isFinite(x0+y0+z0+x1+y1+z1))return null;
  boxes.set([x0,y0,z0,x1,y1,z1],k);
 }
 return {count,boxes,ids,planes:Float64Array.from(planes),behind:new Uint8Array(planes.length/4),
  prefix:new Uint32Array(blocks+1),cell:[NaN,NaN,NaN],revision:0,ranges:[],view:-1};
}

export function describeInstances(o){
 const g=o.geometry;
 if(!g.boundingBox)g.computeBoundingBox();
 if(!g.boundingBox||!o.instanceMatrix.array||!g.index)return null;
 const boxes=new Float64Array(o.instanceMatrix.count*6);
 for(let i=0;i<o.instanceMatrix.count;i++){
  box.copy(g.boundingBox).applyMatrix4(matrix.fromArray(o.instanceMatrix.array,i*16));
  if(!Number.isFinite(box.min.lengthSq()+box.max.lengthSq()))return null;
  box.min.toArray(boxes,i*6);box.max.toArray(boxes,i*6+3);
 }
 return {boxes,instanced:true,matrices:o.instanceMatrix,version:o.instanceMatrix.version,ranges:[],view:-1};
}

// Retain a whole pair unless both triangles face away from every possible eye in the cell.
// ID zero (including a degenerate triangle) always survives. No normal attribute or shading normal participates.
function enterCell(d,camera,world){
 eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse.copy(world).invert());
 const x=Math.floor(eye.x/CELL),y=Math.floor(eye.y/CELL),z=Math.floor(eye.z/CELL),cell=d.cell;
 if(x===cell[0]&&y===cell[1]&&z===cell[2])return;
 cell[0]=x;cell[1]=y;cell[2]=z;d.revision++;
 const cx=(x+.5)*CELL,cy=(y+.5)*CELL,cz=(z+.5)*CELL,p=d.planes,side=d.behind;
 for(let j=4;j<p.length;j+=4){
  const a=p[j],b=p[j+1],c=p[j+2],support=CELL*.5*(Math.abs(a)+Math.abs(b)+Math.abs(c));
  side[j/4]=Number(a*cx+b*cy+c*cz+p[j+3]+support<-.25);
 }
}

// Each GPU representation owns just one writable index stream. A folded palette reads its own
// packed indices and writes at the same reserved start. Original source and collision indices stay immutable.
export function packIndex(d,stream,offset){
 if(!d.ids||stream.revisions.get(d)===d.revision)return;
 const source=stream.source,out=stream.attribute.array,ids=d.ids,side=d.behind;
 let write=offset;
 for(let t=0;t<ids.length;t+=2){
  if(t%BLOCK===0)d.prefix[t/BLOCK]=write-offset;
  const end=Math.min(t+2,ids.length);
  if(side[ids[t]]&&(end===t+1||side[ids[t+1]]))continue;
  for(let k=t*3;k<end*3;k++)out[write++]=source?source[offset+k]:offset+k;
 }
 d.prefix[d.prefix.length-1]=write-offset;
 if(write>offset){stream.attribute.addUpdateRange(offset,write-offset);stream.attribute.needsUpdate=true;}
 stream.revisions.set(d,d.revision);
}

function outside(bounds,i,planes){
 for(let k=0;k<4;k++){
  const p=planes[k],{x,y,z}=p.normal;
  if(x*bounds[i+(x>0?3:0)]+y*bounds[i+(y>0?4:1)]+z*bounds[i+(z>0?5:2)]+p.constant < -PAD)return true;
 }
 return false;
}

export function visibleRanges(d,o,camera,vp,view,stream,offset=0){
 if(d.ids){enterCell(d,camera,o.matrixWorld);packIndex(d,stream,offset);}
 const limit=d.instanced?o.count:d.boxes.length/6;
 if(d.view===view&&d.world?.equals(o.matrixWorld)&&d.limit===limit)return d.ranges;
 d.view=view;d.limit=limit;(d.world??=new Matrix4()).copy(o.matrixWorld);
 frustum.setFromProjectionMatrix(matrix.multiplyMatrices(vp,o.matrixWorld));
 const ranges=d.ranges;ranges.length=0;
 for(let b=0;b<limit;b++){
  const start=d.instanced?b:d.ids?d.prefix[b]:b*3*BLOCK;
  const end=d.instanced?b+1:d.ids?d.prefix[b+1]:Math.min(d.count,start+3*BLOCK);
  if(end<=start||outside(d.boxes,b*6,frustum.planes))continue;
  if(ranges.length&&ranges.at(-1)===start)ranges[ranges.length-1]=end;
  else ranges.push(start,end);
 }
 return ranges;
}

// Preserve both edges and join across the smallest interior gaps when the native list is full.
export function boundedRanges(ranges,capacity){
 if(ranges.length<=capacity*2)return ranges;
 const gaps=[];
 for(let i=2;i<ranges.length;i+=2)gaps.push([ranges[i]-ranges[i-1],i]);
 gaps.sort((a,b)=>b[0]-a[0]);
 const kept=gaps.slice(0,capacity-1).map(g=>g[1]).sort((a,b)=>a-b),out=[ranges[0]];
 for(const i of kept)out.push(ranges[i-1],ranges[i]);
 out.push(ranges.at(-1));return out;
}
