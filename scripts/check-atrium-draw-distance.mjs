// Exercise real visibility/culling modules with a small, deterministic ship fixture.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {build} from 'esbuild';
import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {visibilityState} from '../src/v2/visibility-state.js';
import {PVS_LOCAL_SPAN} from '../src/v2/atrium-pvs-key.js';

const rect=(x,z,w=4,d=4)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
const ground=-39.7+5*4;
const room=(id,z,extra={})=>({id,y:ground,height:3.4,deck:6,polygon:rect(0,z),...extra});
// rooms.js also reads this plan (atrium-visibility.js reaches it through lounge-light-boundary.js, fbbdec5b): its fixed rooms,
// and the arrival and nose-commons frames, here at their legacy places so no room moves.
const fixture={
 decks:Array.from({length:20},(_,i)=>({number:i+1,y:-39.7+i*4,atrium:{outline:rect(0,0,400,400)}})),
 cabins:[],fixedRooms:[],shuttles:[],rooms:[
  room('closed-near',32),room('closed-far',124),
  room('closed-at-limit',92),room('closed-beyond-limit',92.01),
  room('front-gallery',145,{y:20.3,deck:16,publicFront:true,launchD:true}),
  room('nose-commons-01',155,{frame:{origin:[186,-19.7,0],yaw:0},size:[104,3.5,112]}),room('commons-garden',165,{kind:'garden'}),
  room('public-behind',-150,{publicFront:true}),
  room('show-below',135,{showFromBelow:true}),
  room('d02-arrival-1',-200,{y:-35.7,deck:2,frame:{origin:[-115,-35.7,-38],yaw:0}}),
 ],
};
const result=await build({
 stdin:{contents:`export * from './src/v2/atrium-render-policy.js';
 export * from './src/v2/atrium-visibility.js';
 export * from './src/v2/phase4-culling.js';
 export {showBands} from './src/v2/render-bake.js';
 export {bandOf} from './src/walk/collision.js';`,resolveDir:process.cwd()},
 bundle:true,platform:'node',format:'esm',write:false,logLevel:'silent',
 plugins:[{name:'deterministic-layout',setup(b){
  b.onResolve({filter:/selected-layout\.js$/},()=>({path:'fixture-layout',namespace:'fixture'}));
  b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:'export default '+JSON.stringify(fixture)}));
  b.onResolve({filter:/^(three|three\/.*|three-mesh-bvh)$/},a=>({path:import.meta.resolve(a.path),external:true}));
 }}],
});
const api=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const {ATRIUM_VIEW,isAtriumPublicOwner,setAtriumView,setAtriumSight,inOpenAtrium,atriumViewSpan,registerAtriumFog,phase4Culling,showBands,bandOf}=api;
const checks=[];
const check=(name,fn)=>{fn();checks.push(name);};
check('measured camera/fog/private-query budget',()=>assert.deepEqual(ATRIUM_VIEW,{far:450,fogNear:120,fogFar:1100,fullHeight:true,roomReach:90}));
check('public owner identity survives absent room metadata',()=>{
 for(const id of ['circulation-6','circulation-16','circulation-19','circulation-20','nose-commons-01','nose-commons-10','neighborhood-10-cafe','neighborhood-1-dining','d16-new-1','d16-new-2','d16-voyage-forum-bow','observation-lounge'])
  assert.equal(isAtriumPublicOwner(id,undefined),true,id);
 for(const id of ['circulation-5','circulation-21','closed-far','unknown-owner'])assert.equal(isAtriumPublicOwner(id,undefined),false,id);
 for(const room of [{phase6Atrium:true},{showFromBelow:true},{publicFront:true},{kind:'garden'}])assert.equal(isAtriumPublicOwner('unnamed',room),true);
});
const full=[ground-.3,40.02+.1],fog=new T.Fog(0,70,148);
registerAtriumFog(fog);
check('full height survives ground, jump, landing and upper galleries',()=>{
 for(const y of [ground,ground+.5,ground+1.8,ground,ground+4,36.3]){
  setAtriumView({x:0,y,z:0});const span=atriumViewSpan();assert.deepEqual(span,full);
  const bands=new Map([5,6,10,15,19,20].map(b=>[b,{userData:{band:b},visible:false}]));
  showBands(bands,...span);assert(bands.get(20).visible,'sky/upper-gallery band must be selected');
  assert(bands.get(bandOf(ground)).visible,'Deck 6 remains selected');
  assert.equal(fog.near,120);assert.equal(fog.far,1100);
 }
});
check('enclosed/outside/below/above transitions restore bounded visibility and fog',()=>{
 for(const p of [{x:0,y:ground,z:32},{x:210,y:ground,z:0},{x:0,y:ground-1,z:0},{x:0,y:40,z:0}]){
  setAtriumView(p);assert.equal(atriumViewSpan(),null);assert.equal(fog.near,70);assert.equal(fog.far,148);
  setAtriumView({x:0,y:ground,z:0});assert.deepEqual(atriumViewSpan(),full);assert.equal(fog.far,1100);
 }
});

