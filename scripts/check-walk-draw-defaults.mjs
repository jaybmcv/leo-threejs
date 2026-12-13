// The walk's three desktop draw-hiding layers are off unless the address asks, and the desktop startup merge leaves
// no merge out for its size except on a desktop short of memory. From 2026-12-08 to 2026-12-12 a byte budget dropped
// the largest merges everywhere and the three layers hid the loose draws again every frame: draw calls and triangles
// fell and every frame got slower (the arrival hall went from 3.6 ms a frame to 41 ms on a GeForce RTX 3080). Turning
// a layer on by default again, or giving more desktops the budget, means measuring the frame first
// (node scripts/check-walk-frame-time.mjs, before and after), then changing this check with the numbers.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {drawSwitches,mergeBudget,fittingsMerged} from '../src/v2/desk-piece.js';
import {batchShipFittings} from '../src/walk/ship-fitting-visibility.js';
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
// How the page is wired to those decisions. wiring() reads main.public.js as text (comments and spacing aside,
// either quote) and returns what is wrong with it. It pins the two statements that take the decisions, the statements
// that turn each layer on, and every other place the four names are read: how many there are, and that each is a plain
// read (never negated, compared or assigned). Changing any of that is changing what a desktop visitor gets by default:
// measure the frame first (node scripts/check-walk-frame-time.mjs, before and after), then change the numbers here.
const USES={packetDraws:1,desktopDraws:43,roomFolds:4,mergeBudgeted:2,mergedFittings:2};
function wiring(source){
 const tight=source.replace(/\/\/[^\n]*/g,'').replace(/\s+/g,'').replace(/"/g,"'"),problems=[],need=(ok,what)=>{if(!ok)problems.push(what);},count=(text,part)=>text.split(part).length-1;
 const taken=/const\{([A-Za-z,]+)\}=drawSwitches\(([^;]*)\);/.exec(tight);
 need(count(tight,'drawSwitches(')===1&&taken,'main.public.js asks drawSwitches once, into constants');
 need(taken?.[1].split(',').sort().join()==='desktopDraws,packetDraws,roomFolds','the three switches are the constants drawSwitches returns');
 need(taken?.[2]==='{query:phoneTest,deskDetail,phone,preparedPhone,bakePage:OWNER_BAKE_PAGE}','drawSwitches is given the address and the device as they are');
 for(const name of Object.values(NAMES))need(!new RegExp("['`]"+name+"['`]").test(tight),`main.public.js does not read ?${name} itself`);
 const budget="constmergeBudgeted=mergeBudget({multiDraw:renderer.extensions.has('WEBGL_multi_draw'),deviceMemory:navigator.deviceMemory});";
 need(count(tight,'mergeBudget(')===1&&count(tight,budget)===1,'mergeBudgeted is mergeBudget\'s answer for the renderer\'s multi-draw and the browser\'s memory figure, and nothing else');
 // Every name the page takes from desk-piece.js is one it imports (a missing import only fails in the browser).
 const imported=new Set([...tight.matchAll(/import\{([^}]*)\}from'\.\.\/v2\/desk-piece\.js'/g)].flatMap(m=>m[1].split(',').map(n=>n.split('as').pop())));
 for(const name of ['drawSwitches','mergeBudget','fittingsMerged','gpuName'])need(imported.has(name),'main.public.js imports '+name+' from desk-piece.js');
 // What turns each layer on, and the merge's budget.
 const fit='constmergedFittings=fittingsMerged({query:phoneTest,deskDetail,phone,preparedPhone,merge:phoneBatching.merge,budgeted:mergeBudgeted,gpu:gpuName(renderer.getContext())});';
 need(count(tight,'fittingsMerged(')===1&&count(tight,fit)===1,'mergedFittings is fittingsMerged\'s answer for the address, the device, the merge, its budget and the graphics card, and nothing else');
 const rest=tight.replace(taken?.[0]??'','').replace(budget,'').replace(fit,'');
 need(count(rest,'batchShipFittings(')===1&&count(rest,'batchShipFittings(scene,baked,{merged:mergedFittings});')===1,'the fittings are left to the merge only when mergedFittings is on');
 need(count(rest,'desktopFinishDraws(')===1&&count(rest,'if(packetDraws)finishPackets=desktopFinishDraws(')===1,'finish packets are made only when packetDraws is on');
 need(count(rest,'if(roomFolds){')===1&&count(rest,'rare:roomFolds?128:16')===1&&count(rest,'spatial:roomFolds})')===1&&count(rest,'tightBounds:roomFolds,')===1,'the room folds, their rare size, spatial order and tight bounds are on only when roomFolds is on');
 need(count(rest,'constpaneRuns=!phone&&desktopDraws;')===1&&count(rest,'constartRuns=!phone&&desktopDraws,')===1&&count(rest,'&&desktopDraws?addFixtureRoots(')===1,'pane runs, art runs and fixture roots are on only when desktopDraws is on');
 need(count(rest,'mergePhoneBands(')===1&&count(rest,'budget:')>=1&&[...rest.slice(rest.indexOf('mergePhoneBands('),rest.indexOf('});',rest.indexOf('mergePhoneBands('))).matchAll(/\bbudget:([^,}]+)/g)].map(m=>m[1]).join()==='mergeBudgeted','the desktop merge gets its budget from mergeBudgeted alone');
 need(count(rest,"+(mergeBudgeted&&phoneBatching.merge&&!phone?'b':'')+(mergedFittings?'t':''));")===1,'a budgeted desktop merge, and one with the fittings in it, each have their own owner-hiding key');
 // Every other read: counted, and a plain read.
 for(const [name,uses] of Object.entries(USES)){
  const found=[...rest.matchAll(new RegExp('(?<=(.{2}))\\b'+name+'\\b(?=(.{2}))','g'))];
  need(found.length===uses,`${name} is read in ${uses} places (found ${found.length})`);
  for(const m of found)need(/(?:[:(]|[^=!<>]=|\|\||&&)$/.test(m[1])&&/^(?:[,)};?]|&&)/.test(m[2]),`${name} is only ever read as it is (found "${m[1]}${name}${m[2]}")`);
 }
 return problems;
}
const page=fs.readFileSync(new URL('../src/walk/main.public.js',import.meta.url),'utf8');
assert.deepEqual(wiring(page),[],'main.public.js is wired to drawSwitches and mergeBudget as measured');
// wiring() itself: each of these one-line changes turns a layer or the budget on for an ordinary desktop, or changes
// what a switch does, and must be caught; a change of order, spacing or quotes must not be.
{const swap=(from,to)=>{assert.equal(page.split(from).length,2,'the check\'s own example is in main.public.js once: '+from);return page.replace(from,to);};
 for(const [from,to] of [
  ['deviceMemory:navigator.deviceMemory});','deviceMemory:navigator.deviceMemory})||true;'],
  ['if(packetDraws)','if(!packetDraws)'],
  ['if(roomFolds){','if(!roomFolds){'],
  ['rare:roomFolds?128:16','rare:roomFolds?16:128'],
  ['deskDetail,phone,preparedPhone,bakePage:OWNER_BAKE_PAGE','deskDetail:true,phone,preparedPhone,bakePage:OWNER_BAKE_PAGE'],
  ['const {desktopDraws,packetDraws,roomFolds}=','const {desktopDraws,packetDraws:unused,roomFolds}=drawSwitches({});const packetDraws=true,{...ignored}='],
  ['const paneRuns=!phone&&desktopDraws;','const paneRuns=!phone;'],
  ['budget:mergeBudgeted,','budget:mergeBudgeted||deskDetail,'],
  ['budget:mergeBudgeted,','budget:true,'],
  ['{merged:mergedFittings}','{merged:true}'],
  ['budgeted:mergeBudgeted,gpu:','budgeted:false,gpu:'],
  ['budgeted:mergeBudgeted,gpu:gpuName(renderer.getContext())});','budgeted:mergeBudgeted,gpu:\'NVIDIA GeForce RTX 3080\'});'],
  ["+(mergedFittings?'t':'')",''],
 ])assert.notDeepEqual(wiring(swap(from,to)),[],'wiring() catches: '+to);
 for(const [from,to] of [
  ['const {desktopDraws,packetDraws,roomFolds}=','const { packetDraws, desktopDraws, roomFolds } = '],
  ["renderer.extensions.has('WEBGL_multi_draw'),deviceMemory:navigator.deviceMemory});",'renderer.extensions.has("WEBGL_multi_draw"), deviceMemory: navigator.deviceMemory });'],
  ['if(packetDraws)','// if(!packetDraws) was never right\n if (packetDraws) '],
 ])assert.deepEqual(wiring(swap(from,to)),[],'wiring() allows: '+to);}

// Without the budget the desktop merge makes a merge of any size; with it, this one (128 MB by its count) is left out.
for(const guideKinds of [false,true]){
 assert.deepEqual(await largeMerge({guideKinds}),{meshes:1,hidden:2,indices:2*LARGE_MERGE_VERTICES},'a large desktop merge is made whole'+(guideKinds?' with guide kinds':''));
 assert.deepEqual(await largeMerge({guideKinds,budget:true}),{meshes:0,hidden:0,indices:0},'a desktop short of memory leaves the large merge out'+(guideKinds?' with guide kinds':''));
}
console.log('Walk draw defaults: the three draw-hiding layers are opt-in (16 address and device cases); the desktop merge leaves no merge out for its size unless the desktop is short of memory (10 cases); the fittings join that merge only without a budget on a discrete card (28 cases), and their updater keeps them shown when merged; the page\'s wiring to all three is pinned (13 wrong changes caught, 3 harmless ones allowed)');
