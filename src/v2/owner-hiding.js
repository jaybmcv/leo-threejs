import {opticalReceipts,translatedReceiver} from './optical-receipts.js';
import {visibleGuideRun} from './visible-guide-run.js';
import {openOptics,liveRoomOptics} from './room-optics.js';
// Owner hiding: drawables proven hidden from every eye in a 2 m camera cell (src/v2/owner-proof.js), baked by
// scripts/walk-owner-bake.mjs for one exact walk build and configuration (the key), or carried to it from the last full
// bake by scripts/walk-owner-carry.mjs once a bake page of that build read the same rows and passed the same self-check,
// and hidden by the walk around its main render call: for the main camera only, and only while what proved them hidden is itself drawn. Cells are the atrium
// PVS grid (atrium-pvs.js). Anything the walk cannot match exactly is not used: nothing is hidden on its account.
import {Frustum,Matrix4,LessDepth,LessEqualDepth,NormalBlending,NoBlending} from 'three';
import {PVS_GRID} from './atrium-pvs.js';

const PV=PVS_GRID;
export const OWNER_BAKE_VERSION=2;
// The key: bake format, the walk script (its name carries its content hash) and the scene's build configuration. A bake
// for this exact script, proven or carried and checked on it: what the proofs themselves depend on is in
// scripts/walk-owner-carry-rows.mjs.
export const ownerKey=(scriptName,config='')=>OWNER_BAKE_VERSION+'.'+scriptName+'.'+config;
// The bake file for a walk script: walk.<hash>.js -> walk-owner-bake.<hash>.json beside it.
export const ownerBakeFile=scriptName=>{const m=/^walk\.([0-9a-z]+)\.js$/i.exec(scriptName||'');return m?`walk-owner-bake.${m[1]}.json`:null;};
// What the build writes beside a walk script until a bake replaces it: hides nothing, and spares a 404.
export const emptyOwnerBake=(scriptName,config='')=>({version:OWNER_BAKE_VERSION,key:ownerKey(scriptName,config),grid:{x0:PV.x0,z0:PV.z0,step:PV.step,y0:PV.y0},nearMargin:0,parts:[],conds:[],entries:[],blocks:[]});
export const ownerCell=p=>[Math.round((p.x-PV.x0)/PV.step),Math.floor((p.y-PV.y0)/2),Math.round((p.z-PV.z0)/PV.step)];

