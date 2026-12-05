// Block masks: blocks of the big merged draws hidden behind the band merges' floors and ceilings (floor-occlusion.js
// blockMask, occlusion-worker.js, view-clip.js). Exact cases (fused regions only across shared edges, holes, T-junctions,
// pinch points, duplicates, facing, the near plane, what a blocker must be, the eye box, the world matrix), a fuzz in
// which every ray from the eye box to a hidden block meets a shown blocker that faces it first, and view-clip leaving
// hidden blocks out and nothing else.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createFloorOcclusion} from '../src/v2/floor-occlusion.js';
import {occlusionWorker} from '../src/v2/occlusion-worker.js';
import {mergedDrawTree} from '../src/v2/draw-bounds.js';
import {createViewClip} from '../src/v2/view-clip.js';

let passed=0;const pass=name=>{passed++;console.log('PASS',name);};
const originalWorker=globalThis.Worker;
globalThis.Worker=class {
 constructor(){this.channel={postMessage:data=>queueMicrotask(()=>this.onmessage({data}))};occlusionWorker(this.channel);}
 postMessage(data){const snapshot=structuredClone(data);queueMicrotask(()=>this.channel.onmessage({data:snapshot}));}
 terminate(){}
};
const wait=()=>new Promise(done=>setImmediate(done));
let seed=1;const rand=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
const HALF=.25;

// Two triangles over [u0,u1] x [v0,v1] on the plane axis h = d, (u, v) = ((h+1)%3, (h+2)%3), facing +h (up) or -h.
function quad(h,d,u0,v0,u1,v1,up=true,diag=0){
 const P=(u,v)=>{const p=[0,0,0];p[h]=d;p[(h+1)%3]=u;p[(h+2)%3]=v;return p;};
 const A=P(u0,v0),B=P(u1,v0),C=P(u1,v1),D=P(u0,v1),tris=diag?[[A,B,D],[B,C,D]]:[[A,B,C],[A,C,D]];
 return up?tris:tris.map(([a,b,c])=>[a,c,b]);
}
// A floor at height y over [x0,x1] x [z0,z1] (u = z, v = x on the y axis).
const floor=(y,x0,z0,x1,z1,up=true,diag=0)=>quad(1,y,z0,x0,z1,x1,up,diag);

// The band merges as phone-bands.js makes them: a kind's one index and positions, a piece per triangle list drawing its
// slice through a group of a one-material list, under the 'V2_phone_band_merges' root. A kind with `restart` has a 16-bit
// index over 65,536 positions whose last triangle's last corner is 65,535, a primitive restart in WebGL 2 (drawn as nothing).
function bands(scene,kinds,{under=true}={}){
 const root=new T.Group();root.name='V2_phone_band_merges';root.userData.renderOnly=true;scene.add(root);
 const pieces=[];
 kinds.forEach(({lists,material=new T.MeshStandardMaterial(),restart=false,restartAt=-1},k)=>{
  const pos=[],ranges=[];
  for(const list of lists){const a=pos.length/3;for(const t of list)for(const p of t)pos.push(...p);ranges.push([a,pos.length/3]);}
  const order=Array.from({length:pos.length/3},(_,i)=>i);
  if(restart){const last=restartAt<0?order.length-1:restartAt;while(pos.length<65536*3)pos.push(0,0,0);pos.splice(65535*3,3,...pos.slice(last*3,last*3+3));order[last]=65535;}
  const position=new T.Float32BufferAttribute(pos,3),index=restart?new T.Uint16BufferAttribute(Uint16Array.from(order),1):new T.Uint32BufferAttribute(Uint32Array.from(order),1);
  ranges.forEach(([a,z],i)=>{
   const g=new T.BufferGeometry();g.setAttribute('position',position);g.setIndex(index);g.setDrawRange(a,z-a);g.addGroup(a,z-a,0);
   const mesh=new T.Mesh(g,[material]);mesh.name='V2_low_deck_merged_Walk_finish_kind_'+k;(under?root:scene).add(mesh);
   const piece={mesh,kind:k,a,z,material,shown:true,
    hide(){g.clearGroups();mesh.visible=false;piece.shown=false;},show(){g.clearGroups();g.addGroup(a,z-a,0);mesh.visible=true;piece.shown=true;},
    tris(){const out=[];for(let i=a;i<z;i+=3)if(!restart||![0,1,2].some(j=>index.getX(i+j)===65535))out.push([0,1,2].map(j=>new T.Vector3().fromBufferAttribute(position,index.getX(i+j)).applyMatrix4(mesh.matrixWorld)));return out;}};
   pieces.push(piece);
  });
 });
 scene.updateMatrixWorld(true);
 return {root,pieces};
}
// A merged draw of `boxes` clusters of 1,024 triangles (one block each), each in its box [cx, cy, cz, sx, sy, sz].
function clusters(boxes){
 const pos=[];
 for(const [cx,cy,cz,sx,sy,sz] of boxes)for(let i=0;i<1024*3;i++)pos.push(cx+(rand()*2-1)*sx,cy+(rand()*2-1)*sy,cz+(rand()*2-1)*sz);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setIndex(new T.Uint32BufferAttribute(Uint32Array.from({length:pos.length/3},(_,i)=>i),1));
 return {g,tree:mergedDrawTree(g),boxes};
}
let F=1;
const camera=new T.PerspectiveCamera(60,1,.1,500);
// The flags for this draw once the masks have answered for this eye (asked, then read again on a later frame).
async function flagsFor(occ,target,world,at){
 occ.blockMask(target.g,target.tree,world,at,++F);await wait();
 return occ.blockMask(target.g,target.tree,world,at,++F);
}
const blocks=(flags,target)=>target.boxes.map((_,c)=>flags?flags[target.tree.leaves*target.tree.stride/3072+c]:null);
const I=new T.Matrix4().elements;

