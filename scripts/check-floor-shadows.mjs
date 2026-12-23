// Floor shadows (src/walk/floor-shadows.js): one shared stream of contact shapes under the cats and loose objects. Each
// is laid flat on the floor under its caster, turned to its heading, kept the nearest first up to the level's count and
// within its reach, left out of view (unless all are asked for) and beyond the height it fades by; floors found by ray
// are kept while the caster stays put, and a frame casts at most RAYS new rays. Its shader patch finds its chunks in
// three's own Basic shader, the edge is filtered across one pixel, and switched off it draws nothing. The Detail levels' counts and
// reaches shrink from High to Performance, and the walk's page makes it before the shader warm-up and fills it before
// each draw. Usage: node scripts/check-floor-shadows.mjs
import assert from 'node:assert/strict';
import {dialPrint} from '../src/walk/cast-tone.js';
import fs from 'node:fs/promises';
import * as T from 'three';
import {createFloorShadows,shadowMaterial,shadowAt,visitorShape,collidersGround,SHAPES,LIFT,RAYS,PHONE_SHADOWS} from '../src/walk/floor-shadows.js';
import {DETAIL} from '../src/walk/detail-levels.js';
import {ATRIUM_QUALITY_PRESETS} from '../src/v2/atrium-quality.js';

const checks=[],check=async(name,fn)=>{await fn();checks.push(name);console.log('PASS '+name);};
const camera=()=>{const c=new T.PerspectiveCamera(60,16/9,.1,500);c.position.set(0,1.6,0);c.lookAt(0,0,-10);c.updateMatrixWorld();return c;};
const at=(mesh,i)=>{const m=new T.Matrix4().fromArray(mesh.instanceMatrix.array,i*16);return {m,p:new T.Vector3().setFromMatrixPosition(m)};};