const root=new T.Scene(),meshes=new Map();
for(const [id,y,z] of [...fixture.rooms.map(r=>[r.id,r.y+1.5,r.polygon[0][1]+2]),['circulation-16',20.3,175],['unknown-owner',ground+1.5,185]]){
 const o=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),1);
 o.setMatrixAt(0,new T.Matrix4().makeTranslation(0,y,z));
 o.userData={phase4:true,ownerRuns:[{component:id,start:0,count:1}]};root.add(o);meshes.set(id,o);
}
const lodMesh=new T.InstancedMesh(new T.BoxGeometry(.02,.02,.02),new T.MeshBasicMaterial(),2);
lodMesh.setMatrixAt(0,new T.Matrix4().makeTranslation(0,ground+1.5,100));
lodMesh.setMatrixAt(1,new T.Matrix4().compose(new T.Vector3(0,ground+1.5,100),new T.Quaternion(),new T.Vector3(100,100,100)));
lodMesh.userData={phase4:true,ownerRuns:[{component:'nose-commons-01',start:0,count:2}]};root.add(lodMesh);
const lodOriginal=lodMesh.instanceMatrix.array.slice(),lodOwnerRuns=structuredClone(lodMesh.userData.ownerRuns);
root.updateMatrixWorld(true);
const col={bands:new Map(),groups:[],movers:[],*near(){}};
const camera=new T.PerspectiveCamera(90,16/9,.05,ATRIUM_VIEW.far);
const culling=phase4Culling(root,col);
// Probing stops after PROBE_BUDGET_MS of wall-clock time and goes on in later frames, an unprobed owner counting as seen
// (c43058b8). On a busy machine one update ran out of budget and failed the occlusion asserts, so the clock holds still
// during an update here and every owner is probed in it, as on an idle machine.
const cull=(...a)=>{const now=performance.now,held=now.call(performance);performance.now=()=>held;try{culling.update(...a);}finally{performance.now=now;}};
let clock=1000;
function update(p,elapsed=1000){camera.position.set(p.x,p.y+1.7,p.z);camera.lookAt(0,0,180);camera.updateMatrixWorld(true);cull(camera,p,...full,clock+=elapsed);}
const open=new T.Vector3(0,ground,0),inside=new T.Vector3(0,ground,32);
const shown=id=>meshes.get(id).visible&&meshes.get(id).count===1;
check('open atrium preserves all public fronts and fallback circulation, bounds private rooms',()=>{
 update(open);
 for(const id of ['front-gallery','nose-commons-01','commons-garden','show-below','circulation-16','unknown-owner','closed-near','closed-at-limit'])assert(shown(id),id);
 for(const id of ['closed-far','closed-beyond-limit','public-behind'])assert(!shown(id),id);
});
check('enclosed-room entry removes cutoff and restores same-deck public-front gate',()=>{
 update(inside,1);
 assert(shown('closed-far'),'private far room retains original visibility queries outside open atrium');
 assert(!shown('front-gallery'),'launchD deck gate restored outside open atrium');
 update(open,1);assert(!shown('closed-far'));assert(shown('front-gallery'));
});
check('public bypass retains frustum; actual opaque BVH still hides nearby enclosed contents',()=>{
 const geometry=new T.PlaneGeometry(1000,1000).translate(0,ground+1.5,1),glass=new MeshBVH(geometry);
 glass.leoWindowFlags=new Uint8Array(geometry.index.count/3).fill(1);
 col.bands.set(bandOf(ground),{bvh:glass});update(open);
 assert(shown('closed-near'),'transparent BVH must preserve sight into nearby rooms');
 assert(shown('unknown-owner'),'transparent BVH must preserve sight for unknown owners');
 // Replace the BVH so the exact-state cache also observes the material change.
 col.bands.set(bandOf(ground),{bvh:new MeshBVH(geometry)});
 update(open);
 for(const id of ['front-gallery','nose-commons-01','commons-garden','show-below','circulation-16'])assert(shown(id),id);
 assert(!shown('closed-near'),'opaque near private room must still be culled');
 assert(!shown('unknown-owner'),'unknown owners still receive occlusion queries');
 assert(!shown('public-behind'),'public bypass must not bypass frustum');
 assert(culling.stats.firstHits>0,'real opaque query was exercised');
});

