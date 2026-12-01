import {Camera, DepthTexture, FloatType, NearestFilter, RGBAFormat, SRGBColorSpace, UnsignedByteType, Vector2, WebGLRenderTarget} from 'three';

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
/** The renderer's main pass ({target, begin(), present()}), or null. */
export const mainPassOf = renderer => passes.get(renderer) ?? null;

/** samples: multisampling, as the canvas would have had it (0 for none). The canvas itself must have none: a copy
 * cannot go to a multisampled framebuffer. */
export function createMainTarget(renderer, {samples = 0} = {}) {
 const gl = renderer.getContext(), size = new Vector2();
 const target = new WebGLRenderTarget(1, 1, {
  type: UnsignedByteType, format: RGBAFormat, colorSpace: SRGBColorSpace, generateMipmaps: false, minFilter: NearestFilter, magFilter: NearestFilter,
  // The depth texture's type is what makes three store depth as DEPTH_COMPONENT32F, in the multisampled renderbuffer too.
  depthBuffer: true, stencilBuffer: false, depthTexture: new DepthTexture(1, 1, FloatType),
  samples: Math.max(0, Math.min(samples, renderer.capabilities.maxSamples)), resolveDepthBuffer: false, resolveStencilBuffer: false});
 // Stored as plain RGBA8 (three would choose sRGB storage for an sRGB texture): the shaders encode, as they do onto the
 // canvas, and the copy moves the bytes as they are.
 target.texture.internalFormat = 'RGBA8';
 // three draws into an XR target as onto the canvas: tone mapped, and encoded to the texture's colour space in the shaders.
 target.isXRRenderTarget = true;
 const pass = {
  target,
  get samples() { return target.samples; },
  /** Binds the target, at the drawing buffer's size. */
  begin() {
   renderer.getDrawingBufferSize(size);
   if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
   renderer.setRenderTarget(target);
   return target;
  },
  /** Copies the frame onto the canvas, and leaves the canvas bound. */
  present() {
   renderer.setRenderTarget(null);
   // Where three resolved the multisampled samples to (or drew, without multisampling).
   const framebuffer = renderer.properties.get(target).__webglFramebuffer;
   if (!framebuffer) return;
   const scissor = renderer.getScissorTest(), state = renderer.state;
   if (scissor) renderer.setScissorTest(false);
   state.bindFramebuffer(gl.READ_FRAMEBUFFER, framebuffer);
   gl.blitFramebuffer(0, 0, target.width, target.height, 0, 0, target.width, target.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
   state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
   if (scissor) renderer.setScissorTest(true);
  },
  dispose() { passes.delete(renderer); target.depthTexture?.dispose(); target.dispose(); }
 };
 passes.set(renderer, pass);
 // three r187 reverses each camera it draws with on first use, by calling its updateProjectionMatrix(), which a plain
 // Camera lacks: the full-screen passes' (environment.js, frog-trip.js), whose projection is the identity, set by hand.
 if (renderer.capabilities.reversedDepthBuffer && !('updateProjectionMatrix' in Camera.prototype)) Camera.prototype.updateProjectionMatrix = function() {};
 // three's resetState() turns reversed depth off (r187): anything that resets the state (atrium-room-views.js) gets it
 // back, with the clear value that goes with it.
 if (renderer.capabilities.reversedDepthBuffer) {
  const reset = renderer.resetState;
  renderer.resetState = function() { reset.apply(this, arguments); const depth = this.state.buffers.depth; depth.setReversed(true); depth.setClear(1); };
 }
 return pass;
}
