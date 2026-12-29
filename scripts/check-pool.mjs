// Paw Pool's rules (src/walk/pool/rules.js), played headless: the rack, a kick, balls meeting, cushions, pockets, the
// cue ball coming back after it drops, the aim line, a bot clearing whole racks against the clock, and the same seed
// and the same kicks playing the same game. The bot's fastest clear sets the server's floor for a believable time.
// Then 8-ball for two players (src/walk/pool/eightball.js): each rule on a shot set up by hand, first kicks that open
// nothing (really kicked, and once through the screen), ball in hand, and the computer opponent
// (src/walk/pool/bot.js) playing whole matches at each level. Last, the sounds on a stand-in audio device.
import {newGame,step,kick,aim,rack,left,TABLE,R,STEP,POCKETS,HEAD,FOOT,MAX_SPEED} from '../src/walk/pool/rules.js';
import {POOL_FASTEST_S} from '../src/walk/pool/limits.js';
import {newMatch,judge,legal,place,onEight,GROUPS} from '../src/walk/pool/eightball.js';
import {createBot,lineUp,LEVELS} from '../src/walk/pool/bot.js';
import {createSound} from '../src/walk/pool/sound.js';
import {overlayPage} from './overlay-page.mjs';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';

// Whole matches between two levels, `names`, taking turns to sit first and to break, from seed `from`. Every choice is
// held to the rules without asking bot.js: the match untouched by choosing, a spot the cue ball may go to, a ball it may
// strike. `steady` takes the wobble out of both hands, so a kick goes exactly where it was meant. Returns what each level
// did and anything wrong. (This file starts itself in worker threads to play them, below, so the check stays short.)
function levelMatches({names,from,n,steady=false}){
 const bad=[],tally=()=>({kicks:0,pots:0,fouls:0,hand:0,handPots:0,breaks:0,dead:0,snookered:0,wins:0,slowest:0}),by=names.map(tally),log=[];
 const level=l=>steady?{...LEVELS[l],aim:0,power:0}:l;let finished=0;
 for(let i=0;i<n;i++){
  const seed=from+i,first=i%2,m=newMatch(seed,(i>>1)%2),bots=names.map((l,k)=>createBot(level(l),seed*2+k)),who=p=>first?1-p:p;let kicks=0;
  const wrong=what=>bad.push(`${names.join(' v ')} seed ${seed} kick ${kicks}: ${what}`);
  while(m.winner===null&&kicks++<300){
   const p=m.turn,t=by[who(p)],breaking=!m.broken,hand=m.inHand,g=m.g,cue=g.balls[0],was=JSON.stringify(m),t0=performance.now(),c=bots[who(p)].choose(m);
   t.slowest=Math.max(t.slowest,performance.now()-t0);
   if(JSON.stringify(m)!==was)wrong('choosing changed the match');
   if(!Number.isFinite(c.angle)||!(c.power>=.04&&c.power<=1)||!(c.think>=.5&&c.think<=2.5))wrong('no proper kick: '+JSON.stringify(c));
   if(c.cue){
    const {x,y}=c.cue;
    if(!hand)wrong('moved the cue ball without ball in hand');
    if(Math.abs(x)>TABLE.w/2-R+1e-9||Math.abs(y)>TABLE.h/2-R+1e-9||hand==='kitchen'&&x>HEAD.x+1e-9||POCKETS.some(q=>Math.hypot(x-q.x,y-q.y)<q.r)||g.balls.some(b=>b.n&&!b.potted&&Math.hypot(b.x-x,b.y-y)<2*R))wrong(`the cue ball put where it can't go (${x}, ${y})`);
    if(!place(m,x,y)||cue.x!==x||cue.y!==y)wrong('place() moved or refused its spot');
   }
   if(!legal(m,c.ball)||g.balls[c.ball].potted)wrong(`meant to strike the ${c.ball}`);
   if(steady&&!c.snookered){const a=aim(g,c.angle);if(a.ball&&a.ball.n!==c.ball)wrong(`meant the ${c.ball}, but its line meets the ${a.ball.n}`);}
   if(c.snookered){t.snookered++;if(hand)wrong('no fair kick found with ball in hand');}
   log.push([c.angle,c.power,c.cue?.x]);
   kick(g,c.angle,c.power);m.inHand=null;while(g.phase==='roll')step(g);const r=judge(m);
   if(g.balls.some(b=>!Number.isFinite(b.x)||!Number.isFinite(b.y)||!b.potted&&(Math.abs(b.x)>TABLE.w/2||Math.abs(b.y)>TABLE.h/2)))wrong('a ball left the table');
   if(m.groups[0]&&m.groups[0]===m.groups[1])wrong('both players on one group');
   if(r.foul&&m.winner===null&&!m.inHand)wrong('a foul without ball in hand');
   if(cue.potted)wrong('the cue ball left off the table');
   if(breaking){t.breaks++;if(!m.broken)t.dead++;continue;}
   const potted=r.keep||r.win===p;t.kicks++;if(potted)t.pots++;if(r.foul)t.fouls++;if(hand){t.hand++;if(potted)t.handPots++;}
  }
  if(m.winner===null)continue;
  finished++;by[who(m.winner)].wins++;
  if(m.why==='eight'&&!GROUPS[m.groups[m.winner]].every(b=>m.g.balls[b].potted))wrong('a win with the group still up');
 }
 return {names,n,finished,by,bad,log};
}
if(!isMainThread){parentPort.postMessage(levelMatches(workerData));process.exit();}
const inWorker=job=>new Promise((done,fail)=>{const w=new Worker(new URL(import.meta.url),{workerData:job});w.once('message',done);w.once('error',fail);});
// Started now and read at the end, while the rest of the check runs.
const levelJobs=Promise.all([
 {names:['easy','normal'],from:7000,n:50},{names:['easy','normal'],from:7050,n:50},
 {names:['normal','hard'],from:7000,n:50},{names:['normal','hard'],from:7050,n:50},
 {names:['easy','hard'],from:7100,n:20,steady:true},{names:['normal','hard'],from:7120,n:20,steady:true},
].map(inWorker));

