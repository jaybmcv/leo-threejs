import {SRGBColorSpace, WebGLRenderTarget} from 'three';
import {gpuName} from './desk-piece.js';

// The walk's main pass in a framebuffer of its own, for reversed depth on a 32-bit float depth buffer (main.public.js,
// ?deskdepth=reversed). A canvas's own depth buffer is 24-bit fixed point: reversed into it, depth keeps the ship's 6 mm
// layers apart no further than linear depth does (about 140 m). A float one keeps them apart to the far plane, and the
// GPU still rejects hidden surfaces before shading them, which the logarithmic depth buffer's shader-written depth stops.
// The sky, haze and ship draw into it (begin), then it is resolved onto the canvas in one copy (present).
//
// It is RGBA8 and DEPTH_COMPONENT32F renderbuffers, multisampled as the canvas would have been, handed to three as an
// external framebuffer: three never resolves it. (A three multisampled target is resolved at the end of each render call,
// before the scene's onAfterRender hooks, where draw-runs.js may still flush held draws, and three times a frame here.)
//
// A module that acts only in the main pass asks isMainTarget(renderer, target), not "no target": inside the main pass
// three's transmission (the hamster ball) renders into a target of its own, which is not the main pass.
const passes = new WeakMap();

/** The renderer's main-pass target, or null where the main pass draws onto the canvas. */
export const mainTarget = renderer => { const pass = passes.get(renderer); return pass?.usable ? pass.target : null; };
/** Whether `target` (the renderer's current one, or a scene hook's argument) is where the main pass draws. */
export const isMainTarget = (renderer, target = renderer.getRenderTarget()) => target === mainTarget(renderer);
/** The renderer's main pass ({target, samples, begin(), present(), region()}), or null. */
export const mainPassOf = renderer => passes.get(renderer) ?? null;

/** Before the walk's renderer is made: whether this browser draws reversed depth (EXT_clip_control), the samples a
 * multisampled canvas gets here and the GPU's name (depth-choice.js), from a small context of its own on the same GPU,
 * let go at once. */
export function probeReversedDepth(surface, nameOf = gpuName) {
 try {
  const canvas = surface || document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const gl = canvas.getContext('webgl2', {antialias: true, powerPreference: 'high-performance'});
  if (!gl) return {clipControl: false, samples: 0, gpu: ''};
  const found = {clipControl: (gl.getSupportedExtensions() || []).includes('EXT_clip_control'), samples: gl.getParameter(gl.SAMPLES) | 0, gpu: nameOf(gl)};
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return found;
 } catch {
  return {clipControl: false, samples: 0, gpu: ''};
 }
}

// On a cold desktop the first WebGL context can monopolise the page
// for half a second. Ask for exactly the same 1 px probe in a worker.
// If a browser only supports WebGL on the page, fall back to the
// original probe. No texture, renderer or scene leaves the page.
export async function boardingDepthProbe() {
 if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return probeReversedDepth();
 let url, worker, timer;
 try {
  const source = 'postMessage((' + probeReversedDepth + ')(new OffscreenCanvas(1,1),' + gpuName + '))';
  url = URL.createObjectURL(new Blob([source], {type:'text/javascript'}));
  worker = new Worker(url);
  const result = await new Promise(resolve => {
   timer = setTimeout(resolve, 2000);
   worker.onerror = e => { e.preventDefault(); resolve(); };
   worker.onmessage = e => resolve(e.data);
  });
  if (result?.gpu) return result;
 } catch {
  // A site policy may disable workers.
 } finally {
  clearTimeout(timer);
  worker?.terminate();
  if (url) URL.revokeObjectURL(url);
 }
 return probeReversedDepth();
}

/** samples: multisampling, as the canvas would have had it (0 for none). The canvas itself must have none: a copy
 * cannot go to a multisampled framebuffer. */
