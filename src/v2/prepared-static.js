import * as T from 'three';

// Warm prepared ships still carry the retired rectangular-gallery lights. Their
// source names and exact lounge-frame bounds keep every other fitting intact.
export function retirePreparedLoungeLights(ship){
 const lounge=ship.root.getObjectByName('Fitted_garden_commons_01');if(!lounge)return 0;
 lounge.updateWorldMatrix(true,false);const inverse=lounge.matrixWorld.clone().invert(),point=new T.Vector3();let removed=0;
 const inside=(name,p)=>[27.99,31.99].some(y=>Math.abs(p.y-y)<.06)&&(name==='Gallery_end_light'?Math.abs(p.x-111.7)<.06&&p.z>11.94&&p.z<41.06:Math.abs(p.z-42.25)<.06&&p.x>112.94&&p.x<153.06);
 for(const group of ship.v2PreparedBake.bands.values()){
  group.updateWorldMatrix(true,true);const meshes=[];group.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)meshes.push(o);});
  for(const o of meshes){
   const g=o.geometry,ranges=g.userData.preparedRanges||[],targets=ranges.filter(r=>r.name==='Gallery_end_light'||r.name==='Gallery_warm_light');if(!targets.length)continue;
   const p=g.attributes.position,index=g.index,matrix=inverse.clone().multiply(o.matrixWorld),drop=new Set();
   for(const r of targets)for(let face=r.start;face<r.start+r.count;face++)if([0,1,2].every(k=>inside(r.name,point.fromBufferAttribute(p,index?index.getX(face*3+k):face*3+k).applyMatrix4(matrix))))drop.add(face);
   if(!drop.size)continue;removed+=drop.size;
   const count=(index?.count??p.count)/3,kept=[],prefix=new Uint32Array(count+1);
   for(let face=0;face<count;face++){prefix[face+1]=prefix[face]+(drop.has(face)?1:0);if(!drop.has(face))for(let k=0;k<3;k++)kept.push(index?index.getX(face*3+k):face*3+k);}
   if(!kept.length){o.removeFromParent();continue;}
   const next=g.clone();next.setIndex(kept);next.clearGroups();
   for(const r of g.groups){const start=r.start/3,end=(r.start+r.count)/3,n=r.count-(prefix[end]-prefix[start])*3;if(n)next.addGroup(r.start-prefix[start]*3,n,r.materialIndex);}
   next.userData.preparedRanges=ranges.map(r=>({...r,start:r.start-prefix[r.start],count:r.count-prefix[r.start+r.count]+prefix[r.start]})).filter(r=>r.count);
   next.computeBoundingBox();next.computeBoundingSphere();o.geometry=next;
  }
 }
 // Keep exact source-range bounds after pruning. Static position arrays can be
 // released after GPU upload, while neighbouring gardens share render batches.
 for(const group of ship.v2PreparedBake.bands.values())group.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh)return;const g=o.geometry,p=g.attributes.position,index=g.index;
  for(const r of g.userData.preparedRanges||[])if(r.name==='Gallery_end_light'||r.name==='Gallery_warm_light'){
   const bounds=new T.Box3();for(let face=r.start;face<r.start+r.count;face++)for(let k=0;k<3;k++)bounds.expandByPoint(point.fromBufferAttribute(p,index?index.getX(face*3+k):face*3+k));
   r.bounds=[bounds.min.toArray(),bounds.max.toArray()];
  }
 });
 return removed;
}

