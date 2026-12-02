// Every scripts/check-*.mjs is run by a check set, or is named in scripts/checks-by-hand.json with the reason it isn't
// (hand run finding 5, 2026-12-01). A check no set runs goes stale on main unseen: check-hydro-portal failed for 8 days
// before it stopped a build whose brief listed it (report 466), and the build was blamed for main's breakage.
// What runs, read from the jobs the runners themselves start (scripts/check-sets.mjs: nightlyJobs for check-all,
// quickJobs for the fast deploy's quick checks), the scripts the deploy and the builders run themselves (FIXED), and
// what those run in turn: what they import (its top level runs; a script whose own checks wait to be the entry point
// runs only its imports then), and, when a script runs whole, its dynamic imports and runV2(task) calls. A check that
// another script runs some other way (a list of gates it spawns, an exported check it calls) counts only through
// INDIRECT in check-sets.mjs, and only while that script is run and still names it. Nothing is counted from a mention.
// It fails on a check in no set and not listed, on a job or a listed check whose script isn't there, on an INDIRECT
// entry that no longer holds, and on a listed check a set runs.
//   node scripts/check-check-sets.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {nightlyJobs,quickJobs,INDIRECT} from './check-sets.mjs';

const S='scripts',LIST='scripts/checks-by-hand.json';
// Run by the deploy and the builders themselves, besides the two sets (automation/leo-local-pipeline.mjs and the
// builders' standing checks in the feedback kit): the runners, the walk check, the release, browser and ownership
// checks, the builds and the bakes.
const FIXED=['check-all.mjs','check-quick-v2.mjs','check-walk.mjs','check-fast-release-v2.mjs','check-fast-browser-v2.mjs','check-anchors.mjs',
 'build-all.mjs','build-public.mjs','build-fast-v2.mjs','walk-atrium-pvs.mjs','walk-owner-bake.mjs','walk-owner-carry.mjs'];
const codeOf=t=>String(t??'').replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"`\\])\/\/[^\n]*/g,'$1');
const ENTRY=/process\.argv\[1\]|import\.meta\.main\b/;
// The scripts a job's arguments start: its script, and scripts/run-v2.mjs's task (scripts/v2-<task>.mjs).
const scriptsOf=args=>{for(let i=0;i<args.length;i++){const m=/^scripts\/([\w.-]+\.m?js)$/.exec(args[i]);if(!m)continue;
 return m[1]==='run-v2.mjs'&&args[i+1]&&!args[i+1].startsWith('-')?[m[1],`v2-${args[i+1]}.mjs`]:[m[1]];}return [];};
