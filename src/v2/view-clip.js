import {rememberMergedBounds, retainedDrawTree} from './draw-bounds.js';
import {isMainTarget} from './main-target.js';

// The main pass draws only the parts of the big merged draws that can reach the view. A deck finish kind (phone-bands.js)
// is one multi-draw of its pieces' shown bands (draw-runs.js), a piece covers a slice of the ship's plan through every
// shown deck, and the atrium facade (facade.js) is never frustum culled, so three passes each of them whole whenever any
// of it is in view. A triangle census of the main pass (2026-12-03, 1920x1080) found most of those triangles off the
// screen at the views across the atrium: 6.1 of 9.1 million at the open atrium, 5.8 of 6.1 million at the Deck 16 food
// court, 6.1 of 6.7 million at the Deck 19 forward seating; the deck finishes 3-3.8 million of them, the facade about one.
// A GPU that shades its vertices first pays for every one of them (an Apple M-series or integrated GPU most of all).
//
// Each such draw's index range is cut against the main camera's four side planes with the index-order box tree
// draw-bounds.js keeps (64-triangle leaves), down to blocks of BLOCK triangles: a block wholly outside a plane is left
// out, what remains is drawn in index order as before. A triangle outside the side planes reaches no pixel, so the
// picture is the same: only the GPU's work changes.
// - A deck kind's row (draw-runs.js drawKind: a BatchedMesh over the kind's own index, starts in bytes) draws the cut
//   sub-draws instead of its own, in the same order, in the same single multi-draw.
// - A plain mesh draws its first kept range through three, as before, then the rest in one multi-draw with the program,
//   vertex arrays and uniforms three just set for it (nothing is bound or changed in between).
// - Nothing kept: the draw is left out, and counted in `stats.skipped` (quad-facing.js's dense test counts what it
//   stands in for, as it does draw-runs.js's folds).
// The cuts are kept while the camera's planes move less than REUSE metres anywhere in the ship (the planes are pushed
// out by that much, as in the deck-clip trial, #756), so a still or slowly moving camera recomputes nothing.
//
// Main camera's own pass only (no render target but the walk's own, no override material, XR or shadows), desktop with
// WEBGL_multi_draw. Installed before draw-runs.js wraps the renderer, so draw-runs' rows reach it (its `inner`) and the
// tests outside (quad-facing.js, group-occlusion.js) see every draw as before. main.public.js: ?viewclip=0 turns it off.
const PAD = .025, REUSE = .5, MIN_TRIANGLES = 4096;