// Only the original, baked render contents are fixed. Band parents receive live activities later.
const pending=new WeakMap(),SETTLED=()=>{};
export function rememberPreparedStatic(ship){
 ship.v2RetiredLoungeLights=retirePreparedLoungeLights(ship);
 const fixed=new Set();for(const group of ship.v2PreparedBake.bands.values())for(const child of group.children)child.traverse(o=>fixed.add(o));
 pending.set(ship,fixed);
}
export function settlePreparedStatic(ship,{handSet=true}={}){
 const fixed=pending.get(ship);if(!fixed)return;
 const ids=new Set([...fixed].map(o=>o.uuid));
 // Low-deck batching runs after capture. Its new render-only meshes replace only these fixed sources.
 for(const group of ship.v2PreparedBake.bands.values())group.traverse(o=>{if(o.userData.renderOnly&&o.userData.sources?.length&&o.userData.sources.every(id=>ids.has(id)))fixed.add(o);});
 // Cabin shell instances never enter the proximity reordering path. Doors and every transparent
 // shell stay live for cabinPrivacy; P4 batches and all other source objects remain live as well.
 ship.liveDraws?.traverse(o=>{if(o.isInstancedMesh&&o.userData.cabinWalls&&!o.userData.phase4&&!o.userData.near&&!/^Cabin_v2_(door|ensuite-door)/.test(o.name)&&![].concat(o.material||[]).some(m=>m.transparent))fixed.add(o);});
 const roots=[...ship.v2PreparedBake.bands.values(),...(ship.liveDraws?[ship.liveDraws]:[])];
 // Resolve the final parent transforms, including matrixAutoUpdate=false objects, before pruning.
 for(const root of roots)root.updateWorldMatrix(true,true);
 const settle=(o,live=false)=>{live||=!!o.userData.keepLive;let still=fixed.has(o)&&!live&&!o.isSkinnedMesh;for(const c of o.children)if(!settle(c,live))still=false;if(still)o.updateMatrixWorld=SETTLED;return still;};
 for(const root of roots)settle(root);pending.delete(ship);
 // The branches that stay live are mostly hidden at any moment (culled instances, other decks' bands). A hidden branch
 // skips its matrix update; its first update once shown again is forced, so a parent that moved meanwhile is caught up
 // before it draws. Skinned figures and their bones keep the normal update.
 // A shown node whose position, rotation and scale are unchanged, with no forced or flagged update, keeps last frame's
 // matrices: three would recompose and remultiply the same values. Three also forces the whole subtree of every
 // auto-updating node (the scene and band groups included), so an unchanged node forces only the children that cannot
 // check for themselves: late additions and objects with hand-set matrices are forced exactly as three would. A node
 // moved to another parent recomputes.
 // Such an unchanged node visits only the children that are not settled, from a list kept per node and redone when a
 // child is added or removed (settling happens once, before this, so a child never becomes settled later), and marks
 // a hidden checking child stale itself rather than calling it: from the open atrium about 7,000 of the ~8,800 calls a
 // frame went to settled nodes, which do nothing, or hidden ones, which only note that they are stale.
 // A node with a hand-set matrix (matrixAutoUpdate off) is checked the same way by its own matrix (`handSet`): one whose
 // matrix, parent and flags are unchanged, under a parent that did not move, keeps its world matrix too (three would
 // remultiply the same values), so only a changed matrix or a moved parent recomputes it.
 const skip=o=>watchTransform(o,handSet);
 for(const root of roots)root.traverse(skip);
 // The scene would force every band each frame. It and everything already in it (lifts, the walker, the facade) get the
 // same check: it compares the node's own transform, so moving objects still update.
 const scene=roots[0]?.parent;if(scene?.isScene)scene.traverse(skip);
}

