// How big a desktop's view-culled pieces of the merged deck bands are (phone-bands.js), by what limits the machine.
// Small pieces cut the triangles a GPU-bound machine draws: Apple and integrated GPUs (an M5 MacBook Air drew 11M at the
// open atrium, #455). A discrete desktop GPU is limited by the processor instead, where every piece is a draw: on an
// RTX 3090 at the atrium bench, 100k pieces drew 594 calls against 521 unsplit (about 0.5 ms more a frame), and 200k
// pieces 554 while keeping 68-86% of the triangle cut.
export const DESK_PIECE={small:100000,discrete:200000};

// A discrete card by its WebGL renderer name, trademark marks aside ("Radeon (TM) RX 480"): NVIDIA, AMD Radeon RX or Pro.
// Integrated parts name themselves otherwise ("AMD Radeon(TM) Graphics", "Radeon 780M", "Intel(R) UHD Graphics", "Apple
// M3"). Intel Arc counts as integrated: Firefox reports the integrated Arc as an A750, and the discrete cards are few.
// The Vega chips built into Ryzen processors say RX too ("AMD Radeon(TM) RX Vega 11 Graphics", Vega 3 to 11), so a Vega
// numbered under 20 and followed by "Graphics" counts as integrated; the discrete Vega cards are the 56 and 64 ("Radeon RX
// Vega", "Radeon RX Vega 56") and the Macs' Pro Vega 20 and up. Software renderers never count.
const DISCRETE=/nvidia|geforce|quadro|radeon\s*(rx|pro)\b/i,SOFTWARE=/swiftshader|llvmpipe|softpipe|microsoft basic render/i,BUILT_IN_VEGA=/\bvega\s*1?\d\s+graphics\b/i;
export const discreteGpu=name=>{if(typeof name!=='string')return false;const n=name.replace(/\((tm|r)\)/gi,'');return DISCRETE.test(n)&&!SOFTWARE.test(n)&&!BUILT_IN_VEGA.test(n);};

// The renderer's name as the browser reports it unmasked, or '' when it will not say.
export function gpuName(gl){
 try{const ext=gl.getExtension('WEBGL_debug_renderer_info');return String(gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)||'');}catch{return '';}
}

// {query: URLSearchParams, phone, gpu: renderer name}. Phones draw one mesh per material (0); ?deskpiece= sets any size (0
// for one mesh per material) and is how the owner bake pins the size it bakes for.
export function deskPieceSize({query,phone=false,gpu=''}={}){
 if(phone)return 0;
 const v=query?.get('deskpiece');if(v!==null&&v!==undefined&&v!==''&&Number.isFinite(+v)&&+v>=0)return +v;
 return discreteGpu(gpu)?DESK_PIECE.discrete:DESK_PIECE.small;
}

// Which of the desktop walk's three draw-hiding layers are on: {desktopDraws, packetDraws, roomFolds}. All are off
// unless the address asks (?desktopdraws=1, ?finishpackets=1, ?roomdraws=1). They hid draws every frame (finish packets
// and their cover test, the room proofs, room draw folds, tighter occlusion groups) at more frame time than the draws
// cost: 1,145 draws to 94 in the arrival hall while a frame went from 3.6 ms to 41 ms (scripts/check-walk-frame-time.mjs).
// Phones, the prepared phone walk and the owner bake page never have them. {query: URLSearchParams, deskDetail, phone,
// preparedPhone, bakePage}.
export function drawSwitches({query,deskDetail=false,phone=false,preparedPhone=false,bakePage=false}={}){
 const asked=name=>query?.get(name)==='1',desk=!!deskDetail&&!phone&&!bakePage;
 return {desktopDraws:desk&&!preparedPhone&&asked('desktopdraws'),packetDraws:desk&&asked('finishpackets'),roomFolds:!phone&&asked('roomdraws')};
}

// Whether this desktop's startup merge keeps to a byte budget (mergePhoneBands' `budget`). Two kinds of machine do:
// a browser without WEBGL_multi_draw (Firefox) and one that reports 4 GB of memory or less. Measured 2026-12-13 on a
// GeForce RTX 3080, peak memory of the page's process and of the browser's GPU process with the whole ship loaded:
//  without multi-draw: every merge made 5.4 GB and 8.4 GB; with the budget 5.2 GB and 7.7 GB (the build it replaced,
//   which had the budget: 4.9 GB and 7.8 GB). The budget costs frame rate there (73 fps in the arrival hall against 117).
//  with multi-draw: every merge made 5.9 GB and 8.9 GB, against 6.4 GB and 8.7 GB for the build it replaced, whose
//   draw-hiding layers took more memory than the merges do. So the others make every merge.
// {multiDraw: the extension is there, deviceMemory: navigator.deviceMemory, in GB, where the browser gives one}.
export function mergeBudget({multiDraw=false,deviceMemory}={}){
 return !multiDraw||(Number.isFinite(deviceMemory)&&deviceMemory<=4);
}

// Whether the ship's fittings (ceiling ribs, door and window casings, fitted wall frames) join the desktop's startup
// merge instead of being shown and hidden by distance. They do where that merge runs without a byte budget on a
// discrete graphics card: a desktop with desktop detail, not a phone, not the prepared phone walk. A budgeted merge
// would leave the largest out with nothing left to hide them by distance, and an integrated chip would draw their
// triangles at every distance unmeasured, so there they stay apart. ?fittingmerge=0 keeps them apart; ?fittingmerge=1
// merges them on any card, which is how the owner bake page (walk-owner-page.mjs) bakes for the desktops that merge
// them, as ?deskpiece= pins its piece size. {query: URLSearchParams, deskDetail, phone, preparedPhone, merge: the band
// merge runs, budgeted: mergeBudget's answer, gpu: gpuName's answer}.
export function fittingsMerged({query,deskDetail=false,phone=false,preparedPhone=false,merge=false,budgeted=true,gpu=''}={}){
 if(!deskDetail||phone||preparedPhone||!merge||budgeted)return false;
 const asked=query?.get('fittingmerge');return asked==='1'||asked!=='0'&&discreteGpu(gpu);
}
