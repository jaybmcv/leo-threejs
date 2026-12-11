// Differential check: a Paintball match that is not all tags (every match until pages send tags: game.js) runs exactly
// as before tag-outs. The same scripted visitors, poses, messages and clock drive origin/main's server/paintball.mjs and
// rules.js (frozen at 627465a4 in scripts/fixtures/paintball-main, imports pointed at the frozen rules) and this
// checkout's, and every visitor's packets must match byte for byte: an old-page roster, a #776-page roster of 24
// through kickoff starts, accepts, a decline, an unanswered start, a deferred start, fire, off-deck and leave, and a
// mixed roster where some pages send tags. On a stub floor with blocked spots, and on the built ship's collision when
// output/leo-interior-v02/prepared-walk is here.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as current from '../server/paintball.mjs';
import * as frozen from './fixtures/paintball-main/paintball.mjs';
import {LIFTS} from '../src/walk/lifts.js';
import {liftState} from '../src/walk/lift-motion.js';
import layout from '../src/plan/selected-layout.js';
import {loadPaintballCollision} from '../server/paintball-collision.mjs';
import {LOBBY_MS,MATCH_MS,OFF_DECK_MS} from '../src/walk/paintball/rules.js';

const TICK=50;
// Runs `script` against one implementation; returns each visitor's packets as JSON lines, in order.
async function run(impl,world,script){
 const visitors=new Map(),everyone=new Set();let clock=0;
 const live=impl.createLivePaintball({everyone:()=>everyone,send:(v,p)=>v.out.push(JSON.stringify(p)),deck:world.deck,clock:()=>clock,
  loadCollision:async()=>world.shapes});
 const api={
  enter(id,{capable=true,at=world.at}={}){const v={id,name:id,ready:true,paintball24:capable,out:[]};visitors.set(id,v);everyone.add(v);live.observe(v,{pos:at,grounded:true});},
  pose(id,pos){live.observe(visitors.get(id),{pos,grounded:true});},
  async say(id,msg,allow){await live.message(visitors.get(id),msg,allow);},
  last(id,op){for(let i=visitors.get(id).out.length-1;i>=0;i--){const p=JSON.parse(visitors.get(id).out[i]);if(p.op===op)return p;}},
  tick(ms){for(const end=clock+ms;clock<end;){clock+=TICK;live.tick(clock);}},
  leave(id){const v=visitors.get(id);everyone.delete(v);live.leave(v);},
 };
 await script(api);
 return new Map([...visitors].map(([id,v])=>[id,v.out]));
}
async function same(name,world,script){
 const [a,b]=[await run(frozen,world,script),await run(current,world,script)];
 assert.deepEqual([...b.keys()],[...a.keys()]);
 for(const [id,lines] of a){
  const mine=b.get(id),at=lines.findIndex((l,i)=>l!==mine[i]);
  assert(at<0&&mine.length===lines.length,`${name}: ${id}'s packets differ from main at #${at<0?lines.length:at}:\n main: ${lines[at]??'(none)'}\n this: ${mine[at]??'(none)'}`);
 }
 return [...a.values()].reduce((n,l)=>n+l.length,0);
}

