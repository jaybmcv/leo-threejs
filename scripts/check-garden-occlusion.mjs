// The garden cells in the walk's occlusion (occlusion-groups.js `gardens`, group-occlusion.js): the cells the garden
// finish hands over are groups of their own, after every other group (a part already in one stays there); a cell whose
// part has a hook nothing marks as keeping geometry is still trusted once the part declares where it draws
// (userData.occlusionBox, as atrium-borders.js does for the atrium trees, whose hooks only tint), and gated like any
// other; without the declaration it is never left out. With `gardens` null (the walk's default; ?gardenocclusion=1 gives them) no cell is asked about.
// node scripts/check-garden-occlusion.mjs
import assert from 'node:assert/strict';
import * as T from 'three';
import {createGroupOcclusion} from '../src/v2/group-occlusion.js';
import {occlusionGroups} from '../src/v2/occlusion-groups.js';

class Context {}
globalThis.WebGL2RenderingContext = Context;
const gl = Object.assign(Object.create(Context.prototype), {getExtension: () => null, isContextLost: () => false, createProgram: () => ({}), createShader: () => ({}),
 shaderSource() {}, compileShader() {}, attachShader() {}, deleteShader() {}, bindAttribLocation() {}, linkProgram() {}, getProgramParameter: () => true,
 getUniformLocation: () => ({}), createVertexArray: () => ({}), createBuffer: () => ({}), getParameter: () => null, bindVertexArray() {}, bindBuffer() {},
 bufferData() {}, enableVertexAttribArray() {}, vertexAttribPointer() {}});
const renderer = {getContext: () => gl, capabilities: {logarithmicDepthBuffer: false, reversedDepthBuffer: false}, render() {}, renderBufferDirect() {},
 getRenderTarget: () => null, shadowMap: {enabled: false}, xr: {isPresenting: false}, info: {render: {frame: 0, calls: 0}}};

// A tint-only hook, as atrium-borders.js gives the atrium trees: unmarked.
const tinted = () => {const m = new T.MeshBasicMaterial({name: 'Atrium / evergreen crowns', alphaTest: .36}); m.onBeforeCompile = s => {s.fragmentShader += '';}; m.onBeforeCompile.orderedMultiDraw = true; return m;};
function cell(name, x, {declare = true, plain = false} = {}) {
 const g = new T.Group(); g.name = name; g.position.set(x, 0, -8);
 const bark = new T.Mesh(new T.BoxGeometry(1, 3, 1), plain ? new T.MeshBasicMaterial({name: 'Ship / branching bark'}) : tinted()); bark.name = name + ' bark';
 const canopy = new T.Mesh(new T.SphereGeometry(2, 8, 6), plain ? new T.MeshBasicMaterial({name: 'Ship / twig and blossom atlas'}) : tinted()); canopy.name = name + ' canopy'; canopy.position.y = 3;
 for (const o of [bark, canopy]) if (declare && !plain) {o.geometry.computeBoundingBox(); o.userData.occlusionBox = o.geometry.boundingBox.clone();}
 g.add(bark, canopy); return g;
}
function world(gardens) {
 const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 100);
 const room = new T.Group(); room.name = 'room'; room.add(new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial())); scene.add(room);
 const trees = cell('Ship garden / Atrium trees', 0), bare = cell('Ship garden / Atrium trees', 6, {declare: false}), beds = cell('Ship garden / Atrium underplanting', -6, {plain: true});
 scene.add(trees, bare, beds);
 // (the room's root also listed as a garden: it stays the room's)
 const list = gardens ? () => [trees, bare, beds, room] : null;
 scene.updateMatrixWorld(true);
 const roots = occlusionGroups(scene, {featureRoots: [room], gardens: list}), occlusion = createGroupOcclusion(renderer, scene, camera, roots, {gate: true});
 // One main render's hooks, so the groups, their members now enrolled, are measured again and recorded (the camera faces
 // away: nothing is asked of the GPU), as check-gate-check.mjs does.
 camera.rotation.y = Math.PI; camera.updateMatrixWorld();
 scene.onBeforeRender(renderer, scene, camera, null); scene.onAfterRender(renderer, scene, camera);
 return {scene, camera, room, trees, bare, beds, roots, occlusion};
}

const on = world(true), given = on.roots();
assert.deepEqual(given.slice(0, 1), [on.room], 'the room features come first');
assert.deepEqual(given.slice(-4), [on.trees, on.bare, on.beds, on.room], 'the garden cells come last');
assert.equal(on.occlusion.stats.groups, 4, 'a root given twice is one group: the room, and the three cells');
// Declared tinted parts and plain parts: the gate keeps a record (every member trusted); undeclared tinted parts: none.
assert.notEqual(on.occlusion.compare(on.trees), null, 'a cell whose tinted parts declare their boxes is gated');
assert.notEqual(on.occlusion.compare(on.beds), null, 'a cell of plain parts is gated');
assert.equal(on.occlusion.compare(on.bare), null, 'a cell whose tinted parts declare nothing is never gated');
// The declared box is where the part draws: hiding the cell leaves out both parts, and only while they sit in it.
assert.equal(on.occlusion.hiddenRoot(on.trees), false, 'nothing is hidden before an answer');

const off = world(false);
assert.equal(off.roots().filter(r => r.name?.startsWith('Ship garden / ')).length, 0, 'gardens null (the default): no cell is asked about');
console.log('Garden occlusion: the cells come after every other group, a root given twice is one group, tinted parts are gated once they declare their boxes and never without, and the switch leaves every cell out.');