// The check settlePreparedStatic gives every node outside the settled bands: one whose own transform, parent and flags are
// unchanged keeps last frame's matrices. Skinned figures, bones and settled nodes keep their own update.
function watchTransform(o,handSet){if(o.updateMatrixWorld===SETTLED||o.updateMatrixWorld.liveWhenShown||o.isBone||o.isSkinnedMesh)return;const base=o.updateMatrixWorld,last=new Float64Array(10);let known=false,parent=null,kids=null,lastM=null,parentM=null;
  const recount=()=>{kids=null;};o.addEventListener('childadded',recount);o.addEventListener('childremoved',recount);
  const update=Object.assign(function(force){if(!this.visible){update.stale=true;return;}const catchUp=update.stale;update.stale=false;
   if(this.matrixAutoUpdate&&this.pivot==null){const p=this.position,q=this.quaternion,k=this.scale;
    if(known&&!force&&!catchUp&&!this.matrixWorldNeedsUpdate&&this.parent===parent&&p.x===last[0]&&p.y===last[1]&&p.z===last[2]&&q._x===last[3]&&q._y===last[4]&&q._z===last[5]&&q._w===last[6]&&k.x===last[7]&&k.y===last[8]&&k.z===last[9]){
     const list=kids??=this.children.filter(c=>c.updateMatrixWorld!==SETTLED);
     for(let i=0;i<list.length;i++){const c=list[i],u=c.updateMatrixWorld;
      if(!u.liveWhenShown)u.call(c,true);else if(!c.visible)u.stale=true;else u.call(c,!c.matrixAutoUpdate&&!handSet);}
     return;}
    last[0]=p.x;last[1]=p.y;last[2]=p.z;last[3]=q._x;last[4]=q._y;last[5]=q._z;last[6]=q._w;last[7]=k.x;last[8]=k.y;last[9]=k.z;parent=this.parent;known=true;}
   else if(handSet&&!this.matrixAutoUpdate){const e=this.matrix.elements;
    if(lastM!==null&&!force&&!catchUp&&!this.matrixWorldNeedsUpdate&&this.parent===parentM&&e[0]===lastM[0]&&e[1]===lastM[1]&&e[2]===lastM[2]&&e[4]===lastM[4]&&e[5]===lastM[5]&&e[6]===lastM[6]&&e[8]===lastM[8]&&e[9]===lastM[9]&&e[10]===lastM[10]&&e[12]===lastM[12]&&e[13]===lastM[13]&&e[14]===lastM[14]&&e[3]===lastM[3]&&e[7]===lastM[7]&&e[11]===lastM[11]&&e[15]===lastM[15]){
     const list=kids??=this.children.filter(c=>c.updateMatrixWorld!==SETTLED);
     for(let i=0;i<list.length;i++){const c=list[i],u=c.updateMatrixWorld;
      if(!u.liveWhenShown)u.call(c,true);else if(!c.visible)u.stale=true;else u.call(c,!c.matrixAutoUpdate&&!handSet);}
     return;}
    (lastM??=new Float64Array(16)).set(e);parentM=this.parent;base.call(this,true);return;}
   base.call(this,force||catchUp);},{liveWhenShown:true,stale:false});
  o.updateMatrixWorld=update;}

// Nodes added after settlePreparedStatic (the lifts' landing door stops, the draw runs) kept three's own update, which an
// unchanged parent forces every frame, shown or hidden, with the whole subtree under them. This gives them the same check
// by their own transform. A node with an update of its own (a figure's, a merged skin's) is left alone with all under it.
// Returns how many nodes now check. ?latecheck=0 leaves them on three's update.
export function watchLateStatic(scene,{handSet=true}={}){
 let n=0;const walk=o=>{for(const c of o.children){const own=Object.prototype.hasOwnProperty.call(c,'updateMatrixWorld');
  if(own&&c.updateMatrixWorld!==SETTLED&&!c.updateMatrixWorld.liveWhenShown)continue;
  if(!own&&!c.isBone&&!c.isSkinnedMesh){watchTransform(c,handSet);n++;}walk(c);}};
 walk(scene);return n;
}

