import assert from 'node:assert/strict';
import * as T from 'three';
import {loadImage} from '@napi-rs/canvas';
import {createDLCat} from '../src/vendor/cosmo/DLCat.js';
import {Colliders} from '../src/walk/collision.js';
import {mergeSkinnedParts} from '../src/walk/merged-skin.js';
import {createWardrobe} from '../src/walk/wardrobe.js';
import {createPaintballGear,PAWS} from '../src/walk/paintball/gear.js';
import {PreparedWriter} from '../src/v2/prepared-codec.js';
import {readPreparedWorld} from '../src/v2/prepared-codec.public.js';
import {arenaSpots,createLivePaintball,paintballDeck,paintballFloors,paintballSpawns,respawnSpot} from '../server/paintball.mjs';
import {loadPaintballCollision} from '../server/paintball-collision.mjs';
import {LIFTS} from '../src/walk/lifts.js';
import {liftState} from '../src/walk/lift-motion.js';
import layout from '../src/plan/selected-layout.js';
import {plannedStanding} from '../src/v2/standing.js';
import {encodeHello} from '../src/walk/net/live.js';
import {V2_PLACES} from '../src/v2/wayfinding.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import {build} from './native-bundle.mjs';
import {createCrowdDraw} from '../src/walk/crowd-draw.js';
import {LEGACY_CAPACITY,PALETTE,LOBBY_MS,MATCH_MS,COOLDOWN_MS,OFF_DECK_MS,SHOT_MS,TAG_MS,GUARD_MS,ARENA_R,ARENA_FIRE_M,SPEED,GRAVITY,
 SCORE_CAP_MINUTES,createPaintballRules,lob,matchLimit,shotOrigin} from '../src/walk/paintball/rules.js';
import * as mainPaintball from './fixtures/paintball-main/paintball.mjs';
import {createPaintball} from '../src/walk/paintball/game.js';
import {createPaintball as createOldPaintball} from './fixtures/paintball-main/game.js';
import {WalkInput} from '../src/walk/input.js';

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

// Both server versions check the decoded string before parsing it.
const hello={m:'hello',v:2,layout:2,layoutIdentity:'a'.repeat(64),key:'b'.repeat(64),name:'毛🐈',hat:true,pass:'',invite:'sample'};
for(const name of ['Voyager','Voyager \u00e9 \u{1f431}']){
 const base={...hello,name},oldSize=JSON.stringify(base).length;
 for(let size=1004;size<=1025;size++){
  const fields={...base,pass:'x'.repeat(size-oldSize)},original=JSON.stringify(fields),sent=encodeHello(fields);
  assert.equal(original.length<=1024,sent.length<=1024);
  if(size<=1005){
   assert.equal(sent,JSON.stringify({...fields,paintball24:true}));
   assert.equal(sent.length,size+19);
   if(size===1005&&name!=='Voyager')assert(Buffer.byteLength(sent)>1024,'Unicode boundary differs from the byte limit');
  }else assert.equal(sent,original);
 }
}
for(const fields of [{...hello,pass:undefined,glyph:{wallet:'wallet',username:'毛🐈'}},{...hello,pass:undefined,otherside:true},{m:'hello',name:'Voyager'}])
 assert.deepEqual(JSON.parse(encodeHello(fields)),JSON.parse(JSON.stringify({...fields,paintball24:true})));
console.log('PASS ASCII and Unicode hellos keep Paintball 24 through 1,024 UTF-16 code units and preserve the original payload above that boundary.');

const arrival=[-135,floor(2),-52.5175106];
const entrants=Array.from({length:24},(_,i)=>({...player('paint'+i),paintball24:true,pose:foot(arrival)}));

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
assert.equal(latest(a,'state').spawn,undefined);assert.equal(latest(b,'state').spawn,undefined);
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

async function checkSharedStart(shapes,ship){
 const visitors=new Set(),identify=(pose,prev)=>paintballDeck(pose,prev,floors,lifts);let clock=0;
 const live=createLivePaintball({everyone:()=>visitors,send:(v,p)=>v.inbox.push(p),deck:identify,clock:()=>clock,loadCollision:async()=>shapes});
 const enter=(id,capable)=>{const v={id,name:id,ready:true,paintball24:capable,inbox:[]};visitors.add(v);live.observe(v,foot(arrival));return v;};
 const crew=entrants.map(p=>enter(p.id,true)),captain=crew[0],legacy=enter('legacy observer',false),spectator=enter('spectator',true);
 const replacement=enter('replacement',true),extra=enter('25th',true);
 await live.message(captain,{op:'start'});
 const match=latest(spectator,'notice').match,join=v=>live.message(v,{op:'join',match});
 crew.slice(1,12).forEach(join);join(legacy);assert.equal(latest(legacy,'status').why,'full');
 crew.slice(12).forEach(join);
 assert.equal(latest(captain,'state').capacity,24);
 assert.deepEqual(latest(captain,'state').players.map(p=>PALETTE[p.colour]),PALETTE);
 assert.equal(latest(spectator,'gear').colour,23);
 assert(all(legacy,'gear').every(p=>p.colour<12));
 join(extra);assert.equal(latest(extra,'status').why,'full');
 const departed=crew.pop();visitors.delete(departed);live.leave(departed);join(replacement);crew.push(replacement);
 clock=LOBBY_MS;live.tick();
 const starts=crew.map(c=>{const state=latest(c,'state');assert.equal(state.phase,'match');return state.spawn;});
 assert.equal(all(spectator,'state').length,0);assert.equal(all(legacy,'state').length,0);
 for(const [i,point] of starts.entries()){
  assert.deepEqual(shapes.stand(point),point);
  assert(plannedStanding(layout,...point));assert.equal(identify(foot(point)),2);
  for(const [x,,z] of starts.slice(0,i))assert(Math.hypot(x-point[0],z-point[2])>=1.25,'starts have separate footprints');
 }
 const fire=(c,allow)=>live.message(c,{op:'fire',dir:[1,0,0]},allow);
 let denied=0;
 const limited=()=>{denied++;return false;};
 const landed=(c,id,ok,allow)=>live.message(c,{op:'landed',match:id,ok},allow);
 landed(captain,match+1,true,limited);landed(captain,match,'true',limited);
 assert.equal(denied,2,'wrong match and malformed acknowledgments go through the limiter');
 fire(captain);assert.equal(all(captain,'shot').length,0,'Fire waits until the visitor lands');
 for(const [i,c] of crew.entries()){
  live.observe(c,foot(arrival)); // A pose sent before the start packet came in.
  landed(c,match,true,limited);fire(c);
  const shot=latest(captain,'shot');assert.equal(shot.colour,i);assert.deepEqual(shot.from,shotOrigin(foot(starts[i])));
 }
 assert.equal(denied,2,'matching landing acknowledgments bypass the empty budget');
 landed(captain,match,false,limited);assert.equal(denied,3,'a repeated acknowledgment is limited');
 assert.equal(latest(captain,'left'),undefined);
 assert.equal(all(captain,'shot').length,24);
 clock+=MATCH_MS;live.tick();
 const rows=latest(captain,'end').results;
 assert.equal(rows.length,25);assert.equal(rows.filter(p=>p.colour===23).length,2);
 assert.equal(all(legacy,'end').length,0);
 console.log(`PASS ${ship}: 24 entrants from one Arrival Hall spot got clear, separate starts and fired from them. Legacy entrant 13 and capable entrant 25 saw full. Turnover kept the departed result.`);

 clock+=COOLDOWN_MS;
 const [,expired,blocked,returning,early,late]=crew;
 for(const c of crew.slice(0,6))live.observe(c,foot(arrival));
 await live.message(captain,{op:'start'});
 const next=latest(spectator,'notice').match,startsFor=c=>all(c,'state').filter(p=>p.match===next&&p.spawn);
 for(const c of crew.slice(1,6))live.message(c,{op:'join',match:next});
 const cutoff=clock+LOBBY_MS,awayAt=cutoff-3000,otherFloor=foot([132,floor(3),0]);
 clock=awayAt;
 for(const c of [expired,returning,early,late])live.observe(c,otherFloor);
 clock=cutoff-1;live.observe(early,foot(arrival));
 clock=cutoff;live.tick();
 assert.equal(latest(expired,'state').phase,'match');assert.equal(startsFor(expired).length,0);
 assert.equal(startsFor(returning).length,0);assert.equal(startsFor(late).length,0);
 assert.equal(startsFor(early).length,1,'return before cutoff gets a normal start');
 landed(blocked,match,false,limited);
 assert.equal(latest(blocked,'left'),undefined,'a reply for an old round has no effect');
 landed(blocked,next,false,limited);
 assert.equal(latest(blocked,'left').why,'spawn');
 assert.equal(latest(captain,'state').players.length,5);

 clock=awayAt+OFF_DECK_MS;live.tick();
 assert.equal(latest(expired,'left'),undefined,'the existing grace period includes its final instant');
 live.observe(returning,foot(arrival));
 assert.equal(startsFor(returning).length,1,'return within grace gets the reserved match start');
 const returned=startsFor(returning)[0].spawn;
 assert.deepEqual(shapes.stand(returned),returned);
 for(const c of [captain,blocked,early]){
  const [x,,z]=startsFor(c)[0].spawn;
  assert(Math.hypot(x-returned[0],z-returned[2])>=1.25,'the deferred start has a separate footprint');
 }
 landed(returning,next,true,limited);
 const shots=all(captain,'shot').length;
 fire(returning,limited);assert.equal(all(captain,'shot').length,shots,'Fire still uses the shared budget');
 live.observe(returning,foot(arrival));
 fire(returning);assert.equal(all(captain,'shot').length,shots+1);
 assert.deepEqual(latest(captain,'shot').from,shotOrigin(foot(arrival)),'poses resume after a landing acknowledgment');
 assert.equal(startsFor(returning).length,1);

 clock++;live.observe(late,foot(arrival));live.tick();
 for(const c of [expired,late]){
  assert.equal(latest(c,'left').why,'off-deck');
  live.observe(c,foot(arrival));assert.equal(startsFor(c).length,0,'an expired member never gets a start');
 }
 assert.deepEqual(latest(captain,'state').players.map(p=>p.id),[captain.id,returning.id,early.id]);
 console.log(`PASS ${ship}: off-deck grace survives match start, timely returns land once, and empty rate budgets cannot strand a placement.`);
}

