import {layoutVersion as selectedLayout} from './layout-selector.mjs';
if(selectedLayout===1)(await import('./run-legacy.mjs')).runLegacy("scripts/check-all.mjs",process.argv.slice(2));
import {v2 as useV2} from './layout-selector.mjs';
import fs from 'node:fs/promises';
import {runJobs} from './check-scheduler.mjs';
import {nightlyJobs} from './check-sets.mjs';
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

// The jobs are built in scripts/check-sets.mjs, which scripts/check-check-sets.mjs reads too: a check is in a set there,
// or in scripts/checks-by-hand.json with its reason.
const jobs=nightlyJobs(useV2);

const {results,minFreeGB}=await runJobs(jobs,{previous,record});
await writing;
const failed=[...results].filter(([,r])=>r.code!==0).map(([name,r])=>name+(r.code===-2?' (not run: what it needs failed)':''));
console.log(`[timing] full checks: ${results.size} checks in ${((performance.now()-started)/1000).toFixed(1)} s, ${failed.length} failed; lowest free memory ${minFreeGB.toFixed(1)} GB`);
if(failed.length){console.log('Failed: '+failed.join(', '));process.exit(1);}
process.exit(0);
