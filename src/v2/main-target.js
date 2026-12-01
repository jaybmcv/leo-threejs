import {DepthTexture, FloatType, NearestFilter, RGBAFormat, SRGBColorSpace, UnsignedByteType, Vector2, WebGLRenderTarget} from 'three';

// The walk's main pass in a target of its own, for reversed depth on a 32-bit float depth buffer (main.public.js,
// ?deskdepth=reversed). A canvas's own depth buffer is 24-bit fixed point: reversed into it, depth keeps the ship's 6 mm
// layers apart no further than linear depth does (about 140 m). A float one keeps them apart to the far plane, and the
// GPU still rejects hidden surfaces before shading them, which the logarithmic depth buffer's shader-written depth stops.
// The sky, haze and ship draw into it (begin), then it is copied onto the canvas (present).
//
// A module that acts only in the main pass asks isMainTarget(renderer, target), not "no target": inside the main pass
// three's transmission (the hamster ball) renders into a target of its own, which is not the main pass.
const passes = new WeakMap();

/** The renderer's main-pass target, or null where the main pass draws onto the canvas. */
export const mainTarget = renderer => passes.get(renderer)?.target ?? null;
/** Whether `target` (the renderer's current one, or a scene hook's argument) is where the main pass draws. */
export const isMainTarget = (renderer, target = renderer.getRenderTarget()) => target === mainTarget(renderer);
/** The renderer's main pass ({target, samples, begin(), present()}), or null. */
export const mainPassOf = renderer => passes.get(renderer) ?? null;

// The framebuffer the walk makes itself (the default): RGBA8 and DEPTH_COMPONENT32F renderbuffers, multisampled or not,
// handed to three as an external framebuffer. three never resolves it: present() resolves it once, straight onto the
// canvas, after everything the frame drew (three resolves a multisampled target of its own at the end of each render
// call, before the scene's onAfterRender hooks, three times a frame here: sky, haze and ship).
function ownFramebuffer(renderer, asked) {
 const gl = renderer.getContext(), state = renderer.state;
 const counts = format => [...(gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES) || [])];
 // The most samples up to the count asked that both formats take.
 const depthCounts = counts(gl.DEPTH_COMPONENT32F), samples = asked > 0 ? Math.max(0, ...counts(gl.RGBA8).filter(n => n <= asked && depthCounts.includes(n))) : 0;
 const framebuffer = gl.createFramebuffer(), colour = gl.createRenderbuffer(), depth = gl.createRenderbuffer();
 const target = new WebGLRenderTarget(1, 1, {colorSpace: SRGBColorSpace, generateMipmaps: false, depthBuffer: true, stencilBuffer: false, samples: 0});
 renderer.setRenderTargetFramebuffer(target, framebuffer);
 let width = 0, height = 0;
 return {target, samples, framebuffer,
  size(w, h) {
   if (w === width && h === height) return;
   width = w; height = h;
   for (const [buffer, format] of [[colour, gl.RGBA8], [depth, gl.DEPTH_COMPONENT32F]]) {
    gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
    if (samples) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, w, h);
    else gl.renderbufferStorage(gl.RENDERBUFFER, format, w, h);
   }
   gl.bindRenderbuffer(gl.RENDERBUFFER, null);
   state.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, colour);
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
   state.bindFramebuffer(gl.FRAMEBUFFER, null);
   // Not setSize(): that disposes the target, and three would delete the framebuffer with it.
   target.width = w; target.height = h; target.viewport.set(0, 0, w, h); target.scissor.set(0, 0, w, h);
  },
  dispose() { gl.deleteFramebuffer(framebuffer); gl.deleteRenderbuffer(colour); gl.deleteRenderbuffer(depth); }};
}

// three's own target (?deskdepthfb=three, to compare): a DepthTexture of FloatType makes it store DEPTH_COMPONENT32F,
// in the multisampled renderbuffer too.
function threeTarget(renderer, asked) {
 const target = new WebGLRenderTarget(1, 1, {
  type: UnsignedByteType, format: RGBAFormat, colorSpace: SRGBColorSpace, generateMipmaps: false, minFilter: NearestFilter, magFilter: NearestFilter,
  depthBuffer: true, stencilBuffer: false, depthTexture: new DepthTexture(1, 1, FloatType),
  samples: Math.max(0, Math.min(asked, renderer.capabilities.maxSamples)), resolveDepthBuffer: false, resolveStencilBuffer: false});
 // Stored as plain RGBA8 (three would choose sRGB storage for an sRGB texture): the shaders encode, as onto the canvas.
 target.texture.internalFormat = 'RGBA8';
 return {target, samples: target.samples,
  get framebuffer() { return renderer.properties.get(target).__webglFramebuffer; },
  size(w, h) { if (target.width !== w || target.height !== h) target.setSize(w, h); },
  dispose() { target.depthTexture?.dispose(); target.dispose(); }};
}

/** samples: multisampling, as the canvas would have had it (0 for none). The canvas itself must have none: a copy
 * cannot go to a multisampled framebuffer. */
export function createMainTarget(renderer, {samples = 0, framebuffer = 'own'} = {}) {
 const gl = renderer.getContext(), size = new Vector2();
 const own = framebuffer !== 'three', made = own ? ownFramebuffer(renderer, samples) : threeTarget(renderer, samples), target = made.target;
 // three draws into an XR target as onto the canvas: tone mapped, and encoded to the texture's colour space in the shaders.
 target.isXRRenderTarget = true;
 const pass = {
  target, own,
  get samples() { return made.samples; },
  /** Binds the target, at the drawing buffer's size. */
  begin() {
   renderer.getDrawingBufferSize(size);
   made.size(size.x, size.y);
   renderer.setRenderTarget(target);
   return target;
  },
  /** Copies the frame onto the canvas (resolving its samples on the way), and leaves the canvas bound. */
  present() {
   renderer.setRenderTarget(null);
   const from = made.framebuffer;
   if (!from) return;
   const scissor = renderer.getScissorTest(), state = renderer.state;
   if (scissor) renderer.setScissorTest(false);
   state.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
   gl.blitFramebuffer(0, 0, target.width, target.height, 0, 0, target.width, target.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
   // Nothing reads it again before the next frame clears it (a tiled GPU need not store it).
   if (own) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
   state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
   if (scissor) renderer.setScissorTest(true);
  },
  dispose() { passes.delete(renderer); made.dispose(); }
 };
 passes.set(renderer, pass);
 // (three r187 also reverses each camera it draws with at first use, through its updateProjectionMatrix(): the walk's
 // full-screen passes, environment.js and frog-trip.js, use orthographic cameras for that, not plain ones.)
 // three's resetState() turns reversed depth off (r187): anything that resets the state (atrium-room-views.js) gets it
 // back, with the clear value that goes with it.
 if (renderer.capabilities.reversedDepthBuffer) {
  const reset = renderer.resetState;
  renderer.resetState = function() { reset.apply(this, arguments); const depth = this.state.buffers.depth; depth.setReversed(true); depth.setClear(1); };
 }
 return pass;
}