// Use Cosmo's real meshes, including the merged clothing draws used by the public walk.
const catSource=await fs.readFile('src/vendor/cosmo/DLCat.js','utf8');
T.Cache.enabled=true;
for(const {dataUri} of JSON.parse(catSource.match(/var images = (.*);/)[1]))T.Cache.add('image:'+dataUri,await loadImage(dataUri));
for(const [outfit,merge] of [['bomber',true],['default',true],['bomber',false],['default',false]]){
 const asset=await createDLCat({height:1.75}),bones=new Map(),body=new T.Group();body.add(asset.root);
 const nameOf=o=>o.userData.originalName??o.name;
 asset.root.traverse(o=>{if(o.isBone)bones.set(nameOf(o),o);});
 let merged=merge?mergeSkinnedParts(asset.meshes):null;
 const walker={body,figure:{asset,bones},reskin(change){
  merged?.dispose();change();if(merge)merged=mergeSkinnedParts(asset.meshes);
 }};
 // An ordinary remote walker has no locally selected wardrobe before it receives gear.
 if(outfit==='bomber'){
  walker.wardrobe=createWardrobe(walker.figure,{reskin:walker.reskin});walker.wardrobe.set(outfit);
 }
 const clothes=asset.meshes.filter(o=>['hoodie.001','hoodie.002','Cylinder','NurbsPath','shot'].includes(nameOf(o)));
 assert.equal(clothes.length,5);
 const materials=new Set(clothes.map(o=>o.material));if(walker.wardrobe)materials.add(walker.wardrobe.jacket.material);
 const drawn=()=>{const list=[];body.traverseVisible(o=>{if(o.isMesh)list.push(o);});return list;};
 const names=()=>drawn().map(o=>o.name).sort(),before=names();
 assert(drawn().some(o=>materials.has(o.material)));
 const gear=createPaintballGear(walker,PALETTE[0]);gear.update();
 assert.equal(walker.wardrobe.outfit,outfit);assert.equal(gear.root.parent,body);
 assert(!drawn().some(o=>materials.has(o.material)),outfit+': no clothing draws through the gear');
 assert(drawn().some(o=>nameOf(o)==='shoes.001'),'shoes stay on');
 // The suit is the clothes' own shells on their skeleton, drawn in their place and recoloured in place.
 const hoodie=clothes.find(o=>nameOf(o)==='hoodie.001'),shells=()=>{const list=[];asset.root.traverse(o=>{if(o.isSkinnedMesh&&/^Paintball_/.test(o.name))list.push(o);});return list;};
 assert.equal(shells().length,2);
 assert(shells().every(o=>o.skeleton===hoodie.skeleton&&o.parent===hoodie.parent&&drawn().includes(o)),outfit+': the suit draws on the hoodie skeleton');
 gear.paint(PALETTE[2]);assert(shells().some(o=>o.material.color.getHexString()===PALETTE[2].slice(1)));gear.paint(PALETTE[0]);
 walker.wardrobe.set(outfit==='default'?'bomber':'default');
 assert(!drawn().some(o=>materials.has(o.material)||o.name==='Wardrobe_bomber'),'changing the selected outfit keeps it hidden');
 walker.wardrobe.set(outfit);
 gear.dispose();assert.equal(gear.root.parent,null);assert.equal(walker.wardrobe.outfit,outfit);assert.deepEqual(names(),before);
 assert.equal(shells().length,0,outfit+': out of the gear, none of the suit is left');
 walker.wardrobe.dispose();merged?.dispose();asset.dispose();
}
// A visitor drawn in the crowd (crowd-draw.js: the near tier's batched draws) on the real walker: suited, the crowd
// draws no clothes of theirs and nothing of theirs draws on its own; out of the suit, one copy of their clothes.
{const file=path.resolve(`output/check-walker/paintball-crowd.${process.pid}.mjs`);await fs.mkdir(path.dirname(file),{recursive:true});
 const bundle=await build({entryPoints:['src/walk/avatar.js'],bundle:true,format:'esm',platform:'node',external:['three'],write:false,target:'es2022',logLevel:'error'});
 await fs.writeFile(file,bundle.outputFiles[0].text);
 let createWalker,WALKER;try{({createWalker,WALKER}=await import('file://'+file.replaceAll('\\','/')));}finally{await fs.rm(file,{force:true});}
 const motion=JSON.parse(await fs.readFile('src/walk/assets/ecctrl-locomotion.json','utf8'));
 const scene=new T.Scene(),crowd=createCrowdDraw(scene,{slots:2}),camera=new T.PerspectiveCamera(60,16/9,.1,100);camera.updateMatrixWorld();
 const w=await createWalker(createDLCat,motion,{mergeDraws:true,cacheBones:true});scene.add(w.holder);w.holder.position.set(0,0,-6);crowd.add(w);
 const w2=await createWalker(createDLCat,motion,{mergeDraws:true,cacheBones:true});scene.add(w2.holder);w2.holder.position.set(1,0,-6);crowd.add(w2);
 const m=crowd.members[0],m2=crowd.members[1],base={speed:0,grounded:true,stance:'stand',jumpCount:1,jumpS:-1,turnRate:0,accel:0,rise:0};
 const frame=()=>{for(const x of [w,w2])x.update(1/60,base);crowd.update(camera);scene.updateMatrixWorld();};
 const shown=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
 const clothes=['clothes','Wardrobe_bomber'];
 // Their copies in the crowd's draws (each holds a row per visitor drawn), and their own skinned meshes still shown.
 const crowdCopies=(names,member=m)=>[...crowd.groups.values()].filter(g=>g.mesh.visible&&names.includes(g.mesh.material.name))
  .reduce((n,g)=>n+[...g.slots.slice(0,g.count)].filter(s=>s===member.slot).length,0);
 const ownSkins=()=>{let n=0;w.holder.traverse(o=>{if(o.isSkinnedMesh&&shown(o))n++;});return n;};
 for(let i=0;i<3;i++)frame();
 assert.equal(crowdCopies(clothes),1);assert.equal(ownSkins(),0);
 const gear=createPaintballGear(w,PALETTE[1]);gear.update();assert.equal(ownSkins(),0,'suiting up hands the new merge to the crowd at once');
 for(let i=0;i<3;i++){frame();gear.update();}
 assert.equal(crowdCopies(clothes),0,'a suited visitor in the crowd draws no hoodie, bomber or shorts');
 assert.equal(ownSkins(),0,'nothing of theirs draws on its own');assert.equal(crowdCopies(['body']),1);
 // The suit in the crowd: each shell once, the team's in a draw of its colour. Another colour draws in its own, and a
 // repaint (tagged out) moves the player to that colour's draw.
 const team=c=>'Paintball_suit_'+c.slice(1),drawOf=c=>[...crowd.groups.values()].find(g=>g.mesh.visible&&g.mesh.material.name===team(c));
 const gear2=createPaintballGear(w2,PALETTE[0]);for(let i=0;i<3;i++){frame();gear.update();gear2.update();}
 assert.equal(crowdCopies(['Paintball_kit']),1,'a suited visitor in the crowd draws their suit');assert.equal(crowdCopies([team(PALETTE[1])]),1);
 assert.equal(crowdCopies([team(PALETTE[0])]),0);assert.equal(crowdCopies([team(PALETTE[0])],m2),1,'another colour, another draw');
 assert.equal(crowdCopies(['Paintball_kit'],m2),1);
 for(const c of [PALETTE[0],PALETTE[1]])assert.equal(drawOf(c).mesh.material.color.getHexString(),c.slice(1));
 gear.paint(PALETTE[2]);frame();
 assert.equal(crowdCopies([team(PALETTE[1])]),0);assert.equal(crowdCopies([team(PALETTE[2])]),1,'repainted, the crowd draws the new colour');
 assert.equal(drawOf(PALETTE[2]).mesh.material.color.getHexString(),PALETTE[2].slice(1));
 gear2.dispose();
 gear.dispose();assert.equal(ownSkins(),0,'out of the suit, the crowd takes their clothes back at once');
 for(let i=0;i<3;i++)frame();
 assert.equal(crowdCopies(clothes),1,'out of the suit, one copy of their clothes');assert.equal(ownSkins(),0);assert.equal(crowdCopies(['body']),1);
 assert.equal(crowdCopies(['Paintball_kit',team(PALETTE[0]),team(PALETTE[1]),team(PALETTE[2])]),0,'out of the suit, none of it');
 assert.equal(crowdCopies(clothes,m2),1);assert.equal(crowdCopies(['Paintball_kit',team(PALETTE[0])],m2),0);
 console.log('PASS a suited visitor drawn in the crowd shows no hoodie, bomber or shorts but their suit, in a draw of their colour that follows a repaint, and out of the suit draws one copy of their clothes and none of it.');
 // Suited and on his feet, his paws hold the marker up (gear.js, avatar.js poseArms): the right on its grip, the left
 // under its fore end, its barrel along his heading (a little low), standing, walking, running and crouched. The pose goes
 // on only with a rig solve, so a frame without one remakes none of his matrices; resting, he lets it hang; out of the
 // suit his next solve gives his arms back to the walk, as an unsuited cat's.
 {const gear=createPaintballGear(w,PALETTE[1]),marker=gear.root.getObjectByName('Paintball_marker'),at=new T.Vector3(),q=new T.Quaternion(),ahead=new T.Vector3();
  const palm=s=>w.figure.bones.get('palm.02.'+s).getWorldPosition(new T.Vector3()),settle=(s,n=30)=>{for(let i=0;i<n;i++){w.update(1/60,{...base,...s});gear.update();scene.updateMatrixWorld();}};
  w.holder.rotation.y=.8;
  for(const [what,s] of [['standing',{}],['walking',{speed:WALKER.walk}],['running',{speed:WALKER.run}],['crouched',{stance:'crouch'}]]){
   settle(s);assert(w.armsPosed,what+': held up');
   const barrel=new T.Vector3(0,0,1).applyQuaternion(marker.getWorldQuaternion(q)),angle=barrel.angleTo(ahead.set(0,0,1).applyQuaternion(w.holder.quaternion));
   assert(angle<5*Math.PI/180,what+': the barrel points along his heading, '+(angle*180/Math.PI).toFixed(1)+' degrees off');
   assert(palm('R').distanceTo(at.fromArray(PAWS.R.at).applyMatrix4(marker.matrixWorld))<.01,what+': the right paw on the grip');
   assert(palm('L').distanceTo(at.fromArray(PAWS.L.at).applyMatrix4(marker.matrixWorld))<.02,what+': the left paw under the fore end');
  }
  // Aimed (your own cat, at the crosshair's way: game.js), it turns to the point within his arms' reach; aimed behind him
  // it is held ahead, whichever way round.
  const turned=yaw=>{gear.aim(ahead.set(Math.sin(.8+yaw)*25,1,Math.cos(.8+yaw)*25).add(w.holder.position));settle({},5);
   const barrel=new T.Vector3(0,0,1).applyQuaternion(marker.getWorldQuaternion(q));return Math.atan2(barrel.x,barrel.z)-.8;};
  assert(Math.abs(turned(.6)-.6)<.03,'aimed, the barrel turns to the point');
  for(const yaw of [Math.PI-.02,-Math.PI+.02])assert(Math.abs(turned(yaw))<.05,'aimed behind him, the barrel is held ahead');
  gear.aim(null);settle({},5);
  // (small on screen, another visitor's rig solves at 20 fps: remotes.js)
  let between=0;for(let i=0;i<12;i++){const made=w.matrices.made,solves=w.update(1/60,{...base,solveEvery:.05});gear.update();crowd.update(camera);scene.updateMatrixWorld();
   if(!solves){between++;assert.equal(w.matrices.made,made,'held, a frame without a solve remakes none of his matrices');}}
  assert(between>=6);
  settle({rest:{kind:'sit',weight:1,seatHeight:w.hipHeight}},5);assert(!w.armsPosed,'seated, the marker hangs from his paw');
  settle({},5);assert(w.armsPosed);
  gear.dispose();const solves=w.update(1/60,{...base,solveEvery:.05});
  assert(solves>0&&!w.armsPosed&&w.poseArms===undefined,'out of the suit he solves at once, his arms his own');
  assert(palm('R').y<w.holder.position.y+.8,'his paws back down at his sides');
  w.holder.rotation.y=0;for(let i=0;i<3;i++)frame();}
 {const pair=[await createWalker(createDLCat,motion),await createWalker(createDLCat,motion)],gear=createPaintballGear(pair[0],PALETTE[3]);
  const arms=['upper_arm','forearm','hand'].flatMap(n=>['L','R'].map(s=>n+'.'+s));
  const apart=()=>Math.max(...arms.map(n=>pair[0].figure.bones.get(n).quaternion.angleTo(pair[1].figure.bones.get(n).quaternion)));
  for(let i=0;i<20;i++){for(const x of pair)x.update(1/60,{...base,speed:WALKER.walk});gear.update();}
  assert(apart()>.3);gear.dispose();for(const x of pair)x.update(1/60,{...base,speed:WALKER.walk});
  // (within a thousandth of a radian: a suited cat's walk differs from an unsuited one's by about that, his arms never
  // posed at all)
  assert(apart()<1e-3,'out of the suit his arms are an unsuited cat\'s');for(const x of pair){x.wardrobe?.dispose();x.dispose();}}
 w.wardrobe?.dispose();w2.wardrobe?.dispose();}
console.log('PASS suited on his feet, a cat holds the marker up with both paws, its barrel along his heading, standing, walking, running and crouched; held, a frame without a rig solve remakes nothing; seated it hangs; out of the suit his arms are his own again.');
T.Cache.clear();T.Cache.enabled=false;
console.log('PASS paintball suppresses the hoodie, bomber and shorts in merged and separate draws, keeps shoes on and restores the selected outfit.');

