import {Vector3} from 'three';

// Visibility needs a boolean opaque hit, not allocated face/normal/UV results.
// Keep the same double-sided triangle test and inclusive distance limits.
//
// The BVH's node buffers and the geometry's arrays are read directly instead of through bvh.shapecast, which spent
// most of the arrival hall's room-sight time on callbacks, Box3 and Triangle copies, typed-array views made per call
// and attribute getters (2026-12-04 profile). The answer is the one shapecast gives:
// - the same nodes pass: each child is tested with the same bounds test on the same float32 bounds, and a root's own
//   bounds are never tested, as shapecast never tests them;
// - each triangle of a leaf that passes gets three r187's Ray.intersectTriangle arithmetic, step for step (the axes and
//   shear it picks depend on the direction only, so they are picked once a ray), then the same distance limits.
// Only the order differs (the child nearer along the ray first), and "is any triangle an opaque hit" does not depend on
// it. Geometry this does not read directly (interleaved or normalized positions, a normalized index) uses shapecast.
const LEAF=0xFFFF,layouts=new WeakMap(),stack=[];

function shapecastHit(bvh,ray,near,far,hit){
 const flags=bvh.leoWindowFlags,o=ray.origin,d=ray.direction;
 const ix=1/d.x,iy=1/d.y,iz=1/d.z,scale=1/d.length();
 // Bounds are conservative at floating-point boundaries; triangles retain the
 // exact original distance checks. Inverses are shared by the entire traversal.
 const lo=(near-1e-7)*scale,hi=(far+1e-7)*scale;
 const intersectsBounds=box=>{
  let a=((ix>=0?box.min.x:box.max.x)-o.x)*ix,b=((ix>=0?box.max.x:box.min.x)-o.x)*ix;
  const c=((iy>=0?box.min.y:box.max.y)-o.y)*iy,e=((iy>=0?box.max.y:box.min.y)-o.y)*iy;
  if(a>e||c>b)return false;if(c>a||Number.isNaN(a))a=c;if(e<b||Number.isNaN(b))b=e;
  const f=((iz>=0?box.min.z:box.max.z)-o.z)*iz,g=((iz>=0?box.max.z:box.min.z)-o.z)*iz;
  if(a>g||f>b)return false;if(f>a||Number.isNaN(a))a=f;if(g<b||Number.isNaN(b))b=g;
  return !(b<0||b<lo||a>hi);
 };
 return bvh.shapecast({intersectsBounds,intersectsTriangle:(triangle,index)=>{
  if(flags?.[index]||!ray.intersectTriangle(triangle.a,triangle.b,triangle.c,false,hit))return false;
  const distance=o.distanceTo(hit);return distance>=near&&distance<=far;
 }});
}

// Typed views of each root buffer (shapecast makes three new ones every call) and the arrays its getters would read.
// Kept per BVH and remade if its geometry's position or index attribute, their arrays or its roots are replaced.
function directLayout(bvh){
 const pos=bvh.geometry?.attributes.position,index=bvh.geometry?.index??null,roots=bvh._roots,indirect=bvh._indirectBuffer||null;
 const kept=layouts.get(bvh);
 if(kept&&kept.pos===pos&&kept.positions===pos?.array&&kept.index===index&&kept.indices===index?.array&&kept.roots===roots&&kept.indirect===indirect)return kept.direct;
 const plain=a=>!a.isInterleavedBufferAttribute&&!a.normalized&&ArrayBuffer.isView(a.array);
 const direct=pos&&plain(pos)&&pos.itemSize===3&&(!index||plain(index)&&index.itemSize===1)&&Array.isArray(roots)?{positions:pos.array,indices:index?index.array:null,indirect,roots:roots.map(buffer=>({f32:new Float32Array(buffer),u16:new Uint16Array(buffer),u32:new Uint32Array(buffer)}))}:null;
 layouts.set(bvh,{pos,positions:pos?.array,index,indices:index?.array,roots,indirect,direct});
 return direct;
}

