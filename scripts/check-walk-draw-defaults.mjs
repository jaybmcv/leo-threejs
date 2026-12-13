// The desktop startup merge leaves no merge out for its size except on a desktop short of memory, and the walk page has
// no draw-hiding layers to turn on. From 2026-12-08 to 2026-12-12 a byte budget dropped the largest merges everywhere and
// three layers (finish packets with their cover test and room proofs, desktop draws, room draw folds) hid the loose
// draws again every frame: draw calls and triangles fell and every frame got slower (the arrival hall went from 3.6 ms a
// frame to 41 ms on a GeForce RTX 3080). The layers are deleted. Giving more desktops the budget, or adding a layer that
// hides draws each frame, means measuring the frame first (node scripts/check-walk-frame-time.mjs, before and after),
// then changing this check with the numbers.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {mergeBudget} from '../src/v2/desk-piece.js';
import {largeMerge,LARGE_MERGE_VERTICES} from './large-merge-fixture.mjs';

// Which desktops keep the merge to its byte budget: one without multi-draw, or one reporting 4 GB of memory or less.
// A browser that reports no memory figure (Safari, Firefox) is judged by multi-draw alone.
for(const [given,want] of [[{multiDraw:true,deviceMemory:8},false],[{multiDraw:true,deviceMemory:undefined},false],[{multiDraw:true},false],[{multiDraw:true,deviceMemory:4},true],[{multiDraw:true,deviceMemory:2},true],
  [{multiDraw:false,deviceMemory:8},true],[{multiDraw:false},true],[{multiDraw:true,deviceMemory:NaN},false],[{multiDraw:true,deviceMemory:'4'},false],[undefined,true]])
 assert.equal(mergeBudget(given),want,'mergeBudget('+JSON.stringify(given)+')');
// How the page is wired to that decision. wiring() reads main.public.js as text (comments and spacing aside, either
// quote) and returns what is wrong with it. It pins the statement that takes the decision, where the answer goes, and
// that the page reads none of the deleted layers' address switches.
const GONE=['desktopdraws','finishpackets','roomdraws'],USES={mergeBudgeted:2};
function wiring(source){
 const tight=source.replace(/\/\/[^\n]*/g,'').replace(/\s+/g,'').replace(/"/g,"'"),problems=[],need=(ok,what)=>{if(!ok)problems.push(what);},count=(text,part)=>text.split(part).length-1;
 for(const name of GONE)need(!new RegExp("['`]"+name+"['`]").test(tight),`main.public.js does not read ?${name}: that layer is deleted`);
 const budget="constmergeBudgeted=mergeBudget({multiDraw:renderer.extensions.has('WEBGL_multi_draw'),deviceMemory:navigator.deviceMemory});";
 need(count(tight,'mergeBudget(')===1&&count(tight,budget)===1,'mergeBudgeted is mergeBudget\'s answer for the renderer\'s multi-draw and the browser\'s memory figure, and nothing else');
 // A missing import only fails in the browser.
 const imported=new Set([...tight.matchAll(/import\{([^}]*)\}from'\.\.\/v2\/desk-piece\.js'/g)].flatMap(m=>m[1].split(',').map(n=>n.split('as').pop())));
 need(imported.has('mergeBudget'),'main.public.js imports mergeBudget from desk-piece.js');
 const rest=tight.replace(budget,'');
 need(count(rest,'mergePhoneBands(')===1&&count(rest,'budget:')>=1&&[...rest.slice(rest.indexOf('mergePhoneBands('),rest.indexOf('});',rest.indexOf('mergePhoneBands('))).matchAll(/\bbudget:([^,}]+)/g)].map(m=>m[1]).join()==='mergeBudgeted','the desktop merge gets its budget from mergeBudgeted alone');
 need(count(rest,"+(mergeBudgeted&&phoneBatching.merge&&!phone?'b':'')")===1,'a budgeted desktop merge has its own owner-hiding key');
 // Every other read: counted, and a plain read.
 for(const [name,uses] of Object.entries(USES)){
  const found=[...rest.matchAll(new RegExp('(?<=(.{2}))\\b'+name+'\\b(?=(.{2}))','g'))];
  need(found.length===uses,`${name} is read in ${uses} places (found ${found.length})`);
  for(const m of found)need(/(?:[:(]|[^=!<>]=|\|\||&&)$/.test(m[1])&&/^(?:[,)};?]|&&)/.test(m[2]),`${name} is only ever read as it is (found "${m[1]}${name}${m[2]}")`);
 }
 return problems;
}
const page=fs.readFileSync(new URL('../src/walk/main.public.js',import.meta.url),'utf8');
assert.deepEqual(wiring(page),[],'main.public.js is wired to mergeBudget as measured');
// wiring() itself: each of these one-line changes budgets every desktop, none, or brings a deleted switch back, and must
// be caught; a change of spacing or quotes must not be.
{const swap=(from,to)=>{assert.equal(page.split(from).length,2,'the check\'s own example is in main.public.js once: '+from);return page.replace(from,to);};
 for(const [from,to] of [
  ['deviceMemory:navigator.deviceMemory});','deviceMemory:navigator.deviceMemory})||true;'],
  ['budget:mergeBudgeted,','budget:mergeBudgeted||deskDetail,'],
  ['budget:mergeBudgeted,','budget:true,'],
  ['budget:mergeBudgeted,','budget:mergeBudgeted,packets:phoneTest.get("finishpackets")==="1",'],
 ])assert.notDeepEqual(wiring(swap(from,to)),[],'wiring() catches: '+to);
 for(const [from,to] of [
  ["renderer.extensions.has('WEBGL_multi_draw'),deviceMemory:navigator.deviceMemory});",'renderer.extensions.has("WEBGL_multi_draw"), deviceMemory: navigator.deviceMemory });'],
  ['budget:mergeBudgeted,','// budget: true was never right\n budget: mergeBudgeted, '],
 ])assert.deepEqual(wiring(swap(from,to)),[],'wiring() allows: '+to);}

// Without the budget the desktop merge makes a merge of any size; with it, this one (128 MB by its count) is left out.
for(const guideKinds of [false,true]){
 assert.deepEqual(await largeMerge({guideKinds}),{meshes:1,hidden:2,indices:2*LARGE_MERGE_VERTICES},'a large desktop merge is made whole'+(guideKinds?' with guide kinds':''));
 assert.deepEqual(await largeMerge({guideKinds,budget:true}),{meshes:0,hidden:0,indices:0},'a desktop short of memory leaves the large merge out'+(guideKinds?' with guide kinds':''));
}
console.log('Walk draw defaults: the desktop merge leaves no merge out for its size unless the desktop is short of memory (10 cases); the page\'s wiring to that is pinned (4 wrong changes caught, 2 harmless ones allowed); the page reads none of the three deleted layers\' switches');
