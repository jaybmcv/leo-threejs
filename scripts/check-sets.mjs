// The check sets, as data: the jobs the nightly's check-all (nightlyJobs), a fast deploy's quick checks (quickJobs) and
// check-plan's gates (planGateJobs) run. Importing it runs nothing. scripts/check-check-sets.mjs runs each runner with
// what it starts written down instead of started, and fails unless that is these jobs exactly. A check goes in a set
// here, or in scripts/checks-by-hand.json with the reason it can't (check-check-sets fails otherwise).

// ---- the nightly: scripts/check-all.mjs ----
// Retired by Jay, 2026-11-02: the v1 rollback proofs, switchover hash pins, frozen layout inputs, ownership
// signatures, startup and draw-call baselines, and the download and phone-hull limits. The scripts remain to run by hand.
// heavy: loads the full ship or the prepared world; browser: drives Chrome.
export const HEAVY=new Set(['check-exterior-v2','check-phase4-prototypes','check-phase6-v2','check-goto-v2','check-plan','check-inspector-v2']);
export const BROWSER=new Set(['check-ship-log-remap-browser-v2','check-viewer-suite-v2','check-release-v2']);
export const AFTER={'check-ship-log-remap-browser-v2':'check-ship-log-remap-v2','v2 check':'check-plan'};
export const V2_CHECKS=['check-walk-performance','check-otherside','launch-b-normalization-fixture','check-visual-preview-v2','check-retirement-transport-v2',
 'check-budgets-v2','check-clean-output-v2','phase5-hatch-negatives','phase5-inner-fixture','phase5-phone-policy-fixture',
 'phase5-window-coverage-fixture','check-exterior-v2','check-phase4-prototypes','check-phase4-community','phase4-room-floor-fixture',
 'phase4-display-floor-fixture','check-kitten-supports-v2','check-cat-tree','check-cat-tree-landings','check-nose-park','check-keel-club','check-waterfall-fit-v2','check-lounge-walkway-wall-v2','check-window-clearance-v2',
 'check-cargo-routes','check-main-features-v2','check-clubhouse-access-v2','check-ship-log-remap-v2','check-ship-log-remap-browser-v2','check-viewer-suite-v2',
 'check-release-v2','check-phase6-v2','check-freight-airlock-v2','check-v2-round2','check-v2-signs','check-sign-render-v2','check-lobby-tile-v2',
 'check-goto-v2','check-halloween-v2','check-crew-gallery-v2','check-build-cache-v2','check-authoring-cache-v2','check-authoring-skin-proof-v2',
 'check-privacy-classes-v2','check-streamed-metadata-v2','check-public-bindings-v2','check-cache-transport-v2','check-export-metadata-v2',
 'check-atrium-void-fixtures-v2','check-band-merge-sources','check-prepared-pictures','check-atrium-proxy-fade','check-atrium-rooms','check-fast-override-readers','check-plan',
 // Reads the built site (dist-v2), which the nightly builds before it checks, and loads the full ship's model.
 'check-inspector-v2'];
// The games' and features' own rules: quick, and independent of the ship's geometry. (The v1 ship's geometry checks
// were removed with the v1 rollback, Jay 2026-11-02.)
export const GAMES=['check-hub','check-backdrop','check-invasion','check-emergency-drill','check-mct-repair','check-paws-off','check-giveaway','check-pool','check-ship-log','check-walk-start','check-public-area','check-joins','check-unstuck','check-fur',
 'check-maze-board',
 'check-first-message',
 'check-lullaby','check-maze','check-pinball','check-treasure','check-mudwater','check-plaque-atlas','check-rig-pace','check-merged-skin','check-solved-pose','check-figure-matrices','check-bone-walk','check-visitor-bones','check-own-walker-merge','check-crowd-draw','check-floor-shadows','check-blueberry','check-cinematic','check-destinations','check-ship-life','check-rig-budget','check-crowd-count','check-crowd-motion','check-captain-says-rules','check-share-materials','check-feature-batches','check-menu-sheets','check-prepared-static-matrices','check-fog-cull','check-cabin-batches','check-draw-runs',
 'check-fixture-layout','check-ice-skates','check-pod-cabin',
 'check-guide-wall-runs','check-metalwork-runs','check-occlusion-helpers',
 'check-gate-check','check-occlusion-begin','check-call-lights','check-desk-piece','check-pixel-switches','check-depth-choice','check-view-clip','check-wall-occlusion','check-inspector-loading','check-style-lab-shading'];
