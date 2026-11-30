import assert from 'node:assert/strict';
import * as T from 'three';
import {createGardenClip} from '../src/v2/garden-clip.js';
import {boundedRanges} from '../src/v2/garden-clip-geometry.js';
import {createDrawRuns} from '../src/v2/draw-runs.js';
import {instancedMultiDraw} from '../src/v2/cabin-batches.js';

const ext={multiDrawElementsWEBGL(){},multiDrawElementsInstancedWEBGL(){}};
const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.05,100),other=camera.clone();
const records=[],renderer={extensions:{has:()=>true,get:()=>ext},domElement:new EventTarget(),
 shadowMap:{enabled:false},xr:{isPresenting:false},info:{render:{triangles:0}},getRenderTarget:()=>null,
 renderBufferDirect(c,s,g,m,o){
  const n=o._multiDrawCount??1,counts=o.isBatchedMesh?[...o._multiDrawCounts.slice(0,n)]:[g.index?.count??g.attributes.position.count];
  const heads=o.isBatchedMesh?[...o._indirectTexture.image.data.slice(0,n)]:[];
  records.push({g,m,o,counts,heads,instances:o.isBatchedMesh?[...(instancedMultiDraw(renderer).get(o._multiDrawCounts)?.slice(0,n)??[])]:[],
   indices:o.isBatchedMesh&&g.index?[...g.index.array.slice(0,counts[0])]:null,
   starts:o.isBatchedMesh?[...o._multiDrawStarts.slice(0,n)]:null,
   matrices:o.isBatchedMesh?o._matricesTexture:null});
 }};
function cloud(name,material,blocks){
 const p=[],indices=[];
 for(const [x,z,back] of blocks)for(let i=0;i<64;i++){
  const id=p.length/3;p.push(x,0,z,x+1,0,z,x,.5,z);
  indices.push(id,back?id+2:id+1,back?id+1:id+2);
 }
 const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(p.length).fill(1),3));g.setIndex(indices);
 const o=new T.Mesh(g,material);o.name=name;scene.add(o);return o;
}
const front=new T.MeshStandardMaterial({name:'P6_tower_architecture'}),garden=new T.MeshStandardMaterial({name:'P6_atrium_gardens',side:T.DoubleSide});
const faces=cloud('P6_tower_architecture',front,[[0,-24,false],[0,-24,true],[0,-24,false],[10000,-24,false],[0,-24,false]]);
const stairs=cloud('P6_tower_stairs',front,[[4,-24,false],[4,-24,true]]);
const plants=cloud('P6_atrium_gardens',garden,[[0,-12,false],[10000,-12,true],[0,-15,true]]);
const template=new T.BoxGeometry(1,1,1);template.computeBoundingBox();
function hanging(name,z){
 const o=new T.InstancedMesh(template,garden,4);o.name=name;
 for(const [i,x] of [1,1000,2,1100].entries())o.setMatrixAt(i,new T.Matrix4().makeTranslation(x,0,z));
 scene.add(o);return o;
}
const first=hanging('P6_hanging_garden_0',-20),second=hanging('P6_hanging_garden_1',-25);
scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);other.updateMatrixWorld(true);
const clip=await createGardenClip(scene,renderer,true);
function direct(o,c=camera){renderer.renderBufferDirect(c,scene,o.geometry,o.material,o,null);}
const original=faces.geometry.index,copy=original.array.slice(),matrices=first.instanceMatrix.array.slice();
clip.around(camera,()=>{direct(faces);direct(plants);direct(first);direct(faces,other);});
assert.deepEqual(records[0].counts,[384,192]);
assert.deepEqual(records[0].indices,[...copy.slice(0,192),...copy.slice(384,576)]);
assert.deepEqual(records[0].starts,[0,576*2]);
assert.deepEqual(records[1].counts,[192,192]);
assert.deepEqual(records[2].instances,[1,1]);assert.deepEqual(records[2].heads,[0,2]);
assert.equal(records[3].o,faces);assert.equal(records[3].g,faces.geometry);
assert.deepEqual(faces.geometry.index.array,copy);assert.equal(faces.geometry.index,original);
assert.deepEqual(first.instanceMatrix.array,matrices);
const privateIndex=records[0].g.index,version=privateIndex.version;
clip.around(camera,()=>direct(faces));assert.equal(privateIndex.version,version);
clip.enabled=false;clip.around(camera,()=>direct(faces));assert.equal(records.at(-1).g,faces.geometry);
clip.enabled=true;renderer.shadowMap.enabled=true;clip.around(camera,()=>direct(faces));assert.equal(records.at(-1).o,faces);
renderer.shadowMap.enabled=false;
// three refreshes the camera inside render(), after outer visibility wrappers have started.
// The very first draw following this turn must use the new view.
const beforeTurn=records.length;
clip.around(camera,()=>{camera.rotation.y=Math.PI;camera.updateMatrixWorld(true);direct(plants);});
assert.equal(records.length,beforeTurn,'first frame after turning away submits no offscreen garden blocks');
clip.around(camera,()=>{camera.rotation.y=0;camera.updateMatrixWorld(true);direct(plants);});
assert.equal(records.length,beforeTurn+1);assert.deepEqual(records.at(-1).counts,[192,192]);
const runs=await createDrawRuns(scene,renderer,[{parts:[faces,stairs]},{parts:[first,second]}],{gardenClip:clip});
const drawPair=(a,b)=>{records.length=0;clip.around(camera,()=>runs.around(camera,()=>{direct(a);direct(b);}));assert.equal(records.length,1);return records[0];};
const tower=drawPair(faces,stairs);
assert.deepEqual(tower.heads,[0,0,1]);assert.deepEqual(tower.instances,[1,1,1]);assert.deepEqual(tower.counts,[384,192,192]);
const group=drawPair(first,second);
assert.deepEqual(group.heads,[0,2,4,6]);assert.deepEqual(group.instances,[1,1,1,1]);
clip.enabled=false;const fallback=drawPair(first,second);
assert.deepEqual(fallback.heads,[0,4]);assert.deepEqual(fallback.instances,[4,4]);
assert.equal(group.matrices,fallback.matrices);assert.deepEqual(first.instanceMatrix.array,matrices);
assert.deepEqual(boundedRanges([0,1,4,5,6,7,20,21],2),[0,7,20,21]);
clip.enabled=true;front.side=T.DoubleSide;assert.deepEqual(drawPair(faces,stairs).counts,[960,384]);
assert.deepEqual(faces.geometry.index.array,copy);
console.log('garden clip: front-face pairs, padded frustum blocks, stable packed indices, cell reuse, folded heads, exact matrices, same-pass switch and original-input fallbacks passed');