const edges=text=>{const t=codeOf(text);return {
 imports:[...t.matchAll(/\bimport\s*(?:[\w$*{}\s,]+?\s*from\s*)?['"`]\.\/([\w.-]+\.m?js)['"`]/g)].map(m=>m[1]),
 dynamic:[...t.matchAll(/\bimport\s*\(\s*['"`]\.\/([\w.-]+\.m?js)['"`]\s*\)/g)].map(m=>m[1]),
 tasks:[...t.matchAll(/\brunV2\(\s*['"`]([\w-]+)['"`]\s*\)/g)].map(m=>`v2-${m[1]}.mjs`)};};
// covered: the scripts that run whole. problems: what doesn't hold.
function coverage({jobs,fixed,indirect,read,has}){
 const problems=[],covered=new Set(),whole=new Set(),loaded=new Set(),todo=[];
 for(const j of jobs){const s=scriptsOf(j.args);if(!s.length)problems.push(`the job "${j.name}" starts no script of scripts/`);
  for(const f of s)if(has(f))todo.push({f,run:true});else problems.push(`the job "${j.name}" runs scripts/${f}, which isn't there`);}
 for(const f of fixed)if(has(f))todo.push({f,run:true});else problems.push(`the deploy runs scripts/${f}, which isn't there`);
 const drain=()=>{while(todo.length){const {f,run}=todo.pop();
  if(run){if(whole.has(f))continue;whole.add(f);}else{if(whole.has(f)||loaded.has(f))continue;loaded.add(f);}
  const t=read(f),e=edges(t),all=run||!ENTRY.test(codeOf(t));
  if(all)covered.add(f);
  for(const x of e.imports)if(has(x))todo.push({f:x,run:false});
  if(all){for(const x of e.dynamic)if(has(x))todo.push({f:x,run:false});for(const x of e.tasks)if(has(x))todo.push({f:x,run:true});}}};
 drain();
 let pending=Object.entries(indirect);
 for(let more=true;more;){more=false;
  pending=pending.filter(([c,[w,how]])=>{const f=c+'.mjs';
   if(!has(f)){problems.push(`INDIRECT names ${c}, which isn't in scripts/`);return false;}
   if(!has(w)){problems.push(`INDIRECT says scripts/${w} runs ${c}, but it isn't there`);return false;}
   if(!covered.has(w))return true;
   if(!codeOf(read(w)).includes(f)){problems.push(`scripts/${w} no longer names ${f}, though INDIRECT says it runs it (${how})`);return false;}
   todo.push({f,run:true});drain();more=true;return false;});}
 for(const [c,[w]] of pending)problems.push(`INDIRECT says scripts/${w} runs ${c}, but no set runs scripts/${w}`);
 return {covered,problems};
}

// The rules on small cases first, so a change to them shows here.
{const t={'r.mjs':"import './a.mjs';import{y}from'./a2.mjs';import {x} from './g.mjs';await runV2('t');\n// import './d.mjs'\nconst h=sha(['scripts/e.mjs','scripts/f.mjs'].map(f=>readFileSync(f)));spawn(n,['scripts/k.mjs']);",
  'a.mjs':'','a2.mjs':'','d.mjs':'','e.mjs':'','f.mjs':'','k.mjs':'','v2-t.mjs':'','g.mjs':"import './i.mjs';if(process.argv[1]===x){await import('./j.mjs');}",'i.mjs':'','j.mjs':'',
  'w.mjs':"const GATES=[['scripts/check-gate.mjs']];",'check-gate.mjs':'','check-quiet.mjs':''};
 const read=f=>t[f],has=f=>f in t,cov=(jobs,indirect={})=>coverage({jobs,fixed:[],indirect,read,has});
 const c=cov([{name:'r',args:['scripts/r.mjs']}]);
 assert.deepEqual([...c.covered].sort(),['a.mjs','a2.mjs','i.mjs','r.mjs','v2-t.mjs'],'imports and runV2 run; a comment, a hashed list, a spawn, an entry-only check and its dynamic import do not');
 assert.deepEqual(c.problems,[]);
 // Only what a job starts: a list no job uses runs nothing.
 assert.equal(cov([]).covered.size,0);
 assert.match(cov([{name:'gone',args:['scripts/gone.mjs']}]).problems[0],/runs scripts\/gone\.mjs, which isn't there/);
 // Run by another script: only through INDIRECT, only while that script runs and names it.
 assert.ok(cov([{name:'w',args:['scripts/w.mjs']}],{'check-gate':['w.mjs','one of its gates']}).covered.has('check-gate.mjs'));
 assert.ok(!cov([{name:'w',args:['scripts/w.mjs']}]).covered.has('check-gate.mjs'));
 assert.match(cov([{name:'w',args:['scripts/w.mjs']}],{'check-quiet':['w.mjs','x']}).problems[0],/no longer names check-quiet\.mjs/);
 assert.match(cov([],{'check-gate':['w.mjs','x']}).problems[0],/no set runs scripts\/w\.mjs/);}

const names=new Set(fs.readdirSync(S).filter(f=>/\.m?js$/.test(f)));
const read=f=>{try{return fs.readFileSync(path.join(S,f),'utf8');}catch{return '';}},has=f=>names.has(f);
// The runners build their jobs from check-sets.mjs, so these are the jobs they start.
assert.match(read('check-all.mjs'),/\bnightlyJobs\(useV2\)/,'scripts/check-all.mjs no longer builds its jobs with nightlyJobs');
assert.match(read('check-quick-v2.mjs'),/\bquickJobs\(\)/,'scripts/check-quick-v2.mjs no longer builds its jobs with quickJobs');
const jobs=[...nightlyJobs(true),...quickJobs().map(([name,args])=>({name,args}))];
const {covered,problems}=coverage({jobs,fixed:FIXED,indirect:INDIRECT,read,has});
assert.deepEqual(problems,[],problems.join('\n'));
const byHand=JSON.parse(fs.readFileSync(LIST,'utf8'));
const checks=[...names].filter(f=>/^check-[\w.-]+\.mjs$/.test(f)).map(f=>f.slice(0,-4)).sort();
const unlisted=checks.filter(c=>!covered.has(c+'.mjs')&&!(c in byHand));
const notChecks=Object.keys(byHand).filter(c=>!checks.includes(c));
const both=Object.keys(byHand).filter(c=>covered.has(c+'.mjs'));
const blank=Object.entries(byHand).filter(([,why])=>typeof why!=='string'||!why.trim()).map(([c])=>c);
assert.deepEqual(unlisted,[],`These checks are in no check set: add each to a set in scripts/check-sets.mjs (UNLISTED_UNTIL_2026_12 or GAMES for the nightly, QUICK for a fast deploy, INDIRECT if another script of a set runs it), or name it in ${LIST} with why it can't run there: ${unlisted.join(', ')}`);
assert.deepEqual(notChecks,[],`${LIST} names what isn't a scripts/check-*.mjs: ${notChecks.join(', ')}`);
assert.deepEqual(both,[],`${LIST} names checks a check set already runs; take them off the list: ${both.join(', ')}`);
assert.deepEqual(blank,[],`${LIST} gives no reason for: ${blank.join(', ')}`);
const run=checks.filter(c=>covered.has(c+'.mjs')).length;
console.log(`PASS check sets: ${run} of ${checks.length} checks run by a set; ${Object.keys(byHand).length} named in ${LIST} with a reason`);
