// Paws Off's shared rounds (server/gym.mjs), run with made-up runners on a made-up clock: whoever lasts longest is first
// however their run ends (falling, stepping off, the 3-minute end), equal times share a place, a time is never more than
// the round has run, a lost connection ends a run at its last pose, and the messages are the ones today's page reads.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createGym} from '../server/gym.mjs';
let checks=0;const pass=name=>{checks++;console.log('PASS '+name);};

// A clock that moves only when told: timers fire on the way, in order.
let now=1e6;const timers=new Set(),real={setTimeout:globalThis.setTimeout,clearTimeout:globalThis.clearTimeout};
globalThis.setTimeout=(f,ms)=>{const t={f,at:now+ms};timers.add(t);return t;};
globalThis.clearTimeout=t=>timers.delete(t);
function wait(s){
 const end=now+s*1000;
 for(;;){const next=[...timers].filter(t=>t.at<=end).sort((a,b)=>a.at-b.at)[0];if(!next)break;timers.delete(next);now=next.at;next.f();}
 now=end;
}
const gym=createGym({log(){},send:(ws,msg)=>ws.push(msg),now:()=>now});
const runner=name=>({id:'voyager-'+name,name,ready:true,playing:true,pos:[0,0,0],ws:[],posedAt:now});
const heard=(v,e)=>v.ws.filter(m=>m.e===e);
// A round of these runners, just started: its number.
function round(...all){for(const v of all)gym.message(v,{e:'in'});wait(6);const go=heard(all[0],'go').at(-1);assert.equal(go.runners.length,all.length);return go.round;}
const fell=(v,id,t)=>gym.message(v,{e:'fell',round:id,t,cleared:1}),off=v=>gym.message(v,{e:'off'});
const ranks=v=>heard(v,'results').at(-1).ranks.map(r=>[r.place,r.name,r.t,r.how]);

try{
 {const ana=runner('Ana'),bea=runner('Bea'),id=round(ana,bea);
  wait(30);fell(bea,id,30);wait(36);off(ana);
  assert.deepEqual(ranks(bea),[[1,'Ana',66,'left'],[2,'Bea',30,'fell']]);pass('the last one running wins, though they then step off');}
 {const ana=runner('Ana'),bea=runner('Bea'),id=round(ana,bea);
  wait(12);fell(bea,id,12);wait(168);
  assert.deepEqual(ranks(bea),[[1,'Ana',180,'left'],[2,'Bea',12,'fell']]);assert.equal(gym.rounds,0);pass('still running when the 3 minutes are up: first, with 180 s');}
 {const ana=runner('Ana'),bea=runner('Bea'),cal=runner('Cal'),id=round(ana,bea,cal);
  wait(20);fell(cal,id,20);wait(160);
  assert.deepEqual(ranks(cal),[[1,'Ana',180,'left'],[1,'Bea',180,'left'],[3,'Cal',20,'fell']]);pass('two still running at the end share first place, and the next is third');}
 {const ana=runner('Ana'),bea=runner('Bea'),cal=runner('Cal'),id=round(ana,bea,cal);
  wait(10);off(cal);wait(30);fell(ana,id,40);fell(bea,id,40);
  assert.deepEqual(ranks(ana),[[1,'Ana',40,'fell'],[1,'Bea',40,'fell'],[3,'Cal',10,'left']]);pass('equal times are a tie; stepping off early is still last');}
 {const ana=runner('Ana'),bea=runner('Bea'),id=round(ana,bea);
  wait(20);fell(bea,id,900);wait(5);fell(ana,id,25);
  assert.deepEqual(ranks(ana),[[1,'Ana',25,'fell'],[2,'Bea',20.5,'fell']]);pass('a made-up time is cut to what the round had run');}
 {const ana=runner('Ana'),bea=runner('Bea'),id=round(ana,bea);
  wait(20);bea.posedAt=now;wait(20);ana.posedAt=now;fell(ana,id,40);wait(10);gym.left(bea);
  assert.deepEqual(ranks(ana),[[1,'Ana',40,'fell'],[2,'Bea',20,'left']]);pass('a connection that died at 20 s and was noticed at 50 s counts for 20 s');}
 {const ana=runner('Ana'),bea=runner('Bea'),id=round(ana,bea);
  wait(30);fell(bea,id,30);gym.message(bea,{e:'in'});assert.equal(heard(bea,'wait').at(-1).round,id+1);wait(3);off(ana);
  assert.deepEqual(ranks(bea),[[1,'Ana',33,'left'],[2,'Bea',30,'fell']]);
  // (Bea steps off the next countdown: nobody is left in it, so it is dropped)
  off(bea);wait(20);assert.equal(gym.rounds,0);assert.equal(timers.size,0);pass('a runner already in the next countdown still hears the round they left; nothing is left behind');}
 // The page (src/walk/paws-off/game.js) reads these messages as they were: the same names, fields and two ways out.
 {const ana=runner('Ana'),id=round(ana);wait(5);fell(ana,id,5);
  assert.deepEqual(ana.ws.map(m=>[m.m,m.e,Object.keys(m).join()]),[['gym','wait','m,e,round,ms,n'],['gym','go','m,e,round,seed,runners'],['gym','out','m,e,round,id,t,how,running'],['gym','results','m,e,round,ranks']]);
  assert.deepEqual(ana.ws.at(-1).ranks,[{id:ana.id,name:'Ana',t:5,how:'fell',place:1}]);pass('the messages keep their names and fields');}
}finally{Object.assign(globalThis,real);}
for(const f of ['live-core','live-core.authoring','live-core.prepared','live-core.public'])
 assert((await fs.readFile(`server/${f}.mjs`,'utf8')).includes('v.posedAt=Date.now();'),f+': says when each visitor last posed');
pass('all four server copies say when a visitor was last heard');
console.log(`check-gym: ${checks} checks passed`);
