// Loading work that gives the page turns (src/v2/yield-to-page.js) and the geometry compaction low-deck batching runs on
// (src/v2/facade.js compactRenderGeometry): same output as before, less waiting. Usage: node scripts/check-load-yields.mjs
import assert from 'node:assert/strict';
import * as T from 'three';
import {mergePhoneFurnishing} from '../src/v2/phone-furnishing.js';
import {mergeScaledFurnishing} from '../src/v2/scaled-furnishing.js';
import {MeshBVH} from 'three-mesh-bvh';
import {openDesktopStairs} from '../src/walk/ship-open-stairs.js';
import {buildInTurns,yieldToPage,yieldEvery,PAINT_MS,setFrameTurns} from '../src/v2/yield-to-page.js';
import {compactRenderGeometry} from '../src/v2/facade.js';
import {rememberMergedBounds,retainedDrawTree} from '../src/v2/draw-bounds.js';
import {installDistantArchitecture} from '../src/v2/distant-architecture.js';

import {createCanvas} from '@napi-rs/canvas';
import {signatureFixtureSteps} from '../src/walk/ship-fixture-signatures.js';
import {commandRoomSteps} from '../src/walk/ship-command-fittings.js';

function check(name,fn){return Promise.resolve(fn()).then(()=>console.log('PASS '+name));}

