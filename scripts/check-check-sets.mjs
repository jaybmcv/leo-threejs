// Every scripts/check-*.mjs is run by a check set, or is named in scripts/checks-by-hand.json with the reason it isn't
// (hand run finding 5, 2026-12-01). A check no set runs goes stale on main unseen: check-hydro-portal failed for 8 days
// before it stopped a build whose brief listed it (report 466), and the build was blamed for main's breakage.
// The sets: the nightly's check-all and a fast deploy's quick checks (what they list, and what those run or import),
// the walk check, and the deploy's and builders' own check steps (ROOTS). A check only imported for a function, whose
// own checks run only when it is the entry point, isn't covered by the import. It fails on a check in no set and not
// listed, on a listed check that isn't there, and on a listed check a set already runs.
//   node scripts/check-check-sets.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const S='scripts',LIST='scripts/checks-by-hand.json';
const ROOTS=['check-all.mjs','check-quick-v2.mjs','check-walk.mjs','check-fast-release-v2.mjs','check-fast-browser-v2.mjs','check-anchors.mjs'];
// With fewer names than these read from them, the sets can't be told: the check fails rather than pass on nothing.
const LISTS={'check-all.mjs':50,'check-quick-v2.mjs':20};
// Source without comments, roughly: stripping too much only loses a reference, which leaves a check uncovered.
const codeOf=t=>String(t??'').replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"`\\])\/\/[^\n]*/g,'$1');
const DYNAMIC=/['"`]scripts\/[\w.-]*['"`]\s*\+|`scripts\/[\w.-]*\$\{/;
const ENTRY=/process\.argv\[1\]|import\.meta\.main\b/;
// A list of two or more file paths and nothing else (sources to hash, say): never a command.
const FILE_LIST=/\[\s*(?:['"`][\w.-]*\/[\w./-]*['"`]\s*,\s*)+['"`][\w.-]*\/[\w./-]*['"`]\s*,?\s*\]/g;
const HASHING=/readFile|createHash|\bsha\w*\(|\bhash\w*\(/;
// loads: what a script imports from scripts/; runs: scripts it starts (a scripts/x.mjs named whole, outside a list of
// file paths and off a line that reads or hashes files; scripts/run-v2.mjs's task and runV2(task); and, in a file that
// makes script paths from names, the check names it lists).
function runsOf(text,has){
 const t=codeOf(text),loads=new Set(),runs=new Set();
 for(const m of t.matchAll(/\b(?:from|import)\s*\(?\s*['"`]\.\/([\w.-]+\.m?js)['"`]/g))loads.add(m[1]);
 const lists=[...t.matchAll(FILE_LIST)].map(m=>[m.index,m.index+m[0].length]);
 for(const m of t.matchAll(/['"`]scripts\/([\w.-]+\.m?js)['"`]/g)){const i=m.index;
  if(lists.some(([a,b])=>i>a&&i<b))continue;
  if(HASHING.test(t.slice(t.lastIndexOf('\n',i)+1,(t.indexOf('\n',i)+1||t.length+1)-1)))continue;
  runs.add(m[1]);}
 for(const m of t.matchAll(/['"`]scripts\/run-v2\.mjs['"`]\s*,\s*['"`]([\w-]+)['"`]|\brunV2\(\s*['"`]([\w-]+)['"`]/g))runs.add(`v2-${m[1]||m[2]}.mjs`);
 if(DYNAMIC.test(t))for(const m of t.matchAll(/['"`](check-[\w.-]+?)(?:\.mjs)?['"`]/g))runs.add(m[1]+'.mjs');
 return {loads:[...loads].filter(has),runs:[...runs].filter(has)};
}
// The checks the sets run, from ROOTS: a script started runs whole; one only imported runs whole unless its own work
// waits to be the entry point, and then only its imports run.
function coveredBy(read,has,roots=ROOTS){
 const covered=new Set(),ran=new Set(),loaded=new Set(),todo=roots.map(f=>({f,run:true}));
 while(todo.length){const {f,run}=todo.pop();if(!has(f))continue;
  if(run){if(ran.has(f))continue;ran.add(f);}else{if(ran.has(f)||loaded.has(f))continue;loaded.add(f);}
  const t=read(f),whole=run||!ENTRY.test(codeOf(t)),e=runsOf(t,has);
  if(whole)covered.add(f);
  for(const x of e.loads)todo.push({f:x,run:false});
  if(whole)for(const x of e.runs)todo.push({f:x,run:true});
 }
 return covered;
}

// The rules on small cases first, so a change to them shows here.
{const t={'r.mjs':"import './a.mjs';import {x} from './g.mjs';const L=['check-b'];L.map(n=>'scripts/'+n+'.mjs');spawn(n,['scripts/c.mjs','--x']);\n// 'scripts/d.mjs'\nconst h=sha(['scripts/e.mjs','scripts/f.mjs'].map(f=>readFileSync(f)));\nconst files=[\n 'scripts/h.mjs',\n 'src/x.js'\n];\nawait runV2('t');",
  'a.mjs':'','check-b.mjs':'','c.mjs':'','d.mjs':'','e.mjs':'','f.mjs':'','h.mjs':'','v2-t.mjs':'','g.mjs':"import './i.mjs';if(process.argv[1]===x)spawn(n,['scripts/j.mjs']);",'i.mjs':'','j.mjs':''};
 const c=coveredBy(f=>t[f],f=>f in t,['r.mjs']);
 assert.deepEqual([...c].sort(),['a.mjs','c.mjs','check-b.mjs','i.mjs','r.mjs','v2-t.mjs'],'the coverage rules');}

const names=new Set(fs.readdirSync(S).filter(f=>/\.m?js$/.test(f)));
const cache=new Map(),read=f=>{if(!cache.has(f))cache.set(f,(()=>{try{return fs.readFileSync(path.join(S,f),'utf8');}catch{return '';}})());return cache.get(f);},has=f=>names.has(f);
for(const [f,min] of Object.entries(LISTS)){const n=runsOf(read(f),has).runs.filter(x=>x.startsWith('check-')).length;
 assert(n>=min,`scripts/${f} names ${n} checks (at least ${min} expected): the check sets can't be read`);}
const covered=coveredBy(read,has),byHand=JSON.parse(fs.readFileSync(LIST,'utf8'));
const checks=[...names].filter(f=>/^check-[\w.-]+\.mjs$/.test(f)).map(f=>f.slice(0,-4)).sort();
const unlisted=checks.filter(c=>!covered.has(c+'.mjs')&&!byHand[c]);
const gone=Object.keys(byHand).filter(c=>!names.has(c+'.mjs'));
const both=Object.keys(byHand).filter(c=>covered.has(c+'.mjs'));
const empty=Object.entries(byHand).filter(([,why])=>typeof why!=='string'||why.trim().length<10).map(([c])=>c);
assert.deepEqual(unlisted,[],`These checks are in no check set: add each to scripts/check-all.mjs (or, if it needs no ship and takes seconds, scripts/check-quick-v2.mjs), or name it in ${LIST} with why it can't run there: ${unlisted.join(', ')}`);
assert.deepEqual(gone,[],`${LIST} names checks that aren't in scripts/: ${gone.join(', ')}`);
assert.deepEqual(both,[],`${LIST} names checks a check set already runs; take them off the list: ${both.join(', ')}`);
assert.deepEqual(empty,[],`${LIST} gives no reason for: ${empty.join(', ')}`);
console.log(`PASS check sets: ${checks.length-Object.keys(byHand).length} of ${checks.length} checks run by a set; ${Object.keys(byHand).length} named in ${LIST} with a reason`);