// A drawable's identity across loads of one build: its path from the scene as [name, place among same-named siblings]
// steps (runtime-made meshes get fresh uuids every load; their names and order do not change).
export function ownerPath(o,scene){
 const steps=[];
 for(let q=o;q&&q!==scene;q=q.parent){let k=0;if(q.parent)for(const s of q.parent.children){if(s===q)break;if(s.name===q.name)k++;}steps.push([q.name||'',k]);}
 return JSON.stringify(steps.reverse());
}
const hash=text=>{let h=0x811c9dc5;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,0x01000193);}return (h>>>0).toString(36);};
const fixed=a=>Array.from(a,v=>Math.round(v*1e4)).join(',');
// What a drawable was when baked. A mesh: draw counts and range, materials, its whole world transform and, unless it is a
// merged deck piece (whose bounds the walk rewrites as decks show), its local bounds; an instanced mesh adds every slot's
// matrix: for a cabin mesh (userData.near), every cabin it may show (near.all), not the ones packed in now, which follow
// the walker (the walk checks the cabins shown each frame against those proven). A group: its children's names. A part
// that no longer matches is not used.
export function ownerPrint(o,world=o.matrixWorld){
 if(!o.isMesh)return 'g'+hash(o.children.map(c=>c.name+'|'+c.type).join(';'));
 const g=o.geometry,count=g.index?g.index.count:g.attributes.position?.count??0,mats=[o.material].flat().map(m=>[m?.type,m?.name,m?.side,m?.transparent?1:0,m?.visible===false?0:1].join(':')).join(',');
 let bounds='';if(!o.userData.sources){if(!g.boundingBox&&g.attributes.position?.array)g.computeBoundingBox();if(!g.boundingBox)return null;bounds=fixed([...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray()]);}
 const slots=!o.isInstancedMesh?'':o.userData.near?hash('near|'+o.userData.near.all.map(m=>fixed(m.elements)).join(';')):hash(fixed(o.instanceMatrix.array.subarray(0,o.count*16)));
 return 'm'+hash([count,g.drawRange.start,g.drawRange.count,mats,fixed(world.elements),bounds,slots,o.userData.sources?.length??0].join('|'));
}
// Where it will be drawn: its world matrix worked out from the transforms above it as Object3D.updateMatrix and
// updateWorldMatrix do, writing nothing. The walk skips a hidden branch's matrix update, so its world matrix may be stale;
// a node whose world matrix is set by hand (matrixWorldAutoUpdate off) counts as it is.
const LOCAL=new Matrix4();
function worldNow(o,out=new Matrix4()){
 const chain=[];let q=o;for(;q&&q.matrixWorldAutoUpdate!==false;q=q.parent)chain.push(q);
 if(q)out.copy(q.matrixWorld);else out.identity();
 for(let i=chain.length-1;i>=0;i--){const n=chain[i];
  if(n.matrixAutoUpdate){LOCAL.compose(n.position,n.quaternion,n.scale);const c=n.pivot;
   if(c){const e=LOCAL.elements;e[12]+=c.x-e[0]*c.x-e[4]*c.y-e[8]*c.z;e[13]+=c.y-e[1]*c.x-e[5]*c.y-e[9]*c.z;e[14]+=c.z-e[2]*c.x-e[6]*c.y-e[10]*c.z;}}
  else LOCAL.copy(n.matrix);
  out.multiply(LOCAL);}
 return out;
}
// Its print where it will be drawn, not where its world matrix last put it.
export const printNow=o=>ownerPrint(o,o.isMesh?worldNow(o):o.matrixWorld);
// How far the near plane's corners lie from the eye (null for a camera the bake does not cover).
export function nearCorner(camera){
 if(!camera?.isPerspectiveCamera)return null;const t=Math.tan((camera.getEffectiveFOV?camera.getEffectiveFOV():camera.fov)*Math.PI/360);
 return camera.near*Math.sqrt(1+t*t*(1+camera.aspect*camera.aspect));
}

// The data must be whole before any of it is used.
const ints=(a,max)=>Array.isArray(a)&&a.every(v=>Number.isInteger(v)&&v>=0&&v<max);
function valid(d){
 const strs=a=>Array.isArray(a)&&a.every(r=>Array.isArray(r)&&r.length>=2&&r.length<=3&&r.every(v=>typeof v==='string'));
 if(!strs(d.parts)||!strs(d.conds)||!Array.isArray(d.entries)||!Array.isArray(d.blocks)||!(d.nearMargin>=0))return false;
 const P=d.parts.length,C=d.conds.length,E=d.entries.length;
 if(d.clips!==undefined&&(!Array.isArray(d.clips)||d.clips.length!==d.blocks.length||!d.clips.every(b=>b===null||Array.isArray(b)&&b.length===6&&b.every(Number.isFinite)&&b.slice(0,3).every((v,k)=>v<b[k+3]))))return false;
 const residual=a=>Array.isArray(a)&&a.length>0&&a.length<=32&&a.every(b=>Array.isArray(b)&&b.length===6&&b.every(Number.isFinite)&&b[0]<=b[3]&&b[1]<=b[4]&&b[2]<=b[5]);
 return d.entries.every(e=>Array.isArray(e)&&ints([e[0]],P)&&ints(e[1],C)&&(e.length===2||e.length===3&&Array.isArray(e[2])&&e[2].every(v=>typeof v==='string')||e.length===4&&e[2]===null&&residual(e[3])||e.length===5&&e[2]===null&&Array.isArray(e[3])&&(!e[3].length||residual(e[3]))&&Array.isArray(e[4])&&e[4].length>0&&e[4].length<=8&&e[4].every(q=>Array.isArray(q)&&q.length===2&&ints(q[0],C)&&q[0].length>0&&residual(q[1]))))
  &&d.blocks.every(b=>Array.isArray(b)&&b.length===7&&b.slice(0,6).every(Number.isInteger)&&b[0]<=b[3]&&b[1]<=b[4]&&b[2]<=b[5]&&ints(b[6],E));
}

/** The bake's data checked against `scene` as it is now: every part and condition that no longer matches (it moved or
 * changed since it was recorded) is dropped with every entry relying on it, and the tables shrink to what the entries
 * still use. Returns {data, dropped: {parts, conds, entries, blocks}}. */
