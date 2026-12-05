// How the desktop walk draws depth, chosen once a load, before the renderer is made (main.public.js):
// - 'reversed': reversed depth on a 32-bit float depth buffer, in the main pass's own framebuffer (src/v2/main-target.js).
//   The GPU skips hidden surfaces before shading them, and the ship's 6 mm layers stay apart to the far plane. Where the
//   GPU is the limit it is 3-5 times faster than log depth at the heaviest views (8K on an RTX 3080, #767).
// - 'log': the logarithmic depth buffer, whose shader-written depth stops that skipping.
// - 'linear': Detail's Performance (detail-levels.js), with its 148 m haze held.
// The Detail menu's Depth choice (graphics-settings.js) is saved here; ?deskdepth=reversed, log or linear overrides it.

export const DEPTH_KEY='leo-walk-depth';
export const DEPTH_CHOICES=Object.freeze(['auto','reversed','log']);
export const savedDepth=()=>{try{const v=globalThis.localStorage?.getItem(DEPTH_KEY);return DEPTH_CHOICES.includes(v)?v:'auto';}catch{return 'auto';}};
// Saves the choice; false where it is no choice or the browser will not store it.
export const saveDepth=value=>{if(!DEPTH_CHOICES.includes(value))return false;try{if(!globalThis.localStorage)return false;globalThis.localStorage.setItem(DEPTH_KEY,value);return globalThis.localStorage.getItem(DEPTH_KEY)===value;}catch{return false;}};

// Auto draws reversed depth wherever the browser draws it, on integrated and discrete GPUs alike. On an RTX 3080 driving a
// 3440x1440 240 Hz screen, log depth held the gaming lounge's view across the atrium at ~125 fps and reversed depth lifted
// it to 148-163 fps with the same processor time (2026-12-03); integrated and Apple GPUs gain more. Only a software
// renderer, whose pixels are the processor's anyway, keeps the depth it always had.
const SOFTWARE=/swiftshader|llvmpipe|softpipe|microsoft basic render/i;
export const softwareGpu=name=>typeof name==='string'&&SOFTWARE.test(name);

// Whether the walk needs to ask the browser (a small probe context: main-target.js probeReversedDepth) before choosing.
export const depthNeedsProbe=({asked=null,saved='auto'}={})=>asked==='reversed'||asked===null&&saved!=='log';

/** asked: ?deskdepth= (null when absent); saved: the menu's choice; performance: Detail is at Performance; gpu: the
 * renderer's name; clipControl: the browser draws reversed depth (EXT_clip_control). Returns 'reversed', 'linear' or 'log'.
 * Any other ?deskdepth= value means log, as it always has. Without EXT_clip_control a reversed choice falls back to what
 * the Detail level gives. */
export function chooseDepth({asked=null,saved='auto',performance=false,gpu='',clipControl=false}={}){
 const fallback=performance?'linear':'log';
 if(asked!==null)return asked==='reversed'?(clipControl?'reversed':'log'):asked==='linear'?'linear':'log';
 if(saved==='log')return 'log';
 if(saved==='reversed')return clipControl?'reversed':fallback;
 return clipControl&&!softwareGpu(gpu)?'reversed':fallback;
}