export function createViewClip(renderer, scene, camera, {bands = null, roots = [], block = 1024} = {}) {
 const gl = renderer.getContext(), multi = renderer.extensions.get('WEBGL_multi_draw');
 const stats = {enabled: true, cut: 0, kept: 0, extra: 0, skipped: 0, epochs: 0, ms: 0};
 if (!multi) return null;
 // Trees by geometry; their world extent bounds how far a plane change can move a plane's value anywhere in the ship.
 const trees = new WeakMap(), extent = [0, 0, 0];
 const register = g => {
  if (!g?.index || g.morphAttributes.position) return;
  // A big merge keeps its tree from before its arrays left (phone-bands.js); the facade's meshes keep their arrays, and
  // one over draw-bounds.js's ordinary limit gets a merge's tree (made first: the ordinary call records none for it).
  if (g.index.array && g.attributes.position?.array && g.index.count > 300000) rememberMergedBounds(g);
  const tree = retainedDrawTree(g);
  if (!tree || tree.count < MIN_TRIANGLES * 3) return;
  trees.set(g, tree);
  for (let i = 0; i < 3; i++) extent[i] = Math.max(extent[i], Math.abs(tree.boxes[6 + i]), Math.abs(tree.boxes[9 + i]));
 };
 for (const k of bands?.kinds ?? []) register(k.geometry);
 bands?.root?.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isBatchedMesh) register(o.geometry); });
 for (const root of roots) root?.traverse(o => {
  // World extent of a moved mesh: its tree is in its own space, so its world box bounds the ship's extent instead.
  if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || o.isSkinnedMesh || trees.has(o.geometry)) return;
  register(o.geometry);
  if (trees.has(o.geometry) && o.geometry.boundingBox === null) o.geometry.computeBoundingBox?.();
  const b = o.geometry.boundingBox;
  if (b && trees.has(o.geometry)) {
   o.updateWorldMatrix(true, false);
   const box = b.clone().applyMatrix4(o.matrixWorld);
   for (let i = 0; i < 3; i++) extent[i] = Math.max(extent[i], Math.abs(box.min.getComponent(i)), Math.abs(box.max.getComponent(i)));
  }
 });

 // The planes the cuts were made with (pushed out by PAD + REUSE), and their epoch.
 const planes = new Float64Array(16), next = new Float64Array(16), vp = new Float64Array(16), last = new Float64Array(16);
 let epoch = 0, ready = false, frame = -1;
 function view(cam) {
  const p = cam.projectionMatrix.elements, w = cam.matrixWorldInverse.elements;
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) vp[c * 4 + r] = p[r] * w[c * 4] + p[4 + r] * w[c * 4 + 1] + p[8 + r] * w[c * 4 + 2] + p[12 + r] * w[c * 4 + 3];
  let same = ready;
  for (let i = 0; i < 16 && same; i++) if (vp[i] !== last[i]) same = false;
  if (same) return true;
  last.set(vp);
  let keep = ready;
  for (let i = 0; i < 4; i++) {
   const axis = i >> 1, s = i % 2 ? -1 : 1, j = i * 4;
   const x = vp[3] + s * vp[axis], y = vp[7] + s * vp[4 + axis], z = vp[11] + s * vp[8 + axis], d = vp[15] + s * vp[12 + axis], n = Math.hypot(x, y, z);
   if (!(n > 0) || !Number.isFinite(n + d)) { ready = false; return false; }
   next[j] = x / n; next[j + 1] = y / n; next[j + 2] = z / n; next[j + 3] = d / n;
   if (keep && Math.abs(next[j] - planes[j]) * extent[0] + Math.abs(next[j + 1] - planes[j + 1]) * extent[1] +
       Math.abs(next[j + 2] - planes[j + 2]) * extent[2] + Math.abs(next[j + 3] - planes[j + 3]) > REUSE) keep = false;
  }
  if (!keep) { planes.set(next); epoch++; stats.epochs++; }
  ready = true;
  return true;
 }
 // The planes in a mesh's own space (its world matrix applied to the box's corners is affine, so a plane's value at a
 // world corner is the transformed plane's at the box corner).
 const local = new Float64Array(16), identity = e => e[0] === 1 && e[5] === 1 && e[10] === 1 && e[15] === 1 && !e[1] && !e[2] && !e[3] && !e[4] && !e[6] && !e[7] && !e[8] && !e[9] && !e[11] && !e[12] && !e[13] && !e[14];
 function planesFor(e) {
  if (identity(e)) return planes;
  for (let i = 0; i < 16; i += 4) {
   const x = planes[i], y = planes[i + 1], z = planes[i + 2];
   local[i] = x * e[0] + y * e[1] + z * e[2]; local[i + 1] = x * e[4] + y * e[5] + z * e[6]; local[i + 2] = x * e[8] + y * e[9] + z * e[10];
   local[i + 3] = x * e[12] + y * e[13] + z * e[14] + planes[i + 3];
  }
  return local;
 }
 // -1: the node is outside a plane; 0: inside all; else the planes still to test below it.
 function planeMask(P, b, j, mask) {
  if (b[j] === Infinity) return -1;
  for (let i = 0; i < 4; i++) if (mask & (1 << i)) {
   const p = i * 4, x = P[p], y = P[p + 1], z = P[p + 2], d = P[p + 3] + PAD + REUSE;
   const a = x > 0 ? 3 : 0, c = y > 0 ? 4 : 1, f = z > 0 ? 5 : 2;
   if (x * b[j + a] + y * b[j + c] + z * b[j + f] + d < 0) return -1;
   if (x * b[j + 3 - a] + y * b[j + 5 - c] + z * b[j + 7 - f] + d >= 0) mask &= ~(1 << i);
  }
  return mask;
 }
 // Kept index ranges of [start, end), in order, adjacent ones joined: [a0, b0, a1, b1, ...].
 function cut(tree, P, start, end, out) {
  const b = tree.boxes, span3 = block * 3;
  const walk = (node, lo, span, mask) => {
   if (lo >= end || lo + span <= start) return;
   mask = planeMask(P, b, node * 6, mask);
   if (mask < 0) return;
   if (!mask || span <= span3 || node >= tree.leaves) {
    const a = Math.max(lo, start), z = Math.min(lo + span, end), n = out.length;
    if (n && out[n - 1] === a) out[n - 1] = z; else out.push(a, z);
    return;
   }
   const half = span / 2;
   walk(node * 2, lo, half, mask);
   walk(node * 2 + 1, lo + half, half, mask);
  };
  walk(1, 0, tree.leaves * tree.stride, 15);
  return out;
 }
 // Cached cuts by geometry and range, for the planes' epoch and the mesh's world matrix.
 const cache = new WeakMap();
 function rangesFor(g, tree, e, start, end) {
  let m = cache.get(g);
  if (!m) { m = new Map(); cache.set(g, m); }
  const key = start * 4294967296 + end;
  let c = m.get(key);
  if (c && c.epoch === epoch && c.world.every((v, i) => v === e[i])) return c.out;
  if (!c) { if (m.size > 256) m.clear(); c = {epoch: 0, world: new Float64Array(16), out: []}; m.set(key, c); }
  c.epoch = epoch; c.world.set(e); c.out.length = 0;
  cut(tree, planesFor(e), start, end, c.out);
  return c.out;
 }

 const types = new WeakMap();
 const typeOf = index => {
  let t = types.get(index);
  if (t === undefined) {
   const bytes = index.array?.BYTES_PER_ELEMENT ?? gl.getBufferParameter(gl.ELEMENT_ARRAY_BUFFER, gl.BUFFER_SIZE) / index.count;
   t = bytes === 4 ? gl.UNSIGNED_INT : bytes === 2 ? gl.UNSIGNED_SHORT : bytes === 1 ? gl.UNSIGNED_BYTE : 0;
   types.set(index, t);
  }
  return t;
 };
 let starts = new Int32Array(256), counts = new Int32Array(256);
 const room = n => { if (starts.length < n) { starts = new Int32Array(n * 2); counts = new Int32Array(n * 2); } };
 const temp = {start: 0, count: 0, materialIndex: 0};

 const inner = renderer.renderBufferDirect;
 renderer.renderBufferDirect = function(cam, world, geometry, material, object, group) {
  if (!stats.enabled || cam !== camera || world !== scene || scene.overrideMaterial || renderer.xr.isPresenting || renderer.shadowMap.enabled ||
      !isMainTarget(renderer) || material.wireframe || !object.isMesh || object.isInstancedMesh || object.isSkinnedMesh || geometry.isInstancedBufferGeometry)
   return inner.apply(this, arguments);
  const tree = trees.get(geometry);
  if (!tree) return inner.apply(this, arguments);
  const t0 = performance.now();
  if (renderer.info.render.frame !== frame) {
   frame = renderer.info.render.frame;
   stats.cut = stats.kept = stats.extra = stats.skipped = 0; stats.ms = 0;
  }
  if (!view(cam)) return inner.apply(this, arguments);
  const e = object.matrixWorld.elements;
  if (object.isBatchedMesh) {
   // A deck kind's row: its sub-draws (bytes into a Uint32 index), cut in order.
   const n = object._multiDrawCount, s0 = object._multiDrawStarts, c0 = object._multiDrawCounts;
   if (!n || object._multiDrawInstances) return inner.apply(this, arguments);
   let k = 0, before = 0;
   for (let i = 0; i < n; i++) {
    const a = s0[i] / 4, z = a + c0[i]; before += c0[i];
    if (a % 3 || c0[i] % 3) { stats.ms += performance.now() - t0; return inner.apply(this, arguments); }
    const out = rangesFor(geometry, tree, e, a, z);
    room(k + out.length / 2);
    for (let j = 0; j < out.length; j += 2) { starts[k] = out[j] * 4; counts[k] = out[j + 1] - out[j]; k++; }
   }
   let after = 0;
   for (let i = 0; i < k; i++) after += counts[i];
   stats.cut += (before - after) / 3; stats.kept += after / 3; stats.extra += k - n;
   stats.ms += performance.now() - t0;
   if (!k) { stats.skipped++; return; }
   object._multiDrawStarts = starts; object._multiDrawCounts = counts; object._multiDrawCount = k;
   try { return inner.apply(this, arguments); }
   finally { object._multiDrawStarts = s0; object._multiDrawCounts = c0; object._multiDrawCount = n; }
  }
  // A plain mesh: the range three would draw (draw range and group), cut.
  const r = geometry.drawRange, a = Math.max(r.start, group ? group.start : 0), z = Math.min(geometry.index.count, r.start + r.count, group ? group.start + group.count : Infinity);
  if (z <= a || a % 3 || z % 3) { stats.ms += performance.now() - t0; return inner.apply(this, arguments); }
  const out = rangesFor(geometry, tree, e, a, z);
  let after = 0;
  for (let j = 0; j < out.length; j += 2) after += out[j + 1] - out[j];
  stats.cut += (z - a - after) / 3; stats.kept += after / 3;
  stats.ms += performance.now() - t0;
  if (!out.length) { stats.skipped++; return; }
  if (out.length === 2 && out[0] === a && out[1] === z) return inner.apply(this, arguments);
  temp.start = out[0]; temp.count = out[1] - out[0]; temp.materialIndex = group ? group.materialIndex : 0;
  const result = inner.call(this, cam, world, geometry, material, object, temp);
  if (out.length > 2) {
   // The rest with what three just bound for this mesh: its program, uniforms and vertex array.
   const type = typeOf(geometry.index), bytes = type === gl.UNSIGNED_INT ? 4 : type === gl.UNSIGNED_SHORT ? 2 : 1, m = out.length / 2 - 1;
   if (!type) return result;
   room(m);
   let tris = 0;
   for (let i = 0; i < m; i++) { starts[i] = out[2 + i * 2] * bytes; counts[i] = out[3 + i * 2] - out[2 + i * 2]; tris += counts[i]; }
   multi.multiDrawElementsWEBGL(gl.TRIANGLES, counts, 0, type, starts, 0, m);
   renderer.info.render.triangles += tris / 3;
   stats.extra += m;
  }
  return result;
 };
 // `block`: the smallest piece left out, in triangles (a test may change it; the cuts are made again).
 return {stats, set enabled(v) { stats.enabled = !!v; }, get enabled() { return stats.enabled; },
  set block(v) { block = v; epoch++; }, get block() { return block; }};
}
