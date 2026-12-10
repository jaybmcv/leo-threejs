// In-page half of scripts/walk-owner-bake.mjs (bundled by it with esbuild; 'three' is the page's own). Runs in a built
// walk opened with ?ownerBake, which keeps geometry arrays and exposes globalThis.__ownerBakeHost {T, scene, renderer,
// camera, key}. Installs globalThis.__ownerBake:
//  setup()          occluders and targets from the scene; returns their counts and the parts/conditions tables.
//  bake(blocks)     per block [i0,k0,j0,i1,k1,j1] (cells of the atrium PVS grid), each owner group proven for the whole
//                   block, then for halves of it where that fails, down to single cells; returns [[i0,k0,j0,i1,k1,j1,
//                   [entry...]]...] with entries [part, [cond...], [cabin id...]?] (parts and conds index setup()'s tables).
//  check(data,n)    the finished bake loaded through the walk's own createOwnerHiding, and n random poses inside its
//                   blocks drawn with and without the hiding, one sample a pixel: changed pixels per pose (a second
//                   plain draw is the noise), and where the walker's view stood.
//  stand(seed)      the walker stood at `seed` {at, yaw} and the decks shown there settled (setup does this first).
//  rows(tables)     the row digests (walk-owner-bake.scene.js rowDigests) of tables {parts, conds} as the scene is now,
//                   one per row (null for a row the scene has none for), and the walk's key: what a carry compares;
//                   `where` (the camera and how many bands show) only for the logs.
import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {createOwnerProof,OWNER_PROOF} from '../src/v2/owner-proof.js';
import {createOwnerHiding,ownerBakeProblem,pruneOwnerBake} from '../src/v2/owner-hiding.js';
import {PVS_GRID} from '../src/v2/atrium-pvs.js';
import {collectOccluders,collectTargets,tableDigests} from './walk-owner-bake.scene.js';

const PV=PVS_GRID,NEAR_SLOTS=80;
const cellBox=(i,k,j)=>new T.Box3(new T.Vector3(PV.x0+PV.step*i-PV.step/2,PV.y0+2*k,PV.z0+PV.step*j-PV.step/2),new T.Vector3(PV.x0+PV.step*i+PV.step/2,PV.y0+2*k+2,PV.z0+PV.step*j+PV.step/2));
const blockBox=([i0,k0,j0,i1,k1,j1])=>cellBox(i0,k0,j0).union(cellBox(i1,k1,j1));
// Blocks are one slab tall: they split along their longer horizontal side.
const halves=b=>{const s=b.getSize(new T.Vector3()),a=s.x>=s.z?'x':'z',n=Math.round((b.max[a]-b.min[a])/PV.step),cut=b.min[a]+PV.step*Math.floor(n/2),l=b.clone(),h=b.clone();l.max[a]=cut;h.min[a]=cut;return [l,h];};
// A box of whole cells back to its cell range (inclusive).
const cellsOf=b=>{const c=p=>[Math.round((p.x-PV.x0)/PV.step),Math.floor((p.y-PV.y0)/2),Math.round((p.z-PV.z0)/PV.step)],lo=c(b.min.clone().addScalar(.01)),hi=c(b.max.clone().subScalar(.01));return [lo[0],lo[1],lo[2],hi[0],hi[1],hi[2]];};
const isCell=b=>{const s=b.getSize(new T.Vector3());return s.x<=PV.step+.01&&s.y<=2.01&&s.z<=PV.step+.01;};

let host,proof,targets,parts,partIndex,conditions,bandConds,mergeRoot;
// `seed` {at, yaw}: where the walker stands while the bake runs and checks itself (the decks shown there are those a
// visitor in the baked cells sees).
const hosted=()=>{host=globalThis.__ownerBakeHost;if(!host?.scene)throw Error('No __ownerBakeHost: open the walk with ?ownerBake');return host;};
async function stand(seed){
 hosted();if(!host.goTo({at:seed.at,yaw:seed.yaw,resolved:true}))throw Error('Could not stand the walker at '+JSON.stringify(seed.at));host.follow.mode='third';host.follow.yaw=(seed.yaw??0)*Math.PI/180;
 for(let n=0;n<60;n++)await new Promise(f=>requestAnimationFrame(f));
}
const sceneOptions=telescope=>({emptyHook:host.T.Material.prototype.onBeforeCompile,materialHook:host.T.Material.prototype.onBeforeRender,
 objectBefore:host.T.Object3D.prototype.onBeforeRender,objectAfter:host.T.Object3D.prototype.onAfterRender,telescope});
