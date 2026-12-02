import assert from 'node:assert/strict';
import * as T from 'three';
import {Colliders} from '../src/walk/collision.js';
import {PreparedWriter} from '../src/v2/prepared-codec.js';
import {readPreparedWorld} from '../src/v2/prepared-codec.public.js';
import {createLivePaintball,paintballDeck,paintballFloors} from '../server/paintball.mjs';
import {loadPaintballCollision} from '../server/paintball-collision.mjs';
import {LIFTS} from '../src/walk/lifts.js';
import {liftState} from '../src/walk/lift-motion.js';
import layout from '../src/plan/selected-layout.js';
import {plannedStanding} from '../src/v2/standing.js';
import {V2_PLACES} from '../src/v2/wayfinding.js';
import fs from 'node:fs/promises';
import {LEGACY_CAPACITY,PALETTE,LOBBY_MS,MATCH_MS,COOLDOWN_MS,OFF_DECK_MS,SHOT_MS,createPaintballRules,shotOrigin} from '../src/walk/paintball/rules.js';

const player=(id,x=0,deck=2)=>({id,name:id,deck,pose:{pos:[x,0,0],grounded:true}});
const start=1000,round=start+LOBBY_MS;
const players=new Map(),events=[];let barrier=null;
const rules=createPaintballRules({player:id=>players.get(id),wall:(a,b)=>{
 if(barrier===null||a[0]>barrier||b[0]<barrier)return null;
 const t=(barrier-a[0])/(b[0]-a[0]);return {t,point:a.map((v,i)=>v+(b[i]-v)*t),normal:[-1,0,0]};
},emit:e=>events.push(e)});
for(const p of [player('host'),player('guest',5),player('bystander',2),player('other-deck',2,3)])players.set(p.id,p);
const [host,guest,bystander,other]=players.values();
assert.deepEqual(rules.start(host,start),{});
const first=rules.decks.get(2);
assert.equal(first.until,round);
assert.equal(rules.start(guest,start).why,'busy');
assert.equal(rules.join(other,first.id,round-1).why,'closed');
assert.equal(rules.fire(host,[1,0,0],round-1),false);
rules.tick(round);
assert.equal(events.at(-1).why,'short');
assert.equal(rules.membership.size,0);assert.equal(rules.decks.size,0);
assert.deepEqual(rules.start(guest,round+1),{why:'cooldown',wait:COOLDOWN_MS-1});
assert.deepEqual(rules.start(other,round+1),{});
console.log('PASS paintball starts at two players, closes a solo lobby, and enforces a two-minute cooldown on that deck.');

const second=round+COOLDOWN_MS,go=second+LOBBY_MS,done=go+MATCH_MS;
assert.deepEqual(rules.start(host,second),{});
const m=rules.decks.get(2);
assert.deepEqual(rules.join(guest,m.id,go-1),{});
for(let n=2;n<LEGACY_CAPACITY;n++)assert.deepEqual(rules.join(player('entrant'+n,20+n),m.id,go-1),{});
assert.equal(m.capacity,12);
assert.equal(new Set([...m.players.values()].map(p=>p.colour)).size,12);
assert.deepEqual(rules.join({...player('13th'),paintball24:true},m.id,go-1),{why:'full'});
rules.tick(go);
assert.equal(m.phase,'match');assert.equal(m.until,done);
assert.equal(rules.join(bystander,m.id,go).why,'closed');
console.log('PASS paintball assigns 12 distinct colours, refuses a thirteenth player and closes joining at the deadline.');

assert.equal(rules.fire(bystander,[1,0,0],go),false);
assert.equal(rules.fire(other,[1,0,0],go),false);
assert.equal(rules.fire(host,[NaN,0,0],go),false);
assert.equal(rules.fire(host,[1,0,0],go),true);
assert.equal(rules.fire(host,[1,0,0],go+SHOT_MS-1),false);
rules.tick(go+80);assert.equal(m.players.get(host.id).score,0);
rules.tick(go+200);assert.equal(m.players.get(host.id).score,1);assert.equal(events.at(-1).hit.target,guest.id);
rules.tick(go+225);assert.equal(m.players.get(host.id).score,1);
barrier=3;
assert.equal(rules.fire(host,[1,0,0],go+SHOT_MS),true);
rules.tick(go+450);assert.equal(events.at(-1).hit.target,undefined);assert.equal(events.at(-1).hit.point[0],barrier);
assert.equal(m.players.get(host.id).score,1);
console.log('PASS paintball awards one point per player hit, passes through bystanders, stops at closer solids and caps fire at 4 shots per second.');

