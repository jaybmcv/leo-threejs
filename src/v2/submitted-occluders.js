import {Material,Object3D,Vector3,DoubleSide,FrontSide,StaticDrawUsage,Matrix4} from 'three';
import {upperDepthCells} from './upper-depth-cells.js';
// These patches belong only to the current frame. A moving door or newly
// invisible wall can never leave depth in the following frame. Only vanilla
// static vertex shaders are eligible; glass, foliage cutouts, and depth-only
// proxies are never evidence. Keep large faces in real submitted ranges.
export function submittedOccluders(){
 const raster=upperDepthCells(false),cache=new WeakMap(),items=new WeakMap(),a=new Vector3(),b=new Vector3(),c=new Vector3(),ab=new Vector3(),ac=new Vector3(),normal=new Vector3(),temp=new Vector3(),identity=new Matrix4();
 let left=0,scan=0,eye=[],serial=0;
 function local(g){
  const p=g.attributes.position,ix=g.index;
  if(!p||p.itemSize!==3||!(p.array instanceof Float32Array)||p.isInterleavedBufferAttribute||p.normalized||p.usage!==StaticDrawUsage||ix&&(!ix.array||ix.usage!==StaticDrawUsage)||g.isInstancedBufferGeometry||Object.keys(g.morphAttributes).length)return null;
  const n=ix?.count??p.count;if(n>120000||n%3)return null;
  let r=cache.get(g);if(r&&r.p===p&&r.pv===p.version&&r.ix===ix&&r.iv===ix?.version)return r;
  if(scan<n)return null;scan-=n;const src=ix?.array,points=p.array,faces=[];
  if(src?.includes(2**(8*src.BYTES_PER_ELEMENT)-1))return null;
  for(let i=0;i<n;i+=3){const j=src?src[i]:i,k=src?src[i+1]:i+1,l=src?src[i+2]:i+2;
   if(Math.max(j,k,l)>=p.count)return null;
   a.fromArray(points,j*3);b.fromArray(points,k*3);c.fromArray(points,l*3);
   normal.crossVectors(ab.subVectors(b,a),ac.subVectors(c,a));const area=normal.lengthSq();
   if(area>2&&Number.isFinite(area))faces.push({i,area,xyz:[...a,...b,...c]});
  }
  faces.sort((x,y)=>y.area-x.area);r={p,ix,pv:p.version,iv:ix?.version,faces:faces.slice(0,96)};cache.set(g,r);return r;
 }
 return {begin(v,n,f,e){serial++;left=480;scan=170000;eye=e;raster.begin(v,n,f);},hides:raster.hides,add(o,g,m,group){
  if(!left||!o.isMesh||o.isBatchedMesh||o.isInstancedMesh||o.isSkinnedMesh||o.geometry!==g||o.onBeforeRender!==Object3D.prototype.onBeforeRender||o.onAfterRender!==Object3D.prototype.onAfterRender||m.onBeforeCompile!==Material.prototype.onBeforeCompile||m.onBeforeRender!==Material.prototype.onBeforeRender||m.isShaderMaterial||m.isRawShaderMaterial||m.displacementMap||m.alphaMap||m.alphaTest||m.transparent||m.alphaHash||m.transmission||!m.colorWrite||m.clippingPlanes?.length)return;
  const r=local(g);if(!r?.faces.length)return;
  let item=items.get(o);if(!item||item.r!==r||!item.mat.equals(o.matrixWorld)){if(!(o.matrixWorld.determinant()>0))return;
   const faces=[];for(const f of r.faces){a.fromArray(f.xyz,0);b.fromArray(f.xyz,3);c.fromArray(f.xyz,6);
    if(!o.matrixWorld.equals(identity)){a.applyMatrix4(o.matrixWorld);b.applyMatrix4(o.matrixWorld);c.applyMatrix4(o.matrixWorld);}
    normal.crossVectors(ab.subVectors(b,a),ac.subVectors(c,a));if(!(normal.lengthSq()>2))continue;
    normal.normalize();const plane=normal.dot(a);temp.copy(a).add(b).add(c).multiplyScalar(1/3);
    a.lerp(temp,.0001);b.lerp(temp,.0001);c.lerp(temp,.0001);
    faces.push({i:f.i,n:normal.clone(),plane,xyz:[...a,...b,...c],seen:0});}
   item={r,mat:o.matrixWorld.clone(),faces};items.set(o,item);
  }
  const start=Math.max(g.drawRange.start,group?.start??0),end=Math.min(r.ix?.count??r.p.count,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);
  if(start%3)return;let quota=32;for(const f of item.faces){if(f.seen===serial||f.i<start||f.i+3>end)continue;
   const d=f.n.x*eye[0]+f.n.y*eye[1]+f.n.z*eye[2]-f.plane;if(Math.abs(d)<.08||m.side!==DoubleSide&&((d>0)!==(m.side===FrontSide)))continue;
   f.seen=serial;raster.add(f);if(!--left||!--quota)break;
  }
 }};
}