async function setup(seed,{telescope=false}={}){
 hosted();if(seed)await stand(seed);
 host.scene.updateMatrixWorld(true);
 const opt=sceneOptions(telescope),occ=collectOccluders(host.scene,opt),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(occ.positions,3));
 proof=createOwnerProof({bvh:new MeshBVH(g,{indirect:true,maxLeafSize:8}),sides:occ.sides,conds:occ.conds});conditions=occ.conditions;bandConds=occ.bandConds;mergeRoot=occ.mergeRoot;
 targets=collectTargets(host.scene,opt);parts=[];partIndex=new Map();for(const e of targets)for(const p of e.parts){partIndex.set(p,parts.length);parts.push([p.path,p.print]);}
 return {key:host.key,nearMargin:OWNER_PROOF.nearMargin,occluders:occ.stats,conditions:conditions.length,owners:targets.length,parts:parts.length,tables:{parts,conditions}};
}
// The parts of one owner group proven from `box`: [{p, conds}]. The group's plain parts together first, then each. The
// proof splits cell or box itself only for a single cell (a block splits itself first: visit below).
function proveGroup(box,parts,hint,wholeOnly){const depth=!wholeOnly&&isCell(box)?undefined:0;
 const out=[],plain=parts.filter(p=>p.boxes),centre=box.getCenter(new T.Vector3());
 const all=new T.Box3();for(const p of plain)for(const b of p.boxes)all.union(b);
 const whole=plain.length>1?proof.prove(box,all,hint,'g:'+plain[0].path,depth):null;
 for(const p of plain){if(whole){out.push({p,conds:whole});continue;}
  const conds=new Set();let ok=true;for(const [n,b] of p.boxes.map((b,n)=>[n,b]).sort((x,y)=>x[1].distanceToPoint(centre)-y[1].distanceToPoint(centre))){const u=proof.prove(box,b,hint,p.path+'#'+n,depth);if(!u){ok=false;break;}for(const k of u)conds.add(k);}
  if(ok)out.push({p,conds});}
 return out;
}
// A cabin part's slots one by one (its nearest NEAR_SLOTS), proven for the whole block only.
function proveSlots(box,p,hint){
 const centre=box.getCenter(new T.Vector3()),ids=[],conds=new Set();
 for(const s of p.slots.map(s=>[s.centre.distanceToSquared(centre),s]).sort((a,b)=>a[0]-b[0]).slice(0,NEAR_SLOTS).map(e=>e[1])){const u=proof.prove(box,s.box,hint,p.path+'@'+s.id,isCell(box)?undefined:0);if(u){ids.push(s.id);for(const k of u)conds.add(k);}}
 return ids.length?{p,conds,slots:ids}:null;
}
async function bake(blocks,{staticWhole=false,splitBlocks=true}={}){
 const out=[],hint=new Map(),started=performance.now();let visits=0;
 // A merge source's triangles draw only while its band shows and the merged pieces' root is drawn: entries relying on a band
 // rely on that root too.
 const withRoot=c=>{const s=new Set(c);if(mergeRoot!==null&&[...s].some(k=>bandConds.has(k)))s.add(mergeRoot);return [...s].sort((a,b)=>a-b);};
 const record=(box,proven)=>{if(!proven.length)return;out.push([...cellsOf(box),proven.map(x=>[partIndex.get(x.p),withRoot(x.conds),...(x.slots?[x.slots]:[])])]);};
 const visit=async(box,parts)=>{visits++;const proven=proveGroup(box,parts,hint,staticWhole);record(box,proven);const done=new Set(proven.map(x=>x.p)),rest=parts.filter(p=>!done.has(p));
  if(!splitBlocks||!rest.length||isCell(box))return;if(visits%100===0)await new Promise(f=>setTimeout(f,0));for(const h of halves(box))await visit(h,rest);};
 for(const block of blocks){const box=blockBox(block);
  for(const e of targets){const plain=e.parts.filter(p=>p.boxes);if(plain.length)await visit(box.clone(),plain);
   if(staticWhole)continue;
   const cabins=e.parts.filter(p=>p.slots).map(p=>proveSlots(box,p,hint)).filter(Boolean);record(box,cabins);}}
 return {blocks:out,visits,ms:Math.round(performance.now()-started),stats:{...proof.stats}};
}
// After the bake: whatever moved or changed since setup is dropped (pruneOwnerBake in src/v2/owner-hiding.js).
const prune=data=>{hosted().scene.updateMatrixWorld(true);return pruneOwnerBake(data,host.scene);};
// Where the walker's view stands, for the logs: the camera and how many bands show.
const where=()=>{let shown=0,bands=0;host.scene.traverse(o=>{if(/^Walk_band_/.test(o.name||'')&&!/^Walk_band_/.test(o.parent?.name||'')){bands++;if(o.visible)shown++;}});
 return {camera:host.camera.position.toArray().map(v=>+v.toFixed(1)),bands:shown+'/'+bands};};
