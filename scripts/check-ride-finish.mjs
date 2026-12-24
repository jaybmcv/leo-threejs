import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {createTubeMesh,TUBE} from '../src/walk/keel-club.public.js';
import {KEEL_KEY} from '../src/walk/keel-club-lantern.js';
import {floatingRing,tubeFinish} from '../src/walk/keel-club-shade.js';
import {createGlide} from '../src/walk/glide.js';
import {createLongboard,prepareBoardParts} from '../src/walk/longboard.js';
import {MeshStandardMaterial,Scene,ShaderLib,TorusGeometry,Vector3} from 'three';
import {createGrappleLine} from '../src/walk/grapple.js';

const deck=new Scene(),rope=createGrappleLine(deck,{shot:8});
const origin=new Vector3(0,1,0),bite=new Vector3(3,1,4);
assert.equal(rope.update(.25,origin,bite),false);
assert.equal(rope.out,2);
assert.equal(rope.update(.5,origin,bite),true);
assert.equal(rope.out,5);
const tip=deck.getObjectByName('Walk_grapple_claw'),yarn=deck.getObjectByName('Walk_grapple_line');
assert(tip.position.distanceTo(bite)<1e-7);
assert.equal(yarn.scale.y,5);
for(const part of [tip,yarn])assert(part.material.onBeforeCompile.figureLight);
const cable={...ShaderLib.standard};
yarn.material.onBeforeCompile(cable);
assert.match(cable.vertexShader,/vFromHook=.*modelMatrix/);
rope.update(.5,origin,null);
assert.equal(yarn.parent.visible,false);
rope.dispose();
assert.equal(deck.children.length,0);

// The waterline replaces faces that stay submerged at maximum
// heave. No holes in the rubber seen above water, no extra vertices.
for(const args of [[.24,10,28],[.22,8,20]]){
 const old=new TorusGeometry(.55,...args).rotateX(Math.PI/2),wet=floatingRing(...args);
 const {position:p,uv}=wet.attributes;
 assert.equal(p.count,old.attributes.position.count);
 assert(wet.index.count<=old.index.count);
 let j=0;
 for(let i=0;i<old.index.count;i+=3){
  const corners=old.index.array.slice(i,i+3);
  if([...corners].every(n=>old.attributes.position.getY(n)<-.13))continue;
  for(const n of corners){
   assert.equal(wet.index.getX(j++),n);
   for(const key of ['position','uv','normal']){
    const a=wet.attributes[key],b=old.attributes[key];
    for(let k=0;k<a.itemSize;k++)assert.equal(a.getComponent(n,k),b.getComponent(n,k));
   }
  }
 }
 assert.equal(wet.index.count-j,3*args[2]);
 for(;j<wet.index.count;j++){
  const n=wet.index.getX(j);
  assert(uv.getY(n)>1.5);
  assert(Math.hypot(p.getX(n),p.getZ(n))+.052*Math.hypot(KEEL_KEY.dx,KEEL_KEY.dz)<=TUBE.radius);
 }
}
const ring=createTubeMesh();
assert.equal(ring.geometry,createTubeMesh().geometry);
assert.equal(ring.material,createTubeMesh().material);
const shader={...ShaderLib.standard};
ring.material.onBeforeCompile(shader);
assert.match(shader.vertexShader,/vRing=uv/);
assert.match(shader.fragmentShader,/pulse=[\s\S]*outgoingLight=dye/);

// A seated figure projects only on occupied tyres. Both still
// pass through the same normal cut, so the lap never doubles up.
assert.match(shader.vertexShader,/mat2 seat=mat2\(modelMatrix[\s\S]*vOnRubber=vec4/);
assert.match(shader.fragmentShader,/float exposed=[\s\S]*float boots=[\s\S]*exposed=min\(exposed/);
{
 const loose=new MeshStandardMaterial({name:'Keel_club_drift_tube'});
 tubeFinish(loose,0);
 const s={...ShaderLib.standard};
 loose.onBeforeCompile(s);
 assert.doesNotMatch(s.fragmentShader,/vOnRubber|float boots=/);
 assert.notEqual(ring.material.customProgramCacheKey(),loose.customProgramCacheKey());
 loose.dispose();
}

globalThis.document={createElement:()=>createCanvas(1,1)};
// A ride may start between two idle turns. The in-progress grip must be
// completed exactly once and the idle callback must keep its texture.
let turns=0,earlyRide;
await prepareBoardParts({},async()=>{
 if(++turns===2)earlyRide=createLongboard({});
});
assert(earlyRide&&turns===2);
assert.equal(earlyRide.root.getObjectByName('Grip').material.map,
 createLongboard({}).root.getObjectByName('Grip').material.map);
// Preparing on the pass attaches one stowed board, even on a second call.
const holder=new Scene(),glide=createGlide({holder},{},{prebuild:false});
assert.equal(glide.board,null);
await glide.prepare();
await glide.prepare();
assert.equal(holder.children.length,1);
assert.equal(holder.children[0],glide.board.root);
assert.equal(glide.board.root.visible,false);
assert.equal(glide.skateboard,null);
for(const plain of [false,true]){
 const board=createLongboard({},{plain}),other=createLongboard({},{plain});
 const wheels=board.root.children.filter(o=>o.name==='Wheel');
 assert.equal(wheels.length,4);
 assert.equal(board.root.children.length,7);
 let triangles=0;
 for(const o of board.root.children){
  assert(o.isMesh&&o.material.onBeforeCompile.figureLight);
  triangles+=o.geometry.index.count/3;
  const peer=other.root.getObjectByName(o.name);
  assert.equal(o.material,peer.material);
  assert.equal(o.geometry,peer.geometry);
 }
 assert.equal(triangles,31656);
 for(const face of ['Illustrated_Underside','Grip']){
  const m=board.root.getObjectByName(face);
  assert.equal(m.geometry.attributes.uv.count,m.geometry.attributes.position.count);
  assert.equal(!!m.material.map,!plain);
 }
 board.spin(.71);
 for(const wheel of wheels)assert.equal(wheel.rotation.y,.71);
 assert.equal(other.root.getObjectByName('Wheel').rotation.y,0);
 assert.equal(new Set(wheels.map(w=>w.position.toArray().join())).size,4);
}
console.log('The four hubs turn independently of the next rider. Both decks keep 31,656 triangles in seven draws.');