const problems=[],log=(...a)=>console.log(...a);
const expect=(ok,what)=>{if(!ok)problems.push(what);log(ok?'ok  ':'FAIL',what);};
// The pages' part of a clear (walk/main*.js, all four): it goes to the link even while the link is down, since the link
// holds a finish while it reconnects (net/live.js heldFinishes); the game hears 'offline' only when the link says it
// never went.
for(const {page,found,submit} of (await import('./page-submit.mjs')).pageSubmits('ms,shots','pool')){
 const calls=[],told=found?submit({live:false,cleared:(...a)=>calls.push(a)},61500,22):[];
 expect(calls.length===1&&calls[0][0]===61500&&calls[0][1]===22&&!told.length,`${page}: a clear with the link down is handed to the link to hold, and nothing is said yet`);
 calls[0]?.[2]?.();expect(told.length===1&&told[0].ok===false&&told[0].why==='offline',`${page}: when the link says it never went, the game says offline`);
 expect(found&&submit(null,61500,22)[0]?.why==='offline',`${page}: with no link at all, offline is said at once`);
}
const settle=(g,limit=60)=>{const all=[];for(let i=0;i<limit/STEP&&g.phase==='roll';i++)all.push(...step(g));return all;};
const onTable=b=>b.potted||(Math.abs(b.x)<=TABLE.w/2-R+1e-9&&Math.abs(b.y)<=TABLE.h/2-R+1e-9)||POCKETS.some(p=>Math.hypot(b.x-p.x,b.y-p.y)<p.r+R);

{const r=rack(3),ns=r.map(b=>b.n).sort((a,b)=>a-b);
 expect(ns.join()===Array.from({length:15},(_,i)=>i+1).join(),'the rack holds balls 1-15 once each');
 const apex=r.find(b=>b.x===Math.min(...r.map(q=>q.x))),eight=r.find(b=>b.n===8);
 expect(apex.n===1&&Math.abs(apex.x-FOOT.x)<1e-9&&Math.abs(eight.y)<1e-9,'the 1 on the foot spot, the 8 in the middle');
 let overlap=false;for(const a of r)for(const b of r)if(a!==b&&Math.hypot(a.x-b.x,a.y-b.y)<2*R)overlap=true;
 expect(!overlap,'no two racked balls overlap');}

{const g=newGame(1);expect(g.balls.length===16&&g.balls[0].x===HEAD.x&&left(g)===15&&g.phase==='aim','a new game: the cue ball on the head spot, fifteen to pot');
 expect(!kick(Object.assign(newGame(1),{phase:'roll'}),0,1),'no kick while balls roll');}

// A straight kick down the table breaks the rack: the cue ball hits the 1, balls spread, all stay on the table.
{const g=newGame(2);kick(g,0,1);const ev=settle(g);
 const spread=g.balls.filter(b=>b.n&&!b.potted&&Math.hypot(b.x-FOOT.x,b.y)>1.5).length;
 expect(ev.some(e=>e.startsWith('click'))&&spread>=5,`a full kick breaks the rack (${spread} balls spread, ${15-left(g)} potted)`);
 expect(g.balls.every(onTable)&&g.phase!=='roll','after the break everything is still and on the table');}