// Segment e -> q meets triangle abc at s in (0, 1) (Moller-Trumbore), or -1.
function meet(e,q,[a,b,c]){
 const dx=q.x-e.x,dy=q.y-e.y,dz=q.z-e.z,e1x=b.x-a.x,e1y=b.y-a.y,e1z=b.z-a.z,e2x=c.x-a.x,e2y=c.y-a.y,e2z=c.z-a.z;
 const px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz;if(Math.abs(det)<1e-12)return -1;
 const tx=e.x-a.x,ty=e.y-a.y,tz=e.z-a.z,u=(tx*px+ty*py+tz*pz)/det;if(u<-1e-9||u>1+1e-9)return -1;
 const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,v=(dx*qx+dy*qy+dz*qz)/det;if(v<-1e-9||u+v>1+1e-9)return -1;
 return (e2x*qx+e2y*qy+e2z*qz)/det;
}
// Every ray from the eye box round `at` (corners, centre, random eyes) to the hidden block's box corners and to its
// triangles' corners meets a shown blocker facing that eye at least .3 m from the eye and before the point.
function checkHidden(target,c,world,at,pieces,label){
 const m=new T.Matrix4().fromArray(world),g=target.g,p=g.attributes.position,points=[],box=new T.Box3();
 for(let i=c*3072;i<(c+1)*3072;i++){const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m);box.expandByPoint(v);if(i%40<3)points.push(v);}
 for(let k=0;k<8;k++)points.push(new T.Vector3(k&1?box.max.x:box.min.x,k&2?box.max.y:box.min.y,k&4?box.max.z:box.min.z));
 const eyes=[new T.Vector3(...at)];
 for(let k=0;k<8;k++)eyes.push(new T.Vector3(at[0]+(k&1?HALF:-HALF),at[1]+(k&2?HALF:-HALF),at[2]+(k&4?HALF:-HALF)));
 for(let k=0;k<3;k++)eyes.push(new T.Vector3(at[0]+(rand()*2-1)*HALF,at[1]+(rand()*2-1)*HALF,at[2]+(rand()*2-1)*HALF));
 const walls=[];
 for(const piece of pieces)if(piece.shown)for(const t of piece.tris()){
  const n=new T.Vector3().subVectors(t[1],t[0]).cross(new T.Vector3().subVectors(t[2],t[0]));walls.push({t,n,side:piece.material.side});}
 for(const e of eyes){
  const facing=walls.filter(w=>{const f=w.n.dot(new T.Vector3().subVectors(e,w.t[0]));return w.side===T.DoubleSide||(w.side===T.FrontSide?f>0:f<0);});
  for(const q of points){
   const len=e.distanceTo(q);
   assert.ok(facing.some(w=>{const s=meet(e,q,w.t);return s>0&&s<1&&s*len>=.3&&(1-s)*len>1e-3;}),`${label}: a ray from ${e.toArray()} to ${q.toArray()} reaches block ${c}`);
  }
 }
}
function checkTree(flags){
 const n=flags.length/2;
 for(let node=n-1;node>0;node--){const x=flags[node*2],y=flags[node*2+1];assert.equal(flags[node],x===y&&x!==2?x:2,'a node is 1 or 0 where its children agree, 2 where they differ');}
}
// A world: band kinds (lists of triangle lists), an eye, a merged draw of clusters; its masks once answered.
async function world(kinds,boxes,at,{under=true,matrix=I}={}){
 const scene=new T.Scene(),{pieces,root}=bands(scene,kinds,{under});
 camera.position.set(...at);camera.updateMatrixWorld(true);
 const occ=createFloorOcclusion(scene,camera,{masks:true});await wait();
 const target=clusters(boxes);
 return {scene,root,pieces,occ,target,at,matrix,flags:async(a=at,w=matrix)=>{camera.position.set(...a);camera.updateMatrixWorld(true);return flagsFor(occ,target,w,a);}};
}