await check('deck fittings give back the page between complete groups and keep the same instances',async()=>{
 const fixture=()=>{
  const group=new T.Group(),g=new T.BoxGeometry(1,.75,1),mat=new T.MeshStandardMaterial();
  g.userData.preparedRanges=['Helm_mode_strip','Seat_cushion','Seat_back','Console_body','Raised_display','Touchscreen']
   .map((name,i)=>({name,count:12,start:0,patchOwner:(i?'d20-navigation-1':'d20-bridge-9')+'|source',source:i}));
  group.add(new T.Mesh(g,mat));
  const stats={equipment:{},staticDraws:0,helmStations:0};
  const opts={layout:{rooms:[],decks:Array.from({length:20},()=>({y:-40}))},bands:new Map([[0,group]]),
   objects:[],mat,canvasFactory:()=>createCanvas(1,1),stats,contacts:[]};
  function* assemble(){
   yield* signatureFixtureSteps(opts);
   const gone=yield* commandRoomSteps(opts);
   return g.userData.preparedRanges.map(r=>gone.has(r));
  }
  return {steps:assemble(),capture:()=>({stats,contacts:opts.contacts,
   draws:group.children.map(o=>[o.name,o.geometry.index.count,o.instanceMatrix?.array])})};
 };
 const a=fixture(),b=fixture();let turns=0;
 const hidden=buildInTurns(a.steps);
 assert.deepEqual(hidden,[false,true,true,true,true,true]);
 assert.deepEqual(await buildInTurns(b.steps,async()=>{turns++;},0),hidden);
 assert.ok(turns>=5);assert.equal(a.capture().stats.helmStations,1);
 assert.deepEqual(b.capture(),a.capture());
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

await check('boarding can interrupt assembly at stable boundaries without changing synchronous builds',async()=>{
 const order=[];
 function* build(){
  order.push('gather');yield;
  const n=yield* nested();
  order.push('commit');return n;
 }
 function* nested(){order.push('index');yield;return 12;}
 assert.equal(buildInTurns(build()),12);
 assert.deepEqual(order,['gather','index','commit']);
 order.length=0;
 const pending=buildInTurns(build(),async()=>{order.push('frame');},0);
 assert.deepEqual(order,['gather','frame']);
 assert.equal(await pending,12);
 assert.deepEqual(order,['gather','frame','index','frame','commit']);
 const broken=function*(){yield;throw Error('assembly failed');};
 assert.throws(()=>buildInTurns(broken()),/assembly failed/);
 await assert.rejects(buildInTurns(broken(),async()=>{},0),/assembly failed/);
});

await check('scheduler.yield between timer turns, a timer turn at least every PAINT_MS',async()=>{
 const was=globalThis.scheduler;let yields=0;globalThis.scheduler={yield:()=>{yields++;return Promise.resolve();}};
 try{
  await sleep(PAINT_MS+5);await yieldToPage();assert.equal(yields,0,'a timer turn when the last was long ago');
  for(let i=0;i<20;i++)await yieldToPage();assert.equal(yields,20,'scheduler.yield in between');
  await sleep(PAINT_MS+5);await yieldToPage();assert.equal(yields,20,'a timer turn again after PAINT_MS');
 }finally{globalThis.scheduler=was;}
 // Without scheduler.yield (Node, older browsers), timers as before.
 await yieldToPage();await yieldToPage();
});
await check('a sliced yield gives a turn only after its slice of work',async()=>{
 const was=globalThis.scheduler;let yields=0;globalThis.scheduler={yield:()=>{yields++;return Promise.resolve();}};
 try{
  await sleep(PAINT_MS+5);await yieldToPage();// The next turns are scheduler.yield, so they can be counted.
  const pause=yieldEvery(5);for(let i=0;i<50;i++)await pause();assert.equal(yields,0,'quick steps do not yield');
  const end=performance.now()+6;while(performance.now()<end);await pause();assert.equal(yields,1,'a slow step yields once');
  await pause();assert.equal(yields,1,'and the slice starts again');
 }finally{globalThis.scheduler=was;}
});
await check('while the arrival hall is walked: a due turn waits for its frame; a page given none waits once, then not until one comes',async()=>{
 const g=globalThis,saved={raf:g.requestAnimationFrame,add:g.addEventListener,remove:g.removeEventListener};
 let asked=[];g.requestAnimationFrame=f=>{asked.push(f);return asked.length;};g.addEventListener=()=>{};g.removeEventListener=()=>{};
 const frame=()=>{const now=asked;asked=[];for(const f of now)f(performance.now());};
 let due=true;setFrameTurns({due:()=>due});
 try{
  let done=false;const turn=yieldToPage().then(()=>{done=true;});await sleep(10);assert.equal(done,false,'it waits for the frame');
  frame();await turn;
  const t0=performance.now();await yieldToPage();assert.ok(performance.now()-t0>=40,'no frame: it waits a while once');
  for(let i=0;i<5;i++)await yieldToPage();
  assert.equal(asked.length,1,'then no turn asks for a frame: the one asked for is still to come');
  frame();let again=false;const next=yieldToPage().then(()=>{again=true;});await sleep(10);assert.equal(again,false,'once it came, turns wait for frames again');
  frame();await next;
  due=false;await yieldToPage();assert.equal(asked.length,0,'a turn not due asks for no frame');
 }finally{setFrameTurns(null);g.requestAnimationFrame=saved.raf;g.addEventListener=saved.add;g.removeEventListener=saved.remove;}
});
await check('compaction keeps the vertices an index uses in first-use order, as the Map version did',()=>{
 // The version before typed arrays, kept here as the reference; the last case is a few pieces of a big shared pool.
 const before=source=>{const ids=source.index?Array.from(new Set(source.index.array)):Array.from({length:source.attributes.position.count},(_,i)=>i),remap=new Map(ids.map((id,i)=>[id,i])),g=new T.BufferGeometry();
  for(const[name,a]of Object.entries(source.attributes)){const values=new a.array.constructor(ids.length*a.itemSize);for(let i=0;i<ids.length;i++)for(let k=0;k<a.itemSize;k++)values[i*a.itemSize+k]=a.array[ids[i]*a.itemSize+k];g.setAttribute(name,new T.BufferAttribute(values,a.itemSize,a.normalized));}
  if(source.index)g.setIndex(Array.from(source.index.array,i=>remap.get(i)));g.computeBoundingBox();g.computeBoundingSphere();return g;};
 let seed=7;const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
 for(const [vertices,triangles,indexed] of [[50,30,true],[70000,40000,true],[90,30,false],[200,1,true],[400000,500,true]]){
  const g=new T.BufferGeometry(),pos=new Float32Array(vertices*3).map(()=>rand(1000)/7),col=new Uint8Array(vertices*4).map(()=>rand(256));
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,4,true));
  if(indexed){const idx=new (vertices>65535?Uint32Array:Uint16Array)(triangles*3).map(()=>rand(vertices));g.setIndex(new T.BufferAttribute(idx,1));}
  const a=before(g),b=compactRenderGeometry(g);
  for(const name of ['position','color']){assert.equal(b.attributes[name].array.constructor,a.attributes[name].array.constructor);assert.deepEqual([...b.attributes[name].array],[...a.attributes[name].array],name);assert.equal(b.attributes[name].normalized,a.attributes[name].normalized);}
  if(indexed){assert.equal(b.index.array.constructor,a.index.array.constructor);assert.deepEqual([...b.index.array],[...a.index.array]);}else assert.equal(b.index,null);
  assert.ok(b.boundingSphere.equals(a.boundingSphere));
 }
 // An index past the vertex list (none in the ship) keeps what the version before made of it.
 const bad=new T.BufferGeometry();bad.setAttribute('position',new T.BufferAttribute(new Float32Array(12).map((_,i)=>i),3));bad.attributes.position.count=3;bad.setIndex([0,1,3,2,1,0]);
 const a=before(bad),b=compactRenderGeometry(bad);assert.deepEqual([...b.index.array],[...a.index.array]);assert.deepEqual([...b.attributes.position.array],[...a.attributes.position.array]);
});
await check('the band merge\'s pieces of one shared pool, through one scratch array: the same copies, the scratch left clear',()=>{
 let seed=11;const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
 const vertices=300000,pos=new T.BufferAttribute(new Float32Array(vertices*3).map(()=>rand(1000)/7),3),uv=new T.BufferAttribute(new Float32Array(vertices*2).map(()=>rand(100)/9),2);
 const scratch={remap:null};
 for(let k=0;k<60;k++){const g=new T.BufferGeometry();g.setAttribute('position',pos);g.setAttribute('uv',uv);
  const base=rand(vertices-80000),spread=k%5===0?70000:500+rand(9000),idx=new Uint32Array(3*(1+rand(4000))).map(()=>base+rand(spread));
  if(k===13)idx[7]=vertices+2;g.setIndex(new T.BufferAttribute(idx,1));
  // k 13 indexes past the pool (none in the ship): both read past it, as the version before did, so their bounds are NaN.
  const warn=console.warn,error=console.error;if(k===13)console.warn=console.error=()=>{};
  let a,b,c;try{a=compactRenderGeometry(g);b=compactRenderGeometry(g,{scratch,bounds:false});c=compactRenderGeometry(g,{scratch});}finally{console.warn=warn;console.error=error;}
  for(const name of ['position','uv'])for(const x of [b,c]){assert.equal(x.attributes[name].array.constructor,a.attributes[name].array.constructor);assert.deepEqual(new Uint8Array(x.attributes[name].array.buffer),new Uint8Array(a.attributes[name].array.buffer),name+' '+k);}
  for(const x of [b,c]){assert.equal(x.index.array.constructor,a.index.array.constructor);assert.deepEqual([...x.index.array],[...a.index.array],'index '+k);}
  assert.equal(b.boundingBox,null);assert.equal(b.boundingSphere,null);if(k!==13)assert.ok(c.boundingBox.equals(a.boundingBox)&&c.boundingSphere.equals(a.boundingSphere));
 }
 assert.equal(scratch.remap.length,vertices);assert.ok(scratch.remap.every(v=>v===-1),'left clear');
});
await check('a signed index and a failed copy leave the scratch as the Map version would, and clear',()=>{
 const pool=new T.BufferAttribute(new Float32Array(300).map((_,i)=>i),3),scratch={remap:null};
 const signed=new T.BufferGeometry();signed.setAttribute('position',pool);signed.setIndex(new T.BufferAttribute(new Int32Array([4,-1,6]),1));
 // Index -1 reads past the pool (as the version before did): its bounds are NaN, which three warns of.
 const warn=console.warn,error=console.error;console.warn=console.error=()=>{};let a,b;try{a=compactRenderGeometry(signed);b=compactRenderGeometry(signed,{scratch});}finally{console.warn=warn;console.error=error;}assert.deepEqual([...b.index.array],[...a.index.array]);assert.equal(b.attributes.position.count,a.attributes.position.count);
 const g=new T.BufferGeometry();g.setAttribute('position',pool);g.setIndex([3,4,5]);let n=0;
 const plain=compactRenderGeometry(g);const saved=Object.getOwnPropertyDescriptor(T.BufferGeometry.prototype,'setIndex');T.BufferGeometry.prototype.setIndex=function(){if(n++===0)throw Error('lost');return saved.value.apply(this,arguments);};
 try{assert.throws(()=>compactRenderGeometry(g,{scratch}),/lost/);const again=compactRenderGeometry(g,{scratch});assert.deepEqual([...again.index.array],[...plain.index.array]);assert.equal(again.attributes.position.count,3);}
 finally{Object.defineProperty(T.BufferGeometry.prototype,'setIndex',saved);}assert.ok(scratch.remap.every(v=>v===-1),'left clear');
});
await check('plain arrays read directly; half floats and interleaved or strided indices through the accessors',async()=>{
 // A unit triangle in half floats (stored as 0x3c00 for 1), and an index interleaved at stride 2, offset 1.
 const half=new T.BufferGeometry();const h=new T.Float16BufferAttribute(new Uint16Array(9),3);h.setXYZ(1,1,0,0);h.setXYZ(2,0,1,0);half.setAttribute('position',h);half.setIndex([0,1,2]);
 const woven=new T.BufferGeometry();woven.setAttribute('position',new T.BufferAttribute(new Float32Array([0,0,0,1,0,0,3,1,0]),3));woven.index=new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Uint16Array([9,0,9,1,9,2]),2),1,1);
 for(const [g,most] of [[half,1],[woven,3]]){rememberMergedBounds(g);const t=retainedDrawTree(g);assert.equal(t.boxes[9],most,'max x');}
 const ship={inside:new T.Group(),facade:new T.Group()},band=new T.Group(),meshes=[half,woven].map(g=>{g.userData.preparedRanges=[{name:'Deck_slab',start:0,count:1,userData:{}}];const o=new T.Mesh(g,new T.MeshBasicMaterial());band.add(o);return o;});
 band.updateMatrixWorld(true);const root=await installDistantArchitecture(ship,{bands:new Map([['b',band]])},new T.Group(),{});
 const xs=root.children.filter(o=>o.name.startsWith('V2_distant_deck_')).flatMap(o=>[...o.geometry.attributes.position.array].filter((_,i)=>i%3===0));assert.deepEqual(xs.sort((p,q)=>p-q),[0,0,0,1,1,3]);
});