function move(p,deck,now){p.deck=deck;rules.observe(p,now);}
move(guest,3,go+500);rules.tick(go+500+OFF_DECK_MS);assert(m.players.has(guest.id));
move(guest,2,go+500+OFF_DECK_MS);rules.tick(go+501+OFF_DECK_MS);assert(m.players.has(guest.id));
move(guest,3,go+12000);rules.tick(go+12001+OFF_DECK_MS);assert(!rules.membership.has(guest.id));
move(guest,2,go+24000);assert(!m.players.has(guest.id));
rules.leave('entrant2',go+25000);assert(!m.players.has('entrant2'));
assert(rules.fire(host,[1,0,0],done-1));rules.tick(done);
assert(!rules.decks.has(2));assert.equal(m.players.size,0);assert.equal(m.shots.size,0);
assert.equal(events.at(-1).results[0].id,host.id);assert.equal(events.at(-1).results[0].score,1);
assert.equal(rules.fire(host,[1,0,0],done),false);
assert.deepEqual(rules.start(bystander,done),{why:'cooldown',wait:COOLDOWN_MS});
console.log('PASS paintball removes a player after more than 10 continuous seconds away, removes disconnects, ranks results and clears gear, shots and match state.');

const lifts=LIFTS.map(spec=>({spec,state:liftState(spec)})),floors=paintballFloors(layout.decks,lifts),l=lifts[0];
const foot=(pos,grounded=true)=>({pos,grounded}),at=(y)=>foot([l.spec.car.x,y,l.spec.car.z]);
const floor=n=>floors.find(f=>f.deck===n).y;
assert.equal(paintballDeck(foot([-135,-35.69,-52.52]),null,floors,lifts),2);
assert.equal(paintballDeck(foot([-135,floor(3)-1,-52.52]),3,floors,lifts),3,'descending steps retain the higher deck');
assert.equal(paintballDeck(foot([-135,floor(2),-52.52]),3,floors,lifts),2);
l.state.y=floor(3);l.state.phase='moving';assert.equal(paintballDeck(at(l.state.y),2,floors,lifts),2,'a passing car is not a new deck');
l.state.phase='open';l.state.at=l.spec.stops.findIndex(s=>s.deck===3);
assert.equal(paintballDeck(at(l.state.y),2,floors,lifts),3);
console.log('PASS paintball recognises the Arrival Hall floor and defers deck changes until a lift or stair journey reaches the next deck.');

assert.deepEqual(PALETTE.slice(0,12),['#ff8536','#42d6ff','#ff55a2','#a6f044','#bd8aff','#ffe049',
 '#48ebbb','#ff565c','#849dff','#f5a0fc','#ecff76','#e9f2ff']);
assert.equal(PALETTE.length,24);assert.equal(new Set(PALETTE).size,24);

