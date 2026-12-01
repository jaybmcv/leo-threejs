import {Material, Object3D} from 'three';
import {HELD} from './floor-occlusion.js';

// One function in place of the walk's chain of renderBufferDirect wrappers. Before, every draw three submitted went
// through four of them, each a call of its own with the same arguments: group-occlusion.js (outermost; it asks its
// questions at the first transparent draw), quad-facing.js with the floors' occlusion (floor-occlusion.js `early`, the
// quad and bounds tests, the floor anchors' `submitted` and `requestProof`), then draw-runs.js (innermost; it holds a
// row back to draw it as one), then three. At the gaming lounge that was about 640 entries a main pass for 260 draws
// (2026-12-01).
//
// Here the modules' own tests (their wrappers' whole bodies, which their wrappers still call: `leaves`, `step` and
// `anchored`, `take`) run in the same order from one function, which reads the render target and override material
// once for all of them, and draws with what the innermost wrapper drew with. What each module decides, in what order,
// with what it counts (the dense test's omissions, the held marker, the calls an anchor's draw adds), is the chain's.
// Each module keeps its own test of the pass: group occlusion's holds through three's transmission pass and is off in
// a render nested in the main one; quad-facing's needs no render target; draw runs hold rows only inside around().
//
// With a renderer whose renderObject calls `renderObjectFirst` before anything else (three-render-object.mjs patches
// three's build so for the walk page), a draw of the main pass whose hooks are three's own empty ones and whose
// material is opaque is decided there, before three works out its model-view and normal matrices: about 250 entries a
// pass in the atrium views are held back or left out, and work them out for nothing. They are worked out only for a
// draw made there (a held part drawn alone has them made again when its row ends, draw-runs.js `flush`). Anything else
// goes the usual way, through renderBufferDirect. So a draw held back or left out keeps the matrices it had: nothing in
// the walk may read another object's model-view or normal matrix during a render (check-draw-dispatch.mjs fails on any
// read of them outside draw-runs.js and this file, or in the add-ons the walk imports).
//
// Made only on the chain the modules made, with nothing else wrapped in it. The early decision is made only while what
// the chain draws with is the renderer's own renderBufferDirect (`renderBufferDirectOwn`, which the patch records
// before three tells any devtools observer the renderer exists: nothing wrapped under the modules) and the renderer's
// renderBufferDirect is still this function (anything wrapped round it since is passed
// through). `enabled` puts the chain back (an A/B in one page; under a wrapper put round it since, this function hands
// every draw to the chain). main.public.js: ?dispatch=0 keeps the chain, ?drawearly=0 the dispatcher without the early
// decision.
const plainBefore = Object3D.prototype.onBeforeRender, plainAfter = Object3D.prototype.onAfterRender, plainMaterial = Material.prototype.onBeforeRender;

/** `quadFacing`: installQuadFacingTest's api; `groupOcclusion`, `drawRuns`: theirs, or null; `early` false: without the
 * early decision. Returns null when the renderer's chain is not theirs alone, else {stats, enabled, early}. stats:
 * running counts of entries, those decided early, and what became of each (left out by group occlusion or quad-facing,
 * held, ours, drawn). */
