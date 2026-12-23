// Group occlusion's matrix check for the groups shown alone (src/v2/group-occlusion.js `fastBegin`, the default) against
// the check of every group each frame it replaces (?occlusionbegin=0).
// - The same decisions: two identical scenes, one each way, go through the same long random run: rooms moved (shown or
//   under a hidden band; every other room, the rest stay and are gated), loose parts of a slab moved, bands hidden and shown, a lift moved every few frames, the eye
//   walked and turned. The GPU's answer for each box is a fixed function of the box asked about, so a box out of date is
//   asked about and answered differently. Every frame both ways must hide, gate, ask about and draw exactly the same,
//   and the new way must compare fewer parts while a band is hidden. (A mesh moving inside a room that stays is found by
//   neither check, only when its group is measured in turn; the new way may then measure a group shown again a frame
//   sooner than the old, a box no older than the old way's, so the run moves no such mesh.)
// - A room moved away while its band was hidden, measured there in turn and moved back exactly before the band is shown
//   again is measured again (each measure records the matrices it went by), and is never hidden on the box of where it
//   was.
// node scripts/check-occlusion-begin.mjs
import assert from 'node:assert/strict';
import * as T from 'three';
import {createGroupOcclusion} from '../src/v2/group-occlusion.js';

class Context {}
globalThis.WebGL2RenderingContext = Context;
// One seeded run of random numbers per scene, the same in both.
const random = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
// The canary (a box a centimetre across) always shows; any other box shows by a hash of where it is.
const hashed = (lo, hi) => Math.floor(Math.abs(lo[0] * 13.7 + lo[1] * 5.3 + hi[2] * 3.1 + hi[0] * 1.9) * 10) % 3 === 0;

function fakeGl(shows) {
 const uniforms = new Map();let open = null;
 const answer = () => { const lo = uniforms.get('lo'), hi = uniforms.get('hi'); return hi[0] - lo[0] < .02 || shows(lo, hi); };
 return Object.assign(Object.create(Context.prototype), {getExtension: () => null, isContextLost: () => false, createProgram: () => ({}), createShader: () => ({}),
  shaderSource() {}, compileShader() {}, attachShader() {}, deleteShader() {}, bindAttribLocation() {}, linkProgram() {}, getProgramParameter: () => true,
  getUniformLocation: (p, name) => ({name}), createVertexArray: () => ({}), createBuffer: () => ({}), getParameter: () => null, bindVertexArray() {}, bindBuffer() {},
  bufferData() {}, enableVertexAttribArray() {}, vertexAttribPointer() {}, uniformMatrix4fv() {}, uniform1f() {}, drawElements() {}, drawElementsInstanced() {},
  uniform3f(at, x, y, z) { uniforms.set(at.name, [x, y, z]); }, uniform3fv() { throw Error('pieces are not used here'); },
  createQuery: () => ({}), deleteQuery() {}, beginQuery(target, q) { open = q; }, endQuery() { open.result = answer(); open = null; },
  QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2, ANY_SAMPLES_PASSED_CONSERVATIVE: 3,
  getQueryParameter: (q, what) => what === 1 ? true : q.result});
}

function base(shows) {
 const gl = fakeGl(shows), drawn = [];
 const state = {setBlending() {}, setCullFace() {}, setPolygonOffset() {}, useProgram() {}, buffers: {color: {setMask() {}}, depth: {setTest() {}, setFunc() {}, setMask() {}}}};
 const renderer = {getContext: () => gl, capabilities: {logarithmicDepthBuffer: false, reversedDepthBuffer: false}, render() {}, state,
  renderBufferDirect(camera, scene, geometry, material, object) { drawn.push(object); },
  getRenderTarget: () => null, shadowMap: {enabled: false}, xr: {isPresenting: false}, info: {render: {frame: 0, calls: 0}}};
 return {renderer, drawn, scene: new T.Scene(), camera: new T.PerspectiveCamera(60, 1, .1, 100), material: new T.MeshStandardMaterial(), geometry: new T.BoxGeometry(1, 1, 1),
  bands: [], rooms: [], slabs: [], meshes: []};
}

