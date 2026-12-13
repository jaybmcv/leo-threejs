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
// How the page is wired to that decision. wiring() takes main.public.js as tidied text (tidy(): comments and spacing
// aside, either quote) and returns what is wrong with it. It pins the statement that takes the decision, where the
// answer goes, that the page names none of the deleted layers' address switches, and that the calls those layers used
// to change (the furnishing batches, the group occlusion and its groups, the draw runs, the feature batches) are given
// none of their options: `rare`, `tightBounds`, `wideBounds`, `meshPieces`, `budgetQueries`, `spatial`, `roomCells`,
// `skipCovered`, `art`, `panes`, `large`, `common`, `direct`, `covered` stay at the callee's default.
const GONE=['desktopdraws','finishpackets','roomdraws'],USES={mergeBudgeted:2};
const tidy=source=>source.replace(/\/\/[^\n]*/g,'').replace(/\s+/g,'').replace(/"/g,"'");
// Every call of `name` in the tidied text, each from its name to its closing bracket.
function calls(text,name){
 const out=[];
 for(let at=text.indexOf(name+'(');at>=0;at=text.indexOf(name+'(',at+1)){
  let depth=0,i=at+name.length;for(;i<text.length;i++){const c=text[i];if(c==='(')depth++;else if(c===')'&&--depth===0)break;}
  out.push(text.slice(at,i+1));}
 return out;
}
// The option names a call's last argument (an object literal) is given, or null when it is no plain literal or has a
// spread in it (a spread could set anything).
function optionNames(call){
 if(!call.endsWith('})'))return null;
 let depth=0,i=call.length-2;for(;i>=0;i--){const c=call[i];if(c==='}'||c===')'||c===']')depth++;else if(c==='{'||c==='('||c==='['){if(--depth===0)break;}}
 const body=call.slice(i+1,-2),names=[];let part='';depth=0;
 for(const c of body+','){if(c==='{'||c==='('||c==='[')depth++;else if(c==='}'||c===')'||c===']')depth--;
  if(c===','&&depth===0){if(part.startsWith('...'))return null;const m=/^[\w$]+/.exec(part);if(!m)return null;names.push(m[0]);part='';}else part+=c;}
 return names;
}
const CALLS={batchFurnishing:[1,['kinds','alone']],createGroupOcclusion:[1,['trust','gate','fastCheck']],occlusionGroups:[1,['featureRoots','instanced','more']],
 createDrawRuns:[1,['kinds','looks','alone','stitch','guide','tints']],createFeatureBatches:[3,['compact','skip','hide','take','kinds','alone','across','sheets','lazy']]};
function wiring(tight){
 const problems=[],need=(ok,what)=>{if(!ok)problems.push(what);},count=(text,part)=>text.split(part).length-1;
 for(const name of GONE)need(!new RegExp(name,'i').test(tight),`main.public.js does not name ${name}: that layer is deleted`);
 const budget="constmergeBudgeted=mergeBudget({multiDraw:renderer.extensions.has('WEBGL_multi_draw'),deviceMemory:navigator.deviceMemory});";
 need(count(tight,'mergeBudget(')===1&&count(tight,budget)===1,'mergeBudgeted is mergeBudget\'s answer for the renderer\'s multi-draw and the browser\'s memory figure, and nothing else');
 // A missing import only fails in the browser.
 const imported=new Set([...tight.matchAll(/import\{([^}]*)\}from'\.\.\/v2\/desk-piece\.js'/g)].flatMap(m=>m[1].split(',').map(n=>n.split('as').pop())));
 need(imported.has('mergeBudget'),'main.public.js imports mergeBudget from desk-piece.js');
 const rest=tight.replace(budget,''),merges=calls(rest,'mergePhoneBands'),given=merges.length===1?optionNames(merges[0]):null;
 need(given&&given.filter(n=>n==='budget').length===1&&count(merges[0],'budget:')===1&&merges[0].includes(',budget:mergeBudgeted,'),'the desktop merge gets its budget from mergeBudgeted alone, in a plain options object with no spread');
 need(count(rest,"+(mergeBudgeted&&phoneBatching.merge&&!phone?'b':'')")===1,'a budgeted desktop merge has its own owner-hiding key');
 for(const [name,[times,allowed]] of Object.entries(CALLS)){
  const found=calls(rest,name);need(found.length===times,`${name} is called in ${times} place${times>1?'s':''} (found ${found.length})`);
  for(const call of found){const names=optionNames(call);need(names&&names.every(n=>allowed.includes(n)),`${name} is given only ${allowed.join(', ')} (found ${names?names.join(', '):'no plain options object'})`);}
 }
 // Every other read: counted, and a plain read.
 for(const [name,uses] of Object.entries(USES)){
  const found=[...rest.matchAll(new RegExp('(?<=(.{2}))\\b'+name+'\\b(?=(.{2}))','g'))];
  need(found.length===uses,`${name} is read in ${uses} places (found ${found.length})`);
  for(const m of found)need(/(?:[:(]|[^=!<>]=|\|\||&&)$/.test(m[1])&&/^(?:[,)};?]|&&)/.test(m[2]),`${name} is only ever read as it is (found "${m[1]}${name}${m[2]}")`);
 }
 return problems;
}
const page=fs.readFileSync(new URL('../src/walk/main.public.js',import.meta.url),'utf8'),tight=tidy(page);
assert.deepEqual(wiring(tight),[],'main.public.js is wired to mergeBudget as measured');
// wiring() itself, on the tidied page so the examples do not depend on its spacing: each of these one-line changes
// budgets every desktop or none, brings a deleted switch back, or turns a deleted layer's leftover option on, and must
// be caught. A change of spacing, quotes or comments must not be.
{const swap=(from,to)=>{assert.equal(tight.split(from).length,2,'the check\'s own example is in main.public.js once: '+from);return tight.replace(from,to);};
 const WRONG=[
  ['deviceMemory:navigator.deviceMemory});','deviceMemory:navigator.deviceMemory})||true;'],
  [',budget:mergeBudgeted,',',budget:mergeBudgeted||deskDetail,'],
  [',budget:mergeBudgeted,',',budget:true,'],
  [',budget:mergeBudgeted,',',budget:mergeBudgeted,...{budget:false},'],
  [',budget:mergeBudgeted,',",budget:mergeBudgeted,packets:phoneTest.get('finishpackets')==='1',"],
  [',budget:mergeBudgeted,',',budget:mergeBudgeted,packets:Object.fromEntries(phoneTest).finishpackets,'],
  ['batchFurnishing(ship.liveDraws,renderer,{','batchFurnishing(ship.liveDraws,renderer,{rare:128,'],
  [',gate:groupGate,',',tightBounds:true,gate:groupGate,'],
  ['occlusionGroups(scene,{featureRoots,','occlusionGroups(scene,{spatial:true,featureRoots,'],
  [',gate:groupGate,',',...roomOptions,gate:groupGate,'],
 ];
 for(const [from,to] of WRONG)assert.notDeepEqual(wiring(swap(from,to)),[],'wiring() catches: '+to);
 const ALLOWED=[page.replace(/'/g,'"'),page.replace(/([,:{}()=])/g,' $1 '),'// budget: true was never right; neither was ?finishpackets=1\n'+page];
 for(const [i,source] of ALLOWED.entries())assert.deepEqual(wiring(tidy(source)),[],'wiring() allows harmless change '+(i+1));
 var caught=WRONG.length,allowed=ALLOWED.length;}

// Without the budget the desktop merge makes a merge of any size; with it, this one (128 MB by its count) is left out.
for(const guideKinds of [false,true]){
 assert.deepEqual(await largeMerge({guideKinds}),{meshes:1,hidden:2,indices:2*LARGE_MERGE_VERTICES},'a large desktop merge is made whole'+(guideKinds?' with guide kinds':''));
 assert.deepEqual(await largeMerge({guideKinds,budget:true}),{meshes:0,hidden:0,indices:0},'a desktop short of memory leaves the large merge out'+(guideKinds?' with guide kinds':''));
}
console.log('Walk draw defaults: the desktop merge leaves no merge out for its size unless the desktop is short of memory (10 cases); the page\'s wiring to that is pinned ('+caught+' wrong changes caught, '+allowed+' harmless ones allowed); the page names none of the three deleted layers\' switches and gives their leftover options to no call');
