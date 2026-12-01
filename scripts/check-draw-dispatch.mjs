// The draw dispatcher (src/v2/draw-dispatch.js) against the chain of wrappers it stands in for, on a small scene drawn by
// a stand-in for three's render (its projection, sort, transmission pass and renderObject, with the walk page's
// renderObjectFirst patch, scripts/three-render-object.mjs): the real group occlusion (over a stand-in WebGL2 whose
// queries answer by where the box is), quad-facing and draw runs, and a scripted floor occlusion. The same frames are
// drawn from fresh copies of the scene three ways (the chain; the dispatcher; the dispatcher deciding in renderObject)
// and must leave the same record: every draw three makes (object, material, group, camera, target, multi-draw lists,
// batch matrices, and whether the model-view matrix was the camera's), each floor-occlusion call, where each occlusion
// query is made, and the modules' counts. The frames cover a held row, deck-kind runs of a floor anchor, quads facing
// away, hidden and gated groups, a stray member, a transparent draw (the queries), a transmission pass, a render nested
// in the main pass while a part is held, an override material, another camera and a moving camera. Then: the early
// decision skips the matrices of draws that are not made; nothing is made over a chain with another wrapper in it; a
// wrapper put round the dispatcher turns the early decision off; `enabled` puts the chain back as it was.
// node scripts/check-draw-dispatch.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import {createDrawRuns} from '../src/v2/draw-runs.js';
import {installQuadFacingTest} from '../src/v2/quad-facing.js';
import {createGroupOcclusion} from '../src/v2/group-occlusion.js';
import {createDrawDispatch} from '../src/v2/draw-dispatch.js';
import {patchThreeRenderObject, threeRenderObject, withThreeRenderObject} from './three-render-object.mjs';
import {build as esbuild} from 'esbuild';
import {nativeBuild} from './native-bundle.mjs';

