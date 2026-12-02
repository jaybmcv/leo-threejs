import {layoutVersion as selectedLayout} from './layout-selector.mjs';
if(selectedLayout===1)(await import('./run-legacy.mjs')).runLegacy("scripts/check-all.mjs",process.argv.slice(2));
import {v2 as useV2} from './layout-selector.mjs';
import fs from 'node:fs/promises';
import {runJobs} from './check-scheduler.mjs';
// Every full check runs as its own process, several at once (scripts/check-scheduler.mjs sets the limits). Importing
// layout-selector above sets LEO_LAYOUT=2, which every child inherits, and has already made the v2 output folders.
// Two checks read what another writes, so they wait for it: the ship-log browser check reads the remap table written by
// check-ship-log-remap-v2, and the v2 check reads the hull, phone, skin-clearance and prepared-walk reports check-plan
// writes. No check uses a fixed port or browser profile.
// Per-check timings are printed as [check-timing] lines and kept in output/fast-deploy/full-check-timing.json, rewritten
// after every check so a failed run still has them; the next run starts the longest checks first from them.
const timingFile='output/fast-deploy/full-check-timing.json',timings=[],started=performance.now();
// A missing or damaged timing file only loses the longest-first order.
const previous={};
try{for(const c of JSON.parse(await fs.readFile(timingFile,'utf8')).checks)if(typeof c?.name==='string'&&Number.isFinite(c.seconds))previous[c.name]=c.seconds;}catch{}
let writing=Promise.resolve();
const record=(name,seconds,status)=>{timings.push({name,seconds,status});console.log(`[check-timing] ${name}: ${seconds.toFixed(1)} s (${status})`);
 return writing=writing.then(async()=>{await fs.mkdir('output/fast-deploy',{recursive:true});const tmp=timingFile+'.'+process.pid+'.tmp';await fs.writeFile(tmp,JSON.stringify({started:new Date(Date.now()-(performance.now()-started)).toISOString(),elapsedSeconds:(performance.now()-started)/1000,parallel:true,checks:timings},null,1));await fs.rename(tmp,timingFile);}).catch(e=>console.log('[check-timing] could not save the timing file: '+e.message));};

// Retired by Jay, 2026-11-02: the v1 rollback proofs, switchover hash pins, frozen layout inputs, ownership
// signatures, startup and draw-call baselines, and the download and phone-hull limits. The scripts remain to run by hand.
// heavy: loads the full ship or the prepared world; browser: drives Chrome.
const HEAVY=new Set(['check-exterior-v2','check-phase4-prototypes','check-phase6-v2','check-goto-v2','check-plan']);
const BROWSER=new Set(['check-ship-log-remap-browser-v2','check-viewer-suite-v2','check-release-v2','check-blossom-sound','check-lounge-music','check-training-music']);
const AFTER={'check-ship-log-remap-browser-v2':'check-ship-log-remap-v2','v2 check':'check-plan'};
const V2_CHECKS=['check-walk-performance','check-otherside','launch-b-normalization-fixture','check-visual-preview-v2','check-retirement-transport-v2',
 'check-budgets-v2','check-clean-output-v2','phase5-hatch-negatives','phase5-inner-fixture','phase5-phone-policy-fixture',
 'phase5-window-coverage-fixture','check-exterior-v2','check-phase4-prototypes','check-phase4-community','phase4-room-floor-fixture',
 'phase4-display-floor-fixture','check-kitten-supports-v2','check-cat-tree','check-cat-tree-landings','check-nose-park','check-keel-club','check-waterfall-fit-v2','check-lounge-walkway-wall-v2','check-window-clearance-v2',
 'check-main-features-v2','check-clubhouse-access-v2','check-ship-log-remap-v2','check-ship-log-remap-browser-v2','check-viewer-suite-v2',
 'check-release-v2','check-phase6-v2','check-freight-airlock-v2','check-v2-round2','check-v2-signs','check-sign-render-v2','check-lobby-tile-v2',
 'check-goto-v2','check-halloween-v2','check-crew-gallery-v2','check-build-cache-v2','check-authoring-cache-v2','check-authoring-skin-proof-v2',
 'check-privacy-classes-v2','check-streamed-metadata-v2','check-public-bindings-v2','check-cache-transport-v2','check-export-metadata-v2',
 'check-atrium-void-fixtures-v2','check-band-merge-sources','check-prepared-pictures','check-atrium-proxy-fade','check-atrium-rooms','check-fast-override-readers','check-plan'];
