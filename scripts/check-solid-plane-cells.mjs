import assert from 'node:assert/strict';
import * as T from 'three';
import {solidPlaneIndex,planeField} from '../src/v2/solid-plane-index.js';
import {cellPlaneWorker} from '../src/v2/solid-plane-worker.js';
import {sweepPlanes,packPlaneFaces} from '../src/v2/plane-sweep.js';
import {compileContours,contourCovers,packContours} from '../src/v2/plane-contours.js';
import {submittedOccluders} from '../src/v2/submitted-occluders.js';
import {memberPieces,piecesUnchanged} from '../src/v2/member-pieces.js';
import {prepareFinishPackets} from '../src/v2/finish-draw-geometry.js';
import {nativeFinishFamily} from '../src/v2/native-finish-family.js';
const face=(l,h,i=0)=>({n:2,d:-4,u:0,v:1,l,h,b:-3,t:3,sign:1,i,count:6}),index=(faces,range=[[0,99]])=>solidPlaneIndex([[faces,range,T.FrontSide]]);
const box=(lo,hi)=>new T.Box3(new T.Vector3(...lo),new T.Vector3(...hi));
const target=box([-.3,-.3,-12],[.3,.3,-10]),field=planeField(),E=[0,0,0],F=[0,0,-1];
const both=[face(-3,0),face(0,3,6)],slit=[face(-3,-.001),face(0,3,6)];
for(const [faces,range,answer] of [[both,undefined,true],[slit,undefined,false],[both,[[0,6]],false]]){
 const s=index(faces,range);field.begin(s,E,F,.06,500);assert.equal(field.hides(target),answer);
 const result=[],self={postMessage:m=>result.push(...m.answers)};cellPlaneWorker(self);
 self.onmessage({data:{index:s,eye:[-.2,-.2,-.2,.2,.2,.2],epoch:1}});
 self.onmessage({data:{epoch:1,jobs:[[3,[-.3,-.3,-12,.3,.3,-10]]]}});
 assert.equal(!!result[0][1],answer);
 if(answer){const patch=result[0][1];for(let i=1;i<=900;i++){
  const eye=[0,1,2].map(j=>-.2+.4*(.5+.5*Math.sin(i*17.442+j*123)));
  const t=[-.3+.6*(i%53)/52,-.3+.6*(i%37)/36,-12+2*(i%29)/28];
  const q=(-4-eye[2])/(t[2]-eye[2]);for(let j=0;j<3;j++){const hit=eye[j]+q*(t[j]-eye[j]);assert(hit>=patch[j]-1e-12&&hit<=patch[3+j]+1e-12);}
 }}
}
field.begin(index(both),E,[0,0,1],.06,500);assert(!field.hides(target));
field.begin(index(both),E,F,5,500);assert(!field.hides(target));
const geom=new T.BufferGeometry(),verts=[];for(const x of [-5,5])verts.push(x,0,0,x+1,0,0,x,1,0);
geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));geom.setIndex([0,1,2,3,4,5]);
const mat=new T.MeshBasicMaterial(),mesh=new T.Mesh(geom,mat),sub=memberPieces(mesh);assert(sub&&sub.boxes.length===2);assert(piecesUnchanged(mesh,sub));geom.index.needsUpdate=true;assert(!piecesUnchanged(mesh,sub));
const cloud=new T.Scene(),band=new T.Group();band.name='Walk_band_test';cloud.add(band);
const sparse=geom.clone();sparse.setAttribute('position',new T.Float32BufferAttribute([...verts,...Array(180).fill(300)],3));
sparse.setIndex([3,2,1,0xffff,5,0]);const a=new T.Mesh(sparse,mat),b=new T.Mesh(sparse.clone(),mat);band.visible=false;band.add(a,b);b.position.x=2;cloud.updateMatrixWorld(true);
const prepared=prepareFinishPackets(new Map(),cloud,{broad:true,crossDeck:true}),r=prepared.records.get(a);
assert(r&&prepared.records.get(b).set===r.set);const packet=r.set.packet,ix=packet.index.array;
for(let j=0;j<sparse.index.count;j++){const old=sparse.index.getX(j),n=ix[r.off+j];if(old===65535){assert.equal(n,65535);continue;}assert.deepEqual([...packet.attributes.position.array.slice(n*3,n*3+3)],[...sparse.attributes.position.array.slice(old*3,old*3+3)]);}
const family=nativeFinishFamily({}),first=family.material(mat);mat.opacity=.4;mat.depthWrite=false;assert.equal(family.material(mat),first);assert.equal(first.opacity,.4);assert.equal(first.depthWrite,false);
const prove=rr=>{let answers;const w={postMessage:q=>answers=q.answers};cellPlaneWorker(w,sweepPlanes);
 w.onmessage({data:{index:{packed:packPlaneFaces([[rr,[[0,12000]],T.FrontSide]])},eye:[-.02,-.02,-.02,.02,.02,.02],epoch:1}});
 w.onmessage({data:{jobs:[[1,[-2,-.3,-12,2,.3,-11]]],epoch:1}});return answers[0][1];};