// Exercise the collision-only path using the same writer and on-disk reader as the built ship.
const scratch=await fs.mkdtemp('output/paintball-check-');
try{
 const writer=new PreparedWriter(),col=new Colliders(),wall=new T.Mesh(new T.BoxGeometry(.2,4,4),new T.MeshBasicMaterial());
 wall.position.set(3,1,0);col.addStatic(wall);
 const [x,y,z]=arrival;
 const pad=new T.Mesh(new T.BoxGeometry(12,1,12),new T.MeshBasicMaterial());pad.position.set(x+2,y-.5,z);col.addStatic(pad);
 const barrier=new T.Mesh(new T.BoxGeometry(.4,2,3),new T.MeshBasicMaterial());barrier.position.set(x+1.25,y+1,z);col.addStatic(barrier);
 col.commit();
 writer.array(new Float32Array([1,2,3])); // A graph array that a collision-only reader can skip.
 await writer.save(async(name,bytes)=>fs.writeFile(`${scratch}/${name}`,ArrayBuffer.isView(bytes)?bytes:new Uint8Array(bytes)),{source:{nodes:[]},colliders:writer.colliders(col)});
 const {colliders}=await readPreparedWorld(null,{collisionsOnly:true,fetchBytes:name=>fs.readFile(`${scratch}/${name}`)});
 assert.equal(colliders.triangles,col.triangles);
 const shapes=await loadPaintballCollision([],scratch);
 assert(Math.abs(shapes.wall([0,1,0],[6,1,0]).point[0]-2.9)<.001);
 assert.equal(shapes.wall([0,1,5],[6,1,5]),null);
 assert(shapes.stand(arrival));
 assert.equal(shapes.stand([x+1.25,y,z]),null,'floor with a wall in the capsule');
 assert.equal(shapes.stand([x+7.9,y,z]),null,'floor edge under the capsule');
 assert.equal(shapes.stand([x+10,y,z]),null,'no supporting floor');
 await checkSharedStart(shapes,'prepared collision fixture');
}finally{for(const file of await fs.readdir(scratch))await fs.unlink(`${scratch}/${file}`);await fs.rmdir(scratch);}
assert.equal(paintballSpawns([['entrant',arrival]],()=>true,()=>null),null,'an arena with no clear footprint has no starts');
const entry=V2_PLACES.find(p=>p.id==='d02-arrival-1').at;
const fallback=paintballSpawns([['entrant',[entry[0],floor(3),entry[2]]]],at=>at[1]===floor(2),
 at=>at.every((v,i)=>v===entry[i])?at:null);
assert.deepEqual(fallback.get('entrant'),entry,'fallback uses a public landing on the assigned deck only');

const closed=[];
const blocked=createPaintballRules({spawns:()=>null,emit:e=>closed.push(e)});
assert.deepEqual(blocked.start(entrants[0],start),{});
assert.deepEqual(blocked.join(entrants[1],blocked.decks.get(2).id,start),{});
blocked.tick(round);
assert.equal(closed.at(-1).why,'spawn');assert.equal(blocked.membership.size,0);
console.log('PASS empty spawn searches close the lobby safely, and off-deck positions fall back to a public landing on the match deck.');

// Tag-outs, when every page sent tags (game.js): out for TAG_MS, balls pass through, back in elsewhere with GUARD_MS.
{
 const people=new Map(),events=[],asked=[];
 const rules=createPaintballRules({player:id=>people.get(id),emit:e=>events.push(e),spawns:(m,only)=>{
  asked.push(only??null);return new Map([...(only??m.players.keys())].map(id=>[id,only?[20,0,5]:people.get(id).pose.pos]));}});
 const join=(id,x,tags=true)=>{const p={id,name:id,deck:2,paintball24:true,tags,pose:{pos:[x,0,0],grounded:true}};people.set(id,p);return p;};
 const [a,b,c]=[join('a',0),join('b',5),join('c',-5)];
 assert.deepEqual(rules.start(a,0),{});const m=rules.decks.get(2);
 assert.deepEqual(m.arena,{at:[0,0,0],r:ARENA_R},'the arena is round where the host started');
 rules.join(b,m.id,1);rules.join(c,m.id,1);rules.tick(LOBBY_MS);
 assert.equal(m.phase,'match');assert.equal(m.tagging,true);
 let now=LOBBY_MS;assert(rules.fire(a,[1,0,0],now));rules.tick(now+300);
 const out=m.players.get('b').out;assert.equal(m.players.get('a').score,1);assert(out>now&&out<=now+300+TAG_MS);
 assert.equal(rules.fire(b,[-1,0,0],now+400),false,'a tagged player cannot fire');
 assert(rules.fire(a,[1,0,0],now+500));rules.tick(now+900);
 assert.equal(m.players.get('a').score,1,'balls pass through a tagged player');
 rules.tick(out);const back=events.filter(e=>e.op==='state'&&e.respawn).at(-1);
 assert.deepEqual(asked.at(-1),['b']);assert.deepEqual(back.starts.get('b'),[20,0,5]);assert.equal(m.players.get('b').out,null);
 people.get('b').pose={pos:[20,0,5],grounded:true};now=out;
 // (aimed a little high: the ball drops over 20 m)
 const lob=[20,.08*20.6,5].map((v,_,d)=>v/Math.hypot(...d));
 assert(rules.fire(a,lob,now+10));rules.tick(now+900);assert.equal(m.players.get('a').score,1,'protected after coming back');
 assert(rules.fire(a,lob,now+GUARD_MS+10));rules.tick(now+GUARD_MS+900);assert.equal(m.players.get('a').score,2,'fair game once protection ends');
 people.get('c').pose={pos:[ARENA_FIRE_M+1,0,0],grounded:true};
 assert.equal(rules.fire(c,[1,0,0],now+GUARD_MS+1000),false,'nobody fires from outside the arena');
 // One page without tags: everyone plays today's rules (no tag-outs, no arena limit).
 const mixed=createPaintballRules({player:id=>people.get(id),spawns:m=>new Map([...m.players.keys()].map(id=>[id,people.get(id).pose.pos]))});
 const [d,e,f]=[join('d',0),join('e',5),join('f',-5,false)];for(const p of [d,e,f])p.deck=4;
 mixed.start(d,0);const n=mixed.decks.get(4);mixed.join(e,n.id,1);mixed.join(f,n.id,1);mixed.tick(LOBBY_MS);
 assert.equal(n.tagging,false);assert(mixed.fire(d,[1,0,0],LOBBY_MS));mixed.tick(LOBBY_MS+300);
 assert.equal(n.players.get('d').score,1);assert.equal(n.players.get('e').out,null);
 assert(mixed.fire(e,[-1,0,0],LOBBY_MS+400),'without tags a hit player keeps firing');
 console.log('PASS tag-outs: a tag takes the player out, balls pass through them, they come back elsewhere protected, the arena bounds firing, and one page without tags keeps today\'s rules.');
}

// The server: starts spread over the arena; a fresh start after a tag never ends a match for a page that cannot take it.
{
 const visitors=new Set();let clock=0;
 const shapes={update(){},wall:()=>null,stand:at=>at};
 const live=createLivePaintball({everyone:()=>visitors,send:(v,p)=>v.inbox.push(p),deck:()=>2,clock:()=>clock,loadCollision:async()=>shapes});
 const enter=id=>{const v={id,name:id,ready:true,paintball24:true,inbox:[]};visitors.add(v);live.observe(v,{pos:[0,0,0],grounded:true});return v;};
 const [a,b,c]=['host','guest','third'].map(enter);
 await live.message(a,{op:'start',tags:true});const id=latest(b,'notice').match;
 for(const v of [b,c])live.message(v,{op:'join',match:id,tags:true});
 for(clock=50;clock<LOBBY_MS;clock+=50)live.tick(clock);
 clock=LOBBY_MS;live.tick(clock);
 const starts=[a,b,c].map(v=>latest(v,'state').spawn);assert(latest(a,'state').tagging);
 for(const [i,p] of starts.entries())for(const q of starts.slice(0,i))assert(Math.hypot(p[0]-q[0],p[2]-q[2])>=6,'starts spread over the arena');
 for(const v of [a,b,c])live.message(v,{op:'landed',match:id,ok:true});
 for(const [i,v] of [a,b,c].entries())live.observe(v,{pos:starts[i],grounded:true});
 const from=shotOrigin({pos:starts[0]}),to=[starts[1][0],starts[1][1]+.9,starts[1][2]],d=Math.hypot(to[0]-from[0],to[2]-from[2]);
 const v2=SPEED*SPEED,pitch=Math.atan((v2-Math.sqrt(v2*v2-GRAVITY*(GRAVITY*d*d+2*(to[1]-from[1])*v2)))/(GRAVITY*d));
 const dir=[(to[0]-from[0])/d*Math.cos(pitch),Math.sin(pitch),(to[2]-from[2])/d*Math.cos(pitch)];
 live.message(a,{op:'fire',dir});clock+=1500;live.tick(clock);
 assert.equal(latest(a,'state').players.find(p=>p.id==='guest').out,true,'the tagged player is marked out');
 clock+=TAG_MS;live.tick(clock);
 assert(latest(b,'state').spawn,'a fresh start after the tag');
 live.message(b,{op:'landed',match:id,ok:false});assert.equal(latest(b,'left'),undefined,'a refused fresh start does not end the match');
 clock+=TAG_MS*3;live.tick(clock);
 // Tagged again and never answering the fresh start: back in after LANDED_MS all the same.
 live.observe(b,{pos:starts[1],grounded:true});live.message(a,{op:'fire',dir});clock+=1500;live.tick(clock);clock+=TAG_MS;live.tick(clock);
 assert(latest(b,'state').spawn);clock+=6000;live.tick(clock);
 const colour=latest(b,'state').players.find(p=>p.id==='guest').colour,before=all(a,'shot').filter(s=>s.colour===colour).length;
 live.message(b,{op:'fire',dir:[1,0,0]});
 assert.equal(all(a,'shot').filter(s=>s.colour===colour).length,before+1,'unanswered, the page is back in');
 console.log('PASS the server spreads starts over the arena, marks tagged players out, and a refused or unanswered fresh start leaves them in the match.');
}