// A ball sent straight at a corner pocket drops; one sent at a cushion comes back slower.
{const g=newGame(4);g.balls.forEach(b=>{if(b.n>1)b.potted=true;});const one=g.balls[1];Object.assign(one,{x:5,y:2});
 g.balls[0].x=4;g.balls[0].y=1;kick(g,Math.atan2(one.y-1,one.x-4),.6);const ev=settle(g);
 expect(one.potted&&ev.includes('pot')&&g.potted.includes(1),'a ball struck at a corner pocket drops');
 expect(g.phase==='done'&&ev.includes('clear'),'the last ball down clears the rack');}
{const g=newGame(5);g.balls.forEach(b=>{if(b.n)b.potted=true;});g.balls[1].potted=false;Object.assign(g.balls[1],{x:-6,y:-3});
 const cue=g.balls[0];Object.assign(cue,{x:3,y:0});kick(g,Math.PI/2,.5);let max=0,turned=false;
 for(let i=0;i<20/STEP&&g.phase==='roll';i++){step(g);max=Math.max(max,cue.y);if(cue.vy<0)turned=true;}
 expect(turned&&max<=TABLE.h/2-R+1e-9&&!cue.potted,'a ball meets the cushion and comes back');}

// The side pockets: a ball rolled along the cushion past the middle drops there; the cue ball that drops comes back.
{const g=newGame(6);g.balls.forEach(b=>{if(b.n>1)b.potted=true;});Object.assign(g.balls[1],{x:-3,y:TABLE.h/2-R-.01});
 const cue=g.balls[0];Object.assign(cue,{x:-4,y:TABLE.h/2-R-.01});kick(g,0,.5);settle(g);
 expect(g.balls[1].potted,'a ball rolled along the long cushion drops in the side pocket');}
{const g=newGame(7);const cue=g.balls[0];Object.assign(cue,{x:-6,y:-3});kick(g,Math.atan2(-1,-1),.5);const ev=settle(g);
 expect(ev.includes('scratch')&&!cue.potted&&Math.abs(cue.y-HEAD.y)<1e-9&&cue.x<=HEAD.x&&g.phase==='aim','the cue ball that drops comes back to the head spot');}

// The aim line: straight at the 1 it stops a ball's width short and sends the 1 straight on; past every ball, a cushion.
{const g=newGame(8);const a=aim(g,0);
 expect(a.ball?.n===1&&Math.abs(a.x-(FOOT.x-2*R))<1e-6&&Math.abs(a.dir[0]-1)<1e-6,'the aim line meets the 1 a ball short of it, and the 1 goes on straight');
 const up=aim(g,-Math.PI/2);expect(!up.ball&&Math.abs(up.y-(-TABLE.h/2+R))<1e-6,'aimed away from every ball, the line ends at the cushion');}

// No energy from nowhere: total speed never rises without a kick.
{const g=newGame(9);kick(g,.02,1);let before=Infinity,gained=false;
 for(let i=0;i<30/STEP&&g.phase==='roll';i++){step(g);const e=g.balls.reduce((s,b)=>s+b.vx*b.vx+b.vy*b.vy,0);if(e>before*1.0001+1e-9)gained=true;before=e;}
 expect(!gained,'the balls never speed up on their own');}

// A bot plays whole racks (bot.js lineUp): the easiest pot on the table every time, with a perfectly steady hand. It
// shoots the moment everything is still, so its clear times are faster than a player's.
function play(seed,limit=40*60){
 const g=newGame(seed);let bad=null;
 kick(g,(seed%7-3)*.004,1);
 while(g.phase!=='done'&&g.t<limit){
  if(g.phase==='aim'){const s=lineUp(g);kick(g,s.angle,s.power);}
  step(g);
  if(!g.balls.every(onTable))bad='a ball left the table';
  if(g.balls.some(b=>!Number.isFinite(b.x)||!Number.isFinite(b.y)))bad='a ball went nowhere';
  if(bad)break;
 }
 return {seed,cleared:g.phase==='done',seconds:+g.t.toFixed(1),shots:g.shots,bad};
}
const games=[11,12,13,14,15,16,17,18].map(s=>play(s));
games.forEach(r=>log('     bot game',JSON.stringify(r)));
expect(games.every(r=>!r.bad),'bot games: no ball leaves the table');
expect(games.filter(r=>r.cleared).length>=6,`the bot clears most racks (${games.filter(r=>r.cleared).length} of ${games.length})`);
const fastest=Math.min(...games.filter(r=>r.cleared).map(r=>r.seconds));
log('     fastest bot clear',fastest,'s; the server refuses clears under',POOL_FASTEST_S,'s');
expect(POOL_FASTEST_S<=fastest*.6,'the server\'s floor sits well under the bot\'s fastest clear');
expect(JSON.stringify(play(21))===JSON.stringify(play(21)),'the same seed and kicks play the same game');
expect(MAX_SPEED>0&&TABLE.w===14&&TABLE.h===8,'the table is 14 x 8 m inside its rails');