export function createMainTarget(renderer, {samples: asked = 0} = {}) {
 // (renderer.state and .capabilities are read where they are used: a restored context replaces them.)
 const gl = renderer.getContext();
 const counts = format => [...(gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES) || [])];
 // The sample counts to try, most first: up to the count asked that both formats take, then fewer, down to none.
 const tries = () => { const depthCounts = counts(gl.DEPTH_COMPONENT32F); return asked > 0 ? [...counts(gl.RGBA8).filter(n => n <= asked && depthCounts.includes(n)).sort((a, b) => b - a), 0] : [0]; };
 // three draws into an XR target as onto the canvas: tone mapped, and encoded to the texture's colour space in the shaders.
 const target = new WebGLRenderTarget(1, 1, {colorSpace: SRGBColorSpace, generateMipmaps: false, depthBuffer: true, stencilBuffer: false, samples: 0});
 target.isXRRenderTarget = true;
 let framebuffer = null, colour = null, depth = null, width = 0, height = 0, restored = false;
 function make() {
  framebuffer = gl.createFramebuffer(); colour = gl.createRenderbuffer(); depth = gl.createRenderbuffer();
  renderer.setRenderTargetFramebuffer(target, framebuffer);
  width = height = 0; pass.usable = false; pass.failed = false; pass.samples = tries()[0];
 }
 // A restored context has lost them, and three its own record of the target: they are made again (after three's own
 // handler, which runs first, has made its state again).
 renderer.domElement?.addEventListener?.('webglcontextrestored', () => { restored = true; });
 // Storage at w x h with this many samples: the samples it got, or -1 if it did not take (size, samples and completeness
 // read back: a refused allocation leaves the old storage in place).
 function store(w, h, samples) {
  let ok = true, got = -1;
  for (const [buffer, format] of [[colour, gl.RGBA8], [depth, gl.DEPTH_COMPONENT32F]]) {
   gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
   if (samples) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, w, h);
   else gl.renderbufferStorage(gl.RENDERBUFFER, format, w, h);
   const n = gl.getRenderbufferParameter(gl.RENDERBUFFER, gl.RENDERBUFFER_SAMPLES);
   ok &&= gl.getRenderbufferParameter(gl.RENDERBUFFER, gl.RENDERBUFFER_WIDTH) === w && gl.getRenderbufferParameter(gl.RENDERBUFFER, gl.RENDERBUFFER_HEIGHT) === h &&
    (samples ? n >= samples : n === 0) && (got < 0 || n === got);
   got = n;
  }
  gl.bindRenderbuffer(gl.RENDERBUFFER, null);
  const state = renderer.state;
  state.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, colour);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  ok &&= gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  state.bindFramebuffer(gl.FRAMEBUFFER, null);
  return ok ? got : -1;
 }
 // Storage for the drawing buffer the browser granted (it may be smaller than the one asked for), and whether it took:
 // with fewer samples, down to none, before it gives up on its float depth.
 function size(w, h) {
  if (restored) { restored = false; make(); }
  if (w === width && h === height) return pass.usable;
  width = w; height = h;
  const most = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
  let ok = false;
  if (w > 0 && h > 0 && w <= most && h <= most) for (const samples of tries()) { const got = store(w, h, samples); if (got >= 0) { pass.samples = got; ok = true; break; } }
  // Not setSize(): that disposes the target, and three would delete the framebuffer with it.
  target.width = w; target.height = h;
  // Without storage the walk draws straight onto the canvas (its 24-bit depth) until the next size takes: `failed`, so
  // the walk holds Performance's haze (main.public.js) and near plane (holdNear) meanwhile, as linear depth does.
  pass.usable = ok; pass.failed = !ok;
  if (!ok) console.warn(`Reversed depth: no ${w}x${h} framebuffer; drawing onto the canvas.`);
  return ok;
 }
 // The copy from the framebuffer's bottom-left w x h onto the canvas's, resolving the samples; the canvas is left bound.
 function copy(w, h) {
  renderer.setRenderTarget(null);
  const scissor = renderer.getScissorTest(), state = renderer.state;
  if (scissor) renderer.setScissorTest(false);
  state.bindFramebuffer(gl.READ_FRAMEBUFFER, framebuffer);
  gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
  if (scissor) renderer.setScissorTest(true);
 }
 const pass = {
  target, samples: 0, usable: false, failed: false,
  /** Storage at the drawing buffer's size, before the frame decides its haze: false (and `failed`) without it. */
  prepare() { return size(gl.drawingBufferWidth, gl.drawingBufferHeight); },
  /** Without storage (`failed`), a perspective view draws with a near plane of at least 0.2 m, as linear depth does (the
   * canvas's depth is 24-bit): the function returned puts the view's own back. */
  holdNear(view) {
   if (!pass.failed || !view?.isPerspectiveCamera || view.near >= .2) return () => {};
   const near = view.near; view.near = .2; view.updateProjectionMatrix();
   return () => { view.near = near; view.updateProjectionMatrix(); };
  },
  /** Binds the framebuffer for the frame's passes, at the drawing buffer's size; false (and the canvas bound) if it has
   * no storage at that size. */
  begin() {
   if (!size(gl.drawingBufferWidth, gl.drawingBufferHeight)) { renderer.setRenderTarget(null); return false; }
   target.viewport.set(0, 0, width, height); target.scissor.set(0, 0, width, height); target.scissorTest = false;
   renderer.setRenderTarget(target);
   return true;
  },
  // Resolve after the final draw-runs flush, never between sky and ship.
  // Both attachments are DEPTH_COMPONENT32F, including in log/linear mode.
  resolveDepth(destination) {
   renderer.setRenderTarget(destination);
   renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, framebuffer);
   gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
   renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
   renderer.setRenderTarget(target);
  },
  /** Copies the frame onto the canvas, and leaves the canvas bound. */
  present() {
   if (!pass.usable || renderer.getRenderTarget() !== target) return;
   copy(width, height);
   // Nothing reads it again before the next frame clears it (a tiled GPU need not store it).
   const state = renderer.state;
   state.bindFramebuffer(gl.READ_FRAMEBUFFER, framebuffer);
   gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
   state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
  },
  /** draw() into the framebuffer's bottom-left w x h only, then that corner resolved onto the canvas's, which is left
   * bound (atrium-room-views.js copies its cube faces from there). False, with nothing drawn, without storage. */
  region(w, h, draw) {
   if (!pass.begin() || w > width || h > height) { renderer.setRenderTarget(null); return false; }
   target.viewport.set(0, 0, w, h); target.scissor.set(0, 0, w, h); target.scissorTest = true;
   renderer.setRenderTarget(target);
   try { draw(); } finally { target.viewport.set(0, 0, width, height); target.scissor.set(0, 0, width, height); target.scissorTest = false; }
   copy(w, h);
   return true;
  },
  dispose() { passes.delete(renderer); gl.deleteFramebuffer(framebuffer); gl.deleteRenderbuffer(colour); gl.deleteRenderbuffer(depth); }
 };
 make();
 passes.set(renderer, pass);
 // (three r187 also reverses each camera it draws with at first use, through its updateProjectionMatrix(): the walk's
 // full-screen passes, environment.js and frog-trip.js, use orthographic cameras for that, not plain ones.)
 // three's resetState() turns reversed depth off (r187): anything that resets the state (atrium-room-views.js) gets it
 // back, with the clear value that goes with it.
 const reset = renderer.resetState;
 renderer.resetState = function() {
  reset.apply(this, arguments);
  if (this.capabilities.reversedDepthBuffer) { const buffer = this.state.buffers.depth; buffer.setReversed(true); buffer.setClear(1); }
 };
 return pass;
}