export function pruneOwnerBake(data,scene){
 const byPath=new Map();scene.traverse(o=>{if(o===scene)return;const p=ownerPath(o,scene);byPath.set(p,byPath.has(p)?null:o);});
 const ok=([path,print])=>{const o=byPath.get(path);return !!o&&printNow(o)===print;};
 return keepOwnerRows(data,data.parts.map(ok),data.conds.map(ok));
}
/** `data` with only the parts and conditions marked true in `partOk` and `condOk` (one flag per row): every entry relying
 * on another row is dropped, and the tables shrink to what the entries still use. Returns {data, dropped}, as
 * pruneOwnerBake. */
export function keepOwnerRows(data,partOk,condOk){
 const kept=new Map(),entries=[];data.entries.forEach((e,i)=>{if(partOk[e[0]]&&e[1].every(k=>condOk[k])&&(!e[4]||e[4].every(q=>q[0].every(k=>condOk[k])))){kept.set(i,entries.length);entries.push(e);}});
 const index=list=>{const m=new Map();[...new Set(list)].sort((a,b)=>a-b).forEach((v,i)=>m.set(v,i));return m;},pIdx=index(entries.map(e=>e[0])),cIdx=index(entries.flatMap(e=>e[4]?e[1].concat(...e[4].map(q=>q[0])):e[1]));
 const sourceBlocks=data.blocks.map(b=>[...b.slice(0,6),b[6].filter(i=>kept.has(i)).map(i=>kept.get(i))]);const blocks=sourceBlocks.filter(b=>b[6].length),clips=data.clips?.filter((_,i)=>sourceBlocks[i][6].length);
 return {data:{...data,...(clips?{clips}:{}),parts:[...pIdx.keys()].map(i=>data.parts[i]),conds:[...cIdx.keys()].map(i=>data.conds[i]),entries:entries.map(([p,cs,...extra])=>[pIdx.get(p),cs.map(k=>cIdx.get(k)),...extra.slice(0,2),...(extra[2]?[extra[2].map(([owners,boxes])=>[owners.map(k=>cIdx.get(k)),boxes])]:[])]),blocks},
  dropped:{parts:partOk.filter(x=>!x).length,conds:condOk.filter(x=>!x).length,entries:data.entries.length-entries.length,blocks:data.blocks.length-blocks.length}};
}
/** Why the walk would not use `data` (a short reason), or null when it would. */
export function ownerBakeProblem(data,key){
 if(data?.version!==OWNER_BAKE_VERSION)return 'format '+data?.version+', not '+OWNER_BAKE_VERSION;
 if(!key||data.key!==key)return 'key '+data?.key+', not '+key;
 const g=data.grid;if(['x0','z0','step','y0'].some(k=>g?.[k]!==PV[k]))return 'another grid';
 return valid(data)?null:'not whole (a table, entry or block out of shape)';
}
/** `data` as written by the bake; `{key, scene}`. Returns null when the data is for another build or not whole.
 * Otherwise {resolve(), around(camera, draw), stats}: resolve() matches parts and conditions to the scene once it is
 * built; around() runs `draw` with the camera cell's proven parts hidden, and restores them after whatever happens. */