// 8-ball. A shot set up by hand: what the cue ball struck first, whether a ball then reached a cushion, which balls
// dropped and whether the cue ball did; then the judge's verdict.
function shot(m,{first=null,rail=true,down=[],scratch=false}){
 const g=m.g;g.shot={first,rail,from:g.potted.length};
 for(const n of down){g.balls[n].potted=true;g.potted.push(n);}
 if(scratch)g.balls[0].potted=true;g.phase='aim';return judge(m);
}
const assigned=(m,p,group)=>{m.broken=true;m.groups[p]=group;m.groups[1-p]=group==='solids'?'stripes':'solids';m.inHand=null;m.turn=p;return m;};
const clearGroup=(m,group)=>{for(const n of GROUPS[group]){m.g.balls[n].potted=true;m.g.potted.push(n);}return m;};
{const m=newMatch(1);
 expect(m.turn===0&&m.inHand==='kitchen'&&!m.broken&&!m.g.shot,'8-ball: player 1 breaks, with ball in hand behind the head string');
 const r=shot(m,{first:1,down:[3]});
 expect(!r.foul&&r.keep&&m.turn===0&&!m.groups[0]&&!m.inHand,'a ball potted on the break: the breaker goes on, the table stays open');}
{const m=newMatch(2),r=shot(m,{first:1,scratch:true});
 const cue=m.g.balls[0];
 expect(r.foul==='scratch'&&m.turn===1&&m.inHand==='kitchen'&&!cue.potted&&cue.x<=HEAD.x,'a scratch on the break: player 2 has ball in hand behind the head string');}
{const m=newMatch(3),r=shot(m,{first:1,down:[8]}),eight=m.g.balls[8];
 expect(r.win===null&&r.keep&&m.turn===0&&!eight.potted&&Math.abs(eight.y)<1e-9&&eight.x>=FOOT.x&&!m.g.potted.includes(8),'the 8 potted on the break comes back to the foot spot and the breaker goes on');}
{const m=newMatch(4);shot(m,{first:1});
 expect(m.turn===1&&!m.inHand,'a break that pots nothing passes the turn, no foul');
 const r=shot(m,{first:2,down:[11]});
 expect(!r.foul&&r.assigned==='stripes'&&m.groups[1]==='stripes'&&m.groups[0]==='solids'&&r.keep&&m.turn===1,'on an open table, the first legal pot sets the groups (a solid struck first, a stripe down)');}
{const m=newMatch(5);shot(m,{first:1});const r=shot(m,{first:8});
 expect(r.foul==='wrong-ball'&&m.turn===0&&m.inHand==='table'&&!m.groups[0]&&!m.groups[1],'on an open table, the 8 struck first is a foul: ball in hand anywhere');}
{const m=assigned(newMatch(6),0,'stripes'),r=shot(m,{first:3,down:[12]});
 expect(r.foul==='wrong-ball'&&m.turn===1&&m.inHand==='table'&&m.g.balls[12].potted,'striking the other group first is a foul, and a ball potted on a foul stays down');}
{const m=assigned(newMatch(7),0,'stripes'),r=shot(m,{first:10,down:[2]});
 expect(!r.foul&&!r.keep&&m.turn===1&&!m.inHand,"potting only the other group's ball passes the turn, no foul");}
{const m=assigned(newMatch(8),0,'stripes'),r=shot(m,{first:10,rail:false});
 expect(r.foul==='no-rail'&&m.turn===1&&m.inHand==='table','nothing potted and no cushion after contact is a foul');
 const r2=shot(m,{});expect(r2.foul==='no-hit'&&m.turn===0,'striking no ball is a foul');}
{const m=assigned(newMatch(9),0,'stripes'),r=shot(m,{first:10,down:[10,8]});
 expect(r.win===1&&m.winner===1&&m.why==='eight-early'&&m.g.phase==='done','the 8 down before the group is cleared loses the game');}
{const m=clearGroup(assigned(newMatch(10),0,'stripes'),'stripes');
 expect(onEight(m,0)&&legal(m,8,0)&&!legal(m,1,0)&&!onEight(m,1),'with the group cleared, the 8 is the only ball to strike first');
 const r=shot(m,{first:3,down:[8]});expect(r.win===1&&m.why==='foul-on-eight','the 8 down after striking another ball first loses');}
{const m=clearGroup(assigned(newMatch(11),0,'stripes'),'stripes'),r=shot(m,{first:8,down:[8],scratch:true});
 expect(r.win===1&&m.why==='scratch-on-eight','the 8 down with the cue ball loses');}
{const m=clearGroup(assigned(newMatch(12),1,'solids'),'solids'),r=shot(m,{first:8,down:[8]});
 expect(r.win===1&&m.winner===1&&m.why==='eight'&&m.g.phase==='done','the 8 down cleanly after the whole group wins');}
{const m=assigned(newMatch(13),0,'stripes');for(const n of [9,10,11,12,13,14]){m.g.balls[n].potted=true;m.g.potted.push(n);}
 const r=shot(m,{first:15,down:[15,8]});expect(r.win===1&&m.why==='eight-early','the last of the group and the 8 on the same kick loses');}