// Review of #783 (Astra): starts sized to the crowd and never sent somewhere blocked, nobody ejected for a declined start,
// the shared lob from any stance, no score from a tagged shooter's ball, firing ends protection, no occupied fresh starts.
{
 const open=new Set(),blocked=new Set(),key=at=>at.map(v=>v.toFixed(2)).join(',');
 const nn=starts=>starts.map((p,i)=>Math.min(...starts.filter((_,j)=>j!==i).map(q=>Math.hypot(p[0]-q[0],p[2]-q[2]))));
 const flatFloor=at=>blocked.has(key(at))?null:(open.add(key(at)),at);
 const spots=arenaSpots([0,0,0],()=>true,flatFloor);
 const crowd=Array.from({length:24},(_,i)=>['p'+i,[0,0,0]]),wide=[...paintballSpawns(crowd,()=>true,flatFloor,spots,[0,0,0]).values()];
 assert.equal(wide.length,24);assert(Math.min(...nn(wide))>=7,'24 starts at least 7 m apart, got '+Math.min(...nn(wide)).toFixed(1));
 const pair=[...paintballSpawns([['a',[0,0,0]],['b',[0,0,0]]],()=>true,flatFloor,spots,[0,0,0]).values()];
 const apart=Math.hypot(pair[0][0]-pair[1][0],pair[0][2]-pair[1][2]);assert(apart>=6&&apart<=20,'two players start near each other, got '+apart.toFixed(1));
 // The shared lob carries a ball from the shooter's own stance into a target 18 m off (rules.js ballAt).
 for(const stance of ['stand','crouch']){
  const from=shotOrigin({pos:[0,0,0],stance}),to=[18,.9,4],dir=lob(from,to);assert(dir,'reachable');
  const t=Math.hypot(to[0]-from[0],to[2]-from[2])/(SPEED*Math.hypot(dir[0],dir[2]));
  const y=from[1]+dir[1]*SPEED*t-GRAVITY*t*t/2;assert(Math.abs(y-to[1])<1e-6,'the arc passes through the aim point ('+stance+')');
 }
 assert.equal(lob([0,1,0],[80,1,0]),null,'out of reach in one flight');
 // A start blocked after the survey moves to a clear spot; a declined start leaves the player in the match where they were.
 const visitors=new Set();let clock=0;
 const shapes={update(){},wall:()=>null,stand:flatFloor};
 const live=createLivePaintball({everyone:()=>visitors,send:(v,p)=>v.inbox.push(p),deck:()=>2,clock:()=>clock,loadCollision:async()=>shapes});
 const enter=id=>{const v={id,name:id,ready:true,paintball24:true,inbox:[]};visitors.add(v);live.observe(v,{pos:[0,0,0],grounded:true});return v;};
 const [h,g]=['host','guest'].map(enter);
 await live.message(h,{op:'start',tags:true});const id=latest(g,'notice').match;live.message(g,{op:'join',match:id,tags:true});
 for(clock=50;clock<LOBBY_MS;clock+=50)live.tick(clock);
 for(const s of arenaSpots([0,0,0],()=>true,at=>at))if(Math.hypot(s[0],s[2])<=10)blocked.add(key(s)); // every spot near the host, blocked late
 clock=LOBBY_MS;live.tick(clock);
 const [sh,sg]=[h,g].map(v=>latest(v,'state').spawn);
 assert(sh&&sg,'both still get starts');assert(!blocked.has(key(sh))&&!blocked.has(key(sg)),'never a blocked start');
 live.message(g,{op:'landed',match:id,ok:false});assert.equal(latest(g,'left'),undefined,'a declined start does not eject');
 blocked.clear();
 // A tagged shooter's ball in the air does not score; firing ends a fresh start's protection.
 const people=new Map(),rules=createPaintballRules({player:i=>people.get(i),spawns:(m,only)=>new Map([...(only??m.players.keys())].map(i=>[i,people.get(i).pose.pos]))});
 const p=(i,x)=>{const q={id:i,name:i,deck:2,paintball24:true,tags:true,pose:{pos:[x,0,0],grounded:true}};people.set(i,q);return q;};
 const [a,b,c]=[p('a',0),p('b',12),p('c',-6)];rules.start(a,0);const m=rules.decks.get(2);rules.join(b,m.id,1);rules.join(c,m.id,1);rules.tick(LOBBY_MS);
 let now=LOBBY_MS;assert(rules.fire(a,lob(shotOrigin(a.pose),[12,.9,0]),now));
 assert(rules.fire(c,[1,0,0],now+5));rules.tick(now+300);assert.equal(m.players.get('a').out!==null,true,'a tagged by c');
 rules.tick(now+1200);assert.equal(m.players.get('a').score,0,"a's ball in the air when a was tagged does not score");
 now=m.players.get('a').out;rules.tick(now);const guard=m.players.get('a').guard;assert(guard>now);
 assert(rules.fire(a,[1,0,0],now+10));assert(m.players.get('a').guard<=now+10,'firing ends the protection');
 // A fresh start never lands on someone else.
 assert.equal(respawnSpot([[0,0,0],[30,0,0]],[[30,0,1]],()=>true,at=>at)?.[0],0,'the spot next to someone is skipped');
 assert.equal(respawnSpot([[30,0,0]],[[30,0,1]],()=>true,at=>at),null,'no fresh start onto a player');
 console.log('PASS starts fit the crowd (24 at least 7 m apart, 2 within 20 m), are re-checked as they go out and never eject; the shared lob hits from any stance; a tagged shooter scores nothing; firing ends protection; fresh starts avoid players.');
}

// Review of #783, second reading (Astra): placements retry, carry their own ids and settle on the page's real pose;
// fallback starts stay in the arena; hits resolve in time order; floor checks keep to a budget a tick.
{
 const d2=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
 let closed=false,calls=0;const floorAt=at=>{calls++;return closed&&d2(at,[0,0,0])>1?null:at;};
 const visitors=new Set();let clock=0;
 const live=createLivePaintball({everyone:()=>visitors,send:(v,p)=>v.inbox.push(p),deck:()=>2,clock:()=>clock,
  loadCollision:async()=>({update(){},wall:()=>null,stand:floorAt})});
 const enter=(id,at)=>{const v={id,name:id,ready:true,paintball24:true,inbox:[]};visitors.add(v);live.observe(v,{pos:at,grounded:true});return v;};
 const host=enter('host',[0,0,0]),guest=enter('guest',[75,0,0]);
 await live.message(host,{op:'start',tags:true});const id=latest(guest,'notice').match;live.message(guest,{op:'join',match:id,tags:true});
 for(clock=50;clock<LOBBY_MS;clock+=50)live.tick(clock);
 closed=true;let most=0;
 for(clock=LOBBY_MS;clock<LOBBY_MS+8000;clock+=50){calls=0;live.tick(clock);most=Math.max(most,calls);}
 assert(most<=8,'floor checks keep to the budget a tick, got '+most);
 const start=c=>all(c,'state').findLast(s=>s.spawn);
 const hostStart=start(host);assert(hostStart,'the host is placed');live.message(host,{op:'landed',match:id,ok:true,place:hostStart.place});
 assert.equal(start(guest),undefined,'no clear start yet: the guest is not sent anywhere blocked');
 closed=false;
 for(let i=0;i<400&&!start(guest);i++){clock+=50;live.tick(clock);}
 const offer=start(guest);assert(offer,'the floor reopens: the guest is offered a start again');
 assert(d2(offer.spawn,[0,0,0])<=26,'inside the arena');
 live.message(guest,{op:'landed',match:id,ok:true,place:offer.place+1000});
 live.message(guest,{op:'fire',dir:[1,0,0]});assert.equal(all(host,'shot').length,0,'a reply naming another placement settles nothing');
 // Unanswered: after PLACE_MS the page is where its own latest pose says, not at the start it never took.
 live.observe(guest,{pos:[5,0,5],grounded:true});clock+=4100;live.tick(clock);
 live.message(guest,{op:'fire',dir:[1,0,0]});
 assert.deepEqual(latest(host,'shot').from,shotOrigin({pos:[5,0,5]}),'the shot leaves from where the page is');
 // A fallback start is inside the arena however far the player stood.
 const far=paintballSpawns([['g',[75,0,0]]],()=>true,at=>at,[],[0,0,0]).get('g');assert(d2(far,[0,0,0])<=26,'fallback start inside the arena');
 // Hits in time order: C tags A before A's earlier-fired ball reaches B, so that ball scores nothing.
 const people=new Map(),events=[],rules=createPaintballRules({player:i=>people.get(i),emit:e=>events.push(e),
  spawns:(m,only)=>new Map([...(only??m.players.keys())].map(i=>[i,people.get(i).pose.pos]))});
 const p=(i,x)=>{const q={id:i,name:i,deck:2,paintball24:true,tags:true,pose:{pos:[x,0,0],grounded:true}};people.set(i,q);return q;};
 const [a,b,c]=[p('a',0),p('b',12),p('c',-3)];rules.start(a,0);const m=rules.decks.get(2);rules.join(b,m.id,1);rules.join(c,m.id,1);rules.tick(LOBBY_MS);
 const t=LOBBY_MS;assert(rules.fire(a,lob(shotOrigin(a.pose),[12,.9,0]),t));assert(rules.fire(c,lob(shotOrigin(c.pose),[0,.9,0]),t+200));
 rules.tick(t+1000);
 assert.equal(m.players.get('c').score,1);assert.equal(m.players.get('a').score,0,"a was tagged first: its ball scores nothing");
 const aBall=events.find(e=>e.op==='impact'&&e.shot.by==='a');assert(aBall&&!aBall.scored,'an uncounted hit is marked so');
 // A shot refused (no direction) does not end the protection of a fresh start.
 const back=m.players.get('a').out;rules.tick(back);const guard=m.players.get('a').guard;
 assert.equal(rules.fire(a,[0,0,0],back+10),false);assert.equal(m.players.get('a').guard,guard,'a refused shot keeps the protection');
 console.log('PASS placements retry until clear, ignore replies for other placements, settle on the page\'s own pose, and keep to 8 floor checks a tick; fallback starts stay in the arena; hits resolve in time order and an uncounted hit says so; a refused shot keeps protection.');
}

// Review of #783, third reading (Astra): turns rotate and a search is bounded; offers avoid where others stand; the deck
// and the off-deck timer follow an open placement; each offer has a fresh id; a fresh start is queued with no spots.
{
 const d2=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]),up=6;
 let floor=at=>at;const visitors=new Set();let clock=0;
 const live=createLivePaintball({everyone:()=>visitors,send:(v,p)=>v.inbox.push(p),deck:p=>p.pos[1]>up/2?3:2,clock:()=>clock,
  loadCollision:async()=>({update(){},wall:()=>null,stand:at=>floor(at)})});
 const enter=(id,at=[0,0,0])=>{const v={id,name:id,ready:true,paintball24:true,inbox:[]};visitors.add(v);live.observe(v,{pos:at,grounded:true});return v;};
 const offerOf=c=>all(c,'state').findLast(s=>s.spawn),go=ms=>{for(const end=clock+ms;clock<end;){clock+=50;live.tick(clock);}};
 // A stale floor (half the surveyed spots blocked at kickoff) and 24 #776-style pages: every one gets an offer or is
 // let go within about 2 s, none held for long.
 const crowd=Array.from({length:24},(_,i)=>enter('p'+i));
 await live.message(crowd[0],{op:'start',tags:true});const id=latest(crowd[1],'notice').match;for(const c of crowd.slice(1))live.message(c,{op:'join',match:id,tags:true});
 for(clock=50;clock<LOBBY_MS;clock+=50)live.tick(clock);
 floor=at=>Math.round(at[0]+at[2])%2?null:at;go(2600);
 const fresh=new Set();live.observe(crowd[23],{pos:[0,0,0],grounded:true});
 for(const c of crowd){const o=offerOf(c);if(o)fresh.add(c.id);}
 assert(fresh.size>=20,'most starts offered within 2.6 s, got '+fresh.size);
 for(const c of crowd)live.message(c,{op:'fire',dir:[1,0,0]});
 assert.equal(new Set(all(crowd[0],'shot').map(s=>s.colour)).size+crowd.filter(c=>offerOf(c)).length>=24,true,'nobody is held unable to play');
 // An offer never goes where someone already stands, even someone with an open offer of their own elsewhere.
 for(const c of crowd)for(const o of crowd)if(c!==o&&offerOf(c)&&offerOf(o))assert(d2(offerOf(c).spawn,offerOf(o).spawn)>=1.5,'separate offers');
 for(const c of crowd){visitors.delete(c);live.leave(c);}
 // Deck and the off-deck timer follow an open placement: a page posing upstairs while its offer is out is removed after
 // the grace, and one that declines from upstairs cannot fire on the match's deck.
 floor=at=>at;go(MATCH_MS);clock+=COOLDOWN_MS;
 const [a,b,c,d]=['a','b','c','d'].map(i=>enter(i));
 await live.message(a,{op:'start',tags:true});const m2=latest(b,'notice').match;for(const v of [b,c,d])live.message(v,{op:'join',match:m2,tags:true});
 live.observe(d,{pos:[60,0,0],grounded:true}); // d wanders far out on the deck before kickoff
 for(let t=clock+50;clock<t+LOBBY_MS;){clock+=50;live.tick(clock);}
 go(500);assert(offerOf(b)&&offerOf(c)&&offerOf(d));
 live.observe(c,{pos:[0,up,0],grounded:true});live.message(c,{op:'landed',match:m2,ok:false,place:offerOf(c).place});
 live.message(c,{op:'fire',dir:[1,0,0]});assert(!all(a,'shot').some(s=>s.colour===latest(a,'state').players.find(p=>p.id==='c')?.colour),'no shot from another deck');
 for(let i=0;i<12;i++){live.observe(b,{pos:[0,up,0],grounded:true});go(1000);}
 assert.equal(latest(b,'left')?.why,'off-deck','posing upstairs with an offer out still runs the off-deck grace');
 // Each offer sent has its own id: replaying the reply to an earlier offer settles nothing.
 // (d, still 60 m out where it cannot fire, declines its start, so it is offered another a second later)
 const first=offerOf(d);live.message(d,{op:'landed',match:m2,ok:false,place:first.place});go(1500);
 const second=offerOf(d);assert(second&&second.place!==first.place,'the retry is a new offer with a new id');
 live.message(d,{op:'landed',match:m2,ok:true,place:first.place});
 live.message(d,{op:'fire',dir:[1,0,0]});const dc=latest(a,'state').players.find(p=>p.id==='d').colour;
 assert(!all(a,'shot').some(s=>s.colour===dc),'the replayed reply did not settle the new offer');
 // A fresh start after a tag is queued even when the survey found nothing.
 const people=new Map(),starts=[],rules=createPaintballRules({player:i=>people.get(i),spawns:(mm,only)=>new Map((only??[...mm.players.keys()]).map(i=>[i,only?null:people.get(i).pose.pos])),
  emit:e=>{if(e.op==='state'&&e.respawn)starts.push(e.starts);}});
 const q=(i,x)=>{const o={id:i,name:i,deck:2,paintball24:true,tags:true,pose:{pos:[x,0,0],grounded:true}};people.set(i,o);return o;};
 const [x,y]=[q('x',0),q('y',8)];rules.start(x,0);const mm=rules.decks.get(2);rules.join(y,mm.id,1);rules.tick(LOBBY_MS);
 assert(rules.fire(x,lob(shotOrigin(x.pose),[8,.9,0]),LOBBY_MS));rules.tick(LOBBY_MS+600);rules.tick(mm.players.get('y').out);
 assert(starts.at(-1)?.has('y'),'the fresh start goes to the queue with no spot');
 // A fallback start is checked where it stands: a floor that snaps far away is not taken.
 const good=[3.75,0,0],snap=at=>at[0]===good[0]&&at[2]===good[2]?at:[at[0]+40,at[1],at[2]];
 const pick=paintballSpawns([['g',[75,0,0]]],()=>true,snap,[],[0,0,0]).get('g');assert(d2(pick,[0,0,0])<=26,'the fallback keeps a start in the arena, got '+pick);
 console.log('PASS offers rotate and searches are bounded on a stale floor, never land where others stand, keep deck and off-deck time current, carry fresh ids, and a fresh start is queued with no spots; a far-snapping fallback is refused.');
}

