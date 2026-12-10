import assert from 'node:assert/strict';
import * as T from 'three';
import {prepareFinishPackets} from '../src/v2/finish-draw-geometry.js';
import {desktopFinishDraws} from '../src/v2/finish-draw-packets.js';
import {finishCover,faceRectangle,triangleInset,covers} from '../src/v2/finish-draw-cover.js';
import {indexedBlocks} from '../src/v2/finish-draw-blocks.js';

const scene=new T.Scene(), band=new T.Group(), camera=new T.PerspectiveCamera(),bands=new Map([[1,band]]);
band.name='Walk_band_1';scene.add(band);
const m=new T.MeshStandardMaterial(),pos=new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0,0,0,1],3);
function mesh(ix,attr=pos,name='Walk_merged_test'){const g=new T.BufferGeometry();g.setAttribute('position',attr);
 if(ix)g.setIndex(new T.BufferAttribute(ix,1));const o=new T.Mesh(g,m);o.name=name;band.add(o);return o;}
const a=mesh(new Uint16Array([0,1,2])),b=mesh(new Uint16Array([0,2,3,1,2,3])),move=mesh(new Uint16Array([0,1,3]));move.position.x=1;
const x=mesh(null,pos.clone(),'Guide_ceiling_C_ribs'),y=mesh(new Uint16Array([1,2,3]),pos.clone(),'Guide_ceiling_C_ribs');
scene.updateMatrixWorld(true);const {stats,records,carriers}=prepareFinishPackets(bands,scene);
assert.equal(stats.sources,4);assert.equal(records.has(move),false);assert.equal(records.get(b).set.packet.attributes.position,pos);
assert.deepEqual([...records.get(a).set.packet.index.array],[0,1,2,0,2,3,1,2,3]);assert.equal(carriers.length,1);
const cp=records.get(y).set.packet;assert.deepEqual([...cp.index.array],[0,1,2,3,5,6,7]);assert.equal(cp.attributes.position.count,8);assert.equal(y.geometry.index.count,3);assert.deepEqual(carriers[0].material,[]);
assert.equal(prepareFinishPackets(bands,scene,{localLimit:0}).records.has(x),false);
const native=[],multi=[];let actual=0,rt=null;
const r={extensions:{get:()=>({multiDrawElementsWEBGL:(mode,counts,k,type,starts,j,n)=>{multi.push([type,[...counts.slice(0,n)],[...starts.slice(0,n)]]);actual++;}})},getContext:()=>({TRIANGLES:4,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125}),getRenderTarget:()=>rt,
 renderBufferDirect:(cam,world,g,mat,o)=>{native.push(g);if(!g.isInstancedBufferGeometry)actual++;},info:{update:(n,mode,t)=>{assert(n>0);assert.equal(t,1);}},shadowMap:{enabled:false},xr:{isPresenting:false}};
