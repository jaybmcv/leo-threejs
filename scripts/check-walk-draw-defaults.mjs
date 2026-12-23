// The desktop startup merge leaves no merge out for its size except on a desktop short of memory, and the walk page has
// no draw-hiding layers to turn on. From 2026-12-08 to 2026-12-12 a byte budget dropped the largest merges everywhere and
// three layers (finish packets with their cover test and room proofs, desktop draws, room draw folds) hid the loose
// draws again every frame: draw calls and triangles fell and every frame got slower (the arrival hall went from 3.6 ms a
// frame to 41 ms on a GeForce RTX 3080). The layers are deleted. Giving more desktops the budget, or adding a layer that
// hides draws each frame, means measuring the frame first (node scripts/check-walk-frame-time.mjs, before and after),
// then changing this check with the numbers.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {mergeBudget,fittingsMerged} from '../src/v2/desk-piece.js';
import {batchShipFittings} from '../src/walk/ship-fitting-visibility.js';
import {largeMerge,LARGE_MERGE_VERTICES} from './large-merge-fixture.mjs';

// Which desktops keep the merge to its byte budget: one without multi-draw, or one reporting 4 GB of memory or less.
// A browser that reports no memory figure (Safari, Firefox) is judged by multi-draw alone.
for(const [given,want] of [[{multiDraw:true,deviceMemory:8},false],[{multiDraw:true,deviceMemory:undefined},false],[{multiDraw:true},false],[{multiDraw:true,deviceMemory:4},true],[{multiDraw:true,deviceMemory:2},true],
  [{multiDraw:false,deviceMemory:8},true],[{multiDraw:false},true],[{multiDraw:true,deviceMemory:NaN},false],[{multiDraw:true,deviceMemory:'4'},false],[undefined,true]])
 assert.equal(mergeBudget(given),want,'mergeBudget('+JSON.stringify(given)+')');
// Which desktops merge the ship's fittings (ceiling ribs, casings, wall frames) at startup: the ones whose merge has no
// budget, on a discrete graphics card. Anywhere else the fittings stay apart and are shown by distance, as before:
// a budgeted merge would leave the largest out, and an integrated chip was not measured with them always drawn.
{const q=text=>new URLSearchParams(text),RTX='ANGLE (NVIDIA, NVIDIA GeForce RTX 3080 Direct3D11 vs_5_0 ps_5_0, D3D11)',IRIS='ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)';
 const desk={query:q(''),deskDetail:true,phone:false,preparedPhone:false,merge:true,budgeted:false,gpu:RTX};
 for(const [given,want] of [[{},true],[{query:q('res=high')},true],[{query:q('fittingmerge=1')},true],[{query:q('fittingmerge=1'),gpu:IRIS},true],[{query:q('fittingmerge=1'),gpu:''},true],[{query:q('fittingmerge=1'),budgeted:true},false],[{query:q('fittingmerge=1'),phone:true},false],[{query:q('fittingmerge=0')},false],[{query:q('fittingmerge=true')},true],[{query:q('fittingmerge=true'),gpu:IRIS},false],[{budgeted:true},false],[{gpu:IRIS},false],[{gpu:''},false],
   [{gpu:'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)'},false],[{gpu:'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)'},false],
   [{phone:true},false],[{preparedPhone:true},false],[{deskDetail:false},false],[{merge:false},false],
   // A Ryzen processor's built-in Vega names itself with RX; the discrete Vega cards do not end in "Graphics".
   [{gpu:'ANGLE (AMD, AMD Radeon(TM) RX Vega 11 Graphics (0x000015DD) Direct3D11 vs_5_0 ps_5_0, D3D11)'},false],[{gpu:'AMD Radeon(TM) RX Vega 11 Graphics'},false],[{gpu:'AMD Radeon RX Vega 10 Graphics'},false],
   [{gpu:'ANGLE (AMD, AMD Radeon(TM) RX Vega 11 Graphics (0x000015DD) Direct3D11 vs_5_0 ps_5_0, D3D11)',query:q('fittingmerge=1')},true],
   [{gpu:'ANGLE (AMD, Radeon RX Vega Direct3D11 vs_5_0 ps_5_0, D3D11)'},true],[{gpu:'ANGLE (AMD, Radeon RX Vega 56 Direct3D11 vs_5_0 ps_5_0, D3D11)'},true],[{gpu:'ANGLE (AMD, AMD Radeon RX 6800 XT (0x000073BF) Direct3D11 vs_5_0 ps_5_0, D3D11)'},true]])
  assert.equal(fittingsMerged({...desk,...given}),want,'fittingsMerged with '+JSON.stringify({...given,query:String(given.query??'')}));
 assert.equal(fittingsMerged(),false);assert.equal(fittingsMerged({...desk,budgeted:undefined}),false,'no budget answer counts as budgeted');}
