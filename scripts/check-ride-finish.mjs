import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {createTubeMesh} from '../src/walk/keel-club.public.js';
import {createLongboard} from '../src/walk/longboard.js';
import {Scene,ShaderLib,Vector3} from 'three';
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

const ring=createTubeMesh();
assert.equal(ring.geometry,createTubeMesh().geometry);
assert.equal(ring.material,createTubeMesh().material);
const shader={...ShaderLib.standard};
ring.material.onBeforeCompile(shader);
assert.match(shader.vertexShader,/vRing=uv/);
assert.match(shader.fragmentShader,/pulse=[\s\S]*outgoingLight=dye/);

globalThis.document={createElement:()=>createCanvas(1,1)};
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
