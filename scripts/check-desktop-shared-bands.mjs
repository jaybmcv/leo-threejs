import assert from 'node:assert/strict';
import * as T from 'three';
import {WebGLAttributes} from 'three/src/renderers/webgl/WebGLAttributes.js';
import {WebGLGeometries} from 'three/src/renderers/webgl/WebGLGeometries.js';
import {WebGLBindingStates} from 'three/src/renderers/webgl/WebGLBindingStates.js';
import {cullByBox} from '../src/v2/box-frustum.js';
import {mergePhoneBands} from '../src/v2/phone-bands.js';
import {retainedDrawTree} from '../src/v2/draw-bounds.js';
cullByBox();
const noop=()=>{},V=(x,y,z)=>new T.Vector3(x,y,z);
function fixture(kind){
 const scene=new T.Scene(),bands=new Map(),original=[];
 const mat=Array.from({length:kind?2:1},(_,i)=>{const m=new T.MeshStandardMaterial({roughness:.27+i*.4});m.name='Walk_finish_fixture_'+i;return m;});
 for(const deck of [2,1]){const band=new T.Group();band.name='Walk_band_'+deck;band.userData.band=deck;scene.add(band);bands.set(deck,band);
  for(let k=0;k<mat.length;k++){
   const coords=[],ix=[],tag=[],uv=[],xof=[0,80,0,-40,80,-40,0,80];
   let source=deck*100+k*48;
   for(let i=0;i<xof.length;i++){const at=xof[i],y=deck*.16+k*.04,z=-3-i*.08;
    for(const [dx,dy]of [[0,0],[.2,0],[0,.12]]){coords.push(at+dx,y+dy,z);tag.push(++source);uv.push(.25,.75);}
    // Alternate winding and leave the authored index order deliberately unsorted.
    let a=i*3;ix.push(a+1,a+2,a);
   }
   // An indexed vertex shared by two differently bounded triangles.
   ix.push(0,3,13);
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('marker',new T.Uint16BufferAttribute(tag,1));g.setIndex(ix);
   const mesh=new T.Mesh(g,mat[k]);band.add(mesh);original.push(mesh);
  }
 }scene.updateMatrixWorld(true);return {scene,bands,original};
}
function gpu(){
 const data=new Map(),bound=new Map(),uploads=[];let vaoId=0,bufId=0;
 // Three owns the buffer cache, upload lifecycle and VAO setup. The GL sink records
 // bytes as a device would and rejects a second upload with absent CPU storage.
 const gl={FLOAT:5126,UNSIGNED_INT:5125,UNSIGNED_SHORT:5123,ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,MAX_VERTEX_ATTRIBS:34921,
 getParameter:()=>16,createBuffer:()=>++bufId,bindBuffer:(target,buffer)=>bound.set(target,buffer),bufferData:(target,bytes)=>{assert(ArrayBuffer.isView(bytes));data.set(bound.get(target),bytes.slice());uploads.push(bytes.byteLength);},
 createVertexArray:()=>++vaoId,bindVertexArray:noop,enableVertexAttribArray:noop,disableVertexAttribArray:noop,vertexAttribPointer:noop,vertexAttribIPointer:noop,vertexAttribDivisor:noop};
 const attrs=WebGLAttributes(gl),vaos=WebGLBindingStates(gl,attrs),geos=WebGLGeometries(gl,attrs,{memory:{geometries:0}},vaos);
 return {draw(o){const g=o.geometry;geos.get(o,g);geos.update(g);vaos.setup(o,o.material[0],{id:7,getAttributes:()=>({position:{location:0,locationSize:1},marker:{location:1,locationSize:1},uv:{location:2,locationSize:1}})},g,g.index);},read:a=>data.get(attrs.get(a)?.buffer),uploads};
}
const frustum=x=>new T.Frustum().setFromProjectionMatrix(new T.Matrix4().makeOrthographic(x-1,x+1,1,-1,.1,15));
function collect(meshes,device,f){
 const out=[];for(const o of meshes){const g=o.geometry;if(!o.visible||o.frustumCulled&&f&&!f.intersectsObject(o))continue;
  const ranges=Array.isArray(o.material)?g.groups:[{start:0,count:g.index.count}],saved=at=>at.array??device.read(at),indices=saved(g.index),tag=saved(g.attributes.marker),p=saved(g.attributes.position);
  for(const r of ranges){const first=Math.max(r.start,g.drawRange.start),end=Math.min(r.start+r.count,g.drawRange.start+g.drawRange.count);for(let i=first;i<end;i+=3){
    const ids=[indices[i],indices[i+1],indices[i+2]],v=ids.map(j=>V(...p.slice(j*3,j*3+3)));
    if(f&&!f.intersectsBox(new T.Box3().setFromPoints(v)))continue;
    out.push(ids.map(j=>tag[j]+':'+p[j*3].toFixed(3)+':'+p[j*3+1].toFixed(3)+':'+p[j*3+2].toFixed(3)).join('/'));
  }}
 }return out.sort();
}
function bounds(o,device){const g=o.geometry,p=g.attributes.position.array??device.read(g.attributes.position),ix=g.index.array??device.read(g.index),box=new T.Box3();
 for(const {start,count}of g.groups){assert(start>=g.drawRange.start&&start+count<=g.drawRange.start+g.drawRange.count);for(let i=start;i<start+count;i++){const j=3*ix[i];box.expandByPoint(V(p[j],p[j+1],p[j+2]));}}assert(g.boundingBox.equals(box));assert(g.boundingSphere.center.equals(box.getCenter(V())));}
