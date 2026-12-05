import {LessDepth, LessEqualDepth} from 'three';
import {discreteGpu} from './desk-piece.js';
import {mergedDrawTree, retainedDrawTree} from './draw-bounds.js';
import {HELD} from './floor-occlusion.js';
import {isMainTarget, mainPassOf, mainTarget} from './main-target.js';
import {geometryKept} from './shader-hooks.js';

// The main pass draws only the parts of the big merged draws that can reach the view. A deck finish kind (phone-bands.js)
// is one multi-draw of its pieces' shown bands (draw-runs.js), a piece covers a slice of the ship's plan through every
// shown deck, and the atrium facade (facade.js) is never frustum culled, so three passes each of them whole whenever any
// of it is in view. A triangle census of the main pass (2026-12-03, 1920x1080) found most of those triangles off the
// screen at the views across the atrium: 6.1 of 9.1 million at the open atrium, 5.8 of 6.1 million at the Deck 16 food
// court, 6.1 of 6.7 million at the Deck 19 forward seating; the deck finishes 3-3.8 million of them, the facade about one.
// A GPU that shades its vertices first pays for every one of them (an Apple M-series or integrated GPU most of all).
//
// Each such draw's index range is cut with the index-order box tree draw-bounds.js keeps (64-triangle leaves), in blocks
// of `block` triangles: a block wholly outside the view pyramid is left out, and what remains is drawn in index order as
// before, holes under MIN_GAP triangles drawn through. A triangle outside the four side planes reaches no pixel (they
// pass through the eye, so it hides nothing that is in view either), so the picture is the same: only the GPU's work
// changes.
// - A deck kind's row (draw-runs.js drawKind: a BatchedMesh over the kind's own index, starts in bytes) draws the cut
//   sub-draws instead of its own, in the same order, in the same single multi-draw.
// - A plain mesh draws its first kept range through three, as before, then the rest in one multi-draw with the program,
//   vertex arrays and uniforms three just set for it (nothing is bound or changed in between). Its first draw is whole:
//   that is when its index width is read (its arrays may have left), from the index three has just bound for it.
// - Nothing kept: the draw is left out. A plain mesh answers HELD, as if draw-runs.js held it, so the floors' occlusion
//   (quad-facing.js) keeps its witnesses (sound by the same ray argument), and every left-out draw is counted in
//   `stats.skipped` for quad-facing.js's dense test.
// - At most FRAME_EXTRA sub-draws more than were submitted, a frame: past that the smallest holes are drawn through.
// The cuts are made against a widened copy of the view (side planes of a 1/WIDEN wider pyramid, pushed out by PUSH
// metres) and kept while the current view stays inside it: its eye inside the copy's four planes and its four corner
// rays facing in from each. That is exact (the current pyramid is the eye plus those rays), and holds through a turn of a
// few degrees or a short step, so a turning camera makes them again every few frames, not every frame. Past REACH metres
// from the copy's eye it is made again anyway (walking forward stays inside a copy that grows ever looser).
//
// Main camera's own pass only (the walk's main target or the canvas, no override material, XR or shadows), desktop with
// WEBGL_multi_draw. Installed before draw-runs.js wraps the renderer, so draw-runs' rows reach it (its `inner`) and the
// tests outside (quad-facing.js, group-occlusion.js) see every draw as before. main.public.js decides where it is on.
// Where view-clip is on by default (main.public.js): GPUs that name themselves integrated or Apple, which are short of
// triangles; a discrete card, a software renderer, or a name the browser hides or this does not know is left as it was.
// (Safari names every Mac's GPU "Apple GPU", so an Intel or AMD Mac counts too.) The matcher reversed depth used for its
// default until #785 made that the default everywhere.
const SOFTWARE = /swiftshader|llvmpipe|softpipe|microsoft basic render/i;
const INTEGRATED = [
 /\bintel\b(?!.*\bxe\s+max\b).*\b(uhd|iris|hd graphics)\b/i, // Intel UHD, Iris (Xe) and HD Graphics; not the Iris Xe MAX card
 /\bintel\b.*\barc\s+(graphics|1\d0v)\b/i, // a Core Ultra's Arc Graphics, Arc 130V/140V (not an Arc A or B card, A770M included)
 /\bradeon\b.*\bgraphics\b/i, // the Ryzen APUs' Radeon Graphics, Radeon Vega 8 Graphics, Radeon 780M Graphics
 /\bradeon\s*\d{3,4}m\b/i, // Radeon 680M, 780M, 890M
 /\bapple\b/i, // Apple M-series, and Safari's "Apple GPU"
 /\b(adreno|mali|powervr)\b/i, // Qualcomm, ARM and Imagination parts (Windows on ARM, Chromebooks)
];
export const weakGpu = name => {
 if (typeof name !== 'string' || !name) return false;
 const n = name.replace(/\((tm|r)\)/gi, '');
 return !SOFTWARE.test(n) && !discreteGpu(n) && INTEGRATED.some(r => r.test(n));
};