// The walk bands also contain live, local installations. Three would visit
// each of their parts, including whole rooms behind the camera. Reject a
// branch only when the box enclosing *all* of Three's own culling spheres
// misses the current frustum. No distance, occlusion, or room assumptions.
//
// A branch can animate, change parent or acquire children. Before a skip,
// validate all inputs of the box, including hidden parts. On any change
// permanently hand it back to Three. The visibility change lasts for the
// main draw only. watchTransform forces the first update on re-entry.
export function prepareFeatureView(scene){
 const entries=[],hidden=[],box=new T.Box3(),shape=new T.Sphere(),clip=new T.Matrix4(),frustum=new T.Frustum();
 const testable=o=>o.matrixAutoUpdate&&o.matrixWorldAutoUpdate&&o.pivot==null&&
  (o===scene||o.updateMatrixWorld.liveWhenShown)&&!o.userData.keepLive;
 function record(o,branch){
  const p=o.position,q=o.quaternion,s=o.scale;
  return {o,p,q,s,update:o.updateMatrixWorld,parent:o.parent,count:branch?o.children.length:-1,x:p.x,y:p.y,z:p.z,
   qx:q._x,qy:q._y,qz:q._z,qw:q._w,sx:s.x,sy:s.y,sz:s.z,sphere:null};
 }
 function current(list){
  for(let i=0;i<list.length;i++){
   const a=list[i],o=a.o,p=a.p,q=a.q,s=a.s;
   if(o.parent!==a.parent||a.count>=0&&a.count!==o.children.length||
      p.x!==a.x||p.y!==a.y||p.z!==a.z||q._x!==a.qx||q._y!==a.qy||q._z!==a.qz||q._w!==a.qw||
      s.x!==a.sx||s.y!==a.sy||s.z!==a.sz||!o.matrixAutoUpdate||!o.matrixWorldAutoUpdate||o.pivot!=null||
      o!==scene&&o.updateMatrixWorld!==a.update)return false;
   if(a.sphere){
    const b=o.boundingSphere===undefined?o.geometry?.boundingSphere:o.boundingSphere;
    if(!o.frustumCulled||!b||!b.equals(a.sphere))return false;
   }
  }
  return true;
 }
 function include(root){
  if(!root.children.length||!testable(root)||root.isBone||root.isSkinnedMesh)return;
  const bounds=new T.Box3(),checks=[];
  for(let p=root.parent;p;p=p.parent){
   if(!testable(p))return;
   checks.push(record(p,false));
  }
  let ok=true,n=0;
  root.updateWorldMatrix(true,true);
  root.traverse(o=>{
   if(!ok)return;
   if(!testable(o)||o.isLight||o.isSprite||o.isLOD||o.isBone||o.isSkinnedMesh||o.isBatchedMesh){ok=false;return;}
   const a=record(o,true);checks.push(a);
   if(!o.isMesh&&!o.isLine&&!o.isPoints)return;
   if(!o.frustumCulled){ok=false;return;}
   // Never initialize an animated instance cloud's culling sphere here.
   // The first pose of the koi, for example, is set by the first tick.
   if(o.isInstancedMesh&&(!o.boundingSphere||o.instanceMatrix.usage!==T.StaticDrawUsage)){ok=false;return;}
   const g=o.boundingSphere===undefined?o.geometry:o;
   if(g.boundingSphere===null)g.computeBoundingSphere();
   if(!Number.isFinite(g.boundingSphere?.radius)||g.boundingSphere.isEmpty()){ok=false;return;}
   a.sphere=g.boundingSphere.clone();
   bounds.union(shape.copy(a.sphere).applyMatrix4(o.matrixWorld).getBoundingBox(box));n++;
  });
  if(ok&&n>=3)entries.push({root,bounds:bounds.expandByScalar(.1),checks});
  else if(!ok)for(const child of root.children)include(child);
 }
 for(const group of scene.children){
  if(group.name.startsWith('Walk_band_'))for(const root of group.children)include(root);
  else if(/^(Great_cat_tree|Toybox_park|Ship garden |Sky garden |Clubhouse)/.test(group.name))include(group);
 }
 return function drawFeatures(camera,render){
  if(hidden.length||scene.overrideMaterial||camera.isArrayCamera)return render();
  if(camera.matrixWorldAutoUpdate)camera.updateWorldMatrix(true,false);
  frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth);
  try{
   for(let i=entries.length-1;i>=0;i--){
    const e=entries[i],root=e.root;
    if(!root.visible||!root.parent?.visible||frustum.intersectsBox(e.bounds))continue;
    if(!current(e.checks)){entries[i]=entries[entries.length-1];entries.pop();continue;}
    root.visible=false;hidden.push(root);
   }
   return render();
  }finally{
   for(const root of hidden)root.visible=true;
   hidden.length=0;
  }
 };
}
