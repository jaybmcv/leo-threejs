// Every scripts/check-*.mjs is run by a check set, or is named in scripts/checks-by-hand.json with the reason it isn't
// (hand run finding 5, 2026-12-01). A check no set runs goes stale on main unseen: check-hydro-portal failed for 8 days
// before it stopped a build whose brief listed it (report 466), and the build was blamed for main's breakage.
// What runs is followed as processes, from those the deploy and the builders start themselves (FIXED):
//  - a runner (RUNNERS) is run with scripts/dispatch-recorder.mjs, which writes down every process it starts and starts
//    none: those are its jobs. check-all and the quick checks must start their sets' jobs exactly (nightlyJobs,
//    quickJobs in scripts/check-sets.mjs), so a runner that drops, filters or adds a job fails here;
//  - a job's node flags and script arguments are weighed: node --check runs nothing, check-plan --plan-only starts no
//    gates, and a flag or argument not known here (NODE_FLAGS, argumentOk) fails;
//  - check-plan's gates are check-sets' planGateJobs(), followed while check-plan starts them as check-sets says;
//  - in a script that runs, its imports and re-exports run; when it runs whole (a job's script, or one that doesn't wait
//    to be the entry point) so do its dynamic imports and runV2(task) calls (scripts/v2-<task>.mjs). Only code counts:
//    scripts are read as tokens, so a string, a comment, a regular expression or what if(false) skips runs nothing;
//  - a check another script calls counts only through CALLED in check-sets.mjs, while that script imports and calls it.
// It fails on a check in no set and not listed, on a job, import or v2 task whose file isn't there, on a runner that
// starts other jobs than its set's, on a wrapper (WRAPPERS) that starts a check no set runs, and on a listed check a set
// runs.
//   node scripts/check-check-sets.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import{nightlyJobs,quickJobs,planGateJobs,planGatesRun,CALLED,WRAPPERS}from'./check-sets.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),RECORDER=path.join(ROOT,'scripts','dispatch-recorder.mjs');
const LIST='scripts/checks-by-hand.json',PLAN='scripts/check-plan.mjs',SCRIPT=/^scripts\/.+\.[cm]?js$/,CHECK=/^scripts\/check-[^/]+\.mjs$/;
// Run by the deploy and the builders themselves (automation/leo-local-pipeline.mjs and the builders' standing checks in
// the feedback kit): the runners, the walk check, the release, browser and ownership checks, the builds and the bakes.
const FIXED=['check-all.mjs','check-quick-v2.mjs','check-walk.mjs','check-fast-release-v2.mjs','check-fast-browser-v2.mjs','check-anchors.mjs',
 'build-all.mjs','build-public.mjs','build-fast-v2.mjs','walk-atrium-pvs.mjs','walk-owner-bake.mjs','walk-owner-carry.mjs'];
// The scripts run with what they start written down, and the folder each runs in: check-all keeps its timing file
// (output/fast-deploy/full-check-timing.json) in its working folder, so it runs in an empty one; the others read source
// and write nothing.
const RUNNERS={'scripts/check-all.mjs':'empty','scripts/check-quick-v2.mjs':'repo','scripts/check-release-v2.mjs':'repo','scripts/check-selected-interiors.mjs':'repo'};
// Node's own flags a job may give: they change memory and messages, not what runs. node --check (-c) only parses the
// script, so its job runs no check. Any other flag (--import, -e, …) fails: what it runs can't be weighed here.
const NODE_FLAGS=[/^--max-old-space-size=\d+$/,/^--max-semi-space-size=\d+$/,/^--stack-size=\d+$/,/^--expose-gc$/,/^--enable-source-maps$/,/^--no-warnings$/];
// The arguments a job may give its script: the layout the terrace and rib checks read, check-plan's --plan-only (then it
// starts no gates), and a run-v2 task. Any other fails.
const argumentOk=(script,a,i)=>a==='--layout=output/leo-interior-v02/layout.json'||script===PLAN&&a==='--plan-only'||script==='scripts/run-v2.mjs'&&i===0&&/^[\w.-]+$/.test(a);

