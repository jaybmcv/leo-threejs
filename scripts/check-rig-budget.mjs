// Other visitors' rig budget (src/walk/rig-budget.js): within a frame's share, the biggest on screen solve most, nobody
// below the rig's slowest pace (20 fps), those that must be drawn every frame every frame, and out of view at the slowest
// pace; the tier (how many get a body) follows what this page's solves cost, one body at a time and steady under timing
// noise; a stall does not move it; and the solves that actually run (rig-pace.js, as avatar.js runs it, held past the
// frame's cap as remotes.js holds them) stay within the budget on average and within the cap on every frame, at 30, 60
// and 144 Hz.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createRigBudget} from '../src/walk/rig-budget.js';
import {rigPace} from '../src/walk/rig-pace.js';
import {RemotePlayers} from '../src/walk/remotes.js';

let passed=0;const pass=name=>{passed++;console.log('PASS '+name);};
const CAP=.05,HALF_S=1/30;
// A budget that has seen frames of `frameS` and solves of `solveMs` long enough to settle (and its tier with them).
function settled(frameS,solveMs,{seconds=30,...o}={}){
 const b=createRigBudget({cap:CAP,most:24,least:6,...o});
 for(let t=0;t<seconds;t+=frameS){b.frame(frameS);b.spent(solveMs,1);}
 return b;
}
// What a rate costs a frame, as rig-pace.js runs it: one solve every floor(every/frame) frames.
const costOf=(every,frameS)=>{const gap=every===true?CAP:every;return gap>0?1/Math.max(1,Math.floor(Math.min(gap,CAP)/frameS+1e-6)):1;};
const big=n=>Array.from({length:n},()=>({natural:0,forced:false}));

