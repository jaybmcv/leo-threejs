import assert from 'node:assert/strict';
import * as T from 'three';
import {instanceCoverTree} from '../src/v2/instance-cover-tree.js';
import {decorationBounds} from '../src/v2/decoration-bounds.js';
const f=instanceCoverTree(),g=new T.BoxGeometry(1,1,1);g.computeBoundingBox();const o=new T.InstancedMesh(g,new T.MeshBasicMaterial(),721),m=new T.Matrix4();
for(let j=0;j<o.count;j++)o.setMatrixAt(j,m.makeTranslation(j%2?20:-20,j%7,j%31));const work=()=>({instances:5000,tests:10000}),blocked=b=>b.max.x<0||b.min.x>2;
assert(f(o,g,g.boundingBox,blocked,work()));o.setMatrixAt(700,m.makeTranslation(1,4,4));o.instanceMatrix.needsUpdate=true;assert(!f(o,g,g.boundingBox,blocked,work()));assert(!f(o,g,g.boundingBox,blocked,{instances:0,tests:1}));
o.count=700;assert(f(o,g,g.boundingBox,blocked,work()));
const dec=decorationBounds(),cam=new T.PerspectiveCamera(62,1.6,.1,1000);cam.rotation.set(.12,.4,-.19);cam.updateMatrixWorld(true);const fake={getCurrentViewport:v=>v.set(0,0,1000,600),getPixelRatio:()=>2},box=new T.Box3();
const sprite=new T.Sprite(new T.SpriteMaterial());sprite.position.set(2,-4,-25);sprite.scale.set(3,5,2);sprite.center.set(.14,.8);sprite.material.rotation=.87;sprite.updateMatrixWorld(true);
for(const atten of [false,true]){sprite.material.sizeAttenuation=atten;assert(dec(sprite,sprite.geometry,sprite.material,cam,fake,box));for(let j=0;j<4;j++){
 let p=sprite.position.clone().applyMatrix4(cam.matrixWorldInverse),z=atten?1:-p.z;const x=((j&1?1:0)-.14)*3*z,y=((j&2?1:0)-.8)*5*z,c=Math.cos(.87),s=Math.sin(.87);
 p.x+=x*c-y*s;p.y+=x*s+y*c;assert(box.containsPoint(p.applyMatrix4(cam.matrixWorld)));
}}
const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(-1,0,-5),new T.Vector3(2,1,-5)]),new T.LineBasicMaterial());assert(dec(line,line.geometry,line.material,cam,fake,box));
line.geometry.attributes.position.setXYZ(0,-1,0,15);line.geometry.attributes.position.needsUpdate=true;assert(!dec(line,line.geometry,line.material,cam,fake,box));
console.log('Passed mutable instance counts and matrices, budget exhaustion, sprite corners with attenuation, stroke bounds and near-plane crossings.');