export function createDrawDispatch(renderer, {quadFacing, groupOcclusion = null, drawRuns = null, early = true} = {}) {
 const qf = quadFacing, go = groupOcclusion, dr = drawRuns;
 if (!qf?.wrapper) return null;
 const chain = [go, qf, dr].filter(Boolean), below = m => m === dr ? m.inner : m.submit;
 if (renderer.renderBufferDirect !== chain[0].wrapper) return null;
 for (let i = 0; i + 1 < chain.length; i++) if (below(chain[i]) !== chain[i + 1].wrapper) return null;
 // (renderer.info is read where it is used: three makes a new one when the context comes back)
 const top = chain[0].wrapper, bottom = below(chain[chain.length - 1]), camera = qf.camera, scene = qf.scene;
 const stats = {entries: 0, early: 0, left: 0, omitted: 0, held: 0, ours: 0, drawn: 0};
 function dispatch(view, world, geometry, material, object, group) {
  if (!on) return top.call(renderer, view, world, geometry, material, object, group);
  stats.entries++;
  if (go !== null && go.leaves(view, material, object)) { stats.left++; return; }
  const onTarget = renderer.getRenderTarget() === null && !scene.overrideMaterial;
  const pass = onTarget && view === camera && world === scene && !renderer.shadowMap.enabled && !renderer.xr.isPresenting;
  const k = qf.step(view, world, geometry, material, object, group, pass);
  if (k === 0) { stats.omitted++; return; }
  // (an anchor's calls counted across draw runs' whole turn, a row it ends included, as the chain did)
  const before = k === 2 ? renderer.info.render.calls : 0;
  const t = dr === null ? 1 : dr.take(view, world, geometry, material, object, group, onTarget);
  let result;
  if (t === 1) { stats.drawn++; result = bottom.call(renderer, view, world, geometry, material, object, group); }
  else if (t === 2) { stats.held++; result = HELD; }
  else stats.ours++;
  if (k === 2) qf.anchored(material, group, object, before, result);
  return result;
 }
 // three's renderObject, first thing: true when the draw was dealt with here (three then does nothing more with it).
 function first(object, world, view, geometry, material, group) {
  if (!on || !wantEarly || renderer.renderBufferDirect !== dispatch || bottom !== renderer.renderBufferDirectOwn || view !== camera || world !== scene || material.transparent || material.transmission > 0 ||
      material.isNodeMaterial || object.onBeforeRender !== plainBefore || object.onAfterRender !== plainAfter || material.onBeforeRender !== plainMaterial ||
      renderer.getRenderTarget() !== null || scene.overrideMaterial || renderer.shadowMap.enabled || renderer.xr.isPresenting ||
      go !== null && !go.main || dr !== null && dr.mainCamera !== view) return false;
  stats.entries++; stats.early++;
  if (go !== null && go.leaves(view, material, object)) { stats.left++; return true; }
  const k = qf.step(view, world, geometry, material, object, group, true);
  if (k === 0) { stats.omitted++; return true; }
  const before = k === 2 ? renderer.info.render.calls : 0;
  const t = dr === null ? 1 : dr.take(view, world, geometry, material, object, group, true);
  let result;
  if (t === 1) {
   // three's own work for a draw, skipped above: its hooks are empty.
   object.modelViewMatrix.multiplyMatrices(view.matrixWorldInverse, object.matrixWorld);
   object.normalMatrix.getNormalMatrix(object.modelViewMatrix);
   stats.drawn++; result = bottom.call(renderer, view, world, geometry, material, object, group);
  } else if (t === 2) { stats.held++; result = HELD; }
  else stats.ours++;
  if (k === 2) qf.anchored(material, group, object, before, result);
  return true;
 }
 const canEarly = renderer.renderObjectFirst === null && typeof renderer.renderBufferDirectOwn === 'function' && bottom === renderer.renderBufferDirectOwn;
 // on: switched on and still in the renderer's chain; attached: put there (and, while something is wrapped round it
 // since, left there when switched off, handing every draw to the chain).
 let on = false, attached = false, wantEarly = early;
 // three's renderObject asks first while the dispatcher is on and the early decision wanted (and left as it is while
 // something else is set there).
 function hook() {
  const want = on && wantEarly && canEarly;
  if (want && renderer.renderObjectFirst === null) renderer.renderObjectFirst = first;
  else if (!want && renderer.renderObjectFirst === first) renderer.renderObjectFirst = null;
 }
 const api = {stats,
  /** The early decision as set (and possible: three's build patched, nothing under the modules). It decides only while
   * the dispatcher is on and nothing is wrapped round it or set round it; stats.early counts what it decided. Set: on
   * or off, an A/B in one page. */
  get early() { return wantEarly && canEarly; },
  set early(v) { wantEarly = !!v; hook(); },
  get enabled() { return on; },
  /** Off: the chain again, as the modules made it (and three's renderObject as it was). */
  set enabled(v) {
   v = !!v;
   if (v && (renderer.renderBufferDirect === top || renderer.renderBufferDirect === dispatch)) { renderer.renderBufferDirect = dispatch; attached = true; }
   else if (!v && attached && renderer.renderBufferDirect === dispatch) { renderer.renderBufferDirect = top; attached = false; }
   on = v && attached;
   hook();
  }};
 api.enabled = true;
 return on ? api : null;
}