// A desktop at 60 Hz, solves of 0.1 ms: 24 bodies all big on screen.
{
 const b=settled(1/60,.1),rates=b.rates(big(24)),spend=rates.reduce((s,e)=>s+costOf(e,1/60),0),{solves}=b.state;
 assert.ok(Math.abs(solves-.08*16.667/.1)<.2,`the budget buys ${solves} solves a frame`);
 assert.ok(spend<=solves+1e-9,`spent ${spend} of ${solves}`);
 assert.ok(rates.every(e=>e<=CAP),'nobody below 20 fps');
 for(let i=1;i<rates.length;i++)assert.ok(rates[i]>=rates[i-1],`the bigger first: ${rates}`);
 const full=rates.filter(e=>e===0).length;assert.ok(full>=4&&full<24,`${full} every frame`);
 assert.equal(b.tier,24);
 pass(`a desktop with 24 big on screen: ${full} solve every frame, the rest at ${[...new Set(rates.filter(e=>e>0).map(e=>Math.round(1/e)))].join('/')} fps, ${spend.toFixed(1)} of ${solves.toFixed(1)} solves a frame`);
}
// What a body wants is the most it gets: one small on screen is never given more.
{
 const b=settled(1/60,.02),rates=b.rates([{natural:0},{natural:HALF_S},{natural:CAP},{natural:true}]);
 assert.deepEqual(rates,[0,HALF_S,CAP,true]);
 pass('with room to spare each body has its natural rate, and no more; one out of view keeps the slowest pace');
}
// Forced (the selfie booth, a grapple line out) solve every frame even past the budget, and the rest still at 20 fps.
{
 const b=settled(1/60,.5),rates=b.rates([...Array.from({length:4},()=>({natural:0,forced:true})),...big(10)]);
 assert.deepEqual(rates.slice(0,4),[0,0,0,0]);assert.ok(rates.slice(4).every(e=>e===CAP),`${rates}`);
 pass('those that must be drawn every frame solve every frame; the rest fall to 20 fps');
}
// A phone: 30 fps, solves of 0.6 ms. At 30 Hz the slowest pace is a solve every frame (rig-pace.js), and the budget buys
// about 4.4 a frame: the tier steps down to the least, six, one body at a time half a second apart, and back up to 24
// when solves get cheaper.
{
 const b=createRigBudget({cap:CAP,most:24,least:6});const seen=[b.tier];let t=0;
 for(;t<3;t+=1/30){b.frame(1/30);b.spent(.6,1);seen.push(b.tier);}
 for(let i=1;i<seen.length;i++)assert.ok(Math.abs(seen[i]-seen[i-1])<=1,'one body at a time');
 const changes=seen.filter((x,i)=>i&&x!==seen[i-1]).length;assert.ok(changes<=Math.ceil(3/.5),`${changes} changes in 3 s`);
 for(;t<25;t+=1/30){b.frame(1/30);b.spent(.6,1);}
 assert.equal(b.tier,6,`the tier settles at ${b.tier}`);
 for(let u=0;u<25;u+=1/30){b.frame(1/30);b.spent(.09,1);}
 assert.equal(b.tier,24,`and recovers to ${b.tier}`);
 pass('a phone: the tier steps down to 6 one body at a time, and back to 24 when solves get cheaper');
}
// Steady under timing noise: solves of 0.198 to 0.202 ms at 60 Hz put the room right on a tier's edge; it settles and
// stays.
{
 const b=settled(1/60,.2);let changes=0,last=b.tier;
 for(let i=0;i<600;i++){b.frame(1/60);b.spent(.198+.004*((i*7919)%101)/100,1);if(b.tier!==last){changes++;last=b.tier;}}
 assert.ok(changes<=1,`${changes} tier changes in 10 s of noise`);
 pass(`timing noise at a tier's edge moves the tier ${changes} time${changes===1?'':'s'} in 10 s`);
}
// Steady under frame-length jitter too: frames of 1/60 s plus or minus 0.12 ms, solves of 0.2 ms (a tier below 24).
{
 const b=settled(1/60,.2);let changes=0,last=b.tier;
 for(let i=0;i<1200;i++){b.frame(1/60+(i%2?.00012:-.00012));b.spent(.2,1);if(b.tier!==last){changes++;last=b.tier;}}
 assert.ok(b.tier<24,`the tier is below its cap (${b.tier}), so it could move`);assert.ok(changes<=1,`${changes} tier changes in 20 s of jitter`);
 pass(`frame-length jitter about 60 Hz moves the tier ${changes} time${changes===1?'':'s'} in 20 s (at ${b.tier})`);
}
// A stall: main.js clamps a frame to 0.1 s, so twenty stalled frames come as 0.1 s each; they are let go (thirty in a
// row would mean the page is that slow), and a frame without a solve says nothing of its cost. Solves of 0.2 ms, so the
// tier is below its cap and could fall.
{
 const b=settled(1/60,.2),before=b.state;for(let i=0;i<20;i++)b.frame(.1);b.frame(0);b.frame(-1);b.spent(5,0);
 const after=b.state;assert.ok(Math.abs(after.frameS/before.frameS-1)<.15,`frame ${before.frameS} -> ${after.frameS}`);
 assert.equal(after.solveMs,before.solveMs);assert.equal(after.tier,before.tier);
 pass(`twenty stalled frames move the frame length ${(100*(after.frameS/before.frameS-1)).toFixed(0)}% and the tier not at all`);
}
// The solves that run, as avatar.js runs them (rig-pace.js), held past the frame's cap as remotes.js holds them: 24 big
// bodies for 10 s, in step (all made at once, the worst case), the rates given afresh each frame. On average within the
// budget (or, where it cannot carry them all at the slowest pace, within what that pace needs: 120 Hz with solves of
// 0.22 ms, as a desktop measured), on no frame after the first past the cap, and each body at least 20 a second.
for(const [hz,ms] of [[30,.1],[60,.1],[144,.1],[120,.22]]){
 const f=1/hz,b=settled(f,ms),paces=Array.from({length:24},()=>rigPace(CAP)),solved=new Array(24).fill(0);let total=0,frames=0,most=0;
 for(let t=0;t<10;t+=f,frames++){
  const rates=b.rates(big(24)),cap=b.frameCap(24);let now=0;
  paces.forEach((p,i)=>{const n=p(f,rates[i],'walk',now>=cap).length;solved[i]+=n;now+=n;});
  // (the first frame is every body's first input, which always solves: rig-pace.js)
  total+=now;if(frames)most=Math.max(most,now);
 }
 const per=total/frames,{solves}=b.state,cap=b.frameCap(24),floor=24/Math.max(1,Math.floor(CAP*hz+1e-6));
 assert.ok(per<=Math.max(solves,floor)*1.05,`${hz} Hz: ${per.toFixed(2)} solves a frame against ${solves.toFixed(2)} (the slowest pace needs ${floor.toFixed(2)})`);
 assert.ok(most<=Math.ceil(cap)+1,`${hz} Hz: a frame ran ${most} solves against a cap of ${cap.toFixed(1)}`);
 assert.ok(solved.every(n=>n>=20*10*.97),`${hz} Hz: each solved at least 20 a second: ${Math.min(...solved)}`);
 pass(`${hz} Hz, solves of ${ms} ms, through rig-pace for 10 s: ${per.toFixed(2)} solves a frame against ${solves.toFixed(2)}, at most ${most} on a frame (cap ${cap.toFixed(1)}), each body at least ${(Math.min(...solved)/10).toFixed(0)} a second`);
}
// Held, a body gathers its time and catches up a cap at a time: none of it is lost, and no step is longer than the cap
// (the figure clamps a longer one: dlCatFigure.ts), even when an input changes after it was held six frames.
{
 const p=rigPace(CAP);let time=0,longest=0;const run=out=>{for(const x of out){time+=x.dt;longest=Math.max(longest,x.dt);}};
 for(let i=0;i<120;i++)run(p(1/60,0,'walk',i%3===0));
 for(let i=0;i<10;i++)run(p(1/60,0,'walk'));
 for(let i=0;i<6;i++)run(p(1/60,0,'walk',true));
 const changed=p(1/60,0,'jump');run(changed);for(let i=0;i<10;i++)run(p(1/60,0,'jump'));
 assert.ok(Math.abs(time-147/60)<1e-9,`solved ${time} of ${147/60} s`);assert.ok(longest<=CAP+1e-9,`a step of ${longest} s`);
 assert.ok(changed.length>=3&&changed.at(-1).prior===false,`the change's steps: ${JSON.stringify(changed)}`);
 pass(`a held body loses no time and no step passes the cap: six held frames then a change solve as ${changed.map(x=>Math.round(x.dt*1000)).join(' + ')} ms`);
}
// Same-deck gear uses the viewer's budget, both in a match and while spectating.
for(const [viewer,equipped] of [['member',23],['spectator',24],['small match',2],['after the match',0]]){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),dressed=new Map(),crowd=[];
 const remotes=new RemotePlayers(scene,{dressed:()=>dressed,labels:{getBoundingClientRect:()=>({width:1280,height:720})}});
 remotes.budget=settled(1/30,.6);remotes.crowdTier={count:0,begin(){},place(r){crowd.push(r.id);},end(){}};
 for(let i=0;i<25;i++){
  const id='cat'+i;remotes.onPose({id,pos:[0,0,-32-i],yaw:0},1000);
  const holder=new T.Group();scene.add(holder);
  remotes.remotes.get(id).walker={holder,body:new T.Group(),setFur(){},update:()=>0,solveMs:0};
  if(i>=25-equipped)dressed.set(id,i);
 }
 remotes.update(1/30,{camera,low:-2,high:2},1001);
 const rigs=[...remotes.remotes.values()].filter(r=>r.walker).map(r=>r.id);
 assert.equal(rigs.length,6);assert.equal(crowd.length,19);
 assert.equal(rigs.filter(id=>dressed.has(id)).length,Math.min(equipped,6));
 assert(rigs.every(id=>!crowd.includes(id)));
 pass(`${viewer} keeps six full rigs and draws the other 19 as crowd stand-ins`);
}
console.log(`rig budget: ${passed} checks passed`);
