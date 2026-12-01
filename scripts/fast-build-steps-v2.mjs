// The whole build's own steps, beside the geometry fingerprint (fast-dependencies-v2.mjs geometryIdentity). The whole
// build (build-all.mjs, build-v2.mjs) runs more than the producers that fingerprint traces: the stage runner and the
// producer bundler, exterior normalisation, the skin source proof, prepared authoring and the prepared walk's encoders.
// A change to one of them changes the ship while the geometry fingerprint stays the same, so a fast lane that reuses a
// ship by that fingerprint alone keeps the old one (2026-11-24: lossless WebP pictures, prepared-pictures.mjs, reached
// desktop only with the next whole build). captureFastBaseline records this identity with the baseline, and
// classifyFastChange sends a change to it to the whole build (fast-state-v2.mjs).
// Kept apart from the geometry fingerprint, and in a module no producer imports, so that adding it changes no ship's
// fingerprint: a baseline captured before it has no record of its steps and is taken as it is, until its next whole
// build records one. check-fast-build-steps.mjs fails when the whole build gains a step neither identity covers.
import fs from 'node:fs/promises';
import {producerDependencies,sha,sourceHash} from './fast-dependencies-v2.mjs';

// Traced with their imports: each reaches only a few files of its own.
const stepScripts=['scoped-stages-v2','run-v2','normalize-exterior-before-rooms-v2','raw-skin-source-proof-v2','prepared-authoring-lock-v2','encode-prepared-walk-v2'];
// Hashed by themselves: a trace of build-all.mjs or build-v2.mjs reaches the dressing preloads (fast-dressing-v2.mjs
// imports every preload by path, so esbuild would take the whole tree), and one of build-prepared-walk-v2.mjs reaches the
// authoring page, whose code the authoring page guard already answers for (fast-dressing-v2.mjs authoringPageGuard).
const stepFiles=['scripts/build-all.mjs','scripts/build-v2.mjs','scripts/build-prepared-walk-v2.mjs'];
export const buildStepRoots=()=>[...stepScripts.map(n=>'scripts/'+n+'.mjs'),...stepFiles];

export async function buildStepIdentity(){
 const list=[...new Set([...await producerDependencies(stepScripts.map(n=>'scripts/'+n+'.mjs')),...stepFiles])].sort();
 const files={};for(const f of list)files[f]=sourceHash(f,await fs.readFile(f));
 return {version:1,hash:sha(JSON.stringify(files)),files};
}

// The steps that changed between a baseline's record and now: none when the baseline has no record (captured before it).
export function stepsMoved(recorded,now){
 if(!recorded?.files)return [];
 return [...new Set([...Object.keys(recorded.files),...Object.keys(now.files)])].filter(f=>recorded.files[f]!==now.files[f]).sort();
}