// The fittings' own updater (ship-fitting-visibility.js), on three cells and a floor: kept apart, the cells start hidden
// and only those near the visitor are shown; left to the merge, every cell stays shown. Both move the cabin fronts on
// the same 0.6 m step, and neither touches a mesh that is not a fitting.
{const mesh=(name,x)=>{const o=new T.Mesh(new T.BoxGeometry(1,1,1));o.name=name;o.geometry.translate(x,0,0);return o;};
 for(const merged of [false,true]){const how=merged?' (merged)':' (apart)';
  const cells=[mesh('Guide_ceiling_C_ribs',0),mesh('Guide_door_and_window_casing',100),mesh('Guide_fitted_wall_frame',0)],floor=mesh('Walk_floor',0);
  let fronts=0;const baked={bands:new Map([['deck',{children:[...cells,floor]}]]),cabinFrontFrames:{update(){fronts++;}}};
  const f=batchShipFittings(new T.Scene(),baked,{merged});
  assert.equal(f.cells,3,'three fittings found'+how);assert.deepEqual(cells.map(o=>o.visible),[merged,merged,merged],'cells at startup'+how);
  f.update(new T.Vector3(0,0,0));f.update(new T.Vector3(.3,0,0));f.update(new T.Vector3(1,0,0));
  assert.equal(fronts,2,'the cabin fronts move once per 0.6 m'+how);
  assert.deepEqual(cells.map(o=>o.visible),merged?[true,true,true]:[true,false,true],'cells near the visitor shown, the one 100 m away hidden unless merged'+how);
  assert.equal(floor.visible,true,'a mesh that is not a fitting is left alone'+how);
 }}