function world(seed) {
 const W = base(hashed), rnd = random(seed), at = (a, b) => a + (b - a) * rnd();
 Object.assign(W, {rnd, at});
 const mesh = parent => { const m = new T.Mesh(W.geometry, W.material); m.position.set(at(-1.5, 1.5), at(-1, 1), at(-1.5, 1.5)); parent.add(m); W.meshes.push(m); return m; };
 for (let b = 0; b < 3; b++) {
  const band = new T.Group(); band.position.y = (b - 1) * 4; W.scene.add(band); W.bands.push(band);
  for (let r = 0; r < 5; r++) {
   const room = new T.Group(); room.position.set(at(-8, 8), at(-1, 1), at(-40, -8)); band.add(room); W.rooms.push(room);
   for (let k = 0; k < 2 + (r % 2); k++) mesh(room);
  }
  // A group of loose meshes (as the baked dressing's slabs are): {name, parts}, each part compared.
  const parts = [];for (let k = 0; k < 3; k++) { const m = mesh(band); m.position.set(at(-8, 8), at(-1, 1), at(-40, -8)); parts.push(m); }
  W.slabs.push({name: 'slab' + b, parts});
 }
 // A lift, straight under the scene and always shown, that moves every few frames.
 W.lift = new T.Group(); W.lift.position.set(3, 0, -15); W.scene.add(W.lift); W.rooms.push(W.lift); mesh(W.lift);
 W.scene.updateMatrixWorld(true);
 return W;
}

const occlusionFor = (W, fastBegin) => {
 const occlusion = createGroupOcclusion(W.renderer, W.scene, W.camera, [...W.rooms, ...W.slabs], {gate: true, fastBegin});
 assert(occlusion, 'made');
 return occlusion;
};

// One frame's hooks as three calls them, with every shown mesh of an ungated root sent to draw.
function draw(W, occlusion) {
 W.scene.updateMatrixWorld();W.camera.updateMatrixWorld();
 W.drawn.length = 0;
 W.scene.onBeforeRender(W.renderer, W.scene, W.camera, null);
 const hidden = [...W.rooms, ...W.slabs].map(root => occlusion.hiddenRoot(root));
 const shown = o => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === W.scene) return true; } return false; };
 for (const m of W.meshes) if (shown(m)) W.renderer.renderBufferDirect(W.camera, W.scene, m.geometry, m.material, m, null);
 W.scene.onAfterRender(W.renderer, W.scene, W.camera);
 const s = occlusion.stats;
 return {hidden, drawn: W.drawn.map(m => W.meshes.indexOf(m)), stats: {hidden: s.hidden, inView: s.inView, gated: s.gated, gatedParts: s.gatedParts, skipped: s.skipped,
  strays: s.strays, queries: s.queries, couldGate: s.couldGate, answers: s.answers}, compared: s.compared};
}
// The run's changes for one frame.
function change(W, n) {
 const {rnd, at} = W;
 // (every other room only: one moved once is a mover from then on, never gated, and the still ones keep the gate in use)
 if (rnd() < .3) { const r = W.rooms[1 + 2 * Math.floor(rnd() * (W.rooms.length >> 1))]; r.position.set(at(-8, 8), at(-1, 1), at(-40, -8)); }
 if (rnd() < .15) { const s = W.slabs[Math.floor(rnd() * W.slabs.length)]; s.parts[Math.floor(rnd() * s.parts.length)].position.x += at(-.4, .4); }
 if (rnd() < .06) { const b = W.bands[Math.floor(rnd() * W.bands.length)]; b.visible = !b.visible; }
 if (n % 3 === 0) W.lift.position.y = Math.sin(n / 9) * 3;
 if (rnd() < .4) { W.camera.position.x += at(-.3, .3); W.camera.position.z += at(-.3, .3); }
 if (rnd() < .2) W.camera.rotation.y = at(-.6, .6);
}

