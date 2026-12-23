import { Frustum, LessDepth, LessEqualDepth, Material, Matrix4, NormalBlending, NoBlending, Object3D, Vector3, WebGLCoordinateSystem } from 'three';
import {guideWallFace} from './guide-wall-face.js';
import { geometryKept } from './shader-hooks.js';
import { retainedDrawTree } from './draw-bounds.js';
import { occlusionWorker } from './occlusion-worker.js';
const axes = ['x', 'y', 'z'];
function hooks(o) { return o.onBeforeRender === Object3D.prototype.onBeforeRender && o.onAfterRender === Object3D.prototype.onAfterRender; }
function normalDepth(m, guide=false, enclosed=false) { return m.depthTest && (m.depthFunc === LessDepth || m.depthFunc === LessEqualDepth) && !m.stencilWrite && !m.polygonOffset && !m.wireframe && m.onBeforeRender === Material.prototype.onBeforeRender && (enclosed||geometryKept(m)||guide&&m.onBeforeCompile?.solidPlateWitness===true&&m.onBeforeCompile.shipPlateOffsets===true); }
const names = /^(V2_facade_terraces_and_atrium_roof|V2_low_deck_merged_(V2_public_hex_floor|V2_public_wall_panels|Walk_finish_[0-9]+[|][0-9]+[|][0-9]+[|][0-9]+|Walk_finish_kind_[0-9]+)|P6_atrium_floor_actual|P6_atrium_soffits|P6_sky_tip|P6_sky_ceiling|Gaming_hex_floor)$/;
/** A mesh the floors' occlusion may take as a blocker: it must reach renderBufferDirect itself (quad-facing.js reports what
 * it drew). */
export const floorBlocker = o => !!o?.isMesh && !o.isInstancedMesh && names.test(o.name);
/** What draw-runs.js's renderBufferDirect returns for a draw it holds back: drawn with its row, before the opaque draws
 * end, so a held blocker counts as drawn (quad-facing.js). */
