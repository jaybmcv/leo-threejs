import {addPhase6Architecture,attachDistantArchitecture} from './atrium-architecture.js';
import {registerAtriumArchitecture} from './atrium-visibility.js';
import {retireLegacySkinGeometry} from './skin-retirement.js';
import {flightApertureFootprints} from '../plan/bow-glazing-v2.js';
import {ownerFootprint} from '../plan/envelope-ownership-v2.js';
import {worldPoint} from '../plan/hull-skin-v2.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';
import layout from '../plan/selected-layout.js';
import {distanceToSegment} from '../plan/geometry-v2.js';
import {placements,cabinKey} from './cabins.js';
import {mergeBoxes,metal,glass,lining,floor,polygonGeometry} from './geometry.js';
import {yieldEvery} from './yield-to-page.js';
import {loungeShoulderFootprints} from './lounge-shoulders.js';
export function facadeVolumeMasks(lo,hi){const masks=[];for(const r of layout.rooms.filter(r=>!r.aggregate&&r.y<hi&&r.y+r.height>lo)){for(const s of r.envelope||[{rise:0,height:r.height,polygon:r.polygon}])if(r.y+s.rise<hi&&r.y+s.rise+s.height>lo)masks.push(s.polygon);}for(const p of layout.hullPrototypes?.prototypes||[]){const a=Math.max(0,lo-p.chart.origin[1]),b=Math.min(p.rect[3],hi-p.chart.origin[1]);if(b<=a)continue;masks.push(...flightApertureFootprints(p,lo,hi));for(const y of [a,(a+b)/2,b]){const poly=ownerFootprint(p,y).map(q=>{const w=worldPoint(p.chart,q);return[w[0],w[2]];});if(poly.length>2)masks.push(poly);}}masks.push(...loungeShoulderFootprints(lo,hi));return masks;}
// The terrace plates stand in for deck slabs whose bands are not drawn, so where a slab does draw they repeat its edges.
// They sit 6 mm inside them instead (each ring moved toward its own interior by `by`, a negative `by` growing it, every
// corner along its mitre), wholly within the slab that draws, never in the plane of its fascias.
const FACADE_INSET=.006;
function insetRing(ring,by){const pts=ring.filter((p,i)=>{const q=ring[(i+1)%ring.length];return Math.hypot(q[0]-p[0],q[1]-p[1])>1e-6;}),n=pts.length;if(n<3)return ring;let area=0;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];area+=a[0]*b[1]-b[0]*a[1];}const s=Math.sign(area),normal=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[-s*(b[1]-a[1])/l,s*(b[0]-a[0])/l];};return pts.map((p,i)=>{const n1=normal(pts[(i+n-1)%n],p),n2=normal(p,pts[(i+1)%n]),k=by/Math.max(.1,1+n1[0]*n2[0]+n1[1]*n2[1]);return[p[0]+(n1[0]+n2[0])*k,p[1]+(n1[1]+n2[1])*k];});}
export function facadeSlabMasks(d){return [...d.slab.holes.map(h=>h.polygon),...facadeVolumeMasks(d.y-.215,d.y-.015)];}
export function attachFacade(ship,scene,{authority=null}={}){
 const root=new T.Group();root.name='V2_atrium_facade';root.userData.noCollide=true;const caps=[],fronts=[],panes=[];
 for(const c of placements().filter(c=>c.view==='atrium')){
  const at=(u,y,v)=>new T.Vector3(u,y,v).applyMatrix4(c.matrix).toArray(),sign=cabinKey(c).includes('--')?-1:1;
  caps.push([[3.18,.16,.22],at(0,0,-sign*3.7),c.yaw],[[3.18,.12,.2],at(0,3.4,-sign*3.7),c.yaw]);
  fronts.push([[.12,3.4,.16],at(-1.53,1.7,-sign*3.7),c.yaw],[[.12,3.4,.16],at(1.53,1.7,-sign*3.7),c.yaw]);
  panes.push([[3.06,3.15,.035],at(0,1.7,-sign*3.68),c.yaw]);
 }
 mergeBoxes(root,'V2_facade_balconies',caps,metal);mergeBoxes(root,'V2_facade_piers',fronts,lining);mergeBoxes(root,'V2_facade_glass',panes,glass);
 const simple=poly=>{const pts=[...poly,poly[0]],reduce=p=>{if(p.length<3)return p;const a=p[0],b=p.at(-1),dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;let best=.1,index=-1;for(let i=1;i<p.length-1;i++){const t=l?Math.max(0,Math.min(1,((p[i][0]-a[0])*dx+(p[i][1]-a[1])*dz)/l)):0,dist=Math.hypot(p[i][0]-a[0]-t*dx,p[i][1]-a[1]-t*dz);if(dist>best){best=dist;index=i;}}return index<0?[a,b]:[...reduce(p.slice(0,index+1)).slice(0,-1),...reduce(p.slice(index))];};return reduce(pts).slice(0,-1);};
 // Preserve every real slab void, including public rooms spanning intermediate decks.
 const plates=layout.decks.filter(d=>d.number>=7).map(d=>polygonGeometry(insetRing(simple(d.slab.outline),FACADE_INSET),facadeSlabMasks(d).map(h=>insetRing(h,-FACADE_INSET)),d.y-.015,.20));const roof=layout.decks.at(-1);plates.push(polygonGeometry(simple(roof.slab.outline),[...facadeVolumeMasks(roof.y+3.62,roof.y+3.72),roof.atrium.outline],roof.y+3.72,.1));const slab=new T.Mesh(mergeGeometries(plates),floor);slab.name='V2_facade_terraces_and_atrium_roof';root.add(slab);plates.forEach(g=>g.dispose());
 const frontsUpper=[];for(const r of layout.rooms.filter(r=>r.deck>=16&&!r.aggregate)){const p=r.polygon,min=Math.min(...p.map(p=>Math.abs(p[1])));for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if(![r.door,...(r.galleryDoors||[])].filter(Boolean).some(d=>distanceToSegment([d.center[0],d.center[2]],a,b)<.2))continue;const len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len,doors=[r.door,...(r.galleryDoors||[])].filter(Boolean).map(d=>({...d,t:(d.center[0]-a[0])*ux+(d.center[2]-a[1])*uz})).filter(d=>d.t>=0&&d.t<=len&&Math.abs((d.center[0]-a[0])*uz-(d.center[2]-a[1])*ux)<.2),events=[...new Set([0,len,...doors.flatMap(d=>[Math.max(0,d.t-d.width/2),Math.min(len,d.t+d.width/2)])])].sort((a,b)=>a-b);for(let k=1;k<events.length;k++){const lo=events[k-1],hi=events[k],mid=(lo+hi)/2,cuts=doors.filter(d=>Math.abs(mid-d.t)<d.width/2).map(d=>[Math.max(r.y,d.center[1]),Math.min(r.y+r.height,d.center[1]+2.5)]).sort((a,b)=>a[0]-b[0]),spans=[];let bottom=r.y;for(const [c0,c1] of cuts){if(c0>bottom)spans.push([bottom,c0]);bottom=Math.max(bottom,c1);}if(bottom<r.y+r.height)spans.push([bottom,r.y+r.height]);for(const [y0,y1] of spans)if(hi-lo>.001&&y1-y0>.001)frontsUpper.push([[hi-lo,y1-y0,.06],[a[0]+ux*mid,(y0+y1)/2,a[1]+uz*mid],-Math.atan2(uz,ux)]);}}}mergeBoxes(root,'V2_upper_atrium_fronts',frontsUpper,glass);
 addPhase6Architecture(ship,root,layout);
 // All tiers always draw in a bounded architectural layer; full fitted interiors retain narrow deck-band culling.
 root.traverse(o=>{o.frustumCulled=false;});scene.add(root);if(ship.exterior||authority)ship.v2FacadeRetirement=retireLegacySkinGeometry(ship,layout,{root,authority,actors:false});attachDistantArchitecture(ship,root);registerAtriumArchitecture(root);registerAtriumArchitecture(ship.v2Haze);ship.facade=root;return root;
}

