// The Container Maze's best times (walk/maze, CONTAINER_MAZE.md), for Leo live: one fastest run per Discord-verified
// player, kept in a file of its own beside this checkout (LEO_LIVE_MAZE overrides it), as Paw Pool keeps its clears.
// One message, 'maze', with an op:
//   start   a run begins: the walker is at the way in (their last pose within 8 m of the start line). The server
//           starts its own clock.
//   finish  the button is pressed, {ms} by the page's clock: the walker must be at the button (within 4 m). The
//           page's time is the one saved, unless the server watched the run take longer: then the server's, less
//           AGREE_MS. A time more than 2 s over the server's, or faster than MAZE_FASTEST_S (the way at a sprint,
//           corners cut) by either clock, is refused.
//   board   the top ten and this visitor's best.
// The server also follows each walker's poses (observe), for what a bad connection hides. Out in front of the maze a run
// is over, as on the page. A start that never arrived (the page drops one said with the link down) is taken from the
// poses: it was between the last one in front and the first one inside. And a finish within FRESH_MS of a silence of
// QUIET_MS or more was held up by it, for LATE_MOST_MS at most (the page holds one for 5 s while it reconnects).
// Answers: {m:'maze', op:'board', verified, top:[{name,ms}], you:{ms,rank}|null} and {m:'maze', op:'result', ok,
// ms, best, rank, newBest} or {m:'maze', op:'result', ok:false, why:'sign-in'|'rejected'}. Guests can run and read the
// board; only verified players' times are kept.
import fs from 'node:fs';
import {END,SIDE,MAZE_ROOM,MAZE_START,MAZE_BUTTON,MAZE_FASTEST_S,inMaze,inFront} from '../src/walk/maze/layout.js';
import {toWorld,toLocal} from '../src/plan/rooms.js';

const START=toWorld(MAZE_ROOM,MAZE_START),BUTTON=toWorld(MAZE_ROOM,MAZE_BUTTON);
const near=(p,at,r)=>!!p&&Math.abs(p[1]-at[1])<2&&Math.hypot(p[0]-at[0],p[2]-at[2])<r;
// The hold as a box in the ship's own frame, a metre bigger at the sides and ends and short of the deck above. Every pose
// of everyone aboard comes to observe; one outside the box, from a visitor with no run, needs no more than this look.
const CORNERS=[-END-1,END+1].flatMap(x=>[-2,3.5].flatMap(y=>[-SIDE-1,SIDE+1].map(z=>toWorld(MAZE_ROOM,[x,y,z]))));
const [LOW,HIGH]=[Math.min,Math.max].map(most=>[0,1,2].map(k=>most(...CORNERS.map(p=>p[k]))));
const nearHold=p=>p[1]<=HIGH[1]&&p[1]>=LOW[1]&&p[0]>=LOW[0]&&p[0]<=HIGH[0]&&p[2]>=LOW[2]&&p[2]<=HIGH[2];
// Each visitor's own allowance: [refill per second, burst].
const RATE=[1,5];
const AGREE_MS=3000,QUIET_MS=500,FRESH_MS=1000,LATE_MOST_MS=10000;