for(const suffix of ['', '.authoring', '.prepared', '.public']){
 const file=`src/walk/main${suffix}.js`,source=await fs.readFile(file,'utf8');
 const span=source.slice(source.indexOf('function span(p,now){'),source.indexOf('\nfunction cull('));
 check(`${file}: long camera, matching haze, bounded room probes/cabins`,()=>{
  // The page copy moves the near plane to .2 m only for its linear-depth test switches (9b6b58e2, cbbe4bca).
  assert.match(source,suffix==='.public'?/PerspectiveCamera\(phone\?70:62,1,linearDepth\?\.2:\.05,ATRIUM_VIEW\.far\)/:/PerspectiveCamera\(phone\?70:62,1,\.05,ATRIUM_VIEW\.far\)/);
  assert.match(source,/PerspectiveCamera\(60,1,ATRIUM_VIEW\.far-10,1500\)/);
  assert.match(source,/NEAR_CABINS=40/);
  assert.match(span,/raycast\(ray\.ray,90,\.6\)/);assert.match(span,/raycast\(probe,12\)/);
  assert(span.indexOf('atriumViewSpan()')<span.indexOf('now-lastSpan>=150'),'full-height classification precedes trace throttle');
 });
 check(`${file}: immediate exit retraces even at identical previous indoor pose`,()=>{
  const executable=source.slice(source.indexOf('const VIEW_RAYS=[];'),source.indexOf('\nfunction cull('));
  let queries=0;const metrics={span:[]};
  const createQuery=()=>({raycast(ray){queries++;return {distance:1,point:ray.at(1,new T.Vector3())};}});
  // As a desktop. Its passes after a jump or the atrium (this one) cast every ray in one frame; timed ones spread over three.
  // Sights carry their stats (atrium-sight.js); the page copy passes the PVS height range on (756ae2d2). null: no range known.
  const run=Function('T','setAtriumView','atriumViewSpan','spanChanged','camera','colliders','renderMetrics','createVisibilityQuery',
   'ATRIUM_VIEW','inOpenAtrium','setAtriumSight','createAtriumSight','PVS_LOCAL_SPAN','preparedPhone','phone',
   'let spanQuery=null;'+executable+';return span;')(T,setAtriumView,atriumViewSpan,visibilityState(),camera,col,metrics,createQuery,ATRIUM_VIEW,inOpenAtrium,setAtriumSight,()=>({update:()=>false,stats:{range:null}}),PVS_LOCAL_SPAN,false,false);
  const indoor=run(inside,1000),before=queries;
  assert(before>0);assert.notDeepEqual(indoor,full);
  assert.deepEqual(run(open,1050),full);assert.equal(queries,before,'atrium shortcut must not trace');
  assert.deepEqual(run(inside,1100),indoor);assert(queries>before,'exit must invalidate both timer and identical-pose cache');
 });
}
// The page copy on a desktop: a pass the 150 ms timer starts casts every third view ray a frame, over three frames,
// each ray once, all from the camera as the pass began; when it ends it replaces the span and the next waits for the
// timer even though the camera turned meanwhile (a phone would start again at once). A forced pass casts all at once.
check('main.public: a desktop spreads a timed pass over three frames, every ray once, and keeps the timer',async()=>{
 const source=await fs.readFile('src/walk/main.public.js','utf8'),executable=source.slice(source.indexOf('const VIEW_RAYS=[];'),source.indexOf('\nfunction cull('));
 const views=[];let casts=0;const metrics={span:[]};
 const query=()=>({raycast(ray,far){casts++;if(far===90)views.push(ray.direction.clone());return {distance:1,point:ray.at(1,new T.Vector3())};}});
 const run=Function('T','setAtriumView','atriumViewSpan','spanChanged','camera','colliders','renderMetrics','createVisibilityQuery','ATRIUM_VIEW','inOpenAtrium','setAtriumSight','createAtriumSight','PVS_LOCAL_SPAN','preparedPhone','phone',
  'let spanQuery=null;'+executable+';return span;')(T,setAtriumView,atriumViewSpan,visibilityState(),camera,col,metrics,query,ATRIUM_VIEW,inOpenAtrium,setAtriumSight,()=>({update:()=>false,stats:{range:null}}),PVS_LOCAL_SPAN,false,false);
 const turn=()=>{camera.rotation.y+=.2;camera.updateMatrixWorld(true);};
 const yaw=camera.rotation.y;
 try{
  turn();run(inside,5000);assert.equal(casts,125,'the first pass casts every ray at once');
  const slices=[];views.length=0;
  for(let t=5200;t<=5220;t+=10){casts=0;turn();run(inside,t);slices.push(casts);}
  assert.deepEqual(slices,[45,45,35],'a timed pass: nine, nine and seven view rays, each with four probes');
  const dirs=new Set(views.map(d=>d.toArray().map(v=>v.toFixed(6)).join()));assert.equal(views.length,25);assert.equal(dirs.size,25,'each view ray once, all from the camera the pass began with');
  casts=0;turn();run(inside,5230);assert.equal(casts,0,'the next pass waits for the timer, though the camera turned');
  casts=0;run(inside,5360);assert.equal(casts,45,'and then starts');
 }finally{camera.rotation.y=yaw;camera.updateMatrixWorld(true);}
});
check('camera sight keeps distant public owners and fog across a room boundary',()=>{
 setAtriumView(inside);setAtriumSight(true);update(inside,1);
 assert.deepEqual(atriumViewSpan(),full);assert.equal(fog.far,1100);assert(shown('front-gallery'));
 setAtriumSight(false);update(inside,1);assert.equal(atriumViewSpan(),null);assert.equal(fog.far,148);assert(!shown('front-gallery'));
});
for(const suffix of ['', '.authoring', '.prepared', '.public']){
 const source=await fs.readFile(`src/walk/main${suffix}.js`,'utf8');
 check(`main${suffix}: camera-visible atrium unions local floor and clears without stale span`,()=>{
  const executable=source.slice(source.indexOf('const VIEW_RAYS=[];'),source.indexOf('\nfunction cull('));
  let seen=true;const p=new T.Vector3(210,ground-12,0),metrics={span:[]};
  const query=()=>({raycast(ray){return {distance:1,point:ray.at(1,new T.Vector3())};}});
  const run=Function('T','setAtriumView','atriumViewSpan','spanChanged','camera','colliders','renderMetrics','createVisibilityQuery','ATRIUM_VIEW','inOpenAtrium','setAtriumSight','createAtriumSight','PVS_LOCAL_SPAN','preparedPhone','phone',
   'let spanQuery=null;'+executable+';return span;')(T,setAtriumView,atriumViewSpan,visibilityState(),camera,col,metrics,query,ATRIUM_VIEW,inOpenAtrium,setAtriumSight,()=>({update:()=>seen,stats:{range:null}}),PVS_LOCAL_SPAN,false,false);
  const combined=run(p,1000);assert(combined[0]<=p.y-3);assert.equal(combined[1],full[1]);
  seen=false;const local=run(p,1001);assert(local[0]<=p.y-3);assert(local[1]<full[1]);
  seen=true;assert.deepEqual(run(p,1002),combined);
 });
}