// Ball in hand: kept inside the cushions and behind the head string after a break scratch, never on another ball.
{const m=newMatch(14),cue=m.g.balls[0];
 expect(place(m,-5,2)&&cue.x===-5&&cue.y===2,'ball in hand moves the cue ball behind the head string');
 expect(place(m,3,0)&&cue.x===HEAD.x,'behind the head string it stops at the line');
 const one=m.g.balls[1];m.inHand='table';const was=[cue.x,cue.y];
 expect(!place(m,one.x,one.y)&&cue.x===was[0]&&cue.y===was[1],"it can't be put on another ball");
 expect(place(m,99,0)&&cue.x===TABLE.w/2-R,'it stays inside the cushions');
 expect(!place(m,TABLE.w/2-R,TABLE.h/2-R),"it can't be put in a pocket's mouth");
 m.inHand=null;expect(!place(m,-5,0),'without ball in hand it stays put');}
// The real thing: a straight break records the 1 as the first ball struck and a cushion after it.
{const m=newMatch(15);kick(m.g,0,1);m.inHand=null;let ev=[];for(let i=0;i<60/STEP&&!ev.includes('still');i++)ev=step(m.g);
 expect(m.g.shot.first===1&&m.g.shot.rail&&m.g.phase==='aim'&&ev.includes('still'),'a break records the 1 struck first and a cushion after it, then waits to be judged');
 const r=judge(m);expect(m.broken&&!m.g.balls[0].potted&&(r.keep?m.turn===0:m.turn===1),'the break is judged');}

// A first kick that opens nothing is a foul, and the other player breaks a full rack from behind the head string. These
// are real kicks. `racked` compares every ball with where the match began, and the balls must be the same objects: the
// screen keeps hold of them.
const played=(m,angle,power)=>{kick(m.g,angle,power);m.inHand=null;while(m.g.phase==='roll')step(m.g);const moved=m.g.balls.slice(1).map(b=>({x:b.x,y:b.y}));return {r:judge(m),moved};};
const start=m=>{const list=m.g.balls,balls=[...list],from=balls.slice(1).map(b=>({x:b.x,y:b.y}));
 return {racked:()=>m.g.balls===list&&balls.every((b,i)=>list[i]===b)&&from.every((q,i)=>{const b=list[i+1];return b.x===q.x&&b.y===q.y&&!b.vx&&!b.vy&&!b.potted;}),
  most:moved=>Math.max(...moved.map((q,i)=>Math.hypot(q.x-from[i].x,q.y-from[i].y)))};};
const breakAgain=(m,p)=>!m.broken&&m.turn===p&&m.inHand==='kitchen'&&m.winner===null&&!m.groups[0]&&m.g.balls[0].x===HEAD.x&&!m.g.balls[0].potted&&!m.g.potted.length;
{const m=newMatch(61),s=start(m),{r}=played(m,0,.3);
 expect(r.foul==='no-hit'&&!r.keep&&!r.reracked&&s.racked()&&breakAgain(m,1)&&m.fouls[0]===1,'a first kick too weak to reach the rack is a foul: player 2 breaks the untouched rack from behind the line');
 expect(place(m,3,1)&&m.g.balls[0].x===HEAD.x,'and the cue ball may not be put past the line');
 const again=played(m,Math.PI/2,.9);expect(again.r.foul==='no-hit'&&s.racked()&&breakAgain(m,0),'missing it a second time hands the break back again');
 const {r:real}=played(m,.004,1);expect(!real.foul&&m.broken&&!m.inHand,'then a full kick is an ordinary break');}
{const m=newMatch(62),s=start(m),{r,moved}=played(m,0,.48);
 expect(r.first===1&&r.foul==='no-rail'&&r.reracked&&s.most(moved)>.001&&s.racked()&&breakAgain(m,1),`a first kick that only taps the rack (balls moved ${s.most(moved).toFixed(2)} m) is a foul: the same balls go back in the rack and player 2 breaks`);
 const two=shot(m,{first:1,down:[8]}),eight=m.g.balls[8];
 expect(two.win===null&&two.keep&&m.turn===1&&m.broken&&!eight.potted&&eight.x>=FOOT.x&&Math.abs(eight.y)<1e-9,'the 8 potted on the first real break after a missed one still comes back to its spot');}
{const m=newMatch(63),s=start(m),r=shot(m,{rail:false,scratch:true});
 expect(r.foul==='scratch'&&!r.reracked&&s.racked()&&breakAgain(m,1),'the cue ball dropping without touching the rack leaves the break to player 2 too');
 const r2=shot(m,{first:1,rail:false,down:[5]});expect(!r2.foul&&r2.keep&&m.broken&&m.turn===1&&m.g.balls[5].potted,'a ball potted on the break is a real break even if nothing reached a cushion');}
{const m=newMatch(64),r=shot(m,{first:1,rail:false,scratch:true});
 expect(r.foul==='scratch'&&r.reracked&&breakAgain(m,1),'the cue ball dropping after only a tap: racked again, and player 2 breaks');}