// Review of #783, fourth reading (Astra): an unanswered offer's spot stays held for a slow page, which may still take it;
// offers avoid where others really stand; searches release in time, go on across retries and stop once back in range;
// a fresh start goes to the queue through the server even when the survey found nothing. Each case below fails on the
// revision before its fix.
{
 const d2=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]),up=6,near=(a,b)=>d2(a,b)<1e-6;
 async function arena({tags=true,ids=['h','g']}={}){
  const o={floor:at=>at,clock:0,visitors:new Set()};
  o.live=createLivePaintball({everyone:()=>o.visitors,send:(v,p)=>v.inbox.push(p),deck:p=>p.pos[1]>up/2?3:2,clock:()=>o.clock,
   loadCollision:async()=>({update(){},wall:()=>null,stand:at=>o.floor(at)})});
  o.v=ids.map(id=>{const v={id,name:id,ready:true,paintball24:true,inbox:[]};o.visitors.add(v);o.live.observe(v,{pos:[0,0,0],grounded:true});return v;});
  await o.live.message(o.v[0],{op:'start',...(tags?{tags:true}:{})});o.match=latest(o.v[1],'notice').match;
  for(const v of o.v.slice(1))o.live.message(v,{op:'join',match:o.match,...(tags?{tags:true}:{})});
  o.go=ms=>{for(const end=o.clock+ms;o.clock<end;){o.clock+=50;o.live.tick(o.clock);}};
  o.pose=(v,pos)=>o.live.observe(v,{pos,grounded:true});
  o.offers=v=>all(v,'state').filter(s=>s.spawn);
  o.shot=v=>{const before=all(o.v[0],'shot').length+all(o.v[1],'shot').length;o.live.message(v,{op:'fire',dir:[1,0,0]});return all(o.v[0],'shot').length+all(o.v[1],'shot').length>before;};
  return o;
 }
 // A slow #776 page: the host's offer lapses unanswered; the spot stays held, so the returning guest is not sent there,
 // and the host's late yes (by match only) still puts it there.
 {
  const o=await arena(),[h,g]=o.v;
  o.go(LOBBY_MS-2000);o.pose(g,[0,up,0]); // the guest steps upstairs just before kickoff: their start waits for their return
  o.go(2200);const held=o.offers(h).at(-1)?.spawn;assert(held,'the host is offered a start');
  o.floor=at=>near(at,held)?at:null;o.go(4300); // only the host's spot is clear; the host's page has not answered
  o.pose(g,[0,0,0]);o.go(2600);
  assert(!o.offers(g).some(s=>d2(s.spawn,held)<1.5),'a lapsed offer\'s spot is not handed to anyone else');
  o.live.message(h,{op:'landed',match:o.match,ok:true});assert(o.shot(h));
  assert.deepEqual(latest(h,'shot').from,shotOrigin({pos:held}),'the slow page\'s late yes puts it on its held spot');
 }
 // An offer avoids where another player really stands, even one whose own offer is still open elsewhere.
 {
  const o=await arena(),[h,g]=o.v;o.go(LOBBY_MS-2000);o.pose(g,[0,up,0]);o.go(2200);
  const mine=o.offers(h).at(-1).spawn,q=[5,0,0];assert(d2(mine,q)>=2);
  o.floor=at=>near(at,mine)||near(at,q)?at:null;o.pose(h,q); // the host has not taken its offer and stands on q
  o.pose(g,[0,0,0]);o.go(2600);assert(!o.offers(g).some(s=>d2(s.spawn,q)<1.5),'no offer onto a player standing there');
 }
 // A floor with nothing clear: every player is free to play within about 2 s.
 {
  const o=await arena({ids:['a','b','c','d']});o.go(LOBBY_MS-50);o.floor=()=>null;o.go(2500);
  for(const v of o.v)assert(o.shot(v),v.id+' can fire 2.5 s in');
 }
 // Tag-out players: a search goes on from where it stopped; a player back within range gets no new offer.
 {
  const o=await arena({tags:true}),[h,g]=o.v;o.go(LOBBY_MS);o.go(200);
  o.live.message(h,{op:'landed',match:o.match,ok:true,place:o.offers(h).at(-1).place});
  const far=[15,0,15];o.floor=at=>near(at,far)?at:null;o.pose(g,[75,0,0]);
  const first=o.offers(g).at(-1);if(first)o.live.message(g,{op:'landed',match:o.match,ok:false,place:first.place});
  o.go(15000);assert(o.offers(g).some(s=>near(s.spawn,far)),'the search reaches the one clear spot across retries');
  const count=o.offers(g).length;const last=o.offers(g).at(-1);o.live.message(g,{op:'landed',match:o.match,ok:false,place:last.place});
  o.pose(g,[5,0,0]);o.go(3000);assert.equal(o.offers(g).length,count,'back within range: no new offer');assert(o.shot(g));
 }
 // A fresh start after a tag goes to the queue through the server even though the survey found nothing.
 {
  const o=await arena({tags:true}),[h,g]=o.v;o.floor=()=>null;o.go(LOBBY_MS);o.go(2500);
  o.floor=at=>at;o.pose(h,[0,0,0]);o.pose(g,[8,0,0]);
  o.live.message(h,{op:'fire',dir:lob(shotOrigin({pos:[0,0,0]}),[8,.9,0])});o.go(600);
  assert.equal(latest(h,'state').players.find(p=>p.id==='g').out,true,'g tagged');o.go(TAG_MS+1500);
  assert(o.offers(g).length>0,'the fresh start is offered with no surveyed spots');
 }
 console.log('PASS a lapsed offer\'s spot is held for its slow page, whose late yes still lands it there; offers avoid where others stand; searches release within about 2 s, go on across retries and stop once back in range; a fresh start is queued through the server with no surveyed spots.');
}

