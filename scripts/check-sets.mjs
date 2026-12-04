// The check sets, as data: the jobs the nightly's check-all (nightlyJobs) and a fast deploy's quick checks (quickJobs)
// run, built here so that scripts/check-check-sets.mjs reads the very jobs the runners start. Importing it runs nothing.
// A check goes in a set here, or in scripts/checks-by-hand.json with the reason it can't (check-check-sets fails
// otherwise).

// ---- the nightly: scripts/check-all.mjs ----
// Retired by Jay, 2026-11-02: the v1 rollback proofs, switchover hash pins, frozen layout inputs, ownership
// signatures, startup and draw-call baselines, and the download and phone-hull limits. The scripts remain to run by hand.
// heavy: loads the full ship or the prepared world; browser: drives Chrome.
export const HEAVY=new Set(['check-exterior-v2','check-phase4-prototypes','check-phase6-v2','check-goto-v2','check-plan']);
export const BROWSER=new Set(['check-ship-log-remap-browser-v2','check-viewer-suite-v2','check-release-v2']);
export const AFTER={'check-ship-log-remap-browser-v2':'check-ship-log-remap-v2','v2 check':'check-plan'};
export const V2_CHECKS=['check-walk-performance','check-otherside','launch-b-normalization-fixture','check-visual-preview-v2','check-retirement-transport-v2',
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
export const GAMES=['check-hub','check-backdrop','check-invasion','check-emergency-drill','check-mct-repair','check-paws-off','check-giveaway','check-pool','check-ship-log','check-walk-start','check-public-area','check-joins','check-unstuck','check-fur',
 'check-lullaby','check-maze','check-pinball','check-treasure','check-mudwater','check-plaque-atlas','check-rig-pace','check-merged-skin','check-solved-pose','check-figure-matrices','check-bone-walk','check-visitor-bones','check-own-walker-merge','check-crowd-draw','check-floor-shadows','check-rig-budget','check-crowd-count','check-crowd-motion','check-captain-says-rules','check-share-materials','check-feature-batches','check-menu-sheets','check-prepared-static-matrices','check-fog-cull','check-cabin-batches','check-draw-runs','check-gate-check','check-call-lights','check-owner-proof','check-owner-proof-fuzz','check-owner-hiding','check-owner-bake-scene','check-owner-carry','check-desk-piece','check-pixel-switches','check-depth-choice','check-inspector-loading','check-style-lab-shading'];
// The checks no set ran until 2026-12-01 (hand run finding 5: check-hydro-portal failed on main for 8 days before it
// stopped a build that listed it). Each reads the source and the ship's layout and writes only its own scratch: under
// .qa/, the system's temp folder, or an output/ folder of its own that nothing else reads (check-atmosphere's
// output/issue-174, check-paintball's output/paintball-check-*). None starts a server or a browser.
export const UNLISTED_UNTIL_2026_12=[
 'check-arcade','check-arrival-canvas-export-v2','check-arrival-design','check-arrival-tour','check-atmosphere',
 'check-atrium-daylight','check-atrium-draw-distance','check-atrium-geometry-pack','check-atrium-geometry-quality',
 'check-atrium-geometry-runtime','check-atrium-height-visibility','check-atrium-pvs','check-atrium-quality',
 'check-atrium-sight','check-atrium-time','check-ball-bounce','check-blossom-walk','check-carry','check-cat-tree-island',
 'check-contact-shade','check-corner-shade','check-crouch-camera','check-darts','check-detail-levels','check-detail-lod',
 'check-flowing-ribs','check-frog','check-gaming-lounge','check-gaming-lounge-stations-v2','check-gaming-refreshments',
 'check-green-room-v2','check-hydro-nip-wayfinding','check-hydro-portal','check-jaguar-gate','check-layered-conservatory',
 'check-lever-panel','check-lift-casing','check-lounge-art-v2','check-lounge-atrium-mood','check-lounge-carpet-v2',
 'check-lounge-dome-v2','check-lounge-prepared-lights-v2','check-lounge-runtime-templates','check-mct-bay-v2',
 'check-mission-timer','check-paintball','check-paintball-legacy','check-quantum-knitter','check-reflection-terraces','check-shader-warmup',
 'check-stage-concert-v2','check-stage-dj-v2','check-terpene-bar-v2','check-transporter-doors-v2','check-visibility-codes',
 'check-voyager-lawn','check-walk-bindings','check-wardrobe','check-waterfall-placement-v2','check-winter-rink-v2',
 'check-zen-garden'];
// What a job needs beyond its script. The terrace and rib checks test the built atrium only when given the layout (as
// check-selected-interiors gives it).
export const ARGS={'check-reflection-terraces':['--layout=output/leo-interior-v02/layout.json'],'check-flowing-ribs':['--layout=output/leo-interior-v02/layout.json']};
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
  ...[...GAMES,...UNLISTED_UNTIL_2026_12].map(name=>({name,args:['scripts/'+name+'.mjs',...(ARGS[name]||[])]})),
 ].map(j=>({kind:kind(j.name),...j,after:AFTER[j.name]}));
}

