// The Container Maze's times on the server (server/maze.mjs), with a made-up clock and walkers who run the real course as
// a page does: a pose ten times a second, 'start' as they cross START, 'finish' with the page's own time. On a good link
// and on bad ones (a stall, a dropped connection) the time saved is the time the page showed. A time the server watched
// take longer, one said without a run, from the wrong place or too fast is not taken as said. Visitors elsewhere on the
// ship cost the board next to nothing, and it knows them the moment they walk in. Walkers here are placed with the
// server's own room frame (plan/rooms.js); that the page's frame for the hold is the same one is not tested here.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createMazeBoard} from '../server/maze.mjs';
import {MAZE,MAZE_ROOM,MAZE_START,MAZE_BUTTON,MAZE_FASTEST_S,SIDE,X0,cellCentre,inFront} from '../src/walk/maze/layout.js';
import {toWorld} from '../src/plan/rooms.js';

const problems=[],expect=(ok,what,got)=>{if(!ok)problems.push(what);console.log(ok?'ok  ':'FAIL',what,ok?'':JSON.stringify(got));};
let clock=1e9;const realNow=Date.now;Date.now=()=>clock;
let answer=null;
// (no such folder: nothing is saved, and never beside the real scores)
const board=createMazeBoard({file:path.resolve('.qa/no-such-folder/maze.json'),log(){},send:(_,m)=>{answer=m;}});
const person=(id,signed=true)=>({ws:{},name:id,pos:null,discord:signed?{discordId:id}:null});
// The course from START to the button, and a pose on it after a walk of m metres.
const course=[MAZE_START,...MAZE.path.map(([i,j])=>{const [x,z]=cellCentre(i,j);return [x,0,z];}),MAZE_BUTTON];
const legs=course.slice(1).map((p,k)=>Math.hypot(p[0]-course[k][0],p[2]-course[k][2])),metres=legs.reduce((a,b)=>a+b,0);
function along(m){for(let k=0;k<legs.length;k++){if(m<=legs[k])return course[k].map((x,i)=>x+(course[k+1][i]-x)*m/legs[k]);m-=legs[k];}return MAZE_BUTTON;}
const OUT=[X0-2,0,MAZE_START[2]];