// The patch: once in the constructor, once first thing in renderObject, nothing else.
{
 const source = fs.readFileSync(new URL('../node_modules/three/build/three.module.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
 const out = patchThreeRenderObject(source);
 assert.match(out, /this\.renderObjectFirst = null;\n\n\t\tthis\.renderBufferDirect = function/);
 assert.match(out, /function renderObject\( object, scene, camera, geometry, material, group \) \{\n\n\t\t\tif \( _this\.renderObjectFirst !== null && _this\.renderObjectFirst\( object, scene, camera, geometry, material, group \) === true \) return;\n\n\t\t\tif \( _nodesHandler !== null/);
 assert.equal(out.split('renderObjectFirst').length - 1, 3);
 // The renderer's own draw, recorded after it is made and before any devtools observer hears of the renderer.
 const own = out.indexOf('\t\tthis.renderBufferDirectOwn = this.renderBufferDirect;\n'), made = out.indexOf('this.renderBufferDirect = function');
 assert(own > made && own < out.indexOf("__THREE_DEVTOOLS__.dispatchEvent( new CustomEvent( 'observe', { detail: this } ) );", made));
 assert.equal(out.split('renderBufferDirectOwn').length - 1, 1);
 assert.throws(() => patchThreeRenderObject(out), /not one/, 'a source patched already (or changed) fails the build');
}
// The plugins in a bundle, both ways the walk page bundles (esbuild's service and native-bundle.mjs): three loaded from
// its file, and three loaded by a plugin of its own (as v2-plugin.mjs loads every source, through its sourceAdapters),
// whose own change to three must stay.
{
 const entry = `output/check-draw-dispatch-entry-${process.pid}.js`;
 fs.mkdirSync('output', {recursive: true}); fs.writeFileSync(entry, "import {WebGLRenderer} from 'three';\nglobalThis.__renderer = WebGLRenderer;\n");
 const own = {name: 'own-loader', setup(b) {
  b.onResolve({filter: /^three$/}, () => ({path: path.resolve('node_modules/three/build/three.module.js'), namespace: 'own'}));
  b.onResolve({filter: /.*/, namespace: 'own'}, a => ({path: path.resolve(a.resolveDir, a.path), namespace: 'own'}));
  b.onLoad({filter: /.*/, namespace: 'own'}, a => fail && /three\.module\.js$/.test(a.path) ? {errors: [{text: 'the loader says no'}], ...(fail === 'empty' ? {contents: ''} : {})} : ({contents: fs.readFileSync(a.path, 'utf8') + (/three\.module\.js$/.test(a.path) ? '\nglobalThis.__adapted = 1;' : ''), loader: 'js', resolveDir: path.dirname(a.path)}));
 }};
 let fail = false;
 // (esbuild's service where it runs: a restricted Windows session has no pipes for it, and the walk page then bundles
 // natively, as here)
 try {
  let service = true;
  try { await esbuild({stdin: {contents: ''}, write: false, logLevel: 'silent'}); } catch (e) { if (process.platform !== 'win32' || e.code !== 'EPERM') throw e; service = false; console.log('check-draw-dispatch: no esbuild service here; native bundling only'); }
  const bundlers = service ? [esbuild, nativeBuild] : [nativeBuild];
  for (const bundle of bundlers) for (const [name, plugins] of [['file', [threeRenderObject]], ['own', [threeRenderObject, withThreeRenderObject(own)]]]) {
   const text = (await bundle({entryPoints: [entry], bundle: true, format: 'esm', write: false, plugins, logLevel: 'silent'})).outputFiles[0].text;
   assert.equal(text.split('renderObjectFirst').length - 1, 3, `${bundle === esbuild ? 'esbuild' : 'native'} ${name}: three patched once`);
   assert.equal(text.includes('__adapted'), name === 'own', `${name}: the loader's own change stays`);
  }
  // A loader's own error about three comes through as it is (with no contents, or empty ones).
  for (fail of [true, 'empty']) for (const bundle of bundlers) await assert.rejects(() => bundle({entryPoints: [entry], bundle: true, format: 'esm', write: false, plugins: [threeRenderObject, withThreeRenderObject(own)], logLevel: 'silent'}), /the loader says no/);
 } finally { fs.rmSync(entry, {force: true}); }
}

// A draw the early decision holds back or leaves out keeps the model-view and normal matrices it had, so nothing the walk
// runs may read another object's: no use of them in its source but draw-runs.js's (its batches and rows) and the
// dispatcher's own, nor in the packages it bundles (three's add-ons and three-mesh-bvh, followed through their
// imports, as v2-plugin.mjs resolves them). esbuild finds the uses: renaming those two properties (mangleProps, quoted
// ones too) changes a file's code exactly where it uses them, however written (a member, a key, a destructured name),
// and never a shader's text.
{
 const {createRequire} = await import('node:module'), {spawnSync} = await import('node:child_process');
 const require = createRequire(import.meta.url), names = /^(modelViewMatrix|normalMatrix)$/;
 let service = true;
 const uses = async (text, loader) => {
  if (!/modelViewMatrix|normalMatrix/.test(text)) return false;
  if (service) try {
   const {transform} = await import('esbuild');
   const out = await transform(text, {loader, mangleProps: names, mangleQuoted: true, mangleCache: {}, logLevel: 'silent'});
   return Object.keys(out.mangleCache || {}).length > 0;
  } catch (e) { if (process.platform !== 'win32' || e.code !== 'EPERM') throw e; service = false; }
  const binary = require.resolve('@esbuild/win32-x64/esbuild.exe'), run = args => spawnSync(binary, ['--loader=' + loader, ...args], {input: text, encoding: 'utf8', windowsHide: true}).stdout;
  return run(['--mangle-props=^(modelViewMatrix|normalMatrix)$', '--mangle-quoted']) !== run([]);
 };
 // The probe itself: each way of using them is found, a shader's text is not.
 for (const [text, use] of [['o.modelViewMatrix.x;', true], ['const {modelViewMatrix} = o;', true], ['const {normalMatrix: n} = o;', true], ["o[\n'modelViewMatrix'\n];", true],
  ['const s = `uniform mat4 modelViewMatrix; gl_Position = projectionMatrix * modelViewMatrix * p;`;', false], ["const t = 'modelViewMatrix is a uniform';", false]])
  assert.equal(await uses(text, 'js'), use, text);
 const allowed = new Set(['src/v2/draw-runs.js', 'src/v2/draw-dispatch.js']), found = [], packages = new Set();
 for (const rel of fs.readdirSync('src', {recursive: true})) {
  const file = 'src/' + rel.replaceAll('\\', '/');
  if (!/\.(m?js|ts)$/.test(file)) continue;
  const text = fs.readFileSync(file, 'utf8');
  for (const m of text.matchAll(/(?:from|import\s*\(|require\s*\()\s*['"]((?:three\/addons\/|three-mesh-bvh)[^'"]*)['"]/g)) packages.add(m[1]);
  if (!allowed.has(file) && await uses(text, file.endsWith('.ts') ? 'ts' : 'js')) found.push(file);
 }
 // What the walk bundles of them: a bundle of just those imports, resolved as v2-plugin.mjs resolves (require.resolve,
 // three left out), and the files its metafile lists.
 const deps = `output/check-draw-dispatch-deps-${process.pid}.js`;
 fs.writeFileSync(deps, [...packages].map((s, i) => `import * as m${i} from ${JSON.stringify(s)};globalThis.__m${i} = m${i};`).join('\n'));
 const asV2 = {name: 'as-v2', setup(b) { b.onResolve({filter: /^[^./]/}, a => a.path === 'three' ? {path: 'three', external: true} : {path: require.resolve(a.path, {paths: [a.resolveDir || process.cwd()]})}); }};
 let seen;
 try {
  const options = {entryPoints: [deps], bundle: true, format: 'esm', write: false, metafile: true, plugins: [asV2], logLevel: 'silent'};
  let result;
  try { result = await esbuild(options); } catch (e) { if (process.platform !== 'win32' || e.code !== 'EPERM') throw e; result = await nativeBuild(options); }
  seen = Object.keys(result.metafile.inputs).map(f => path.resolve(f)).filter(f => !f.includes('check-draw-dispatch-deps'));
 } finally { fs.rmSync(deps, {force: true}); }
 for (const file of seen) if (await uses(fs.readFileSync(file, 'utf8'), 'js')) found.push(path.relative('.', file));
 assert(packages.size > 3 && seen.some(f => /SkeletonUtils/.test(f)) && seen.some(f => /three-mesh-bvh[\\/]build/.test(f)), 'the bundled packages are found, through their imports');
 assert.deepEqual(found, [], 'uses of other objects\' matrices the early decision would leave stale');
}

// A stand-in WebGL2: queries answer whether the box asked about lies in front of z = -20 (behind it: hidden).
class Context {}
globalThis.WebGL2RenderingContext = Context;
function context(log) {
 const gl = Object.create(Context.prototype), results = new Map();
 let lo = null, hi = null, current = null, id = 0;
 Object.assign(gl, {VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, LINK_STATUS: 3, ARRAY_BUFFER: 4, ELEMENT_ARRAY_BUFFER: 5, ARRAY_BUFFER_BINDING: 6,
  VERTEX_ARRAY_BINDING: 7, CURRENT_PROGRAM: 8, STATIC_DRAW: 9, UNSIGNED_BYTE: 10, TRIANGLES: 11, ANY_SAMPLES_PASSED_CONSERVATIVE: 12,
  QUERY_RESULT_AVAILABLE: 13, QUERY_RESULT: 14, getExtension: () => null, isContextLost: () => false, createProgram: () => ({}),
  createShader: () => ({}), shaderSource() {}, compileShader() {}, attachShader() {}, deleteShader() {}, bindAttribLocation() {}, linkProgram() {},
  getProgramParameter: () => true, deleteProgram() {}, getUniformLocation: (p, n) => n, createVertexArray: () => ({}), createBuffer: () => ({}),
  getParameter: () => null, bindVertexArray() {}, bindBuffer() {}, bufferData() {}, enableVertexAttribArray() {}, vertexAttribPointer() {},
  uniformMatrix4fv() {}, uniform1f() {}, uniform3f(n, x, y, z) { if (n === 'lo') lo = [x, y, z]; else hi = [x, y, z]; },
  createQuery: () => ({id: ++id}), deleteQuery() {}, beginQuery(t, q) { current = q; }, endQuery() { current = null; },
  drawElements() { const z = (lo[2] + hi[2]) / 2; results.set(current, z > -20 ? 1 : 0); log.push(['query', z.toFixed(2)]); },
  getQueryParameter: (q, p) => p === 13 ? true : results.get(q)});
 return gl;
}

// Three's render, as far as the walk's draws see it.
function makeRenderer(log) {
 const gl = context(log);
 const ext = {multiDrawElementsWEBGL() {}, multiDrawElementsInstancedWEBGL() {}};
 let target = null;
 const r = {renderObjectFirst: null, info: {autoReset: true, render: {frame: 0, calls: 0, triangles: 0}}, shadowMap: {enabled: false}, xr: {isPresenting: false},
  extensions: {has: n => n === 'WEBGL_multi_draw', get: () => ext}, domElement: new EventTarget(), capabilities: {logarithmicDepthBuffer: false, reversedDepthBuffer: false},
  state: {setBlending() {}, setCullFace() {}, setPolygonOffset() {}, useProgram() {}, buffers: {color: {setMask() {}}, depth: {setTest() {}, setFunc() {}, setMask() {}}}},
  getContext: () => gl, getRenderTarget: () => target, setRenderTarget: t => { target = t; }};
 const same = (a, b) => a.elements.every((v, i) => v === b.elements[i]);
 const mv = new T.Matrix4();
 r.renderBufferDirect = function(camera, scene, geometry, material, object, group) {
  // three r187 makes no call (and counts none) for a range that ends before it starts (an empty one is a call), for an
  // instanced mesh or instanced geometry of no instances, or a batch of no sub-draws.
  const total = geometry.index ? geometry.index.count : geometry.attributes.position.count, start = Math.max(geometry.drawRange.start, group ? group.start : 0, 0);
  if (Math.min(total, geometry.drawRange.start + geometry.drawRange.count, group ? group.start + group.count : Infinity) - start < 0 ||
      object.isBatchedMesh && object._multiDrawCount === 0 || !object.isBatchedMesh && object.isInstancedMesh && object.count === 0 ||
      !object.isBatchedMesh && !object.isInstancedMesh && geometry.isInstancedBufferGeometry && Math.min(geometry.instanceCount, geometry._maxInstanceCount ?? Infinity) === 0) { log.push(['none', object.name]); return; }
  r.info.render.calls++;
  const row = ['draw', object.name, material.name || material.type, group ? group.start + ':' + group.count : '-', camera.name, target ? 'target' : 'canvas', material.side];
  if (object.isBatchedMesh) {
   const n = object._multiDrawCount;
   row.push(Array.from(object._multiDrawStarts.slice(0, n)).join(','), Array.from(object._multiDrawCounts.slice(0, n)).join(','),
    Array.from(object._indirectTexture.image.data.slice(0, n)).join(','), Array.from(object._matricesTexture.image.data.slice(0, 64)).map(v => +v.toFixed(4)).join(','));
  }
  row.push(same(object.modelViewMatrix, mv.multiplyMatrices(camera.matrixWorldInverse, object.matrixWorld)) ? 'mv' : 'stale');
  log.push(row);
 };
 // (as the patched three records it)
 r.renderBufferDirectOwn = r.renderBufferDirect;
 function renderObject(object, scene, camera, geometry, material, group) {
  if (r.renderObjectFirst !== null && r.renderObjectFirst(object, scene, camera, geometry, material, group) === true) return;
  object.onBeforeRender(r, scene, camera, geometry, material, group);
  object.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, object.matrixWorld);
  object.normalMatrix.getNormalMatrix(object.modelViewMatrix);
  material.onBeforeRender(r, scene, camera, geometry, object, group);
  if (material.transparent === true && material.side === T.DoubleSide && material.forceSinglePass === false) {
   material.side = T.BackSide; r.renderBufferDirect(camera, scene, geometry, material, object, group);
   material.side = T.FrontSide; r.renderBufferDirect(camera, scene, geometry, material, object, group);
   material.side = T.DoubleSide;
  } else r.renderBufferDirect(camera, scene, geometry, material, object, group);
  object.onAfterRender(r, scene, camera, geometry, material, group);
 }
 function renderObjects(list, scene, camera) {
  const override = scene.overrideMaterial;
  for (const it of list) if (it.object.layers.test(camera.layers)) renderObject(it.object, scene, camera, it.geometry, override && it.material.allowOverride ? override : it.material, it.group);
 }
 const v = new T.Vector3();
 r.render = function(scene, camera) {
  scene.updateMatrixWorld(); if (camera.parent === null) camera.updateMatrixWorld();
  scene.onBeforeRender(r, scene, camera, target);
  r.info.render.frame++;
  const opaque = [], transmissive = [], transparent = [];
  (function visit(o, groupOrder) {
   if (!o.visible) return;
   if (o.isGroup) groupOrder = o.renderOrder;
   if (o.isMesh && o.layers.test(camera.layers)) {
    const z = v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z;
    const push = (material, group) => { const it = {object: o, geometry: o.geometry, material, group, groupOrder, renderOrder: o.renderOrder, z: -z, id: o.id};
     (material.transmission > 0 ? transmissive : material.transparent ? transparent : opaque).push(it); };
    if (Array.isArray(o.material)) { for (const g of o.geometry.groups) { const m = o.material[g.materialIndex]; if (m?.visible) push(m, g); } }
    else if (o.material.visible) push(o.material, null);
   }
   for (const c of o.children) visit(c, groupOrder);
  })(scene, 0);
  opaque.sort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.material.id - b.material.id || a.z - b.z || a.id - b.id);
  transmissive.sort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || b.z - a.z || a.id - b.id);
  transparent.sort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || b.z - a.z || a.id - b.id);
  if (r.info.autoReset) { r.info.render.calls = 0; r.info.render.triangles = 0; }
  if (transmissive.length && !scene.overrideMaterial) {
   const was = target; target = transmissionTarget; renderObjects(opaque, scene, camera);
   for (const it of transmissive) if (it.material.side === T.DoubleSide && it.object.layers.test(camera.layers)) { it.material.side = T.BackSide; renderObject(it.object, scene, camera, it.geometry, it.material, it.group); it.material.side = T.DoubleSide; }
   target = was;
  }
  renderObjects(opaque, scene, camera); renderObjects(transmissive, scene, camera); renderObjects(transparent, scene, camera);
  scene.onAfterRender(r, scene, camera);
 };
 const transmissionTarget = {isRenderTarget: true, name: 'transmission'};
 return r;
}

// The scene, the same each time it is made.
async function world(mode, {wrapFirst = false, wrapUnder = false, vouch = false} = {}) {
 const log = [], r = makeRenderer(log), scene = new T.Scene(), sky = new T.Scene();
 const camera = new T.PerspectiveCamera(60, 1, .1, 200), lens = new T.PerspectiveCamera(50, 1, .1, 200), skyCamera = new T.PerspectiveCamera(60, 1, .1, 10);
 camera.name = 'main'; lens.name = 'lens'; skyCamera.name = 'sky'; lens.position.set(0, 3, 0); lens.lookAt(0, 0, -10);
 const P = new T.MeshStandardMaterial({name: 'P'}), F = new T.MeshStandardMaterial({name: 'F'}), Q = new T.MeshStandardMaterial({name: 'Q'}), R = new T.MeshStandardMaterial({name: 'R'});
 const glass = new T.MeshStandardMaterial({name: 'glass', transparent: true, opacity: .4, side: T.DoubleSide});
 const jelly = new T.MeshPhysicalMaterial({name: 'jelly', transmission: 1, side: T.DoubleSide});
 const box = new T.BoxGeometry(1, 1, 1), plank = new T.BoxGeometry(2, .1, 1);
 const at = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z);
 const add = (o, name, parent = scene) => { o.name = name; parent.add(o); return o; };
 const mesh = (name, g, m, [x, y, z], parent) => { const o = add(new T.Mesh(g, m), name, parent); o.position.set(x, y, z); return o; };
 const instanced = (name, g, m, list) => { const o = add(new T.InstancedMesh(g, m, list.length), name); list.forEach((p, i) => o.setMatrixAt(i, at(...p))); return o; };
 // Draw-run parts: a row of P, broken by Q; a nested render made from the periscope's hook while a P part is held.
 const inst1 = instanced('inst1', box, P, [[0, 0, -5], [1, 0, -5]]), inst2 = instanced('inst2', plank, P, [[0, 1, -6]]);
 const mesh1 = mesh('mesh1', plank, P, [-2, 0, -4]), lone = mesh('lone', box, R, [3, 0, -7]), lone2 = mesh('lone2', plank, R, [4, 0, -8]);
 const q = mesh('q', box, Q, [2, 0, -6]);
 // A floor anchor three makes no call for (its range starts past its index), sorted just after the P row: its row's draw
 // counts for it, as the chain counted the calls across draw runs' whole turn.
 const emptyFloor = new T.BoxGeometry(4, .1, 4); emptyFloor.setDrawRange(40, 6);
 const floor = mesh('P6_atrium_floor_actual', emptyFloor, F, [0, -3, -5]);
 // Instanced geometry of no instances, by its count and by its attributes' (three makes no call for either).
 const none = new T.InstancedBufferGeometry().copy(box); none.instanceCount = 0;
 const capped = new T.InstancedBufferGeometry().copy(box); capped.instanceCount = 5; capped._maxInstanceCount = 0;
 mesh('noInstances', none, Q, [-1, 1, -7]); mesh('cappedInstances', capped, Q, [-2, 1, -7]);
 let nested = 0;
 const periscope = mesh('periscope', box, R, [3.5, 0, -7.5]);
 periscope.onBeforeRender = (renderer, s, view) => { if (view === camera && renderer.getRenderTarget() === null && nested++ % 2 === 0) { renderer.setRenderTarget(lensTarget); renderer.render(scene, lens); renderer.setRenderTarget(null); } };
 const lensTarget = {isRenderTarget: true, name: 'lens'};
 // A deck kind: three pieces of one shared index and material, the first a floor anchor.
 const shared = new T.BufferGeometry(), n = 36;
 shared.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3).map((_, i) => i % 5 - 2), 3)); shared.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
 shared.setIndex(new T.BufferAttribute(Uint32Array.from({length: n}, (_, i) => i), 1));
 const K = new T.MeshStandardMaterial({name: 'V2_band_kind_0'});
 const piece = (name, start, count, z) => { const g = new T.BufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, shared.attributes[k]); g.setIndex(shared.index); g.setDrawRange(start, count);
  g.addGroup(start, count / 2, 0); g.addGroup(start + count / 2, count / 2, 0); g.boundingBox = new T.Box3(new T.Vector3(-2, -2, -2), new T.Vector3(2, 2, 2)); g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere());
  const o = mesh(name, g, [K], [0, -2, z]); return o; };
 const A = piece('V2_low_deck_merged_Walk_finish_kind_0', 0, 12, -3), B = piece('kindB', 12, 12, -4), C = piece('kindC', 24, 12, -5);
 // Quads: one facing away (left out), one facing the eye.
 const quad = new T.PlaneGeometry(1, 1), Qd = new T.MeshStandardMaterial({name: 'quad'});
 const away = mesh('away', quad, Qd, [0, 2, -6]); away.rotation.y = Math.PI; const toward = mesh('toward', quad, Qd, [1, 2, -6]);
 // Occlusion groups: a room behind z = -20 (its box answers hidden), one in front, and the gated room's members.
 const room1 = add(new T.Group(), 'room1'), room2 = add(new T.Group(), 'room2'), room3 = add(new T.Group(), 'room3');
 const r1a = mesh('r1a', box, R, [0, 0, -40], room1), r1b = mesh('r1b', box, Q, [1, 0, -40], room1), r1c = mesh('r1c', box, glass, [2, 0, -40], room1);
 r1b.onBeforeRender = () => {};
 const r2a = mesh('r2a', box, R, [0, 0, -10], room2), r3a = mesh('r3a', box, Q, [-3, 0, -45], room3), r3b = mesh('r3b', plank, R, [-4, 0, -45], room3);
 // Transparent and transmissive draws.
 const pane = mesh('pane', box, glass, [0, 0, -2]), blob = mesh('blob', box, jelly, [-1, 0, -3]);
 add(new T.Mesh(box, new T.MeshBasicMaterial({name: 'sky'})), 'skybox', sky);
 scene.updateMatrixWorld(true);
 // A floor occlusion that answers by script: kindC left out on two frames in three, every call written down.
 const anchors = new WeakMap([[A, {}], [floor, {}]]);
 const floors = {anchors,
  early: (frame, g, m, o, group) => { log.push(['early', o.name, group ? group.start : -1]); return o === C && frame % 3 !== 0; },
  requestProof: (frame, g, m, o, group) => { log.push(['proof', o.name, group ? group.start : -1, frame]); return false; },
  submitted: (renderer, m, group, o) => log.push(['submitted', o.name, group ? group.start : -1, renderer.info.render.calls]),
  finish: () => log.push(['finish'])};
 // A wrapper under the modules (put in after three made its renderer, or as a devtools observer hears of it); one that
 // vouches for itself (`vouch`: a tool that only records what three draws) puts itself as the renderer's own.
 if (wrapUnder) { const f = r.renderBufferDirect; r.renderBufferDirect = function() { return f.apply(this, arguments); }; if (vouch) r.renderBufferDirectOwn = r.renderBufferDirect; }
 const runs = await createDrawRuns(scene, r, [{parts: [inst1, inst2, mesh1, lone, lone2, q]}], {kinds: [{geometry: shared, material: K, pieces: [A, B, C], runs: 6}]});
 assert(runs, 'draw runs made');
 const quadFacing = installQuadFacingTest(r, scene, camera, {floorOcclusion: floors, skipped: () => occlusion.stats.skipped + occlusion.stats.gatedParts + runs.stats.folded});
 const occlusion = createGroupOcclusion(r, scene, camera, [room1, room2, room3], {gate: true});
 assert(occlusion, 'group occlusion made');
 if (wrapFirst) { const f = r.renderBufferDirect; r.renderBufferDirect = function() { return f.apply(this, arguments); }; }
 const dispatch = mode === 'chain' ? null : createDrawDispatch(r, {quadFacing, groupOcclusion: occlusion, drawRuns: runs, early: mode === 'early'});
 return {log, r, scene, sky, camera, lens, skyCamera, runs, occlusion, quadFacing, dispatch, objects: {r1a, r3a, inst1, mesh1, A, B, C, lone, periscope, pane, blob}, materials: {P, Q, R}};
}

