import assert from 'node:assert/strict';
import * as T from 'three';
import {loadImage} from '@napi-rs/canvas';
import {createDLCat} from '../src/vendor/cosmo/DLCat.js';
import {Colliders} from '../src/walk/collision.js';
import {mergeSkinnedParts} from '../src/walk/merged-skin.js';
import {createWardrobe} from '../src/walk/wardrobe.js';
import {createPaintballGear} from '../src/walk/paintball/gear.js';
import {PreparedWriter} from '../src/v2/prepared-codec.js';
import {readPreparedWorld} from '../src/v2/prepared-codec.public.js';
import {createLivePaintball,paintballDeck,paintballFloors} from '../server/paintball.mjs';
import {loadPaintballCollision} from '../server/paintball-collision.mjs';
import {LIFTS} from '../src/walk/lifts.js';
import {liftState} from '../src/walk/lift-motion.js';
import layout from '../src/plan/selected-layout.js';
import fs from 'node:fs/promises';
import {PALETTE,LOBBY_MS,MATCH_MS,COOLDOWN_MS,OFF_DECK_MS,SHOT_MS,createPaintballRules} from '../src/walk/paintball/rules.js';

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
for(let n=2;n<PALETTE.length;n++)assert.deepEqual(rules.join(player('entrant'+n,20+n),m.id,go-1),{});
assert.equal(PALETTE.length,12);assert.equal(new Set(PALETTE).size,12);
assert.equal(new Set([...m.players.values()].map(p=>p.colour)).size,12);
assert.equal(rules.join(player('13th'),m.id,go-1).why,'full');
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

// Simulated clients use the same messages and adapter as the live socket handler.
let now=0;const people=new Set(),collision={update(){},wall(){return null;}};
const game=createLivePaintball({everyone:()=>people,send:(v,msg)=>v.inbox.push(JSON.parse(JSON.stringify(msg))),
 deck:p=>p.deck,clock:()=>now,loadCollision:async()=>collision});
function client(id,name,x,deck=2){
 const c={id,name,ready:true,inbox:[],pose:{pos:[x,0,0],deck,grounded:true}};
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
 walker.wardrobe.set(outfit==='default'?'bomber':'default');
 assert(!drawn().some(o=>materials.has(o.material)||o.name==='Wardrobe_bomber'),'changing the selected outfit keeps it hidden');
 walker.wardrobe.set(outfit);
 gear.dispose();assert.equal(gear.root.parent,null);assert.equal(walker.wardrobe.outfit,outfit);assert.deepEqual(names(),before);
 walker.wardrobe.dispose();merged?.dispose();asset.dispose();
}
T.Cache.clear();T.Cache.enabled=false;
console.log('PASS paintball suppresses the hoodie, bomber and shorts in merged and separate draws, keeps shoes on and restores the selected outfit.');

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