for(const kind of [false,true]){
 const a=fixture(kind),b=fixture(kind),src=fixture(kind),d=gpu();
 const split=await mergePhoneBands(a,a.scene,{piece:4,desktopShared:true,kinds:kind}),unsplit=await mergePhoneBands(b,b.scene,{keepArrays:true});
 const pieces=split.root.children;assert(pieces.length>=3);assert.equal(split.proof.kinds,Number(kind));assert.equal(new Set(pieces.map(o=>o.geometry.index)).size,1);assert.equal(new Set(pieces.map(o=>o.geometry.attributes.position)).size,1);
 const tree=retainedDrawTree(pieces[0].geometry);assert(tree);
 // Each leaf preserves native submission order inside each visible band. Markers
 // also confirm directed winding, shared source vertices and material texel lookup.
 const authored=new Map();let order=0;
 for(const band of [...src.bands.values()].sort((a,b)=>a.userData.band-b.userData.band))for(const mesh of band.children){
  const g=mesh.geometry,t=g.attributes.marker;for(let i=0;i<g.index.count;i+=3){const id=[0,1,2].map(j=>t.getX(g.index.getX(i+j))).join(',');authored.set(id,++order);}
 }
 for(const mesh of pieces){const g=mesh.geometry,t=g.attributes.marker,u=g.attributes.uv;let prior=0;
  for(let i=g.drawRange.start;i<g.drawRange.start+g.drawRange.count;i+=3){const corners=[0,1,2].map(j=>g.index.getX(i+j)),markers=corners.map(j=>t.getX(j)),id=authored.get(markers.join(','));
   assert(id>prior,'authored order within a spatial leaf');prior=id;
   for(const j of corners){const marker=t.getX(j),slot=marker%100>=48?1:0;
    assert(Math.abs(u.getX(j)-(kind?(slot+.5)/2:.25))<.00002);
   }
  }
 }
 let initialVisible=0;
 const firstSeen=new Set();
 for(const [mask,camera]of [[1,0],[2,80],[3,-40],[0,0],[3,80],[1,0],[2,-40],[3,null]]){
  for(const [k,v]of a.bands)v.visible=!!(mask&(1<<(k-1)));for(const [k,v]of b.bands)v.visible=a.bands.get(k).visible;
  split.update();unsplit.update();const f=camera===null?null:frustum(camera);
  const visible=pieces.filter(o=>o.visible&&(!f||f.intersectsObject(o)));
  if(!firstSeen.size)initialVisible=visible.length;for(const o of visible){const never=firstSeen.size&&!firstSeen.has(o);if(never)assert.equal(o.geometry.attributes.position.array,null);d.draw(o);firstSeen.add(o);}
  for(const o of pieces.filter(o=>o.visible)){bounds(o,d);assert.equal(retainedDrawTree(o.geometry),tree);}
  const baseline=src.original.filter(o=>!!(mask&(1<<(o.parent.userData.band-1))));assert.deepEqual(collect(pieces,d,f),collect(unsplit.root.children,d,f));assert.deepEqual(collect(pieces,d,f),collect(baseline,d,f));
 }
 assert(initialVisible>0&&initialVisible<pieces.length,'a different camera must reveal previously unsubmitted geometry');assert.equal(firstSeen.size,pieces.length);assert.equal(d.uploads.length,4);assert.equal(pieces[0].geometry.index.array,null);
 console.log(kind?'Material kind':'Single material',pieces.length,'pieces, eight visibility states, all four buffers uploaded once');
}
// A released source can keep drawing from the renderer cache but cannot be
// copied into an optional second merge. It must remain in its original band.
{
 const a=fixture(false);const cached=a.original[0];cached.geometry.attributes.uv.array=null;
 const merge=await mergePhoneBands(a,a.scene,{piece:4,desktopShared:true});
 assert.equal(cached.visible,true);assert.equal(cached.userData.bandMerged,undefined);assert.equal(merge.proof.meshes,0);
}
// A merge is never left out for its size. Until 2026-12-13 a byte budget dropped the largest
// merges on desktop (this one, 58 MB, was over its 48 MB limit for one merge), their sources
// drew one by one, and hiding those draws each frame cost far more than merging them at
// startup (scripts/check-walk-frame-time.mjs).
{
 const scene=new T.Scene(),bands=new Map(),band=new T.Group(),material=new T.MeshStandardMaterial();band.name='Walk_band_1';band.userData.band=1;material.name='Walk_finish_fixture_large';scene.add(band);bands.set(1,band);
 const sources=[0,1].map(k=>{const n=900000,p=new Float32Array(n*3),ix=new Uint32Array(n);for(let i=0;i<n;i++){p[i*3]=k*4+(i%3===1?.2:0);p[i*3+1]=i%3===2?.12:0;p[i*3+2]=-3-(i/3|0)*1e-6;ix[i]=i;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(ix,1));const o=new T.Mesh(g,material);band.add(o);return o;});
 scene.updateMatrixWorld(true);
 const merge=await mergePhoneBands({bands},scene,{desktopShared:true});
 assert.equal(merge.proof.meshes,1,'a large desktop merge is made');for(const o of sources){assert.equal(o.visible,false);assert.equal(o.userData.bandMerged,true);}
 assert.equal(merge.root.children[0].geometry.index.count,1800000);
 console.log('Large merge made whole: two 900,000-vertex sources, one draw');
}
// With no retained sphere, a GPU-only mesh can still use its last box, or be
// conservatively submitted if neither bound exists. No CPU scan is possible.
{
 const g=new T.BoxGeometry(.3,.4,.2),o=new T.Mesh(g,new T.MeshBasicMaterial());o.position.z=-3;o.updateMatrixWorld(true);g.computeBoundingBox();g.attributes.position.array=null;
 assert.equal(frustum(0).intersectsObject(o),true);assert.equal(frustum(50).intersectsObject(o),false);
 g.boundingBox=null;g.boundingSphere=null;assert.equal(frustum(0).intersectsObject(o),true);
}

console.log('Passed GPU-only sources and first visibility with missing bounds');