// The frames: the walk's draw (sky, then the main camera's pass inside draw runs' around), with things changing between.
async function frames(mode, options) {
 const W = await world(mode, options), {log, r, scene, sky, camera, lens, skyCamera, runs, occlusion, objects} = W;
 const draw = view => {
  r.render(sky, skyCamera);
  if (view === camera) runs.around(view, () => r.render(scene, view)); else r.render(scene, view);
  log.push(['counts', occlusion.stats.skipped, occlusion.stats.strays, occlusion.stats.gated, occlusion.stats.hidden, runs.stats.runs, runs.stats.folded, r.info.render.calls]);
 };
 for (let f = 0; f < 14; f++) {
  log.push(['frame', f]);
  if (f === 5) { objects.r1a.position.x += 30; objects.r1a.updateMatrixWorld(); }
  if (f === 7) { camera.position.x = .3; camera.rotation.y = .02; }
  if (f === 8) objects.mesh1.material = W.materials.Q;
  if (f === 9) objects.mesh1.material = W.materials.P;
  if (f === 10) { scene.overrideMaterial = new T.MeshBasicMaterial({name: 'override'}); draw(camera); scene.overrideMaterial = null; continue; }
  if (f === 11) draw(lens);
  if (f === 12) objects.B.visible = false;
  if (f === 13) runs.enabled = false;
  // The context comes back: three makes a new info.
  if (f === 6) r.info = {autoReset: true, render: {frame: r.info.render.frame, calls: 0, triangles: 0}};
  draw(camera);
 }
 return W;
}