// The host's limit (game.js's chooser, rules.js matchLimit): a time limit ends the match then; first to a score ends it,
// with results, the moment someone reaches it; anything else, and today's five minutes, plays packet for packet as main.
{
 assert.deepEqual([3,10].map(minutes=>matchLimit({minutes})),[{minutes:3},{minutes:10}]);
 assert.deepEqual([10,20,30].map(score=>matchLimit({score})),[10,20,30].map(score=>({score,minutes:SCORE_CAP_MINUTES})));
 const junk=[undefined,null,'x',5,[],[3],{},{minutes:5},{minutes:4},{minutes:'3'},{minutes:3.5},{score:15},{score:'20'},{score:20,minutes:3},
  {minutes:3,extra:1},{score:-10},{score:Infinity},JSON.parse('{"__proto__":{"score":20}}')];
 for(const limit of junk)assert.equal(matchLimit(limit),null,'not allowed: '+JSON.stringify(limit));
 // Rules: the match's length, and a score limit's end (each ball flown alone, and in an all-tags match, in time order).
 const people=new Map(),events=[],rules=createPaintballRules({player:id=>people.get(id),emit:e=>events.push(e),
  spawns:(m,only)=>new Map([...(only??m.players.keys())].map(id=>[id,people.get(id).pose.pos]))});
 const p=(id,pos,deck,tags=false)=>{const q={id,name:id,deck,paintball24:true,tags,pose:{pos,grounded:true}};people.set(id,q);return q;};
 const ends=deck=>events.filter(e=>e.op==='end'&&e.match.deck===deck);
 let [a,b]=[p('a',[0,0,0],5),p('b',[5,0,0],5)];
 assert.deepEqual(rules.start(a,0,{minutes:3}),{});let m=rules.decks.get(5);rules.join(b,m.id,1);rules.tick(LOBBY_MS);
 assert.equal(m.until,LOBBY_MS+3*60000,'a 3-minute match');rules.tick(m.until-1);assert.equal(ends(5).length,0);
 rules.tick(LOBBY_MS+3*60000);assert.equal(ends(5).length,1);assert.equal(ends(5)[0].why,'time');
 // First to 10, each ball flown alone (not all tags): over the moment the tenth point lands, long before the cap.
 [a,b]=[p('a',[0,0,0],6),p('b',[5,0,0],6)];
 assert.deepEqual(rules.start(a,0,{score:10}),{});m=rules.decks.get(6);rules.join(b,m.id,1);rules.tick(LOBBY_MS);
 assert.equal(m.until,LOBBY_MS+SCORE_CAP_MINUTES*60000);
 let t=LOBBY_MS;for(;!ends(6).length&&t<LOBBY_MS+20000;t+=SHOT_MS){rules.fire(a,[1,0,0],t);rules.tick(t+SHOT_MS-1);}
 const [won]=ends(6),early=t-LOBBY_MS;
 assert.equal(won?.why,'score');assert.deepEqual(won.results.map(r=>[r.id,r.score]),[['a',10],['b',0]]);
 assert.equal(events.filter(e=>e.op==='impact'&&e.match===m).length,10,'the tenth impact goes out before the end');
 assert(events.indexOf(won)>events.findLastIndex(e=>e.op==='impact'&&e.match===m));
 // (the deck's cooldown runs from the winning hit, within the last shot's SHOT_MS)
 const {why,wait}=rules.start(a,t,{score:10});assert.equal(why,'cooldown');assert(wait>COOLDOWN_MS-SHOT_MS&&wait<COOLDOWN_MS,'cooldown from the winning hit');
 // The tenth ball lands just before the cap and the next tick jumps far past it: one end, for the score.
 [a,b]=[p('a',[0,0,0],7),p('b',[5,0,0],7)];
 rules.start(a,0,{score:10});m=rules.decks.get(7);rules.join(b,m.id,1);rules.tick(LOBBY_MS);
 for(t=LOBBY_MS;m.players.get('a').score<9;t+=SHOT_MS){rules.fire(a,[1,0,0],t);rules.tick(t+SHOT_MS-1);}
 rules.tick(m.until-300);assert(rules.fire(a,[1,0,0],m.until-300));rules.tick(m.until+60000);
 assert.deepEqual(ends(7).map(e=>e.why),['score'],'one end, for the score, though the tick passed the cap');
 // All tags: ten players round the host, each tagged once; the tenth tag ends it.
 const host=p('h',[0,0,0],8,true),ring=Array.from({length:10},(_,i)=>p('r'+i,[5*Math.cos(i*Math.PI/5),0,5*Math.sin(i*Math.PI/5)],8,true));
 rules.start(host,0,{score:10});m=rules.decks.get(8);for(const r of ring)rules.join(r,m.id,1);rules.tick(LOBBY_MS);
 assert.equal(m.tagging,true);
 for(const [i,r] of ring.entries()){t=LOBBY_MS+i*SHOT_MS;assert(rules.fire(host,[r.pose.pos[0]/5,0,r.pose.pos[2]/5],t));rules.tick(t+SHOT_MS-1);}
 assert.deepEqual(ends(8).map(e=>[e.why,e.results[0].id,e.results[0].score]),[['score','h',10]]);
 rules.tick(m.until+1000);assert.equal(ends(8).length,1);
 console.log(`PASS host limits: a 3-minute match ends at 3:00; first to 10 ends with results ${(early/1000).toFixed(1)} s into a ${SCORE_CAP_MINUTES}-minute cap, its tenth impact first, once, even when the next tick passes the cap, and in an all-tags match; only allowed limits count.`);
}
{
 // Competing winners: a and b on 9 of 10, both firing at c. a fires first from 9 m; b fires 190 ms later from 3 m, and
 // its ball strikes first, both within one 50 ms tick. The point and the win go to the ball that struck first: at the
 // server's 50 ms tick, with a tick between the two impacts, and every millisecond; balls flown alone and all tags. At
 // the same instant (mirrored shooters, fired together) the ball fired first wins, in either order.
 const T0=LOBBY_MS,every=(ms,extra=[],span=1000)=>[...Array.from({length:span/ms+1},(_,i)=>T0+i*ms),...extra];
 // (at: where each of a, b and c stands; fires: [when, who, direction]; each of a and b starts on `from` points; with
 // `ended`, also when the match ended, as the deck's cooldown left at T0+5000, or why the deck could not start then)
 function competing(tags,ticks,at,fires,from=9,ended=false){
  const people=new Map(),events=[],by=new Map();
  const rules=createPaintballRules({player:id=>people.get(id),emit:e=>events.push(e),
   spawns:(m,only)=>new Map([...(only??m.players.keys())].map(id=>[id,people.get(id).pose.pos]))});
  const [a,b,c]=Object.entries(at).map(([id,pos])=>{const q={id,name:id,deck:2,paintball24:true,tags,pose:{pos,grounded:true}};people.set(id,q);return q;});
  rules.start(a,0,{score:10});const m=rules.decks.get(2);rules.join(b,m.id,1);rules.join(c,m.id,1);rules.tick(T0);
  assert.equal(m.tagging,tags);
  m.players.get('a').score=m.players.get('b').score=from;
  for(const t of [...new Set([...ticks,...fires.map(([at])=>at)])].sort((x,y)=>x-y)){
   for(const [at,id,dir] of fires)if(at===t){assert(rules.fire(people.get(id),dir,t));by.set(events.at(-1).shot.id,id);}
   if(ticks.includes(t))rules.tick(t);
  }
  const ends=events.filter(e=>e.op==='end'),rows=ends[0]?.results??[...m.players.values()];
  const run={ends:ends.map(e=>e.why),standing:rows.map(r=>`${r.id}:${r.score}`).join(' '),
   impacts:events.filter(e=>e.op==='impact').map(e=>`${by.get(e.shot.id)}>${e.hit?.target??'-'}${e.hit?.target&&!e.scored?' (no point)':''}`)};
  if(ended){const r=rules.start({id:'probe',name:'probe',deck:2,pose:{pos:[0,0,0],grounded:true}},T0+5000);run.ended=r.wait??r.why;}
  return run;
 }
 let runs=0;
 for(const tags of [false,true]){
  const path=tags?'all tags':'balls flown alone';
  for(const [name,ticks] of [['50 ms',every(50)],['an extra tick',every(50,[T0+280])],['1 ms',every(1)]]){
   const run=competing(tags,ticks,{a:[-9,0,0],b:[3,0,0],c:[0,0,0]},[[T0,'a',[1,0,0]],[T0+190,'b',[-1,0,0]]]);
   assert.deepEqual(run,{ends:['score'],standing:'b:10 a:9 c:0',impacts:['b>c']},`${path}, ${name}: the ball that struck first wins`);
   runs++;
  }
  for(const order of ['ab','ba']){
   const dir={a:[1,0,0],b:[-1,0,0]},run=competing(tags,every(50),{a:[-3,0,0],b:[3,0,0],c:[0,0,0]},[...order].map(id=>[T0+20,id,dir[id]]));
   assert.deepEqual(run.impacts,[order[0]+'>c'],`${path}: the same instant goes to the ball fired first`);
   assert(run.standing.startsWith(order[0]+':10 '));
   runs++;
  }
 }
 // Astra's close race (reading 2 of #787): a fires from 8 m, lobbed, and b level from 3 m at right angles 181 ms later;
 // b's ball reaches c 0.115 ms before a's, where a straight chord across a's arc would have it first. b wins at 50 ms,
 // with a tick at 267 ms (a rejected join's, between the two impacts) and every millisecond, in both modes.
 const lob=[Math.cos(.1136),Math.sin(.1136),0];
 for(const tags of [false,true])for(const [name,ticks] of [['50 ms',every(50)],['a tick at 267 ms',every(50,[T0+267])],['1 ms',every(1)]]){
  const run=competing(tags,ticks,{a:[-8,0,0],b:[0,0,3],c:[0,0,0]},[[T0,'a',lob],[T0+181,'b',[0,0,-1]]]);
  assert.deepEqual(run,{ends:['score'],standing:'b:10 a:9 c:0',impacts:['b>c']},`${tags?'all tags':'balls flown alone'}, ${name}: the close race goes to b, whose ball struck first`);
  runs++;
 }
 // Against a still target, what a ball strikes, when, and whether it strikes at all don't depend on where the ticks
 // fall, nor does when the match ends: random close races, and a's ball alone (some wide, to graze or miss), each the
 // same, to the deck's cooldown, at 50 ms, 50 ms at another phase, with extra ticks, at uneven ticks and every millisecond.
 let seed=787;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 const patterns=[()=>every(50,[],2000),()=>{const o=rnd()*50;return every(50,[],2000).map(t=>t+o);},()=>every(50,Array.from({length:6},()=>T0+rnd()*1900),2000),
  ()=>{const t=[];for(let x=T0;x<T0+2000;x+=30+rnd()*40)t.push(x);return t;},()=>every(1,[],2000)];
 let fuzzed=0,wins=new Set(),misses=0;
 for(let i=0;i<40;i++){
  const da=4+rnd()*8,db=2+rnd()*6,pa=rnd()*.15,pb=rnd()*.05,ya=(rnd()-.5)*.12,yb=(rnd()-.5)*.12,delay=Math.max(0,Math.round((da-db)/.03+(rnd()-.5)*6));
  for(const tags of [false,true]){
   const fires=[[T0,'a',[Math.cos(pa),Math.sin(pa),ya]],[T0+delay,'b',[yb,Math.sin(pb),-Math.cos(pb)]]];
   for(const shots of [fires,fires.slice(0,1)]){
    const [first,...rest]=patterns.map(ticks=>JSON.stringify(competing(tags,ticks(),{a:[-da,0,0],b:[0,0,db],c:[0,0,0]},shots,9,true)));
    for(const other of rest)assert.equal(other,first,`the same however the ticks fall (${JSON.stringify({da,db,pa,pb,ya,yb,delay,tags,alone:shots.length===1})})`);
    const run=JSON.parse(first);if(shots===fires)wins.add(run.standing.slice(0,4));else misses+=run.impacts.includes('a>-');fuzzed++;
    // (a race won: the cooldown runs from the winning hit, within the race's two seconds)
    if(run.ends[0]==='score')assert(run.ended>COOLDOWN_MS-5000&&run.ended<=COOLDOWN_MS-3000,`cooldown ${run.ended}`);
   }
  }
 }
 assert(wins.has('a:10')&&wins.has('b:10')&&misses>0&&misses<80,'the races go both ways, and some of a\'s balls miss');
 runs+=fuzzed*patterns.length;
 // All tags, on 8, nobody reaching 10. b fires at c first from 9 m; a fires from 3 m to one side and strikes c first:
 // c is out, so b's ball, in the same tick, passes through c and flies on to the end of its flight, striking nothing.
 let run=competing(true,every(50,[],2000),{a:[0,0,-3],b:[9,0,0],c:[0,0,0]},[[T0,'b',[-1,0,0]],[T0+190,'a',[0,0,1]]],8);
 assert.deepEqual(run,{ends:[],standing:'a:9 b:8 c:0',impacts:['a>c','b>-']},'a ball passes through a player tagged out earlier in the same tick');
 // a and b at each other, a's ball first, both in one tick: b is out when theirs lands on a, which splats for no point.
 run=competing(true,every(50),{a:[-3,0,0],b:[3,0,0],c:[0,0,10]},[[T0,'a',[1,0,0]],[T0+5,'b',[-1,0,0]]],8);
 assert.deepEqual(run,{ends:[],standing:'a:9 b:8 c:0',impacts:['a>b','b>a (no point)']},'a ball whose shooter was tagged first scores nothing');
 runs+=2;
 console.log(`PASS competing winners: the tenth point goes to the ball that struck first however the ticks fall, balls flown alone and all tags, Astra's close race included, and the same instant to the ball fired first; against a still target, what a ball strikes, when and whether it does don't depend on the ticks (${fuzzed} random races, ${patterns.length} tick patterns each); a tag first in a tick lets a later ball through and leaves its shooter's ball pointless (${runs} races).`);
}
// (a score end as the server sends it, for the pages below)
let scoreEnd=null;
{
 // The server: a first start (collision still loading) and a later one carry the limit; notice and state say it; a
 // score end sends results.
 const visitors=new Set();let clock=0;
 const live=createLivePaintball({everyone:()=>visitors,send:(v,p)=>v.inbox.push(p),deck:()=>2,clock:()=>clock,
  loadCollision:async()=>({update(){},wall:()=>null,stand:at=>at})});
 const enter=(id,pos)=>{const v={id,name:id,ready:true,paintball24:true,inbox:[]};visitors.add(v);live.observe(v,{pos,grounded:true});return v;};
 const [h,g,s]=[enter('host',[0,0,0]),enter('guest',[5,0,0]),enter('spectator',[9,0,9])];
 await live.message(h,{op:'start',limit:{score:10}});
 assert.deepEqual(latest(s,'notice'),{m:'paintball',op:'notice',match:1,host:'host',ms:LOBBY_MS,limit:{score:10,minutes:SCORE_CAP_MINUTES}});
 live.message(g,{op:'join',match:1});assert.deepEqual(latest(h,'state').limit,{score:10,minutes:SCORE_CAP_MINUTES});
 for(clock=50;clock<=LOBBY_MS;clock+=50)live.tick(clock);
 assert.equal(latest(h,'state').ms,SCORE_CAP_MINUTES*60000);
 for(const v of [h,g]){const {spawn}=latest(v,'state');live.message(v,{op:'landed',match:1,ok:true});live.observe(v,{pos:spawn,grounded:true});}
 for(;!latest(h,'end')&&clock<LOBBY_MS+20000;clock+=50){if(clock%SHOT_MS===0)live.message(h,{op:'fire',dir:[1,0,0]});live.tick(clock);}
 const end=latest(g,'end');assert.equal(end.why,'score');assert.deepEqual(end.results.map(r=>[r.name,r.score]),[['host',10],['guest',0]]);
 assert.equal(all(h,'end').length,1);scoreEnd=end;
 clock+=COOLDOWN_MS;await live.message(g,{op:'start',limit:{minutes:10}});
 assert.deepEqual(latest(s,'notice').limit,{minutes:10});live.message(h,{op:'join',match:2});
 for(const end=clock+LOBBY_MS;clock<=end;clock+=50)live.tick(clock);
 assert.equal(latest(g,'state').ms,10*60000);assert.deepEqual(latest(g,'state').limit,{minutes:10});
 // All tags: state from the tag-out path says it too.
 clock+=10*60000+COOLDOWN_MS;live.tick(clock);
 await live.message(h,{op:'start',tags:true,limit:{minutes:3}});live.message(g,{op:'join',match:3,tags:true});
 for(const end=clock+LOBBY_MS;clock<=end;clock+=50)live.tick(clock);
 assert(latest(h,'state').tagging);assert.deepEqual(latest(h,'state').limit,{minutes:3});
 console.log('PASS the server keeps the host\'s limit from a first start and a later one, says it in notice and state, and sends results when someone reaches the score.');
}
{
 // The limit is the match's, not the host's: it stays when the host disconnects in the lobby, or walks off the deck
 // mid-match (upstairs, past the grace), and a limit sent with a join is ignored. The departed host keeps their row in
 // the results.
 const visitors=new Set();let clock=0;
 const live=createLivePaintball({everyone:()=>visitors,send:(v,p)=>v.inbox.push(p),deck:p=>p.pos[1]>3?3:2,clock:()=>clock,
  loadCollision:async()=>({update(){},wall:()=>null,stand:at=>at})});
 const enter=(id,pos)=>{const v={id,name:id,ready:true,paintball24:true,inbox:[]};visitors.add(v);live.observe(v,{pos,grounded:true});return v;};
 const gone=v=>{visitors.delete(v);live.leave(v);};
 const land=(match,...vs)=>{for(const v of vs){live.message(v,{op:'landed',match,ok:true});live.observe(v,{pos:latest(v,'state').spawn,grounded:true});}};
 const [h,g,k,s]=[enter('host',[0,0,0]),enter('guest',[5,0,0]),enter('third',[-5,0,0]),enter('spectator',[9,0,9])];
 await live.message(h,{op:'start',limit:{minutes:3}});
 live.message(g,{op:'join',match:1,limit:{score:30}});live.message(k,{op:'join',match:1,limit:{minutes:10}});
 assert.deepEqual(latest(g,'state').limit,{minutes:3},'a limit sent with a join is ignored');
 gone(h);
 assert.deepEqual(latest(g,'state').players.map(p=>p.id),['guest','third']);assert.deepEqual(latest(k,'state').limit,{minutes:3});
 for(clock=50;clock<=LOBBY_MS;clock+=50)live.tick(clock);
 assert.equal(latest(g,'state').phase,'match');assert.equal(latest(g,'state').ms,3*60000,'the host gone, still their 3 minutes');
 for(;clock<=LOBBY_MS+3*60000;clock+=50)live.tick(clock);
 assert.deepEqual(all(g,'end').map(e=>[e.why,e.results.map(r=>r.name).sort().join()]),[['time','guest,host,third']]);
 // First to 10, the host walking off once it is under way: the guest still wins at 10.
 clock+=COOLDOWN_MS;const c=enter('captain',[0,0,10]);
 await live.message(c,{op:'start',limit:{score:10}});live.message(g,{op:'join',match:2});live.message(k,{op:'join',match:2,limit:{minutes:3}});
 for(const end=clock+LOBBY_MS;clock<=end;clock+=50)live.tick(clock);
 assert.equal(latest(g,'state').ms,SCORE_CAP_MINUTES*60000);land(2,c,g,k);
 live.observe(c,{pos:[0,6,10],grounded:true});
 for(const end=clock+OFF_DECK_MS+200;clock<=end;clock+=50)live.tick(clock);
 assert.equal(latest(c,'left')?.why,'off-deck');assert.deepEqual(latest(g,'state').players.map(p=>p.id),['guest','third']);
 assert.deepEqual(latest(g,'state').limit,{score:10,minutes:SCORE_CAP_MINUTES});
 for(let stop=clock+20000,fired=-Infinity;latest(g,'end')?.match!==2&&clock<stop;clock+=50){
  if(clock-fired>=SHOT_MS){live.message(g,{op:'fire',dir:[-1,0,0]});fired=clock;}
  live.tick(clock);
 }
 const end=latest(g,'end');assert.equal(end.match,2);assert.equal(end.why,'score');
 assert.deepEqual(end.results.map(r=>[r.name,r.score]),[['guest',10],['captain',0],['third',0]]);
 console.log('PASS the host\'s limit stays with the match when the host disconnects in the lobby or walks off the deck mid-match (still on the results), and a limit sent with a join is ignored.');
}
{
 // No limit, today's five minutes and anything not allowed: every visitor's packets as on main (the frozen copy, which
 // has no tag-outs); in an all-tags match, as this checkout's without a limit. An allowed limit does differ.
 async function packets(impl,limit,tags,joinLimit){
  const out=new Map(),visitors=new Set(),read=new Map();let clock=0;
  const live=impl.createLivePaintball({everyone:()=>visitors,send:(v,p)=>out.get(v.id).push(JSON.stringify(p)),deck:()=>2,clock:()=>clock,
   loadCollision:async()=>({update(){},wall:()=>null,stand:at=>at})});
  const enter=(id,pos)=>{const v={id,name:id,ready:true,paintball24:true};out.set(id,[]);visitors.add(v);live.observe(v,{pos,grounded:true});return v;};
  const [h,g]=[enter('host',[0,0,0]),enter('guest',[5,0,0])];enter('spectator',[9,0,9]);
  const extra=tags?{tags:true}:{};
  await live.message(h,{op:'start',...extra,...(limit===undefined?{}:{limit})});
  live.message(g,{op:'join',match:1,...extra,...(joinLimit===undefined?{}:{limit:joinLimit})});
  for(clock=50;clock<=LOBBY_MS+MATCH_MS+1000;clock+=50){
   // (each start taken as it comes)
   for(const v of [h,g]){const lines=out.get(v.id);for(let i=read.get(v)??0;i<lines.length;i++){const p=JSON.parse(lines[i]);
    if(p.op==='state'&&p.spawn){live.message(v,{op:'landed',match:1,ok:true,place:p.place});live.observe(v,{pos:p.spawn,grounded:true});}}read.set(v,lines.length);}
   if(clock>LOBBY_MS&&clock%SHOT_MS===0)live.message(h,{op:'fire',dir:[1,0,0]});
   live.tick(clock);
  }
  return [...out.values()].flat();
 }
 let count=0,joins=0;
 for(const tags of [false,true]){
  const main=await packets(tags?{createLivePaintball}:mainPaintball,undefined,tags);
  for(const limit of [undefined,{minutes:5},{minutes:4},{minutes:'3'},{score:20,minutes:3},[],null,'x',{score:15}]){
   const mine=await packets({createLivePaintball},limit,tags),at=main.findIndex((l,i)=>l!==mine[i]);
   assert(at<0&&mine.length===main.length,`${JSON.stringify(limit)}${tags?', tags':''}: packet #${at} differs from main:\n main: ${main[at]}\n this: ${mine[at]}`);
   count+=mine.length;
  }
  assert.notDeepEqual(await packets({createLivePaintball},{score:20},tags),main,'an allowed limit is sent');
  // (a limit sent with a join: only the host's start sets one)
  const joined=await packets({createLivePaintball},undefined,tags,{score:10}),at=main.findIndex((l,i)=>l!==joined[i]);
  assert(at<0&&joined.length===main.length,`a join's limit${tags?', tags':''}: packet #${at} differs from main:
 main: ${main[at]}
 this: ${joined[at]}`);
  joins+=joined.length;
 }
 console.log(`PASS no limit, today's five minutes and limits not allowed play packet for packet as main, and all tags as without a limit (${count} packets); so does a limit sent with a join (${joins} packets).`);
}