// Retain source objects for inspection without traversing 250k hidden authoring meshes every frame.
export function isolateStaticWorld(ship,scene){ship.root.updateMatrixWorld(true);const live=[],visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};ship.root.traverse(o=>{if((o.isMesh&&!o.userData.baked||o.isLight)&&visible(o))live.push({o,parent:o.parent});});const root=new T.Group();root.name='V2_live_source_draws';scene.add(root);const groups=new Map();for(const {o,parent} of live){let g=groups.get(parent);if(!g){g=new T.Group();g.name=parent.name;root.add(g);groups.set(parent,g);}g.attach(o);}ship.root.removeFromParent();ship.liveDraws=root;return root;}

// three r185 decides whether a batch needs a new shader by reading `colorTexture`, which BatchedMesh stores as
// `_colorsTexture`; undefined is never null, so every batched draw rebuilt its shader parameters and cache key to
// find the same program again (about 0.9 ms of CPU a frame in the arrival hall). Answer with the stored texture.
if(!('colorTexture' in T.BatchedMesh.prototype))Object.defineProperty(T.BatchedMesh.prototype,'colorTexture',{configurable:true,get(){return this._colorsTexture;}});

// Low-deck architecture has many 40 m chunks sharing exactly one finish.
// Cache opaque multi-draw lists within each band. Batch bounds and band visibility
// stay active; the GPU clips offscreen chunks without rebuilding indirect data
// every frame. Source meshes stay available
// for inspection; collisions and transparent sorting are unchanged.
// The vertices a geometry's index uses, in the order it first uses them, and where each one goes. Typed arrays the size
// of the vertex list when the index covers much of it (the phone ship's own geometries: a Map and Array.from over its
// 14 million indices were most of a 15 s batching); a Map when it uses a few of a big shared pool (the desktop ship's
// pieces), where arrays the pool's size for every piece took longer still.
const sparse=source=>source.index.count*4<source.attributes.position.count;
// `scratch` ({remap}), kept by a caller that compacts many pieces of one pool, holds one array the size of the biggest
// vertex list met so far, all -1 between calls: each call marks the vertices it uses and clears them after (release). The
// desktop's band merge (phone-bands.js) compacts about 2,000 meshes of the 6.2 million-vertex pool, where the Set and
// Map took about a second.
function usedVertices(source,scratch=null){
 const index=source.index.array,n=source.attributes.position.count;
 if(!sparse(source)){const remap=new Int32Array(n).fill(-1),ids=new Uint32Array(n);let k=0,i=0;
  for(;i<index.length;i++){const v=index[i];if(v>=n)break;if(remap[v]<0){remap[v]=k;ids[k++]=v;}}
  if(i===index.length)return {ids:ids.subarray(0,k),remap};}
 // Unsigned indices only: a negative one (none in the ship) keeps what the Map made of it.
 else if(scratch&&(index instanceof Uint32Array||index instanceof Uint16Array||index instanceof Uint8Array)){if(!(scratch.remap?.length>=n))scratch.remap=new Int32Array(n).fill(-1);
  const remap=scratch.remap,ids=new Uint32Array(Math.min(index.length,n));let k=0,i=0;
  for(;i<index.length;i++){const v=index[i];if(v>=n)break;if(remap[v]<0){remap[v]=k;ids[k++]=v;}}
  const release=()=>{for(let j=0;j<k;j++)remap[ids[j]]=-1;};
  if(i===index.length)return {ids:ids.subarray(0,k),remap,release};release();}
 // The Map also takes an index past the vertex list, copying what lies there as the version before did.
 const ids=Array.from(new Set(index)),remap=new Map(ids.map((id,i)=>[id,i]));return {ids,at:v=>remap.get(v)};
}
// `bounds: false` leaves out the bounds, for a copy only read for its arrays.
export function compactRenderGeometry(source,{scratch=null,bounds=true}={}){
 const g=new T.BufferGeometry(),used=source.index?usedVertices(source,scratch):null;
 try{
  const count=used?used.ids.length:source.attributes.position.count;
  for(const[name,a]of Object.entries(source.attributes)){const s=a.itemSize,from=a.array,values=new from.constructor(count*s);
   if(!used)values.set(from.subarray(0,count*s));else for(let i=0;i<count;i++){const o=used.ids[i]*s;for(let k=0;k<s;k++)values[i*s+k]=from[o+k];}
   g.setAttribute(name,new T.BufferAttribute(values,s,a.normalized));}
  // The index type three's setIndex picks for these values.
  if(used){const index=source.index.array,out=new (count>65535?Uint32Array:Uint16Array)(index.length);if(used.remap)for(let i=0;i<index.length;i++)out[i]=used.remap[index[i]];else for(let i=0;i<index.length;i++)out[i]=used.at(index[i]);g.setIndex(new T.BufferAttribute(out,1));}
 }finally{used?.release?.();}
 if(bounds){g.computeBoundingBox();g.computeBoundingSphere();}return g;
}
// `allBands` (the phone ship) batches every band, not only the low decks. `cull` culls each chunk: its draw list then
// changes every frame, and on a Galaxy S9 lettering jumped about the screen (chunks drawn with another's matrix), so the
// phone ship leaves it off. `hidden` is called with each source once it is copied and hidden; `skip` names bands left
// alone (the phone ship's deck bands, merged by src/v2/phone-bands.js).
export async function batchLowDeckDraws(baked,renderer,{allBands=false,cull=false,hidden=null,skip=null}={}){
 // Yields to the page about every 12 ms: a timer per chunk waited at least 4 ms each, 20 s over every band's chunks.
 const yieldWork=yieldEvery();
 const t0=performance.now(),proof={enabled:renderer.extensions.has('WEBGL_multi_draw'),batches:0,sources:0,vertices:0,triangles:0};
 // A BatchedMesh needs its own shader variant. Sharing a material with the plain meshes left in the bands switched the
 // program back and forth (and rebuilt its parameters) on every draw, so each batch gets one copy per material.
 const batchMaterials=new Map(),batchMaterial=m=>{let c=batchMaterials.get(m);if(!c){c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;batchMaterials.set(m,c);}return c;};
 proof.fallback=!proof.enabled;
 // Without WEBGL_multi_draw, merge each compatible low-deck material bucket.
 // This trades per-chunk frustum culling for bounded draw submission on phones.
 for(const group of baked.bands.values()){
  const {band,top=band}=group.userData;if(!allBands&&(band< -1||top>4)||skip?.(group))continue;
  const buckets=new Map();
  for(const o of [...group.children]){
   const m=o.material,g=o.geometry;
   if(!o.isMesh||o.isInstancedMesh||o.isBatchedMesh||!g?.attributes.position||Array.isArray(m)||m.transparent||m.opacity<1||m.isShaderMaterial||m.name.startsWith('P4_menu_deck_'))continue;
   const attributes=Object.entries(g.attributes).map(([k,a])=>k+':'+a.itemSize+':'+a.normalized).sort().join(',');
   const key=m.uuid+'|'+o.renderOrder+'|'+attributes;let list=buckets.get(key);if(!list)buckets.set(key,list=[]);list.push(o);
  }
  for(const list of buckets.values()){
   if(list.length<3)continue;
   const compact=[];for(const o of list){compact.push(compactRenderGeometry(o.geometry));await yieldWork();}const vertices=compact.reduce((s,g)=>s+g.attributes.position.count,0),indices=compact.reduce((s,g)=>s+(g.index?.count||g.attributes.position.count),0);
   if(proof.fallback){for(let i=0;i<compact.length;i++)compact[i].applyMatrix4(list[i].matrix);const merged=mergeGeometries(compact),mesh=new T.Mesh(merged,list[0].material);mesh.name='V2_low_deck_merged_'+list[0].material.name;mesh.renderOrder=list[0].renderOrder;mesh.userData={noCollide:true,renderOnly:true,sources:list.map(o=>o.uuid)};for(const o of list){o.visible=false;hidden?.(o);}group.add(mesh);compact.forEach(g=>g.dispose());proof.batches++;proof.sources+=list.length;proof.vertices+=vertices;proof.triangles+=indices/3;await yieldWork();continue;}
   const batch=new T.BatchedMesh(list.length,vertices,indices,batchMaterial(list[0].material));batch.name='V2_low_deck_batch_'+list[0].material.name;batch.sortObjects=false;batch.perObjectFrustumCulled=cull;batch.renderOrder=list[0].renderOrder;
   batch.userData={noCollide:true,renderOnly:true,sources:list.map(o=>o.uuid)};
   for(let i=0;i<list.length;i++){const o=list[i],g=batch.addGeometry(compact[i]),id=batch.addInstance(g);batch.setMatrixAt(id,o.matrix);o.visible=false;hidden?.(o);compact[i].dispose();}
   batch.computeBoundingBox();batch.computeBoundingSphere();group.add(batch);
   proof.batches++;proof.sources+=list.length;proof.vertices+=vertices;proof.triangles+=indices/3;await yieldWork();
  }
 }
 proof.ms=Math.round(performance.now()-t0);return proof;
}