await check("a timed yield uses its caller’s turn",async()=>{
 let turns=0;
 const once=yieldEvery(0,async()=>{turns++;});
 await once();await once();assert.equal(turns,2);
});

await check('stair openings and both hangar sides keep the same collision bounds as a full refit',async()=>{
 // Two remote guards, a wall and a horizontal landing in the forward
 // core. The wall is redirected to the landing, outside its old leaf.
 for(const indirect of [false,true]){
  const v=[],y=-27.7;
  for(const f of [-1,1])v.push(-184,y+.01,f*52.5,-184,y+1.11,f*52.5,-183.5,y+1.11,f*52.5);
  v.push(140,y,7.85,142,y,7.85,142,y+3,7.85, 140,y,5.3,141,y,5.3,141,y,6.3);
  for(let x=-95;x<95;x++)v.push(x,y,1,x+.5,y,1,x,y,2);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(v,3));
  geometry.setIndex(Array.from({length:v.length/3},(_,i)=>i));
  const bvh=new MeshBVH(geometry,{indirect,targetLeafSize:1});
  bvh.refit(); // start from exact bounds throughout, including unchanged branches
  const band={geometry,bvh},ship={root:new T.Group(),v2PreparedColliders:{bands:new Map([[3,band]])}};
  const report=await openDesktopStairs(ship,{bands:new Map()},null,async()=>{});
  assert.equal(report.hangarRaster.solid,2);
  assert.equal(report.collisionTriangles,1);
  assert.equal(bvh.geometry,band.geometry);
  const bounds=bvh._roots.map(r=>r.slice(0));
  bvh.refit();
  assert.deepEqual(bounds,bvh._roots);
 }
});