// The games' and features' own rules: quick, and independent of the ship's geometry. (The v1 ship's geometry checks
// were removed with the v1 rollback, Jay 2026-11-02.)
const GAMES=['check-hub','check-backdrop','check-invasion','check-emergency-drill','check-mct-repair','check-paws-off','check-giveaway','check-pool','check-ship-log','check-walk-start','check-public-area','check-joins','check-unstuck','check-fur',
 'check-lullaby','check-maze','check-pinball','check-treasure','check-mudwater','check-plaque-atlas','check-rig-pace','check-merged-skin','check-solved-pose','check-figure-matrices','check-bone-walk','check-visitor-bones','check-own-walker-merge','check-crowd-draw','check-rig-budget','check-crowd-count','check-crowd-motion','check-captain-says-rules','check-share-materials','check-feature-batches','check-menu-sheets','check-prepared-static-matrices','check-fog-cull','check-cabin-batches','check-draw-runs','check-gate-check','check-call-lights','check-owner-proof','check-owner-proof-fuzz','check-owner-hiding','check-owner-bake-scene','check-owner-carry','check-desk-piece','check-pixel-switches','check-inspector-loading','check-style-lab-shading'];
// The checks no set ran until 2026-12-01 (hand run finding 5: check-hydro-portal failed on main for 8 days before it
// stopped a build that listed it). Each reads the source and the ship's layout and writes only its own scratch, under
// .qa/ or the system's temp folder, so it runs in the deploy folder like the rest. scripts/check-check-sets.mjs keeps
// every check in a set or in scripts/checks-by-hand.json with its reason.
const UNLISTED_UNTIL_2026_12=[
 'check-arcade','check-arrival-design','check-arrival-tour','check-atmosphere','check-atrium-daylight',
 'check-atrium-geometry-pack','check-atrium-geometry-quality','check-atrium-geometry-runtime',
 'check-atrium-height-visibility','check-atrium-pvs','check-atrium-quality','check-atrium-sight','check-atrium-time',
 'check-ball-bounce','check-blossom-sound','check-blossom-walk','check-carry','check-cat-tree-island',
 'check-contact-shade','check-corner-shade','check-crouch-camera','check-darts','check-detail-levels',
 'check-detail-lod','check-fast-model-patches','check-flowing-ribs','check-frog','check-gaming-lounge',
 'check-gaming-lounge-stations-v2','check-gaming-refreshments','check-green-room-v2','check-hydro-nip-wayfinding',
 'check-hydro-portal','check-jaguar-gate','check-layered-conservatory','check-lever-panel','check-lift-casing',
 'check-load-yields','check-lounge-art-v2','check-lounge-atrium-mood','check-lounge-carpet-v2','check-lounge-dome-v2',
 'check-lounge-layout-v2','check-lounge-music','check-lounge-prepared-lights-v2','check-lounge-runtime-templates',
 'check-mct-bay-v2','check-mission-timer','check-paintball','check-prank-button','check-quantum-knitter',
 'check-reflection-terraces','check-shader-warmup','check-stage-concert-v2','check-stage-dj-v2',
 'check-terpene-bar-v2','check-training-music','check-transporter-doors-v2','check-visibility-codes',
 'check-voyager-lawn','check-walk-bindings','check-wardrobe','check-waterfall-placement-v2','check-winter-rink-v2',
 'check-zen-garden'];
const kind=name=>HEAVY.has(name)?'heavy':BROWSER.has(name)?'browser':'light';
const jobs=[
 ...(useV2?[
  // These ran inside check-all's own process, which `npm run check` gives an 11000 MB heap; each keeps that cap.
  ...V2_CHECKS.map(name=>({name,args:['--max-old-space-size=11000','scripts/'+name+'.mjs']})),
  // run-v2 bundles the task and runs it with its own 14000 MB heap.
  {name:'v2 launch-b-entry-glass-fixture',args:['scripts/run-v2.mjs','launch-b-entry-glass-fixture']},
  {name:'v2 check',args:['scripts/run-v2.mjs','check'],kind:'heavy'},
 ]:[]),
 ...[...GAMES,...UNLISTED_UNTIL_2026_12].map(name=>({name,args:['scripts/'+name+'.mjs']})),
].map(j=>({kind:kind(j.name),...j,after:AFTER[j.name]}));

const {results,minFreeGB}=await runJobs(jobs,{previous,record});
await writing;
const failed=[...results].filter(([,r])=>r.code!==0).map(([name,r])=>name+(r.code===-2?' (not run: what it needs failed)':''));
console.log(`[timing] full checks: ${results.size} checks in ${((performance.now()-started)/1000).toFixed(1)} s, ${failed.length} failed; lowest free memory ${minFreeGB.toFixed(1)} GB`);
if(failed.length){console.log('Failed: '+failed.join(', '));process.exit(1);}
process.exit(0);
