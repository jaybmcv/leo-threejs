import {memberPieces} from './member-pieces.js';
import * as T from 'three';
import {indexedDrawBox} from './indexed-draw-box.js';
import {desktopRunSet} from './draw-runs.js';
import {positionsKept} from './shader-hooks.js';
// Keep every original ordering constraint for overlapping volume pairs. Only
// costs whose order cannot affect a depth sample may move next to a sibling.
export function mightOverlap(a,b){
 if(!a.box.intersectsBox(b.box))return false;
 if(!a.fine&&!b.fine)return true;
 // Every source triangle, including its third corner, is inside one of these
 // padded boxes. A separating gap preserves all opaque depth outcomes.
 if(a.fine&&b.fine){for(const r of a.fine)for(const q of b.fine)if(r.intersectsBox(q))return true;return false;}
 return (a.fine||b.fine).some(q=>q.intersectsBox(a.fine?b.box:a.box));
}
export function packetOrder(rows){
 const n=rows.length,out=[],indeg=new Uint16Array(n),edges=Array.from({length:n},()=>[]),used=new Uint8Array(n),count=new Map();
 for(let i=0;i<n;i++){const r=rows[i];count.set(r.key,(count.get(r.key)||0)+1);for(let j=0;j<i;j++)if(mightOverlap(r,rows[j])){edges[j].push(i);indeg[i]++;}}
 let active=null;
 for(let round=0;round<n;round++){let best=-1,score=-1;
  for(let i=0;i<n;i++){if(used[i]||indeg[i])continue;const key=rows[i].key,v=key&&key===active?3:key&&count.get(key)>1?1:0;if(v>score){score=v;best=i;}if(v===3)break;}
  if(best<0)throw Error('cyclic original render order');const r=rows[best];used[best]=1;active=r.key;count.set(active,count.get(active)-1);out.push(best);for(const i of edges[best])indeg[i]--;
 }return out;
}
// Schedule independent opaque items across the vertex pools they actually share.
export function poolOrder(rows){
 const n=rows.length,edges=Array.from({length:n},()=>[]),degree=new Uint16Array(n),keys=rows.map(r=>r.keys?.length?r.keys:r.key?[r.key]:[]);
 for(let i=0;i<n;i++)for(let j=0;j<i;j++)if(mightOverlap(rows[i],rows[j])){edges[j].push(i);degree[i]++;}
 function cost(plan){let live=[],runs=0;for(const i of plan){const k=keys[i],both=live.filter(x=>k.includes(x));if(both.length)live=both;else{runs++;live=k;}}return runs;}
 let answer=packetOrder(rows),best=cost(answer);
 for(let mode=0;mode<3;mode++){
  const deg=degree.slice(),out=[],ready=new Set();for(let i=0;i<n;i++)if(!deg[i])ready.add(i);
  let live=[];while(ready.size){
   const freq=new Map();for(const i of ready)for(const k of keys[i])freq.set(k,(freq.get(k)||0)+1);
   let pick=-1,high=-Infinity;
   for(const i of ready){const k=keys[i],both=k.filter(x=>live.includes(x)),available=both.length?both:k;
    let f=0,unlock=0;for(const id of available)f=Math.max(f,freq.get(id));
    for(const j of edges[i])if(deg[j]===1)unlock+=keys[j].some(x=>available.includes(x))?4:1;
    const score=(both.length?100000:0)+(mode===1?unlock*3+f:mode===2?f*3+unlock:f*2+Math.min(unlock,5))-i*.0001;
    if(score>high){high=score;pick=i;}
   }
   const both=live.filter(k=>keys[pick].includes(k));live=both.length?both:keys[pick];out.push(pick);ready.delete(pick);
   for(const j of edges[pick])if(!--deg[j])ready.add(j);
  }
  const v=cost(out);if(out.length===n&&v<best){best=v;answer=out;}
 }return answer;
}
export function opaquePacketOrder(renderer,scene,records,secondary,active,detail=false,alternatives=null,instanceRecords=null){
 const list=renderer.renderLists.get(scene,0),sort=list.sort,cache=new WeakMap(),sets=new WeakMap(),last=new Map();let serial=0,kid=0;
 const O=T.Object3D.prototype,M=T.Material.prototype,shapeCache=new WeakMap();
 function full(p){if(!p?.array||p.isInterleavedBufferAttribute||p.itemSize!==3||p.count>250000||p.usage!==T.StaticDrawUsage)return null;
  let r=shapeCache.get(p);if(!r||r.version!==p.version){r={version:p.version,box:new T.Box3().setFromBufferAttribute(p)};shapeCache.set(p,r);}return r.box;}
 function row(ref,cam){
  const {object:o,geometry:g,material:m,group}=ref;
  if(!o.isMesh||o.isInstancedMesh&&(!detail&&!desktopRunSet.has(o)||o.count>1024||o.morphTexture||!o.instanceMatrix?.array||o.count>o.instanceMatrix.count)||o.isBatchedMesh||o.isSkinnedMesh||!g||g.isInstancedBufferGeometry||Object.keys(g.morphAttributes).length||o.onBeforeRender!==O.onBeforeRender||o.onAfterRender!==O.onAfterRender||
   m.onBeforeRender!==M.onBeforeRender||m.clippingPlanes?.length||!(m.isMeshStandardMaterial||m.isMeshBasicMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial)||m.transparent||m.transmission||m.wireframe||m.stencilWrite||m.polygonOffset||m.alphaHash||m.displacementMap||!m.colorWrite||!m.depthTest||!m.depthWrite||m.blending!==T.NormalBlending&&m.blending!==T.NoBlending||m.depthFunc!==T.LessEqualDepth&&m.depthFunc!==T.LessDepth||!positionsKept(m)&&!m.onBeforeCompile?.shipPlateOffsets)return null;
  const ix=g.index,p=g.attributes.position;if(!p)return null;let r=cache.get(ref);
  const inst=o.isInstancedMesh&&instanceRecords?.get(o)?.set,run=desktopRunSet.get(o),set=inst||run||records.get(o)?.set||secondary?.get(o)?.set;let key=null;if(set){if(!sets.has(set))sets.set(set,++kid);key=inst?['I',sets.get(set),m.type,!!m.map,m.side,m.onBeforeCompile?.finishLight?.uCorner?.value?.id??'',o.receiveShadow].join('/'):run?'R'+sets.get(set):[sets.get(set),m.type,m.map?.id,m.side,m.onBeforeCompile?.finishAtlas?.id??'',o.receiveShadow].join('/');}
  const keys=[];if(alternatives&&!run&&!inst){for(const set of [alternatives.get(o)?.set,records.get(o)?.set,secondary?.get(o)?.set])if(set){
   if(!sets.has(set))sets.set(set,++kid);const id=[sets.get(set),m.type,m.side,m.transparent,!!m.alphaTest,!!m.normalMap,o.receiveShadow].join('/');if(!keys.includes(id))keys.push(id);
  }}else if(key)keys.push(key);const altKey=keys.join('|');
  if(!r||r.g!==g||r.o!==o||r.m!==m||r.key!==key||r.altKey!==altKey||r.p!==p||r.pv!==p.version||r.ix!==ix||r.iv!==ix?.version||r.a!==g.drawRange.start||r.b!==g.drawRange.count||r.c!==group?.start||r.d!==group?.count||r.inst!==o.instanceMatrix||r.instV!==o.instanceMatrix?.version||r.instN!==o.count||!r.mat.equals(o.matrixWorld)){
   const shape=indexedDrawBox(g,group,true)||full(p);if(!shape||shape.isEmpty())return null;
   let box=shape.clone();if(o.isInstancedMesh){const part=new T.Box3(),mat=new T.Matrix4();box.makeEmpty();for(let i=0;i<o.count;i++){o.getMatrixAt(i,mat);box.union(part.copy(shape).applyMatrix4(mat));}}box.applyMatrix4(o.matrixWorld).expandByScalar(.20);if(!Number.isFinite(box.min.x+box.min.y+box.min.z+box.max.x+box.max.y+box.max.z))return null;
   const fine=detail&&!group&&(alternatives||!m.onBeforeCompile?.shipPlateOffsets)?memberPieces(o,!!alternatives)?.boxes?.map(b=>b.clone().expandByScalar(.20)):null;
   r={g,o,m,key,fine,keys,altKey,inst:o.instanceMatrix,instV:o.instanceMatrix?.version,instN:o.count,p,pv:p.version,ix,iv:ix?.version,a:g.drawRange.start,b:g.drawRange.count,c:group?.start,d:group?.count,mat:o.matrixWorld.clone(),box,stamp:++serial};cache.set(ref,r);
  }return r;
 }
 list.sort=function(){sort.apply(this,arguments);if(!active()||renderer.clippingPlanes?.length||!renderer.capabilities.reversedDepthBuffer&&!renderer.capabilities.logarithmicDepthBuffer)return;
  const refs=this.opaque;let start=0,rows=[],previous;
  function finish(){if(rows.length<3){rows=[];return;}let keys=new Set(),use=false;for(const r of rows)if(r.key){if(keys.has(r.key)){use=true;break;}keys.add(r.key);}
   if(use||alternatives&&rows.some(r=>r.keys.length)){const sig=rows.map(r=>r.stamp).join('.');let order=last.get(sig);if(!order){order=alternatives?poolOrder(rows):packetOrder(rows);if(last.size>=240)last.delete(last.keys().next().value);last.set(sig,order);}
    const raw=refs.slice(start,start+rows.length);for(let k=0;k<order.length;k++)refs[start+k]=raw[order[k]];}rows=[];
  }
  for(let i=0;i<refs.length;i++){const ref=refs[i],r=row(ref);if(!r||rows.length&&(previous.groupOrder!==ref.groupOrder||previous.renderOrder!==ref.renderOrder||rows.length>=100)){finish();start=i;}
   if(r){if(!rows.length)start=i;rows.push(r);}previous=ref;}finish();
 };
}