const chain = await frames('chain'), again = await frames('chain');
assert.deepEqual(again.log, chain.log, 'the frames are the same each time (a stand-in that is not, proves nothing)');
const kinds = new Set(chain.log.map(row => row[0]));
for (const k of ['draw', 'early', 'proof', 'submitted', 'query', 'finish', 'none']) assert(kinds.has(k), 'the frames exercise ' + k);
for (const name of ['P6_atrium_floor_actual', 'noInstances', 'cappedInstances']) assert(chain.log.some(row => row[0] === 'none' && row[1] === name), name + ' makes no call');
const rows = chain.log.filter(row => row[0] === 'counts');
assert(rows.some(row => row[1] > 0) && rows.some(row => row[2] > 0) && rows.some(row => row[3] > 0) && rows.some(row => row[6] > 0), 'skips, a stray, gating and folds happen');
assert(chain.log.some(row => row[0] === 'draw' && row[5] === 'target' && row[4] === 'main'), 'a transmission pass is drawn');
assert(chain.log.some(row => row[0] === 'draw' && row[4] === 'lens' && row[5] === 'target'), 'a render is nested in the main pass');
assert(!chain.log.some(row => row[0] === 'draw' && row.at(-1) === 'stale'), 'every draw has its camera\'s model-view matrix');