export function opaqueRayHit(bvh,ray,near,far,hit=new Vector3()){
 const direct=directLayout(bvh);if(!direct)return shapecastHit(bvh,ray,near,far,hit);
 const flags=bvh.leoWindowFlags,{positions:P,indices,indirect}=direct,o=ray.origin,d=ray.direction;
 const ox=o.x,oy=o.y,oz=o.z,dx=d.x,dy=d.y,dz=d.z;
 const ix=1/dx,iy=1/dy,iz=1/dz,scale=1/d.length();
 const lo=(near-1e-7)*scale,hi=(far+1e-7)*scale;
 // Ray.intersectTriangle: project on the axis where the direction is largest (kz), kx and ky swapped when it is negative.
 const adx=Math.abs(dx),ady=Math.abs(dy),adz=Math.abs(dz);let kx,ky,kz;
 if(adx>=ady&&adx>=adz){kz=0;if(dx>=0){kx=1;ky=2;}else{kx=2;ky=1;}}
 else if(ady>=adz){kz=1;if(dy>=0){kx=2;ky=0;}else{kx=0;ky=2;}}
 else{kz=2;if(dz>=0){kx=0;ky=1;}else{kx=1;ky=0;}}
 const dkx=kx===0?dx:kx===1?dy:dz,dky=ky===0?dx:ky===1?dy:dz,dkz=kz===0?dx:kz===1?dy:dz;
 // A zero direction cannot hit any triangle.
 if(dkz===0)return false;
 const okx=kx===0?ox:kx===1?oy:oz,oky=ky===0?ox:ky===1?oy:oz,okz=kz===0?ox:kz===1?oy:oz;
 const sx=dkx/dkz,sy=dky/dkz,sz=1/dkz;
 for(const {f32:F,u16:H,u32:W} of direct.roots){
  stack[0]=0;let sp=1;
  while(sp>0){
   const n=stack[--sp];
   if(n!==0){
    let a=((ix>=0?F[n]:F[n+3])-ox)*ix,b=((ix>=0?F[n+3]:F[n])-ox)*ix;
    const c=((iy>=0?F[n+1]:F[n+4])-oy)*iy,e=((iy>=0?F[n+4]:F[n+1])-oy)*iy;
    if(a>e||c>b)continue;if(c>a||Number.isNaN(a))a=c;if(e<b||Number.isNaN(b))b=e;
    const f=((iz>=0?F[n+2]:F[n+5])-oz)*iz,g=((iz>=0?F[n+5]:F[n+2])-oz)*iz;
    if(a>g||f>b)continue;if(f>a||Number.isNaN(a))a=f;if(g<b||Number.isNaN(b))b=g;
    if(b<0||b<lo||a>hi)continue;
   }
   if(H[n*2+15]!==LEAF){
    const left=n+8,right=n+W[n+6]*8,axis=W[n+7];
    if(axis===0?dx<0:axis===1?dy<0:dz<0){stack[sp++]=left;stack[sp++]=right;}else{stack[sp++]=right;stack[sp++]=left;}
    continue;
   }
   for(let i=W[n+6],end=i+H[n*2+14];i<end;i++){
    const tri=indirect?indirect[i]:i;if(flags?.[tri])continue;
    let i0=tri*3,i1=i0+1,i2=i0+2;if(indices){i0=indices[i0];i1=indices[i1];i2=indices[i2];}
    i0*=3;i1*=3;i2*=3;
    const akx=P[i0+kx]-okx,aky=P[i0+ky]-oky,akz=P[i0+kz]-okz;
    const bkx=P[i1+kx]-okx,bky=P[i1+ky]-oky,bkz=P[i1+kz]-okz;
    const ckx=P[i2+kx]-okx,cky=P[i2+ky]-oky,ckz=P[i2+kz]-okz;
    const ax=akx-sx*akz,ay=aky-sy*akz,bx=bkx-sx*bkz,by=bky-sy*bkz,cx=ckx-sx*ckz,cy=cky-sy*ckz;
    const u=cx*by-cy*bx,v=ax*cy-ay*cx,w=bx*ay-by*ax;
    if((u<0||v<0||w<0)&&(u>0||v>0||w>0))continue;
    const det=u+v+w;if(det===0)continue;
    const tScaled=sz*(u*akz+v*bkz+w*ckz);if(det>0?tScaled<0:tScaled>0)continue;
    const t=tScaled/det,hx=ox+dx*t,hy=oy+dy*t,hz=oz+dz*t,ex=ox-hx,ey=oy-hy,ez=oz-hz;
    const distance=Math.sqrt(ex*ex+ey*ey+ez*ez);
    if(distance>=near&&distance<=far){hit.set(hx,hy,hz);return true;}
   }
  }
 }
 return false;
}