await check('furnishing joins respect the actual vertex stream, owner bounds and subranges across turns',async()=>{
 async function exercise(turn){
  const root=new T.Group(),m=new T.MeshBasicMaterial(),items=[];
  for(let i=0;i<7;i++){
   const deck=new T.Group(),wide=i>=4,side=wide?2:1;
   root.add(deck);deck.position.y=i*4;
   // Matched copies may use a different backing pool. One shifted UV
   // must remain separate, even though the box and material match.
   const g=new T.BoxGeometry(side,1,1);
   if(i===3)g.attributes.uv.setX(0,.125);
   if(i===1)g.setIndex(new T.Uint32BufferAttribute(g.index.array,1));
   g.computeBoundingSphere();
   const o=new T.InstancedMesh(g,m,2);
   deck.add(o);items.push(o);
   o.name='P4_seat';o.position.x=2;
   o.userData={phase4:true,roomOwners:[2*i,2*i+1],
    ownerRuns:[{component:2*i,start:0,count:1},{component:2*i+1,start:1,count:1}]};
   o.setMatrixAt(1,new T.Matrix4().makeTranslation(3,0,0));
  }
  root.updateMatrixWorld(true);
  const first=await mergePhoneFurnishing(root,turn);
  assert.deepEqual(first.meshes.map(x=>x.count),[6,6]);
  assert.ok(items[3].parent);
  const a=first.meshes[0].userData;
  assert.deepEqual(a.ownerRuns.map(r=>r.start),[0,1,2,3,4,5]);
  assert.equal(Object.keys(a.ownerBoxes).length,14);
  assert.ok(a.ownerBoxes[0].equals(a.ownerBoxes[1]));
  assert.notEqual(a.ownerBoxes[0],a.ownerBoxes[1]);
  assert.ok(a.ownerBoxes[0].min.equals(new T.Vector3(1.5,-.5,-.5)));
  assert.ok(a.ownerBoxes[1].max.equals(new T.Vector3(5.5,.5,.5)));
  const next=await mergeScaledFurnishing(root,{turn});
  return next.meshes.map(x=>({matrix:x.instanceMatrix.array,runs:x.userData.ownerRuns,
   owners:x.userData.roomOwners,boxes:Object.keys(x.userData.ownerBoxes)}));
 }
 const a=await exercise(null);
 assert.equal(a.length,1);assert.equal(a[0].runs.length,12);
 assert.deepEqual(await exercise(async()=>{}),a);
});
