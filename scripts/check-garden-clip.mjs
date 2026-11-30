import assert from 'node:assert/strict';
import * as T from 'three';
import {createGardenClip} from '../src/v2/garden-clip.js';
import {boundedRanges,describeInstances,visibleRanges} from '../src/v2/garden-clip-geometry.js';
import {buildAtlas,describeImmutable,eyeRegion,treeRanges} from '../src/v2/garden-immutable.js';
import {createDrawRuns} from '../src/v2/draw-runs.js';
import {floorBlocker,HELD} from '../src/v2/floor-occlusion.js';
import {instancedMultiDraw} from '../src/v2/cabin-batches.js';

const ext={multiDrawElementsWEBGL(){},multiDrawElementsInstancedWEBGL(){}};
const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.05,100),other=camera.clone();
const records=[],renderer={extensions:{has:()=>true,get:()=>ext},domElement:new EventTarget(),
 shadowMap:{enabled:false},xr:{isPresenting:false},info:{render:{triangles:0}},getRenderTarget:()=>null,
 renderBufferDirect(c,s,g,m,o){
  const n=o._multiDrawCount??1,counts=o.isBatchedMesh?[...o._multiDrawCounts.slice(0,n)]:[g.index?.count??g.attributes.position.count];
  const heads=o.isBatchedMesh?[...o._indirectTexture.image.data.slice(0,n)]:[];
  records.push({g,m,o,counts,heads,instances:o.isBatchedMesh?[...(instancedMultiDraw(renderer).get(o._multiDrawCounts)?.slice(0,n)??[])]:[],
   indices:o.isBatchedMesh&&g.index?[...g.index.array.slice(o._multiDrawStarts[0]/g.index.array.BYTES_PER_ELEMENT,
    o._multiDrawStarts[0]/g.index.array.BYTES_PER_ELEMENT+counts[0])]:null,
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
const roof=cloud('V2_facade_terraces_and_atrium_roof',front,[[0,-24,false]]);
const template=new T.BoxGeometry(1,1,1);template.computeBoundingBox();
function hanging(name,z){
 const o=new T.InstancedMesh(template,garden,4);o.name=name;
 for(const [i,x] of [1,1000,2,1100].entries())o.setMatrixAt(i,new T.Matrix4().makeTranslation(x,0,z));
 scene.add(o);return o;
}
const first=hanging('P6_hanging_garden_0',-20),second=hanging('P6_hanging_garden_1',-25);
const wallsMat=new T.MeshStandardMaterial(),extrasMat=new T.MeshStandardMaterial();
const many=Array.from({length:600},(_,i)=>[i%2?10000:0,-20,false]);
const fragmentedA=cloud('V2_facade_piers',wallsMat,many),fragmentedB=cloud('V2_facade_balconies',wallsMat,many);
const unrelatedA=cloud('ordinary A',extrasMat,[[0,-2,false]]),unrelatedB=cloud('ordinary B',extrasMat,[[0,-3,false]]);
scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);other.updateMatrixWorld(true);
const clip=await createGardenClip(scene,renderer,true);
function direct(o,c=camera){return renderer.renderBufferDirect(c,scene,o.geometry,o.material,o,null);}
const original=faces.geometry.index,copy=original.array.slice(),matrices=first.instanceMatrix.array.slice();
clip.around(camera,()=>{direct(faces);direct(plants);direct(first);direct(faces,other);});
assert.deepEqual(records[0].counts,[384,192]);
assert.deepEqual(records[0].indices,[...copy.slice(0,192),...copy.slice(384,576)]);
assert.deepEqual(records[0].starts.map(s=>s-records[0].starts[0]),[0,576*2]);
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
assert.equal(clip.skipped,1);
assert(floorBlocker(roof));
clip.around(camera,()=>{
 assert.equal(direct(roof),HELD,'retain the original blocker range for the floor-witness callback');
 assert.equal(direct(roof,other),undefined,'an independent camera keeps its original draw');
});
assert.equal(clip.skipped,1);assert.equal(records.at(-1).o,roof);
clip.around(camera,()=>{camera.rotation.y=0;camera.updateMatrixWorld(true);direct(plants);});
assert.equal(records.length,beforeTurn+2);assert.deepEqual(records.at(-1).counts,[192,192]);assert.equal(clip.skipped,0);
const runs=await createDrawRuns(scene,renderer,[{parts:[faces,stairs]},{parts:[first,second]},{parts:[fragmentedA,fragmentedB]},{parts:[unrelatedA,unrelatedB]}],{gardenClip:clip});
const drawPair=(a,b)=>{records.length=0;clip.around(camera,()=>runs.around(camera,()=>{direct(a);direct(b);}));assert.equal(records.length,1);return records[0];};
const tower=drawPair(faces,stairs);
assert.deepEqual(tower.heads,[0,0,1]);assert.deepEqual(tower.instances,[1,1,1]);assert.deepEqual(tower.counts,[384,192,192]);
const group=drawPair(first,second);
assert.deepEqual(group.heads,[0,2,4,6]);assert.deepEqual(group.instances,[1,1,1,1]);
camera.rotation.y=Math.PI;camera.updateMatrixWorld(true);
records.length=0;
clip.around(camera,()=>runs.around(camera,()=>{direct(first);direct(second);}));
assert.equal(records.length,0);assert.equal(clip.skipped,1);assert.equal(runs.stats.folded,1);
assert.equal(clip.skipped+runs.stats.folded,2,'two absent originals account for exactly two demand units');
camera.rotation.y=0;camera.updateMatrixWorld(true);
clip.enabled=false;const fallback=drawPair(first,second);
assert.equal(clip.skipped,0);
assert.deepEqual(fallback.heads,[0,4]);assert.deepEqual(fallback.instances,[4,4]);
assert.equal(group.matrices,fallback.matrices);assert.deepEqual(first.instanceMatrix.array,matrices);
assert.deepEqual(boundedRanges([0,1,4,5,6,7,20,21],2),[0,7,20,21]);
clip.enabled=true;front.side=T.DoubleSide;assert.deepEqual(drawPair(faces,stairs).counts,[960,384]);
assert.deepEqual(faces.geometry.index.array,copy);

// The immutable garden can drop identical vertex positions under its undeformed shader.
// Merely collinear distinct positions remain, and the full source index remains available to every original pass.
const dupGeometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([
 0,0,-12,1,0,-12,0,1,-12, 1,0,-12,0,2,-12,1,2,-12,0,3,-12, 0,1,-12,0,2,-12
],3));dupGeometry.setIndex([0,1,2,1,3,4,4,5,6,0,7,8]);
const duplicated=new T.Mesh(dupGeometry,garden),d=describeImmutable(duplicated,false,true);
const atlas=buildAtlas(dupGeometry,[{shape:d,offset:0}],false);
assert.deepEqual([...atlas.geometry.index.array],[0,1,2,4,5,6,0,7,8]);assert.equal(d.variants[0],d.variants[7]);
assert.equal(atlas.geometry.index.usage,T.StaticDrawUsage);
assert.deepEqual([...dupGeometry.index.array],[0,1,2,1,3,4,4,5,6,0,7,8]);
for(const [x,y,z] of [[512,0,0],[-513,0,0],[0,128,0],[0,-129,0],[0,0,512],[0,0,-513]])assert.equal(eyeRegion(x,y,z),-1);
clip.enabled=true;camera.position.set(600,0,0);camera.lookAt(0,0,-24);camera.updateMatrixWorld(true);
clip.around(camera,()=>direct(plants));assert.equal(records.at(-1).o,plants,'Outside the prepared envelope the original object draws');
const tree=describeImmutable(first,false,false),linear=describeInstances(first),vp=new T.Matrix4();
for(let i=0;i<64;i++){
 camera.position.set(4*Math.sin(i),i%7,3*Math.cos(i));camera.rotation.set(0,i*.11,0);camera.updateMatrixWorld(true);
 vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 assert.deepEqual(treeRanges(tree,first,vp,i,null),visibleRanges(linear,first,camera,vp,i));
}
assert.equal(privateIndex.version,0,'Turning the camera or crossing a region never rewrites the private index');

// Alternating visible blocks force more than 256 native ranges in the two-member row.
// Every originally visible block remains covered when the shorter command list bridges hidden gaps.
camera.position.set(0,0,0);camera.rotation.set(0,0,0);camera.updateMatrixWorld(true);
function covered(row){
 const result=new Set(),bases=new Map(),width=row.g.index.array.BYTES_PER_ELEMENT;
 for(let i=0;i<row.counts.length;i++){
  const head=row.heads[i],start=row.starts[i]/width;
  if(!bases.has(head))bases.set(head,start);
  const first=(start-bases.get(head))/(64*3);
  for(let b=first;b<first+row.counts[i]/(64*3);b++)result.add(head+','+b);
 }
 return result;
}
records.length=0;clip.around(camera,()=>runs.around(camera,()=>direct(fragmentedA)));
assert.equal(records.length,1);assert.equal(records[0].counts.length,16);
const singleBlocks=covered(records[0]);
for(let b=0;b<600;b+=2)assert(singleBlocks.has('0,'+b));
const cappedPair=drawPair(fragmentedA,fragmentedB),pairBlocks=covered(cappedPair);
assert.equal(cappedPair.counts.length,256);
for(let h=0;h<2;h++)for(let b=0;b<600;b+=2)assert(pairBlocks.has(h+','+b));
const headVersion=cappedPair.o._indirectTexture.version,cachedPair=drawPair(fragmentedA,fragmentedB);
assert.deepEqual(cachedPair.starts,cappedPair.starts);assert.deepEqual(cachedPair.counts,cappedPair.counts);
assert.deepEqual(cachedPair.heads,cappedPair.heads);assert.equal(cachedPair.o._indirectTexture.version,headVersion);
const reversed=drawPair(fragmentedB,fragmentedA);assert.equal(reversed.heads[0],1);assert.equal(reversed.heads.at(-1),0);
assert.equal(drawPair(unrelatedA,unrelatedB).counts.length,2);
clip.enabled=false;assert.equal(drawPair(fragmentedA,fragmentedB).counts.length,2);clip.enabled=true;
console.log('garden clip: immutable indices, exact duplicate positions, source-order plant tree, dense demand, 16/256 original-order limits, native array reuse and original fallback paths passed');
