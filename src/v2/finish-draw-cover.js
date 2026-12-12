import {guideSpatialLeaves} from './guide-spatial-leaves.js';
import {clipReceiver,splitCoverage} from './camera-clipped-bounds.js';
import {faceClusterTest} from './face-cluster-test.js';
import {liveRoomOptics} from './room-optics.js';
import {posedSkinBox} from './posed-skin-box.js';
import {instanceCoverTree} from './instance-cover-tree.js';
import {decorationBounds} from './decoration-bounds.js';
import {packAngledFaces} from './angled-cell-cover.js';
import {pieceVisibility} from './piece-visibility.js';
import {rigidReceiver} from './rigid-receiver.js';
import {spatialDraws} from './spatial-range-cover.js';
import {packContours} from './plane-contours.js';
import {submittedOccluders} from './submitted-occluders.js';
import {cellPlaneQueries} from './solid-plane-worker.js';
import {packPlaneFaces} from './plane-sweep.js';
import {solidPlaneIndex,planeField} from './solid-plane-index.js';
import {collectPlanes} from './plane-union.js';
import {indexedDrawBox} from './indexed-draw-box.js';
import {finishRangeTree} from './finish-range-tree.js';
import {deckTriangleTest} from './deck-triangle-test.js';
import {mergeSolidRectangles} from './deck-solid-rectangles.js';
import * as T from 'three';
import {upperDepthCells} from './upper-depth-cells.js';
import {faceCovers,insetFace} from './upper-solid-face.js';
import {rangeCovered} from './upper-range-cover.js';
import {retainedDrawTree} from './draw-bounds.js';
import {indexedBlocks} from './finish-draw-blocks.js';
import {geometryKept,positionsKept} from './shader-hooks.js';
// An opaque rectangle can cover another mesh only after its real triangles
// were submitted in THIS camera pass. No previous pose, collision proxy,
// room name or depth readback is used as evidence.
const id=new T.Matrix4(),plain=T.Object3D.prototype,blank=T.Material.prototype.onBeforeCompile;
const SIZE=16,key=(x,y,z)=>(x+1024)*4194304+(y+1024)*2048+z+1024;
const simpleDepth=m=>m.depthTest&&!m.polygonOffset&&!m.wireframe&&!m.stencilWrite&&!m.clippingPlanes?.length&&(m.depthFunc===T.LessEqualDepth||m.depthFunc===T.LessDepth);
const opaque=m=>simpleDepth(m)&&(m.blending===T.NormalBlending||m.blending===T.NoBlending)&&!m.transparent&&m.depthWrite&&m.colorWrite&&m.opacity===1&&!m.transmission&&!m.alphaTest&&!m.alphaHash&&!m.alphaToCoverage&&!m.alphaMap&&!m.displacementMap&&
 m.onBeforeRender===T.Material.prototype.onBeforeRender&&(m.isMeshBasicMaterial||m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial)&&
 (m.onBeforeCompile===blank||m.onBeforeCompile.solidPlateWitness===true);