let frames = 0, hiddenFrames = 0, gatedFrames = 0, fewer = 0, bandHidden = 0;
for (const seed of [1, 7, 42]) {
 const A = world(seed), B = world(seed);
 const fast = occlusionFor(A, true), every = occlusionFor(B, false);
 const total = A.rooms.length + A.slabs.reduce((n, x) => n + x.parts.length, 0);
 for (let n = 0; n < 2500; n++) {
  change(A, n); change(B, n);
  const a = draw(A, fast), b = draw(B, every);
  assert.deepEqual(a.hidden, b.hidden, `seed ${seed} frame ${n}: the same groups hidden`);
  assert.deepEqual(a.drawn, b.drawn, `seed ${seed} frame ${n}: the same meshes drawn`);
  assert.deepEqual(a.stats, b.stats, `seed ${seed} frame ${n}: the same counts`);
  frames++;if (a.stats.hidden) hiddenFrames++;if (a.stats.gated) gatedFrames++;
  if (A.bands.some(x => !x.visible)) { bandHidden++; if (a.compared < total) fewer++; }
 }
}
// The run must have hidden and gated groups, and hidden bands, often enough to mean something.
assert(hiddenFrames > frames / 3, `groups hidden in ${hiddenFrames} of ${frames} frames`);
assert(gatedFrames > frames / 10, `groups gated in ${gatedFrames} of ${frames} frames`);
assert(bandHidden > frames / 5 && fewer === bandHidden, `fewer parts compared in ${fewer} of the ${bandHidden} frames with a band hidden`);

// Away and back while hidden. A box centred right of x = 4 is behind a wall; the room stands at x = 0, in view.
let awayChecked = 0;
for (const fastBegin of [true, false]) for (let phase = 0; phase < 4; phase++) {
 const W = base((lo, hi) => (lo[0] + hi[0]) / 2 < 4);
 const band = new T.Group(); W.scene.add(band); W.bands.push(band);
 const room = new T.Group(); room.position.set(0, 0, -15); band.add(room); W.rooms.push(room);
 const m = new T.Mesh(W.geometry, W.material); room.add(m); W.meshes.push(m);
 // (more groups, so the measures in turn take a few frames to come round)
 for (let k = 0; k < 6; k++) { const r = new T.Group(); r.position.set(-6 + k, 0, -30); band.add(r); W.rooms.push(r); const x = new T.Mesh(W.geometry, W.material); r.add(x); W.meshes.push(x); }
 W.scene.updateMatrixWorld(true);
 const occlusion = occlusionFor(W, fastBegin), index = W.rooms.indexOf(room);
 for (let n = 0; n < 30; n++) assert.equal(draw(W, occlusion).hidden[index], false, 'in front of the wall: shown');
 band.visible = false;room.position.x = 7;
 // (long enough for every group to be measured in turn, the room behind the wall)
 // (and then the frames of each phase of the measures every fourth frame a mover gets: moved back and shown again the same
 // frame, it is drawn before that measure comes round)
 for (let n = 0; n < 30 + phase; n++) draw(W, occlusion);
 room.position.x = 0;band.visible = true;
 let asked = 0;
 for (let n = 0; n < 60; n++) { const f = draw(W, occlusion); assert.equal(f.hidden[index], false, `${fastBegin ? 'new' : 'old'} way, phase ${phase}, frame ${n} after: back in front of the wall, shown`); asked += f.stats.queries; }
 assert(asked > 0, 'the room was asked about again');
 awayChecked++;
}
console.log(`check-occlusion-begin: ${frames} frames the same both ways (groups hidden in ${hiddenFrames}, gated in ${gatedFrames}); ` +
 `fewer parts compared in all ${bandHidden} frames with a band hidden; a room moved away and back while hidden is shown both ways (${awayChecked} cases)`);