// The checks no set ran until 2026-12-01 (hand run finding 5: check-hydro-portal failed on main for 8 days before it
// stopped a build that listed it). Each reads the source and the ship's layout and writes only its own scratch: under
// .qa/, the system's temp folder, or an output/ folder of its own that nothing else reads (check-atmosphere's
// output/issue-174, check-paintball's output/paintball-check-*). None starts a server or a browser. Two more joined on
// 2026-12-03 (Astra's review of leo-threejs#775): check-clean-build-imports bundles with write:false, and
// check-atrium-geometry-pack-cache writes only in the system's temp folder.
export const UNLISTED_UNTIL_2026_12=[
 'check-arcade','check-arrival-canvas-export-v2','check-arrival-design','check-arrival-tour','check-deck-two-liner','check-atmosphere',
 'check-atrium-daylight','check-atrium-draw-distance','check-atrium-geometry-pack','check-atrium-geometry-quality',
 'check-atrium-geometry-runtime','check-atrium-height-visibility','check-atrium-pvs','check-atrium-quality',
 'check-atrium-sight','check-atrium-time','check-ball-bounce','check-blossom-walk','check-carry','check-cat-tree-island',
 'check-contact-shade','check-corner-shade','check-terminal-light','check-crouch-camera','check-darts','check-detail-levels','check-detail-lod',
 'check-flowing-ribs','check-frog','check-gaming-lounge','check-gaming-lounge-stations-v2','check-gaming-refreshments',
 'check-green-room-v2','check-hydro-nip-wayfinding','check-hydro-portal','check-jaguar-gate','check-layered-conservatory',
 'check-lever-panel','check-lift-casing','check-lounge-art-v2','check-lounge-atrium-mood','check-lounge-carpet-v2',
 'check-lounge-dome-v2','check-lounge-prepared-lights-v2','check-lounge-runtime-templates','check-mct-bay-v2',
 'check-mission-timer','check-paintball','check-paintball-legacy','check-quantum-knitter','check-reflection-terraces','check-shader-warmup',
 'check-stage-concert-v2','check-stage-dj-v2','check-terpene-bar-v2','check-transporter-doors-v2','check-visibility-codes',
 'check-voyager-lawn','check-walk-bindings','check-wardrobe','check-waterfall-placement-v2','check-winter-rink-v2',
 'check-zen-garden','check-clean-build-imports','check-atrium-geometry-pack-cache'];