export const HELD = Symbol('draw-runs held');
// A blocker for the block masks: a band merge (phone-bands.js), which its update() alone shows and hides, by band.
const maskBlocker = o => o.parent?.name === 'V2_phone_band_merges' && o.parent.userData?.renderOnly === true;
function opaque(m,guide=false) {
  return (m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshPhongMaterial || m.isMeshLambertMaterial) && normalDepth(m,guide) &&
    (m.onBeforeCompile === Material.prototype.onBeforeCompile || m.onBeforeCompile.cornerShade || guide&&m.onBeforeCompile.solidPlateWitness) && m.depthWrite && m.colorWrite && !m.transparent && !m.transmission &&
    m.opacity === 1 && !m.alphaMap && !m.alphaTest && !m.alphaHash && !m.alphaToCoverage && !m.clippingPlanes?.length && (m.blending === NormalBlending || m.blending === NoBlending);
}
function matchesGuide(source,g,m){return !source.guide||g.attributes.shipPart===source.guide&&source.tagVersion===source.guide.version&&g.attributes.normal===source.normal&&source.normal?.version===source.normalVersion&&source.hook===m.onBeforeCompile&&m.onBeforeCompile.solidPlateWitness&&m.onBeforeCompile.shipPlateOffsets;}
// Use actual rendered geometry and material ranges as blockers. The worker chooses
// witnesses. Every hidden draw revalidates those witnesses in its current pass.
// The scan reads every triangle of the floors and facades above (about a second on a desktop), so it pauses every
// SCAN_TRIANGLES triangles: createFloorOcclusionAsync gives the page a turn there, while someone walks the arrival hall
// as the ship builds (arrival-preview.js). The same scan in the same order either way.
const SCAN_TRIANGLES = 4096;
export function createFloorOcclusion(scene, camera, options = {}) {
  const scan = floorScan(scene, camera, options);
  let step;
  do step = scan.next(); while (!step.done);
  return step.value;
}
/** createFloorOcclusion, with `turn()` awaited once `sliceMs` of scanning has run since the last. */
export async function createFloorOcclusionAsync(scene, camera, turn, sliceMs = 12, options = {}) {
  const scan = floorScan(scene, camera, options);
  let step, slice = performance.now();
  while (!(step = scan.next()).done)
    if (performance.now() - slice >= sliceMs) {
      await turn();
      slice = performance.now();
    }
  return step.value;
}
// `masks`: also answer view-clip.js's block masks (blockMask below), from the band merges' blockers alone.
function* floorScan(scene, camera, {masks = false, guideWalls=false,physicalWalls=false} = {}) {
  if (typeof Worker === 'undefined')
    return null;
  const anchors = new WeakMap(), packed = [], sources = [], p0 = new Vector3(), p1 = new Vector3(), p2 = new Vector3(), meshes = [];
  const maskPacked = [];
  scene.traverse?.(o => {
    const guide=guideWalls&&o.isMesh&&(maskBlocker(o)||/^Walk_merged_|^Guide_fitted_wall_frame$/.test(o.name))&&
      (Array.isArray(o.material)?o.material.length===1&&o.material[0]:o.material)?.onBeforeCompile?.solidPlateWitness===true&&o.geometry.attributes.shipPart;
    if ((!guide&&!names.test(o.name)) || !o.isMesh || o.isSkinnedMesh||o.isBatchedMesh||o.isInstancedMesh||o.userData.bandMerged||!hooks(o))
      return;
    const g = o.geometry, p = g.attributes.position, ix = g.index, m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!p?.array || p.isInterleavedBufferAttribute || ix && !ix.array || g.morphAttributes.position || !opaque(m,!!guide))
      return;
    o.updateWorldMatrix(true, false);
    const world = o.matrixWorld.clone(), det = Math.sign(world.determinant()), source = { o, g, p, ix, m, world, side: m.side, pv: p.version, iv: ix?.version, frame: -1, ranges: [] };
    source.normal=g.attributes.normal;source.normalVersion=source.normal?.version;source.identity=world.equals(new Matrix4());source.guide=guide||null;source.tagVersion=guide?.version;source.hook=m.onBeforeCompile;
    source.id = sources.length;
    // One draw's arrays, material and matrix: a deck kind's pieces share all four (phone-bands.js), so their triangles
    // fuse into one region where they share an edge (the worker's block masks).
    source.fuse = sources.find(s => s.p === p && s.ix === ix && s.m === m && s.guide===source.guide && s.tagVersion===source.tagVersion && s.hook===source.hook && s.world.equals(world))?.fuse ?? source.id;
    // Only the band merges block for the masks: phone-bands.js's update() alone shows and hides them, by band.
    source.mask = masks && maskBlocker(o);
    sources.push(source);
    meshes.push([o, source, det]);
  });
  let scanned = 0;
  // An 8- or 16-bit index holding its width's primitive restart value anywhere blocks nothing: WebGL 2 always restarts
  // there, so a range drawn across it assembles other triangles than these (a 32-bit one would need 2^32 vertices).
  const restarts = new Map(), restarted = ix => {
    if (!ix || ix.array.BYTES_PER_ELEMENT === 4)
      return false;
    if (!restarts.has(ix))
      restarts.set(ix, ix.array.indexOf(2 ** (8 * ix.array.BYTES_PER_ELEMENT) - 1) !== -1);
    return restarts.get(ix);
  };
  for (const [o, source, det] of meshes) {
    // Only what the mesh may draw: a deck kind's piece is a slice of its kind's index (phone-bands.js).
    const { g, p, ix, m, world } = source, total = ix?.count ?? p.count, first = Math.min(total, Math.ceil(g.drawRange.start / 3) * 3),
      count = Math.min(total, g.drawRange.start + g.drawRange.count);
    if (restarted(ix)) {
      source.mask = false;
      continue;
    }
    const maskRows = source.mask ? [] : null;
    for (let i = first; i + 2 < count; i += 3) {
      // Counted across meshes, so many small floors pause as one big one does.
      if (++scanned % SCAN_TRIANGLES === 0)
        yield;
      const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2;
      if(source.guide&&!physicalWalls){
       const tag=source.guide.getX(a);
       // Only the native shader's unshifted, unconditional solid roles. The
       // decorative skins and legacy trims can discard or move vertices.
       if(source.guide.getX(b)!==tag||source.guide.getX(c)!==tag||!((tag<64||tag>=192&&tag<234)&&tag%8!==7||tag>=234&&tag<=238||tag===244))continue;
      }
      p0.fromBufferAttribute(p, a).applyMatrix4(world);
      p1.fromBufferAttribute(p, b).applyMatrix4(world);
      p2.fromBufferAttribute(p, c).applyMatrix4(world);
      if(source.guide&&physicalWalls){
       const t=source.guide.getX(a);if(source.guide.getX(b)!==t||source.guide.getX(c)!==t||!guideWallFace(t,p0,p1,p2,source.normal,a,b,c,source.identity))continue;
      }
      let axis;
      if (p0.y === p1.y && p0.y === p2.y)
        axis = 1;
      else if (p0.x === p1.x && p0.x === p2.x)
        axis = 0;
      else if (p0.z === p1.z && p0.z === p2.z)
        axis = 2;
      else
        continue;
      const h = axes[axis], u = axes[(axis + 1) % 3], v = axes[(axis + 2) % 3], d = p0[h];
      const area = (p1[u] - p0[u]) * (p2[v] - p0[v]) - (p1[v] - p0[v]) * (p2[u] - p0[u]);
      if (!(Math.abs(area) >= 2))
        continue;
      packed.push(axis, d, Math.sign(area) * det, m.side, source.id, i, p0[u], p0[v], p1[u], p1[v], p2[u], p2[v]);
      // The masks' blockers are floors and ceilings: walls (x or z planes) hid 9 of 13,149 blocks at the Deck 16 gaming
      // lounge for nearly all of the worker's time (2026-12-05).
      if (maskRows && axis === 1)
        maskRows.push(axis, d, Math.sign(area) * det, m.side, source.id, i, p0[u], p0[v], p1[u], p1[v], p2[u], p2[v]);
      anchors.set(o, source);
    }
    if (maskRows)
      for (const x of maskRows)
        maskPacked.push(x);
    else
      source.mask = false;
  }
  if (!packed.length)
    return null;
  let worker, url;
  try {
    url = URL.createObjectURL(new Blob(['(' + occlusionWorker.toString() + ')(self)'], { type: 'text/javascript' }));
    worker = new Worker(url);
  }
  catch {
    return null;
  }
  finally {
    if (url)
      URL.revokeObjectURL(url);
  }
  const raw = Float64Array.from(packed);
  packed.length = 0;
  const masker = maskPacked.length ? blockMasks(scene, camera, sources, Float64Array.from(maskPacked)) : null;
  maskPacked.length = 0;
  const targets = new WeakMap(), geometryIds = new WeakMap(), geometryTrees = new WeakMap(), retired = [], rowsById = new Map(), pending = [], trees = [], scope = [];
  const eyes = new Vector3(), frustum = new Frustum(), vp = new Matrix4(), last = new Matrix4(), v = new Vector3();
  let ready = false, busy = false, frame = -1, epoch = 0, pass = 0, nextRow = 0, nextTree = 0, view = null, spent = 0, scopeHash = 0;
  worker.onmessage = ({ data }) => {
    if (data.ready) {
      ready = true;
      return;
    }
    busy = false;
    for (const [id, ticket, result] of data.answers) {
      const row = rowsById.get(id);
      rowsById.delete(id);
      if (row && row.ticket === ticket) {
        row.pending = false;
        if (row.epoch === data.epoch) {
          row.answer = result;
          row.tried = pass;
        }
      }
    }
    if (retired.length && !pending.length) queueMicrotask(finish);
  };
  const failOpen = () => { ready = false; busy = false; rowsById.clear(); worker.terminate(); };
  worker.onerror = failOpen;
  try {
    worker.postMessage({ anchors: raw,guideWalls }, [raw.buffer]);
  }
  catch {
    failOpen();
    return null;
  }
  function setup(r) {
    if (!ready || !Number.isSafeInteger(r.info.render.frame) || camera.coordinateSystem !== WebGLCoordinateSystem || r.clippingPlanes?.length || camera.view?.enabled || !camera.isPerspectiveCamera || camera.matrixWorld.determinant() <= 0)
      return false;
    // The near and far planes' depths in clip space: -1 and 1, or with reversed depth (main-target.js) 1 and 0.
    const near = camera.reversedDepth ? 1 : -1, far = camera.reversedDepth ? 0 : 1;
    const p = camera.projectionMatrix.elements, w = camera.matrixWorld.elements;
    if (!Number.isFinite(camera.far) || !(camera.far > camera.near && camera.near > 0) ||
        !w.every(Number.isFinite) || w[3] !== 0 || w[7] !== 0 || w[11] !== 0 || w[15] !== 1)
      return false;
    if (p[3] || p[7] || p[11] !== -1 || p[15] || p[12] || p[13] || p[0] * p[5] - p[1] * p[4] <= 0)
      return false;
    if (Math.hypot(w[0], w[1], w[2], w[4], w[5], w[6], w[8], w[9], w[10]) > 1.9)
      return false;
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        if (!(v.set(x, y, near).applyMatrix4(camera.projectionMatrixInverse).length() < .3))
          return false;
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    let renew = !epoch;
    // A rotated or translated camera may reuse the clip proof only while its entire
    // current frustum is inside the expanded frustum sent to the worker.
    if (!epoch || !vp.equals(last))
      for (const x of [-1, 1])
        for (const y of [-1, 1])
          for (const z of [near, far]) {
            v.set(x, y, z).applyMatrix4(camera.projectionMatrixInverse).applyMatrix4(camera.matrixWorld);
            if (!Number.isFinite(v.x + v.y + v.z))
              return false;
            if (!frustum.containsPoint(v))
              renew = true;
          }
    if (renew) {
      frustum.setFromProjectionMatrix(vp, camera.coordinateSystem, camera.reversedDepth);
      for (const plane of frustum.planes)
        plane.constant += 4;
    }
    last.copy(vp);
    const cell = .25, snap = n => (Math.floor(n / cell) + .5) * cell, x = snap(w[12]), y = snap(w[13]), z = snap(w[14]);
    if (renew || eyes.x !== x || eyes.y !== y || eyes.z !== z) {
      eyes.set(x, y, z);
      epoch++;
      view = { epoch, eye: eyes.toArray(), half: cell / 2, frustum: frustum.planes.map(p => [p.normal.x, p.normal.y, p.normal.z, p.constant]) };
    }
    frame = r.info.render.frame;
    scope.length = 0;
    scopeHash = 0;
    spent = 0;
    pass++;
    return true;
  }
  function submitted(r, m, group, o) {
    const s = anchors.get(o), g = o.geometry;
    if (g !== s.g || s.p !== g.attributes.position || s.ix !== g.index || s.p.version !== s.pv || s.ix?.version !== s.iv || !o.matrixWorld.equals(s.world) || m !== s.m || m.side !== s.side || !opaque(m,!!s.guide) || !matchesGuide(s,g,m) || !hooks(o))
      return;
    if (frame !== r.info.render.frame && !setup(r))
      return;
    const start = Math.max(g.drawRange.start, group?.start ?? 0), end = Math.min(g.index?.count ?? s.p.count, g.drawRange.start + g.drawRange.count, group ? group.start + group.count : Infinity);
    if (start % 3 || start >= end)
      return;
    if (s.frame !== frame) {
      s.frame = frame;
      s.ranges.length = 0;
    }
    s.ranges.push(start, end);
    scope.push(s.id, start, end);
    scopeHash = Math.imul(Math.imul(scopeHash ^ s.id, 31) ^ start, 31) ^ end;
  }
  function drawn(required) {
    for (let k = 0; k < required.length; k += 3) {
      const s = sources[required[k]];
      if (s.frame !== frame)
        return false;
      let on = false;
      for (let i = 0; i < s.ranges.length; i += 2)
        if (s.ranges[i] <= required[k + 1] && s.ranges[i + 1] >= required[k + 2]) {
          on = true;
          break;
        }
      if (!on)
        return false;
    }
    return true;
  }
  function eligible(o, g, m, envelope) {
    if (envelope && (m.displacementMap || o.isInstancedMesh || !envelope.valid(g,m.onBeforeCompile))) return false;
    return o.isMesh && !o.isBatchedMesh && !o.isSkinnedMesh && !g.isInstancedBufferGeometry && !g.morphAttributes.position && !o.morphTexture && hooks(o) && normalDepth(m,guideWalls,!!envelope);
  }
  function unchanged(row, o, g, group) {
    const p = g.attributes.position, ix = g.index, inst = o.instanceMatrix;
    return row.epoch === epoch && row.g === g && row.p === p && row.pv === p.version && row.ix === ix && row.iv === ix?.version &&
      row.inst === inst && row.version === inst?.version && row.count === (inst ? o.count : 1) && row.groupCount === (group?.count ?? Infinity) &&
      row.start === g.drawRange.start && row.limit === g.drawRange.count && row.mat.equals(o.matrixWorld);
  }
  function early(current, g, m, o, group) {
    if (frame !== current || !ready)
      return false;
    const row = targets.get(o)?.get(group?.start ?? 0);
    return !!row?.answer && row.pad===((guideWalls&&m.onBeforeCompile?.shipPlateOffsets===true) ? .026 : 0) && unchanged(row, o, g, group) && eligible(o, g, m, row.envelope) && drawn(row.answer);
  }
  function requestProof(current, g, m, o, group) {
    if (frame !== current || !ready || busy || spent >= .45 || pending.length >= 100 || anchors.has(o))
      return false;
    const envelope = m.onBeforeCompile?.targetEnvelopes?.get(g);
    if (!eligible(o, g, m, envelope))
      return false;
    const p = g.attributes.position, ix = g.index, inst = o.instanceMatrix, count = inst ? o.count : 1;
    if (!p || !count || count > 640 || p.isInterleavedBufferAttribute || inst && !(inst.array instanceof Float32Array))
      return false;
    const first = Math.max(g.drawRange.start, group?.start ?? 0), end = Math.min(ix?.count ?? p.count, g.drawRange.start + g.drawRange.count, group ? group.start + group.count : Infinity);
    if (first % 3 || first >= end)
      return false;
    let slots = targets.get(o);
    if (!slots) {
      slots = new Map();
      targets.set(o, slots);
    }
    const key = group?.start ?? 0;
    let row = slots.get(key);
    if (row && (row.pending || row.envelope === envelope && unchanged(row, o, g, group) && row.scopeHash === scopeHash))
      return false;
    const started = performance.now();
    if (!row) {
      if (slots.size > 16)
        slots.clear();
      row = { mat: new Matrix4(), id: ++nextRow, ticket: 0 };
      slots.set(key, row);
    }
    // Keep animated targets from monopolizing new work while static draws wait.
    if (row.epoch === epoch && row.tried > pass - 40)
      return false;
    Object.assign(row, { envelope, pad:guideWalls&&m.onBeforeCompile?.shipPlateOffsets===true ? .026 : 0,epoch, scopeHash, g, p, pv: p.version, ix, iv: ix?.version, inst, version: inst?.version, count, groupCount: group?.count ?? Infinity, start: g.drawRange.start, limit: g.drawRange.count, answer: null, tried: pass });
    row.mat.copy(o.matrixWorld);
    const tree = envelope?.tree ?? retainedDrawTree(g);
    if (tree) {
      // A tree goes to the worker once, whichever geometries share it (a deck kind's pieces share their kind's,
      // phone-bands.js); a geometry whose tree changed waits for its disposal, as before.
      const prior = geometryTrees.get(g);
      if (prior && prior !== tree)
        return false;
      geometryTrees.set(g, tree);
      let registered = geometryIds.get(tree);
      if (!registered) {
        const id = ++nextTree;
        registered = { id, tree };
        geometryIds.set(tree, registered);
        trees.push({ id, boxes: tree.boxes, leaves: tree.leaves, stride: tree.stride });
        const dispose = () => {
          retired.push(id);
          geometryIds.delete(tree);
          geometryTrees.delete(g);
          g.removeEventListener('dispose', dispose);
          if (!pending.length) queueMicrotask(finish);
        };
        g.addEventListener('dispose', dispose);
      }
      const id = registered.id;
      row.ticket++;
      row.pending = true;
      rowsById.set(row.id, row);
      pending.push({ id: row.id, version: row.ticket, pad:row.pad, geo: id, first, end, world: o.matrixWorld.toArray(), slots: inst ? inst.array.slice(0, count * 16) : null, scope: scope.length });
    }
    spent += performance.now() - started;
    return false;
  }
  function finish() {
    if (!ready || busy || (!pending.length && !retired.length))
      return;
    busy = true;
    try {
      worker.postMessage({ view, jobs: pending, trees, scope, retired });
    }
    catch {
      failOpen();
    }
    pending.length = 0;
    trees.length = 0;
    retired.length = 0;
  }
  return { anchors, submitted, early, requestProof, finish, blockMask: masker?.blockMask ?? null, maskStats: masker?.stats ?? null };
}