// The pages, in a small DOM: elements and their text, hidden (on an element or a parent), radio groups, and focus, which
// only something shown can take and which falls to the body when what holds it is hidden, as in a browser. The walk's
// Settings button opens a menu holding Start Paintball; More holds Settings on a phone.
function pageDom(){
 let focused=null;const made=[];
 class El{
  constructor(tag){Object.assign(this,{tagName:tag.toUpperCase(),kids:[],parentNode:null,hidden:false,attrs:{},scrollTop:0,
   style:{setProperty(){}},classList:{add(){},remove(){}}});}
  append(...kids){for(const k of kids){if(k instanceof El)k.parentNode=this;this.kids.push(k);}}
  replaceChildren(...kids){this.kids=[];this.append(...kids);}
  get textContent(){return this.kids.map(k=>k instanceof El?k.textContent:String(k)).join('');}
  set textContent(text){this.kids=[String(text)];}
  setAttribute(k,v){this.attrs[k]=String(v);}
  getAttribute(k){return this.attrs[k]??null;}
  addEventListener(){}
  contains(e){for(;e;e=e.parentNode)if(e===this)return true;return false;}
  // (tag names only, as the walk's key listeners ask: 'input,select,textarea')
  closest(selector){const tags=selector.split(',').map(s=>s.trim().toUpperCase());for(let e=this;e;e=e.parentNode)if(tags.includes(e.tagName))return e;return null;}
  getClientRects(){for(let e=this;e;e=e.parentNode){if(e.hidden)return [];if(e===doc.body)return [{}];}return [];}
  focus(){if(this.getClientRects().length)focused=this;}
  blur(){if(focused===this)focused=null;}
  click(){this.onclick?.();}
  get checked(){return !!this.on;}
  set checked(on){if(on&&this.type==='radio')for(const e of made)if(e.type==='radio'&&e.name===this.name)e.on=false;this.on=!!on;}
 }
 const doc={createElement(tag){const e=new El(tag);made.push(e);return e;},getElementById:id=>made.find(e=>e.id===id&&doc.body.contains(e))??null,
  get activeElement(){return focused?.getClientRects().length?focused:doc.body;}};
 doc.body=new El('body');
 const [settings,menu,start,more]=['button','div','button','button'].map(tag=>doc.createElement(tag));
 Object.assign(settings,{id:'settings-toggle',onclick(){menu.hidden=!menu.hidden;settings.setAttribute('aria-expanded',String(!menu.hidden));}});
 Object.assign(menu,{id:'settings-menu',hidden:true});Object.assign(start,{id:'paintball-start'});more.id='tools-more';
 settings.setAttribute('aria-expanded','false');menu.append(start);doc.body.append(settings,menu,more);
 const card=id=>doc.getElementById(id);
 return {doc,settings,menu,start,more,card,shown:id=>card(id).getClientRects().length>0,pick:value=>made.find(e=>e.type==='radio'&&e.value===value)};
}
// One page on a fresh DOM: createPaintball, from this checkout or the frozen page, as main.js makes it; what it sends.
function openPage(create,id,store=new Map()){
 const dom=pageDom(),sent=[],link={id,paintball(op,data={}){sent.push({op,...data});return true;}};
 globalThis.document=dom.doc;
 globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))};
 const page=create({startButton:dom.start,surface:{addEventListener(){}},scene:new T.Scene(),camera:new T.PerspectiveCamera(),
  colliders:{raycast:()=>null},ready:()=>true,canFire:()=>true,touch:false,pose:()=>({pos:[0,0,0]}),muted:()=>true,link:()=>link,solo:false,
  deck:()=>2,place:()=>true,walker:()=>null,remotes:()=>null,releasePointer(){}});
 return {...dom,page,sent,store};
}
{
 // The chooser: on the saved choice, then the last pick; Cancel and Escape close it with focus back on the launcher
 // (Settings, or More on a phone: Start Paintball's menu closed as the chooser opened); an invitation, a disconnect or a
 // joined match close it too; it opens in place of the last results; Start sends the pick once and saves it.
 const store=new Map([['leo-paintball-limit','score:20']]);
 const {page,sent,doc,settings,menu,start,more,card,shown,pick}=openPage(createPaintball,'me',store);
 const submit=()=>card('paintball-setup').onsubmit({preventDefault(){}});
 const me={id:'me',name:'me',colour:0,score:0},bot={id:'bot',name:'Bot',colour:1,score:0};
 settings.click();start.focus();start.onclick();
 assert(menu.hidden&&shown('paintball-setup'),'Start Paintball closes Settings and opens the chooser');
 assert.equal(doc.activeElement,pick('score:20'),'on the saved choice, focused');
 pick('minutes:3').checked=true;card('paintball-setup-cancel').click();
 assert(!shown('paintball-setup'));assert.equal(doc.activeElement,settings,'Cancel: focus back on Settings');assert.equal(sent.length,0);
 start.onclick();assert(pick('minutes:3').checked&&doc.activeElement===pick('minutes:3'),'reopened on the last pick, not saved');
 page.closeResults();assert(!shown('paintball-setup'));assert.equal(doc.activeElement,settings,'Escape: focus back on Settings');
 settings.hidden=true;start.onclick();card('paintball-setup-cancel').click();assert.equal(doc.activeElement,more,'on a phone, More');settings.hidden=false;
 start.onclick();page.receive({op:'notice',match:7,host:'Bot',ms:30000});
 assert(!shown('paintball-setup')&&shown('paintball-notice'),'an invitation closes the chooser');assert.equal(doc.activeElement,settings);
 page.receive({op:'notice',match:null});
 start.onclick();page.reset();assert(!shown('paintball-setup'),'a disconnect closes it');assert.equal(doc.activeElement,settings);
 start.onclick();page.receive({op:'state',match:8,phase:'lobby',deck:2,ms:30000,capacity:24,players:[bot,me]});
 assert(!shown('paintball-setup')&&shown('paintball-hud'),'a joined match closes it');assert.equal(doc.activeElement,doc.body,'focus to the walk');
 page.receive({...scoreEnd,match:8,results:[{...bot,score:10},me]});
 assert(shown('paintball-results'));assert.equal(doc.getElementById('paintball-results').kids[1].textContent,'Bot reached 10 first and wins');
 start.onclick();assert(shown('paintball-setup')&&!shown('paintball-results'),'the chooser opens in place of the results');
 pick('score:10').checked=true;submit();submit();
 assert.deepEqual(sent,[{op:'start',limit:{score:10}}],'one start, with the pick');assert.equal(store.get('leo-paintball-limit'),'score:10');
 assert(!shown('paintball-setup'));assert.equal(doc.activeElement,doc.body);
 // The server's answer: with the limit, no warning and the HUD says it; a refusal or the default asks nothing of it.
 page.receive({op:'state',match:9,phase:'lobby',deck:2,ms:LOBBY_MS,capacity:24,players:[me],limit:{score:10,minutes:SCORE_CAP_MINUTES}});
 assert(!shown('paintball-status'));assert.match(card('paintball-hud').textContent,/First to 10/);
 page.receive({op:'end',match:9,why:'short'});
 start.onclick();submit();page.receive({op:'status',why:'busy'});page.receive({op:'state',match:10,phase:'lobby',deck:2,ms:LOBBY_MS,capacity:24,players:[bot,me]});
 assert.notEqual(card('paintball-status').textContent,`This server plays the standard ${MATCH_MS/60000}-minute match.`,'refused: no warning later');
 page.receive({op:'end',match:10,why:'short'});
 start.onclick();pick('minutes:5').checked=true;submit();page.receive({op:'state',match:11,phase:'lobby',deck:2,ms:LOBBY_MS,capacity:24,players:[me]});
 assert.deepEqual(sent.at(-1),{op:'start',limit:{minutes:5}});assert(!shown('paintball-status'),'the default: no warning');
 page.receive({op:'end',match:11,why:'short'});
 // A server from before limits (or rolled back): the lobby without the limit, so a warning, which the next join keeps.
 start.onclick();pick('score:30').checked=true;submit();
 page.receive({op:'state',match:12,phase:'lobby',deck:2,ms:LOBBY_MS,capacity:24,players:[me]});
 assert(shown('paintball-status'));assert.equal(card('paintball-status').textContent,`This server plays the standard ${MATCH_MS/60000}-minute match.`);
 page.receive({op:'state',match:12,phase:'lobby',deck:2,ms:LOBBY_MS-1000,capacity:24,players:[me,bot]});assert(shown('paintball-status'),'kept through a join');
 // The warning answers only this page's own start (Astra on #787, reading 2). A join still in flight when the host
 // starts with a limit: the join's lobby (the host there before this page) is no answer to the start, so no warning;
 // the start's own refusal (busy) settles it, and a lobby of this page alone later warns of nothing.
 const warning=`This server plays the standard ${MATCH_MS/60000}-minute match.`;
 const both=openPage(createPaintball,'me');
 both.page.receive({op:'notice',match:20,host:'Bot',ms:30000});both.card('paintball-join').click();both.card('paintball-dismiss').click();
 both.start.onclick();both.pick('score:30').checked=true;both.card('paintball-setup').onsubmit({preventDefault(){}});
 assert.deepEqual(both.sent.map(s=>s.op),['join','start']);
 both.page.receive({op:'state',match:20,phase:'lobby',deck:2,ms:LOBBY_MS,capacity:24,players:[bot,me]});
 assert(!both.shown('paintball-status'),'a join\'s lobby answers the join, not the start: no warning');
 both.page.receive({op:'status',why:'busy'});assert.notEqual(both.card('paintball-status').textContent,warning);
 both.page.receive({op:'end',match:20,why:'short'});both.page.receive({op:'state',match:21,phase:'lobby',deck:2,ms:LOBBY_MS,capacity:24,players:[me]});
 assert.notEqual(both.card('paintball-status').textContent,warning,'the refusal settled the start');
 // A join's own refusal (closed) while the start is out leaves it waiting: the start's lobby, without the limit, warns.
 const closed=openPage(createPaintball,'me');
 closed.page.receive({op:'notice',match:22,host:'Bot',ms:30000});closed.card('paintball-join').click();closed.card('paintball-dismiss').click();
 closed.start.onclick();closed.pick('minutes:3').checked=true;closed.card('paintball-setup').onsubmit({preventDefault(){}});
 closed.page.receive({op:'status',why:'closed'});closed.page.receive({op:'state',match:23,phase:'lobby',deck:2,ms:LOBBY_MS,capacity:24,players:[me]});
 assert.equal(closed.card('paintball-status').textContent,warning,'a join refused in between: the start\'s answer still warns');
 // A server slow to answer: past the 4 s wait the page says so, and the answer when it comes still warns.
 const slow=openPage(createPaintball,'me');
 slow.start.onclick();slow.pick('minutes:3').checked=true;slow.card('paintball-setup').onsubmit({preventDefault(){}});
 slow.page.update(performance.now()+5000);assert.equal(slow.card('paintball-status').textContent,'Paintball did not answer on Leo live.');
 slow.page.receive({op:'state',match:24,phase:'lobby',deck:2,ms:LOBBY_MS,capacity:24,players:[me]});
 assert.equal(slow.card('paintball-status').textContent,warning,'a late answer still warns');
 // The page before limits (frozen at 627465a4; main's shows an end the same way), as a guest: a score end from this
 // server shows its results, the winner and the standings.
 const old=openPage(createOldPaintball,'guest');
 old.page.receive({op:'state',match:scoreEnd.match,phase:'match',deck:2,ms:SCORE_CAP_MINUTES*60000,capacity:24,players:scoreEnd.results});
 old.page.receive(scoreEnd);
 assert(old.shown('paintball-results'));
 assert.equal(old.card('paintball-results').kids[1].textContent,'host wins with 10 points');
 assert.equal(old.card('paintball-results').kids[2].textContent,'host10guest (you)0');
 delete globalThis.document;delete globalThis.localStorage;
 console.log('PASS the chooser opens on the saved choice then the last pick, in place of the results; Cancel and Escape give focus back to Settings (More on a phone); an invitation, a disconnect or a joined match close it; Start sends one start; a server without the limit is called out; the page before limits shows a score end\'s results.');
}
{
 // Walk keys in the chooser (Astra on #787, reading 2, on main with Alt's skate): with the walk's own key listeners
 // (input.js) on the window, no key pressed on any of the chooser's controls reaches the walk: Alt's skate, V, W and the
 // rest stay in it, and Escape still goes out to close it. On a button they would get through (the check of the check).
 const {doc,start,card}=openPage(createPaintball,'keys');
 const listeners=new Map(),saved=globalThis.addEventListener;
 globalThis.addEventListener=(type,fn)=>{if(!listeners.has(type))listeners.set(type,[]);listeners.get(type).push(fn);};
 Object.assign(doc,{pointerLockElement:null,addEventListener(){}});
 const actions=[],input=new WalkInput({addEventListener(){},setPointerCapture(){}},{onAction:(...a)=>actions.push(a)});
 const send=(type,code,target)=>{const alt=code.startsWith('Alt'),e={code,key:alt?'Alt':code,target,repeat:false,altKey:type==='keydown'&&alt,ctrlKey:false,metaKey:false,
  shiftKey:false,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;},stopPropagation(){},stopImmediatePropagation(){}};
  for(const fn of listeners.get(type)??[])fn(e);};
 const press=(code,target)=>{send('keydown',code,target);send('keyup',code,target);};
 start.onclick();const setup=card('paintball-setup'),controls=[];
 (function walk(e){for(const k of e.kids)if(k?.tagName){if(['INPUT','BUTTON','SELECT','TEXTAREA','A'].includes(k.tagName))controls.push(k);walk(k);}})(setup);
 assert.deepEqual(controls.map(c=>c.tagName+':'+c.type),[...Array(6).fill('INPUT:radio'),'INPUT:submit','INPUT:button'],'the chooser\'s controls: its radios, Start and Cancel, all inputs');
 for(const control of controls)for(const code of ['AltLeft','AltRight','KeyV','KeyF','KeyW','KeyA','KeyE','KeyC','KeyX','KeyR','KeyT','KeyM','KeyQ','Space','Enter','ArrowUp'])press(code,control);
 assert.deepEqual(actions,[],'no walk action from any key on any of the chooser\'s controls');assert.equal(input.down.size,0,'nor any movement held');
 press('Escape',controls.at(-1));assert.deepEqual(actions.splice(0),[['escape']],'Escape still goes out, to close it');
 const stray=doc.createElement('button');setup.append(stray);
 press('AltLeft',stray);press('KeyV',stray);send('keydown','KeyW',stray);
 assert.deepEqual(actions.splice(0),[['skate'],['view']],'a button in the chooser would let Alt and V through');assert(input.down.has('KeyW'),'and W');
 globalThis.addEventListener=saved;delete globalThis.document;delete globalThis.localStorage;
 console.log('PASS walk keys stay in the chooser: on its radios, Start and Cancel (all inputs) Alt\'s skate, V, W and the rest reach nothing of the walk, and Escape still closes it; on a button they would.');
}

const prepared='output/leo-interior-v02/prepared-walk';
const built=await fs.stat(prepared).then(s=>s.isDirectory(),e=>{if(e.code!=='ENOENT')throw e;return false;});
if(built)await checkSharedStart(await loadPaintballCollision(lifts,prepared),'built ship');
else console.log('SKIP full-ship clearance locally: prepared walk is unavailable.');