export function createMazeBoard({log,send,file=process.env.LEO_LIVE_MAZE||new URL('../../leo-live-maze.json',import.meta.url)}){
 // A visitor's run: it began between from and to (none yet: no to); front, when they were last seen in front of the maze;
 // heard, their last pose; quiet, how long the last silence was, and quietAt, when it ended.
 const best=new Map(),runs=new WeakMap(),buckets=new WeakMap();
 try{for(const e of JSON.parse(fs.readFileSync(file,'utf8')))if(e&&typeof e.id==='string'&&Number.isInteger(e.ms))best.set(e.id,e);}catch{}
 let saving=null;
 const save=()=>{if(saving)return;saving=setTimeout(()=>{saving=null;fs.writeFile(file,JSON.stringify([...best.values()],null,1),e=>{if(e)log('maze times not saved',e.message);});},1000);};
 const ranked=()=>[...best.values()].sort((a,b)=>a.ms-b.ms||a.at.localeCompare(b.at));
 function allowed(v){const now=Date.now(),b=buckets.get(v)||{tokens:RATE[1],at:now};b.tokens=Math.min(RATE[1],b.tokens+(now-b.at)/1000*RATE[0]);b.at=now;buckets.set(v,b);
  if(b.tokens<1)return false;b.tokens-=1;return true;}
 function boardFor(v){const all=ranked(),mine=v.discord?best.get(v.discord.discordId):null;
  return {m:'maze',op:'board',verified:!!v.discord,top:all.slice(0,10).map(e=>({name:e.name,ms:e.ms})),you:mine?{ms:mine.ms,rank:all.indexOf(mine)+1}:null};}
 function hear(run){const now=Date.now();if(now-run.heard>QUIET_MS){run.quiet=now-run.heard;run.quietAt=now;}run.heard=now;}
 // How long what is heard now was held up by a silence that has just ended.
 const heldUp=run=>Date.now()-run.quietAt<=FRESH_MS?Math.min(run.quiet,LATE_MOST_MS):0;
 const newRun=()=>({from:0,to:0,front:0,heard:Date.now(),quiet:0,quietAt:-Infinity});
 function observe(v){
  if(!nearHold(v.pos)&&!runs.has(v))return;
  const q=toLocal(MAZE_ROOM,v.pos),front=inFront(...q);let run=runs.get(v);
  if(!front&&!run)return;
  if(!front&&!inMaze(...q)){runs.delete(v);return;}
  if(run)hear(run);else runs.set(v,run=newRun());
  if(front){run.front=Date.now();run.from=run.to=0;}
  else if(!run.to){run.from=run.front;run.to=Date.now();}
 }
 function start(v){
  if(!near(v.pos,START,8)){runs.delete(v);return;}
  const run=runs.get(v)||newRun();runs.set(v,run);hear(run);
  run.to=Date.now();run.from=run.to-heldUp(run);
 }
 function finish(v,msg){
  const run=runs.get(v);runs.delete(v);if(run)hear(run);
  if(!v.discord){send(v.ws,{m:'maze',op:'result',ok:false,why:'sign-in'});return;}
  const elapsed=run?.to?Date.now()-run.from:0,said=msg.ms,floor=MAZE_FASTEST_S*1000;
  if(!run?.to||!Number.isInteger(said)||said<floor||elapsed<floor||said>elapsed+2000||!near(v.pos,BUTTON,4)){
   log('maze run refused',`discord:${v.discord.discordId}`,said,Math.round(elapsed/1000)+'s',run?.to?'':'(no start)',near(v.pos,BUTTON,4)?'':'(not at the button)');
   send(v.ws,{m:'maze',op:'result',ok:false,why:'rejected'});return;}
  const ms=Math.max(said,Date.now()-heldUp(run)-run.to-AGREE_MS),id=v.discord.discordId,had=best.get(id),newBest=!had||ms<had.ms;
  if(newBest){best.set(id,{id,name:v.name||'Voyager',ms,at:new Date().toISOString()});save();}
  else if(had.name!==v.name&&v.name){had.name=v.name;save();}
  const mine=best.get(id);log('maze run',`discord:${id}`,v.name||'',(ms/1000).toFixed(1)+'s',newBest?'(best)':'');
  send(v.ws,{m:'maze',op:'result',ok:true,ms,best:mine.ms,rank:ranked().indexOf(mine)+1,newBest});
 }
 return {observe,
  message(v,msg){
   if(!allowed(v))return;
   if(msg.op==='start')start(v);
   else if(msg.op==='finish')finish(v,msg);
   else if(msg.op==='board')send(v.ws,boardFor(v));
  },
  // A run in hand follows its walker to their next connection (live-core.mjs keepRuns): take(v) gives it up and
  // give(v,run) puts it back as it was, its clock still running.
  take(v){const run=runs.get(v);runs.delete(v);return run;},
  give(v,run){runs.set(v,run);},
 };
}