// ---- code as tokens ----
// JavaScript as tokens, comments dropped: {t,v,nl}, t being 'id' (a name or keyword), 'num', 'str' (a quoted string, or a
// template without ${…}; v is its text), 'tpl' (a piece of a template with ${…}, whose code comes as tokens between its
// pieces), 're' (a regular expression) or 'p' (punctuation); nl marks a line's first token. Throws on anything left open.
const NAME=/[\p{ID_Start}$_#][\p{ID_Continue}$\u200c\u200d]*/uy,NUMBER=/(?:0[xXoObB][\da-fA-F_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d+)?)n?/y,
 MARK=/\.\.\.|\?\?=|\?\.(?!\d)|&&=|\|\|=|\*\*=|===|!==|>>>=|>>>|<<=|>>=|=>|==|!=|<=|>=|&&|\|\||\?\?|\+\+|--|\*\*|<<|>>|[-+*/%&|^]=|\S/y,
 BEFORE_EXPRESSION=new Set(['return','typeof','instanceof','in','of','new','delete','void','throw','case','do','else','yield','await','extends']),
 CLOSES={')':'(',']':'[','}':'{'};
function lex(src){
 const out=[],open=[];let i=0,nl=true;
 const fail=why=>{throw new Error(`${why} (line ${src.slice(0,i).split('\n').length})`);};
 const push=(t,v,more)=>{out.push({t,v,nl,...more});nl=false;};
 const sticky=re=>{re.lastIndex=i;const m=re.exec(src);if(m)i=re.lastIndex;return m?.[0];};
 // Whether a / here starts a regular expression rather than dividing.
 const regexNext=()=>{const p=out.at(-1);if(!p)return true;if(p.t==='id')return BEFORE_EXPRESSION.has(p.v);
  if(p.t==='p')return p.v===')'?p.head:!(p.v===']'||p.v==='++'||p.v==='--');return p.t==='tpl'&&!p.end;};
 // A template's text from i up to its closing ` or its next ${.
 const template=()=>{let s='';for(;;){if(i>=src.length)fail('template left open');const c=src[i];
  if(c==='\\'){s+=src.slice(i,i+2);i+=2;}else if(c==='`'){i++;return {s,end:true};}else if(c==='$'&&src[i+1]==='{'){i+=2;return {s,end:false};}else{s+=c;i++;}}};
 if(src.startsWith('#!'))i=src.includes('\n')?src.indexOf('\n'):src.length;
 while(i<src.length){const c=src[i],d=src[i+1];
  if(c==='\n'){nl=true;i++;}
  else if(/\s/.test(c))i++;
  else if(c==='/'&&d==='/'){const e=src.indexOf('\n',i);i=e<0?src.length:e;}
  else if(c==='/'&&d==='*'){const e=src.indexOf('*/',i+2);if(e<0)fail('comment left open');if(src.slice(i,e).includes('\n'))nl=true;i=e+2;}
  else if(c==='"'||c==="'"){let s='';for(i++;;){const x=src[i];if(x===undefined||x==='\n')fail('string left open');
    if(x==='\\'){const y=src[i+1];if(y!=='\r'&&y!=='\n')s+=y;i+=y==='\r'&&src[i+2]==='\n'?3:2;}else{i++;if(x===c)break;s+=x;}}
   push('str',s);}
  else if(c==='`'){i++;const p=template();if(p.end)push('str',p.s);else{push('tpl',p.s,{end:false});open.push('${');}}
  else if(c==='}'&&open.at(-1)==='${'){open.pop();i++;const p=template();push('tpl',p.s,{end:p.end});if(!p.end)open.push('${');}
  else if(c==='/'&&regexNext()){let k=i+1;for(let cls=false;;k++){const x=src[k];if(x===undefined||x==='\n')fail('regular expression left open');
    if(x==='\\')k++;else if(x==='[')cls=true;else if(x===']')cls=false;else if(x==='/'&&!cls)break;}
   for(k++;/[a-z]/i.test(src[k]??'');)k++;push('re',src.slice(i,k));i=k;}
  else if(/\d/.test(c)||c==='.'&&/\d/.test(d??''))push('num',sticky(NUMBER));
  else{const name=sticky(NAME);if(name){push('id',name);continue;}
   const v=sticky(MARK);
   if(v==='('||v==='['||v==='{'){const p=out.at(-1);open.push(v==='('&&p?.t==='id'&&['if','while','for','with'].includes(p.v)?'(head':v);push('p',v);}
   else if(CLOSES[v]){const o=open.pop();if(o?.[0]!==CLOSES[v])fail(`${v} closes ${o??'nothing'}`);push('p',v,v===')'?{head:o==='(head'}:undefined);}
   else push('p',v);}}
 if(open.length)fail(`${open.at(-1).slice(0,2)} left open`);
 return out;
}
const text=t=>t?.t==='str'?JSON.stringify(t.v):t?.v;
const findAll=(L,words)=>{const w=words.split(' '),at=[];for(let k=0;k+w.length<=L.length;k++)if(w.every((x,j)=>text(L[k+j])===x))at.push(k);return at;};
const find=(L,words)=>findAll(L,words)[0]??-1;
// The index of the bracket that closes L[k].
const closing=(L,k)=>{for(let m=k,d=0;m<L.length;m++){const v=L[m].t==='p'?L[m].v:'';if(v==='('||v==='['||v==='{')d++;else if(CLOSES[v]&&--d===0)return m;}return L.length-1;};
// The index just past the statement that starts at L[k].
function statementEnd(L,k){
 if(text(L[k])==='{')return closing(L,k)+1;
 if(text(L[k])==='if'&&text(L[k+1])==='('){const e=statementEnd(L,closing(L,k+1)+1);return text(L[e])==='else'?statementEnd(L,e+1):e;}
 for(let m=k,d=0;m<L.length;m++){const t=L[m],v=t.t==='p'?t.v:'';
  if(m>k&&d===0&&(t.nl||t.t==='id'&&t.v==='else'))return m;
  if(v==='('||v==='['||v==='{')d++;else if(CLOSES[v]){if(!d)return m;d--;}else if(v===';'&&!d)return m+1;}
 return L.length;
}
// The code that can run, as far as reading tells: what if(<constant>) skips is dropped (if(false)…, if(0)…, the else of
// if(true)…). Code behind any other condition, or in a function, counts as run.
const FALSY=new Set(['false','0','null','undefined','""','void 0','! true','! 1']),TRUTHY=new Set(['true','1','! false','! 0']);
function live(L){const out=[];
 for(let k=0;k<L.length;k++){const t=L[k];
  if(t.t==='id'&&t.v==='if'&&text(L[k+1])==='('&&!['.','?.'].includes(text(L[k-1]))){
   const c=closing(L,k+1),cond=L.slice(k+2,c).map(text).join(' '),yes=TRUTHY.has(cond)||c===k+3&&L[k+2].t==='str'&&L[k+2].v!=='';
   if(yes||FALSY.has(cond)){const e=statementEnd(L,c+1),other=text(L[e])==='else',end=other?statementEnd(L,e+1):e;
    out.push(...live(yes?L.slice(c+1,e):other?L.slice(e+1,end):[]));k=end-1;continue;}}
  out.push(t);}
 return out;
}
// What code starts, as written: imports and re-exports, dynamic imports and runV2 tasks with a literal name.
function edges(L){const imports=[],dynamic=[],tasks=[];
 for(let k=0;k<L.length;k++){const a=L[k],b=L[k+1];if(a.t!=='id')continue;
  const arg=L[k+2]?.t==='str'&&[')',','].includes(text(L[k+3]))?L[k+2].v:null,member=['.','?.'].includes(text(L[k-1]));
  if(a.v==='import'&&!member){
   if(text(b)==='('){if(arg!==null)dynamic.push(arg);}
   else if(b?.t==='str')imports.push(b.v);
   else if(b?.t==='id'||['{','*'].includes(text(b)))for(let m=k+1;m<L.length&&text(L[m])!==';';m++)if(text(L[m])==='from'&&L[m+1]?.t==='str'){imports.push(L[m+1].v);break;}}
  else if(a.v==='export'&&!member&&['{','*'].includes(text(b))){const e=text(b)==='{'?closing(L,k+1)+1:k+2+(text(L[k+2])==='as'?2:0);
   if(text(L[e])==='from'&&L[e+1]?.t==='str')imports.push(L[e+1].v);}
  else if(a.v==='runV2'&&text(b)==='('&&arg!==null)tasks.push(arg);}
 return {imports,dynamic,tasks};
}
const entryOnly=L=>find(L,'process . argv [ 1 ]')>=0||find(L,'import . meta . main')>=0;
// Whether code imports each of names from spec.
function imported(L,spec,names){const got=new Set();
 for(const m of findAll(L,'from '+JSON.stringify(spec))){let j=m;while(j>0&&!(L[j].t==='id'&&L[j].v==='import')&&text(L[j])!==';')j--;
  if(L[j].v==='import')for(const t of L.slice(j+1,m))if(t.t==='id')got.add(t.v);}
 return names.every(n=>got.has(n));
}
const calls=(L,words)=>findAll(L,words).filter(k=>!['.','?.','function'].includes(text(L[k-1])));
// check-plan starts its gates as check-sets says: one runJobs call, runJobs(planGateJobs(),…), inside
// if(planGatesRun()){…}, both from ./check-sets.mjs and runJobs from ./check-scheduler.mjs.
function planDispatch(L,f){
 const k=find(L,'runJobs ( planGateJobs ( ) ,'),b=find(L,'if ( planGatesRun ( ) ) {');
 const ok=calls(L,'runJobs (').length===1&&k>b&&b>=0&&k<closing(L,b+6)&&imported(L,'./check-sets.mjs',['planGateJobs','planGatesRun'])&&
  (find(L,'{ runJobs } = await import ( "./check-scheduler.mjs" )')>=0||imported(L,'./check-scheduler.mjs',['runJobs']));
 return ok?null:`${f} doesn't start its gates as scripts/check-sets.mjs says: runJobs(planGateJobs(),…), its one runJobs call, inside if(planGatesRun()){…}, with runJobs from ./check-scheduler.mjs`;
}

// ---- what runs ----
// A file from the repository root, for a relative specifier; null for a package or a built-in.
const target=(from,spec)=>/^\.\.?\//.test(spec)?path.posix.normalize(path.posix.join(path.posix.dirname(from),spec.replace(/[?#].*$/,''))):null;
const isNode=command=>command===process.execPath||/^node(\.exe)?$/i.test(path.basename(command));
// What a node command line runs: {script,args}, {none} when its flags run no script, or {problem}.
function nodeRun(argv,root){let i=0;
 for(;i<argv.length&&argv[i].startsWith('-');i++){const a=argv[i];if(a==='-c'||a==='--check')return {none:true};
  if(!NODE_FLAGS.some(r=>r.test(a)))return {problem:`gives node ${a}, which check-check-sets can't weigh (NODE_FLAGS)`};}
 if(i===argv.length)return {problem:'starts node with no script'};
 const script=path.posix.normalize((path.isAbsolute(argv[i])?path.relative(root,argv[i]):argv[i]).replaceAll('\\','/')),args=argv.slice(i+1);
 if(!SCRIPT.test(script))return {problem:`runs ${argv[i]}, which isn't a script of scripts/`};
 const odd=args.find((a,k)=>!argumentOk(script,a,k));
 return odd===undefined?{script,args}:{problem:`gives ${script} ${odd}, which check-check-sets can't weigh (argumentOk)`};
}
// roots: processes {argv,layout,via}. covered: the scripts that run whole. problems: what doesn't hold.
function coverage({roots,read,has,root,runners,record,plan,called}){
 const problems=[],covered=new Set(),seen=new Set(),todo=[];
 const start=(argv,layout,via)=>{const r=nodeRun(argv,root);if(r.none)return;
  if(r.problem)return problems.push(`${via} ${r.problem}`);
  if(!has(r.script))return problems.push(`${via} runs ${r.script}, which isn't there`);
  todo.push({f:r.script,whole:true,ctx:{args:r.args,layout}});
  if(r.script==='scripts/run-v2.mjs'){const task=`scripts/v2-${r.args[0]}.mjs`;
   if(!has(task))problems.push(`${via} runs the v2 task ${r.args[0]}, but ${task} isn't there`);else todo.push({f:task,whole:true,ctx:{args:[],layout}});}};
 for(const p of roots)start(p.argv,p.layout,p.via);
 while(todo.length){const {f,whole,ctx}=todo.pop(),key=`${whole?'whole':'loaded'} ${f}${runners.has(f)||f===plan.file?' '+JSON.stringify(ctx):''}`;
  if(seen.has(key)||!whole&&seen.has('whole '+f))continue;seen.add(key);
  let L;try{L=live(lex(read(f)));}catch(e){problems.push(`${f} can't be read as code: ${e.message}`);continue;}
  const e=edges(L),all=whole||!entryOnly(L);if(all)covered.add(f);
  const follow=(spec,whole)=>{const x=target(f,spec);if(x===null)return;if(!has(x))return problems.push(`${f} imports ${spec}, which isn't there`);if(SCRIPT.test(x))todo.push({f:x,whole,ctx});};
  for(const s of e.imports)follow(s,false);
  if(!all)continue;
  for(const s of e.dynamic)follow(s,false);
  for(const t of e.tasks){const x=`scripts/v2-${t}.mjs`;if(has(x))todo.push({f:x,whole:true,ctx});else problems.push(`${f} runs the v2 task ${t}, but ${x} isn't there`);}
  if(runners.has(f)){const r=record(f,ctx);if(r.problem)problems.push(r.problem);
   else for(const j of r.jobs)if(isNode(j.command))start(j.args,j.layout,f);else problems.push(`${f} starts ${j.command}, which check-check-sets can't follow`);}
  if(f===plan.file){const why=planDispatch(L,f);if(why)problems.push(why);else if(plan.runs(ctx.args,{LEO_LAYOUT:ctx.layout}))for(const j of plan.jobs())start(j.args,ctx.layout,f);}
  for(const [c,[w,fn]] of Object.entries(called))if(f==='scripts/'+w){
   if(imported(L,`./${c}.mjs`,[fn])&&calls(L,fn+' ( )').length)todo.push({f:`scripts/${c}.mjs`,whole:true,ctx});
   else problems.push(`${f} no longer imports ${fn} from ./${c}.mjs and calls ${fn}(), though CALLED in scripts/check-sets.mjs says it runs ${c} that way`);}}
 return {covered,problems};
}
// Runs a runner with scripts/dispatch-recorder.mjs: {jobs:[{command,args,layout}]}, the processes it would start, or
// {problem}. where: 'repo' (the repository) or 'empty' (a new empty folder) as its working folder.
function recorder(root,scratch){let n=0;const memo=new Map();
 return (f,{args,layout},where)=>{const key=JSON.stringify([f,args,layout]);if(memo.has(key))return memo.get(key);
  const file=path.join(scratch,`record-${++n}.json`),env={...process.env,LEO_DISPATCH_RECORD:file};delete env.LEO_LAYOUT;if(layout!=null)env.LEO_LAYOUT=layout;
  const cwd=where==='empty'?fs.mkdtempSync(path.join(scratch,'cwd-')):root;
  const r=spawnSync(process.execPath,['--import',pathToFileURL(RECORDER).href,path.join(root,f),...args],{cwd,env,encoding:'utf8',timeout:120000,maxBuffer:64*2**20,windowsHide:true});
  const out=r.status===0&&fs.existsSync(file)?{jobs:JSON.parse(fs.readFileSync(file,'utf8'))}:
   {problem:`${f} stopped before what it starts was written down (${r.error?.message??'exit '+r.status}): ${String(r.stderr||r.stdout).trim().split(/\r?\n/).slice(-4).join(' | ')}`};
  memo.set(key,out);return out;};
}
const inventory=files=>files.filter(f=>/^check-.+\.mjs$/.test(f)).map(f=>f.slice(0,-4)).sort();

const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'leo-check-sets-'));
try{
// The rules on small cases first, so a change to them shows here.
{const files={'scripts/r.mjs':["import './a.mjs';import{y}from'./a2.mjs';export*from'./a3.mjs';export{z}from'./a4.mjs';import {x} from './g.mjs';",
  "// import './c1.mjs'","/* import './c2.mjs' */",
  "const s=\"import './s1.mjs'\",t=`import('./s2.mjs') ${s} runV2('s3')`,re=/['\"]import '.\\/s4.mjs'/,q=a/2/b;",
  "if(false)await import('./d1.mjs');if(0){await import('./d2.mjs');}if(true){}else await import('./d3.mjs');if(1)await import('./d4.mjs');",
  "assert(b.indexOf(\"runV2('build')\")>0);await import('./k.mjs');await runV2('t');"].join('\r\n'),
  'scripts/g.mjs':"import './i.mjs';if(process.argv[1]===x){await import('./j.mjs');}",
  'scripts/gone.mjs':"import './missing.mjs';await import('./missing2.mjs');await runV2('lost');",
  'scripts/check-plan.mjs':"import{planGatesRun,planGateJobs}from'./check-sets.mjs';\nif(planGatesRun()){const {runJobs}=await import('./check-scheduler.mjs');const {results}=await runJobs(planGateJobs(),{limits:{heavy:1}});}",
  'scripts/v.mjs':"import {f} from './check-c.mjs';const s='f()';",'scripts/v-call.mjs':"import {f} from './check-c.mjs';await f();",
  'scripts/v2-e.mjs':"import './check-in-task.mjs';",'scripts/run.mjs':'',
  'scripts/check-c.mjs':"export function f(){}if(process.argv[1]===x)f();"};
 for(const f of ['a','a2','a3','a4','i','j','k','c1','c2','s1','s2','s4','d1','d2','d3','d4','v2-t','v2-s3','v2-build','check-sets','check-scheduler','check-c','check-in-task','gate','run-v2'])files[`scripts/${f}.mjs`]??='';
 const records={'scripts/run.mjs':{jobs:[{command:process.execPath,args:['scripts/a.mjs'],layout:'2'}]}};
 const cov=(argvs,o={})=>coverage({roots:argvs.map(argv=>({argv,layout:'2',via:'test'})),read:f=>files[f],has:f=>f in files,root:ROOT,
  runners:new Set(Object.keys(o.records??records)),record:f=>(o.records??records)[f],called:{'check-c':[o.caller??'v-call.mjs','f']},
  plan:{file:PLAN,jobs:()=>[{args:['--max-old-space-size=100','scripts/gate.mjs']},{args:['scripts/run-v2.mjs','e']}],runs:planGatesRun}});
 const got=argvs=>[...cov(argvs).covered].map(f=>f.slice(8,-4)).sort();
 // Code, not text: a comment, a string, a template's text, a regular expression or what if(false) skips runs nothing.
 assert.deepEqual(got([['scripts/r.mjs']]),['a','a2','a3','a4','d4','i','k','r','v2-t']);
 assert.deepEqual(cov([['scripts/r.mjs']]).problems,[]);
 // A script that waits to be the entry point runs only its imports when another loads it.
 assert.deepEqual(got([['scripts/g.mjs']]),['g','i','j']);
 // Missing imports and v2 tasks are reported, not passed over.
 assert.deepEqual(cov([['scripts/gone.mjs']]).problems.sort(),['scripts/gone.mjs imports ./missing.mjs, which isn\'t there','scripts/gone.mjs imports ./missing2.mjs, which isn\'t there','scripts/gone.mjs runs the v2 task lost, but scripts/v2-lost.mjs isn\'t there']);
 assert.match(cov([['scripts/run-v2.mjs','nope']]).problems[0],/v2 task nope, but scripts\/v2-nope\.mjs isn't there/);
 // Arguments are weighed: node --check runs nothing; ./scripts/ and absolute paths are the same script; anything
 // unknown fails.
 assert.deepEqual(cov([['--check','scripts/a.mjs'],['-c','scripts/a2.mjs']]),{covered:new Set(),problems:[]});
 assert.deepEqual(got([['./scripts/a.mjs'],[path.join(ROOT,'scripts','a2.mjs')],['--max-old-space-size=100','scripts/./a3.mjs']]),['a','a2','a3']);
 assert.match(cov([['--import','x.mjs','scripts/a.mjs']]).problems[0],/gives node --import/);
 assert.match(cov([['scripts/a.mjs','--fast']]).problems[0],/gives scripts\/a\.mjs --fast/);
 assert.match(cov([['src/a.mjs']]).problems[0],/isn't a script of scripts\//);
 // check-plan's gates are check-sets' jobs, run-v2 tasks and their imports included, unless --plan-only or not v2.
 assert.deepEqual(got([['scripts/check-plan.mjs']]),['check-in-task','check-plan','check-scheduler','check-sets','gate','run-v2','v2-e']);
 assert.deepEqual(got([['scripts/check-plan.mjs','--plan-only']]),['check-plan','check-scheduler','check-sets']);
 for(const changed of [files[PLAN].replace('planGateJobs(),','planGateJobs().filter(j=>j),'),files[PLAN].replace('if(planGatesRun()){','{'),files[PLAN]+'runJobs(x);']){
  const was=files[PLAN];files[PLAN]=changed;try{assert.match(cov([[PLAN]]).problems[0]??'',/doesn't start its gates/);assert.ok(!cov([[PLAN]]).covered.has('scripts/gate.mjs'));}finally{files[PLAN]=was;}}
 // A runner runs what it starts, as written down: a job it filters out is not run.
 assert.deepEqual(got([['scripts/run.mjs']]),['a','run']);
 assert.match(cov([['scripts/run.mjs']],{records:{'scripts/run.mjs':{problem:'run stopped'}}}).problems[0],/run stopped/);
 assert.match(cov([['scripts/run.mjs']],{records:{'scripts/run.mjs':{jobs:[{command:'git',args:['status']}]}}}).problems[0],/starts git/);
 // A called check counts while its caller imports and calls it, not while it only names it.
 assert.ok(cov([['scripts/v-call.mjs']]).covered.has('scripts/check-c.mjs'));
 const named=cov([['scripts/v.mjs']],{caller:'v.mjs'});assert.ok(!named.covered.has('scripts/check-c.mjs'));assert.match(named.problems[0],/no longer imports f from \.\/check-c\.mjs and calls f\(\)/);
 // Every check-*.mjs is a check, whatever its name holds.
 assert.deepEqual(inventory(['check-atrium+lighting.mjs','check-x.mjs','checkx.mjs','check-y.js','x-check-z.mjs']),['check-atrium+lighting','check-x']);}
// The recorder: a runner's processes are written down as it starts them, a filtered one is missing, and none runs.
{const dir=fs.mkdtempSync(path.join(scratch,'fixture-')),write=(f,t)=>fs.writeFileSync(path.join(dir,'scripts',f),t);fs.mkdirSync(path.join(dir,'scripts'));
 write('sched.mjs',"import{spawn}from'node:child_process';export const runAll=jobs=>Promise.all(jobs.map(a=>new Promise((ok,no)=>{const c=spawn(process.execPath,a);c.stdout.on('data',()=>{});c.once('close',code=>code===0?ok():no(Error('exit '+code)));})));");
 write('runner.mjs',"import{runAll}from'./sched.mjs';import{spawnSync}from'node:child_process';await runAll([['scripts/a.mjs'],['scripts/b.mjs']].filter(([s])=>s!=='scripts/b.mjs'));if(spawnSync(process.execPath,['scripts/c.mjs'],{env:{...process.env,LEO_LAYOUT:'1'}}).status!==0)process.exit(1);");
 for(const f of ['a','b','c'])write(f+'.mjs',`import fs from 'node:fs';fs.writeFileSync('ran-${f}','');`);
 assert.deepEqual(recorder(dir,scratch)('scripts/runner.mjs',{args:[],layout:'2'},'repo'),{jobs:[{command:process.execPath,args:['scripts/a.mjs'],layout:'2'},{command:process.execPath,args:['scripts/c.mjs'],layout:'1'}]});
 assert.deepEqual(fs.readdirSync(dir).filter(f=>f.startsWith('ran-')),[],'a recorded runner starts nothing');}

const files=new Map(),has=f=>{if(!files.has(f))files.set(f,!!fs.statSync(path.join(ROOT,f),{throwIfNoEntry:false})?.isFile());return files.get(f);};
const record=recorder(ROOT,scratch),config={read:f=>fs.readFileSync(path.join(ROOT,f),'utf8'),has,root:ROOT,runners:new Set(Object.keys(RUNNERS)),
 record:(f,ctx)=>record(f,ctx,RUNNERS[f]),plan:{file:PLAN,jobs:planGateJobs,runs:planGatesRun},called:CALLED};
const {covered,problems}=coverage({...config,roots:FIXED.map(f=>({argv:['scripts/'+f],layout:null,via:'the deploy'}))});
// The runners start their sets' jobs, no more and no fewer.
for(const [f,set,want] of [['scripts/check-all.mjs','nightlyJobs()',nightlyJobs(true).map(j=>j.args)],['scripts/check-quick-v2.mjs','quickJobs()',quickJobs().map(([,args])=>args)]]){
 const r=record(f,{args:[],layout:null},RUNNERS[f]);if(r.problem)continue;
 const key=a=>JSON.stringify(a),started=r.jobs.map(j=>key(j.args)),wanted=want.map(key),less=(a,b)=>a.filter(x=>!b.includes(x));
 if(key(started.sort())!==key(wanted.sort()))problems.push(`${f} starts other jobs than ${set} in scripts/check-sets.mjs: it leaves out ${less(wanted,started).join(' ')||'none'}; it adds ${less(started,wanted).join(' ')||'none'}${started.length===wanted.length?'':` (${started.length} jobs, ${wanted.length} in the set)`}`);}
for(const [c,[w]] of Object.entries(CALLED))if(!has(`scripts/${c}.mjs`)||!has(`scripts/${w}`))problems.push(`CALLED in scripts/check-sets.mjs names ${c}.mjs or ${w}, which isn't there`);
const byHand=JSON.parse(fs.readFileSync(path.join(ROOT,LIST),'utf8'));
// A wrapper is listed, and every check it starts is run by a set.
for(const w of WRAPPERS){const f=`scripts/${w}.mjs`;if(!(w in byHand))problems.push(`WRAPPERS in scripts/check-sets.mjs names ${w}, which ${LIST} doesn't list`);
 const c=coverage({...config,roots:[{argv:[f],layout:null,via:f}]});problems.push(...c.problems);
 const loose=[...c.covered].filter(x=>x!==f&&CHECK.test(x)&&!covered.has(x));
 if(loose.length)problems.push(`${w} is a wrapper (WRAPPERS in scripts/check-sets.mjs), but no set runs what it starts: ${loose.join(', ')}`);}
assert.deepEqual(problems,[],problems.join('\n'));
const checks=inventory(fs.readdirSync(path.join(ROOT,'scripts'),{withFileTypes:true}).filter(d=>d.isFile()).map(d=>d.name));
const run=c=>covered.has(`scripts/${c}.mjs`);
const unlisted=checks.filter(c=>!run(c)&&!(c in byHand));
const notChecks=Object.keys(byHand).filter(c=>!checks.includes(c));
const both=Object.keys(byHand).filter(run);
const blank=Object.entries(byHand).filter(([,why])=>typeof why!=='string'||!why.trim()).map(([c])=>c);
assert.deepEqual(unlisted,[],`These checks are in no check set: add each to a set in scripts/check-sets.mjs (UNLISTED_UNTIL_2026_12 or GAMES for the nightly, QUICK for a fast deploy, CALLED if a script of a set calls it), or name it in ${LIST} with why it can't run there: ${unlisted.join(', ')}`);
assert.deepEqual(notChecks,[],`${LIST} names what isn't a scripts/check-*.mjs: ${notChecks.join(', ')}`);
assert.deepEqual(both,[],`${LIST} names checks a check set already runs; take them off the list: ${both.join(', ')}`);
assert.deepEqual(blank,[],`${LIST} gives no reason for: ${blank.join(', ')}`);
console.log(`PASS check sets: ${checks.filter(run).length} of ${checks.length} checks run by a set; ${Object.keys(byHand).length} named in ${LIST} with a reason; the runners start their sets' jobs`);
}finally{fs.rmSync(scratch,{recursive:true,force:true});}