try{
// ---- One floor of two triangles, the eye 2 m above it.
{
 const w=await world([{lists:[floor(0,-10,-10,10,10)]}],[[0,-3,0,1,1,1],[4,-3,4,1,1,1],[30,-3,0,1,1,1],[0,0,0,1,1,1],[0,5,0,1,1,1]],[0,2,0]);
 assert.ok(w.occ?.blockMask,'masks made');
 const f=await w.flags();assert.ok(f,'answered');
 assert.deepEqual(blocks(f,w.target),[1,1,0,0,0],'under the floor hidden; past its edge, across its plane or above the eye not');
 checkTree(f);for(const c of [0,1])checkHidden(w.target,c,I,w.at,w.pieces,'one floor');
 assert.equal(f[1],2,'the root opens');assert.equal(f[f.length/2+7],1,'blocks with no triangles are hidden');
 pass('a floor of two triangles hides the blocks under it, not those past its edge, across its plane or above the eye');
}
// ---- Regions fuse only across exactly shared edges, one triangle on each side.
{
 // A grid of 5 m quads with one missing: a footprint over the hole is not hidden, one across the grid's edges is.
 const grid=[];for(let x=-10;x<10;x+=5)for(let z=-10;z<10;z+=5)if(!(x===0&&z===0))grid.push(...floor(0,x,z,x+5,z+5,true,(x+z)/5&1));
 const w=await world([{lists:[grid]}],[[2.5,-3,2.5,.5,.5,.5],[-5,-3,-5,1,1,1]],[2.5,2,2.5]);
 assert.equal(blocks(await w.flags(),w.target)[0],0,'under the hole: open');
 assert.equal(blocks(await w.flags([-5,2,-5]),w.target)[1],1,'across the four quads round a grid vertex: hidden');
 checkHidden(w.target,1,I,[-5,2,-5],w.pieces,'grid');
 // A T-junction: the left quad's edge x = 0 meets two quads on the right with a vertex at its middle. Across it: open.
 const tee=[...floor(0,-10,-10,0,10),...floor(0,0,-10,10,0),...floor(0,0,0,10,10)];
 const w2=await world([{lists:[tee]}],[[0,-3,5,.5,.5,.5],[-5,-3,5,.5,.5,.5]],[0,2,5]);
 assert.equal(blocks(await w2.flags(),w2.target)[0],0,'across the long edge of a T-junction, away from its vertex: open');
 assert.equal(blocks(await w2.flags([-5,2,5]),w2.target)[1],1,'inside the left quad: hidden');
 // A pinch: two triangles meeting at one vertex.
 const pinch=[[[-10,0,-10],[-10,0,0],[0,0,0]],[[0,0,0],[10,0,10],[10,0,0]]];
 const w3=await world([{lists:[pinch]}],[[0,-3,0,.3,.3,.3]],[0,2,0]);
 assert.deepEqual(blocks(await w3.flags(),w3.target),[0],'round a pinch vertex: open');
 // A duplicate triangle: three on the diagonal, which is then no shared edge.
 const sq=floor(0,-10,-10,10,10);
 const w4=await world([{lists:[[...sq,sq[0]]]}],[[0,-3,0,.5,.5,.5],[6,-3,-6,.5,.5,.5]],[0,2,0]);
 const f4=await w4.flags();
 assert.equal(blocks(f4,w4.target)[0],0,'across a duplicated diagonal: open');
 assert.equal(blocks(await w4.flags([6,2,-6]),w4.target)[1],1,'inside one triangle away from it: hidden');
 // Two kinds (other arrays and material) never fuse, even edge to edge.
 const w5=await world([{lists:[floor(0,-10,-10,0,10)]},{lists:[floor(0,0,-10,10,10)]}],[[0,-3,0,.5,.5,.5]],[0,2,0]);
 assert.deepEqual(blocks(await w5.flags(),w5.target),[0],'two kinds edge to edge: open');
 pass('regions fuse only across edges two triangles share exactly from opposite sides: holes, T-junctions, pinches, duplicates and other kinds stay open');
}
// ---- A kind's pieces fuse; a hidden band stops blocking at once.
{
 const w=await world([{lists:[floor(0,-10,-10,0,10),floor(0,0,-10,10,10)]}],[[0,-3,0,.5,.5,.5],[-5,-3,0,.5,.5,.5]],[0,2,0]);
 assert.equal(blocks(await w.flags(),w.target)[0],1,'two pieces of one kind fuse across their shared edge');
 w.pieces[1].hide();
 assert.equal(w.occ.blockMask(w.target.g,w.target.tree,I,w.at,++F),null,'a band hidden: no answer from before it is used');
 await wait();assert.equal(blocks(w.occ.blockMask(w.target.g,w.target.tree,I,w.at,++F),w.target)[0],0,'the edge left is open');
 assert.equal(blocks(await w.flags([-5,2,0]),w.target)[1],1,'the shown piece alone still hides');
 checkHidden(w.target,1,I,[-5,2,0],w.pieces,'one piece');
 w.pieces[1].show();assert.equal(w.occ.blockMask(w.target.g,w.target.tree,I,[0,2,0],++F),null,'shown again: asked again');
 await wait();assert.equal(blocks(w.occ.blockMask(w.target.g,w.target.tree,I,[0,2,0],++F),w.target)[0],1,'and fused again');
 pass('a kind\'s pieces fuse across their shared edges, and a band hidden or shown again makes every answer before it unusable');
}
// ---- Facing, the near plane and the box's side of the plane.
{
 const under=[[0,-3,0,.5,.5,.5]];
 const down=await world([{lists:[floor(0,-10,-10,10,10,false)]}],under,[0,2,0]);
 assert.deepEqual(blocks(await down.flags(),down.target),[0],'a floor facing away (culled) does not block');
 const back=await world([{lists:[floor(0,-10,-10,10,10,false)],material:new T.MeshStandardMaterial({side:T.BackSide})}],under,[0,2,0]);
 assert.deepEqual(blocks(await back.flags(),back.target),[1],'its back side drawn: blocks');
 const both=await world([{lists:[floor(0,-10,-10,10,10,false)],material:new T.MeshStandardMaterial({side:T.DoubleSide})}],under,[0,2,0]);
 assert.deepEqual(blocks(await both.flags(),both.target),[1],'double sided: blocks');
 const ceiling=await world([{lists:[floor(4,-10,-10,10,10,false)]}],[[0,7,0,.5,.5,.5],[0,-3,0,.5,.5,.5]],[0,2,0]);
 assert.deepEqual(blocks(await ceiling.flags(),ceiling.target),[1,0],'a ceiling facing down hides what is above it');
 checkHidden(ceiling.target,0,I,[0,2,0],ceiling.pieces,'ceiling');
 const near=await world([{lists:[floor(0,-10,-10,10,10)]}],under,[0,.8,0]);
 assert.deepEqual(blocks(await near.flags(),near.target),[0],'an eye box nearer the plane than .6 m: open');
 const thin=await world([{lists:[floor(0,-10,-10,10,10)]}],[[0,-.55,0,.5,.5,.5]],[0,2,0]);
 assert.deepEqual(blocks(await thin.flags(),thin.target),[0],'a box within 8 cm of the plane: open');
 pass('only blockers that face the eye box, .6 m or more from it and 8 cm or more before the box');
}
// ---- What a blocker must be while it blocks: opaque, depth written, shown, in the camera's layers, a band merge.
{
 const cases=[
  ['transparent',w=>{w.pieces[0].material.transparent=true;}],
  ['polygon offset',w=>{w.pieces[0].material.polygonOffset=true;}],
  ['no depth write',w=>{w.pieces[0].material.depthWrite=false;}],
  ['side changed',w=>{w.pieces[0].material.side=T.DoubleSide;}],
  ['root hidden',w=>{w.root.visible=false;}],
  ['other layer',w=>{w.pieces[0].mesh.layers.set(3);}],
  ['moved',w=>{w.pieces[0].mesh.position.y=.5;w.pieces[0].mesh.updateMatrixWorld(true);}],
  ['geometry swapped',w=>{w.pieces[0].mesh.geometry=w.pieces[0].mesh.geometry.clone();}],
  ['positions changed',w=>{w.pieces[0].mesh.geometry.attributes.position.needsUpdate=true;}],
  ['draw range emptied',w=>{w.pieces[0].mesh.geometry.setDrawRange(0,0);}],
  ['draw range off a triangle boundary',w=>{w.pieces[0].mesh.geometry.setDrawRange(1,Infinity);}],
 ];
 for(const [label,change] of cases){
  const w=await world([{lists:[floor(0,-10,-10,10,10)]}],[[0,-3,0,.5,.5,.5]],[0,2,0]);
  assert.deepEqual(blocks(await w.flags(),w.target),[1],label+': hidden before');
  change(w);
  assert.equal(w.occ.blockMask(w.target.g,w.target.tree,I,w.at,++F),null,label+': unusable at once');
  await wait();assert.notEqual(blocks(w.occ.blockMask(w.target.g,w.target.tree,I,w.at,++F),w.target)[0],1,label+': no longer blocks');
 }
 const loose=await world([{lists:[floor(0,-10,-10,10,10)]}],[[0,-3,0,.5,.5,.5]],[0,2,0],{under:false});
 assert.equal(loose.occ.blockMask,null,'a floor outside the band merges: no masks at all');
 // A 16-bit index holding 65,535 (a primitive restart, not a corner): that kind blocks nothing; the other still does.
 const restart=await world([{lists:[floor(0,-10,-10,10,10)],restart:true},{lists:[floor(-4,-10,-10,10,10)]}],[[0,-2,0,.5,.5,.5],[0,-6,0,.5,.5,.5]],[0,2,0]);
 assert.deepEqual(blocks(await restart.flags(),restart.target),[0,1],'a kind with a primitive restart in its index blocks nothing');
 assert.ok(!restart.occ.anchors.has(restart.pieces[0].mesh)&&restart.occ.anchors.has(restart.pieces[1].mesh),'nor for the whole-draw proofs');
 // The restart in another piece's slice: a range drawn across it would assemble other triangles, so the kind blocks nothing.
 const before=await world([{lists:[floor(0,40,40,50,50),floor(0,-10,-10,10,10)],restart:true,restartAt:2},{lists:[floor(-30,-1,-1,1,1)]}],[[0,-3,0,.5,.5,.5]],[0,2,0]);
 assert.notEqual(blocks(await before.flags(),before.target)[0],1,'a restart before the slice of the piece: not hidden');
 // A draw range from index 1 makes WebGL 2 assemble [1,2,3], [4,5,...]: the triangle at [3,4,5] is not drawn, so a block
 // inside it alone (x > z here) is no longer hidden.
 const off=await world([{lists:[floor(0,-10,-10,10,10)]}],[[5,-3,-5,.5,.5,.5]],[5,2,-5]);
 assert.deepEqual(blocks(await off.flags(),off.target),[1],'inside the second triangle: hidden');
 off.pieces[0].mesh.geometry.setDrawRange(1,Infinity);
 assert.notEqual(blocks(await off.flags(),off.target)[0],1,'drawn from index 1: not hidden');
 // Every blocker hidden from the start: nothing is asked.
 const none=await world([{lists:[floor(0,-10,-10,10,10)]}],[[0,-3,0,.5,.5,.5]],[0,2,0]);
 for(const piece of none.pieces)piece.hide();
 for(let k=0;k<5;k++){assert.equal(none.occ.blockMask(none.target.g,none.target.tree,I,none.at,++F),null);await wait();}
 assert.equal(none.occ.maskStats.asked,0,'no blocker shown: never asked');
 pass('a blocker counts only while it is shown, opaque with its depth written, in the camera\'s layers, unchanged, a band merge, drawn from a triangle boundary and without a primitive restart');
}
// ---- The eye box, the world matrix and the view.
{
 const w=await world([{lists:[floor(0,-20,-20,20,20)]}],[[0,-3,0,.5,.5,.5]],[0,2,0]);
 const f=await w.flags();assert.deepEqual(blocks(f,w.target),[1]);
 const asked=w.occ.maskStats.asked;
 assert.equal(w.occ.blockMask(w.target.g,w.target.tree,I,[.1,2,0],++F),f,'inside half the box: the same answer, not asked again');
 assert.equal(w.occ.maskStats.asked,asked);
 assert.equal(w.occ.blockMask(w.target.g,w.target.tree,I,[.2,2,0],++F),f,'past half way: still used...');
 assert.equal(w.occ.maskStats.asked,asked+1,'...and a box round the new eye asked for');
 await wait();
 assert.equal(w.occ.blockMask(w.target.g,w.target.tree,I,[.6,2,0],++F),null,'outside every box answered: none');
 await wait();
 const moved=new T.Matrix4().makeTranslation(0,-1,0).elements;
 assert.equal(w.occ.blockMask(w.target.g,w.target.tree,moved,[0,2,0],++F),null,'another world matrix: none until answered');
 await wait();assert.deepEqual(blocks(w.occ.blockMask(w.target.g,w.target.tree,moved,[0,2,0],++F),w.target),[1]);
 const turned=new T.Matrix4().makeRotationY(Math.PI/2).setPosition(10,0,0);
 assert.deepEqual(blocks(await w.flags([0,2,0],turned.elements),w.target),[1],'a turned and moved draw');
 checkHidden(w.target,0,turned.elements,[0,2,0],w.pieces,'turned');
 const skew=[...I];skew[3]=.01;assert.equal(w.occ.blockMask(w.target.g,w.target.tree,skew,[0,2,0],++F),null,'not affine: none');
 camera.setViewOffset(100,100,0,0,50,50);assert.equal(w.occ.blockMask(w.target.g,w.target.tree,I,[0,2,0],++F),null,'a view offset: none');
 camera.clearViewOffset();
 camera.near=.4;camera.updateProjectionMatrix();
 assert.equal(w.occ.blockMask(w.target.g,w.target.tree,I,[0,2,0],++F),null,'a near plane reaching past .3 m: none');
 camera.near=.1;camera.updateProjectionMatrix();
 const small=clusters([[0,-3,0,.5,.5,.5]]);small.tree={...small.tree,leaves:8};
 assert.equal(w.occ.blockMask(small.g,small.tree,I,[0,2,0],++F),null,'a tree with fewer than one block: none');
 // Four world matrices drawing one tree, the same order every frame: each gets its answer.
 const shifts=[0,2,-2,4].map(x=>new T.Matrix4().makeTranslation(x,0,0).elements);
 for(let k=0;k<3;k++){for(const e of shifts)w.occ.blockMask(w.target.g,w.target.tree,e,[0,2,0],++F);await wait();}
 for(const e of shifts)assert.deepEqual(blocks(w.occ.blockMask(w.target.g,w.target.tree,e,[0,2,0],++F),w.target),[1],'every world matrix answered');
 // Thirteen: eight keep their answers frame after frame, the rest go without (none take each other's places).
 const nine=[-8,-6,-4,6,8,10,12,14,16].map(x=>new T.Matrix4().makeTranslation(x*.1,0,0).elements);
 let hits=0;for(let k=0;k<6;k++){F++;for(const e of [...shifts,...nine]){const f=w.occ.blockMask(w.target.g,w.target.tree,e,[0,2,0],F);if(k>=3&&f)hits++;}await wait();}
 assert.equal(hits,3*8,'thirteen world matrices: eight answered every frame');
 // Two geometries drawing one tree: disposing the first lets the tree go; the second registers it again.
 const other=w.target.g.clone(),answered=w.occ.maskStats.answered;
 assert.ok(w.occ.blockMask(other,w.target.tree,I,[0,2,0],++F));
 w.target.g.dispose();await wait();
 assert.equal(w.occ.maskStats.answered,answered+1,'the tree let go in a message of its own');
 assert.equal(w.occ.blockMask(other,w.target.tree,I,[0,2,0],++F),null,'answers made before it are gone');await wait();
 assert.deepEqual(blocks(w.occ.blockMask(other,w.target.tree,I,[0,2,0],++F),w.target),[1],'the other geometry asks again and is answered');
 pass('an answer holds for its eye box, world matrix and scope only; a new box is asked for past half way; other views get none; every world matrix and a tree\'s other geometry are answered');
}
// ---- Fuzz: two decks of 4 m quads with holes, T-junctions and hidden bands, random eyes and blocks.
{
 let hidden=0,open=0;
 for(let run=0;run<40;run++){
  const kinds=[];
  for(const [y,facing] of [[0,true],[4,false]]){
   // Now and then a deck facing away from the eye (culled where one-sided).
   const lists=[[],[],[]],up=rand()<.15?!facing:facing;
   for(let x=-12;x<12;x+=4)for(let z=-12;z<12;z+=4){
    const r=rand(),l=lists[Math.floor((x+12)/8)];
    if(r<.08)continue;
    if(r<.22){l.push(...floor(y,x,z,x+2,z+4,up),...floor(y,x+2,z,x+4,z+4,up));continue;}
    l.push(...floor(y,x,z,x+4,z+4,up,rand()<.5?1:0));
   }
   const side=rand()<.2?T.DoubleSide:T.FrontSide;
   kinds.push({lists:lists.filter(l=>l.length),material:new T.MeshStandardMaterial({side})});
  }
  const boxes=[];for(let c=0;c<16;c++)boxes.push([(rand()*2-1)*20,rand()<.5?-1-rand()*5:5+rand()*5,(rand()*2-1)*20,.2+rand()*1.8,.1+rand()*.5,.2+rand()*1.8]);
  const at=[(rand()*2-1)*6,1.2+rand()*1.6,(rand()*2-1)*6];
  const matrix=rand()<.5?I:new T.Matrix4().makeRotationY(Math.PI/2*Math.floor(rand()*4)).setPosition(rand()*2-1,0,rand()*2-1).elements;
  const w=await world(kinds,boxes,at,{matrix});
  for(const p of w.pieces)if(rand()<.2)p.hide();
  const f=await w.flags();assert.ok(f,'answered');checkTree(f);
  blocks(f,w.target).forEach((x,c)=>{if(x===1){hidden++;checkHidden(w.target,c,matrix,at,w.pieces,'fuzz '+run);}else open++;});
 }
 assert.ok(hidden>40&&open>40,`both outcomes are common enough to mean something (${hidden} hidden, ${open} open)`);
 pass(`fuzz: every ray from the eye box to each of ${hidden} hidden blocks meets a shown blocker facing it first (${open} open)`);
}
// ---- view-clip: a hidden block is left out like one outside the view, nothing else changes.
{
 const log=[];let bound=null;
 const attributes={antialias:true};
 const gl={UNSIGNED_INT:5125,UNSIGNED_SHORT:5123,UNSIGNED_BYTE:5121,TRIANGLES:4,ELEMENT_ARRAY_BUFFER:34963,BUFFER_SIZE:34660,getBufferParameter:()=>bound?bound.count*4:0,getContextAttributes:()=>attributes};
 const multi={multiDrawElementsWEBGL:(mode,counts,co,type,offsets,oo,n)=>{const last=log.at(-1);for(let i=0;i<n;i++)last.push(offsets[oo+i]/4,offsets[oo+i]/4+counts[co+i]);}};
 const r={info:{render:{frame:1,triangles:0,calls:0}},xr:{isPresenting:false},shadowMap:{enabled:false},getRenderTarget:()=>null,getContext:()=>gl,extensions:{get:k=>k==='WEBGL_multi_draw'?multi:null,has:k=>k==='WEBGL_multi_draw'},
  capabilities:{logarithmicDepthBuffer:false},clippingPlanes:[]};
 r.renderBufferDirect=function(cam,world,g,m,o,group){bound={count:g.index.count};const a=Math.max(g.drawRange.start,group?group.start:0),z=Math.min(g.index.count,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);if(z>a){log.push([a,z]);r.info.render.calls++;}};
 const scene=new T.Scene(),facade=new T.Group();scene.add(facade);
 const boxes=[];for(let c=0;c<32;c++)boxes.push([(c%8)*3-10,(c>>3)*3-4,-20,1,1,1]);
 const target=clusters(boxes),mesh=new T.Mesh(target.g,new T.MeshBasicMaterial());facade.add(mesh);scene.updateMatrixWorld(true);
 const cam=new T.PerspectiveCamera(70,1,.1,500);cam.position.set(0,0,0);cam.updateMatrixWorld(true);
 const clip=createViewClip(r,scene,cam,{roots:[facade]});assert.ok(clip,'made');
 // Hidden blocks in runs of two or more: view-clip draws a hole of fewer than 2,048 triangles through.
 const n=32,flags=new Uint8Array(2*n),hide=[3,4,5,16,17,30,31];for(const c of hide)flags[n+c]=1;
 for(let node=n-1;node>0;node--){const x=flags[node*2],y=flags[node*2+1];flags[node]=x===y&&x!==2?x:2;}
 const asks=[];let give=flags;
 clip.occlusion={blockMask:(g,tree,e,at,frame)=>{asks.push([...at]);return give;}};
 const draw=(material=mesh.material,inside=()=>{})=>{r.info.render.frame++;scene.onBeforeRender(r,scene,cam,null);inside();log.length=0;r.renderBufferDirect(cam,scene,target.g,material,mesh,null);scene.onAfterRender(r,scene,cam);return log.flat();};
 const drawnBlock=(ranges,c)=>{for(let i=0;i<ranges.length;i+=2)if(ranges[i]<(c+1)*3072&&ranges[i+1]>c*3072)return true;return false;};
 clip.occluding=false;draw();const before=draw();assert.equal(asks.length,0,'off: never asked'); // the first draw is whole (its index width)
 clip.occluding=true;const after=draw();
 assert.ok(asks.length===1&&asks[0].every((x,i)=>Math.abs(x-cam.position.getComponent(i))<1e-6),'asked with the view\'s own eye');
 for(let c=0;c<32;c++){
  if(hide.includes(c))assert.ok(!drawnBlock(after,c),`hidden block ${c} is left out (${after.map(x=>x/3072)})`);
  else assert.equal(drawnBlock(after,c),drawnBlock(before,c),'any other block as before');
 }
 for(let i=0;i<after.length;i+=2){assert.ok(after[i]%3===0&&after[i+1]%3===0);if(i)assert.ok(after[i]>=after[i-1],'in order');}
 assert.equal(clip.stats.masked,1);assert.equal(clip.stats.hidden,hide.length*1024,'counted');
 assert.equal(target.tree.leaves*target.tree.stride/3072,n);for(let c=0;c<32;c++)assert.ok(drawnBlock(before,c),'all in view');
 give=null;assert.deepEqual(draw(),before,'no mask: as before');
 give=flags.slice();give[n+3]=0;give[n+30]=0;for(let node=n-1;node>0;node--){const x=give[node*2],y=give[node*2+1];give[node]=x===y&&x!==2?x:2;}
 const again=draw();assert.ok(drawnBlock(again,3)&&drawnBlock(again,30)&&!drawnBlock(again,4),'a new mask cuts again');
 const k=asks.length;
 for(const [label,m] of [['depth test off',new T.MeshBasicMaterial({depthTest:false})],['pulled towards the eye',new T.MeshBasicMaterial({polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})],['another depth test',new T.MeshBasicMaterial({depthFunc:T.GreaterEqualDepth})]]){
  assert.deepEqual(draw(m),before,label+': as before');assert.equal(asks.length,k,label+': never asked');
 }
 const pushed=draw(new T.MeshBasicMaterial({polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
 assert.ok(!drawnBlock(pushed,4)&&asks.length===k+1,'pushed away from the eye: masked');
 // Logarithmic depth writes one depth for all of a fragment's samples: no masks with multisampling, masks without.
 r.capabilities.logarithmicDepthBuffer=true;
 assert.ok(drawnBlock(draw(),4)&&asks.length===k+1,'log depth, multisampled: as before, never asked');
 attributes.antialias=false;assert.ok(!drawnBlock(draw(),4)&&asks.length===k+2,'log depth, one sample: masked');
 r.capabilities.logarithmicDepthBuffer=false;attributes.antialias=true;
 r.clippingPlanes=[new T.Plane(new T.Vector3(0,-1,0),0)];
 assert.ok(drawnBlock(draw(),4)&&asks.length===k+2,'renderer-wide clipping planes: as before, never asked');
 r.clippingPlanes=[];
 cam.projectionMatrix.elements[0]*=-1;
 assert.ok(drawnBlock(draw(),4)&&asks.length===k+2,'a mirrored view: as before, never asked');
 cam.updateProjectionMatrix();
 const p=cam.projectionMatrix.elements;p[1]=2*p[5];p[4]=2*p[0];
 assert.ok(drawnBlock(draw(),4)&&asks.length===k+2,'mirrored by off-diagonal terms: as before, never asked');
 cam.updateProjectionMatrix();p[3]=.1;
 assert.ok(drawnBlock(draw(),4)&&asks.length===k+2,'a projection of another form: as before, never asked');
 cam.updateProjectionMatrix();
 // A main pass inside the main pass: the outer one goes without masks from then on.
 assert.ok(drawnBlock(draw(mesh.material,()=>{r.info.render.frame++;scene.onBeforeRender(r,scene,cam,null);scene.onAfterRender(r,scene,cam);}),4)&&asks.length===k+2,'after a nested pass: as before, never asked');
 // Clipping planes when the pass began, cleared before the draw: none for the pass.
 r.clippingPlanes=[new T.Plane(new T.Vector3(0,-1,0),0)];
 assert.ok(drawnBlock(draw(mesh.material,()=>{r.clippingPlanes=[];}),4)&&asks.length===k+2,'clipping planes cleared within the pass: as before, never asked');
 assert.ok(!drawnBlock(draw(),4)&&asks.length===k+3,'masked again');
 pass('view-clip leaves the hidden blocks out and nothing else, asks with the eye of the view, cuts again on a new mask, and asks nothing for draws that are not depth tested as usual, for log depth with multisampling, under renderer-wide clipping planes (latched for the pass), in a mirrored or unusual projection, or after a nested pass');
}
}finally{if(originalWorker)globalThis.Worker=originalWorker;else delete globalThis.Worker;}
console.log(`check-wall-occlusion: ${passed} passed`);