check('phase4 compacts subpixel props and restores original matrices when resolution grows',()=>{
 update(open);assert.equal(lodMesh.count,1);assert.deepEqual(lodMesh.instanceMatrix.array.slice(0,16),lodOriginal.slice(16,32));
 cull(camera,open,...full,clock+=1,4320);assert.equal(lodMesh.count,2);assert.deepEqual(lodMesh.instanceMatrix.array,lodOriginal);
 assert.deepEqual(lodMesh.userData.ownerRuns,lodOwnerRuns);
 const compacted=culling.stats.compactions;cull(camera,open,...full,clock+=1000,4320);assert.equal(culling.stats.compactions,compacted);
 cull(camera,open,...full,clock+=1,360);assert.equal(lodMesh.count,1);
});
// Compared as text with one line ending, whatever each checkout gives the two files.
const lf=file=>fs.readFile(file,'utf8').then(s=>s.replace(/\r\n/g,'\n')),runtimeCulling=await lf('src/v2/phase4-culling.js'),authoringCulling=await lf('src/v2/phase4-culling.authoring.js');
// Four runtime hooks serve objects only the page walk makes, so they never act in the authoring walk: merged furnishings'
// kept owner boxes (phone-furnishing.js, 5480ea21), band-merged deck menus (phone-bands.js, ac07a33a), furnishing
// batches (furnishing-batches.js, e52257d4), and a reversed-depth camera's frustum (main-target.js behind ?deskdepth=reversed,
// fd0e9ee6; any other camera passes three's defaults). Apart from them the copies match.
const withoutPageHooks=s=>{for(const [hook,before] of [
 [/(setFromProjectionMatrix\(new T\.Matrix4\(\)\.multiplyMatrices\(camera\.projectionMatrix,camera\.matrixWorldInverse\)),camera\.coordinateSystem,camera\.reversedDepth\)/,'$1)'],
 [/const kept=o\.userData\.ownerBoxes\?\.\[run\.component\];if\(!kept\)o\.computeBoundingBox\(\);owners\.set\(run\.component,\{box:kept\?kept\.clone\(\):o\.boundingBox/,'o.computeBoundingBox();owners.set(run.component,{box:o.boundingBox'],
 [/if\(!menu\.o\.userData\.bandMerged\)/,''],
 [/ \/\/ A furnishing drawn in a shared batch[^\n]*\n if\(b\.o\.userData\.furnishingBatch\)\{b\.o\.userData\.furnishingBatch\(selected,b\.all\);continue;\}\r?\n/,''],
]){assert.match(s,hook);s=s.replace(hook,before);}return s;};
check('authoring and runtime retain identical visibility and LOD behavior',()=>assert.equal(authoringCulling.replace("from './visibility-query.authoring.js'","from './visibility-query.js'"),withoutPageHooks(runtimeCulling)));
console.log(JSON.stringify({status:'PASS',checks:checks.length,details:checks,phase4:culling.stats},null,2));