function rows(tables,{telescope=false}={}){
 hosted().scene.updateMatrixWorld(true);
 // Where they were read, for the logs: the digests do not depend on it (rowDigests leaves view state out).
 return {key:host.key,where:where(),...tableDigests(host.scene,tables,sceneOptions(telescope))};
}
// Picture diffs through the walk's own hiding, each picture drawn one sample a pixel into a target and put on the screen
// through the screen's own tone mapping and colour space (a full-screen pass), then read back. Not drawn straight on the
// walk's multisampled screen: there the logarithmic depth buffer writes one depth a pixel, worked out at the pixel's
// centre, also where a triangle covers the pixel only in part, so that depth lies past the triangle's edge and a face
// well behind a wall shows through it in single samples. The 2026-11-29 carry failed on 25 such pixels at one pose,
// rental boots 0.35 m behind the skate shelf's back, though the shelf is in front at every pixel centre there (0 pixels
// drawn one sample a pixel), and the same pose changed 7 pixels on the screen the next time. Hiding a part takes its
// specks with it; a part that does show covers pixel centres, which this sees (hiding the shelf there changes 5,388
// pixels this way, 5,594 on the screen).
async function check(data,poses=60,seed=7){
 const {scene,renderer:r,camera,T:W3}=hosted(),gl=r.getContext(),hiding=createOwnerHiding(data,{key:host.key,scene});if(!hiding)throw Error('The walk would not use this bake: '+ownerBakeProblem(data,host.key));hiding.resolve();
 const W=r.domElement.width,H=r.domElement.height,A=new Uint8Array(W*H*4),A2=new Uint8Array(W*H*4),B=new Uint8Array(W*H*4),at=where();
 // The page's own three for these: the renderer is its.
 const target=new W3.WebGLRenderTarget(W,H,{samples:0,type:W3.HalfFloatType}),flat=new W3.OrthographicCamera(-1,1,1,-1,0,1),screen=new W3.Scene();
 const pass=new W3.Mesh(new W3.PlaneGeometry(2,2),new W3.ShaderMaterial({uniforms:{map:{value:target.texture}},depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'uniform sampler2D map;varying vec2 vUv;void main(){gl_FragColor=texture2D(map,vUv);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
 pass.frustumCulled=false;screen.add(pass);
 const draw=(cam,buf,hide)=>{const rt=r.getRenderTarget();r.setRenderTarget(target);const go=()=>{r.clear();r.render(scene,cam);};if(hide)hiding.around(cam,go);else go();
  r.setRenderTarget(null);r.clear();r.render(screen,flat);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,buf);r.setRenderTarget(rt);};
 const diff=(a,b)=>{let big=0,max=0;for(let p=0;p<a.length;p+=4){const d=Math.max(Math.abs(a[p]-b[p]),Math.abs(a[p+1]-b[p+1]),Math.abs(a[p+2]-b[p+2]));if(d>max)max=d;if(d>24)big++;}return {big,max};};
 let s=seed;const rand=()=>(s=(s*16807)%2147483647)/2147483647,rows=[];
 try{
  for(let n=0;n<poses;n++){const b=data.blocks[Math.floor(rand()*data.blocks.length)],box=blockBox(b),cam=camera.clone();
   cam.position.set(box.min.x+rand()*(box.max.x-box.min.x),box.min.y+.25+rand()*Math.max(0,box.max.y-box.min.y-.25),box.min.z+rand()*(box.max.z-box.min.z));cam.rotation.set((rand()-.5)*2,rand()*Math.PI*2,0,'YXZ');cam.updateMatrixWorld(true);// pitch within 1 rad: down at floors, up through the atrium
   draw(cam,A,false);draw(cam,A2,false);draw(cam,B,true);const noise=diff(A,A2),d=diff(A,B);rows.push({pos:cam.position.toArray().map(v=>+v.toFixed(2)),hidden:hiding.stats.hidden,noise:noise.big,big:d.big,max:d.max});
   if(n%10===9)await new Promise(f=>setTimeout(f,0));}
 }finally{target.dispose();pass.geometry.dispose();pass.material.dispose();}
 return {resolved:hiding.stats.resolved,parts:hiding.stats.parts,condsResolved:hiding.stats.condsResolved,conds:hiding.stats.conds,where:at,poses:rows};
}
globalThis.__ownerBake={setup,bake,prune,check,stand,rows};
