export const PALETTE=Object.freeze(['#ff8536','#42d6ff','#ff55a2','#a6f044','#bd8aff','#ffe049',
 '#48ebbb','#ff565c','#849dff','#f5a0fc','#ecff76','#e9f2ff',
 '#c51629','#159e99','#952ae3','#a69722','#0078b4','#24a633',
 '#c020a4','#a65c0b','#254de2','#9f9b98','#087443','#895078']);
export const LEGACY_CAPACITY=12;
export const LOBBY_MS=60000,MATCH_MS=300000,COOLDOWN_MS=120000,OFF_DECK_MS=10000,SHOT_MS=250;
export const SPEED=30,GRAVITY=9.8,FLIGHT_MS=1600;
// Tag-outs (matches where every page sent tags: game.js): a tagged player is out for TAG_MS, then starts again elsewhere
// with GUARD_MS of protection. The arena is ARENA_R round where the host stood as the match began; nobody fires from
// farther than ARENA_FIRE_M.
export const TAG_MS=3000,GUARD_MS=2000,ARENA_R=28,ARENA_FIRE_M=ARENA_R+4;
// The suit of a player who is tagged out, near and far (game.js, remotes.js).
export const OUT_PAINT='#7d848c';
// What the host may choose as they start (game.js): the match's length in minutes, or first to a score, which ends by
// SCORE_CAP_MINUTES all the same. Anything else, and today's five minutes, is today's match: no limit (null), so its
// packets are main's (scripts/check-paintball-legacy.mjs).
export const LIMIT_MINUTES=Object.freeze([3,5,10]),LIMIT_SCORES=Object.freeze([10,20,30]),SCORE_CAP_MINUTES=10;
export function matchLimit(limit){
 const keys=limit&&typeof limit==='object'&&!Array.isArray(limit)?Object.keys(limit):[];
 if(keys.length!==1)return null;
 const n=limit[keys[0]];
 if(keys[0]==='minutes'&&LIMIT_MINUTES.includes(n)&&n*60000!==MATCH_MS)return {minutes:n};
 if(keys[0]==='score'&&LIMIT_SCORES.includes(n))return {score:n,minutes:SCORE_CAP_MINUTES};
 return null;
}
const STEP_MS=25,CONTACT_MS=1;
const flat=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const delta=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const along=(a,b,t)=>a.map((v,i)=>v+b[i]*t);
export const ballAt=({from,dir},seconds)=>along(from,dir,SPEED*seconds).map((v,i)=>i===1?v-GRAVITY*seconds*seconds/2:v);

// The pose already used to draw a visitor. Shorter poses present a lower target.
export function bodyHeight(p){
 if(p.rest==='lie'||p.stance==='prone'||p.stance==='slide')return .65;
 return p.rest||p.stance==='crouch'?1.17:1.75;
}
export const shotOrigin=p=>[p.pos[0],p.pos[1]+bodyHeight(p)*.69,p.pos[2]];
// The low arc from `from` that ballAt carries through `to` within FLIGHT_MS (game.js aims through the crosshair's point
// with it); null when `to` is out of reach.
export function lob(from,to){
 const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2],d=Math.hypot(dx,dz),v2=SPEED*SPEED,disc=v2*v2-GRAVITY*(GRAVITY*d*d+2*dy*v2);
 if(d<.5||disc<0)return null;
 const pitch=Math.atan((v2-Math.sqrt(disc))/(GRAVITY*d)),c=Math.cos(pitch);
 return d/(SPEED*c)*1000>FLIGHT_MS?null:[dx/d*c,Math.sin(pitch),dz/d*c];
}
function playerHit(from,step,p){
 const h=bodyHeight(p),radius=.42,centre=along(p.pos,[0,1,0],h*.51);
 const scale=a=>[a[0]/radius,a[1]/(h*.5),a[2]/radius];
 const start=scale(delta(from,centre)),v=scale(step),a=dot(v,v),b=dot(start,v),c=dot(start,start)-1,d=b*b-a*c;
 if(c>0&&(d<0||b>=0))return null;
 const t=c<=0?0:(-b-Math.sqrt(d))/a;if(t>1)return null;
 const point=along(from,step,t),n=scale(scale(delta(point,centre))),length=Math.hypot(...n);
 return {t,point,normal:length?n.map(x=>x/length):[0,1,0],base:p.pos};
}

