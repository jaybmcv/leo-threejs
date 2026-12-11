import assert from 'node:assert/strict';
import * as T from 'three';
import {guideSpatialLeaves} from '../src/v2/guide-spatial-leaves.js';
const cam=new T.PerspectiveCamera(60,1,.1,200);cam.position.set(0,1,8);cam.lookAt(0,0,0);cam.updateMatrixWorld();
const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),cam.coordinateSystem,cam.reversedDepth);
const pending=[];globalThis.requestIdleCallback=fn=>pending.push(fn);let total=0;
for(const tag of [0,1,64,129,253])for(const side of [T.DoubleSide,T.FrontSide,T.BackSide]){
 const g=new T.BufferGeometry(),xyz=[],idx=[],tags=[];let seed=1209;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 for(let i=0;i<100;i++){const x=rand()*80-40,y=rand()*8-4,z=rand()*6-3,s=.1+2*rand(),j=xyz.length/3;xyz.push(x,y,z,x+s,y,z,x,y+s,z);idx.push(j,j+1,j+2);tags.push(tag,tag,tag);}
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('shipPart',new T.Uint8BufferAttribute(tags,1));g.setIndex(idx);
 const m=new T.MeshStandardMaterial({side});m.onBeforeCompile=Object.assign(()=>{},{shipPlateOffsets:true,solidPlateWitness:true});const o=new T.Mesh(g,m),check=guideSpatialLeaves(),budget={left:1e7};
 const block=b=>b.max.x<0;const test=()=>check(cam,g,m,o,null,f,budget,block);
 assert.equal(test(),false);while(pending.length)pending.shift()({didTimeout:true});
 let any=false;const v=new T.Vector3(),p=g.attributes.position;
 for(let i=0;i<p.count;i+=3){if(side===T.BackSide)continue;for(let k=0;k<3;k++){v.fromBufferAttribute(p,i+k);if(v.x>0&&f.containsPoint(v))any=true;}}
 if(any)assert(!test(),'native visible vertex cannot disappear');assert(check(cam,g,m,o,null,f,budget,()=>true));
 assert(!check(cam,g,m,o,null,f,{left:0},block),'exhaustion draws');p.needsUpdate=true;assert(!test(),'changed buffer is rechecked');total+=idx.length/3;
}
console.log(total,'guide triangles across shifted tags and face modes retained actual visible vertices.');
