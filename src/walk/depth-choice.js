// How the desktop walk draws depth, chosen once a load, before the renderer is made (main.public.js):
// - 'reversed': reversed depth on a 32-bit float depth buffer, in the main pass's own framebuffer (src/v2/main-target.js).
//   The GPU skips hidden surfaces before shading them, and the ship's 6 mm layers stay apart to the far plane. Where the
//   GPU is the limit it is 3-5 times faster than log depth at the heaviest views (8K on an RTX 3080, #767).
// - 'log': the logarithmic depth buffer, whose shader-written depth stops that skipping.
// - 'linear': Detail's Performance (detail-levels.js), with its 148 m haze held.
// The Detail menu's Depth choice (graphics-settings.js) is saved here; ?deskdepth=reversed, log or linear overrides it.
import {discreteGpu} from '../v2/desk-piece.js';

export const DEPTH_KEY='leo-walk-depth';
export const DEPTH_CHOICES=Object.freeze(['auto','reversed','log']);
export const savedDepth=()=>{try{const v=globalThis.localStorage?.getItem(DEPTH_KEY);return DEPTH_CHOICES.includes(v)?v:'auto';}catch{return 'auto';}};
// Saves the choice; false where it is no choice or the browser will not store it.
export const saveDepth=value=>{if(!DEPTH_CHOICES.includes(value))return false;try{if(!globalThis.localStorage)return false;globalThis.localStorage.setItem(DEPTH_KEY,value);return globalThis.localStorage.getItem(DEPTH_KEY)===value;}catch{return false;}};

// Auto draws reversed depth only where the GPU names itself as integrated or Apple, where pixels rather than the processor
// are the likely limit. A discrete card, a software renderer, or a name the browser hides or this does not know keeps the
// depth it always had. (Safari names every Mac's GPU "Apple GPU", so an Intel or AMD Mac counts too.)
const SOFTWARE=/swiftshader|llvmpipe|softpipe|microsoft basic render/i;
const INTEGRATED=[
 /\bintel\b(?!.*\bxe\s+max\b).*\b(uhd|iris|hd graphics)\b/i, // Intel UHD, Iris (Xe) and HD Graphics; not the Iris Xe MAX card
 /\bintel\b.*\barc\s+(graphics|1\d0v)\b/i, // a Core Ultra's Arc Graphics, Arc 130V/140V (not an Arc A or B card, A770M included)
 /\bradeon\b.*\bgraphics\b/i, // the Ryzen APUs' Radeon Graphics, Radeon Vega 8 Graphics, Radeon 780M Graphics
 /\bradeon\s*\d{3,4}m\b/i, // Radeon 680M, 780M, 890M
 /\bapple\b/i, // Apple M-series, and Safari's "Apple GPU"
 /\b(adreno|mali|powervr)\b/i, // Qualcomm, ARM and Imagination parts (Windows on ARM, Chromebooks)
];
export const weakGpu=name=>{
 if(typeof name!=='string'||!name)return false;
 const n=name.replace(/\((tm|r)\)/gi,'');
 return !SOFTWARE.test(n)&&!discreteGpu(n)&&INTEGRATED.some(r=>r.test(n));
};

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
 return clipControl&&weakGpu(gpu)?'reversed':fallback;
}