// How the page is wired to those decisions. wiring() takes main.public.js as tidied text (tidy(): comments and spacing
// aside, either quote) and returns what is wrong with it. It pins the statements that take the decisions (the merge's
// budget and whether the fittings join it), where the answers go, that the page names none of the deleted layers' address switches, and that the calls those layers used
// to change (the furnishing batches, the group occlusion and its groups, the draw runs, the feature batches) are given
// none of their options: `tightBounds`, `wideBounds`, `meshPieces`, `budgetQueries`, `spatial`, `roomCells`,
// `skipCovered`, `art`, `panes`, `large`, `common`, `direct`, `covered` stay at the callee's default, and the furnishing
// batches' `rare` is the 16 that was measured, said at the call so a change of the callee's default cannot move it.
const GONE=['desktopdraws','finishpackets','roomdraws'],USES={mergeBudgeted:1,mergedFittings:1};
const tidy=source=>source.replace(/\/\/[^\n]*/g,'').replace(/\s+/g,'').replace(/"/g,"'");
const OPEN='({[',CLOSE=')}]';
// The pieces of `text` between its top-level commas, each with where it starts.
function pieces(text,from=0){
 const out=[];let depth=0,start=0;
 for(let i=0;i<=text.length;i++){const c=text[i];if(OPEN.includes(c))depth++;else if(CLOSE.includes(c))depth--;
  if(i===text.length||c===','&&depth===0){out.push({text:text.slice(start,i),at:from+start});start=i+1;}}
 return out;
}
// Every call of `name` in the tidied text: where its last argument is, and that argument's options when the whole
// argument is one object literal with no spread in it (null otherwise: a conditional, a variable or a spread could set
// anything). A trailing comma is allowed.
function calls(text,name){
 const out=[];
 for(let at=text.indexOf(name+'(');at>=0;at=text.indexOf(name+'(',at+1)){
  let depth=0,i=at+name.length;for(;i<text.length;i++){const c=text[i];if(c==='(')depth++;else if(c===')'&&--depth===0)break;}
  const inside=at+name.length+1,last=pieces(text.slice(inside,i),inside).filter(p=>p.text).pop();let options=null;
  if(last&&last.text[0]==='{'){
   let d=0,j=0;for(;j<last.text.length;j++){const c=last.text[j];if(OPEN.includes(c))d++;else if(CLOSE.includes(c)&&--d===0)break;}
   if(j===last.text.length-1){options={};
    for(const part of pieces(last.text.slice(1,-1)).filter(p=>p.text)){const m=/^([\w$]+)(?::(.*))?$/s.exec(part.text);
     if(!m||m[1] in options){options=null;break;}options[m[1]]=m[2]??m[1];}}}
  out.push({text:text.slice(at,i+1),last,options});}
 return out;
}
const CALLS={batchFurnishing:[1,['kinds','alone','rare']],createGroupOcclusion:[1,['trust','gate','fastCheck','fastBegin']],occlusionGroups:[1,['featureRoots','instanced','gardens','more']],
 createDrawRuns:[1,['kinds','looks','split','alone','stitch','guide','tints']],createFeatureBatches:[3,['cullMisses','compact','skip','hide','take','kinds','alone','across','sheets','lazy']]};
function wiring(tight){
 const problems=[],need=(ok,what)=>{if(!ok)problems.push(what);},count=(text,part)=>text.split(part).length-1;
 for(const name of GONE)need(!new RegExp(name,'i').test(tight),`main.public.js does not name ${name}: that layer is deleted`);
 const budget="constmergeBudgeted=mergeBudget({multiDraw:renderer.extensions.has('WEBGL_multi_draw'),deviceMemory:navigator.deviceMemory});";
 need(count(tight,'mergeBudget(')===1&&count(tight,budget)===1,'mergeBudgeted is mergeBudget\'s answer for the renderer\'s multi-draw and the browser\'s memory figure, and nothing else');
 // A missing import only fails in the browser.
 const imported=new Set([...tight.matchAll(/import\{([^}]*)\}from'\.\.\/v2\/desk-piece\.js'/g)].flatMap(m=>m[1].split(',').map(n=>n.split('as').pop())));
 for(const name of ['mergeBudget','fittingsMerged','gpuName'])need(imported.has(name),'main.public.js imports '+name+' from desk-piece.js');
 const fit='constmergedFittings=fittingsMerged({query:phoneTest,deskDetail,phone,preparedPhone,merge:phoneBatching.merge,budgeted:mergeBudgeted,gpu:gpuName(renderer.getContext())});';
 need(count(tight,'fittingsMerged(')===1&&count(tight,fit)===1,'mergedFittings is fittingsMerged\'s answer for the address, the device, the merge, its budget and the graphics card, and nothing else');
 const rest=tight.replace(budget,'').replace(fit,''),merges=calls(rest,'mergePhoneBands');
 need(count(rest,'batchShipFittings(')===1&&count(rest,'batchShipFittings(scene,baked,{merged:mergedFittings});')===1,'the fittings are left to the merge only when mergedFittings is on');
 need(merges.length===1&&merges[0].options?.budget==='mergeBudgeted'&&count(merges[0].text,'budget:')===1,'the desktop merge gets its budget from mergeBudgeted alone, in one plain options object with no spread');
 for(const [name,[times,allowed]] of Object.entries(CALLS)){
  const found=calls(rest,name);need(found.length===times,`${name} is called in ${times} place${times>1?'s':''} (found ${found.length})`);
  for(const {options} of found)need(options&&Object.keys(options).every(n=>allowed.includes(n)),`${name} is given one plain options object with only ${allowed.join(', ')} (found ${options?Object.keys(options).join(', '):'something else'})`);
  // The library defaults are no split and no per-miss culling.
  // The walk deliberately separates incompatible hardware shaders
  // and culls misses for all three kinds of feature batch.
  if(name==='createDrawRuns')need(found[0]?.options?.split==='hardwareFamily','draw runs split on hardwareFamily');
  if(name==='createFeatureBatches')need(found.every(c=>c.options?.cullMisses==='true'),'all feature batches cull misses');
  if(name==='batchFurnishing')need(found[0]?.options?.rare==='16','batchFurnishing is given rare:16, the measured size');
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
assert.deepEqual(wiring(tight),[],'main.public.js is wired to mergeBudget and fittingsMerged as measured');
// wiring() itself. The examples are made from the tidied page by the same reading wiring() does (the last argument of a
// call, or text wiring() has just found once), so the page's spacing, quotes or the order of its options cannot break
// them. Each wrong one budgets every desktop or none, brings a deleted switch back, or turns a deleted layer's leftover
// option on, and must be caught; the harmless ones must not be.
const swap=(from,to)=>{assert.equal(tight.split(from).length,2,'wiring() has just found this once: '+from);return tight.replace(from,to);};
// The page with the last argument of its one call of `name` rewritten by change(argument).
const lastArgument=(name,change)=>{const [{last}]=calls(tight,name);return tight.slice(0,last.at)+change(last.text)+tight.slice(last.at+last.text.length);};
const given=(name,option)=>lastArgument(name,arg=>'{'+option+','+arg.slice(1));
const WRONG={
 'every desktop budgeted':swap('deviceMemory:navigator.deviceMemory});','deviceMemory:navigator.deviceMemory})||true;'),
 'the budget or-ed with something':swap('budget:mergeBudgeted','budget:mergeBudgeted||deskDetail'),
 'budget:true':swap('budget:mergeBudgeted','budget:true'),
 'a spread after the budget':given('mergePhoneBands','...{budget:false}'),
 'a second budget':lastArgument('mergePhoneBands',arg=>arg.slice(0,-1)+',budget:false}'),
 'the budget chosen by a conditional':lastArgument('mergePhoneBands',arg=>'phone?'+arg+':{budget:true}'),
 '?finishpackets read again':given('mergePhoneBands',"packets:phoneTest.get('finishpackets')==='1'"),
 'finishpackets read without quotes':given('mergePhoneBands','packets:Object.fromEntries(phoneTest).finishpackets'),
 'rare:128':lastArgument('batchFurnishing',arg=>arg.replace('rare:16','rare:128')),
 'no rare at the call':lastArgument('batchFurnishing',arg=>arg.replace(/,?rare:16,?/,m=>m.startsWith(',')&&m.endsWith(',')?',':'')),
 'tightBounds:true':given('createGroupOcclusion','tightBounds:true'),
 'tightBounds:true by a conditional':lastArgument('createGroupOcclusion',arg=>'!phone?{tightBounds:true}:'+arg),
 'a spread into the group occlusion':given('createGroupOcclusion','...roomOptions'),
 'the group occlusion\'s options in a variable':lastArgument('createGroupOcclusion',()=>'occlusionOptions'),
 'spatial:true':given('occlusionGroups','spatial:true'),
 'unrelated material split':lastArgument('createDrawRuns',arg=>arg.replace('split:hardwareFamily','split:other')),
 'disabled miss cull':lastArgument('createFeatureBatches',arg=>arg.replace('cullMisses:true','cullMisses:false')),
 'skipCovered:true':given('createDrawRuns','skipCovered:true'),
 'the fittings always merged':swap('{merged:mergedFittings}','{merged:true}'),
 'the fittings merged whatever the budget':swap('budgeted:mergeBudgeted,gpu:','budgeted:false,gpu:'),
 'the fittings decided for a named card':swap('budgeted:mergeBudgeted,gpu:gpuName(renderer.getContext())});',"budgeted:mergeBudgeted,gpu:'NVIDIAGeForceRTX3080'});"),
};
for(const [what,text] of Object.entries(WRONG)){assert.notEqual(text,tight,'the example changes the page: '+what);assert.notDeepEqual(wiring(text),[],'wiring() catches: '+what);}
const reversed=name=>lastArgument(name,arg=>'{'+pieces(arg.slice(1,-1)).map(p=>p.text).reverse().join(',')+'}');
const ALLOWED={
 'double quotes':tidy(page.replace(/'/g,'"')),
 'more spacing':tidy(page.replace(/([,:{}()=])/g,' $1 ')),
 'a comment naming a deleted switch':tidy('// budget: true was never right; neither was ?finishpackets=1\n'+page),
 'a trailing comma':lastArgument('batchFurnishing',arg=>arg.slice(0,-1)+',}'),
 'options in another order':reversed('occlusionGroups'),
 'the merge\'s options in another order':reversed('mergePhoneBands'),
};
for(const [what,text] of Object.entries(ALLOWED))assert.deepEqual(wiring(text),[],'wiring() allows: '+what);
const caught=Object.keys(WRONG).length,allowed=Object.keys(ALLOWED).length;

// Without the budget the desktop merge makes a merge of any size; with it, this one (128 MB by its count) is left out.
for(const guideKinds of [false,true]){
 assert.deepEqual(await largeMerge({guideKinds}),{meshes:1,hidden:2,indices:2*LARGE_MERGE_VERTICES},'a large desktop merge is made whole'+(guideKinds?' with guide kinds':''));
 assert.deepEqual(await largeMerge({guideKinds,budget:true}),{meshes:0,hidden:0,indices:0},'a desktop short of memory leaves the large merge out'+(guideKinds?' with guide kinds':''));
}
console.log('Walk draw defaults: the desktop merge leaves no merge out for its size unless the desktop is short of memory (10 cases); the fittings join that merge only without a budget on a discrete card (28 cases), and their updater keeps them shown when merged; the page\'s wiring to both is pinned ('+caught+' wrong changes caught, '+allowed+' harmless ones allowed); the page names none of the three deleted layers\' switches and gives their leftover options to no call');