// view-clip.js's block masks, answered by a second occlusion worker (role 'masks', so the floors' proofs never wait
// behind them) from the band merges' blockers: one flag per node of a merged draw's tree from its 1,024-triangle nodes
// up (occlusion-worker.js), for a box of eyes MASK_HALF metres round the eye it was asked for and the band merges'
// index ranges shown then (the scope). blockMask(geometry, tree, world, eye, frame) gives the newest answer made for
// this tree, world matrix and scope whose box holds `eye` (view-clip.js's own solved eye), or null: the draw is cut as
// before. A blocker counts while three would draw it: its mesh and every parent visible, in the camera's layers, its
// own geometry, arrays, versions, matrix, material, side and hooks unchanged and opaque, its range inside a group three
// passes with that material. Each frame's scope is read again before its first mask is used; any change makes every
// answer before it unusable. Not in the scope, and still sound: what three's frustum culling, view-clip's cut or a mask
// leaves out of a shown blocker (out of view, or behind something nearer that is drawn). A new box is asked for once
// the eye is more than half way to the edge of the one in use. Each world matrix a tree is drawn with keeps answers of
// its own, and every one waiting is asked in the same batch: MASK_WORLDS per tree, a new one taking the place of one not
// drawn for two frames, else going without (so more than that never take each other's places every frame).
const MASK_HALF = .25, MASK_SPAN = 1024 * 3, MASK_WORLDS = 8;
function blockMasks(scene, camera, sources, raw) {
  let worker, url;
  try {
    url = URL.createObjectURL(new Blob(['(' + occlusionWorker.toString() + ')(self)'], { type: 'text/javascript' }));
    worker = new Worker(url);
  }
  catch {
    return null;
  }
  finally {
    if (url)
      URL.revokeObjectURL(url);
  }
  const blockers = sources.filter(s => s.mask), fuse = Int32Array.from(sources, s => s.fuse);
  const stats = { asked: 0, answered: 0, used: 0, scopes: 0, ms: 0, msMax: 0, msTotal: 0 };
  const states = new WeakMap(), byId = new Map(), wanted = new Map(), newTrees = [], retired = [], v = new Vector3();
  let ready = false, failed = false, busy = false, queued = false, frame = NaN, usable = false, scope = [], scopeId = 0, nextTree = 0, nextView = 0, eye = null;
  const fail = () => { failed = true; ready = false; worker.terminate(); };
  worker.onerror = fail;
  worker.onmessage = ({ data }) => {
    if (data.ready) {
      ready = true;
      return;
    }
    busy = false;
    stats.answered++;
    stats.ms = data.ms;
    stats.msMax = Math.max(stats.msMax, data.ms);
    stats.msTotal += data.ms;
    for (const [id, ticket, flags] of data.masks) {
      const st = byId.get(id), sent = st?.sent;
      if (!sent || sent.ticket !== ticket)
        continue;
      st.pending = false;
      if (flags) {
        st.answers.unshift({ flags, c: sent.eye, half: data.half, scope: sent.scope, world: sent.world });
        st.answers.length = Math.min(st.answers.length, 2);
      }
    }
    if (wanted.size || retired.length)
      later();
  };
  try {
    worker.postMessage({ anchors: raw, fuse, role: 'masks' }, [raw.buffer]);
  }
  catch {
    fail();
    return null;
  }
  // The scope: [source, first, end, ...] of every blocker range three would draw now.
  function shown(s, out) {
    const o = s.o, g = o.geometry, m = s.m;
    if (g !== s.g || g.attributes.position !== s.p || g.index !== s.ix || s.p.version !== s.pv || s.ix?.version !== s.iv || !o.matrixWorld.equals(s.world) ||
        !hooks(o) || !opaque(m,!!s.guide) || !matchesGuide(s,g,m) || m.side !== s.side || !m.visible || !camera.layers.test(o.layers))
      return;
    for (let q = o; q !== scene; q = q.parent)
      if (!q || !q.visible)
        return;
    const total = s.ix?.count ?? s.p.count, r0 = g.drawRange.start, r1 = Math.min(total, r0 + g.drawRange.count);
    // As three r187's projectObject: a material list draws its groups, one material the whole draw range. A range must
    // start on a triangle boundary: WebGL 2 assembles triangles from the range's first index, the scan from index 0.
    if (Array.isArray(o.material)) {
      for (const group of g.groups)
        if (o.material[group.materialIndex] === m) {
          const a = Math.max(r0, group.start), z = Math.min(r1, group.start + group.count);
          if (z > a && a % 3 === 0)
            out.push(s.id, a, z);
        }
    }
    else if (o.material === m && r1 > r0 && r0 % 3 === 0)
      out.push(s.id, r0, r1);
  }
  // The near plane's corners within .3 m of the eye: a blocker PLANE_MIN (occlusion-worker.js) or more from every eye in
  // the box is never cut by the near plane where it is in view.
  function nearOk() {
    if (!camera.isPerspectiveCamera || camera.coordinateSystem !== WebGLCoordinateSystem || camera.view?.enabled || !(camera.near > 0))
      return false;
    const z = camera.reversedDepth ? 1 : -1;
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        if (!(v.set(x, y, z).applyMatrix4(camera.projectionMatrixInverse).length() < .3))
          return false;
    return true;
  }
  function refresh(now) {
    frame = now;
    usable = nearOk();
    const next = [];
    for (const s of blockers)
      shown(s, next);
    if (next.length === scope.length && next.every((x, i) => x === scope[i]))
      return;
    scope = next;
    scopeId++;
    stats.scopes++;
    try {
      worker.postMessage({ blockerScope: { id: scopeId, ranges: scope } });
    }
    catch {
      fail();
    }
  }
  function later() {
    if (queued)
      return;
    queued = true;
    queueMicrotask(send);
  }
  function send() {
    queued = false;
    if (!ready || failed || busy || !wanted.size && !retired.length)
      return;
    const jobs = [], at = eye ? Array.from(eye) : null;
    for (const [id, w] of wanted) {
      const st = byId.get(id);
      if (!st)
        continue;
      st.pending = true;
      st.sent = { ticket: ++st.ticket, world: w, eye: at, scope: scopeId };
      jobs.push({ id, ticket: st.ticket, tree: st.tree, world: Array.from(w) });
    }
    wanted.clear();
    busy = true;
    try {
      worker.postMessage({ masks: true, jobs, trees: newTrees.splice(0), retired: retired.splice(0), scope: scopeId, eye: at, half: MASK_HALF });
    }
    catch {
      fail();
    }
  }
  function blockMask(geometry, tree, world, at, now) {
    // An affine world matrix only (the worker maps boxes by it).
    if (!ready || failed || world[3] !== 0 || world[7] !== 0 || world[11] !== 0 || world[15] !== 1)
      return null;
    if (now !== frame)
      refresh(now);
    // No blocker shown: nothing to hide (and nothing to ask).
    if (!usable || !scope.length)
      return null;
    let t = states.get(tree);
    if (!t) {
      const blocks = tree.leaves * tree.stride / MASK_SPAN;
      t = { id: ++nextTree, views: [], none: !(blocks >= 1 && Number.isInteger(blocks)) };
      states.set(tree, t);
      if (!t.none) {
        newTrees.push({ id: t.id, boxes: tree.boxes.slice(0, 12 * blocks), blocks });
        // The tree is let go with the geometry that registered it; another geometry drawing the same tree registers it
        // again, under a new id.
        const dispose = () => {
          geometry.removeEventListener('dispose', dispose);
          if (states.get(tree) === t)
            states.delete(tree);
          for (const view of t.views) {
            byId.delete(view.id);
            wanted.delete(view.id);
          }
          t.none = true;
          retired.push(t.id);
          later();
        };
        geometry.addEventListener('dispose', dispose);
      }
    }
    if (t.none)
      return null;
    let st = t.views.find(view => view.world.every((x, i) => x === world[i]));
    if (!st) {
      if (t.views.length >= MASK_WORLDS) {
        const old = t.views.reduce((a, b) => b.drawn < a.drawn ? b : a);
        if (!(old.drawn < now - 2))
          return null;
        t.views.splice(t.views.indexOf(old), 1);
        byId.delete(old.id);
        wanted.delete(old.id);
      }
      st = { id: ++nextView, tree: t.id, world: Float64Array.from(world), answers: [], ticket: 0, pending: false, sent: null, drawn: now };
      t.views.push(st);
      byId.set(st.id, st);
    }
    st.drawn = now;
    let use = null;
    for (const a of st.answers)
      if (a.scope === scopeId && Math.abs(at[0] - a.c[0]) <= a.half && Math.abs(at[1] - a.c[1]) <= a.half && Math.abs(at[2] - a.c[2]) <= a.half &&
          a.world.every((x, i) => x === world[i])) {
        use = a;
        break;
      }
    const centred = use && Math.abs(at[0] - use.c[0]) <= use.half / 2 && Math.abs(at[1] - use.c[1]) <= use.half / 2 && Math.abs(at[2] - use.c[2]) <= use.half / 2;
    if (!centred && !st.pending) {
      wanted.set(st.id, st.world);
      eye = Float64Array.from(at);
      stats.asked++;
      later();
    }
    if (use)
      stats.used++;
    return use ? use.flags : null;
  }
  return { blockMask, stats };
}
