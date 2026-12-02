// The fast lane reuses a ship only when neither its geometry fingerprint (fast-dependencies-v2.mjs) nor the whole
// build's own steps (fast-build-steps-v2.mjs) changed since it was built (fast-state-v2.mjs classifyFastChange).
// 1. A baseline captured before the steps were recorded is taken as it is; one whose steps moved is not.
// 2. Every script the whole build's step runners load or start is in one of the two identities, or named below as one
//    that doesn't make the ship. A new step that is in neither fails here, before a fast lane can skip it.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {geometryDependencies} from './fast-dependencies-v2.mjs';
import {buildStepIdentity,buildStepRoots,stepsMoved} from './fast-build-steps-v2.mjs';

process.env.LEO_LAYOUT='2';
const now=await buildStepIdentity();
assert.deepEqual(stepsMoved(undefined,now),[],'A baseline from before the record is taken as it is');
assert.deepEqual(stepsMoved(now,now),[],'Unchanged steps');
const moved={...now.files,'scripts/encode-prepared-walk-v2.mjs':'0'.repeat(64)};
assert.deepEqual(stepsMoved({files:moved},now),['scripts/encode-prepared-walk-v2.mjs'],'A changed step');
const gone={...now.files};delete gone['scripts/prepared-vertex-pool.mjs'];
assert.deepEqual(stepsMoved({files:gone},now),['scripts/prepared-vertex-pool.mjs'],'A step the baseline did not have');
for(const f of ['scripts/build-v2.mjs','scripts/normalize-exterior-before-rooms-v2.mjs','scripts/encode-prepared-walk-v2.mjs','scripts/prepared-pictures.mjs','scripts/v2-plugin.mjs'])
 assert.ok(f in now.files,f+' is a recorded step');

// What the step runners reference, by import or by path, and what covers each.
const covered=new Set([...await geometryDependencies(),...Object.keys(now.files)]);
// Not the ship: the baseline capture and the classifier themselves, stage timing, and the v1 rollback runner.
const NOT_SHIP=new Set(['scripts/fast-state-v2.mjs','scripts/fast-timing.mjs','scripts/run-legacy.mjs']);
// The prepared-walk builder's own helpers are not yet in either identity: whether each changes the prepared walk is an
// open question (fast-build-steps-v2.mjs hashes build-prepared-walk-v2.mjs by itself). Listed, so a new one shows here.
const AUTHORING=new Set(['scripts/authoring-cache-transport-v2.mjs','scripts/authoring-metadata-v2.mjs','scripts/authoring-observer-v2.mjs',
 'scripts/authoring-skin-proof-v2.mjs','scripts/chrome-setup.mjs','scripts/retirement-pool-v2.mjs','scripts/v2-cosmo.mjs','scripts/v2-public-export.mjs','scripts/walk-page.mjs']);
const refs=new Map();
for(const f of buildStepRoots()){
 const src=await fs.readFile(f,'utf8');
 for(const x of src.matchAll(/import\(\s*['"]\.\/([\w.-]+\.mjs)['"]\s*\)/g))refs.set('scripts/'+x[1],f);
 for(const x of src.matchAll(/from\s*['"]\.\/([\w.-]+\.mjs)['"]/g))refs.set('scripts/'+x[1],f);
 for(const x of src.matchAll(/['"`](scripts\/[\w.-]+\.mjs)['"`]/g))refs.set(x[1],f);
}
const missing=[...refs].filter(([r])=>!covered.has(r)&&!NOT_SHIP.has(r)&&!AUTHORING.has(r)).map(([r,by])=>`${r} (from ${by})`);
assert.deepEqual(missing,[],'Whole-build steps outside both identities: '+missing.join(', '));
console.log(JSON.stringify({status:'PASS',steps:Object.keys(now.files).length,hash:now.hash.slice(0,12),referenced:refs.size}));