const batch=desktopFinishDraws(r,scene,camera,bands),draw=(o,mat=o.material,view=camera)=>r.renderBufferDirect(view,scene,o.geometry,mat,o,null);
b.geometry.setDrawRange(3,3);batch.around(()=>{draw(a);draw(b);});
assert.equal(actual,1);assert.deepEqual(multi[0],[5123,[3,3],[0,12]]);assert.equal(batch.stats.folded,1);
batch.around(()=>{draw(a);draw(b,new T.MeshBasicMaterial());});assert.equal(batch.stats.folded,0);
for(const flag of ['shadow','xr','target','camera','override','transparent','modified','moved','disabled','hook','wireframe']){
 const old=actual,p=m.onBeforeRender;b.geometry.index.version=0;b.position.x=0;b.updateMatrixWorld(true);batch.enabled=true;
 if(flag==='shadow')r.shadowMap.enabled=true;if(flag==='xr')r.xr.isPresenting=true;if(flag==='target')rt={};if(flag==='override')scene.overrideMaterial=m;
 if(flag==='transparent'){m.transparent=true;m.side=T.DoubleSide;m.forceSinglePass=false;}
 if(flag==='modified')b.geometry.index.needsUpdate=true;if(flag==='moved'){b.position.x=3;b.updateMatrixWorld(true);}
 if(flag==='disabled')batch.enabled=false;if(flag==='hook')m.onBeforeRender=()=>{};if(flag==='wireframe')m.wireframe=true;
 batch.around(()=>{const view=flag==='camera'?new T.Camera():camera;draw(a,m,view);draw(b,m,view);});assert.equal(actual-old,2,flag);assert.equal(batch.stats.folded,0,flag);
 r.shadowMap.enabled=r.xr.isPresenting=m.transparent=m.wireframe=false;rt=scene.overrideMaterial=null;m.side=T.FrontSide;m.onBeforeRender=p;
}
console.log('Desktop finish batching preserves index ranges, submission order, shared vertices, source geometry and native fallbacks.');
assert.equal(cp.index.array.BYTES_PER_ELEMENT,2);
assert.equal(prepareFinishPackets(bands,scene,{sharedLimit:0}).records.has(a),false);
// A sealed panel, a gap and an iris that opens on the next camera pass.
const wall=new T.BufferGeometry(),points=new T.Float32BufferAttribute([-4,-4,-4,4,-4,-4,4,4,-4,-4,4,-4],3),index=[0,1,2,0,2,3];
wall.setAttribute('position',points);wall.setIndex(index);
const A=faceRectangle(points,index,0),eye=[0,0,0],dir=[0,0,-1];assert.equal(A.n,2);
const hit=(lo,hi)=>covers(A,lo,hi,eye,dir,.1);
assert(hit([-1,-1,-10],[1,1,-9]));assert(!hit([9,-1,-10],[10,1,-9]));assert(!hit([-1,-1,-6],[1,1,-3]));
assert.equal(faceRectangle(points,[0,1,2,0,1,3],0),null);
assert.equal(faceRectangle(points,[0,1,2,0,3,2],0),null);
const tr=triangleInset(points,index,0);assert(tr);for(const u of [tr.l,tr.h])for(const v of [tr.b,tr.t])assert(u>=v&&u<=4&&v>=-4);
const panel=new T.Mesh(wall,new T.MeshBasicMaterial()),thing=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());panel.name='Walk_merged_test_wall';thing.position.z=-10;thing.updateMatrixWorld();
const guard=finishCover(new Map([[1,{children:[panel]}]]));camera.fov=140;camera.updateProjectionMatrix();camera.position.set(0,0,0);camera.lookAt(0,0,-1);camera.updateMatrixWorld();
const hidden=()=>guard.hidden(thing,thing.geometry,thing.material),seen=(m=panel.material)=>guard.submitted(panel,wall,m,null);
guard.begin(camera);assert(!hidden());seen();assert(hidden());guard.begin(camera);assert(!hidden());
wall.setDrawRange(0,3);seen();assert(!hidden());wall.setDrawRange(0,6);
const oldMat=panel.material;panel.material=new T.MeshBasicMaterial();seen();assert(!hidden());panel.material=oldMat;
for(const opt of ['alphaHash','wireframe','transparent','polygonOffset']){panel.material[opt]=true;seen();assert(!hidden(),opt);panel.material[opt]=false;}
panel.material.side=T.BackSide;seen();assert(!hidden());panel.material.side=T.FrontSide;
seen();thing.material.depthTest=false;assert(!hidden());thing.material.depthTest=true;
thing.position.x=16;thing.updateMatrixWorld();assert(!hidden());
thing.position.x=0;thing.updateMatrixWorld();points.needsUpdate=true;guard.begin(camera);seen();assert(!hidden());
console.log('Opaque panel coverage requires actual front-facing geometry, the current pass, and an unchanged complete draw range.');

// Bounds must enclose every referenced vertex, including a final short block.
const sg=new T.BufferGeometry(),vertices=[];
for(let i=0;i<37;i++)vertices.push(Math.sin(i)*7,i-18,Math.cos(i)*12);
const vi=Uint16Array.from({length:87},(_,i)=>(i*11)%37);
sg.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
sg.setIndex(new T.BufferAttribute(vi,1));
const leaves=indexedBlocks(sg),step=3*Math.ceil(vi.length/(3*24));
assert(leaves.length<=24);
for(let i=0;i<vi.length;i++)assert(leaves[Math.floor(i/step)].containsPoint(new T.Vector3().fromBufferAttribute(sg.attributes.position,vi[i])));
vi[0]=0xffff;assert.equal(indexedBlocks(sg),null);
vi[0]=38;assert.equal(indexedBlocks(sg),null);
vi[0]=0;sg.attributes.position.array[0]=NaN;assert.equal(indexedBlocks(sg),null);
console.log('Visibility blocks enclose complete indexed triangles and reject incomplete or invalid bounds.');

// Deck bands can share all their buffers but submit separate material groups.
// A batch must retain both the group window and the live drawRange.
const sc=new T.Scene(),slices=new T.Group(),gc=new T.BufferGeometry();slices.name='V2_phone_band_merges';sc.add(slices);
gc.setAttribute('position',pos);gc.setIndex([0,1,2,0,2,3,1,2,3]);gc.setDrawRange(3,6);gc.userData.desktopRunBounds=true;
const so=new T.Mesh(gc,[m]),ss=new T.Mesh(gc,[m]);slices.add(so,ss);sc.updateMatrixWorld(true);
let segments;const rr={...r,extensions:{get:()=>({multiDrawElementsWEBGL:(mode,cs,j,type,off,k,n)=>segments=[[...cs.slice(0,n)],[...off.slice(0,n)]]})}};
const slicePass=desktopFinishDraws(rr,sc,camera,new Map());
slicePass.around(()=>{
 rr.renderBufferDirect(camera,sc,gc,m,so,{start:0,count:6,materialIndex:0});
 rr.renderBufferDirect(camera,sc,gc,m,ss,{start:6,count:3,materialIndex:0});
});
assert.deepEqual(segments,[[3,3],[6,12]]);
assert.equal(slicePass.stats.bytes+slicePass.stats.localBytes,0);
assert.equal(desktopFinishDraws({...r,extensions:{get:()=>null}},sc,camera,new Map()),null);
console.log('Shared material groups keep their exact element offsets and allocate no duplicate buffers.');