// Paintball starts in place. Use distinct public landings on a real deck as the entrants' observed poses.
const landings=V2_PLACES.filter(p=>p.deck===2&&p.at[1]===floor(2)).slice(0,24);
assert.equal(landings.length,24);
const entrants=landings.map(({at},i)=>({...player('paint'+i),paintball24:true,pose:foot(at)}));
for(const [i,p] of entrants.entries()){
 assert(plannedStanding(layout,...p.pose.pos),landings[i].id+' must be on a planned floor');
 assert.equal(paintballDeck(p.pose,null,floors,lifts),2);
}
const shots=[],large=createPaintballRules({emit:e=>{if(e.op==='shot')shots.push(e.shot);}});
assert.deepEqual(large.start(entrants[0],start),{});
const full=large.decks.get(2);
assert.equal(full.capacity,24);
for(const p of entrants.slice(1))assert.deepEqual(large.join(p,full.id,round-1),{});
assert.deepEqual([...full.players.values()].map(p=>PALETTE[p.colour]),PALETTE);
assert.deepEqual(large.join({...player('25th'),paintball24:true},full.id,round-1),{why:'full'});
large.tick(round);
for(const p of entrants)assert(large.fire(p,[1,0,0],round));
assert.deepEqual(shots.map(s=>s.from),entrants.map(p=>shotOrigin(p.pose)));
assert.equal(new Set(shots.map(s=>JSON.stringify(s.from))).size,24);
console.log('PASS 24 distinct colours and in-place starts from separate Deck 2 landings, original palette order, and a full reply for player 25.');

const mixed=createPaintballRules(),legacy=player('legacy');
assert.deepEqual(mixed.start(entrants[0],start),{});
const lobby=mixed.decks.get(2);
assert.deepEqual(mixed.join(legacy,lobby.id,start),{});
for(const p of entrants.slice(1,11))assert.deepEqual(mixed.join(p,lobby.id,start),{});
assert.equal(lobby.capacity,12);
assert.deepEqual(mixed.join(entrants[11],lobby.id,start),{why:'full'});
mixed.leave(legacy.id,start);
assert.equal(lobby.capacity,24);
assert.deepEqual(mixed.join(entrants[11],lobby.id,start),{});
assert.deepEqual(mixed.join(entrants[12],lobby.id,start),{});
assert.equal(lobby.players.get(entrants[12].id).colour,12);
mixed.leave(entrants[12].id,start);mixed.leave(entrants[11].id,start);
assert.equal(lobby.players.size,11);
assert.deepEqual(mixed.join(player('late legacy'),lobby.id,start),{why:'full'});
assert.deepEqual(mixed.join(entrants[13],lobby.id,start),{});
console.log('PASS mixed pages use 12 slots and an expanded lobby keeps legacy pages out of extended results after departures.');

// Simulated clients use the same messages and adapter as the live socket handler.
let now=0;const people=new Set(),collision={update(){},wall(){return null;}};
const game=createLivePaintball({everyone:()=>people,send:(v,msg)=>v.inbox.push(JSON.parse(JSON.stringify(msg))),
 deck:p=>p.deck,clock:()=>now,loadCollision:async()=>collision});
function client(id,name,x,deck=2,paintball24){
 const c={id,name,ready:true,paintball24,inbox:[],pose:{pos:Array.isArray(x)?x:[x,0,0],deck,grounded:true}};
 people.add(c);game.observe(c,c.pose);return c;
}
const a=client('a','Captain Jay',0),b=client('b','Mango',4),watch=client('watch',null,2),far=client('far',null,4,3);
const msg=(c,op,data={})=>game.message(c,JSON.parse(JSON.stringify({m:'paintball',op,...data})));
const all=(c,op)=>c.inbox.filter(p=>p.op===op),latest=(c,op)=>all(c,op).at(-1);
await msg(a,'start');
const invite=latest(b,'notice');assert.deepEqual(invite,{m:'paintball',op:'notice',match:1,host:'Captain Jay',ms:LOBBY_MS});
assert.equal(all(watch,'notice').length,1);assert.equal(far.inbox.length,0);
game.observe(watch,watch.pose);assert.equal(all(watch,'notice').length,1);
msg(far,'join',{match:invite.match});assert.equal(latest(far,'status').why,'closed');
msg(b,'join',{match:invite.match});assert.equal(latest(b,'notice').match,null);
assert.equal(latest(a,'state').capacity,12);
assert.notEqual(latest(a,'state').players[0].colour,latest(a,'state').players[1].colour);
assert(all(watch,'gear').some(p=>p.id===b.id&&p.colour===1));assert.equal(all(watch,'state').length,0);
now=LOBBY_MS;game.tick();assert.equal(latest(a,'state').phase,'match');assert.equal(latest(watch,'notice').match,null);
msg(watch,'fire',{dir:[1,0,0]});msg(a,'hit',{target:b.id,score:99});
assert.equal(all(a,'shot').length,0);
msg(a,'fire',{dir:[1,0,0],target:watch.id,score:99,from:[500,1,0]});msg(a,'fire',{dir:[1,0,0]});
assert.equal(all(a,'shot').length,1);assert.deepEqual(latest(a,'shot').from,[0,1.75*.69,0]);
now+=250;game.tick();assert.equal(latest(a,'state').players[0].score,1);assert.equal(latest(a,'impact').hit.target,b.id);
assert.equal(all(watch,'impact').length,0);assert.equal(all(far,'shot').length,0);
people.delete(b);game.leave(b);assert.equal(latest(a,'state').players.length,1);assert.equal(latest(watch,'gear').colour,null);
now=LOBBY_MS+MATCH_MS;game.tick();assert.equal(latest(a,'end').results[0].name,'Captain Jay');assert.equal(latest(watch,'gear').colour,null);
assert.equal(all(watch,'end').length,0);assert.equal(all(far,'end').length,0);
console.log('PASS simulated paintball clients receive deck notices and gear, only players receive effects and scores, and a client cannot submit a hit or a score.');