const dispatched = await frames('dispatch'), early = await frames('early');
assert(dispatched.dispatch && early.dispatch, 'the dispatcher is made on the chain');
assert.equal(dispatched.dispatch.early, false); assert.equal(early.dispatch.early, true);
const firstDifference = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) return i + ': ' + JSON.stringify(a[i]) + ' / ' + JSON.stringify(b[i]); return null; };
assert.equal(firstDifference(dispatched.log, chain.log), null, 'the dispatcher draws as the chain does');
assert.equal(firstDifference(early.log, chain.log), null, 'deciding in renderObject draws as the chain does');
const s = early.dispatch.stats;
assert(s.early > 0 && s.early < s.entries, 'some draws are decided in renderObject, not all');
assert(s.left > 0 && s.omitted > 0 && s.held > 0 && s.ours > 0 && s.drawn > 0, 'every outcome happens');
console.log('check-draw-dispatch: chain, dispatcher and early decision agree over', chain.log.length, 'records;', JSON.stringify(s));

// The early decision works out no matrices for a draw it does not make: a held part's model-view matrix is as it was
// before the frame, unless a draw made it again (a row of one, drawn alone). (No transmission pass: that pass draws every
// opaque part to its target, the usual way; nor the periscope's render, which works out its own.)
{
 const W = await world('early'), {r, scene, camera, runs, objects} = W, nan = new T.Matrix4().set(...Array(16).fill(NaN));
 W.objects.blob.visible = W.objects.periscope.visible = false;
 for (let f = 0; f < 4; f++) runs.around(camera, () => r.render(scene, camera));
 for (const o of [objects.inst1, objects.A, objects.B, objects.r3a]) o.modelViewMatrix.copy(nan);
 runs.around(camera, () => r.render(scene, camera));
 assert(Number.isNaN(objects.inst1.modelViewMatrix.elements[0]), 'a held part: no matrices');
 assert(Number.isNaN(objects.A.modelViewMatrix.elements[0]) && Number.isNaN(objects.B.modelViewMatrix.elements[0]), 'held deck pieces: no matrices');
 const W2 = await world('chain');W2.objects.blob.visible = W2.objects.periscope.visible = false;
 for (let f = 0; f < 5; f++) W2.runs.around(W2.camera, () => W2.r.render(W2.scene, W2.camera));
 W2.objects.inst1.modelViewMatrix.copy(nan); W2.runs.around(W2.camera, () => W2.r.render(W2.scene, W2.camera));
 assert(!Number.isNaN(W2.objects.inst1.modelViewMatrix.elements[0]), 'the chain works them out for a held part');
}