// What a job needs beyond its script. The terrace and rib checks test the built atrium only when given the layout (as
// check-selected-interiors gives it).
export const ARGS={'check-atrium-paving':['--layout=output/leo-interior-v02/layout.json'],'check-reflection-terraces':['--layout=output/leo-interior-v02/layout.json'],'check-flowing-ribs':['--layout=output/leo-interior-v02/layout.json']};
const ALBUM=[
 'check-album-stops','check-atrium-lake','check-atrium-paving','check-avenue-clock','check-bridge-album',
 'check-bridge-lightwell','check-bridge-lining','check-cabin-addresses','check-cabin-instruments','check-cabin-lining','check-cabin-lockers',
 'check-cabin-sight','check-ceiling-print','check-dining-seats','check-display-face','check-figure-light',
 'check-gangway','check-hardware-runs','check-light-sources','check-marine-lights','check-nameplates',
 'check-observation-span','check-print-boundaries','check-ride-berth','check-ride-finish','check-screening','check-stair-pan',
 'check-surgical-suite','check-exercise-studio','check-residential-services','check-clinical-classroom','check-colour-works','check-phone-library','check-main-galley','check-baggage-handling'
];
const DESKTOP_INTERIORS=[...ALBUM,"check-grand-promenade","check-desktop-cultivation","check-desktop-shared-bands","check-recorded-surfaces","check-ship-fixture-finish","check-ship-interior-finish","check-ship-zone-ids","check-uploaded-deck-piece","check-box-pool-slices"];
const kind=name=>HEAVY.has(name)?'heavy':BROWSER.has(name)?'browser':'light';
// check-all's jobs: {name, args, kind, after}. useV2: the v2 layout (the only one deployed).
export function nightlyJobs(useV2=true){
 return [
  ...(useV2?[
   // These ran inside check-all's own process, which `npm run check` gives an 11000 MB heap; each keeps that cap.
   ...V2_CHECKS.map(name=>({name,args:['--max-old-space-size=11000','scripts/'+name+'.mjs',...(ARGS[name]||[])]})),
   // run-v2 bundles the task and runs it with its own 14000 MB heap.
   {name:'v2 launch-b-entry-glass-fixture',args:['scripts/run-v2.mjs','launch-b-entry-glass-fixture']},
   {name:'v2 check',args:['scripts/run-v2.mjs','check'],kind:'heavy'},
  ]:[]),
  ...[...GAMES,...DESKTOP_INTERIORS,...UNLISTED_UNTIL_2026_12].map(name=>({name,args:['scripts/'+name+'.mjs',...(ARGS[name]||[])]})),
 ].map(j=>({kind:kind(j.name),...j,after:AFTER[j.name]}));
}

// ---- a fast deploy: scripts/check-quick-v2.mjs ----
export const QUICK=[
 // The games' and features' own rules.
 'check-hub','check-backdrop','check-invasion','check-emergency-drill','check-paws-off','check-giveaway','check-pool','check-ship-log',
 'check-lullaby','check-maze','check-pinball','check-treasure','check-mudwater',
 // Ship features and walk rules that build only what they test.
 // The boarding sheet, the ship's metadata read in turns, and the atrium cube copy (first-minute work, 2026-12).
 'check-boarding-pass','check-prepared-metadata','check-atrium-cube-copy','check-boarding-pictures',
 'check-boarding-refits','check-passage-places','check-phone-planting',
 'check-arena-print','check-garden-ledges','check-theatre-print','check-toybox-stitch','check-favourites','check-reclaim',
 'check-walk-performance','check-quad-facing','check-otherside','phase4-room-floor-fixture','check-kitten-supports-v2','check-cat-tree','check-cat-tree-landings',
 'check-nose-park','check-keel-club','check-clubhouse-access-v2','check-public-area','check-joins','check-unstuck','check-release-v2','check-sign-render-v2','check-lobby-tile-v2','check-halloween-v2',
 'check-crew-gallery-v2','check-build-cache-v2','check-privacy-classes-v2','check-export-metadata-v2','check-atrium-proxy-fade','check-atrium-rooms',
 // The ownership list's fingerprints (src/plan/ownership.json): a change that skips check-anchors --write stops this
 // deploy instead of the next build and the nightly (leo-threejs #579, 2026-11-14).
 'check-anchors',
 // Every check is in a set or named in scripts/checks-by-hand.json with its reason: a new check no set runs stops this
 // deploy while its author still has it open, not a builder weeks later (hand run finding 5, 2026-12-01).
 'check-check-sets',
];
// check-quick-v2's jobs: [name, args].
export const quickJobs=()=>[...QUICK.map(s=>[s,['scripts/'+s+'.mjs']]),['atrium rays',['scripts/run-v2.mjs','quick']]];

