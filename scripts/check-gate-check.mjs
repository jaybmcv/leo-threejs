// The occlusion gate's check (src/v2/group-occlusion.js same()): in place (fastCheck, the default) against the comparison
// by arrays it replaces. On groups the gate records (a mesh, a multi-material mesh, an instanced mesh, a declared box, a
// nested group), every change a node can go through must read as changed both ways, an unchanged group as unchanged both
// ways, and a long random run of changes must get the same answer from both at every step. A material array of any kind
// (sparse, emptied, shrunk, a proxy or a getter that changes it) gets the same answer both ways: such a node is compared
// by arrays in both.
// node scripts/check-gate-check.mjs
import assert from 'node:assert/strict';
import * as T from 'three';
import {createGroupOcclusion} from '../src/v2/group-occlusion.js';

class Context {}
globalThis.WebGL2RenderingContext = Context;
const gl = Object.assign(Object.create(Context.prototype), {getExtension: () => null, isContextLost: () => false, createProgram: () => ({}), createShader: () => ({}),
 shaderSource() {}, compileShader() {}, attachShader() {}, deleteShader() {}, bindAttribLocation() {}, linkProgram() {}, getProgramParameter: () => true,
 getUniformLocation: () => ({}), createVertexArray: () => ({}), createBuffer: () => ({}), getParameter: () => null, bindVertexArray() {}, bindBuffer() {},
 bufferData() {}, enableVertexAttribArray() {}, vertexAttribPointer() {}});
const renderer = {getContext: () => gl, capabilities: {logarithmicDepthBuffer: false, reversedDepthBuffer: false}, render() {}, renderBufferDirect() {},
 getRenderTarget: () => null, shadowMap: {enabled: false}, xr: {isPresenting: false}, info: {render: {frame: 0, calls: 0}}};

function world(before = null) {
 const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 100);
 const room = new T.Group(); room.name = 'room'; scene.add(room);
 const A = new T.MeshStandardMaterial({name: 'A'}), B = new T.MeshStandardMaterial({name: 'B'}), C = new T.MeshStandardMaterial({name: 'C'});
 // (E only in the multi-material mesh's array, so a change to it is found there or not at all)
 const E = new T.MeshStandardMaterial({name: 'E'});
 const box = new T.BoxGeometry(1, 1, 1);
 const plain = new T.Mesh(box, A); plain.position.set(0, 0, -5);
 const multi = new T.Mesh(box.clone(), [A, E]); multi.geometry.clearGroups(); multi.geometry.addGroup(0, 18, 0); multi.geometry.addGroup(18, 18, 1); multi.position.set(2, 0, -5);
 const inst = new T.InstancedMesh(box.clone(), B, 3); for (let i = 0; i < 3; i++) inst.setMatrixAt(i, new T.Matrix4().makeTranslation(i, 1, -6));
 const declared = new T.Mesh(new T.PlaneGeometry(1, 1), C); declared.userData.occlusionBox = new T.Box3(new T.Vector3(-1, -1, -1), new T.Vector3(1, 1, 1)); declared.position.set(-2, 0, -5);
 const inner = new T.Group(); inner.position.set(0, 2, -5); const leaf = new T.Mesh(box.clone(), C); inner.add(leaf);
 room.add(plain, multi, inst, declared, inner);
 before?.({A, B, C, E, nodes: {plain, multi, inst, declared, inner, leaf}});
 scene.updateMatrixWorld(true);
 const occlusion = createGroupOcclusion(renderer, scene, camera, [room], {gate: true});
 assert(occlusion, 'made');
 // One main render's hooks: the group, its members now enrolled, is measured again and recorded (the camera faces away,
 // so nothing is asked of the GPU).
 camera.rotation.y = Math.PI; camera.updateMatrixWorld();
 scene.onBeforeRender(renderer, scene, camera, null); scene.onAfterRender(renderer, scene, camera);
 return {scene, room, occlusion, A, B, C, E, nodes: {plain, multi, inst, declared, inner, leaf}};
}
const answer = W => W.occlusion.compare(W.room);
const T0 = world();
assert.deepEqual(answer(T0), [true, true], 'a group as recorded is unchanged both ways');