// Another wrapper in the chain: no dispatcher. One under the modules: the dispatcher, without the early decision. One
// put round it since: the early decision stops, the dispatcher draws under it, and switched off it hands every draw to
// the chain. A hook set round the early one: switched off, it decides nothing more.
{
 const W = await world('early', {wrapFirst: true});
 assert.equal(W.dispatch, null, 'a chain with another wrapper in it is left as it is');
 const U = await frames('early', {wrapUnder: true});
 assert(U.dispatch && U.dispatch.early === false && U.dispatch.stats.early === 0, 'no early decision over a wrapper under the modules');
 assert.equal(firstDifference(U.log, chain.log), null, 'and the draws are as the chain draws them');
 const V = await frames('early', {wrapUnder: true, vouch: true});
 assert(V.dispatch.early === true && V.dispatch.stats.early > 0, 'a wrapper under the modules that vouches for itself: the early decision');
 assert.equal(firstDifference(V.log, chain.log), null);
 // The vouch taken back (three's own draw put back as its own): the early decision stops at once.
 {
  const R = await world('early', {wrapUnder: true, vouch: true}), own = R.r.renderBufferDirectOwn;
  for (let k = 0; k < 2; k++) R.runs.around(R.camera, () => R.r.render(R.scene, R.camera));
  assert(R.dispatch.stats.early > 0);
  R.r.renderBufferDirectOwn = function() {}; const before = R.dispatch.stats.early;
  for (let k = 0; k < 2; k++) R.runs.around(R.camera, () => R.r.render(R.scene, R.camera));
  assert.equal(R.dispatch.stats.early, before, 'no early decision once the vouch is taken back');
  R.r.renderBufferDirectOwn = own;
 }
 const E = await world('early'), top = E.r.renderBufferDirect;
 const f = E.r.renderBufferDirect; E.r.renderBufferDirect = function() { return f.apply(this, arguments); };
 let before = E.dispatch.stats.early;
 for (let k = 0; k < 3; k++) E.runs.around(E.camera, () => E.r.render(E.scene, E.camera));
 assert.equal(E.dispatch.stats.early, before, 'no early decision under another wrapper');
 assert(E.dispatch.stats.entries > 0, 'the dispatcher still draws, under it');
 E.dispatch.enabled = false; assert.equal(E.dispatch.enabled, false);
 before = E.dispatch.stats.entries; const calls = [];
 for (let k = 0; k < 2; k++) { E.runs.around(E.camera, () => E.r.render(E.scene, E.camera)); calls.push(E.r.info.render.calls); }
 assert.equal(E.dispatch.stats.entries, before, 'switched off under another wrapper: every draw goes to the chain');
 assert(calls.every(n => n > 0));
 E.r.renderBufferDirect = top;
 const H = await world('early'), inner = H.r.renderObjectFirst;
 H.r.renderObjectFirst = function() { return inner.apply(this, arguments); };
 H.dispatch.early = false; before = H.dispatch.stats.early;
 for (let k = 0; k < 2; k++) H.runs.around(H.camera, () => H.r.render(H.scene, H.camera));
 assert.equal(H.dispatch.stats.early, before, 'an early decision switched off under a hook round it decides nothing');
}
// enabled: the chain back, as the modules made it, and three's renderObject as it was; and on again.
{
 const W = await world('early'), chainTop = W.occlusion.wrapper;
 W.dispatch.enabled = false;
 assert.equal(W.r.renderBufferDirect, chainTop); assert.equal(W.r.renderObjectFirst, null); assert.equal(W.dispatch.early, true, 'the early decision as set');
 W.dispatch.enabled = true;
 assert.notEqual(W.r.renderBufferDirect, chainTop); assert.equal(W.dispatch.early, true);
 // Off, then something wrapped round the chain, then on: not attached (and says so); unwrapped, on again: attached.
 W.dispatch.enabled = false; const wrapped = W.r.renderBufferDirect = function() { return chainTop.apply(this, arguments); };
 W.dispatch.enabled = true; assert.equal(W.dispatch.enabled, false, 'not on over a wrapper put round the chain'); assert.equal(W.r.renderBufferDirect, wrapped);
 W.r.renderBufferDirect = chainTop; W.dispatch.enabled = true; assert.equal(W.dispatch.enabled, true); assert.notEqual(W.r.renderBufferDirect, chainTop);
 const entries = W.dispatch.stats.entries; W.runs.around(W.camera, () => W.r.render(W.scene, W.camera)); assert(W.dispatch.stats.entries > entries, 'attached again');
 // Off under a wrapper (so left in the chain), the chain's top put back directly, on: attached again. The early
 // decision set while off reads back as set.
 {
  const X = await world('early'), chainTop2 = X.occlusion.wrapper, inner = X.r.renderBufferDirect;
  X.r.renderBufferDirect = function() { return inner.apply(this, arguments); };
  X.dispatch.enabled = false; X.r.renderBufferDirect = chainTop2; X.dispatch.enabled = true;
  const e = X.dispatch.stats.entries; X.runs.around(X.camera, () => X.r.render(X.scene, X.camera));
  assert(X.dispatch.stats.entries > e, 'attached again over the chain put back');
  X.dispatch.enabled = false; X.dispatch.early = true; assert.equal(X.dispatch.early, true, 'set while off, read back as set');
  // On, its own function saved; off, that function put back directly, on: attached again.
  X.dispatch.enabled = true; const saved = X.r.renderBufferDirect; X.dispatch.enabled = false;
  X.r.renderBufferDirect = saved; X.dispatch.enabled = true; assert.equal(X.dispatch.enabled, true);
  const e2 = X.dispatch.stats.entries; X.runs.around(X.camera, () => X.r.render(X.scene, X.camera));
  assert(X.dispatch.stats.entries > e2, 'attached again over itself put back');
 }
 W.dispatch.early = false; assert.equal(W.r.renderObjectFirst, null); W.dispatch.enabled = false; W.dispatch.enabled = true;
 assert.equal(W.dispatch.early, false, 'the early decision stays off when the dispatcher comes back'); W.dispatch.early = true; assert.equal(W.dispatch.early, true);
}
console.log('check-draw-dispatch: early matrices, fallbacks and switching ok');