// ---- a fast deploy: scripts/check-quick-v2.mjs ----
export const QUICK=[
 // The games' and features' own rules.
 'check-hub','check-backdrop','check-invasion','check-emergency-drill','check-paws-off','check-giveaway','check-pool','check-ship-log',
 'check-lullaby','check-maze','check-pinball','check-treasure','check-mudwater',
 // Ship features and walk rules that build only what they test.
 'check-walk-performance','check-quad-facing','check-otherside','phase4-room-floor-fixture','check-kitten-supports-v2','check-cat-tree','check-cat-tree-landings',
 'check-nose-park','check-keel-club','check-clubhouse-access-v2','check-public-area','check-joins','check-unstuck','check-release-v2','check-sign-render-v2','check-lobby-tile-v2','check-halloween-v2',
 'check-crew-gallery-v2','check-build-cache-v2','check-privacy-classes-v2','check-export-metadata-v2','check-atrium-proxy-fade','check-atrium-rooms',
 // What a fast deploy's owner bake carry keeps (scripts/walk-owner-carry.mjs), which runs in the same deploy.
 'check-owner-carry',
 // The ownership list's fingerprints (src/plan/ownership.json): a change that skips check-anchors --write stops this
 // deploy instead of the next build and the nightly (leo-threejs #579, 2026-11-14).
 'check-anchors',
 // Every check is in a set or named in scripts/checks-by-hand.json with its reason: a new check no set runs stops this
 // deploy while its author still has it open, not a builder weeks later (hand run finding 5, 2026-12-01).
 'check-check-sets',
];
// check-quick-v2's jobs: [name, args].
export const quickJobs=()=>[...QUICK.map(s=>[s,['scripts/'+s+'.mjs']]),['atrium rays',['scripts/run-v2.mjs','quick']]];

// ---- run by another script of a set ----
// Checks a set runs through a script of its own rather than by name: check → [that script, how]. check-check-sets
// counts one as run only while that script is run by a set and still names it.
export const INDIRECT={
 'check-skin-clip-adaptive-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-ceiling-coverage-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-room-slab-voids-fixture-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-raw-skin-source-fixture-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-raw-skin-source-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-finished-skin-authority-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-hull-invariants-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-envelope-contact-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-envelope-transport-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-v2-solid-slabs':['check-plan.mjs','one of the GATES it starts'],
 'check-coplanar-volume-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-ground-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-v2-export-topology':['check-plan.mjs','one of the GATES it starts'],
 'check-exterior-compression-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-room-mitres-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-cut-boundary-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-room-core-query-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-arena-inlay-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-bay-access-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-phone-envelopes-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-phone-skin-shading-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-lower-lining-returns-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-void-guards-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-boarding-guards-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-guard-support-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-guard-support-audit-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-room-guard-support-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-skin-clearance-fixtures-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-skin-clearance-reuse-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-skin-clearance-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-prepared-codec-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-prepared-walk-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-prepared-transport-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-prepared-finishes-fixture-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-collision-visibility-v2':['check-plan.mjs','one of the GATES it starts'],
 'check-public-v2':['check-release-v2.mjs','started by it, with LEO_PUBLIC_DIR=dist-v2'],
 'check-release-browser-v2':['check-release-v2.mjs','started by it, with LEO_PUBLIC_DIR=dist-v2'],
 'check-public-skins-v2':['v2-check.mjs','calls checkPublicSkins(), which is all its own entry point runs']};