// Stationary cameras reuse only the angular size. Every scheduled query
// still runs. A zoom, an eye change or a measured box revision must take
// effect on the very next frame, including both sides of the size limit.
{
 let queries=0;
 const W=base(()=>{queries++;return true;}),m=new T.Mesh(W.geometry,W.material);
 W.scene.add(m);m.position.z=-10;W.meshes.push(m);W.rooms.push(m);
 W.scene.updateMatrixWorld();
 const o=createGroupOcclusion(W.renderer,W.scene,W.camera,[m],{recheck:1});
 const run=()=>{
  queries=0;let corners=0;const apply=T.Vector3.prototype.applyMatrix4;
  T.Vector3.prototype.applyMatrix4=function(matrix){
   if(matrix===W.camera.matrixWorldInverse)corners++;
   return apply.call(this,matrix);
  };
  try{draw(W,o);}finally{T.Vector3.prototype.applyMatrix4=apply;}
  return [queries,corners];
 };
 const zoom=fov=>{W.camera.fov=fov;W.camera.updateProjectionMatrix();};
 assert.deepEqual(run(),[1,8]);assert.deepEqual(run(),[1,0]);
 zoom(3);assert.deepEqual(run(),[0,8]);assert.deepEqual(run(),[0,0]);
 zoom(60);assert.deepEqual(run(),[1,8]);
 W.camera.position.x=.1;assert.deepEqual(run(),[1,8]);assert.deepEqual(run(),[1,0]);
 m.position.z=-2.4;assert.deepEqual(run(),[0,8]);
 m.position.z=-12;assert.deepEqual(run(),[1,8]);assert.deepEqual(run(),[1,0]);
 console.log('PASS stationary query cadence, silhouette size across zoom, eye and bounds changes');
}

// Many prepared fittings have different indices over the very same
// POSITION. First enrolment may share the scan, never the box or an
// instance transform. A new enrolment sees even an unversioned edit.
{
 const W=base(hashed), p=new T.BufferAttribute(new Float32Array(3*4096),3);
 p.setXYZ(0,-1,-2,-3);p.setXYZ(4095,4,5,6);
 let scans=0;
 const getX=p.getX;
 p.getX=function(i){if(!i)scans++;return getX.call(this,i);};
 const enrol=(extra=false)=>{
  const group=new T.Group();W.scene.add(group);
  const mesh=(index,x)=>{
   const g=new T.BufferGeometry().setAttribute('position',p).setIndex([index,index,index]);
   const o=new T.InstancedMesh(g,W.material,1);
   o.setMatrixAt(0,new T.Matrix4().makeTranslation(x,0,0));
   group.add(o);return o;
  };
  const a=mesh(0,1),b=mesh(1,20),c=mesh(2,-5);
  const custom=mesh(3,0);custom.geometry.computeBoundingBox=function(){this.boundingBox=new T.Box3(new T.Vector3(-50,-1,-1),new T.Vector3(51,1,1));};
  const morph=mesh(4,0);
  morph.geometry.morphAttributes.position=[new T.Float32BufferAttribute([10,0,0],3)];
  const occlusion=createGroupOcclusion(W.renderer,W.scene,W.camera,[group]);
  assert.equal(a.boundingBox.max.x,extra?9:5);assert.equal(b.boundingBox.max.x,extra?28:24);
  assert.equal(c.boundingBox.min.x,-6);assert.equal(custom.boundingBox.max.x,51);
  assert.equal(morph.boundingBox.max.x,10);
  assert.notEqual(a.geometry.boundingBox,b.geometry.boundingBox);
  assert(a.geometry.boundingBox.equals(b.geometry.boundingBox));
  occlusion.dispose();
 };
 enrol();assert.equal(scans,2);
 p.setXYZ(4095,8,5,6);enrol(true);assert.equal(scans,4);
 console.log('PASS pooled position scan, separate boxes, custom and morph bounds, later edit');
}