await check('the shader patch finds its chunks in three\'s Basic shader and keeps them',()=>{
 const m=shadowMaterial(),shader={vertexShader:T.ShaderLib.basic.vertexShader,fragmentShader:T.ShaderLib.basic.fragmentShader,uniforms:{}};
 m.onBeforeCompile(shader);
 // Passing over brass must use the paving's own ink at exactly the
 // same UV and scale. Another copy would lose the loaded mip levels.
 assert.equal(shader.uniforms.plazaRose,dialPrint);
 assert.match(shader.fragmentShader,/mod\(deck.x\+94\.,20\.\)-10\.,deck.y\)\/1\.025/);
 assert.match(shader.fragmentShader,/shadeDial\(dial.rgb\)/);
 assert.match(shader.vertexShader,/attribute float shadowDark;/);assert.match(shader.vertexShader,/vShadowAt=position\.xz/);
 assert.match(shader.fragmentShader,/q\.x\+=\.24\*q\.y/);
 assert.match(shader.fragmentShader,/aa=max\(fwidth\(edge\),\.001\)/);
 assert.match(shader.fragmentShader,/diffuseColor\.a\*=min\(\.86,1\.55\*vShadowDark\)\*\(1\.-smoothstep\(-aa\*\.5,aa\*\.5,edge\)\)/);
 for(const chunk of ['#include <common>','#include <begin_vertex>','#include <logdepthbuf_vertex>'])assert(shader.vertexShader.includes(chunk),chunk);
 for(const chunk of ['#include <alphamap_fragment>','#include <logdepthbuf_fragment>'])assert(shader.fragmentShader.includes(chunk),chunk);
 assert.equal(m.customProgramCacheKey(),'walk-floor-shadow');
 assert(m.transparent&&!m.depthWrite&&!m.fog&&!m.toneMapped&&!m.polygonOffset,'a transparent floor decal with no depth written, no fog, and no polygon offset (the lift does it)');
 assert.throws(()=>m.onBeforeCompile({vertexShader:'void main(){}',fragmentShader:'void main(){}',uniforms:{}}),/no #include <common>/);
});
await check('contact stays flat to the bevel and filters only the final pixel',()=>{
 assert.equal(shadowAt(0,0,.5),.775);assert.equal(shadowAt(.2,.1,.5),.775,'even under the feet');assert.equal(shadowAt(1,0,.5),0);assert.equal(shadowAt(.8,.8,.5),0);
 assert.equal(shadowAt(.713,0,1,.02),.86);
 assert.equal(shadowAt(.724,0,1,.02),.43);
 assert.equal(shadowAt(.735,0,1,.02),0);
 assert.equal(shadowAt(-.55,.54,1),.86);assert.equal(shadowAt(.55,.54,1),0);
 let last=Infinity;for(let r=0;r<=1;r+=.05){const v=shadowAt(r,0,1);assert(v<=last);last=v;}
 // clear border inside the quad
 assert(shadowAt(.99,0,1)<1e-3);
});
await check('a caster standing on the floor lies flat under it, lifted LIFT, turned to its heading',()=>{
 const scene=new T.Scene(),s=createFloorShadows(scene,{most:8}),cam=camera();
 assert.equal(s.mesh.renderOrder,-1);assert.equal(s.mesh.frustumCulled,false);assert(scene.children.includes(s.mesh));
 s.begin(cam,{reach:30});assert(s.cast(null,1,2,-6,Math.PI/2,SHAPES.cat,2));assert.equal(s.end(),1);
 assert.equal(s.mesh.count,1);assert(s.mesh.visible);
 const {m,p}=at(s.mesh,0);assert(p.distanceTo(new T.Vector3(1,2+LIFT,-6))<1e-6);
 // the quad's +z (along) points along the heading (+x at yaw 90°), its +x (across) to the side
 assert(new T.Vector3(0,0,1).applyMatrix4(m).sub(p).distanceTo(new T.Vector3(SHAPES.cat.along,0,0))<1e-6);
 assert(new T.Vector3(1,0,0).applyMatrix4(m).sub(p).distanceTo(new T.Vector3(0,0,-SHAPES.cat.across))<1e-6);
 assert(new T.Vector3(0,1,0).applyMatrix4(m).sub(p).distanceTo(new T.Vector3(0,1,0))<1e-6,'flat: up stays up');
 assert(Math.abs(s.mesh.geometry.attributes.shadowDark.array[0]-SHAPES.cat.dark)<1e-6);
});
await check('a live stride survives the nearest-first cut, other visitors use their own bearing',()=>{
 const s=createFloorShadows(new T.Scene(),{most:8}),cam=camera();
 cam.position.set(160,38,2);cam.updateMatrixWorld();
 const joint=(x,z)=>({matrixWorld:new T.Matrix4().makeTranslation(160+x,36.4,2+z)});
 const figure={bones:new Map([['foot.L',joint(.08,.1)],['toe.L',joint(.18,.1)],['foot.R',joint(-.1,-.1)],['toe.R',joint(0,-.1)]])};
 const {shadowFeet:feet,shadowBearing:axis}=s.mesh.geometry.attributes;
 for(const rig of [{figure},{walker:{figure}}]){
  s.begin(cam,{reach:15,most:3,all:true});
  s.cast(null,166,36.3,2,1,SHAPES.cat,36.3);
  s.cast(null,164,36.3,2,0,SHAPES.yarn,36.3);
  s.cast(null,162,36.3,2,Math.PI/2,SHAPES.cat,36.3);
  s.cast(rig,160,36.3,2,0,SHAPES.cat,36.3);
  assert.equal(s.end(),3);
  const {m}=at(s.mesh,0);
  for(const [x,z,dx,dz] of [[feet.getX(0),feet.getY(0),.13,.1],[feet.getZ(0),feet.getW(0),-.05,-.1]]){
   const boot=new T.Vector3(x,0,z-.81).applyMatrix4(m);
   assert.ok(Math.abs(boot.x-160-dx)<.0001&&Math.abs(boot.z-2-dz)<.0001);
  }
  assert.ok(Math.abs(axis.getX(0)*axis.getX(1)+axis.getY(0)*axis.getY(1))<1e-6);
  assert.equal(axis.getX(2),0);assert.equal(axis.getY(2),0);
 }
 s.dispose();
});
await check('the heel contact stays on both feet in the cast room frame and skips non-walkers',()=>{
 const s=createFloorShadows(new T.Scene(),{most:8}),cam=camera();
 cam.position.set(25,22,43);cam.updateMatrixWorld();
 const point=new T.Vector3(25,20.3,39);
 for(const yaw of [0,.5,Math.PI]){
  s.begin(cam,{reach:15,all:true});
  for(const shape of [SHAPES.cat,SHAPES.crouch,SHAPES.cart,SHAPES.yarn,SHAPES.ball,SHAPES.prone])
   assert(s.cast(null,25,20.3,39,yaw,shape,20.3));
  assert.equal(s.end(),6);
  assert(Math.abs(at(s.mesh,0).p.y-20.3-LIFT)<1e-5,'do not add the static lift twice');
  for(let i=0;i<6;i++){
   const d=s.mesh.geometry.attributes.shadowDark.array[i];
   if(i>1){assert.equal(d,-1);continue;}
   assert.equal(d,-2);
   const ankle=point.clone().applyMatrix4(at(s.mesh,i).m.invert());
   assert(Math.abs(ankle.x)<1e-5&&Math.abs(ankle.z+.81)<1e-5);
   assert(ankle.z-.096-.252/.722/4> -1,'contact is not cropped at its back edge');
  }
 }
 cam.position.set(172,-34,1);cam.updateMatrixWorld();
 s.begin(cam,{reach:15,all:true});
 assert(s.cast(null,172,-35.694,0,0,SHAPES.cat,-35.694));
 assert.equal(s.end(),1);
 assert(Math.abs(at(s.mesh,0).p.y+35.7-.046)<1e-5,'bay cast lies on the apron print');
 s.dispose();
});
await check('only the fitted Arrival floor raises shadows above the parquet and pad edging',()=>{
 const arrivalFloor={y:0,polygon:[[-3,-9],[3,-9],[3,-4],[-3,-4]]};
 const s=createFloorShadows(new T.Scene(),{arrivalFloor});
 s.begin(camera(),{reach:30,all:true});
 for(const [x,y] of [[0,0],[0,.006],[4,.006],[0,1],[0,4]])s.cast(null,x,y,-6,0,SHAPES.cat,y);
 assert.equal(s.end(),5);
 for(const [i,y] of [.025,.025,.006,1,4].entries())assert(Math.abs(at(s.mesh,i).p.y-y-LIFT)<1e-6);
 assert(at(s.mesh,0).p.y>.043);
});
await check('the amber inlay shares the contact stream only in reach of the fitted timber',()=>{
 const arrivalFloor={y:-35.7,polygon:[[-141,-69],[-89,-69],[-89,-36],[-141,-36]]};
 const s=createFloorShadows(new T.Scene(),{arrivalFloor}),cam=camera();
 const ink=s.mesh.getObjectByName('Parquet contact ink');
 assert(ink&&!ink.visible);assert.equal(ink.instanceMatrix,s.mesh.instanceMatrix);
 assert.equal(ink.geometry,s.mesh.geometry);assert.equal(ink.material.blending,T.NormalBlending);
 const shader={...T.ShaderLib.basic};ink.material.onBeforeCompile(shader);
 assert.match(shader.fragmentShader,/vec3 deckPlates/);
 assert.match(shader.fragmentShader,/void leoRose/);
 assert.equal(s.mesh.material.blendEquation,T.MinEquation);
 assert(ink.renderOrder<s.mesh.renderOrder);
 for(const [x,y,z,wood] of [[-137,-35.694,-52,true],[-137,-35.694,-65,false],[-115,-31.694,-52,false],[-117,-35.694,-44,true],[173,-35.694,0,false]]){
  cam.position.set(x,y+1.6,z+3);cam.updateMatrixWorld();
  s.begin(cam,{reach:16,all:true});
  s.cast(null,x,y,z,0,SHAPES.cat,y);assert.equal(s.end(),1);
  assert.equal(ink.visible,wood);assert.equal(ink.count,Number(wood));
 }
 s.dispose();
});
await check('a shape set ahead of its point (the transporter) moves with the heading',()=>{
 const s=createFloorShadows(new T.Scene(),{most:4}),cam=camera();
 s.begin(cam,{reach:30});s.cast(null,0,0,-8,0,SHAPES.cart,0);s.end();
 assert(at(s.mesh,0).p.distanceTo(new T.Vector3(0,LIFT,-8+SHAPES.cart.ahead))<1e-6);
 s.begin(cam,{reach:30});s.cast(null,0,0,-8,Math.PI/2,SHAPES.cart,0);s.end();
 assert(at(s.mesh,0).p.distanceTo(new T.Vector3(SHAPES.cart.ahead,LIFT,-8))<1e-6);
});
await check('the nearest are kept, up to the count asked, and beyond the reach none',()=>{
 const s=createFloorShadows(new T.Scene(),{most:40}),cam=camera();
 s.begin(cam,{reach:25,most:5});
 const zs=[-20,-3,-14,-7,-30,-9,-4,-18,-11,-5];for(const z of zs)s.cast(null,0,0,z,0,SHAPES.cat,0);
 assert.equal(s.candidates,9,'the one 30 m off is beyond the 25 m reach');
 assert.equal(s.end(),5);
 const kept=[...Array(5)].map((_,i)=>Math.round(at(s.mesh,i).p.z)).sort((a,b)=>b-a);
 assert.deepEqual(kept,[-3,-4,-5,-7,-9]);
 // the darkness travels with its caster when the nearest are picked
 const d=s.mesh.geometry.attributes.shadowDark.array;for(let i=0;i<5;i++)assert(d[i]>0);
 // more casters than the mesh was made for are still taken, and the nearest drawn
 s.begin(cam,{reach:400,most:40});for(let i=0;i<300;i++)s.cast(null,(i%7)-3,0,-2-i*.5,0,SHAPES.cat,0);
 assert.equal(s.end(),40);for(let i=0;i<40;i++)assert(at(s.mesh,i).p.z>=-2-40*.5-.5);
});
await check('the last of the reach fades out, and a caster high above the floor fades and spreads',()=>{
 const s=createFloorShadows(new T.Scene(),{most:8}),cam=camera(),dark=()=>s.mesh.geometry.attributes.shadowDark.array[0];
 s.begin(cam,{reach:20});s.cast(null,0,0,-5,0,SHAPES.cat,0);s.end();const near=dark();
 s.begin(cam,{reach:20});s.cast(null,0,0,-19.5,0,SHAPES.cat,0);s.end();assert(dark()<near*.25,'faded near the reach');
 s.begin(cam,{reach:20});s.cast(null,0,1.2,-5,0,SHAPES.cat,0);s.end();assert(dark()<near*.6&&dark()>0,'fainter a jump up');
 const {m,p}=at(s.mesh,0);assert(Math.abs(p.y-LIFT)<1e-6,'still on the floor');
 assert(new T.Vector3(0,0,1).applyMatrix4(m).sub(p).length()>SHAPES.cat.along*1.2,'wider');
 s.begin(cam,{reach:20});assert(!s.cast(null,0,3,-5,0,SHAPES.cat,0));assert.equal(s.end(),0);assert(!s.mesh.visible);
});
await check('out of view none, unless all are asked for (the selfie booth\'s lens)',()=>{
 const s=createFloorShadows(new T.Scene(),{most:8}),cam=camera();
 s.begin(cam,{reach:30});assert(!s.cast(null,0,0,6,0,SHAPES.cat,0),'behind the camera');assert(s.cast(null,0,0,-6,0,SHAPES.cat,0));
 s.end();s.begin(cam,{reach:30,all:true});assert(s.cast(null,0,0,6,0,SHAPES.cat,0));assert.equal(s.end(),1);
 // one whose point is just off the bottom of the view but whose ellipse reaches into it is drawn
 let z=-.5;while(new T.Vector3(0,0,z-.05).project(cam).y<-1)z-=.05;
 assert(new T.Vector3(0,0,z).project(cam).y<-1,'its point is off the view');
 const zc=z+.15;assert(new T.Vector3(0,0,zc).project(cam).y<-1);s.begin(cam,{reach:30});assert(s.cast(null,0,0,zc,0,SHAPES.cat,0));s.end();
});
await check('floors found by ray are kept while the caster stays put, and a frame casts at most RAYS',()=>{
 let asked=0;const ground=(x,y,z)=>{asked++;return x>50?NaN:Math.floor(y);};
 const s=createFloorShadows(new T.Scene(),{most:64,ground}),cam=camera(),keys=[...Array(RAYS+5)].map(()=>({}));
 s.begin(cam,{reach:40,all:true});for(const [i,k] of keys.entries())s.cast(k,i*.3,.8,-5,0,SHAPES.yarn);
 assert.equal(asked,RAYS);assert.equal(s.rays,RAYS);assert.equal(s.end(),RAYS,'the rest wait for a ray');
 s.begin(cam,{reach:40,all:true});for(const [i,k] of keys.entries())s.cast(k,i*.3,.8,-5,0,SHAPES.yarn);
 assert.equal(asked,RAYS+5,'only the five new ones');assert.equal(s.end(),RAYS+5);
 s.begin(cam,{reach:40,all:true});s.cast(keys[0],.01,.82,-5,0,SHAPES.yarn);assert.equal(asked,RAYS+5,'a nudge under MOVED_M keeps its floor');
 s.cast(keys[0],1,.8,-5,0,SHAPES.yarn);assert.equal(asked,RAYS+6,'moved: a new ray');
 assert(Math.abs(at(s.mesh,0).p.y-LIFT)<1e-6);s.end();
 s.begin(cam,{reach:80,all:true});assert(!s.cast({},60,.8,-5,0,SHAPES.yarn),'no floor below: none');
 // a known floor costs no ray
 s.cast(null,0,0,-5,0,SHAPES.cat,0);assert.equal(s.rays,1);s.end();
 // a frame's own budget (a phone's 4), and one dropped below the floor it kept (down a stair) asks again
 const more=[...Array(9)].map(()=>({}));s.begin(cam,{reach:40,all:true,rays:4});for(const [i,k] of more.entries())s.cast(k,i*.3,.8,-5,0,SHAPES.yarn);assert.equal(s.rays,4);s.end();
 const step={};s.begin(cam,{reach:40,all:true});s.cast(step,0,1.6,-5,0,SHAPES.cat);const asked0=asked;s.cast(step,0,.6,-5,0,SHAPES.cat);assert.equal(asked,asked0+1,'below its floor: a new ray');s.end();
 // still waiting for a ray: its last floor within REUSE_M, or none
 s.begin(cam,{reach:40,all:true,rays:0});assert(s.cast(keys[1],.3+.5,.8,-5,0,SHAPES.yarn),'moved half a metre: its last floor');assert(!s.cast(keys[2],.6+3,.8,-5,0,SHAPES.yarn),'moved 3 m: none until a ray');s.end();
});
await check('the colliders\' ground is the first upward-facing hit straight down',()=>{
 const calls=[];const colliders={raycast(ray,far){calls.push([ray.origin.clone(),ray.direction.clone(),far]);return ray.origin.x>0?{point:new T.Vector3(ray.origin.x,1,ray.origin.z),normal:new T.Vector3(0,1,0)}:{point:new T.Vector3(0,1,0),normal:new T.Vector3(1,0,0)};}};
 const g=collidersGround(colliders);assert.equal(g(2,1.5,3),1);assert(Number.isNaN(g(-2,1.5,3)),'a wall is no floor');
 assert(calls[0][1].equals(new T.Vector3(0,-1,0)));assert(calls[0][0].y>1.5);
 // no further down than a shadow could show (2.5 m up leaves none): a short ray
 assert(calls[0][2]<3,'ray length '+calls[0][2]);assert(calls[0][0].y-calls[0][2]<=1.5-2.5+1e-9,'reaches 2.5 m below the point');
 const own={raycastGround(){return {point:new T.Vector3(0,4,0),normal:new T.Vector3(0,1,0)};},raycast(){throw Error('the ground cast is preferred');}};
 assert.equal(collidersGround(own)(0,5,0),4);
});
await check('switched off it draws nothing, and on again it draws',()=>{
 const s=createFloorShadows(new T.Scene(),{most:8}),cam=camera();
 s.enabled=false;assert(!s.mesh.visible);s.begin(cam,{reach:30});assert(!s.cast(null,0,0,-5,0,SHAPES.cat,0));assert.equal(s.end(),0);assert(!s.mesh.visible);
 s.enabled=true;s.begin(cam,{reach:30});assert(s.cast(null,0,0,-5,0,SHAPES.cat,0));assert.equal(s.end(),1);assert(s.mesh.visible);
 assert(!s.cast(null,0,0,-5,0,SHAPES.cat,0),'nothing between end and begin');
});
await check('a visitor\'s pose gives its shape: none seated, lying or swimming; the ball\'s in a ball',()=>{
 assert.equal(visitorShape({stance:'stand'}),SHAPES.cat);assert.equal(visitorShape({stance:'crouch'}),SHAPES.crouch);assert.equal(visitorShape({stance:'prone'}),SHAPES.prone);
 assert.equal(visitorShape({stance:'stand',ball:{}}),SHAPES.ball);
 for(const rest of ['sit','lie','tube','stand'])assert.equal(visitorShape({stance:'stand',rest}),null,rest);
 assert.equal(visitorShape({stance:'stand'},{swimming:true}),null);assert.equal(visitorShape(null),null);
});
await check('the Detail levels: fewer and nearer from High to Performance; a phone\'s within Performance\'s',()=>{
 for(const level of ATRIUM_QUALITY_PRESETS){const d=DETAIL[level].shadows;assert(d&&Object.isFrozen(d)&&d.reach>0&&d.most>0,level);}
 const [h,b,p]=['high','balanced','performance'].map(l=>DETAIL[l].shadows);
 assert(h.reach>=b.reach&&b.reach>=p.reach&&h.most>=b.most&&b.most>=p.most);
 assert(PHONE_SHADOWS.reach<=p.reach&&PHONE_SHADOWS.most<=p.most&&Object.isFrozen(PHONE_SHADOWS));
 assert(h.rays>=b.rays&&b.rays>=p.rays&&p.rays>0&&PHONE_SHADOWS.rays>0&&PHONE_SHADOWS.rays<=p.rays&&h.rays<=RAYS,'rays a frame');
});
await check('the walk page makes them before the shader warm-up and fills them before each draw',async()=>{
 const src=await fs.readFile('src/walk/main.public.js','utf8');
 // (by the calls alone, not whole lines, so another change to those lines leaves this alone)
 const at=re=>{const m=re.exec(src);return m?m.index:-1;},after=(re,from)=>{re.lastIndex=from;const m=re.exec(src);return m?m.index:-1;};
 const made=at(/createFloorShadows\(/),warm=at(/warmShaders\(renderer,\s*scene\b/);
 assert(made>0&&warm>0&&made<warm,'made before the warm-up');
 const calls=[...src.matchAll(/(?<!function )\bcastShadows\(/g)].map(m=>m.index);assert.equal(calls.length,1,'filled once a frame');
 const loop=at(/setAnimationLoop\(/),moved=after(/\bremotes\??\.update\(/g,loop),draw=after(/\bdraw\(/g,calls[0]);
 assert(loop>0&&moved>loop&&calls[0]>moved,'after the visitors move');
 assert(draw>calls[0]&&!src.slice(calls[0],draw).includes('setAnimationLoop')&&draw<at(/\nfunction draw\(/),'before the frame\'s draw');
 assert(src.indexOf('function castShadows(')>0&&/var floorShadows=null/.test(src),'its state is var: the frame loop may run before the lines that make it');
 assert.match(src,/shadows=0/,'?shadows=0 turns them off');
});
console.log(JSON.stringify({status:'PASS',checks:checks.length},null,2));