// The scripts. Each player stands in a row along x; fire goes along the row.
const row=(world,i)=>[world.at[0]+(i%6)*2.5,world.at[1],world.at[2]+Math.floor(i/6)*2.5];
async function oldPages(api,world){
 api.enter('spectator');
 for(let i=0;i<5;i++)api.enter('old'+i,{capable:false,at:row(world,i)});
 await api.say('old0',{op:'start'});const id=api.last('spectator','notice')?.match;
 for(let i=1;i<5;i++)await api.say('old'+i,{op:'join',match:id});
 api.tick(LOBBY_MS/2);api.leave('old4');api.tick(LOBBY_MS/2+TICK);
 for(let k=0;k<6;k++){for(let i=0;i<4;i++)await api.say('old'+i,{op:'fire',dir:[k%2?1:-1,.05,0]});api.tick(400);}
 api.pose('old3',[world.at[0],world.above,world.at[2]]);api.tick(OFF_DECK_MS-1000);api.pose('old3',row(world,3));api.tick(1000);
 api.pose('old2',[world.at[0],world.above,world.at[2]]);api.tick(OFF_DECK_MS+1000);
 api.tick(MATCH_MS);
}
async function newPages(api,world,{tagsFor=()=>false}={}){
 api.enter('spectator');
 for(let i=0;i<24;i++)api.enter('p'+i,{at:world.at});
 const tags=i=>tagsFor(i)?{tags:true}:{};
 await api.say('p0',{op:'start',...tags(0)});const id=api.last('spectator','notice')?.match;
 for(let i=1;i<24;i++)await api.say('p'+i,{op:'join',match:id,...tags(i)});
 api.tick(LOBBY_MS-3000);api.pose('p5',[world.at[0],world.above,world.at[2]]); // p5 is upstairs at kickoff: a deferred start
 api.tick(3000+TICK);
 for(let i=0;i<24;i++){
  const start=api.last('p'+i,'state')?.spawn;if(!start||i===7)continue; // p7 never answers
  if(i===3){await api.say('p3',{op:'landed',match:id,ok:false});continue;} // p3 declines
  await api.say('p'+i,{op:'landed',match:id,ok:true});api.pose('p'+i,start);
 }
 api.pose('p5',world.at);api.tick(TICK);const back=api.last('p5','state')?.spawn;
 if(back){await api.say('p5',{op:'landed',match:id,ok:true});api.pose('p5',back);}
 for(let k=0;k<5;k++){for(let i=0;i<24;i+=3)await api.say('p'+i,{op:'fire',dir:[k%2?.8:-.8,.1,.59]});api.tick(450);}
 api.leave('p9');api.tick(2000);
 api.pose('p11',[world.at[0],world.above,world.at[2]]);api.tick(OFF_DECK_MS+500);
 api.tick(MATCH_MS);
}

// A stub floor: a plane with every third spot blocked, a wall at x=40, a second floor above.
const stub={at:[0,0,0],above:6,deck:p=>p.pos[1]>3?3:2,shapes:{update(){},
 stand:at=>Math.round(at[0]*.8+at[2]*.8)%3===0?null:[at[0],0,at[2]],
 wall:(a,b)=>{
  if(a[1]>=0&&b[1]<0){const t=a[1]/(a[1]-b[1]);return {t,point:a.map((v,i)=>v+(b[i]-v)*t),normal:[0,1,0]};}
  if(a[0]<40&&b[0]>=40){const t=(40-a[0])/(b[0]-a[0]);return {t,point:a.map((v,i)=>v+(b[i]-v)*t),normal:[-1,0,0]};}
  return null;
 }}};
let packets=0;
packets+=await same('stub, old pages',stub,api=>oldPages(api,stub));
packets+=await same('stub, #776 pages',stub,api=>newPages(api,stub));
packets+=await same('stub, mixed pages',stub,api=>newPages(api,stub,{tagsFor:i=>i%2===0}));
console.log(`PASS on a stub floor, old-page, #776-page and mixed rosters play packet for packet as on main (${packets} packets).`);

const prepared='output/leo-interior-v02/prepared-walk';
if(await fs.stat(prepared).then(s=>s.isDirectory(),()=>false)){
 const lifts=LIFTS.map(spec=>({spec,state:liftState(spec)})),floors=current.paintballFloors(layout.decks,lifts),floor=n=>floors.find(f=>f.deck===n).y;
 const ship={at:[-135,floor(2),-52.5175106],above:floor(3)+.1,deck:(pose,prev)=>current.paintballDeck(pose,prev,floors,lifts),
  shapes:await loadPaintballCollision(lifts,prepared)};
 packets=0;
 packets+=await same('built ship, old pages',ship,api=>oldPages(api,ship));
 packets+=await same('built ship, #776 pages',ship,api=>newPages(api,ship));
 packets+=await same('built ship, mixed pages',ship,api=>newPages(api,ship,{tagsFor:i=>i%2===0}));
 console.log(`PASS on the built ship, the same rosters play packet for packet as on main (${packets} packets).`);
}else console.log('SKIP the built ship: prepared walk is unavailable.');