// Straight breaks of 20 racks at each power: every one is either a real break or racked again, never half of each. The
// soft ones are the fouls; from 80% power none is.
{const soft={};let mixed=0;
 for(const power of [.5,.6,.7,.8,.9,1]){soft[power]=0;for(let seed=100;seed<120;seed++){
  const m=newMatch(seed),s=start(m),{r,moved}=played(m,0,power);
  if(r.reracked){soft[power]++;if(!s.racked()||!breakAgain(m,1)||r.foul!=='no-rail')mixed++;}
  else if(!m.broken||s.most(moved)<.5||(r.foul&&r.foul!=='scratch'))mixed++;
 }}
 log('     straight breaks of 20 that open nothing, by power',JSON.stringify(soft));
 expect(!mixed&&soft[.5]===20&&soft[.8]+soft[.9]+soft[1]===0,'a soft break is always racked again, a firm one never');}

// The computer plays itself through whole matches. Every match must end with a winner and keep the rules' bookkeeping
// straight.
function match(seed,limit=400){
 const m=newMatch(seed,seed%2),bots=[createBot('normal',seed),createBot('normal',seed+1)];let bad=null,kicks=0;
 kick(m.g,(seed%7-3)*.004,1);m.inHand=null;
 while(m.winner===null&&kicks<limit){
  const ev=step(m.g);
  if(ev.includes('still')){
   const r=judge(m);
   if(m.groups[0]&&m.groups[0]===m.groups[1])bad='both players on one group';
   if(r.foul&&m.winner===null&&!m.inHand)bad='a foul without ball in hand';
   if(m.g.balls[0].potted)bad='the cue ball left off the table';
   if(m.winner===null){const s=bots[m.turn].choose(m);if(s.cue)place(m,s.cue.x,s.cue.y);kick(m.g,s.angle,s.power);m.inHand=null;kicks++;}
  }
  if(!m.g.balls.every(onTable))bad='a ball left the table';
  if(bad)break;
 }
 const g=m.g;
 if(m.why==='eight'&&!GROUPS[m.groups[m.winner]].every(n=>g.balls[n].potted))bad='a win with the group still up';
 return {seed,winner:m.winner,why:m.why,kicks:m.kicks,fouls:m.fouls,bad};
}
const matches=[31,32,33,34,35,36,37,38,39,40,41,42].map(s=>match(s));
matches.forEach(r=>log('     8-ball match',JSON.stringify(r)));
expect(matches.every(r=>!r.bad),"8-ball matches: the rules' bookkeeping holds and no ball leaves the table");
expect(matches.every(r=>r.winner!==null),`every 8-ball match ends with a winner (${matches.filter(r=>r.winner!==null).length} of ${matches.length})`);
expect(matches.filter(r=>r.why==='eight').length>=matches.length/2,`most matches are won by potting the 8 (${matches.filter(r=>r.why==='eight').length} of ${matches.length})`);
expect(new Set(matches.map(r=>r.winner)).size===2,'both players win some');
expect(JSON.stringify(match(41))===JSON.stringify(match(41)),'the same seed and kicks play the same match');

// The three levels against each other: 100 matches a pairing, and 40 more with steady hands.
{const jobs=await levelJobs,sum=(a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,k==='slowest'?Math.max(a[k],b[k]):a[k]+b[k]]));
 const pair=(a,b)=>({n:a.n+b.n,finished:a.finished+b.finished,low:sum(a.by[0],b.by[0]),high:sum(a.by[1],b.by[1])});
 const share=(a,b)=>100*a/b,pots=t=>share(t.pots,t.kicks),hand=t=>share(t.handPots,t.hand);
 const show=(name,t)=>log(`     ${name.padEnd(6)} wins ${t.wins}, pots on ${pots(t).toFixed(0)}% of kicks, fouls on ${share(t.fouls,t.kicks).toFixed(0)}%, pots with ball in hand ${hand(t).toFixed(0)}% of ${t.hand}, slowest choice ${t.slowest.toFixed(0)} ms`);
 const bad=jobs.flatMap(j=>j.bad);bad.slice(0,10).forEach(b=>log('     ',b));
 expect(!bad.length,`computer opponent: every kick in ${jobs.reduce((s,j)=>s+j.n,0)} matches is a fair one to try, from a spot the cue ball may go to`);
 expect(jobs.every(j=>j.finished===j.n),'and every match ends with a winner');
 expect(jobs.every(j=>j.by.every(t=>t.breaks&&!t.dead)),'and every break opens the rack');
 const en=pair(jobs[0],jobs[1]),nh=pair(jobs[2],jobs[3]);
 log('     easy v normal, 100 matches');show('easy',en.low);show('normal',en.high);log('     normal v hard, 100 matches');show('normal',nh.low);show('hard',nh.high);
 expect(pots(en.high)>=pots(en.low)+6&&pots(nh.high)>=pots(nh.low)+6,'normal pots more often than easy, and hard more often than normal');
 expect(en.high.wins>=65&&nh.high.wins>=65,`and wins more: normal ${en.high.wins} of 100 against easy, hard ${nh.high.wins} of 100 against normal`);
 expect([en.low,en.high,nh.low,nh.high].every(t=>t.hand>=20&&hand(t)>=70&&hand(t)>=pots(t)+20),'ball in hand is put to use: every level pots far more often with it than without');
 const steady=jobs[5].by[1];show('hard, steady',steady);
 expect(share(steady.fouls,steady.kicks)<=3,`with a steady hand the hard level all but never fouls: it sees one coming (${steady.fouls} of ${steady.kicks} kicks)`);
 const run=seed=>JSON.stringify(levelMatches({names:['easy','hard'],from:seed,n:1}).log);
 expect(run(7200)===run(7200)&&run(7200)!==run(7201),'the same seed plays the same match kick for kick, and another seed a different one');
 let refused=false;try{createBot('impossible');}catch{refused=true;}expect(refused&&Object.keys(LEVELS).join()==='easy,normal,hard','the levels are easy, normal and hard, and no other name is taken');}

