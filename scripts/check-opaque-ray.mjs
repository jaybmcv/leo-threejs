import assert from 'node:assert/strict';import * as T from 'three';import {MeshBVH} from 'three-mesh-bvh';import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';import {opaqueRayHit} from '../src/v2/opaque-ray.js';
let seed=73692;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);let checks=0;
for(const indirect of [false,true]){
 const geometry=mergeGeometries(Array.from({length:16},(_,i)=>new T.BoxGeometry(2+(i%3),3,.04).translate((i%4-1.5)*3,0,Math.floor(i/4)*3)));
 const bvh=new MeshBVH(geometry,{indirect}),p=geometry.attributes.position,ix=geometry.index,count=ix.count/3;
 bvh.leoWindowFlags=Uint8Array.from({length:count},(_,i)=>Number(p.getZ(ix.getX(i*3))<5));
 for(let i=0;i<4000;i++){
  const ray=new T.Ray(new T.Vector3((random()-.5)*20,(random()-.5)*6,(random()-.5)*25),new T.Vector3(random()-.5,random()-.5,random()-.5).normalize()),near=i%4===0?0:.05,far=i%5===0?2:30;
  const expected=bvh.raycast(ray,T.DoubleSide,near,far).some(h=>!bvh.leoWindowFlags[h.faceIndex]);assert.equal(opaqueRayHit(bvh,ray,near,far),expected,'seeded ray '+i+' indirect '+indirect);checks++;
 }
 for(const direction of [1,-1])for(const x of [-5,-1.5,1.5,5]){const ray=new T.Ray(new T.Vector3(x,0,direction>0?-3:12),new T.Vector3(0,0,direction));for(const hit of bvh.raycast(ray,T.DoubleSide,0,30))for(const far of [hit.distance-1e-10,hit.distance,hit.distance+1e-10]){assert.equal(opaqueRayHit(bvh,ray,0,far),bvh.raycast(ray,T.DoubleSide,0,far).some(h=>!bvh.leoWindowFlags[h.faceIndex]));checks++;}}
 bvh.leoWindowFlags.fill(1);assert.equal(opaqueRayHit(bvh,new T.Ray(new T.Vector3(1.5,0,-3),new T.Vector3(0,0,1)),0,30),false);checks++;
 geometry.dispose();
}
// opaqueRayHit reads the BVH buffers itself; it must answer exactly as the bvh.shapecast walk it replaced (kept here as
// the reference), on rays aimed at vertices and edges, lying in a triangle's plane, starting on a face, axis-aligned
// (zero and negative-zero direction parts), at exact distance limits and moved into an instance's space; over BVHs with
// several roots (geometry groups), without an index, indirect, and with interleaved positions (which use shapecast).
function shapecastHit(bvh,ray,near,far,hit=new T.Vector3()){
 const flags=bvh.leoWindowFlags,o=ray.origin,d=ray.direction,ix=1/d.x,iy=1/d.y,iz=1/d.z,scale=1/d.length(),lo=(near-1e-7)*scale,hi=(far+1e-7)*scale;
 const intersectsBounds=box=>{let a=((ix>=0?box.min.x:box.max.x)-o.x)*ix,b=((ix>=0?box.max.x:box.min.x)-o.x)*ix;const c=((iy>=0?box.min.y:box.max.y)-o.y)*iy,e=((iy>=0?box.max.y:box.min.y)-o.y)*iy;if(a>e||c>b)return false;if(c>a||Number.isNaN(a))a=c;if(e<b||Number.isNaN(b))b=e;const f=((iz>=0?box.min.z:box.max.z)-o.z)*iz,g=((iz>=0?box.max.z:box.min.z)-o.z)*iz;if(a>g||f>b)return false;if(f>a||Number.isNaN(a))a=f;if(g<b||Number.isNaN(b))b=g;return !(b<0||b<lo||a>hi);};
 return bvh.shapecast({intersectsBounds,intersectsTriangle:(triangle,index)=>{if(flags?.[index]||!ray.intersectTriangle(triangle.a,triangle.b,triangle.c,false,hit))return false;const distance=o.distanceTo(hit);return distance>=near&&distance<=far;}});
}
let same=0,blocked=0;seed=99173;
const room=()=>mergeGeometries(Array.from({length:40},(_,i)=>{const g=i%3===0?new T.BoxGeometry(1+random()*4,1+random()*3,.05+random()*.3):i%3===1?new T.PlaneGeometry(1+random()*3,1+random()*3,2,2):new T.CylinderGeometry(.2+random(),.2+random(),1+random()*2,7);g.rotateY(random()*Math.PI*2);if(i%4===0)g.rotateX(random()*.6);return g.translate((random()-.5)*20,(random()-.5)*6,(random()-.5)*20);}),true);
for(const indirect of [false,true])for(const kind of ['groups','one root','no index','interleaved']){
 let geometry=room();if(kind!=='groups')geometry.clearGroups();if(kind==='no index'||kind==='interleaved')geometry=geometry.toNonIndexed();
 if(kind==='interleaved'){const p=geometry.attributes.position,buffer=new T.InterleavedBuffer(new Float32Array(p.count*4),4);for(let i=0;i<p.count;i++)buffer.array.set([p.getX(i),p.getY(i),p.getZ(i)],i*4);geometry.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0));}
 const bvh=new MeshBVH(geometry,{indirect,targetLeafSize:indirect?3:10}),p=geometry.attributes.position,count=(geometry.index?geometry.index.count:p.count)/3;
 if(kind==='groups'&&!indirect)assert.ok(bvh._roots.length>1,'grouped geometry builds several roots');
 bvh.leoWindowFlags=Uint8Array.from({length:count},()=>Number(random()<.2));
 let casts=0;const shapecast=bvh.shapecast.bind(bvh);bvh.shapecast=callbacks=>{casts++;return shapecast(callbacks);};
 const vertex=i=>{const k=geometry.index?geometry.index.getX(i):i;return new T.Vector3(p.getX(k),p.getY(k),p.getZ(k));};
 const check=(ray,near,far)=>{const before=casts,a=opaqueRayHit(bvh,ray,near,far);assert.equal(casts-before,kind==='interleaved'?1:0,kind+' takes '+(kind==='interleaved'?'shapecast':'the direct walk'));
  assert.equal(a,shapecastHit(bvh,ray,near,far),kind+' indirect '+indirect+' ray '+JSON.stringify([ray.origin,ray.direction,near,far]));same++;if(a)blocked++;};
 for(let i=0;i<4000;i++){
  const o=new T.Vector3((random()-.5)*26,(random()-.5)*8,(random()-.5)*26),d=new T.Vector3(random()-.5,random()-.5,random()-.5).normalize();
  if(i%7===0)d.set(0,0,0).setComponent(Math.floor(random()*3),random()<.5?1:-1);
  if(i%11===0)d.set(random()<.5?-0:0,random()-.5,random()-.5).normalize();
  const tri=Math.floor(random()*count),a=vertex(tri*3),b=vertex(tri*3+1),c=vertex(tri*3+2);
  if(i%5===1)d.copy(a).sub(o).normalize();
  if(i%5===2)d.copy(a).add(b).multiplyScalar(.5).sub(o).normalize();
  if(i%13===0){o.copy(a);d.copy(b).sub(a).normalize();}
  if(i%17===0)o.copy(a).add(b).add(c).multiplyScalar(1/3);
  const near=i%4===0?0:.05,far=i%6===0?Math.max(.01,o.distanceTo(a)):i%6===1?3:30,ray=new T.Ray(o,d);check(ray,near,far);
  if(i%6===0)for(const f of [far-1e-9,far+1e-9])check(ray,near,Math.max(0,f));
  if(i%9===0)check(ray.clone().applyMatrix4(new T.Matrix4().makeRotationY(random()*6).setPosition(random()*3,random(),random()*3).invert()),.05,far);
 }
 geometry.dispose();
}
assert.ok(blocked>same/5&&blocked<same*4/5,'the rays mix blocked and clear');
console.log('PASS opaque ray parity:',checks,'direct/indirect, glass, opaque, reversed rays and inclusive range boundaries;',same,'rays as shapecast answered them,',blocked,'blocked');
