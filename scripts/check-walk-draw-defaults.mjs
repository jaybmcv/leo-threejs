// The walk's three desktop draw-hiding layers are off unless the address asks, and the desktop startup merge leaves
// no merge out for its size. From 2026-12-08 to 2026-12-12 a byte budget dropped the largest merges and the three
// layers hid the loose draws again every frame: draw calls and triangles fell and every frame got slower (the arrival
// hall went from 3.6 ms a frame to 41 ms on a GeForce RTX 3080). Turning a layer on by default again, or giving the
// merge a budget, means measuring the frame first (node scripts/check-walk-frame-time.mjs, before and after), then
// changing this check with the numbers.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {drawSwitches} from '../src/v2/desk-piece.js';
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

// The desktop merge makes a merge of any size: this one is over every budget the merge has had.
for(const guideKinds of [false,true])assert.deepEqual(await largeMerge({guideKinds}),{meshes:1,hidden:2,indices:2*LARGE_MERGE_VERTICES},'a large desktop merge is made whole'+(guideKinds?' with guide kinds':''));
console.log('Walk draw defaults: the three draw-hiding layers are opt-in (16 address and device cases), and the desktop merge leaves no merge out for its size');