now+=COOLDOWN_MS;
const crew=entrants.map(p=>client(p.id,p.name,p.pose.pos,2,p.paintball24)),captain=crew[0],last=crew.at(-1);
const spectator=client('spectator',null,0,2,true),extra=client('extra',null,0,2,true);
await msg(captain,'start');
const joinMatch=latest(spectator,'notice').match;
for(const c of crew.slice(1))msg(c,'join',{match:joinMatch});
assert.equal(latest(captain,'state').capacity,24);
assert.equal(latest(captain,'state').players.length,24);
assert.equal(latest(spectator,'gear').colour,23);
assert.deepEqual(all(watch,'gear').filter(p=>p.colour>=12),[]);
assert.equal(all(watch,'state').length,0);
for(const c of [watch,extra]){msg(c,'join',{match:joinMatch});assert.equal(latest(c,'status').why,'full');}
now+=LOBBY_MS;game.tick();
msg(last,'fire',{dir:[1,0,0]});
assert.equal(latest(captain,'shot').colour,23);
assert.deepEqual(latest(captain,'shot').from,shotOrigin(last.pose));
now+=MATCH_MS;game.tick();
assert.deepEqual(latest(captain,'end').results.map(p=>p.colour),PALETTE.map((_,i)=>i));
assert.equal(all(watch,'end').length,0);
console.log('PASS the live adapter sends extended gear and scores to capable pages, filters legacy spectator gear, and ranks all 24 players.');

// Exercise the collision-only path using the same writer and on-disk reader as the built ship.
const scratch=await fs.mkdtemp('output/paintball-check-');
try{
 const writer=new PreparedWriter(),col=new Colliders(),wall=new T.Mesh(new T.BoxGeometry(.2,4,4),new T.MeshBasicMaterial());
 wall.position.set(3,1,0);col.addStatic(wall);col.commit();
 writer.array(new Float32Array([1,2,3])); // A graph array that a collision-only reader can skip.
 await writer.save(async(name,bytes)=>fs.writeFile(`${scratch}/${name}`,ArrayBuffer.isView(bytes)?bytes:new Uint8Array(bytes)),{source:{nodes:[]},colliders:writer.colliders(col)});
 const {colliders}=await readPreparedWorld(null,{collisionsOnly:true,fetchBytes:name=>fs.readFile(`${scratch}/${name}`)});
 assert.equal(colliders.triangles,col.triangles);
 const shapes=await loadPaintballCollision([],scratch);
 assert(Math.abs(shapes.wall([0,1,0],[6,1,0]).point[0]-2.9)<.001);
 assert.equal(shapes.wall([0,1,5],[6,1,5]),null);
}finally{for(const file of await fs.readdir(scratch))await fs.unlink(`${scratch}/${file}`);await fs.rmdir(scratch);}
console.log('PASS paintball loads solid collision from a prepared walk without loading its render graph.');
