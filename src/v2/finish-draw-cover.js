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
  if(h-l<1.45||t-b<1.45||!q.every(j=>(x[j]===l||x[j]===h)&&(y[j]===b||y[j]===t)))return null;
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
export function triangleInset(p,ix,i){
 const pts=[0,1,2].map(j=>ix[i+j]*3),P=p.array;
 for(let n=0;n<3;n++){const d=P[pts[0]+n];if(pts.some(k=>P[k+n]!==d))continue;
  const u=(n+1)%3,v=(n+2)%3,X=pts.map(k=>P[k+u]),Y=pts.map(k=>P[k+v]),cx=(X[0]+X[1]+X[2])/3,cy=(Y[0]+Y[1]+Y[2])/3;
  const rx=(Math.max(...X)-Math.min(...X))/2,ry=(Math.max(...Y)-Math.min(...Y))/2;
  if(rx<2||ry<2)return null;const cross=(X[1]-X[0])*(Y[2]-Y[0])-(Y[1]-Y[0])*(X[2]-X[0]);if(Math.abs(cross)<32)return null;
  let f=1;for(let j=0;j<3;j++){const k=(j+1)%3,dx=X[k]-X[j],dy=Y[k]-Y[j];f=Math.min(f,Math.abs(dx*(cy-Y[j])-dy*(cx-X[j]))/(Math.abs(dx)*ry+Math.abs(dy)*rx));}
  f*=.9999;if(rx*f<.8||ry*f<.8)return null;
  return {n,u,v,d,l:cx-rx*f,h:cx+rx*f,b:cy-ry*f,t:cy+ry*f,sign:Math.sign(cross),i,count:3};
 }return null;
}
export function finishCover(bands,scene,upper=()=>false){
 const cells=new Map(),unique=new Set(),registered=new WeakMap();let total=0;
 const screen=upperDepthCells();let screenByObject=new Map(),screenKey='';const extraMeshes=new Set(),restarts=new WeakMap();
 const stats={rectangles:0,selected:0,witnesses:0,hidden:0};
 const meshes=new Set();for(const band of bands.values())for(const o of band.children)if(/^Walk_merged_|^Guide_fitted_wall_frame$/.test(o.name))meshes.add(o);
 scene?.getObjectByName('V2_atrium_facade')?.traverse(o=>{if(/^(?:P6_(?:atrium|sky|tower)|V2_facade_)/.test(o.name))meshes.add(o);});
 for(const o of scene?.getObjectByName('V2_phone_band_merges')?.children||[])if(/^V2_low_deck_merged_(?:Walk_finish_|V2_public_wall|V2_public_hex)/.test(o.name)&&Array.isArray(o.material)&&o.material.length===1){meshes.add(o);extraMeshes.add(o);}
 for(const o of meshes){
  const extra=extraMeshes.has(o),mat=extra?o.material[0]:o.material;
  if(!o.isMesh||o.isSkinnedMesh||o.isBatchedMesh||o.isInstancedMesh||o.userData.bandMerged||!o.matrixWorld.equals(id)||!o.geometry?.index||!opaque(mat))continue;
  const g=o.geometry,p=g.attributes.position,i=g.index,tag=g.attributes.shipPart;
  if(!p?.array||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||!i.array||i.count%3||o.onBeforeRender!==plain.onBeforeRender||o.onAfterRender!==plain.onAfterRender)continue;
  const norm=g.attributes.normal;if(Object.keys(g.morphAttributes).length||g.isInstancedBufferGeometry||p.isFloat16BufferAttribute||!(p.array instanceof Float32Array))continue;
  const rec={o,g,p,i,tag,norm,mat,pv:p.version,iv:i.version,tv:tag?.version,nv:norm?.version};const ix=i.array;
  if(!restarts.has(i))restarts.set(i,ix.indexOf(2**(8*ix.BYTES_PER_ELEMENT)-1)!==-1);if(restarts.get(i))continue;
  const first=extra?g.drawRange.start:0,end=extra?Math.min(ix.length,first+g.drawRange.count):ix.length;if(first%3)continue;
  for(let j=first;j+2<end;j+=3){
   const k=tag?.getX(ix[j]);if(tag&&!((k<64||k>=192&&k<234)&&k%8!==7||k===244||k===253))continue;
   // Reject cheaply before testing the six corners (many small decorative faces).
   if(![0,1,2].some(a=>Math.abs(p.array[ix[j]*3+a]-p.array[ix[j+2]*3+a])>2))continue;
   let r=j+5<end?faceRectangle(p,ix,j):null;if(!r)r=triangleInset(p,ix,j);if(!r)continue;
   const ns=r.count===3?[0,1,2]:[0,1,2,3,4,5];if(tag&&ns.some(z=>tag.getX(ix[j+z])!==k))continue;
   if(tag?.getX(ix[j])===253){const normal=g.attributes.normal;if(r.n!==1||!normal||!mat.onBeforeCompile.solidPlateWitness)continue;const offsets=ns.map(k=>normal.getY(ix[j+k])>.65&&r.d>=-39.88?-.018:0);if(!offsets.every(v=>v===offsets[0]))continue;r.d+=offsets[0];}if(r.count!==3)j+=3;
   const lo=[],hi=[];lo[r.n]=hi[r.n]=r.d;lo[r.u]=r.l;hi[r.u]=r.h;lo[r.v]=r.b;hi[r.v]=r.t;
   if(r.count===3){const off=[0,1,2].map(z=>ix[r.i+z]*3);r.face=insetFace(off.map(x=>p.array[x+r.u]),off.map(x=>p.array[x+r.v]));}Object.assign(r,{rec,lo,hi,extra,tag253:k===253});const K=lo.concat(hi,r.sign,o.id).join(',');if(unique.has(K))continue;unique.add(K);total++;
   const L=lo.map(a=>Math.floor((a-21)/SIZE)),H=hi.map(a=>Math.floor((a+21)/SIZE));if((H[0]-L[0]+1)*(H[1]-L[1]+1)*(H[2]-L[2]+1)>1200)continue;
   for(let x=L[0];x<=H[0];x++)for(let y=L[1];y<=H[1];y++)for(let z=L[2];z<=H[2];z++){const k=key(x,y,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(r);}
  }
 }
 stats.rectangles=total;let lastKey=null,selected=[],active=[];const eye=[],front=[],box=new T.Box3(),low=[],high=[],cache=new WeakMap(),instanceBounds=new WeakMap(),one=new T.Box3(),matrix=new T.Matrix4(),tmp=new T.Vector3();let upperPass=false,rasterLeft=0,near=0,budget=0,serial=0,epoch=0;const history=new WeakMap(),from=new T.Vector3(Infinity,Infinity,Infinity),heading=new T.Vector3();const frustum=new T.Frustum(),viewProjection=new T.Matrix4();
 const api={stats,begin(cam){
  serial++;const projection=cam.projectionMatrix.elements;
  const mode=upper(cam)&&cam.isPerspectiveCamera&&!cam.view?.enabled&&projection[3]===0&&projection[7]===0&&projection[11]===-1&&projection[15]===0&&Number.isFinite(cam.far);if(mode!==upperPass)epoch++;upperPass=mode;rasterLeft=480;budget=160000;frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),cam.coordinateSystem,cam.reversedDepth);
  if(upperPass)screen.begin(viewProjection,cam.near,cam.far);active.length=0;stats.hidden=stats.witnesses=0;cam.getWorldPosition(tmp).toArray(eye);cam.getWorldDirection(tmp).toArray(front);near=cam.near;if(heading.dot(tmp)<.997||from.distanceToSquared(cam.position)>.36){heading.copy(tmp);from.copy(cam.position);epoch++;}
  const k=key(...eye.map(q=>Math.floor(q/SIZE)));if(k!==lastKey){for(const r of selected)registered.delete(r.rec.o);selected=cells.get(k)||[];lastKey=k;
   for(const r of selected){let a=registered.get(r.rec.o);if(!a)registered.set(r.rec.o,a=[]);a.push(r);}
  }stats.selected=selected.length;
  if(upperPass){
   const sector=front.map(v=>Math.round(v*4)).join(','),sk=k+'/'+sector;
   if(sk!==screenKey){
    screenKey=sk;const rr=new Set(selected),byOwner=new Map();
    for(const dist of [22,46,85,125]){const q=cells.get(key(...eye.map((v,i)=>Math.floor((v+dist*front[i])/SIZE))));if(q)for(const r of q)rr.add(r);}
    for(const r of rr){const c=[0,0,0];c[r.n]=r.d;c[r.u]=(r.l+r.h)*.5;c[r.v]=(r.b+r.t)*.5;const x=c[0]-eye[0],y=c[1]-eye[1],z=c[2]-eye[2],dist2=x*x+y*y+z*z+2,area=(r.h-r.l)*(r.t-r.b)*(r.face?2:1);
     if(area<5||x*front[0]+y*front[1]+z*front[2]<-Math.sqrt(area))continue;const tier=dist2>32*32?1:0,bin=r.n*4+(c[r.n]>eye[r.n]?2:0)+tier;
     let buckets=byOwner.get(r.rec.o);if(!buckets)byOwner.set(r.rec.o,buckets=Array.from({length:12},()=>[]));buckets[bin].push([area*Math.max(1,Math.abs(r.d-eye[r.n]))/(dist2*Math.sqrt(dist2)),r]);}
    screenByObject=new Map();for(const buckets of byOwner.values())for(const bucket of buckets){bucket.sort((a,b)=>b[0]-a[0]);for(const [,r] of bucket.slice(0,6)){
     const a=screenByObject.get(r.rec.o);if(a)a.push(r);else screenByObject.set(r.rec.o,[r]);}}
   }
  }
 },submitted(o,g,m,group){
  const local=registered.get(o),wideRows=upperPass?screenByObject.get(o):null,rs=local??wideRows;if(!rs||!opaque(m)||!o.matrixWorld.equals(id)||o.onBeforeRender!==plain.onBeforeRender||o.onAfterRender!==plain.onAfterRender)return;
  const s=rs[0].rec;if(g!==s.g||g.index!==s.i||s.i.version!==s.iv||g.attributes.position!==s.p||s.p.version!==s.pv||g.attributes.shipPart!==s.tag||s.tag?.version!==s.tv||m!==s.mat||m!==(Array.isArray(o.material)?o.material[0]:o.material)||g.attributes.normal!==s.norm||s.norm?.version!==s.nv||!upperPass&&s.tag&&(!s.tag.array||!s.i.array))return;
  const start=Math.max(g.drawRange.start,group?.start??0),end=Math.min(g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);
  const visit=(r,isLocal)=>{if(r.extra&&(!upperPass||!group||group.materialIndex!==0))return;const d=eye[r.n]-r.d;if(Math.abs(d)<.09||r.i<start||r.i+(r.count??6)>end||r.tag253&&!m.onBeforeCompile.solidPlateWitness||start%3)return;
   if(m.side!==T.DoubleSide&&((m.side===T.FrontSide)!==(r.sign*d>0)))return;
   const dx=Math.max(r.l-eye[r.u],0,eye[r.u]-r.h),dy=Math.max(r.b-eye[r.v],0,eye[r.v]-r.t);if(!isLocal&&r.screenMark!==serial&&rasterLeft>0){r.screenMark=serial;rasterLeft--;screen.add(r);}if(!isLocal)return;r.mark=serial;r.score=Math.min(150,r.h-r.l)*Math.min(150,r.t-r.b)/(1+d*d+dx*dx+dy*dy);
   if(active.length<48)active.push(r);else{let j=0;for(let k=1;k<48;k++)if(active[k].score<active[j].score)j=k;if(active[j].score<r.score)active[j]=r;}
  };if(local)for(const r of local)visit(r,true);if(wideRows)for(const r of wideRows)if(r.screenMark!==serial)visit(r,false);stats.witnesses=active.length;
 },hidden(o,g,m,group){
  let row=history.get(o);if(row?.epoch===epoch&&row.tested!==serial&&row.next>serial)return false;
  if(!o.isMesh||o.isBatchedMesh||o.isSkinnedMesh||g.isInstancedBufferGeometry||Object.keys(g.morphAttributes).length||
   !simpleDepth(m)||m.displacementMap||m.onBeforeRender!==T.Material.prototype.onBeforeRender||(!positionsKept(m)&&!m.onBeforeCompile.orderedMultiDraw&&!(upperPass&&geometryKept(m)))||(!o.frustumCulled&&!(upperPass&&geometryKept(m)))||o.onBeforeRender!==plain.onBeforeRender||o.onAfterRender!==plain.onAfterRender)return false;
  const p=g.attributes.position;if(!p||(!p.array&&(!upperPass||!g.boundingBox||o.parent?.name!=='V2_phone_band_merges'))||p.isInterleavedBufferAttribute)return false;
  row??={};history.set(o,row);const visible=()=>{row.tested=serial;row.epoch=epoch;row.next=serial+5+o.id%5;return false;};
  let rec=cache.get(g);if(!rec){rec={p,pv:p.version,i:g.index,iv:g.index?.version};cache.set(g,rec);}if(rec.p!==p||rec.pv!==p.version||rec.i!==g.index||rec.iv!==g.index?.version)return false;
  if(!g.boundingBox)g.computeBoundingBox();let bounds=g.boundingBox;
  if(o.isInstancedMesh){if(o.count>512||o.morphTexture)return false;const a=o.instanceMatrix;let q=instanceBounds.get(o);if(!q||q.a!==a||q.ver!==a.version||q.count!==o.count||q.g!==g){const bound=new T.Box3();for(let i=0;i<o.count;i++){o.getMatrixAt(i,matrix);bound.union(one.copy(bounds).applyMatrix4(matrix));}q={a,ver:a.version,count:o.count,g,bound};instanceBounds.set(o,q);}bounds=q.bound;}
  const cover=r=>upperPass&&r.face?faceCovers(r,low,high,eye,front,near):covers(r,low,high,eye,front,near);  const blocked=b=>{box.copy(b);if(!o.matrixWorld.equals(id))box.applyMatrix4(o.matrixWorld);box.expandByScalar(.055);if(!frustum.intersectsBox(box)||upperPass&&screen.hides(box))return true;
   box.min.toArray(low);box.max.toArray(high);if(row.last?.mark===serial&&cover(row.last))return true;for(const r of active)if(covers(r,low,high,eye,front,near)){row.last=r;return true;}
   return false;};
  if(blocked(bounds)){stats.hidden++;return true;}
  if(upperPass&&!o.isInstancedMesh&&(group||g.drawRange.count!==Infinity||o.parent?.name==='V2_atrium_facade')){
   if(rec.tree===undefined)rec.tree=retainedDrawTree(g);const tree=rec.tree;if(tree){const start=Math.max(group?.start??0,g.drawRange.start),end=Math.min(tree.count,group?group.start+group.count:Infinity,g.drawRange.start+g.drawRange.count);
    if(rangeCovered(tree,start,end,(a,i)=>{one.min.fromArray(a,i);one.max.fromArray(a,i+3);return blocked(one);},64)){stats.hidden++;return true;}}
  }
  if(upperPass&&o.isInstancedMesh&&o.count>1&&o.count<=128){let i=row.hint%o.count||0,all=true;const sub=new T.Box3();for(let n=0;n<o.count;n++,i=(i+1)%o.count){o.getMatrixAt(i,matrix);if(!blocked(sub.copy(g.boundingBox).applyMatrix4(matrix))){all=false;row.hint=i;break;}}if(all){stats.hidden++;return true;}}
  if(!o.isInstancedMesh&&(upperPass||/^Walk_merged_|^Ship_|^Guide_/.test(o.name))){
   if(rec.blocks===undefined&&budget>0){budget-=g.index?.count??0;rec.blocks=indexedBlocks(g);}
   const leaves=rec.blocks;if(leaves){let j=rec.hint||0;for(let n=0;n<leaves.length;n++,j=(j+1)%leaves.length){if(!blocked(leaves[j])){rec.hint=j;return visible();}}stats.hidden++;return true;}
  }
  return visible();
 }};return api;
}
