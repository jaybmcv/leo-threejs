import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import register from '../src/plan/ship-finish-register.json' with {type:'json'};
import {guideOwner,finishForRoom,roleOf} from '../src/walk/ship-interior-finish.js';
assert.equal(register.decks.length,21);assert.equal(Object.keys(register.rooms).length,450);
assert.equal(finishForRoom('',0),'Preserve');assert.equal(finishForRoom('d20-bridge-9',20),'Flight Test');
assert.equal(finishForRoom('commons-1',17),'Preserve');
for(const [source,expected] of [['P6_atrium_soffits',3],['P6_atrium_room_returns',5],['V2_facade_piers',2],['Crown_roof',3],['Crown_observation_floor',1],['V2_outer_room_wall',2]])assert.equal(roleOf(source),expected,source);
assert.equal(guideOwner({owner:{room:'observation-lounge',component:'bow'}}),'observation-lounge');
assert.equal(guideOwner({patchOwner:'d02-arrival-1|shell'}),'d02-arrival-1');
const ap=JSON.parse(fs.readFileSync('src/brand/ship-guide-apertures.json','utf8'));for(const a of ap){assert.equal(a.length,20);assert(a.every(Number.isInteger));assert(a[0]!==2&&a[0]>0&&a[0]<=20);assert(a[1]>=0&&a[1]<4);assert(a[3]>0&&a[4]>0);}
const dir=process.argv[2];if(dir){
 const load=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')),r=load('reports.json');
 assert.deepEqual(load('errors.json'),[]);
 for(const s of ['V2_glass_wall','V2_hull_room_ceiling','V2_hull_room_floor','V2_hull_room_side_walls','V2_outer_room_wall','V2_hull_room_window_reveal','Crown_roof','Crown_observation_floor','P6_atrium_soffits'])assert(r.architecture.sources[s]>0,s);
 assert.equal(r.architecture.sources.V2_pressure_lining,undefined,'This pack uses transparent smart glass for its pressure lining');
 for(const [id,look] of Object.entries(register.rooms))if(look==='preserve')assert(!r.architecture.owners[id],'Protected shell '+id);
 assert(r.architecture.stationFields>0);assert(r.ribs.practicals>0);
 assert.equal(Object.values(r.casings.windows).reduce((a,b)=>a+b,0),ap.length);
 const captures=fs.readdirSync(dir);for(let i=0;i<=20;i++)assert(captures.filter(f=>f.startsWith(String(i).padStart(2,'0')+'-')&&f.endsWith('.jpg')).length>=2,'Missing gameplay pair on '+i);
 for(let i=1;i<=20;i++)if(i!==2)assert(r.ribs.decks[i]>0,'No physical ribs on '+i);
 const frames=load('counters.json');assert(frames.every(f=>f.calls>0&&f.triangles>0));assert.equal(frames.length,54);
}console.log('Ship finish register, native ownership, protected materials, aperture survey'+(dir?', 21 native gameplay checks and real fixture coverage':'')+' passed');
