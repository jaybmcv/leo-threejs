// The walk's three desktop draw-hiding layers are off unless the address asks, and the desktop startup merge leaves
// no merge out for its size except on a desktop short of memory. From 2026-12-08 to 2026-12-12 a byte budget dropped
// the largest merges everywhere and the three layers hid the loose draws again every frame: draw calls and triangles
// fell and every frame got slower (the arrival hall went from 3.6 ms a frame to 41 ms on a GeForce RTX 3080). Turning
// a layer on by default again, or giving more desktops the budget, means measuring the frame first
// (node scripts/check-walk-frame-time.mjs, before and after), then changing this check with the numbers.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {drawSwitches,mergeBudget} from '../src/v2/desk-piece.js';
import {largeMerge,LARGE_MERGE_VERTICES} from './large-merge-fixture.mjs';

const NAMES={desktopDraws:'desktopdraws',packetDraws:'finishpackets',roomFolds:'roomdraws'},OFF={desktopDraws:false,packetDraws:false,roomFolds:false};
const desk={deskDetail:true,phone:false,preparedPhone:false,bakePage:false},ask=(text,where=desk)=>drawSwitches({query:new URLSearchParams(text),...where});
// A plain visit, and every way of not asking, leaves all three off.
for(const text of ['','res=high','desktopdraws=0&finishpackets=0&roomdraws=0','desktopdraws&finishpackets&roomdraws','desktopdraws=true&finishpackets=on&roomdraws=2','DesktopDraws=1&FINISHPACKETS=1'])
 assert.deepEqual(ask(text),OFF,`"${text}" leaves the three layers off`);
// =1 turns on the one it names, and only that one.
for(const [key,name] of Object.entries(NAMES))assert.deepEqual(ask(name+'=1'),{...OFF,[key]:true},`?${name}=1 turns on ${key} alone`);
assert.deepEqual(ask('desktopdraws=1&finishpackets=1&roomdraws=1'),{desktopDraws:true,packetDraws:true,roomFolds:true});
// Asked for or not, phones, the prepared phone walk and the owner bake page keep what they had.
const all='desktopdraws=1&finishpackets=1&roomdraws=1';
assert.deepEqual(ask(all,{...desk,phone:true}),OFF,'a phone has none');
assert.deepEqual(ask(all,{...desk,bakePage:true}),{...OFF,roomFolds:true},'the owner bake page has no packets and no desktop draws');
assert.deepEqual(ask(all,{...desk,preparedPhone:true}),{desktopDraws:false,packetDraws:true,roomFolds:true},'the prepared phone walk has no desktop draws');
assert.deepEqual(ask(all,{...desk,deskDetail:false}),{...OFF,roomFolds:true},'without desktop detail there are no packets and no desktop draws');
assert.deepEqual(drawSwitches(),OFF);

// The page takes its three switches from drawSwitches and reads none of the three names itself, in any quoting.
const page=fs.readFileSync(new URL('../src/walk/main.public.js',import.meta.url),'utf8'),code=page.replace(/\/\/[^\n]*/g,'');
assert.equal([...code.matchAll(/\bdrawSwitches\s*\(/g)].length,1,'main.public.js asks drawSwitches once');
assert.match(code,/const\s*\{\s*desktopDraws\s*,\s*packetDraws\s*,\s*roomFolds\s*\}\s*=\s*drawSwitches\s*\(/,'the three switches are the constants drawSwitches returns');
for(const name of Object.values(NAMES))assert(!new RegExp('[\'"`]'+name+'[\'"`]').test(code),`main.public.js does not read ?${name} itself`);
for(const key of Object.keys(NAMES))assert(!new RegExp('\\b'+key+'\\s*=[^=]').test(code.replace(/const\s*\{[^}]*\}\s*=\s*drawSwitches/,'')),`${key} is assigned nowhere else`);

// Which desktops keep the merge to its byte budget: one without multi-draw, or one reporting 4 GB of memory or less.
// A browser that reports no memory figure (Safari, Firefox) is judged by multi-draw alone.
for(const [given,want] of [[{multiDraw:true,deviceMemory:8},false],[{multiDraw:true,deviceMemory:undefined},false],[{multiDraw:true},false],[{multiDraw:true,deviceMemory:4},true],[{multiDraw:true,deviceMemory:2},true],
  [{multiDraw:false,deviceMemory:8},true],[{multiDraw:false},true],[{multiDraw:true,deviceMemory:NaN},false],[{multiDraw:true,deviceMemory:'4'},false],[undefined,true]])
 assert.equal(mergeBudget(given),want,'mergeBudget('+JSON.stringify(given)+')');
assert.match(code,/const\s+mergeBudgeted\s*=\s*mergeBudget\s*\(\s*\{\s*multiDraw\s*:\s*renderer\.extensions\.has\(\s*['"]WEBGL_multi_draw['"]\s*\)\s*,\s*deviceMemory\s*:\s*navigator\.deviceMemory\s*\}\s*\)/,'main.public.js asks mergeBudget with the renderer\'s multi-draw and the browser\'s memory figure');
// Every name the page takes from desk-piece.js is one it imports (a missing import only fails in the browser).
{const imported=new Set([...code.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]\.\.\/v2\/desk-piece\.js['"]/g)].flatMap(m=>m[1].split(',').map(n=>n.trim().split(/\s+as\s+/).pop())));
 for(const name of ['drawSwitches','mergeBudget'])assert(imported.has(name),'main.public.js imports '+name+' from desk-piece.js');}
{const calls=[...code.matchAll(/\bmergePhoneBands\s*\(/g)];assert.equal(calls.length,1,'main.public.js merges the bands once');
 const from=calls[0].index,options=code.slice(from,code.indexOf('});',from));
 assert.equal([...options.matchAll(/\bbudget\s*:\s*([^,}]+)/g)].map(m=>m[1].trim()).join(),'mergeBudgeted','the desktop merge gets its budget from mergeBudget alone');}
// Without the budget the desktop merge makes a merge of any size; with it, this one (128 MB by its count) is left out.
for(const guideKinds of [false,true]){
 assert.deepEqual(await largeMerge({guideKinds}),{meshes:1,hidden:2,indices:2*LARGE_MERGE_VERTICES},'a large desktop merge is made whole'+(guideKinds?' with guide kinds':''));
 assert.deepEqual(await largeMerge({guideKinds,budget:true}),{meshes:0,hidden:0,indices:0},'a desktop short of memory leaves the large merge out'+(guideKinds?' with guide kinds':''));
}
console.log('Walk draw defaults: the three draw-hiding layers are opt-in (16 address and device cases); the desktop merge leaves no merge out for its size unless the desktop is short of memory (10 cases)');