export function createOwnerHiding(data,{key,scene,sharedAncestors=false}){
 if(ownerBakeProblem(data,key))return null;
 const stats={parts:data.parts.length,resolved:0,conds:data.conds.length,condsResolved:0,cells:0,hidden:0,held:0,dropped:0};
 const optics=openOptics(data.optics),protectedOwners=new Set();let opticalOwners=[],opticalRoot=null,seenOwners=new Int32Array(0),validOwners=new Uint8Array(0),ticket=0;const used=[],wallIds=[],expanded=new Array(6),exact=new Array(6),receipts=data.optics?.localFaces?.envelope===true?opticalReceipts():null;
 let parts=null,conds=null,lastCell=NaN,active=[];const ancestry=new WeakMap();
 const blocks=data.blocks,entries=data.entries,inBlock=(b,i,k,j)=>i>=b[0]&&i<=b[3]&&k>=b[1]&&k<=b[4]&&j>=b[2]&&j<=b[5];
 // A cabin entry's proven cabins as a set (checked every frame against the up to 40 its mesh shows).
 const slotSets=entries.map(e=>e[2]?new Set(e[2]):null);
 // A resolved object with what it was at resolve(): it is dropped if it moves or changes geometry or material later.
 // Moving is read from what makes its world matrix: the transform of it and of each node above it (position, rotation,
 // scale and pivot, or the matrix itself when set by hand), each one's parent and, where a world matrix is set by hand
 // (matrixWorldAutoUpdate off), that world matrix. Other world matrices are not compared: the walk skips a hidden
 // branch's matrix update (prepared-static.js), and refreshing them every frame cost 0.7 ms. A node is checked once a
 // frame however many parts sit under it.
 const nodes=new Map();
 const fill=(q,v)=>{if(!q.matrixAutoUpdate){v.set(q.matrix.elements);return v;}const p=q.position,r=q.quaternion,s=q.scale,c=q.pivot;
  v[0]=p.x;v[1]=p.y;v[2]=p.z;v[3]=r.x;v[4]=r.y;v[5]=r.z;v[6]=r.w;v[7]=s.x;v[8]=s.y;v[9]=s.z;v[10]=c?c.x:0;v[11]=c?c.y:0;v[12]=c?c.z:0;return v;};
 const differ=(a,b,len)=>{for(let i=0;i<len;i++)if(Math.abs(a[i]-b[i])>=1e-6)return true;return false;};
 const node=q=>{let n=nodes.get(q);
  if(!n){n={q,parent:q.parent,auto:q.matrixAutoUpdate,worldAuto:q.matrixWorldAutoUpdate,pivot:q.pivot??null,was:fill(q,new Float64Array(16)),now:new Float64Array(16),
   world:q.matrixWorldAutoUpdate===false?Float64Array.from(q.matrixWorld.elements):null,frame:-1,ok:true};nodes.set(q,n);if(sharedAncestors)n.up=q.parent?node(q.parent):null;}
  return n;};
 const still=n=>{if(n.frame===frame)return n.ok;n.frame=frame;const q=n.q;
  n.ok=q.parent===n.parent&&q.matrixAutoUpdate===n.auto&&q.matrixWorldAutoUpdate===n.worldAuto&&(q.pivot??null)===n.pivot
   &&!differ(fill(q,n.now),n.was,n.auto?13:16)&&!(n.world&&differ(q.matrixWorld.elements,n.world,16));
  if(n.ok&&sharedAncestors&&n.up)n.ok=still(n.up);return n.ok;};
 const strict=o=>{
  if(!o.isInstancedMesh||o.userData.near)return null;
  const g=o.geometry,attrs=[g.index,g.attributes.position,o.instanceMatrix],mats=[o.material].flat().map(m=>[m,m.onBeforeCompile,m.onBeforeRender]);return {count:o.count,attrs,vs:attrs.map(a=>a?.version),mats,ar:g.drawRange.start,br:g.drawRange.count};};
 const unchanged=(s)=>{const o=s.o,t=s.strict;if(!t)return true;
  const g=o.geometry,a=t.attrs,v=t.vs;return o.count===t.count&&!o.morphTexture&&g.index===a[0]&&g.attributes.position===a[1]&&o.instanceMatrix===a[2]&&a.every((x,i)=>x?.version===v[i])&&g.drawRange.start===t.ar&&g.drawRange.count===t.br&&t.mats.every(([m,h,hook],i)=>(Array.isArray(o.material)?o.material[i]:o.material)===m&&m.onBeforeCompile===h&&m.onBeforeRender===hook&&!m.displacementMap&&!m.polygonOffset&&m.depthTest&&!m.stencilWrite&&!m.wireframe&&!m.transmission);};
 // Keep the native mesh evidence valid if an editor changes its material or buffers in place.
 const surface=o=>{if(!o.isMesh)return null;const g=o.geometry;return {a:[g.index,g.attributes.position,g.attributes.normal,g.attributes.shipPart].map(a=>[a,a?.version]),members:[o.material].flat().map(m=>[m,m?.side,m?.onBeforeCompile,m?.onBeforeRender]),start:g.drawRange.start,count:g.drawRange.count,groups:g.groups.map(q=>[q.start,q.count,q.materialIndex])};};
 const surfaceStill=(o,c,wall)=>{if(!c)return true;const g=o.geometry,a=c.a;
  if(g.index!==a[0][0]||g.attributes.position!==a[1][0]||g.attributes.normal!==a[2][0]||g.attributes.shipPart!==a[3][0]||a.some(([v,n])=>v?.version!==n)||g.drawRange.start!==c.start||g.drawRange.count!==c.count||Object.keys(g.morphAttributes).length)return false;
  if(c.run){if(!visibleGuideRun(o,c.run))return false;}else if(g.groups.length!==c.groups.length||c.groups.some(([a,b,i],k)=>{const r=g.groups[k];return r.start!==a||r.count!==b||r.materialIndex!==i;}))return false;
  return c.members.every(([m,side,h,fn],i)=>(Array.isArray(o.material)?o.material[i]:o.material)===m&&m&&m.onBeforeCompile===h&&m.onBeforeRender===fn&&m.side===side&&m.depthTest&&(m.depthFunc===LessEqualDepth||m.depthFunc===LessDepth)&&!m.wireframe&&!m.polygonOffset&&!m.stencilWrite&&!m.displacementMap&&!m.transmission&&(!wall||m.depthWrite&&m.colorWrite&&!m.transparent&&m.opacity>=1&&!m.alphaMap&&!m.alphaTest&&!m.alphaHash&&!m.alphaToCoverage&&!m.clippingPlanes?.length&&(m.blending===NormalBlending||m.blending===NoBlending)));};
 const snap=(o,wall)=>{if(sharedAncestors)return {o,surface:surface(o),wall,strict:strict(o),node:node(o),geometry:o.geometry,material:o.material};const chain=[];for(let q=o;q;q=q.parent)chain.push(node(q));return {o,surface:data.staticInstances?surface(o):null,wall,strict:data.staticInstances?strict(o):null,chain,geometry:o.geometry,material:o.material};};
 const same=s=>{if(s.o.geometry!==s.geometry||s.o.material!==s.material||!unchanged(s)||!surfaceStill(s.o,s.surface,s.wall))return false;if(sharedAncestors)return still(s.node);for(const n of s.chain)if(!still(n))return false;return true;};
 // Each condition's answer is worked out once a frame: frame number and answer per condition.
 let frame=0,condFrame=new Uint32Array(0),condValue=new Uint8Array(0);
 function resolve(find){
  if(!find){const byPath=new Map();scene.traverse(o=>{if(o===scene)return;const p=ownerPath(o,scene);byPath.set(p,byPath.has(p)?null:o);});find=p=>byPath.get(p);} // a path met twice matches nothing
  nodes.clear();receipts?.clear();const match=([path,print],wall=false)=>{const o=find(path);return o&&printNow(o)===print?snap(o,wall):null;};
  if(optics){opticalOwners=data.optics.owners.map(r=>{
   const spec=/^(m[0-9a-z]+)\|run=(\d+),(\d+)$/.exec(r[1]);let state=match(spec?[r[0],spec[1]]:r,true);
   if(spec&&state){if(!state.surface||r[2]||state.o.parent?.name!=='V2_phone_band_merges'||!state.o.parent?.userData.renderOnly){state=null;}else state.surface.run=[Number(spec[2]),Number(spec[3])];}return {state,frame:-1,valid:false};});seenOwners=new Int32Array(opticalOwners.length);validOwners=new Uint8Array(opticalOwners.length);ticket=0;opticalRoot=data.optics.root?match(data.optics.root,true):null;}
  parts=data.parts.map(row=>match(row));conds=data.conds.map(c=>{const s=match(c,true);return s?{...s,slot:c[2]??null}:null;});
  condFrame=new Uint32Array(conds.length);condValue=new Uint8Array(conds.length);
  stats.resolved=parts.filter(Boolean).length;stats.condsResolved=conds.filter(Boolean).length;lastCell=NaN;
 }
 const inScene=o=>{let q=o;while(q.parent)q=q.parent;return q===scene;};
 const shown=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true;};
 // Only leaves can be hidden inside around(). An unchanged ancestor's
 // visibility can serve all siblings for the duration of this call.
 const branchShown=o=>{if(!o)return true;let d=ancestry.get(o);if(!d){ancestry.set(o,d={frame:0,shown:false});}if(d.frame!==frame){d.frame=frame;d.shown=o.visible&&branchShown(o.parent);}return d.shown;};
 const materialsOn=o=>{const m=o.material;if(!Array.isArray(m))return !!m&&m.visible!==false;for(const x of m)if(!x||x.visible===false)return false;return true;};
 // Is condition k drawn now for this camera: in the scene, shown, on the camera's layers, its materials visible, unmoved;
 // a cabin slot also among those its mesh shows.
 function drawn(k,camera){
  if(condFrame[k]===frame)return condValue[k]===1;
  const c=conds[k];let v=false;
  if(c){if(!same(c)){conds[k]=null;stats.dropped++;}
   else v=inScene(c.o)&&shown(c.o)&&(!c.o.isMesh||c.o.layers.test(camera.layers)&&materialsOn(c.o))&&(c.slot===null||Array.isArray(c.o.userData.currentCabinIds)&&c.o.userData.currentCabinIds.includes(c.slot));}
  condFrame[k]=frame;condValue[k]=v?1:0;return v;
 }
 // The camera cell's entries (by index), gathered again only when the camera changes cell.
 let matches=[],clipKey='';
 function entriesAt(camera){
  const e=camera.matrixWorld.elements,i=Math.round((e[12]-PV.x0)/PV.step),k=Math.floor((e[13]-PV.y0)/2),j=Math.round((e[14]-PV.z0)/PV.step),cell=(k*4096+i)*4096+j;
  if(cell!==lastCell){lastCell=cell;active=[];matches=[];clipKey='reset';for(let h=0;h<blocks.length;h++){const b=blocks[h];if(!inBlock(b,i,k,j))continue;if(data.clips){matches.push(h);}else for(const n of b[6])active.push(n);}stats.cells++;}
  if(data.clips){const rows=[];for(const h of matches){const q=data.clips[h];if(!q||e[12]>=q[0]&&e[13]>=q[1]&&e[14]>=q[2]&&e[12]<=q[3]&&e[13]<=q[4]&&e[14]<=q[5])rows.push(h);}
   const key=rows.join('/');if(clipKey!==key){clipKey=key;active=[];for(const h of rows)for(const n of blocks[h][6])active.push(n);}}
  return active;
 }
 const off=[],frustum=new Frustum(),vp=new Matrix4();let clipFrame=-1;
 const outside=(b)=>frustum.planes.some(p=>{const {x,y,z}=p.normal;return x*b[x<0?0:3]+y*b[y<0?1:4]+z*b[z<0?2:5]+p.constant<-.12;});
 // Entry [part, [cond...], [cabin id...]?]: hide the part when it is unchanged, nothing is attached to it, every
 // condition is drawn and, for a cabin part, every cabin it shows now was proven.
 const batchSource={};
 function around(camera,draw){
  off.length=0;
  try{
   const near=nearCorner(camera);let live=null;
   if(parts&&near!==null&&near<=data.nearMargin){frame=frame+1>>>0||1;
    let opticalBudget=18000,batchBudget=16000;protectedOwners.clear();
    const reusable=s=>s&&same(s)&&inScene(s.o)&&shown(s.o)&&(!s.o.isMesh||s.o.layers.test(camera.layers)&&materialsOn(s.o));
    let rootDrawn=null;
    if(optics){const e=camera.matrixWorld.elements;optics.begin([e[12],e[13],e[14]],k=>{
     const r=opticalOwners[k];if(!r?.state||!r.state.o.visible)return false;
     if(r.frame!==frame){r.frame=frame;r.valid=!!reusable(r.state);}if(!r.valid)return false;
     if(!data.optics.owners[k][2])return true;if(rootDrawn===null)rootDrawn=!!reusable(opticalRoot);return rootDrawn;
    });}
    const certify=(o,b,tri=null,work=null,batch=false)=>{
     if((batch?batchBudget:opticalBudget)<=0)return false;if(++ticket>0x7ffffffe){seenOwners.fill(0);ticket=1;}used.length=0;
     wallIds.length=0;const check=k=>{
      if(k<0||k>=opticalOwners.length)return false;
      if(seenOwners[k]===ticket)return validOwners[k]===1;
      seenOwners[k]=ticket;validOwners[k]=0;
      if((batch?--batchBudget:--opticalBudget)<0)return false;
      const r=opticalOwners[k];if(!r.state||r.state.o===o||!r.state.o.visible)return false;
      if(r.frame!==frame){r.frame=frame;r.valid=!!reusable(r.state);}
      if(!r.valid)return false;
      if(data.optics.owners[k][2]){if(rootDrawn===null)rootDrawn=!!reusable(opticalRoot);if(!rootDrawn||!opticalRoot.o.visible||opticalRoot.o===o)return false;used.push(opticalRoot.o);}
      used.push(r.state.o);wallIds.push(k);validOwners[k]=1;return true;
     };
     if(batch){
      const ids=batch.source===batchSource&&batch.walls;
      const yes=ids?ids.every(check):optics.batchBox(b,near,camera.far,check);
      if(yes){
       for(const wall of used)protectedOwners.add(wall);
       if(!ids&&wallIds.length<=32){batch.source=batchSource;batch.walls=wallIds.slice();}
      }else batch.walls=null;
      return yes;
     }
     if(tri){const yes=optics.coveredTriangle(tri,near,camera.far,check,work);if(yes)for(const wall of used)protectedOwners.add(wall);return yes;}
     const eye=optics.point,far=camera.far,cached=receipts?.read(o,b,eye,near,far,frame);
     let result=false;if(cached&&!cached.ids)return false;
     if(cached)result=cached.ids.every(check);
     if(!result){
      let scope=null;
      if(receipts){
       for(let i=0;i<3;i++)exact[i]=exact[i+3]=eye[i];
       scope=optics.scope;
       result=optics.hidden(translatedReceiver(b,eye,scope,expanded),near,far,check);
      }
      if(!result){scope=exact;result=optics.hidden(b,near,far,check);}
      if(receipts&&(!result||wallIds.length<=80))receipts.write(o,b,scope,near,far,frame,result?wallIds.slice():null);
     }
     if(result)for(const wall of used)protectedOwners.add(wall);return result;
    };
    if(optics&&data.optics.live){const b=new Array(6);live=(o,box)=>{box.min.toArray(b,0);box.max.toArray(b,3);return certify(o,b);};if(optics.triangleSupport)live.triangle=(o,a,b,c,work)=>certify(o,null,[a,b,c],work);}
    if(live&&optics.triangleSupport)live.batch=(o,box,entry)=>certify(o,box,null,null,entry);
    for(const n of entriesAt(camera)){const [pi,cs]=entries[n],s=parts[pi];if(!s||!s.o.visible||protectedOwners.has(s.o)||sharedAncestors&&(!s.o.layers.test(camera.layers)||!branchShown(s.o.parent)))continue;
     if(!same(s)){parts[pi]=null;stats.dropped++;continue;}
     // three draws nothing under a hidden object, and the proof covered this part's own triangles only: a gem's glow
     // (aquarium-treasure/game.js) is bigger than its gem. Held while it has children, whenever they were attached.
     if(s.o.children.length){stats.held++;continue;}
     const residual=entries[n][3];if(residual){
      if(!camera.matrixWorldInverse||!camera.projectionMatrix){stats.held++;continue;}
      if(clipFrame!==frame){vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(vp,camera.coordinateSystem,camera.reversedDepth);clipFrame=frame;}
      const covers=optics?b=>outside(b)||certify(s.o,b):outside;
      if(!residual.every(covers)){stats.held++;continue;}
      const groups=entries[n][4];if(groups&&groups.some(([owners,boxes])=>!owners.every(k=>drawn(k,camera))&&!boxes.every(covers))){stats.held++;continue;}
     }
     const slots=slotSets[n];if(slots){const ids=s.o.userData.currentCabinIds;let all=Array.isArray(ids);if(all)for(const id of ids)if(!slots.has(id)){all=false;break;}if(!all){stats.held++;continue;}}
     let ok=true;for(const k of cs)if(!drawn(k,camera)){ok=false;break;}
     if(ok){s.o.visible=false;off.push(s.o);}else stats.held++;}}
   stats.hidden=off.length;
   if(!live)return draw();const prev=liveRoomOptics.get(camera);liveRoomOptics.set(camera,live);try{return draw();}finally{if(prev)liveRoomOptics.set(camera,prev);else liveRoomOptics.delete(camera);}
  }finally{for(const o of off)o.visible=true;off.length=0;}
 }
 return {resolve,around,stats};
}
