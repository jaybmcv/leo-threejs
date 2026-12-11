import {Box3,Vector3,Frustum,PerspectiveCamera,Matrix4} from 'three';
import {clipReceiver,splitCoverage} from '../src/v2/camera-clipped-bounds.js';
import assert from 'node:assert/strict';let seed=59234;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const r=(l,h)=>l+(h-l)*rand(),v=()=>new Vector3(r(-50,50),r(-25,25),r(-40,40));let checked=0;
for(let j=0;j<55;j++){const cam=new PerspectiveCamera(r(34,120),r(.5,3),.09,r(45,190));cam.position.copy(v());cam.lookAt(v());cam.updateMatrixWorld(true);const f=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 for(let t=0;t<120;t++){const b=new Box3().setFromPoints([v(),v()]),q=b.clone(),active=clipReceiver(q,f.planes);
  for(let z=0;z<120;z++){const p=v();p.set(r(b.min.x,b.max.x),r(b.min.y,b.max.y),r(b.min.z,b.max.z));if(f.containsPoint(p)){assert(active&&q.containsPoint(p));checked++;}}}}
const b=new Box3(new Vector3(-4,-1,0),new Vector3(4,1,1)),orig=b.clone();assert(!splitCoverage(b,q=>q.max.x<-.1||q.min.x>.1,{left:100},6));assert.deepEqual(b,orig);assert(splitCoverage(b,q=>q.max.x<=.01||q.min.x>=-.01,{left:100},4));assert.deepEqual(b,orig);console.log(checked,'visible sample points retained, openings and two-wall coverage checked');