assert(prove([face(-3,.12),{...face(-.15,3,6),d:-5}]));
assert(!prove([face(-3,-.00005),{...face(.00005,3,6),d:-5}]));
const randomFaces=Array.from({length:170},(_,i)=>({...face(Math.sin(i)*7,Math.sin(i)*7+.35+i%3,i*6),b:Math.cos(i)*5,t:Math.cos(i)*5+.15+i%4}));
const [p0]=sweepPlanes(packPlaneFaces([[randomFaces,[[0,12000]],T.FrontSide]]));
for(let i=0;i<9000;i++){const x=Math.sin(i*2.03)*11,y=Math.cos(i*1.331)*10,k=p0.edges.findIndex((e,j,a)=>x>=e&&x<a[j+1]),s=p0.strips[k]||[];
 assert.equal(s.some((v,j)=>j%2===0&&y>=v&&y<s[j+1]),randomFaces.some(r=>x>=r.l&&x<r.h&&y>=r.b&&y<r.t));}
const mt=new T.Mesh(geom.clone(),mat),ms=memberPieces(mt);mt.geometry.morphAttributes.position=[mt.geometry.attributes.position];assert(!piecesUnchanged(mt,ms));
const hull=(rows)=>compileContours(packContours([[rows,[[0,20000]],T.DoubleSide]]))[0],tri=(xyz,i)=>({...face(-.1,.1,i),original2D:xyz,count:3});
const joined=hull([tri([-3,-3,3,-3,3,3],0),tri([-3,-3,-3,3,3,3],3)]);
assert(contourCovers(joined,-2,2,-2,2));assert(!contourCovers(joined,-3.001,1,-2,2));
const ring=hull([face(-3,-.001),face(.001,3,6),{...face(-1,1,12),b:-3,t:-.02},{...face(-1,1,18),b:.02,t:3}]);
assert(!contourCovers(ring,-2,2,-1,1));assert(contourCovers(ring,-2,-1.2,-2,2));
const wpc=new T.PerspectiveCamera(50,1,.1,200);wpc.updateMatrixWorld();
const solid=new T.Mesh(new T.PlaneGeometry(14,14),new T.MeshBasicMaterial());solid.position.z=-3;solid.updateMatrixWorld(true);const submitted=submittedOccluders();
submitted.begin(wpc.projectionMatrix,.1,200,[0,0,0]);submitted.add(solid,solid.geometry,solid.material,null);
assert(submitted.hides(box([-.05,.94,-7],[.05,1.04,-6.8])));submitted.begin(wpc.projectionMatrix,.1,200,[0,0,0]);assert(!submitted.hides(target));
solid.material.transparent=true;submitted.add(solid,solid.geometry,solid.material,null);assert(!submitted.hides(target));
console.log('Passed exact plane seams, facing, near clip, 900 moving rays, hidden deck geometry, primitive restart, mutation and live uniform tests.');