// The game itself on a stand-in page (pool/game.js): a clear Leo live never answers must not say SAVING for good.
{const page=overlayPage(),pause=ms=>new Promise(r=>setTimeout(r,ms));try{
 const {createPawPool}=await import('../src/walk/pool/game.js');
 const sent=[];let answer=null;const p=createPawPool({scores:{request(){},start(){},submit(ms,shots){sent.push([ms,shots]);if(answer)p.setResult(answer);}}});
 // A practice rack cleared: the frame loop sees it done and sends the time. (A new rack waits out the 0.7 s after a clear.)
 const clear=async(t,shots)=>{if(p.state.screen==='done')await pause(750);p._begin('practice');Object.assign(p.state.game,{phase:'done',t,shots});return page.frame();};
 const waits=()=>page.timers.filter(t=>!t.cancelled);
 p.open();let wrote=await clear(61.5,22);
 expect(sent.length===1&&sent[0][0]===61500&&sent[0][1]===22&&p.state.screen==='done'&&wrote.includes('SAVING…'),'a cleared rack sends its time and says SAVING while it waits');
 expect(waits().length===1&&waits()[0].ms===6000,'it waits six seconds for Leo live to answer');
 waits()[0]?.f();wrote=page.frame();
 expect(p.state.result?.ok===false&&p.state.result.why==='unavailable'&&wrote.includes('THE BOARD DID NOT ANSWER')&&!wrote.includes('SAVING…'),'no answer in six seconds: it says the board did not answer, and stops saying SAVING');
 p.setResult({ok:true,ms:61500,best:61500,rank:2,newBest:true});wrote=page.frame();
 expect(wrote.some(s=>s.startsWith('NEW BEST')),'an answer that comes late is still shown');
 await clear(70,30);const wait=page.timers.at(-1);p.setResult({ok:true,ms:70000,best:61500,rank:2,newBest:false});
 expect(wait.cancelled&&p.state.result.ok,'an answer in time ends the wait');
 answer={ok:false,why:'offline'};const n=page.timers.length;wrote=await clear(80,40);
 expect(page.timers.length===n&&wrote.includes('OFFLINE: TIME NOT SAVED'),'offline is said at once, with nothing to wait for');
}finally{page.restore();}}
// And a first kick that misses, through the same screen: it has words for the foul and still says who is to break.
{const page=overlayPage();try{
 const {createPawPool}=await import('../src/walk/pool/game.js');
 const p=createPawPool({});p.open();p._begin('versus');p._aim(0);p._kick(.48);
 const m=p.state.match,balls=[...m.g.balls],at=balls.map(b=>b.x+','+b.y).slice(1).join(' ');let wrote=[];
 for(let i=0;i<400&&!m.last;i++)wrote=page.frame();
 expect(m.last?.reracked&&p.state.screen==='play'&&p.state.game.balls.every((b,i)=>b===balls[i])&&balls.map(b=>b.x+','+b.y).slice(1).join(' ')===at,'on the screen, a tapped rack is set back and the game goes on');
 // The banner is read from the game, not the page: it fades by the real clock, which this page's frames run ahead of.
 const says=p.state.banner;
 expect(says?.title==='FOUL · NO CUSHION AFTER CONTACT'&&says.sub==='PLAYER 2 · BALL IN HAND'&&wrote.includes('TO BREAK'),'and it says why, and that player 2 is to break');
}finally{page.restore();}}