// One visit: before() seconds standing out front, then a run of `run` seconds. Times are the page's, from the crossing of
// START. stall [a,b]: what is sent in it arrives at b, in order. down [a,b]: the connection is lost in it; poses and the
// start are lost, the finish waits for the first pose after it (net/live.js), and the server gives the run back to the
// new connection (live-core.mjs keepRuns). early: a first run, left again by the way in, this long before.
function visit(id,{run=30,before=3,stall,down,claim=ms=>ms,early=0,signed=true}={}){
 let v=person(id,signed);const t0=clock+(before+early)*1000,sent=[];
 const pose=(t,p)=>sent.push({t,kind:'pose',f:()=>{v.pos=toWorld(MAZE_ROOM,p);board.observe?.(v);}}),say=(t,msg)=>sent.push({t,kind:msg.op,f:()=>board.message(v,{m:'maze',...msg})});
 if(early){pose(-before-early-.1,OUT);say(-before-early,{op:'start'});for(let t=-before-early+.1;t<-before;t+=.1)pose(t,along(1+t%1));}
 for(let k=0,n=Math.round(before*10);k<n;k++)pose(-before+k*.1,OUT);
 say(0,{op:'start'});for(let k=1;k<=run*10;k++)pose(k*.1,along(metres*k/(run*10)));
 say(run,{op:'finish',ms:claim(run*1000)});for(let k=1;k<=100;k++)pose(run+k*.1,MAZE_BUTTON);
 answer=null;let gone=false,held=null,kept;
 for(const e of sent){
  const inDown=down&&e.t>=down[0]&&e.t<down[1];
  if(inDown&&!gone){gone=true;clock=t0+down[0]*1000;kept=board.take(v);}
  if(inDown){if(e.kind==='finish')held=e;continue;}
  if(gone&&e.t>=down[1]){gone=false;v=person(id,signed);if(kept)board.give(v,kept);}
  clock=t0+(stall&&e.t>=stall[0]&&e.t<stall[1]?stall[1]:e.t)*1000;e.f();
  if(held&&e.kind==='pose'){held.f();held=null;}
 }
 clock+=120000;return answer;
}
const same=(r,s)=>r?.ok===true&&r.ms===s*1000;
try{
 let r;
 r=visit('clean');expect(same(r,30),'a good link: the time on the card is the time saved',r);
 r=visit('button-down',{down:[28,34.5]});expect(same(r,30),'the button pressed while reconnecting, the finish held 4.5 s: the card\'s time is saved',r);
 r=visit('button-stall',{stall:[27,36]});expect(same(r,30),'a 9 s stall at the button: the card\'s time is saved',r);
 r=visit('second-start',{early:57,down:[-.5,6]});expect(same(r,30),'the start of a second run lost with the link: its own time is saved, not one counted from the first',r);
 r=visit('first-start',{down:[-.5,6]});expect(same(r,30),'the only start lost with the link: the run still counts',r);
 r=visit('start-stall',{stall:[-1,4]});expect(same(r,30),'a 5 s stall across START: the run still counts',r);
 r=visit('middle',{down:[8,20]});expect(same(r,30),'a link lost for 12 s in the middle of a run',r);
 // What the server saw for itself still holds.
 r=visit('shaved',{claim:()=>20000});expect(r?.ok&&r.ms===27000,'10 s shaved off a watched run: the server\'s time less 3 s',r);
 r=visit('shaved-late',{down:[28,34.5],claim:()=>10000});expect(r?.ok&&r.ms===24900,'20 s shaved with a dropped link to hide it: only the silence and the 3 s',r);
 r=visit('long',{claim:ms=>ms+2100});expect(r?.ok===false&&r.why==='rejected','a time longer than the run is refused',r);
 r=visit('quick',{run:6,claim:()=>MAZE_FASTEST_S*1000});expect(r?.ok===false,'a run under the fastest believable time is refused',r);
 r=visit('quick-lost',{run:5,before:.2,down:[-.1,4],claim:()=>MAZE_FASTEST_S*1000});expect(r?.ok===false,'and a lost start does not lengthen it',r);
 r=visit('guest',{signed:false});expect(r?.ok===false&&r.why==='sign-in','a guest is asked to sign in, as before',r);
 {const v=person('nowhere');v.pos=toWorld(MAZE_ROOM,MAZE_BUTTON);board.observe?.(v);clock+=30000;board.message(v,{op:'finish',ms:30000});expect(answer.why==='rejected','a finish by someone never seen at the way in is refused',answer);}
 {const v=person('elsewhere');v.pos=toWorld(MAZE_ROOM,OUT);board.observe?.(v);board.message(v,{op:'start'});clock+=5000;v.pos=[0,5,0];board.observe?.(v);clock+=20000;v.pos=toWorld(MAZE_ROOM,MAZE_BUTTON);board.observe?.(v);
  board.message(v,{op:'finish',ms:25000});expect(answer.why==='rejected','a run left by Go to is over, as on the page',answer);}
 {const v=person('left');v.pos=toWorld(MAZE_ROOM,OUT);board.observe?.(v);board.message(v,{op:'start'});clock+=30000;v.pos=toWorld(MAZE_ROOM,along(metres/2));board.observe?.(v);
  board.message(v,{op:'finish',ms:30000});expect(answer.why==='rejected','a finish away from the button is refused',answer);}
 // Visitors elsewhere. Each has a pose that counts how often it is read as a whole, which placing it in the hold does.
 const HOLD=toWorld(MAZE_ROOM,[0,0,0]),deckUp=[HOLD[0],HOLD[1]+4,HOLD[2]],ELSEWHERE=[[0,5,0],[170,26.3,0],[-300,HOLD[1],0],[HOLD[0]+200,HOLD[1],HOLD[2]],deckUp];
 let placed=0;const counted=p=>{const q=[...p];q[Symbol.iterator]=function(){placed++;return Array.prototype[Symbol.iterator].call(this);};return q;};
 {const v=person('far');for(let k=0;k<1000;k++){clock+=100;v.pos=counted(ELSEWHERE[k%ELSEWHERE.length]);board.observe(v);}
  expect(placed===0,'a visitor elsewhere on the ship, or on the deck above, is never placed in the hold',placed);
  v.pos=counted(toWorld(MAZE_ROOM,OUT));board.observe(v);expect(placed===1,'and is, once in front of the maze',placed);}
 // The same visitor far away, then in front at p (or never), then through the maze to the button. The start is lost, so
 // only having been seen in front makes the run count.
 const walkIn=(id,p,again)=>{const v=person(id),at=(q,world)=>{clock+=100;v.pos=world?[...q]:toWorld(MAZE_ROOM,q);board.observe(v);};
  for(let k=0;k<50;k++)at(ELSEWHERE[k%ELSEWHERE.length],true);if(p)at(p);
  if(again){for(let k=1;k<100;k++)at(along(metres*k/300));for(const q of ELSEWHERE)at(q,true);if(again.front)at(again.front);}
  for(let k=1;k<=300;k++)at(along(metres*k/300));answer=null;board.message(v,{op:'finish',ms:30000});return answer;};
 {const bad=[];let n=0;for(const x of [X0-3.99,X0-2,X0])for(const y of [-.99,0,2.49])for(const z of [-SIDE+.01,-8,0,8,SIDE-.01]){n++;if(!inFront(x,y,z)||!same(walkIn('from-'+n,[x,y,z]),30))bad.push([x,y,z]);}
  expect(!bad.length,n+' visitors from far away, each first seen at another spot in front of the maze: every run counts',bad);}
 r=walkIn('straight-in',null);expect(r?.why==='rejected','one never seen in front, from far away straight into the maze, is still refused',r);
 r=walkIn('there-and-back',OUT,{front:OUT});expect(same(r,30),'in, away across the ship and in again: the second run\'s own time',r);
 r=walkIn('back-inside',OUT,{});expect(r?.why==='rejected','in, away, and back inside without passing the front: refused',r);
 // The page reads the answers as they were.
 r=visit('shape');expect(Object.keys(r).join()==='m,op,ok,ms,best,rank,newBest'&&r.m==='maze'&&r.op==='result','the answer keeps its fields',r);
 for(const f of ['live-core','live-core.authoring','live-core.prepared','live-core.public']){const s=await fs.readFile(`server/${f}.mjs`,'utf8');
  expect(s.includes('maze.observe(v);')&&s.includes('run=maze.take(v)')&&s.includes('maze.give(v,k.maze)'),f+': the board follows each pose, and a run follows its walker',f);}
}finally{Date.now=realNow;}
if(problems.length){console.error(`\n${problems.length} problem(s)`);process.exit(1);}
console.log('\nContainer maze board checks pass.');