const PAD = .025, PUSH = .3, WIDEN = .9, REACH = 1, MIN_TRIANGLES = 4096, MIN_GAP = 2048, FRAME_EXTRA = 512, KEY = 67108864;
// A draw a nearer opaque surface hides wherever it covers it: depth tested as usual, never pulled towards the eye.
const hidable = m => m.depthTest && (m.depthFunc === LessDepth || m.depthFunc === LessEqualDepth) &&
 !(m.polygonOffset && (m.polygonOffsetFactor < 0 || m.polygonOffsetUnits < 0));

//
// `occlusion` (set later, main.public.js): the floors' occlusion (floor-occlusion.js) with its block masks. A node its
// mask for this tree, world matrix and eye flags hidden (behind a shown band merge for every eye in a box round this
// one) is left out like a node outside a plane; a node whose children differ is opened down to them. No mask: the cut
// is as before. The eye is this view's own (the pyramid's apex), so the mask is for the view that draws.
export function createViewClip(renderer, scene, camera, {bands = null, roots = [], block = 1024, occlusion = null} = {}) {
 if (!renderer.extensions.get('WEBGL_multi_draw')) return null;
 const stats = {enabled: true, occluding: true, cut: 0, kept: 0, extra: 0, skipped: 0, epochs: 0, ms: 0, masked: 0, hidden: 0};
 // Each geometry's tree, with the arrays and versions it was made from: anything changed since draws as submitted.
 const trees = new WeakMap();
 const keep = (g, tree) => {
  if (!tree || tree.count < MIN_TRIANGLES * 3) return;
  const p = g.attributes.position, ix = g.index;
  trees.set(g, {tree, p, ix, pv: p.version, iv: ix.version});
 };
 const usable = g => g?.index && g.attributes.position && !g.morphAttributes.position && !g.isInstancedBufferGeometry;
 // The deck merges and kinds keep their trees from before their arrays left (phone-bands.js).
 for (const k of bands?.kinds ?? []) if (usable(k.geometry)) keep(k.geometry, retainedDrawTree(k.geometry));
 bands?.root?.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isBatchedMesh && usable(o.geometry)) keep(o.geometry, retainedDrawTree(o.geometry)); });
 // The facade's meshes keep their arrays: a tree of their own, not draw-bounds.js's record (the other tests see them as
 // before).
 for (const root of roots) root?.traverse(o => {
  const g = o.geometry;
  if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || o.isSkinnedMesh || trees.has(g) || !usable(g) || !g.index.array || !g.attributes.position.array) return;
  if (g.index.count >= MIN_TRIANGLES * 3) keep(g, mergedDrawTree(g));
 });

 // The widened view the cuts were made against (planes: normal, constant, pushed out), its epoch, its eye, and the last
 // view seen. Everything is read from the view-projection three draws with (projection x matrixWorldInverse), never from
 // matrixWorld, so a scaled, mirrored or not yet updated camera cannot make the copy look bigger than it is.
 const planes = new Float64Array(16), vp = new Float64Array(16), last = new Float64Array(16), cur = new Float64Array(16);
 const rays = new Float64Array(12), eye = new Float64Array(3), at = new Float64Array(3);
 let epoch = 0, ready = false;
 const rows = (out, m, k) => {
  for (let i = 0; i < 4; i++) {
   const axis = i >> 1, s = (i % 2 ? -1 : 1) * k, j = i * 4;
   const x = m[3] + s * m[axis], y = m[7] + s * m[4 + axis], z = m[11] + s * m[8 + axis], d = m[15] + s * m[12 + axis], n = Math.hypot(x, y, z);
   if (!(n > 0) || !Number.isFinite(n + d)) return false;
   out[j] = x / n; out[j + 1] = y / n; out[j + 2] = z / n; out[j + 3] = d / n;
  }
  return true;
 };
 // The current view as a pyramid: its own side planes (left 0, right 4, bottom 8, top 12), the eye where they meet and
 // the four edge rays where neighbours meet, pointing into it. False where they make no pyramid (an orthographic view).
 const EDGES = [[0, 8], [0, 12], [4, 8], [4, 12]];
 function pyramid() {
  if (!rows(cur, vp, 1)) return false;
  // The eye: left, right and bottom planes solved together (Cramer), then checked on the top one.
  const [a, b, c] = [0, 4, 8];
  const det = cur[a] * (cur[b + 1] * cur[c + 2] - cur[b + 2] * cur[c + 1]) - cur[a + 1] * (cur[b] * cur[c + 2] - cur[b + 2] * cur[c]) + cur[a + 2] * (cur[b] * cur[c + 1] - cur[b + 1] * cur[c]);
  if (!(Math.abs(det) > 1e-9)) return false;
  const r0 = -cur[a + 3], r1 = -cur[b + 3], r2 = -cur[c + 3];
  at[0] = (r0 * (cur[b + 1] * cur[c + 2] - cur[b + 2] * cur[c + 1]) - cur[a + 1] * (r1 * cur[c + 2] - cur[b + 2] * r2) + cur[a + 2] * (r1 * cur[c + 1] - cur[b + 1] * r2)) / det;
  at[1] = (cur[a] * (r1 * cur[c + 2] - cur[b + 2] * r2) - r0 * (cur[b] * cur[c + 2] - cur[b + 2] * cur[c]) + cur[a + 2] * (cur[b] * r2 - r1 * cur[c])) / det;
  at[2] = (cur[a] * (cur[b + 1] * r2 - r1 * cur[c + 1]) - cur[a + 1] * (cur[b] * r2 - r1 * cur[c]) + r0 * (cur[b] * cur[c + 1] - cur[b + 1] * cur[c])) / det;
  if (!Number.isFinite(at[0] + at[1] + at[2]) || Math.abs(cur[12] * at[0] + cur[13] * at[1] + cur[14] * at[2] + cur[15]) > 1e-6 * (1 + Math.hypot(at[0], at[1], at[2]))) return false;
  for (let k = 0; k < 4; k++) {
   const [i, j] = EDGES[k], o = k * 3, x = cur[i + 1] * cur[j + 2] - cur[i + 2] * cur[j + 1], y = cur[i + 2] * cur[j] - cur[i] * cur[j + 2], z = cur[i] * cur[j + 1] - cur[i + 1] * cur[j];
   // Into the pyramid: on the inner side of the other two planes.
   let v = 0;
   for (let q = 0; q < 16; q += 4) if (q !== i && q !== j) v += cur[q] * x + cur[q + 1] * y + cur[q + 2] * z;
   const f = v < 0 ? -1 : 1;
   rays[o] = x * f; rays[o + 1] = y * f; rays[o + 2] = z * f;
   for (let q = 0; q < 16; q += 4) if (q !== i && q !== j && cur[q] * rays[o] + cur[q + 1] * rays[o + 1] + cur[q + 2] * rays[o + 2] < 0) return false;
  }
  return true;
 }
 // Whether the current pyramid (its eye plus its edge rays) is inside the copy, and its eye within REACH of the copy's.
 function inside() {
  if (Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]) > REACH) return false;
  for (let i = 0; i < 16; i += 4) {
   const x = planes[i], y = planes[i + 1], z = planes[i + 2];
   if (x * at[0] + y * at[1] + z * at[2] + planes[i + 3] < 0) return false;
   for (let c = 0; c < 12; c += 3) if (x * rays[c] + y * rays[c + 1] + z * rays[c + 2] < 0) return false;
  }
  return true;
 }
 function view(cam) {
  const p = cam.projectionMatrix.elements, w = cam.matrixWorldInverse.elements;
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) vp[c * 4 + r] = p[r] * w[c * 4] + p[4 + r] * w[c * 4 + 1] + p[8 + r] * w[c * 4 + 2] + p[12 + r] * w[c * 4 + 3];
  let same = ready;
  for (let i = 0; i < 16 && same; i++) if (vp[i] !== last[i]) same = false;
  if (same) return true;
  last.set(vp);
  const shaped = pyramid();
  if (ready && shaped && inside()) return true;
  // A new copy: the side planes of a wider pyramid, pushed out.
  if (!rows(planes, vp, WIDEN)) { ready = false; last.fill(NaN); return false; }
  for (let i = 3; i < 16; i += 4) planes[i] += PUSH;
  eye.set(at);
  epoch++; stats.epochs++;
  // A view that is no pyramid keeps no copy past itself.
  ready = shaped;
  if (!ready) last.fill(NaN);
  return true;
 }
 // The planes in a mesh's own space: its world matrix is affine, so a plane's value at a box corner carried to the world
 // is the carried plane's value at the corner.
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
   const p = i * 4, x = P[p], y = P[p + 1], z = P[p + 2], d = P[p + 3] + PAD;
   const a = x > 0 ? 3 : 0, c = y > 0 ? 4 : 1, f = z > 0 ? 5 : 2;
   if (x * b[j + a] + y * b[j + c] + z * b[j + f] + d < 0) return -1;
   if (x * b[j + 3 - a] + y * b[j + 5 - c] + z * b[j + 7 - f] + d >= 0) mask &= ~(1 << i);
  }
  return mask;
 }
 // Kept index ranges of [start, end) in order, as [a0, b0, a1, b1, ...]; holes under MIN_GAP triangles drawn through.
 // `cutOcc`: the mask's flags by node (1 hidden, 2 children differ), or null; `cutHidden` counts what they leave out.
 let cutTree = null, cutP = null, cutStart = 0, cutEnd = 0, cutOut = null, cutSpan = 0, cutOcc = null, cutHidden = 0;
 function walk(node, lo, span, mask) {
  if (lo >= cutEnd || lo + span <= cutStart) return;
  mask = planeMask(cutP, cutTree.boxes, node * 6, mask);
  if (mask < 0) return;
  const f = cutOcc && node < cutOcc.length ? cutOcc[node] : 0;
  if (f === 1) { cutHidden += Math.min(lo + span, cutEnd) - Math.max(lo, cutStart); return; }
  if (!mask && f !== 2 || span <= cutSpan || node >= cutTree.leaves) {
   const a = Math.max(lo, cutStart), z = Math.min(lo + span, cutEnd), n = cutOut.length;
   if (n && a - cutOut[n - 1] < MIN_GAP * 3) cutOut[n - 1] = z; else cutOut.push(a, z);
   return;
  }
  const half = span / 2;
  walk(node * 2, lo, half, mask);
  walk(node * 2 + 1, lo + half, half, mask);
 }
 function cut(tree, P, start, end, out, occ) {
  cutTree = tree; cutP = P; cutStart = start; cutEnd = end; cutOut = out; cutSpan = block * 3; cutOcc = occ; cutHidden = 0;
  walk(1, 0, tree.leaves * tree.stride, 15);
  cutTree = cutP = cutOut = cutOcc = null;
  return out;
 }
 // Cached cuts by geometry and range, for the copy's epoch, the mesh's world matrix and the mask applied.
 const cache = new WeakMap(), scratch = [];
 let lastHidden = 0;
 function rangesFor(g, tree, e, start, end, occ) {
  if (start >= KEY * 2 || end - start >= KEY) { scratch.length = 0; cut(tree, planesFor(e), start, end, scratch, occ); lastHidden = cutHidden; return scratch; }
  let m = cache.get(g);
  if (!m) { m = new Map(); cache.set(g, m); }
  const key = start * KEY + (end - start);
  let c = m.get(key);
  if (c && c.epoch === epoch && c.occ === occ) {
   const w = c.world;
   let same = true;
   for (let i = 0; i < 16; i++) if (w[i] !== e[i]) { same = false; break; }
   if (same) { lastHidden = c.hidden; return c.out; }
  }
  if (!c) { if (m.size > 256) m.clear(); c = {epoch: 0, occ: null, hidden: 0, world: new Float64Array(16), out: []}; m.set(key, c); }
  c.epoch = epoch; c.occ = occ; c.world.set(e); c.out.length = 0;
  cut(tree, planesFor(e), start, end, c.out, occ);
  c.hidden = lastHidden = cutHidden;
  return c.out;
 }

 // One draw's spans, in index order, and the submitted ranges each starts and ends in.
 let starts = new Int32Array(256), counts = new Int32Array(256), from = new Int32Array(256), upto = new Int32Array(256), spans = 0;
 const grow = n => {
  if (starts.length >= n) return;
  const size = Math.max(n, starts.length * 2), s = new Int32Array(size), c = new Int32Array(size), f = new Int32Array(size), u = new Int32Array(size);
  s.set(starts.subarray(0, spans)); c.set(counts.subarray(0, spans)); f.set(from.subarray(0, spans)); u.set(upto.subarray(0, spans));
  starts = s; counts = c; from = f; upto = u;
 };
 // Joins the spans that touch, then draws through the smallest holes inside one submitted range until at most `most`.
 const holes = [];
 function limit(most) {
  let k = 0;
  for (let i = 0; i < spans; i++) {
   if (k && starts[k - 1] + counts[k - 1] === starts[i]) { counts[k - 1] += counts[i]; upto[k - 1] = upto[i]; continue; }
   starts[k] = starts[i]; counts[k] = counts[i]; from[k] = from[i]; upto[k] = upto[i]; k++;
  }
  spans = k;
  if (spans <= most) return;
  holes.length = 0;
  for (let i = 1; i < spans; i++) if (from[i] === upto[i - 1]) holes.push(i);
  holes.sort((a, b) => (starts[a] - starts[a - 1] - counts[a - 1]) - (starts[b] - starts[b - 1] - counts[b - 1]) || a - b);
  const join = new Uint8Array(spans);
  for (let h = 0; h < holes.length && spans - h > most; h++) join[holes[h]] = 1;
  k = 0;
  for (let i = 0; i < spans; i++) {
   if (join[i]) { counts[k - 1] = starts[i] + counts[i] - starts[k - 1]; upto[k - 1] = upto[i]; continue; }
   starts[k] = starts[i]; counts[k] = counts[i]; from[k] = from[i]; upto[k] = upto[i]; k++;
  }
  spans = k;
 }
 const add = (out, origin) => {
  grow(spans + out.length / 2);
  for (let j = 0; j < out.length; j += 2) { starts[spans] = out[j]; counts[spans] = out[j + 1] - out[j]; from[spans] = upto[spans] = origin; spans++; }
 };
 // A plain mesh's index width, read once it has drawn whole (the vertex array three bound for it then holds its index),
 // or from its array while it has one. 0: not cut. A 16-bit index over 65,536 or more vertices may hold 65,535, which
 // WebGL 2 reads as a primitive restart: a range cut at a multiple of three could then assemble other triangles.
 const widths = new WeakMap();
 const widthOf = (gl, geometry) => {
  const index = geometry.index, bytes = index.array?.BYTES_PER_ELEMENT ?? gl.getBufferParameter(gl.ELEMENT_ARRAY_BUFFER, gl.BUFFER_SIZE) / index.count;
  return bytes === 4 || bytes === 2 && geometry.attributes.position.count <= 65535 ? bytes : 0;
 };
 const temp = {start: 0, count: 0, materialIndex: 0};
 // The main camera's pass, as quad-facing.js reads `stats.skipped` after it; drawn by view-clip without shadows too.
 const pass = (cam, world) => cam === camera && world === scene && !scene.overrideMaterial && !renderer.xr.isPresenting && isMainTarget(renderer);
 const main = (cam, world) => stats.enabled && !renderer.shadowMap.enabled && pass(cam, world);

 // Masks hold only where each sample's depth is the drawn surface's own on that sample's ray. Not with logarithmic depth
 // and multisampling: the shader writes one depth per fragment for all its covered samples, so at a nearly edge-on
 // block's edge a sample can take a depth nearer than the floor's on its own ray (Astra, 2026-12-05: nine pixels at
 // 1920x1080, 4x). Nor in a mirrored view, where a floor whose front faces the eye is drawn as its back, nor under
 // renderer-wide clipping planes (they may cut a blocker away; latched for the pass, as three reads them once per render).
 // Read per pass. A main pass inside another one leaves the outer one without masks to its end.
 let masksHold = false, passes = 0;
 const multisampled = () => mainTarget(renderer) ? mainPassOf(renderer).samples > 0 : !!renderer.getContext().getContextAttributes()?.antialias;
 // A perspective projection of the usual form whose screen winding is the view's own.
 const mirrored = cam => {
  const p = cam.projectionMatrix.elements, v = cam.matrixWorldInverse.elements;
  if (p[2] !== 0 || p[3] !== 0 || p[6] !== 0 || p[7] !== 0 || p[11] !== -1 || p[12] !== 0 || p[13] !== 0 || p[15] !== 0) return true;
  const det = v[0] * (v[5] * v[10] - v[9] * v[6]) - v[4] * (v[1] * v[10] - v[9] * v[2]) + v[8] * (v[1] * v[6] - v[5] * v[2]);
  return !((p[0] * p[5] - p[1] * p[4]) * det > 0);
 };
 // The frame's counts start again with each main pass (switched on or not, shadows or not).
 const before = scene.onBeforeRender;
 scene.onBeforeRender = function(r, world, cam) {
  before.apply(this, arguments);
  if (r !== renderer || !pass(cam, world)) return;
  stats.cut = stats.kept = stats.extra = stats.skipped = stats.ms = stats.masked = stats.hidden = 0;
  masksHold = ++passes === 1 && !!occlusion?.blockMask && !(renderer.capabilities.logarithmicDepthBuffer && multisampled()) &&
   !mirrored(cam) && !renderer.clippingPlanes.length;
 };
 const after = scene.onAfterRender;
 scene.onAfterRender = function(r, world, cam) {
  after.apply(this, arguments);
  if (r !== renderer || !pass(cam, world) || !passes) return;
  if (--passes) masksHold = false;
 };

 const inner = renderer.renderBufferDirect;
 renderer.renderBufferDirect = function(cam, world, geometry, material, object, group) {
  const t = trees.get(geometry);
  if (!t || !main(cam, world) || material.wireframe || !object.isMesh || object.isInstancedMesh || object.isSkinnedMesh || !geometryKept(material) ||
      geometry.attributes.position !== t.p || geometry.index !== t.ix || t.p.version !== t.pv || t.ix.version !== t.iv)
   return inner.apply(this, arguments);
  const t0 = performance.now(), tree = t.tree;
  if (!view(cam)) return inner.apply(this, arguments);
  const e = object.matrixWorld.elements;
  // The mask for this tree, world matrix and eye: only for a view that is a pyramid (its apex is the eye).
  if (masksHold && renderer.clippingPlanes.length) masksHold = false;
  const occ = ready && masksHold && stats.occluding && occlusion?.blockMask && hidable(material) ?
   occlusion.blockMask(geometry, tree, e, at, renderer.info.render.frame) : null;
  if (occ) stats.masked++;
  spans = 0;
  if (object.isBatchedMesh) {
   // A deck kind's row: its sub-draws (bytes into a Uint32 index), cut in order.
   const n = object._multiDrawCount, s0 = object._multiDrawStarts, c0 = object._multiDrawCounts;
   if (!n || object._multiDrawInstances || geometry.index.count * 4 > 2 ** 31) return inner.apply(this, arguments);
   let submitted = 0;
   for (let i = 0; i < n; i++) {
    const a = s0[i] / 4, z = a + c0[i]; submitted += c0[i];
    if (a % 3 || c0[i] % 3) { stats.ms += performance.now() - t0; return inner.apply(this, arguments); }
    add(rangesFor(geometry, tree, e, a, z, occ), i);
    stats.hidden += lastHidden / 3;
   }
   limit(n + Math.max(0, FRAME_EXTRA - stats.extra));
   let drawn = 0;
   for (let i = 0; i < spans; i++) { drawn += counts[i]; starts[i] *= 4; }
   stats.cut += (submitted - drawn) / 3; stats.kept += drawn / 3; stats.extra += Math.max(0, spans - n);
   stats.ms += performance.now() - t0;
   if (!spans) { stats.skipped++; return; }
   object._multiDrawStarts = starts; object._multiDrawCounts = counts; object._multiDrawCount = spans;
   try { return inner.apply(this, arguments); }
   finally { object._multiDrawStarts = s0; object._multiDrawCounts = c0; object._multiDrawCount = n; }
  }
  // A plain mesh: the range three would draw (draw range and group). Drawn whole until its index width is known: read
  // after a draw of a range that is not empty (three binds the mesh's vertex array, and its index, only to draw).
  const r = geometry.drawRange, a = Math.max(r.start, group ? group.start : 0), z = Math.min(geometry.index.count, r.start + r.count, group ? group.start + group.count : Infinity);
  if (z <= a || a % 3 || z % 3) { stats.ms += performance.now() - t0; return inner.apply(this, arguments); }
  let width = widths.get(geometry.index);
  if (width === undefined) {
   const calls = renderer.info.render.calls, result = inner.apply(this, arguments);
   if (renderer.info.render.calls > calls) widths.set(geometry.index, widthOf(renderer.getContext(), geometry));
   return result;
  }
  if (!width || !renderer.extensions.has('WEBGL_multi_draw')) return inner.apply(this, arguments);
  add(rangesFor(geometry, tree, e, a, z, occ), 0);
  stats.hidden += lastHidden / 3;
  limit(1 + Math.max(0, FRAME_EXTRA - stats.extra));
  let drawn = 0;
  for (let i = 0; i < spans; i++) drawn += counts[i];
  stats.cut += (z - a - drawn) / 3; stats.kept += drawn / 3; stats.extra += Math.max(0, spans - 1);
  stats.ms += performance.now() - t0;
  if (!spans) { stats.skipped++; return HELD; }
  if (spans === 1 && starts[0] === a && counts[0] === z - a) return inner.apply(this, arguments);
  temp.start = starts[0]; temp.count = counts[0]; temp.materialIndex = group ? group.materialIndex : 0;
  const result = inner.call(this, cam, world, geometry, material, object, temp);
  if (spans > 1) {
   // The rest with what three just bound for this mesh: its program, uniforms, vertex array and index. renderer.info
   // counts the triangles; its calls stay one a draw, as three counts a multi-draw (quad-facing.js's dense test).
   const gl = renderer.getContext(), type = width === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
   let tris = 0;
   for (let i = 1; i < spans; i++) { starts[i - 1] = starts[i] * width; counts[i - 1] = counts[i]; tris += counts[i]; }
   renderer.extensions.get('WEBGL_multi_draw').multiDrawElementsWEBGL(gl.TRIANGLES, counts, 0, type, starts, 0, spans - 1);
   renderer.info.render.triangles += tris / 3;
  }
  return result;
 };
 // `block`: the smallest piece left out, in triangles (a test may change it; the cuts are made again).
 return {stats, set enabled(v) { stats.enabled = !!v; }, get enabled() { return stats.enabled; },
  set block(v) { block = v; epoch++; }, get block() { return block; },
  set occlusion(v) { occlusion = v; }, get occlusion() { return occlusion; },
  set occluding(v) { stats.occluding = !!v; }, get occluding() { return stats.occluding; }};
}
