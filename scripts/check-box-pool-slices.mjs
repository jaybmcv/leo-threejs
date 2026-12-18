import assert from 'node:assert/strict';
import * as T from 'three';
import {cullByBox} from '../src/v2/box-frustum.js';
// A part that indexes a few vertices of a large shared pool (the prepared walk's band parts) is culled by the box of the
// vertices its draw range indexes, worked out from those vertices alone: never from the whole pool.
const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().makeOrthographic(-1,1,1,-1,.1,12));
const n=200000,pool=new Float32Array(n*3);
for(let i=0;i<n;i++){pool[i*3]=-100+200*i/(n-1);pool[i*3+1]=0;pool[i*3+2]=-2;}
const position=new T.BufferAttribute(pool,3);
const part=(vertices)=>{const g=new T.BufferGeometry();g.setAttribute('position',position);g.setIndex(new T.BufferAttribute(new Uint32Array(vertices),1));
 // Bounds as three works them out from the attribute: the whole pool's, which reach the view from every part.
 g.boundingSphere=new T.Sphere(new T.Vector3(0,0,-2),100);const m=new T.Mesh(g,new T.MeshStandardMaterial());m.updateMatrixWorld(true);return m;};
const near=i=>Math.round((i+100)/200*(n-1));
cullByBox();
let whole=0;const box=T.Box3.prototype.setFromBufferAttribute;T.Box3.prototype.setFromBufferAttribute=function(a){if(a===position)whole++;return box.apply(this,arguments);};
const away=part([near(50),near(50.2),near(50.4)]),seen=part([near(0),near(.2),near(.4)]);
assert.equal(f.intersectsObject(away),false,'a part whose own vertices are all off screen is culled');
assert.equal(f.intersectsObject(seen),true,'a part with a vertex on screen draws');
// Its draw range: only the indices it draws count, and a changed range is worked out again.
const ranged=part([near(50),near(0)]);ranged.geometry.setDrawRange(0,1);assert.equal(f.intersectsObject(ranged),false,'the draw range leaves the on-screen vertex out');
ranged.geometry.setDrawRange(0,2);assert.equal(f.intersectsObject(ranged),true,'a wider draw range takes it in again');
// The pool's vertices moved: boxes follow the attribute's version.
for(const k of [near(50),near(50.2),near(50.4)])pool[k*3]=.1;position.needsUpdate=true;
assert.equal(f.intersectsObject(away),true,'a part whose vertices moved into view draws');
// The index changed in place.
const idx=seen.geometry.index;idx.array.set([near(60),near(60.1),near(60.2)]);idx.needsUpdate=true;
assert.equal(f.intersectsObject(seen),false,'a part whose index changed to off-screen vertices is culled');
assert.equal(whole,0,'no box was worked out over the whole pool');
// A part that draws every vertex of its own attribute keeps the whole-attribute box.
const own=new T.Mesh(new T.BoxGeometry(.32,.32,.32),new T.MeshStandardMaterial());own.position.set(4,0,-2);own.updateMatrixWorld(true);own.geometry.computeBoundingSphere();
own.geometry.boundingSphere.radius=10;assert.equal(f.intersectsObject(own),false,'a whole geometry is still culled by its box');
T.Box3.prototype.setFromBufferAttribute=box;
console.log('Pool parts are culled by the boxes of the vertices they draw, never worked out over the whole pool.');