// A deterministic state machine. Only the caller's clock, observed poses, and solid geometry enter the simulation.
export function createPaintballRules({player=()=>null,wall=()=>null,spawns,emit=()=>{}}={}){
 const decks=new Map(),membership=new Map(),cooldowns=new Map();let nextMatch=0,nextShot=0;
 const row=({id,name,colour,score})=>({id,name,colour,score});
 const update=(m,phaseChanged=false,starts,respawn=false)=>emit({op:'state',match:m,phaseChanged,starts,respawn});
 const gear=(m,p,on)=>emit({op:'gear',match:m,player:p,on});
 function add(m,p){
  const used=new Set([...m.players.values()].map(p=>p.colour)),colour=PALETTE.findIndex((_,i)=>!used.has(i));
  const entry={id:p.id,name:p.name,colour,score:0,lastShot:-Infinity,away:null,paintball24:p.paintball24===true,
   respawns:p.tags===true,out:null,guard:-Infinity};
  if(colour>=LEGACY_CAPACITY)m.extended=true;
  m.players.set(p.id,entry);membership.set(p.id,m);gear(m,entry,true);
 }
 // (scored: the hit counted, a point and in tag-out matches a tag; a ball that hits a player without counting is not)
 function stop(m,shot,hit=null,scored=false){m.shots.delete(shot.id);emit({op:'impact',match:m,shot,hit,scored});}
 function remove(m,p,why){
  m.players.delete(p.id);m.departed.push(row(p));membership.delete(p.id);gear(m,p,false);
  for(const shot of m.shots.values())if(shot.by===p.id)stop(m,shot);
  if(why!=='disconnect')emit({op:'left',match:m,id:p.id,why});
  update(m);
 }
 function finish(m,at,why){
  decks.delete(m.deck);cooldowns.set(m.deck,at+COOLDOWN_MS);m.shots.clear();
  const results=[...m.players.values()].map(row).concat(m.departed).sort((a,b)=>b.score-a.score||a.colour-b.colour);
  for(const p of m.players.values()){membership.delete(p.id);gear(m,p,false);}
  emit({op:'end',match:m,why,results});m.players.clear();m.departed.length=0;
 }
 // A match that is not all tags: each ball flown to now in turn, exactly as before tag-outs (the differential check,
 // scripts/check-paintball-legacy.mjs, holds these matches to it).
 function legacyFly(m,shot,now){
  const end=Math.min(now,m.until,shot.at+FLIGHT_MS);
  while(shot.step<end){
   const next=Math.min(shot.step+STEP_MS,end),a=ballAt(shot,(shot.step-shot.at)/1000),b=ballAt(shot,(next-shot.at)/1000),step=delta(b,a);
   let hit=wall(a,b);shot.step=next;
   for(const id of m.players.keys()){
    const p=player(id);if(id===shot.by||p?.deck!==m.deck)continue;
    const impact=playerHit(a,step,p.pose);
    if(impact&&(!hit||impact.t<hit.t))hit={...impact,target:id};
   }
   if(!hit)continue;
   if(hit.target){m.players.get(shot.by).score++;update(m);}
   stop(m,shot,hit);return;
  }
  if(end>=shot.at+FLIGHT_MS)stop(m,shot);
 }
 // One STEP_MS of one ball's flight, to no later than `end`; true when the ball stopped.
 function step(m,shot,end){
  const next=Math.min(shot.step+STEP_MS,end),a=ballAt(shot,(shot.step-shot.at)/1000),b=ballAt(shot,(next-shot.at)/1000),d=delta(b,a);
  let hit=wall(a,b);shot.step=next;
  for(const [id,entry] of m.players){
   // Balls pass through a player who is out or newly back.
   if(id===shot.by||m.tagging&&(entry.out!==null||entry.guard>next))continue;
   const p=player(id);if(p?.deck!==m.deck)continue;
   const impact=playerHit(a,d,p.pose);
   if(impact&&(!hit||impact.t<hit.t))hit={...impact,target:id};
  }
  if(!hit){if(next>=shot.at+FLIGHT_MS){stop(m,shot);return true;}return false;}
  // (a ball still in the air when its shooter was tagged splats, but tags nobody)
  const shooter=m.players.get(shot.by),scored=!!hit.target&&!(m.tagging&&shooter.out!==null);
  if(scored){shooter.score++;if(m.tagging)m.players.get(hit.target).out=next+TAG_MS;update(m);}
  stop(m,shot,hit,scored);return true;
 }
 // Every ball in the air, a step at a time in time order (the earliest first), so an earlier hit always counts first.
 function fly(m,now){
  const until=Math.min(now,m.until);
  for(;;){
   let first=null;
   for(const shot of m.shots.values())if(shot.step<Math.min(until,shot.at+FLIGHT_MS)&&(!first||shot.step<first.step))first=shot;
   if(!first)break;
   step(m,first,Math.min(until,first.at+FLIGHT_MS));
  }
 }
 // First to a score (only: every other match flies as above, legacyFly or fly). Each ball's next event is found ahead,
 // changing nothing, along the chords of its own STEP_MS grid from when it was fired (cut only where the match ends and
 // where its flight does): what it struck and when (the chord's start plus t of the chord), or the end of its flight.
 // Then the earliest is made, and the next, so the point that reaches the limit is the one that struck first; and as the
 // chords are the ball's own, when it strikes a still target, and whether it does, don't depend on where the ticks fall.
 // At the same instant the ball fired first goes first (the lower shot id). An event is made as its chord ends (as
 // step() makes a hit), never ahead of the clock: one on a chord that ends after now waits for a later tick, and every
 // event after it waits with it. A tag changes what later balls can hit (they pass through a player who is out), so
 // those aimed at the player just tagged look again.
 function ahead(m,shot,until){
  const last=Math.min(m.until,shot.at+FLIGHT_MS);let from=shot.step;
  while(from<last){
   const next=Math.min(from+STEP_MS,last),a=ballAt(shot,(from-shot.at)/1000),b=ballAt(shot,(next-shot.at)/1000),d=delta(b,a);
   let hit=wall(a,b);
   for(const [id,entry] of m.players){
    if(id===shot.by||m.tagging&&(entry.out!==null||entry.guard>next))continue;
    const p=player(id);if(p?.deck!==m.deck)continue;
    const impact=playerHit(a,d,p.pose);
    if(impact&&(!hit||impact.t<hit.t))hit={...impact,target:id};
   }
   if(hit)return {shot,from,next,hit,when:hit.target?contact(shot,from,next,hit):from+hit.t*(next-from)};
   // (nothing on a chord that ends after now: the ball waits at its start)
   if(next>until)break;
   if(next>=shot.at+FLIGHT_MS)return {shot,from,next,hit:null,when:next};
   from=next;
  }
  return {shot,from,next:from,hit:null,when:Infinity};
 }
 // When a ball reached the player its chord struck: along its arc, CONTACT_MS at a time, as a chord cuts the arc short
 // by up to a few tenths of a millisecond on a lob, more than can part two balls striking together. (An arc that only
 // grazes where the chord struck keeps the chord's time.)
 function contact(shot,from,next,hit){
  const pose=player(hit.target).pose;
  for(let s=from;s<next;s+=CONTACT_MS){
   const e=Math.min(s+CONTACT_MS,next),a=ballAt(shot,(s-shot.at)/1000),b=ballAt(shot,(e-shot.at)/1000),impact=playerHit(a,delta(b,a),pose);
   if(impact)return s+impact.t*(e-s);
  }
  return from+hit.t*(next-from);
 }
 function race(m,now){
  const until=Math.min(now,m.until),events=new Map();
  for(;;){
   let first=null;
   for(const shot of m.shots.values()){
    let e=events.get(shot);if(!e){e=ahead(m,shot,until);events.set(shot,e);}
    if(e.when<Infinity&&(!first||e.when<first.when||e.when===first.when&&shot.id<first.shot.id))first=e;
   }
   if(!first||first.next>until)break;
   const {shot,next,hit}=first;shot.step=next;events.delete(shot);
   if(!hit){stop(m,shot);continue;}
   // (as step() makes a hit; a ball still in the air when its shooter was tagged splats, but tags nobody)
   const shooter=m.players.get(shot.by),scored=!!hit.target&&!(m.tagging&&shooter.out!==null);
   if(scored){shooter.score++;if(m.tagging)m.players.get(hit.target).out=next+TAG_MS;update(m);}
   stop(m,shot,hit,scored);
   // The limit reached: the match ends with this ball, after its impact, as its chord ends.
   if(scored&&shooter.score>=m.limit.score){finish(m,next,'score');return;}
   if(scored&&m.tagging)for(const [other,e] of events)if(e.hit?.target===hit.target)events.delete(other);
  }
  // (balls still in the air: flown, on their grid, to the start of the chord each is on, no later than now)
  for(const [shot,e] of events)shot.step=e.from;
 }
 // Back in after a tag, protected for GUARD_MS: at a start away from the others when the caller has one (the server
 // checks it and places them: server/paintball.mjs), else where they are.
 function respawn(m,p,now){
  const starts=spawns?.(m,[p.id]);
  p.out=null;p.guard=now+GUARD_MS;
  update(m,false,starts?.size?starts:undefined,true);
 }
 function observe(p,now){
  const m=membership.get(p.id);if(!m)return;
  const entry=m.players.get(p.id);
  if(entry.away!==null&&now-entry.away>OFF_DECK_MS){remove(m,entry,'off-deck');return;}
  if(p.deck!==m.deck){entry.away??=now;return;}
  entry.away=null;
  if(entry.deferredStart){
   const at=entry.deferredStart;delete entry.deferredStart;
   update(m,false,new Map([[p.id,at]]));
  }
 }
 function tick(now){
  for(const m of decks.values()){
   for(const p of m.players.values())if(p.away!==null&&now-p.away>OFF_DECK_MS)remove(m,p,'off-deck');
   if(m.phase==='lobby'&&now>=m.until){
    if(m.players.size<2){finish(m,m.until,'short');continue;}
    // Legacy pages cannot move to an assigned start. Tag-outs, and the start machinery that goes with them
    // (server/paintball.mjs), only when every page sent tags; any other match runs exactly as before them.
    const assigned=m.capacity===PALETTE.length;
    m.tagging=assigned&&[...m.players.values()].every(p=>p.respawns);
    const starts=assigned?spawns?.(m):undefined;
    if(starts===null){finish(m,m.until,'spawn');continue;}
    // Keep the reserved spot until the player comes back within their existing grace period.
    if(starts)for(const p of m.players.values())if(p.away!==null){
     p.deferredStart=starts.get(p.id);starts.delete(p.id);
    }
    m.phase='match';m.until+=m.limit?m.limit.minutes*60000:MATCH_MS;update(m,true,starts);
   }
   if(m.phase!=='match')continue;
   if(m.limit?.score)race(m,now);else if(m.tagging)fly(m,now);else for(const shot of m.shots.values())legacyFly(m,shot,now);
   // (a score limit reached in flight has ended it already)
   if(decks.get(m.deck)!==m)continue;
   if(m.tagging)for(const p of m.players.values())if(p.out!==null&&now>=p.out&&p.away===null&&now<m.until)respawn(m,p,now);
   if(now>=m.until)finish(m,m.until,'time');
  }
 }
 return {decks,membership,observe,tick,
  // (limit: the host's choice, as sent; matchLimit keeps only what is allowed)
  start(p,now,limit){
   tick(now);if(p.deck==null)return {why:'deck'};
   if(membership.has(p.id)||decks.has(p.deck))return {why:'busy'};
   const wait=(cooldowns.get(p.deck)||0)-now;if(wait>0)return {why:'cooldown',wait};
   // The arena: round where the host started it (the server surveys its starts during the lobby).
   const m={id:++nextMatch,deck:p.deck,host:p.name,phase:'lobby',until:now+LOBBY_MS,players:new Map(),departed:[],shots:new Map(),
    extended:false,arena:p.pose?{at:p.pose.pos.slice(),r:ARENA_R}:null,tagging:false,limit:matchLimit(limit),
    get capacity(){for(const p of this.players.values())if(!p.paintball24)return LEGACY_CAPACITY;return PALETTE.length;}};
   decks.set(p.deck,m);add(m,p);update(m,true);return {};
  },
  join(p,id,now){
   tick(now);const m=decks.get(p.deck);
   if(!m||m.id!==id||m.phase!=='lobby'||membership.has(p.id)||m.departed.some(r=>r.id===p.id))return {why:'closed'};
   // An extended colour can still appear in the results after its owner leaves.
   if(m.players.size>=m.capacity||(p.paintball24!==true&&(m.extended||m.players.size>=LEGACY_CAPACITY)))return {why:'full'};
   add(m,p);update(m);return {};
  },
  leave(id,now,why='disconnect'){tick(now);const m=membership.get(id);if(m)remove(m,m.players.get(id),why);},
  fire(p,dir,now){
   const m=membership.get(p.id),entry=m?.players.get(p.id);
   if(m?.phase!=='match'||m.deck!==p.deck||now>=m.until||now-entry.lastShot<SHOT_MS)return false;
   if(m.tagging&&(entry.out!==null||m.arena&&flat(p.pose.pos,m.arena.at)>ARENA_FIRE_M))return false;
   if(!Array.isArray(dir)||dir.length!==3||!dir.every(Number.isFinite))return false;
   const len=Math.hypot(...dir);if(len<.9||len>1.1)return false;
   // A shot taken ends the protection of a fresh start.
   if(m.tagging)entry.guard=Math.min(entry.guard,now);
   entry.lastShot=now;
   const shot={id:++nextShot,by:p.id,colour:entry.colour,from:shotOrigin(p.pose),dir:dir.map(v=>v/len),at:now,step:now};
   m.shots.set(shot.id,shot);emit({op:'shot',match:m,shot});return true;
  },
 };
}