// The sounds, on a stand-in audio device that writes down every voice and refuses what a real one would (a glide to
// zero, a time or value that is no number). Whether they sound good only ears can tell.
{const had={AudioContext:globalThis.AudioContext,webkitAudioContext:globalThis.webkitAudioContext};let made=0,voices=[];
 const num=v=>{if(!Number.isFinite(v))throw TypeError('not a finite number: '+v);return v;};
 const param=()=>{const set=[];return {set,value:0,setValueAtTime(v,t){set.push([num(v),num(t)]);},exponentialRampToValueAtTime(v,t){if(!(num(v)>0))throw RangeError('glides to '+v);set.push([v,num(t)]);}};};
 const node=o=>Object.assign(o,{connect:to=>to});
 class Audio{constructor(){made++;this.currentTime=1;this.sampleRate=8000;this.state='running';this.destination=node({});}
  createGain(){const n=node({gain:param()});this.last=n;if(this.voice){this.voice.gain=n.gain.set;this.voice=null;}return n;}
  createBiquadFilter(){return node({frequency:param()});}
  createBuffer(c,length,rate){return {duration:length/rate,getChannelData:()=>new Float32Array(length)};}
  createOscillator(){const v={freq:null,from:null,to:null},f=param();v.freq=f.set;voices.push(v);this.voice=v;return node({frequency:f,start(t){v.from=num(t);},stop(t){v.to=num(t);}});}
  createBufferSource(){const v={noise:true};voices.push(v);this.voice=v;return node({set buffer(b){v.length=b.duration;},start(t){v.from=num(t);v.to=t+v.length;}});}}
 const NEW=['turn','groups','win','lose'],OLD=['click:0.2','click:9.0','cushion','pot','scratch','foul','clear'];
 try{
  const hear=events=>{voices=[];createSound().play(events);return voices;},length=v=>Math.max(...v.map(o=>o.to))-1,loud=v=>Math.max(...v.flatMap(o=>o.gain.map(q=>q[0])));
  globalThis.AudioContext=Audio;delete globalThis.webkitAudioContext;
  const quiet=createSound(()=>true);quiet.play([...NEW,...OLD]);quiet.kick(1);quiet.rack();
  expect(made===0&&!voices.length,'with sound off nothing is played, and no audio device is even opened');
  const heard=Object.fromEntries([...NEW,...OLD].map(e=>[e,hear([e])]));
  expect(Object.values(heard).every(v=>v.length&&v.every(o=>o.to>o.from&&o.gain.length>1)),'every sound plays, the new turn, groups, win and lose among them, with nothing a real device would refuse');
  expect(new Set(NEW.concat('clear','foul').map(e=>heard[e].filter(o=>!o.noise).map(o=>o.freq[0][0]).join())).size===6,'turn, groups, win, lose, a cleared table and a foul are six different tunes');
  const notes=e=>heard[e].filter(o=>!o.noise).map(o=>o.freq[0][0]);
  expect(notes('win').at(-1)>notes('win')[0]&&notes('lose').at(-1)<notes('lose')[0],'winning climbs and losing falls');
  const soft=heard['click:0.2'],hard=heard['click:9.0'];
  expect(hard[0].freq[0][0]>soft[0].freq[0][0]*1.5&&loud(hard)>loud(soft)*2,'a hard click is higher as well as louder than a soft one');
  expect(length(heard.pot)>=.5&&length(heard.pot)<=.9&&heard.pot[0].gain[0][0]<.01,`a pot rolls away for ${length(heard.pot).toFixed(2)} s and swells in instead of ticking`);
  voices=[];createSound().play(['nothing','still','kick']);expect(!voices.length,"a name it doesn't know makes no sound");
  delete globalThis.AudioContext;let threw=false;try{const s=createSound();s.play([...NEW,...OLD]);s.kick(1);s.rack();}catch{threw=true;}
  expect(!threw,'a browser with no audio device plays on in silence');
 }finally{for(const k in had)if(had[k]===undefined)delete globalThis[k];else globalThis[k]=had[k];}
}

// The stationary rack keeps separate native texel rows for each number. The walk's usual
// warm-up must see that array, or its first appearance uploads every ball at once.
{
 const T=await import('three');
 const {batchDisplayRack}=await import('../src/walk/pool/display-rack.js');
 const {shaderSamples}=await import('../src/v2/shader-warmup.js');
 const group=new T.Group(),geometry=new T.SphereGeometry(.1,8,4);
 const balls=[0,1].map(i=>{
  const data=new Uint8ClampedArray([10+i,0,0,255,20+i,0,0,255]);
  const map=new T.CanvasTexture({width:1,height:2,getContext:()=>({getImageData:()=>({data})})});
  map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
  const ball=new T.Mesh(geometry,new T.MeshStandardMaterial({map}));ball.position.x=i;group.add(ball);return ball;
 });
 batchDisplayRack(group,balls);
 const rack=group.children[0],texture=rack.material.uniforms.rackSkins.value;
 expect(group.children.length===1&&rack.isInstancedMesh&&rack.count===2,'the fixed display rack uses one instanced draw');
 expect(shaderSamples(group).textures.has(texture),'normal shader warm-up includes the rack array');
 expect(texture.image.data[0]===20&&texture.image.data[4]===10&&texture.image.data[8]===21&&texture.image.data[12]===11,'each original skin keeps its native rows and layer');
 const matrix=new T.Matrix4();rack.getMatrixAt(1,matrix);
 expect(matrix.elements[12]===1&&texture.anisotropy===4&&texture.colorSpace===T.SRGBColorSpace,'rack positions, texture filtering and color space survive batching');
}

console.log(problems.length?`FAIL: ${problems.length} problem(s)`:'PASS');
process.exitCode=problems.length?1:0;