// Every change a node can go through.
const texture = new T.Texture();
const changes = {
 'a child added': W => W.nodes.plain.add(new T.Object3D()),
 're-parented': W => W.nodes.inner.add(W.nodes.plain),
 'material swapped': W => { W.nodes.plain.material = W.B; },
 'material array swapped': W => { W.nodes.multi.material = [W.A, W.B]; },
 'array member hook before': W => { W.E.onBeforeRender = () => {}; },
 'array member compile hook': W => { W.E.onBeforeCompile = () => {}; },
 'array member displacement': W => { W.E.displacementMap = texture; },
 'array member swapped in place': W => { W.nodes.multi.material[1] = W.C; },
 'array member emptied in place': W => { W.nodes.multi.material[1] = null; },
 'array member added in place': W => { W.nodes.multi.material.push(W.C); },
 'geometry swapped': W => { W.nodes.plain.geometry = W.nodes.plain.geometry.clone(); },
 'positions swapped': W => { const g = W.nodes.plain.geometry; g.setAttribute('position', g.attributes.position.clone()); },
 'positions rewritten': W => { W.nodes.plain.geometry.attributes.position.needsUpdate = true; },
 'index swapped': W => { const g = W.nodes.plain.geometry; g.setIndex(g.index.clone()); },
 'index rewritten': W => { W.nodes.plain.geometry.index.needsUpdate = true; },
 'draw range start': W => { W.nodes.plain.geometry.setDrawRange(3, Infinity); },
 'draw range count': W => { W.nodes.plain.geometry.setDrawRange(0, 12); },
 'instances rewritten': W => { W.nodes.inst.instanceMatrix.needsUpdate = true; },
 'instances swapped': W => { W.nodes.inst.instanceMatrix = W.nodes.inst.instanceMatrix.clone(); },
 'instance count': W => { W.nodes.inst.count = 2; },
 'declared box swapped': W => { W.nodes.declared.userData.occlusionBox = W.nodes.declared.userData.occlusionBox.clone(); },
 'declared box changed': W => { W.nodes.declared.userData.occlusionBox.expandByScalar(1); },
 'declared box dropped': W => { delete W.nodes.declared.userData.occlusionBox; },
 'node hook before': W => { W.nodes.leaf.onBeforeRender = () => {}; },
 'node hook after': W => { W.nodes.leaf.onAfterRender = () => {}; },
 'never culled': W => { W.nodes.leaf.frustumCulled = false; },
 // (C and B only on nodes with one material, A also in the array: each found where it is)
 'material hook before': W => { W.C.onBeforeRender = () => {}; },
 'shared material hook before': W => { W.A.onBeforeRender = () => {}; },
 'material compile hook': W => { W.B.onBeforeCompile = () => {}; },
 'material displacement': W => { W.C.displacementMap = texture; },
 'moved': W => { W.nodes.leaf.position.x += .25; W.scene.updateMatrixWorld(true); },
 'group node moved': W => { W.nodes.inner.position.y += .25; W.scene.updateMatrixWorld(true); },
};
for (const [name, change] of Object.entries(changes)) {
 const W = world();
 assert.deepEqual(answer(W), [true, true], name + ': unchanged before');
 change(W);
 assert.deepEqual(answer(W), [false, false], name + ': read as changed both ways');
}
// An empty member (no hooks of its own) taken off the end of a material array in place: read as changed both ways.
{
 const W = world(W => { W.nodes.multi.material = [W.A, W.E, null]; });
 assert.deepEqual(answer(W), [true, true]);
 W.nodes.multi.material.pop();
 assert.deepEqual(answer(W), [false, false], 'empty member removed: read as changed both ways');
}
// Put back as it was: unchanged again both ways (an array member, a swapped material, a hook).
{
 const W = world(), m = W.nodes.multi.material[1], mat = W.nodes.plain.material;
 W.nodes.multi.material[1] = W.C; W.nodes.plain.material = W.B; W.nodes.leaf.onBeforeRender = () => {};
 assert.deepEqual(answer(W), [false, false]);
 W.nodes.multi.material[1] = m; W.nodes.plain.material = mat; delete W.nodes.leaf.onBeforeRender;
 assert.deepEqual(answer(W), [true, true], 'put back: unchanged both ways');
}
// A sparse material array recorded as such, then compacted to another: the same answer both ways at each step.
{
 const W = world(W => { W.nodes.multi.material = [W.A, , W.E]; });
 assert.deepEqual(answer(W), [true, true], 'a sparse material array as recorded: unchanged both ways');
 W.nodes.multi.material.splice(0, 3, W.A, W.B);
 assert.deepEqual(answer(W), [false, false], 'compacted to another: changed both ways');
}
// Getters on an array's members that shrink it, or swap in another material, as they are read: the same answer both ways.
{
 const W = world(W => { W.nodes.multi.material = [W.A, null]; });
 const m = W.nodes.multi.material;
 Object.defineProperty(m, 0, {configurable: true, get() { m.length = 1; return W.A; }});
 const [arrays, inPlace] = answer(W);
 assert.equal(inPlace, arrays, 'a shrinking getter');
 const W2 = world(), m2 = W2.nodes.multi.material, other = new T.MeshStandardMaterial(); other.onBeforeRender = () => {};
 let reads = 0;Object.defineProperty(m2, 1, {configurable: true, get() { return reads++ ? other : W2.E; }});
 const [arrays2, inPlace2] = answer(W2);
 assert.equal(inPlace2, arrays2, 'a swapping getter');
}
// An undefined member recorded, then deleted in place (a hole where it was): read as changed both ways.
{
 const W = world(W => { W.nodes.multi.material = [W.A, undefined, W.E]; });
 assert.deepEqual(answer(W), [true, true]);
 delete W.nodes.multi.material[1];
 assert.deepEqual(answer(W), [false, false], 'a recorded undefined member deleted in place: read as changed both ways');
}
// A member deleted from an array that still reads it there (a proxy): read as changed both ways.
{
 const W = world(W => { W.nodes.multi.material = new Proxy([W.A, W.E], {get: (t, k, r) => k === '1' && !(1 in t) ? W.E : Reflect.get(t, k, r)}); });
 assert.deepEqual(answer(W), [true, true]);
 delete W.nodes.multi.material[1];
 assert.deepEqual(answer(W), [false, false], 'a deleted member a proxy still reads: read as changed both ways');
}
// A random run: each step a group freshly recorded (its multi-material array sometimes with empty members), then none
// to three random changes (members deleted in place among them): the two agree at every step, holes and all.
{
 let seed = 7;const random = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, pick = list => list[Math.floor(random() * list.length)];
 const more = {'member deleted in place': W => { delete W.nodes.multi.material[Math.floor(random() * W.nodes.multi.material.length)]; },
  'member emptied': W => { W.nodes.multi.material[Math.floor(random() * W.nodes.multi.material.length)] = pick([null, undefined]); }};
 const all = {...changes, ...more}, names = Object.keys(all);
 const setups = [W => {}, W => { W.nodes.multi.material = [W.A, undefined, W.E]; }, W => { W.nodes.multi.material = [W.A, null, W.E, undefined]; }];
 let unchanged = 0, changed = 0, sparse = 0;
 for (let step = 0; step < 400; step++) {
  const W = world(pick(setups)), n = Math.floor(random() * 4), done = [];
  for (let k = 0; k < n; k++) { const name = pick(names); try { all[name](W); done.push(name); } catch {} }
  const [arrays, inPlace] = answer(W), m = W.nodes.multi.material, holes = Array.isArray(m) && Array.from({length: m.length}, (_, i) => i in m).includes(false);
  assert.equal(inPlace, arrays, `step ${step} (${done.join(', ')})`);
  if (holes) sparse++;
  if (arrays) unchanged++; else changed++;
 }
 assert(unchanged > 50 && changed > 150 && sparse > 5, `the run reaches both answers and holes (${unchanged}/${changed}/${sparse})`);
}
console.log(`check-gate-check: ${Object.keys(changes).length} changes read as changed both ways; a random run of 400 fresh groups agrees at every step; any material array alike both ways`);