// ---- check-plan's converted-hull gates: scripts/check-plan.mjs ----
// check-plan starts these after its plan rules, with runJobs(planGateJobs(),…) inside if(planGatesRun()){…}: with
// LEO_LAYOUT=2 and without --plan-only. check-check-sets holds check-plan to that and follows these jobs.
export const PLAN_GATES=[
 ['scripts/check-skin-clip-adaptive-v2.mjs'],['scripts/check-ceiling-coverage-v2.mjs'],
 ['scripts/check-room-slab-voids-fixture-v2.mjs'],['scripts/check-raw-skin-source-fixture-v2.mjs'],
 ['scripts/check-raw-skin-source-v2.mjs'],['scripts/check-finished-skin-authority-v2.mjs'],
 ['scripts/check-hull-invariants-v2.mjs'],['scripts/check-envelope-contact-v2.mjs'],
 ['scripts/check-envelope-transport-v2.mjs'],['scripts/check-v2-solid-slabs.mjs'],
 ['scripts/check-coplanar-volume-v2.mjs'],['scripts/check-ground-v2.mjs'],['scripts/check-v2-export-topology.mjs'],
 ['scripts/check-exterior-compression-v2.mjs'],['scripts/check-room-mitres-v2.mjs'],
 ['scripts/check-cut-boundary-v2.mjs'],['scripts/check-room-core-query-v2.mjs'],['scripts/check-arena-inlay-v2.mjs'],
 ['scripts/check-bay-access-v2.mjs'],['scripts/run-v2.mjs','prepared-registry-fixture'],
 ['scripts/run-v2.mjs','slab-bake-fixture'],['scripts/run-v2.mjs','facade-check'],
 ['scripts/check-phone-envelopes-v2.mjs'],['scripts/check-phone-skin-shading-v2.mjs'],
 ['scripts/run-v2.mjs','envelope-check'],['scripts/check-lower-lining-returns-v2.mjs'],
 ['scripts/check-void-guards-v2.mjs'],['scripts/check-boarding-guards-v2.mjs'],['scripts/check-guard-support-v2.mjs'],
 ['scripts/check-guard-support-audit-v2.mjs'],['scripts/check-room-guard-support-v2.mjs'],
 ['scripts/check-skin-clearance-fixtures-v2.mjs'],['scripts/check-skin-clearance-reuse-v2.mjs'],
 ['scripts/check-skin-clearance-v2.mjs'],['scripts/check-prepared-codec-v2.mjs'],
 ['scripts/check-prepared-walk-v2.mjs'],['scripts/check-prepared-transport-v2.mjs'],
 ['scripts/check-prepared-finishes-fixture-v2.mjs'],['scripts/check-collision-visibility-v2.mjs']];
// envelope-check imports check-prepared-walk-v2 and fills the prepared proof cache (prepared-walk-identity,
// prepared-guard-support, room-slab-voids, prepared-finish-geometry, …); room-guard-support and prepared-walk reuse that
// cache and room-guard-support rewrites room-guard-support.json after it, so they follow it in that order. No other gate
// reads what another writes. The heavy ones load the prepared world or several full GLBs.
const PLAN_HEAVY=new Set(['run-v2.mjs envelope-check','run-v2.mjs facade-check','check-phone-envelopes-v2.mjs','check-skin-clearance-v2.mjs']);
const PLAN_AFTER={'check-room-guard-support-v2.mjs':'run-v2.mjs envelope-check','check-prepared-walk-v2.mjs':'check-room-guard-support-v2.mjs'};
// args: check-plan's own arguments.
export const planGatesRun=(args=process.argv.slice(2),env=process.env)=>env.LEO_LAYOUT==='2'&&!args.includes('--plan-only');
export const planGateJobs=()=>PLAN_GATES.map(args=>{const name=args.map(x=>x.replace('scripts/','')).join(' ');
 return {name,args:['--max-old-space-size=11000',...args],kind:PLAN_HEAVY.has(name)?'heavy':'light',after:PLAN_AFTER[name]};});

// ---- run by another script of a set ----
// A check a set runs by calling the one function its own entry point runs: check → [the script that calls it, the
// function]. check-check-sets counts it only while that script runs and, in its code, imports the function from the
// check and calls it.
export const CALLED={'check-public-skins-v2':['v2-check.mjs','checkPublicSkins']};

// ---- wrappers ----
// Checks in scripts/checks-by-hand.json that only start other checks: check-public (under v2, the only layout deployed,
// it imports check-public-v2) and check-selected-interiors (it starts five checks). check-check-sets fails unless every
// check one of them starts is run by a set.
export const WRAPPERS=['check-public','check-selected-interiors'];