// Two coplanar triangles must be precisely the two halves of an axis-aligned
// rectangle. Equal areas alone do not establish that they cover opposite halves.
export function faceRectangle(p,ix,i){
 const get=(j,k)=>p.array[ix[i+j]*3+k],q=[0,1,2,3,4,5];
 for(let n=0;n<3;n++){
  const d=get(0,n);if(!q.every(j=>get(j,n)===d))continue;
  const u=(n+1)%3,v=(n+2)%3,x=q.map(j=>get(j,u)),y=q.map(j=>get(j,v)),l=Math.min(...x),h=Math.max(...x),b=Math.min(...y),t=Math.max(...y);
  if(h-l<.20||t-b<.20||!q.every(j=>(x[j]===l||x[j]===h)&&(y[j]===b||y[j]===t)))return null;
  const ids=q.map(j=>(x[j]===h?1:0)+(y[j]===t?2:0)),a=new Set(ids.slice(0,3)),c=new Set(ids.slice(3)),common=[...a].filter(z=>c.has(z));
  const area=j=>(x[j+1]-x[j])*(y[j+2]-y[j])-(x[j+2]-x[j])*(y[j+1]-y[j]);
  if(a.size!==3||c.size!==3||common.length!==2||(common[0]^common[1])!==3||Math.sign(area(0))!==Math.sign(area(3)))return null;
  return {n,u,v,d,l,h,b,t,sign:Math.sign(area(0)),i};
 }return null;
}
// At the divider plane, every ray to the box is inside both intervals. Shrink
// the blocker, expand the target, and fail open at the camera's near plane.
export function covers(r,lo,hi,e,front,near){
 const a=r.n,U=r.u,V=r.v,dd=r.d-e[a],d0=lo[a]-e[a],d1=hi[a]-e[a];
 if(dd>0?d0<dd+.055:d1>dd-.055)return false;
 const x=dd/d0,y=dd/d1,s=Math.min(x,y),t=Math.max(x,y);
 if(!(s>0&&t<1))return false;
 const zmin=(front[0]>0?lo[0]-e[0]:hi[0]-e[0])*front[0]+(front[1]>0?lo[1]-e[1]:hi[1]-e[1])*front[1]+(front[2]>0?lo[2]-e[2]:hi[2]-e[2])*front[2];
 if(zmin*s<near+.03)return false;
 const inside=(i,l,h)=>{const a=lo[i]-e[i],b=hi[i]-e[i];return e[i]+Math.min(a*s,a*t)>l+.025&&e[i]+Math.max(b*s,b*t)<h-.025;};
 return inside(U,r.l,r.h)&&inside(V,r.b,r.t);
}
// A large triangular slab can also prove coverage inside its edges. Fit a
// rectangle about its centroid and constrain its four corners by each edge.
export function triangleInset(p,ix,i,small=false){
 const pts=[0,1,2].map(j=>ix[i+j]*3),P=p.array;
 for(let n=0;n<3;n++){const d=P[pts[0]+n];if(pts.some(k=>P[k+n]!==d))continue;
  const u=(n+1)%3,v=(n+2)%3,X=pts.map(k=>P[k+u]),Y=pts.map(k=>P[k+v]),cx=(X[0]+X[1]+X[2])/3,cy=(Y[0]+Y[1]+Y[2])/3;
  const rx=(Math.max(...X)-Math.min(...X))/2,ry=(Math.max(...Y)-Math.min(...Y))/2;
  if(rx<(small?.43:2)||ry<(small?.43:2))return null;const cross=(X[1]-X[0])*(Y[2]-Y[0])-(Y[1]-Y[0])*(X[2]-X[0]);if(Math.abs(cross)<(small?2:32))return null;
  let f=1;for(let j=0;j<3;j++){const k=(j+1)%3,dx=X[k]-X[j],dy=Y[k]-Y[j];f=Math.min(f,Math.abs(dx*(cy-Y[j])-dy*(cx-X[j]))/(Math.abs(dx)*ry+Math.abs(dy)*rx));}
  f*=.9999;if(rx*f<(small?.15:.8)||ry*f<(small?.15:.8))return null;
  return {n,u,v,d,l:cx-rx*f,h:cx+rx*f,b:cy-ry*f,t:cy+ry*f,sign:Math.sign(cross),i,count:3};
 }return null;
}
export function finishCover(bands,scene,upper=()=>false,deckCover=false,worldPlanes=false,cellPlanes=false,submittedPlanes=false,contourPlanes=false,spatialRanges=false,depthCube=false,moreSurfaces=false,pieceFields=false,angledCells=false,decorRenderer=null,instanceTrees=false,skinCover=false,faceClusters=false,cellFaces=false,clipBoxes=false,spatialGuides=false,spatialSolids=false){
 const guidePieces=spatialGuides||spatialSolids?guideSpatialLeaves(spatialSolids):null,guideWork={left:0};const faceTest=faceClusters?faceClusterTest():null,faceBudget={build:0,tests:0};
 const instCover=instanceTrees?instanceCoverTree():null,instBudget={instances:0,tests:0};
 const decoration=decorRenderer?decorationBounds():null;let activeCamera=null;
 let extraWalls=null,extra=null;
 const pieces=pieceFields?pieceVisibility():null,pieceBudget={jobs:0,build:0};
 const transient=submittedPlanes?submittedOccluders():null; const cellsTest=cellPlanes?cellPlaneQueries(depthCube):null,planeCache=new Map(),worldTest=worldPlanes?planeField():null;
 const certified=new Set(),certOwners=[],obliqueOwners=[],slantCache=new Map();let slants=[],signatureNear,signatureFar;
 function oblique(rec,ix,p,j,k){
  // Keep the real triangle and winding. Skip fragment-discard roles and any
  // vertex role that may move away from these source coordinates.
  if(k!==undefined&&!(((k<64||k>=192&&k<=233)&&k%8!==7)||k>=234&&k<=238||k===244))return;
  const ids=[ix[j],ix[j+1],ix[j+2]];if(rec.tag&&ids.some(i=>rec.tag.getX(i)!==k))return;
  const src=ids.flatMap(i=>Array.from(p.array.subarray(i*3,i*3+3)));if(!src.every(Number.isFinite))return;
  const [x,y,z,X,Y,Z,A,B,C]=src,u=[X-x,Y-y,Z-z],v=[A-x,B-y,C-z];
  const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],area=Math.hypot(...normal);if(area<1.6)return;
  const center=[(x+X+A)/3,(y+Y+B)/3,(z+Z+C)/3],radius=Math.max(...ids.map((i,h)=>Math.hypot(...center.map((a,n)=>a-src[h*3+n]))));
  // Trim inward slightly rather than expanding a seam at grazing angles.
  const xyz=src.map((a,h)=>a+(center[h%3]-a)*.00005);
  return {xyz,original:angledCells?src:null,center,radius,normal:normal.map(a=>a/area),area,i:j};
 }
 const unions=new Map(),joinedScreen=deckCover?upperDepthCells(false):null,lastVP=new T.Matrix4();let proofVersion=0,sig=null,cacheKey=null,ranked=[],allPlanes=[],stableBuild=false;
 const dist=(r,e)=>{const d=Math.abs(e[r.n]-r.d),x=Math.max(r.l-e[r.u],0,e[r.u]-r.h),y=Math.max(r.b-e[r.v],0,e[r.v]-r.t);return (r.h-r.l)*(r.t-r.b)*d/((d*d+x*x+y*y+1)**1.5);};
 const allSolids=[],cells=new Map(),unique=new Set(),registered=new WeakMap();let total=0;
 const spatial=spatialRanges?spatialDraws():null,spatialBudget={left:0,build:0};const triangles=deckTriangleTest(),work={left:0};const screen=upperDepthCells(deckCover);let screenByObject=new Map(),screenKey='';const extraMeshes=new Set(),restarts=new WeakMap();
 const stats={rectangles:0,selected:0,witnesses:0,hidden:0};
 const meshes=new Set();for(const band of bands.values())for(const o of band.children)if(/^Walk_merged_|^Guide_fitted_wall_frame$/.test(o.name))meshes.add(o);
 scene?.getObjectByName('V2_atrium_facade')?.traverse(o=>{if(/^(?:P6_(?:atrium|sky|tower)|V2_facade_)/.test(o.name))meshes.add(o);});
 for(const o of scene?.getObjectByName('V2_phone_band_merges')?.children||[])if((deckCover||/^V2_low_deck_merged_(?:Walk_finish_|V2_public_wall|V2_public_hex)/.test(o.name))&&Array.isArray(o.material)&&o.material.length===1){meshes.add(o);extraMeshes.add(o);}
 for(const o of meshes){
  const extra=extraMeshes.has(o),mat=extra?o.material[0]:o.material;
  if(deckCover&&o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh&&o.matrixWorld.equals(id)&&o.geometry?.attributes)finishRangeTree(o.geometry,mat);
  if(!o.isMesh||o.isSkinnedMesh||o.isBatchedMesh||o.isInstancedMesh||o.userData.bandMerged||!o.matrixWorld.equals(id)||!o.geometry?.index||!opaque(mat))continue;
  const g=o.geometry,p=g.attributes.position,i=g.index,tag=g.attributes.shipPart;
  if(!p?.array||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||!i.array||i.count%3||o.onBeforeRender!==plain.onBeforeRender||o.onAfterRender!==plain.onAfterRender)continue;
  const norm=g.attributes.normal;if(Object.keys(g.morphAttributes).length||g.isInstancedBufferGeometry||p.isFloat16BufferAttribute||!(p.array instanceof Float32Array))continue;
  const rec={o,g,hook:mat.onBeforeCompile,p,i,tag,norm,mat,pv:p.version,iv:i.version,tv:tag?.version,nv:norm?.version};const ix=i.array;
  if(!restarts.has(i))restarts.set(i,ix.indexOf(2**(8*ix.BYTES_PER_ELEMENT)-1)!==-1);if(restarts.get(i))continue;
  const skew=[];const faces=[];const first=extra?g.drawRange.start:0,end=extra?Math.min(ix.length,first+g.drawRange.count):ix.length;if(first%3)continue;
  for(let j=first;j+2<end;j+=3){
   const k=tag?.getX(ix[j]);const usual=!tag||(k<64||k>=192&&k<234)&&k%8!==7||k===244||k===253||deckCover&&(k>=64&&k<128&&k%8!==7||k>=234&&k<=238);
   if(!usual&&(!moreSurfaces||!mat.onBeforeCompile.solidPlateWitness||!mat.onBeforeCompile.shipPlateOffsets))continue;
   // Reject cheaply before testing the six corners (many small decorative faces).
   if(![0,1,2].some(a=>Math.max(p.array[ix[j]*3+a],p.array[ix[j+1]*3+a],p.array[ix[j+2]*3+a])-Math.min(p.array[ix[j]*3+a],p.array[ix[j+1]*3+a],p.array[ix[j+2]*3+a])>(deckCover?.25:2)))continue;
   let r=j+5<end?faceRectangle(p,ix,j):null;if(!r)r=triangleInset(p,ix,j,deckCover);if(!r){if(usual&&deckCover&&skew.length<24000){const v=oblique(rec,ix,p,j,k);if(v)skew.push(v);}continue;}
   const ns=r.count===3?[0,1,2]:[0,1,2,3,4,5];if(tag&&ns.some(z=>tag.getX(ix[j+z])!==k))continue;
   if(!usual){
    const ds=ns.map(a=>ix[j+a]*3),world=p.array,Y=ds.map(a=>world[a+1]),lo=Math.min(...Y),hi=Math.max(...Y),below=hi< -39.881;
    if(k===242){if(!(hi<39.879||lo>46.001||ds.every(a=>world[a]<169.999)||ds.every(a=>world[a]>200.001)||ds.every(a=>world[a+2]<-38.001)||ds.every(a=>world[a+2]>38.001)))continue;}
    else if(k===250){if(!(hi<24.20||lo>36.40))continue;}
    else if(!below){if(!(k>=128&&k<192&&k%8!==7&&lo> -35.619&&hi< -31.781&&norm&&!norm.normalized&&!norm.isInterleavedBufferAttribute&&norm.itemSize===3))continue;
     const sign=Math.sign(norm.array[ds[0]+r.n]);if(!sign||!ds.every(a=>Math.sign(norm.array[a+r.n])===sign&&norm.array[a+r.u]===0&&norm.array[a+r.v]===0))continue;r.d+=sign*.0035;
    }else if(!(k<=253))continue;
   }
   if(tag&&k>=64&&k<128){const shifted=ns.map(a=>p.array[ix[j+a]*3+1]>=-39.88);if(!shifted.every(v=>v===shifted[0]))continue;if(shifted[0]&&mat.onBeforeCompile.shipPlateOffsets){if(r.n!==1)continue;r.d+=.005;}}
   if(tag?.getX(ix[j])===253){const normal=g.attributes.normal;if(r.n!==1||!normal||!mat.onBeforeCompile.solidPlateWitness)continue;const offsets=ns.map(k=>mat.onBeforeCompile.shipPlateOffsets&&normal.getY(ix[j+k])>.65&&r.d>=-39.88?-.018:0);if(!offsets.every(v=>v===offsets[0]))continue;r.d+=offsets[0];}if(r.count!==3)j+=3;
   if(r.count===3){const off=[0,1,2].map(z=>ix[r.i+z]*3);if(contourPlanes)r.original2D=off.flatMap(x=>[p.array[x+r.u],p.array[x+r.v]]);r.face=insetFace(off.map(x=>p.array[x+r.u]),off.map(x=>p.array[x+r.v]));}
   Object.assign(r,{rec,extra,tag253:k===253,offsetShader:!!mat.onBeforeCompile.shipPlateOffsets});faces.push(r);
  }
  const welded=deckCover?mergeSolidRectangles(faces):faces;if(deckCover&&(welded.length||skew.length))certOwners.push([rec,welded,extra,skew]);
  for(const r of welded){
   const lo=[],hi=[];lo[r.n]=hi[r.n]=r.d;lo[r.u]=r.l;hi[r.u]=r.h;lo[r.v]=r.b;hi[r.v]=r.t;Object.assign(r,{lo,hi});
   const K=lo.concat(hi,r.sign,o.id,r.i).join(',');if(unique.has(K))continue;unique.add(K);total++;if(deckCover)allSolids.push(r);
   const L=lo.map(a=>Math.floor((a-21)/SIZE)),H=hi.map(a=>Math.floor((a+21)/SIZE));if((H[0]-L[0]+1)*(H[1]-L[1]+1)*(H[2]-L[2]+1)>1200)continue;
   for(let x=L[0];x<=H[0];x++)for(let y=L[1];y<=H[1];y++)for(let z=L[2];z<=H[2];z++){const k=key(x,y,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(r);}
  }
 }
 stats.rectangles=total;let lastKey=null,selected=[],active=[];const eye=[],front=[],box=new T.Box3(),low=[],high=[],cache=new WeakMap(),instanceBounds=new WeakMap(),one=new T.Box3(),matrix=new T.Matrix4(),tmp=new T.Vector3();const clipBudget={left:0,clippedBoxes:true};let upperPass=false,rasterLeft=0,near=0,budget=0,serial=0,epoch=0;const history=new WeakMap(),from=new T.Vector3(Infinity,Infinity,Infinity),heading=new T.Vector3();const frustum=new T.Frustum(),viewProjection=new T.Matrix4();
 let batchTests=0;
 const posted=new WeakMap();let minActive=0;const api={stats,setBakedWalls(v){extraWalls=v;},begin(cam){
  batchTests=1100;
  minActive=0;clipBudget.left=8400;activeCamera=cam;guideWork.left=18000;faceBudget.build=200000;faceBudget.tests=18000;instBudget.instances=12500;instBudget.tests=12000;
  serial++;pieceBudget.jobs=12;pieceBudget.build=240000;spatialBudget.left=3000;spatialBudget.build=30000;work.left=spatial?5000:28000;work.pixels=24000;const projection=cam.projectionMatrix.elements;
  const mode=(deckCover||upper(cam))&&cam.isPerspectiveCamera&&!cam.view?.enabled&&projection[3]===0&&projection[7]===0&&projection[11]===-1&&projection[15]===0&&Number.isFinite(cam.far);if(mode!==upperPass)epoch++;upperPass=mode;rasterLeft=deckCover?6000:480;budget=160000;frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),cam.coordinateSystem,cam.reversedDepth);
  if(upperPass&&!deckCover)screen.begin(viewProjection,cam.near,cam.far);active.length=0;stats.hidden=stats.witnesses=0;cam.getWorldPosition(tmp).toArray(eye);cam.getWorldDirection(tmp).toArray(front);near=cam.near;if(upperPass)transient?.begin(viewProjection,near,cam.far,eye);if(heading.dot(tmp)<.997||from.distanceToSquared(cam.position)>.36){heading.copy(tmp);from.copy(cam.position);epoch++;}
  const k=key(...eye.map(q=>Math.floor(q/SIZE)));if(k!==lastKey){for(const r of selected)registered.delete(r.rec.o);selected=cells.get(k)||[];lastKey=k;
   for(const r of selected){let a=registered.get(r.rec.o);if(!a)registered.set(r.rec.o,a=[]);a.push(r);}
  }stats.selected=selected.length;
  if(upperPass){
   const sector=front.map(v=>Math.round(v*4)).join(','),sk=(deckCover?eye.map(x=>Math.floor(x/3)).join(','):k)+'/'+sector;
   if(sk!==screenKey){
    screenKey=sk;const rr=new Set(selected),byOwner=new Map();
    for(const dist of [22,46,85,125]){const q=cells.get(key(...eye.map((v,i)=>Math.floor((v+dist*front[i])/SIZE))));if(q)for(const r of q)rr.add(r);}
    for(const r of (deckCover?allSolids:rr)){const c=[0,0,0];c[r.n]=r.d;c[r.u]=(r.l+r.h)*.5;c[r.v]=(r.b+r.t)*.5;const x=c[0]-eye[0],y=c[1]-eye[1],z=c[2]-eye[2],dist2=x*x+y*y+z*z+2,area=(r.h-r.l)*(r.t-r.b)*(r.face?2:1);
     if(deckCover){const eX=(r.hi[0]-r.lo[0])*.5,eY=(r.hi[1]-r.lo[1])*.5,eZ=(r.hi[2]-r.lo[2])*.5;if(frustum.planes.some(p=>p.normal.x*c[0]+p.normal.y*c[1]+p.normal.z*c[2]+p.constant+Math.abs(p.normal.x)*eX+Math.abs(p.normal.y)*eY+Math.abs(p.normal.z)*eZ< -8))continue;}
     if(area<(deckCover?.4:5)||x*front[0]+y*front[1]+z*front[2]<-Math.sqrt(area))continue;const tier=deckCover?Math.min(5,Math.max(0,Math.floor(Math.log2(Math.sqrt(dist2)/12)))):dist2>32*32?1:0,tiers=deckCover?6:2,bin=(r.n*2+(c[r.n]>eye[r.n]?1:0))*tiers+tier;
     let buckets=byOwner.get(r.rec.o);if(!buckets)byOwner.set(r.rec.o,buckets=Array.from({length:deckCover?36:12},()=>[]));buckets[bin].push([area*Math.max(1,Math.abs(r.d-eye[r.n]))/(dist2*Math.sqrt(dist2)),r]);}
    screenByObject=new Map();for(const buckets of byOwner.values())for(const bucket of buckets){bucket.sort((a,b)=>b[0]-a[0]);for(const [,r] of bucket.slice(0,deckCover?18:6)){
     const a=screenByObject.get(r.rec.o);if(a)a.push(r);else screenByObject.set(r.rec.o,[r]);}}
   }
  }
  // A published deck-band range is a blocker even if Three sorts its material
  // late. These ranges are the same live ranges used by floor-occlusion's worker.
  // Only consult live, visible, opaque band sources. All other roots retain the
  // submitted-only rule. Their transparent glazing and discarded kit tags stay open.
  if(deckCover&&upperPass){
   const owners=[],keys=[];certified.clear();
   for(const [s,faces,extra,skew] of certOwners){const {o,g,mat:m}=s;
    if(extra?o.parent?.name!=='V2_phone_band_merges'||!o.parent.userData.renderOnly:!/^Walk_band_/.test(o.parent?.name)||o.userData.bandMerged)continue;
    if(!cam.layers.test(o.layers)||o.geometry!==g||m!==(extra?o.material[0]:o.material)||!m.visible||!opaque(m)||!o.matrixWorld.equals(id)||g.index!==s.i||s.i.version!==s.iv||g.attributes.position!==s.p||s.p.version!==s.pv||g.attributes.shipPart!==s.tag||s.tag?.version!==s.tv||g.attributes.normal!==s.norm||s.norm?.version!==s.nv||s.hook!==m.onBeforeCompile||o.onBeforeRender!==plain.onBeforeRender||o.onAfterRender!==plain.onAfterRender)continue;
    let parent=o;while(parent&&parent.visible&&parent!==scene)parent=parent.parent;if(parent!==scene)continue;
    const lo=g.drawRange.start,hi=Math.min(s.i.count,lo+g.drawRange.count),ranges=[];
    if(extra){for(const q of g.groups)if(q.materialIndex===0){const a=Math.max(lo,q.start),b=Math.min(hi,q.start+q.count);if(a%3===0&&b>a)ranges.push([a,b]);}}
    else if(lo%3===0&&hi>lo)ranges.push([lo,hi]);if(!ranges.length)continue;
    certified.add(o);keys.push(o.id,m.side,...ranges.flat(),-1);owners.push([faces,ranges,m.side,skew]);
   }
   extra=extraWalls?.begin(cam,eye);const fingerprint=keys.join(',')+(extra?'#'+extra.version:'');
   if(worldTest||cellsTest){let idx=planeCache.get(fingerprint);if(!idx){idx={sync:worldTest?solidPlaneIndex(owners):null,worker:cellsTest?{packed:(()=>{const a=packPlaneFaces(owners);if(!extra?.packed.length)return a;const p=new Float64Array(a.length+extra.packed.length);p.set(a);p.set(extra.packed,a.length);return p;})(),angled:angledCells?packAngledFaces(owners):null,contours:contourPlanes?packContours(owners):null}:null};if(planeCache.size>=3)planeCache.delete(planeCache.keys().next().value);planeCache.set(fingerprint,idx);}worldTest?.begin(idx.sync,eye,front,near,cam.far);cellsTest?.begin(idx.worker,eye,front,near,cam.far,projection[1]||projection[4]?Infinity:near*Math.hypot(1,(1+Math.abs(projection[8]))/projection[0],(1+Math.abs(projection[9]))/projection[5]));}
   if(sig!==fingerprint){
    sig=fingerprint;cacheKey=null;allPlanes=unions.get(sig);
    if(!allPlanes){allPlanes=collectPlanes(owners);if(unions.size>=3)unions.delete(unions.keys().next().value);unions.set(sig,allPlanes);}
   }
   if(!slantCache.has(sig)){const parts=[];for(const [,ranges,side,skew] of owners)for(const r of skew)if(ranges.some(([a,b])=>r.i>=a&&r.i+3<=b))parts.push([r,side]);if(slantCache.size>=3)slantCache.delete(slantCache.keys().next().value);slantCache.set(sig,parts);}
   slants=slantCache.get(sig);
   stableBuild=cacheKey!==sig||!lastVP.equals(viewProjection)||signatureNear!==cam.near||signatureFar!==cam.far;signatureNear=cam.near;signatureFar=cam.far;
   if(stableBuild){proofVersion++;screen.begin(viewProjection,cam.near,cam.far);
    lastVP.copy(viewProjection);cacheKey=sig;joinedScreen.begin(lastVP,cam.near,cam.far);
    ranked=[];for(const r of extra?.rows||[]){const d=eye[r.n]-r.d;if(Math.abs(d)>.09&&(!r.side||Math.sign(d)===r.side))ranked.push([dist(r,eye),r]);}for(const r of allPlanes){const d=eye[r.n]-r.d;if(Math.abs(d)<.09||r.side&&Math.sign(d)!==r.side)continue;
     const s=dist(r,eye);if(s>.00035)ranked.push([s,r]);}
    for(const [r,side] of slants){const [x,y,z]=r.center,dx=eye[0]-x,dy=eye[1]-y,dz=eye[2]-z,d2=dx*dx+dy*dy+dz*dz+1,face=dx*r.normal[0]+dy*r.normal[1]+dz*r.normal[2];if(Math.abs(face)<.08||side!==T.DoubleSide&&(side===T.FrontSide)!==(face>0)||-dx*front[0]-dy*front[1]-dz*front[2]<-r.radius)continue;const score=r.area*Math.abs(face)/(d2*Math.sqrt(d2));if(score>.00035)ranked.push([score,r]);}
    ranked.sort((a,b)=>b[0]-a[0]);for(let n=0;n<Math.min(ranked.length,400);n++)joinedScreen.add(ranked[n][1]);
   }
   screen.renew();
   for(const [o,faces] of screenByObject){
    const merged=faces[0].extra&&o.parent?.name==='V2_phone_band_merges'&&o.parent.userData.renderOnly===true;
    const band=!faces[0].extra&&/^Walk_band_/.test(o.parent?.name)&&/^Walk_merged_|^Guide_fitted_wall_frame$/.test(o.name)&&!o.userData.bandMerged;
    if(!(merged||band)||!cam.layers.test(o.layers))continue;
    let q=o;while(q&&q.visible&&q!==scene)q=q.parent;if(q!==scene)continue;
    if(band){if(o.material?.visible)api.submitted(o,o.geometry,o.material,null,false);continue;}
    const m=o.material?.[0];if(!m?.visible)continue;
    for(const group of o.geometry.groups)if(group.materialIndex===0)api.submitted(o,o.geometry,m,group,false);
   }
   stableBuild=false;
  }
 },submitted(o,g,m,group,actual=true){
  if(actual&&upperPass&&transient&&opaque(m))transient.add(o,g,m,group);
  const local=registered.get(o),wideRows=upperPass?screenByObject.get(o):null,rs=local??wideRows;if(!rs||!opaque(m)||!o.matrixWorld.equals(id)||o.onBeforeRender!==plain.onBeforeRender||o.onAfterRender!==plain.onAfterRender)return;
  const s=rs[0].rec;if(g!==s.g||g.index!==s.i||s.i.version!==s.iv||g.attributes.position!==s.p||s.p.version!==s.pv||g.attributes.shipPart!==s.tag||s.tag?.version!==s.tv||m!==s.mat||m!==(Array.isArray(o.material)?o.material[0]:o.material)||g.attributes.normal!==s.norm||s.norm?.version!==s.nv||!upperPass&&s.tag&&(!s.tag.array||!s.i.array))return;
  const start=Math.max(g.drawRange.start,group?.start??0),end=Math.min(g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);
  let previous=posted.get(o);const side=m.side,slot=group?.materialIndex??-1;
  if(previous&&previous.serial===serial&&previous.start<=start&&previous.end>=end&&previous.side===side&&previous.slot===slot&&previous.hook===m.onBeforeCompile)return;
  if(!previous)posted.set(o,previous={});Object.assign(previous,{serial,start,end,side,slot,hook:m.onBeforeCompile});
  const visit=(r,isLocal)=>{if(r.offsetShader!==!!m.onBeforeCompile.shipPlateOffsets)return;if(r.extra&&(!upperPass||!group||group.materialIndex!==0))return;const d=eye[r.n]-r.d;if(Math.abs(d)<.09||r.i<start||r.i+(r.count??6)>end||r.tag253&&!m.onBeforeCompile.solidPlateWitness||start%3)return;
   if(m.side!==T.DoubleSide&&((m.side===T.FrontSide)!==(r.sign*d>0)))return;
   const dx=Math.max(r.l-eye[r.u],0,eye[r.u]-r.h),dy=Math.max(r.b-eye[r.v],0,eye[r.v]-r.t);if(!isLocal&&r.screenMark!==serial&&rasterLeft>0&&(!deckCover||stableBuild&&certified.has(o))){r.screenMark=serial;rasterLeft--;screen.add(r);}if(!isLocal)return;r.mark=serial;r.score=Math.min(150,r.h-r.l)*Math.min(150,r.t-r.b)/(1+d*d+dx*dx+dy*dy);
   if(r.activeMark===serial)return;r.activeMark=serial;if(active.length<48){active.push(r);if(r.score<active[minActive].score)minActive=active.length-1;}
   else if(active[minActive].score<r.score){active[minActive]=r;minActive=0;for(let i=1;i<48;i++)if(active[i].score<active[minActive].score)minActive=i;}
  };if(local)for(const r of local)visit(r,true);if(wideRows&&(!deckCover||stableBuild&&certified.has(o)))for(const r of wideRows)if(r.screenMark!==serial)visit(r,false);stats.witnesses=active.length;
 },get fieldSource(){return upperPass&&deckCover?ranked:null;},
 batchReceiver(o,m){
  if(!deckCover||!upperPass||!simpleDepth(m))return null;
  const batch=liveRoomOptics.get(activeCamera)?.batch;
  // A proof is valid only for this exact projection, certified wall set,
  // draw range and transform. Recheck the room's actual owners every frame.
  // Spread *new* depth queries across frames. Untested slots stay visible.
  return (b,entry,count)=>{
   if(entry.proof===proofVersion){
    if(entry.covered)return true;
    if(entry.walls)return !!batch?.(o,b,entry);
    if(serial<entry.next)return false;
   }
   if(!frustum.intersectsBox(b))return true;
   if(count<300||batchTests<=0)return false;
   batchTests--;entry.proof=proofVersion;entry.next=serial+15;
   entry.walls=null;
   entry.covered=joinedScreen.hides(b)||cellsTest?.hides(b,true)||screen.hides(b,true);
   return entry.covered||batch?.(o,b,entry);
  };
 },hidden(o,g,m,group){
  const cert=liveRoomOptics.get(activeCamera);
  const facesBehind=cellFaces&&upperPass&&simpleDepth(m)?b=>joinedScreen?.hides(b)||cellsTest?.hides(b)||screen.hides(b)||cert?.(o,b):null;
  if(guidePieces&&guideWork.left>0&&guidePieces(activeCamera,g,m,o,group,frustum,guideWork,facesBehind)){stats.hidden++;return true;}
  if(faceTest&&faceBudget.tests>0&&faceTest(activeCamera,g,m,o,group,frustum,faceBudget,facesBehind)){stats.hidden++;return true;}
  if(skinCover&&o.isSkinnedMesh&&simpleDepth(m)&&positionsKept(m)&&!o.children.length&&o.onBeforeRender===plain.onBeforeRender&&o.onAfterRender===plain.onAfterRender&&posedSkinBox(o,g,box)){if(!frustum.intersectsBox(box)||cert?.(o,box)||joinedScreen?.hides(box)||cellsTest?.hides(box)||worldTest?.hides(box)||screen.hides(box)){stats.hidden++;return true;}return false;}
  if(decoration&&!o.isMesh&&upperPass&&simpleDepth(m)&&decoration(o,g,m,activeCamera,decorRenderer,box)){if(!frustum.intersectsBox(box)||cert?.(o,box)||joinedScreen?.hides(box)||cellsTest?.hides(box)||worldTest?.hides(box)||screen.hides(box)){stats.hidden++;return true;}return false;}
  if(deckCover&&!o.isInstancedMesh&&!o.isBatchedMesh&&!o.isSkinnedMesh&&o.matrixWorld.equals(id)&&g.index&&m.onBeforeCompile?.shipPlateOffsets&&o.onBeforeRender===plain.onBeforeRender){
   const tree=finishRangeTree(g,m);if(tree){const l=Math.max(g.drawRange.start,group?.start??0),h=Math.min(tree.count,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);
    if(l%3===0&&rangeCovered(tree,l,h,()=>false,48)){stats.hidden++;return true;}
   }
  }
  let row=history.get(o);if(row?.epoch===epoch&&row.tested!==serial&&row.next>serial)return false;
  const shaderReceiver=moreSurfaces&&upperPass&&!o.isInstancedMesh&&!o.isBatchedMesh&&rigidReceiver(m);
  const standardBatch=deckCover&&upperPass&&o.isBatchedMesh&&o.geometry===g&&o.onBeforeRender===T.BatchedMesh.prototype.onBeforeRender&&!o._multiDrawInstances&&!o._multiDrawInstancesCount&&!group&&o._multiDrawCount<=256&&o._multiDrawCount>0;
  if(!o.isMesh||o.isBatchedMesh&&!standardBatch||o.isSkinnedMesh||g.isInstancedBufferGeometry||Object.keys(g.morphAttributes).length||
   !simpleDepth(m)||m.displacementMap||m.onBeforeRender!==T.Material.prototype.onBeforeRender||(!shaderReceiver&&!positionsKept(m)&&!m.onBeforeCompile.orderedMultiDraw&&!(upperPass&&geometryKept(m)))||(!o.frustumCulled&&!(upperPass&&(shaderReceiver||geometryKept(m)||deckCover&&m.onBeforeCompile.orderedMultiDraw)))||!standardBatch&&o.onBeforeRender!==plain.onBeforeRender||o.onAfterRender!==plain.onAfterRender)return false;
  const p=g.attributes.position;if(!p||(!p.array&&(!upperPass||!g.boundingBox||o.parent?.name!=='V2_phone_band_merges'))||p.isInterleavedBufferAttribute)return false;
  row??={};history.set(o,row);
  const first=group?.start??0,last=group?.count??Infinity;
  const checked=deckCover&&upperPass&&!standardBatch&&!m.onBeforeCompile?.shipPlateOffsets;
  const proof=checked?row.proof:null,idx=g.index,im=o.instanceMatrix;
  if(proof&&proof.v===proofVersion&&proof.g===g&&proof.m===m&&proof.side===m.side&&proof.hook===m.onBeforeCompile&&proof.p===p&&proof.pv===p.version&&proof.ix===idx&&proof.iv===idx?.version&&proof.lo===g.drawRange.start&&proof.hi===g.drawRange.count&&proof.first===first&&proof.last===last&&proof.im===im&&proof.imv===im?.version&&proof.n===o.count&&proof.world.equals(o.matrixWorld)&&proof.w.every(r=>r.mark===serial)){stats.hidden++;return true;}
  let witnesses=checked?[]:null;
  const hide=()=>{
   if(witnesses&&witnesses.length<32){const world=proof?.world??new T.Matrix4();world.copy(o.matrixWorld);row.proof={v:proofVersion,g,m,side:m.side,hook:m.onBeforeCompile,p,pv:p.version,ix:idx,iv:idx?.version,lo:g.drawRange.start,hi:g.drawRange.count,first,last,im,imv:im?.version,n:o.count,world,w:witnesses};}
   stats.hidden++;return true;};
  const visible=()=>{row.tested=serial;row.epoch=epoch;row.next=serial+5+o.id%5;return false;};
  let rec=cache.get(g);if(!rec){rec={p,pv:p.version,i:g.index,iv:g.index?.version};cache.set(g,rec);}if(rec.p!==p||rec.pv!==p.version||rec.i!==g.index||rec.iv!==g.index?.version)return false;
  if(!standardBatch&&!g.boundingBox)g.computeBoundingBox();const shape=(deckCover&&indexedDrawBox(g,group))||g.boundingBox;let bounds=shape;
  const viaTree=instCover&&upperPass&&o.isInstancedMesh&&o.count>=12&&!m.onBeforeCompile?.shipPlateOffsets;
  if(o.isInstancedMesh&&!viaTree){if(o.count>512||o.morphTexture)return false;const a=o.instanceMatrix;let q=instanceBounds.get(o);if(!q||q.a!==a||q.ver!==a.version||q.count!==o.count||q.g!==g||q.shape!==shape){const bound=new T.Box3();for(let i=0;i<o.count;i++){o.getMatrixAt(i,matrix);bound.union(one.copy(bounds).applyMatrix4(matrix));}q={a,ver:a.version,count:o.count,g,shape,bound};instanceBounds.set(o,q);}bounds=q.bound;}
  const cover=r=>upperPass&&r.face?faceCovers(r,low,high,eye,front,near):covers(r,low,high,eye,front,near);  const blocked=b=>{box.copy(b);if(!o.matrixWorld.equals(id))box.applyMatrix4(o.matrixWorld);box.expandByScalar(.055);if(clipBoxes&&clipBudget.clippedBoxes&&upperPass&&!clipReceiver(box,frustum.planes))return true;if(!frustum.intersectsBox(box)||upperPass&&(joinedScreen?.hides(box)||cellsTest?.hides(box)||worldTest?.hides(box)||screen.hides(box)))return true;
   if(upperPass&&cert?.(o,box)){witnesses=null;return true;}
   if(clipBoxes&&clipBudget.clippedBoxes&&upperPass&&clipBudget.left>0&&Math.max(box.max.x-box.min.x,box.max.y-box.min.y,box.max.z-box.min.z)>3&&splitCoverage(box,b=>joinedScreen?.hides(b)||cellsTest?.hides(b)||cert?.(o,b),clipBudget,4)){witnesses=null;return true;}
   if(upperPass&&transient?.hides(box)){witnesses=null;return true;}
   box.min.toArray(low);box.max.toArray(high);if(row.last?.mark===serial&&cover(row.last)){if(witnesses&&!witnesses.includes(row.last))witnesses.push(row.last);return true;}for(const r of active)if(deckCover?cover(r):covers(r,low,high,eye,front,near)){row.last=r;if(witnesses&&!witnesses.includes(r))witnesses.push(r);return true;}
   return false;};
  if(viaTree){if(instCover(o,g,shape,blocked,instBudget))return hide();return visible();}
  if(standardBatch){
   const indirect=o._indirectTexture?.image?.data,ix=g.index,starts=o._multiDrawStarts,counts=o._multiDrawCounts;
   if(ix&&!ix.array||!indirect||indirect.length<o._multiDrawCount||!starts||!counts)return false;
   const n=o._multiDrawCount,bytes=ix?.array.BYTES_PER_ELEMENT??1,gr={};let j=(row.bi??0)%n;
   for(let q=0;q<n;q++,j=(j+1)%n){
    const slot=indirect[j],info=o._instanceInfo?.[slot];if(!info?.active||!info.visible)return false;
    o.getGeometryRangeAt(info.geometryIndex,gr);
    if(starts[j]!==gr.start*bytes||counts[j]!==gr.count||gr.count<=0||!Number.isSafeInteger(gr.start)||gr.start<0||gr.start+gr.count>(ix?.count??p.count))return false;
    const b=indexedDrawBox(g,gr,true);if(!b)return false;o.getMatrixAt(slot,matrix);
    if(!blocked(one.copy(b).applyMatrix4(matrix))){row.bi=j;return visible();}
   }return hide();
  }
  if(blocked(bounds)){return hide();}
  if(pieces&&cellsTest&&upperPass&&!o.isInstancedMesh&&pieces(o,g,group,cellsTest,frustum,pieceBudget))return hide();
  if(spatial&&upperPass&&!o.isInstancedMesh&&spatialBudget.left>0&&spatial(o,g,m,group,eye,blocked,spatialBudget))return hide();
  if(upperPass&&!o.isInstancedMesh&&(deckCover||group||g.drawRange.count!==Infinity||o.parent?.name==='V2_atrium_facade')){
   if(rec.tree===undefined)rec.tree=retainedDrawTree(g);const tree=(deckCover&&o.matrixWorld.equals(id)&&finishRangeTree(g,m))||rec.tree;if(tree){const start=Math.max(group?.start??0,g.drawRange.start),end=Math.min(tree.count,group?group.start+group.count:Infinity,g.drawRange.start+g.drawRange.count);
    if(rangeCovered(tree,start,end,(a,i)=>{one.min.fromArray(a,i);one.max.fromArray(a,i+3);return blocked(one);},deckCover?512:64)){return hide();}}
  }
  if(upperPass&&o.isInstancedMesh&&o.count>1&&o.count<=128){let i=row.hint%o.count||0,all=true;const sub=new T.Box3();for(let n=0;n<o.count;n++,i=(i+1)%o.count){o.getMatrixAt(i,matrix);if(!blocked(sub.copy(shape).applyMatrix4(matrix))){all=false;row.hint=i;break;}}if(all){return hide();}}
  if(!o.isInstancedMesh&&(upperPass||/^Walk_merged_|^Ship_|^Guide_/.test(o.name))){
   if(rec.blocks===undefined&&budget>0){budget-=g.index?.count??0;rec.blocks=indexedBlocks(g);}
   const leaves=rec.blocks;if(leaves){let j=rec.hint||0;for(let n=0;n<leaves.length;n++,j=(j+1)%leaves.length){if(!blocked(leaves[j])){rec.hint=j;break;}if(n===leaves.length-1){return hide();}}}
  }
  if(deckCover&&!o.isInstancedMesh&&work.left>0&&triangles(o,g,m,group,eye,frustum,blocked,row,work,cert?.triangle?(a,b,c,w)=>screen.hidesTriangle(a,b,c,w)||cert.triangle(o,a,b,c,w):screen.hidesTriangle)){return hide();}
  return visible();
 }};return api;
}