// The atrium paving and the native tower/transit slabs share y=-19.7.
// A small visual-only separation is robust with logarithmic fragment depth,
// unlike polygonOffset. Physical support and the 5 cm hull rule are unchanged.
// The lift cores' copy (P6_tower_architecture, atrium-architecture.js) gets one too. Its sources leave the walk's bake, so
// it skips the bake's coplanar nudges (src/walk/render-bake.js), yet its faces lie in the planes of band parts around
// the cores: the landings' tops and undersides on the transit and deck floors, the forward stair-well slab edges on the
// stair walls. Drawn together they z-fought (the flicker of #267/#272). It sits 5.5 mm low and 2.5 mm along x and z, so
// each shared plane has one winner: walked floors keep the bands' finish on top, and the landings show one underside
// from below. Half millimetres keep it clear of every whole-millimetre layer around it (the bake's 2 mm nudges, the
// paving's 6 mm, copy faces 7 mm up beside the aft stairs, which 7 mm down put onto the flights' own faces). The aft
// stair flights (P6_tower_stairs, #258) stay put.
const TOWER_SEPARATION=[.0025,-.0055,.0025];
export function separateAtriumPaving(ship){
 ship.facade?.traverse(o=>{if(!o.isMesh||o.name!=='P6_tower_architecture'||o.userData.renderSeparation)return;
  o.applyMatrix4(new T.Matrix4().makeTranslation(...TOWER_SEPARATION));o.userData.renderSeparation=[...TOWER_SEPARATION];o.updateWorldMatrix(true,false);});
 const paving=ship.facade?.getObjectByName('P6_atrium_floor_actual');
 if(!paving||paving.userData.renderSeparation)return;
 paving.applyMatrix4(new T.Matrix4().makeTranslation(0,.006,0));
 // The fixed matrix changes before the lawn and distant copy read it.
 paving.userData.renderSeparation=.006;paving.updateWorldMatrix(true,false,true);
}
