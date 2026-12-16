import {ARENA_FIRE_M,LEGACY_CAPACITY,PALETTE,createPaintballRules} from '../src/walk/paintball/rules.js';
import {V2_PLACES} from '../src/v2/wayfinding.js';

const displayName=v=>v.name&&!/^Voyager .{4}$/.test(v.name)?v.name:'Voyager';
// The host's limit (rules.js matchLimit), last in notice and state, and only when one was chosen: a match without one
// sends main's packets (scripts/check-paintball-legacy.mjs), and a #776 page ignores it.
const limited=m=>m.limit?{limit:m.limit}:{};
// (out: tagged and waiting to start again, rules.js TAG_MS)
const row=({id,name,colour,score,out})=>({id,name,colour,score,...(out!=null?{out:true}:{})});
// Placements (createLivePaintball place): a page that has not answered a start within PLACE_MS is where its latest pose
// says; a pose within LANDED_M of the start is a landing; nobody is put within OCCUPIED_M of another player; a tag-out
// player left outside the arena is offered another start every RETRY_MS. stand() checks are STAND_BUDGET a tick, shared
// by the lobby's survey and every placement.
const PLACE_MS=4000,SEARCH_MS=2000,LANDED_M=1.5,OCCUPIED_M=1.5,RETRY_MS=1000,STAND_BUDGET=8;
// An offer that lapsed unanswered stays held for its page for RESERVE_MS (a slow page may still take it then), so nobody
// else is sent there meanwhile; the player is free to play from where they are as soon as it lapses.
const RESERVE_MS=20000;

export function paintballFloors(decks,lifts){
 const floors=decks.map(d=>({deck:d.number,y:d.y,height:4}));
 for(const s of lifts.find(l=>l.spec.id==='crown').spec.stops.slice(1))floors.push({deck:s.label,y:s.y,height:6,contains:(x,z)=>x<-195&&Math.abs(z)<20});
 floors.push({deck:'Keel Club',y:lifts[0].spec.stops.at(-1).y,height:6});
 return floors.sort((a,b)=>b.y-a.y);
}

// Keep the previous deck on a moving car, on stairs between floors, or during a jump.
export function paintballDeck(pose,previous,floors,lifts){
 const [x,y,z]=pose.pos;
 for(const {spec:{car,stops},state} of lifts){
  if(Math.abs(x-car.x)>car.width/2||Math.abs(z-car.z)>car.depth/2||Math.abs(y-state.y)>1.6)continue;
  if(state.phase==='moving')return previous??null;
  const stop=stops[state.at];
  if(stop.deck!=null)return stop.deck;
  const floor=floors.find(f=>Math.abs(f.y-stop.y)<.08);if(floor)return floor.deck;
 }
 const floor=floors.find(f=>y>=f.y-.08&&y<f.y+f.height&&(!f.contains||f.contains(x,z)));
 if(!floor)return previous??null;
 if(previous!=null&&(!pose.grounded||y>floor.y+.55))return previous;
 return floor.deck;
}

const START_GAP=1.25,startOffsets=[[0,0]];
for(let r=1;r<=12;r++)for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++){
 if(Math.max(Math.abs(x),Math.abs(z))===r)startOffsets.push([x*START_GAP,z*START_GAP]);
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
// The arena's spots (rules.js ARENA_R): rings round where the host stood, about SPOT_GAP apart, each checked once a match.
const RINGS=[0,4,8,12,16,20,24],SPOT_GAP=4;
// Starts are spread over the part of the arena a crowd that size fills at about START_AREA square metres each (so a
// few players are not scattered across the whole arena, nor many squeezed); a fresh start keeps RESPAWN_GAP from anyone.
const START_AREA=70,RESPAWN_GAP=4,RESPAWN_TRIES=6;
const reach=count=>Math.min(RINGS.at(-1),Math.max(8,Math.sqrt(count*START_AREA/Math.PI)+3));
// No start farther than this from the arena's centre (inside rules.js ARENA_FIRE_M, so every start can fire).
const ARENA_REACH=RINGS.at(-1)+2;
export function arenaPoints(centre){
 const points=[];
 for(const r of RINGS){
  const n=r?Math.round(2*Math.PI*r/SPOT_GAP):1;
  for(let i=0;i<n;i++){const a=(i+(r/6)%2/2)/n*Math.PI*2;points.push([centre[0]+Math.cos(a)*r,centre[1],centre[2]+Math.sin(a)*r]);}
 }
 return points;
}
// One point checked: kept when it has clear floor on the deck, apart from those kept.
function survey(spots,at,onDeck,stand){
 if(!onDeck(at))return;const clear=stand(at);
 if(clear&&onDeck(clear)&&spots.every(s=>distance(s,clear)>=START_GAP))spots.push(clear);
}
export function arenaSpots(centre,onDeck,stand){const spots=[];for(const at of arenaPoints(centre))survey(spots,at,onDeck,stand);return spots;}
// As far apart as the spots allow: each pick the spot farthest from those picked so far and from `avoid`.
function spread(spots,count,avoid=[]){
 const gaps=spots.map(s=>{let g=Infinity;for(const p of avoid)g=Math.min(g,distance(s,p));return g;}),used=new Set(),picked=[];
 while(picked.length<count&&used.size<spots.length){
  let k=-1;for(let i=0;i<spots.length;i++)if(!used.has(i)&&(k<0||gaps[i]>gaps[k]))k=i;
  used.add(k);picked.push(spots[k]);for(let i=0;i<spots.length;i++)gaps[i]=Math.min(gaps[i],distance(spots[i],spots[k]));
 }
 return picked;
}
const gapTo=(s,others)=>{let g=Infinity;for(const p of others)g=Math.min(g,distance(s,p));return g;};
// Still clear now (a lift car may have moved onto or off it since the survey): the floor `stand` finds there, or null.
const clearAt=(at,onDeck,stand)=>{const clear=stand(at);return clear&&onDeck(clear)&&distance(clear,at)<.5?clear:null;};
// After a tag: of the spots at least RESPAWN_GAP from everyone else, the farthest that still has clear floor, checking the
// best RESPAWN_TRIES only.
export function respawnSpot(spots,others,onDeck,stand){
 const ranked=spots.map(s=>[gapTo(s,others),s]).filter(([g])=>g>=RESPAWN_GAP).sort((a,b)=>b[0]-a[0]).slice(0,RESPAWN_TRIES);
 for(const [,s] of ranked){const clear=clearAt(s,onDeck,stand);if(clear)return clear;}
 return null;
}
// Spread over the arena's spots when there are any (each player to the nearest picked spot); anyone left over, and every
// player without spots, tries their own area of the deck first, then other public landings on the same deck.
// With a centre (the arena's), only spots within reach of it for this many players, and only landings inside the arena.
export function paintballSpawns(positions,onDeck,stand,spots=[],centre=null){
 const near=(at,r)=>!centre||distance(at,centre)<=r;
 const starts=new Map(),checked=new Map(),landings=V2_PLACES.map(p=>p.at).filter(at=>onDeck(at)&&near(at,RINGS.at(-1)));
 const free=spread(spots.filter(s=>near(s,reach(positions.length))),positions.length),rest=[];
 for(const [id,here] of positions){
  if(!free.length){rest.push([id,here]);continue;}
  let k=0;for(let i=1;i<free.length;i++)if(distance(free[i],here)<distance(free[k],here))k=i;
  starts.set(id,free.splice(k,1)[0]);
 }
 function pick(here){
  const nearby=[...landings].sort((a,b)=>distance(a,here)-distance(b,here));
  for(const [x,y,z] of [near(here,RINGS.at(-1))?here:centre,...nearby])for(const [dx,dz] of startOffsets){
   const at=[x+dx,y,z+dz];
   if([...starts.values()].some(p=>distance(at,p)<START_GAP)||!onDeck(at))continue;
   const key=at.join(',');if(!checked.has(key))checked.set(key,stand(at));
   // (the standing point itself inside the arena, not only where the search began)
   const clear=checked.get(key);if(clear&&onDeck(clear)&&near(clear,ARENA_REACH))return clear;
  }
  return null;
 }
 for(const [id,here] of rest){const at=pick(here);if(!at)return null;starts.set(id,at);}
 return starts;
}

export function createLivePaintball({everyone,send,deck,loadCollision,clock=Date.now,log=()=>{}}){
 const seen=new WeakMap(),members=new Map(),equipped=new Map();let collision=null,loading=null;
 const packet=(v,op,data)=>send(v,{m:'paintball',op,...data});
 const each=(m,op,data)=>{for(const p of m.players.values()){const v=members.get(p.id);if(v)packet(v,op,{match:m.id,...data});}};
 // Same-deck spectators on older pages can only draw the original colours.
 const visible=(id,p,v,r)=>(p.colour<LEGACY_CAPACITY||v.paintball24===true)&&(id===v.id||p.record.deck===r.deck);
 function dress(v,r){
  for(const id of r.gear.keys()){
   const p=equipped.get(id);if(p&&visible(id,p,v,r))continue;
   r.gear.delete(id);packet(v,'gear',{id,colour:null});
  }
  for(const [id,p] of equipped){
   if(!visible(id,p,v,r)||r.gear.get(id)===p.colour)continue;
   r.gear.set(id,p.colour);packet(v,'gear',{id,colour:p.colour});
  }
 }
 const dresses=()=>{for(const v of everyone()){const r=seen.get(v);if(v.ready&&r)dress(v,r);}};
 function notice(v,record,m){
  const id=m?.phase==='lobby'&&!rules.membership.has(v.id)&&!m.departed.some(p=>p.id===v.id)?m.id:null;
  if(id===record.notice)return;record.notice=id;
  packet(v,'notice',id?{match:id,host:m.host,ms:Math.max(0,m.until-clock()),...limited(m)}:{match:null});
 }
 const notices=()=>{for(const v of everyone()){const r=seen.get(v);if(v.ready&&r)notice(v,r,rules.decks.get(r.deck));}};
 const record=id=>seen.get(members.get(id));
 const onDeckOf=m=>pos=>deck({pos,grounded:true},null)===m.deck;
 // stand() checks left this tick (STAND_BUDGET a tick); each takes a couple of milliseconds on this server.
 let budget=0;
 const stand=at=>{budget--;return collision.stand(at);};
 // Each match's arena spots, surveyed a point a tick during its lobby.
 const arenas=new WeakMap();
 function surveyed(m,most){
  if(!m.arena||!collision)return [];
  let a=arenas.get(m);if(!a){a={spots:[],todo:arenaPoints(m.arena.at)};arenas.set(m,a);}
  if(a.todo.length&&most>0&&budget>0){
   collision.update();
   for(let i=0;i<most&&a.todo.length&&budget>0;i++)survey(a.spots,a.todo.shift(),onDeckOf(m),stand);
  }
  return a.spots;
 }
 const stateOf=m=>({phase:m.phase,deck:m.deck,ms:Math.max(0,m.until-clock()),capacity:m.capacity,players:[...m.players.values()].map(row),
  ...(m.arena?{arena:m.arena}:{}),...(m.tagging?{tagging:true}:{}),...limited(m)});
 // Placements: putting a player at a start (at kickoff, on coming back to the deck, after a tag). While one is open the
 // player can neither fire nor be hit, and the poses their page sent before it took the start are held back. Each has
 // its own id, which a page that knows it echoes in its reply (game.js; a #776 page answers by match only, and only
 // ever has one open). A start goes out only with clear floor, nobody within OCCUPIED_M and, with an arena, inside it;
 // one that is not tries the arena's spots in turn, a few stand() checks a tick (the budget), farthest from everyone
 // first. The reply settles it, or the page's own poses do: one arriving at the start is a landing, and after PLACE_MS
 // the page is where its latest pose says. A tag-out player who ends up outside the arena, where they cannot fire, is
 // offered another start every RETRY_MS; anyone else keeps where they are.
 // (Each offer sent carries a fresh id, so a late reply to an earlier offer settles nothing. Turns rotate tick by tick,
 // and a search that has found nothing within SEARCH_MS gives up as if declined, so nobody is held long unable to play.)
 const placing=new Set();let nextPlace=0,turn=0;
 function place(m,id,at,respawn){
  const r=record(id);if(!r)return;
  placing.delete(r);
  r.placing={id:0,m,at,respawn,tried:0,waitUntil:0,since:clock(),sent:null,sentAt:0,latest:null,retry:false};r.spawn=m.id;placing.add(r);
 }
 // (no pose given: where the page's newest pose, held back while the placement was open, says it is)
 function done(r,pose){
  r.pose=pose??r.placing?.latest??r.pose;
  placing.delete(r);r.placing=null;r.spawn=null;
  const v=members.get(r.id);if(v)track(v,r,r.pose);
 }
 // (beyond rules.js ARENA_FIRE_M a tag-out player cannot fire; judged on the newest pose the page has sent)
 const outside=(m,r)=>m.tagging&&m.arena&&distance((r.placing?.latest??r.pose).pos,m.arena.at)>ARENA_FIRE_M;
 // Not taken: where the page is now (its latest pose, else where it was), and another offer later if that is outside
 // (the search going on from where it stopped). lapsed: the offer went unanswered, so its spot stays held (RESERVE_MS).
 function stayed(r,now,lapsed=false){
  const p=r.placing,m=p.m;
  if(lapsed)r.lapsed={spot:p.sent,id:p.id,match:m.id,until:now+RESERVE_MS};
  if(p.latest)r.pose=p.latest;
  if(!outside(m,r)){done(r);return;}
  Object.assign(p,{at:null,sent:null,waitUntil:now+RETRY_MS,retry:true});r.spawn=null;
  const v=members.get(r.id);if(v)track(v,r,r.pose);
 }
 // Where everyone else is, where anyone with an open offer may be about to stand, and spots held for slow pages.
 function taken(m,r){
  const at=[],now=clock();
  for(const id of m.players.keys())if(id!==r.id){
   const o=record(id);if(!o)continue;at.push((o.placing?.latest??o.pose).pos);if(o.placing?.sent)at.push(o.placing.sent);
   if(o.lapsed?.match===m.id&&o.lapsed.until>now)at.push(o.lapsed.spot);
  }
  return at;
 }
 function find(m,r,p){
  const others=taken(m,r);
  const free=at=>others.every(o=>distance(o,at)>=OCCUPIED_M)&&(!m.arena||distance(at,m.arena.at)<=ARENA_REACH);
  const ranked=(arenas.get(m)?.spots??[]).map(s=>[gapTo(s,others),s]).sort((a,b)=>b[0]-a[0]).map(([,s])=>s);
  // (last, the close grid round the arena's centre that the start search falls back on: a small floor has few spots)
  const centre=m.arena?.at??r.pose.pos;
  p.grid??=startOffsets.map(([dx,dz])=>[centre[0]+dx,centre[1],centre[2]+dz]).filter(at=>!m.arena||distance(at,m.arena.at)<=ARENA_REACH);
  const list=[...(p.at?[p.at]:[]),...ranked,...p.grid];
  // (round again from the top once the whole list has been tried)
  if(p.tried>=list.length){p.tried=0;p.exhausted=true;return null;}
  while(budget>0&&p.tried<list.length){
   const at=list[p.tried++];if(!free(at))continue;
   // (a standing point of its own: checked again, it stays put, so the page stands exactly where the server holds it)
   const clear=clearAt(at,onDeckOf(m),stand);if(!clear||!free(clear))continue;
   if(budget<=0){p.tried--;break;}
   const again=stand(clear);if(again&&distance(again,clear)<.05&&Math.abs(again[1]-clear[1])<.05)return clear;
  }
  p.exhausted=p.tried>=list.length;return null;
 }
 function placements(now){
  if(placing.size&&budget>0)collision.update();
  const queue=[...placing];if(queue.length)turn=(turn+1)%queue.length;
  for(let k=0;k<queue.length;k++){
   const r=queue[(k+turn)%queue.length],p=r.placing;if(!p)continue;const m=p.m;
   if(!m.players.has(r.id)||m.phase!=='match'||rules.decks.get(m.deck)!==m){done(r);continue;}
   if(p.sent){if(now-p.sentAt>PLACE_MS)stayed(r,now,true);continue;}
   if(now<p.waitUntil)continue;
   // (a retry for someone already back within firing range is not needed)
   if(p.retry&&!outside(m,r)){done(r);continue;}
   if(!r.spawn){r.spawn=m.id;p.latest=null;p.since=now;}
   if(now-p.since>SEARCH_MS){stayed(r,now);continue;}
   if(budget<=0)continue;
   const spot=find(m,r,p),v=members.get(r.id);
   if(spot&&v){p.id=++nextPlace;p.sent=spot;p.sentAt=now;r.lapsed=null;packet(v,'state',{match:m.id,...stateOf(m),spawn:spot,place:p.id});}
   else if(p.exhausted)stayed(r,now);
  }
 }
 // A match that is not all tags runs exactly as before tag-outs (scripts/check-paintball-legacy.mjs compares it, packet
 // for packet, with that code): its starts searched round each player at kickoff and sent with the kickoff, replies by
 // match only, a declined start leaving the match. The queue, spread, holds and placement ids are for tag-out matches.
 const rules=createPaintballRules({player:id=>{const r=record(id);return r?.spawn?null:r;},wall:(a,b)=>collision.wall(a,b),spawns:(m,only)=>{
  if(!m.tagging){
   collision.update();
   return paintballSpawns([...m.players.keys()].map(id=>[id,record(id).pose.pos]),onDeckOf(m),at=>collision.stand(at));
  }
  const spots=surveyed(m,0),at=id=>record(id).pose.pos;
  // (unchecked here: every start is checked as it goes out, place)
  if(!only)return paintballSpawns([...m.players.keys()].map(id=>[id,at(id)]),onDeckOf(m),at=>budget>0?stand(at):at,spots,m.arena?.at);
  // (a fresh start always goes to the queue, with the best spot if the survey has any: place searches on from there)
  const others=[...m.players.keys()].filter(id=>!only.includes(id)).map(at),starts=new Map();
  for(const id of only){const [spot]=spread(spots,1,others);starts.set(id,spot??null);if(spot)others.push(spot);}
  return starts;
 },emit:e=>{
  const m=e.match;
  switch(e.op){
   case 'gear':{
    const {id,colour}=e.player;
    if(e.on)equipped.set(id,{colour,record:seen.get(members.get(id))});else equipped.delete(id);
    dresses();
    break;
   }
   case 'state':{
    if(!m.tagging){
     const state={phase:m.phase,deck:m.deck,ms:Math.max(0,m.until-clock()),capacity:m.capacity,players:[...m.players.values()].map(row),...limited(m)};
     for(const p of m.players.values()){
      const v=members.get(p.id);if(!v)continue;
      const spawn=e.starts?.get(p.id);
      if(spawn){
       const r=seen.get(v);r.spawn=m.id;r.pose={pos:spawn,grounded:true};
      }
      packet(v,'state',{match:m.id,...state,spawn});
     }
     if(e.phaseChanged)notices();break;
    }
    if(e.starts)for(const [id,at] of e.starts)place(m,id,at,e.respawn);
    const state=stateOf(m);
    for(const p of m.players.values()){const v=members.get(p.id);if(v)packet(v,'state',{match:m.id,...state});}
    if(e.phaseChanged)notices();break;
   }
   case 'shot':{const {step,at,...shot}=e.shot;each(m,'shot',shot);break;}
   case 'impact':each(m,'impact',{id:e.shot.id,colour:e.shot.colour,hit:e.hit,...(m.tagging?{scored:e.scored}:{})});break;
   case 'left':{const v=members.get(e.id);if(v){const r=record(e.id);if(r?.placing)done(r);else r.spawn=null;packet(v,'left',{match:m.id,why:e.why});}members.delete(e.id);break;}
   case 'end':
    // (a match played out has results: to the time, or to the host's score limit)
    each(m,'end',{why:e.why,results:e.why==='time'||e.why==='score'?e.results:undefined});
    for(const id of m.players.keys()){const r=record(id);if(r?.placing)done(r);else r.spawn=null;members.delete(id);}
    notices();break;
  }
 }});
 function observe(v,pose){
  let r=seen.get(v);
  if(!r){r={id:v.id,pose,deck:null,notice:null,gear:new Map()};seen.set(v,r);}
  // (a page seen standing on its held spot has taken it: the hold is done)
  if(r.lapsed&&distance(pose.pos,r.lapsed.spot)<LANDED_M&&Math.abs(pose.pos[1]-r.lapsed.spot[1])<LANDED_M)r.lapsed=null;
  const p=r.placing;
  if(p){
   p.latest=pose;
   // Their own pose at the start is a landing; poses their page sent before it took the start are held back from
   // shots and hits, though which deck they are on (and the time away from the match's) still follows them.
   if(p.sent&&distance(pose.pos,p.sent)<LANDED_M&&Math.abs(pose.pos[1]-p.sent[1])<LANDED_M)done(r);
   else if(r.spawn){track(v,r,pose);return;}
  }
  // (not a tag-out match: poses sent before the page took its start are dropped, as before)
  else if(r.spawn)return;
  r.pose=pose;track(v,r,pose);
 }
 function track(v,r,pose){
  const next=deck(pose,r.deck);if(next===r.deck)return;
  r.deck=next;if(rules.decks.size){
   rules.observe(r,clock());notice(v,r,rules.decks.get(next));
   if(equipped.has(v.id))dresses();else dress(v,r);
  }
 }
 function prepare(){
  loading??=loadCollision().then(value=>{collision=value;return true;}).catch(e=>{log('paintball collision unavailable',e.message);return false;}).finally(()=>{loading=null;});
  return loading;
 }
 // tags: the page shows being tagged out and takes a fresh start (game.js), so the match may use tag-outs (rules.js).
 // limit: the host's time or score limit as the page sent it, which rules.js matchLimit checks.
 function action(v,op,id,expected,tags=false,limit){
  const r=seen.get(v);if(!r)return;
  observe(v,r.pose);
  if(expected!==undefined&&expected!==r.deck){packet(v,'status',{why:'deck'});return;}
  const now=clock(),p={...r,name:displayName(v),paintball24:v.paintball24,tags};
  rules.tick(now);
  members.set(v.id,v);
  const result=op==='start'?rules.start(p,now,limit):rules.join(p,id,now);
  if(result.why){if(!rules.membership.has(v.id))members.delete(v.id);packet(v,'status',result);}
  notice(v,r,rules.decks.get(r.deck));
 }
 return {
  observe,
  message(v,msg,allow){
   const r=seen.get(v);if(!v.ready||!r)return;
   // One reply can settle an open placement even when the paintball budget is empty: the one it names (a #776 page
   // names only the match, and only ever has one open).
   const p=r.placing,landed=msg.op==='landed'&&p?.sent&&msg.match===p.m.id&&typeof msg.ok==='boolean'&&(msg.place===undefined||msg.place===p.id);
   // A slow page answering an offer that already lapsed: its spot was held for it, so a yes still puts it there.
   const l=r.lapsed,late=!landed&&msg.op==='landed'&&l&&l.until>clock()&&msg.match===l.match&&typeof msg.ok==='boolean'&&(msg.place===undefined||msg.place===l.id);
   // Not a tag-out match: the reply to its one start, by match, as before (a declined start leaves the match).
   const old=!p&&msg.op==='landed'&&r.spawn&&msg.match===r.spawn&&typeof msg.ok==='boolean';
   if(!landed&&!late&&!old&&allow&&!allow())return;
   if(old){r.spawn=null;if(!msg.ok)rules.leave(v.id,clock(),'spawn');return;}
   if(late){r.lapsed=null;if(msg.ok){const at={pos:l.spot,grounded:true};if(r.placing)done(r,at);else{r.pose=at;track(v,r,at);}}return;}
   if(landed){if(msg.ok)done(r,{pos:p.sent,grounded:true});else stayed(r,clock());return;}
   if(msg.op==='landed')return;
   if(msg.op==='fire'){if(!r.spawn)rules.fire(r,msg.dir,clock());return;}
   const tags=msg.tags===true;
   if(msg.op==='join'){action(v,'join',msg.match,undefined,tags);return;}
   if(msg.op!=='start')return;
   const limit=msg.limit;
   if(collision){action(v,'start',undefined,undefined,tags,limit);return;}
   if(r.pending)return;
   r.pending=true;const wanted=deck(r.pose,r.deck);packet(v,'status',{why:'loading'});
   return prepare().then(ok=>{
    r.pending=false;if(seen.get(v)!==r)return;
    if(ok)action(v,'start',null,wanted,tags,limit);else packet(v,'status',{why:'unavailable'});
   });
  },
  tick(now=clock()){
   if(!rules.decks.size)return;
   budget=STAND_BUDGET;
   // (only for what may be a tag-out match: a lobby whose roster so far all sent tags, or one under way; a lobby cut
   // short leaves points to survey, and they go on into the match, for placements)
   for(const m of rules.decks.values())if(m.tagging||m.phase==='lobby'&&m.capacity===PALETTE.length&&[...m.players.values()].every(p=>p.respawns))surveyed(m,1);
   if([...rules.decks.values()].some(m=>m.shots.size))collision.update();
   rules.tick(now);placements(now);
  },
  leave(v){const r=seen.get(v);if(r?.placing)done(r);if(members.get(v.id)===v){rules.leave(v.id,clock());members.delete(v.id);}seen.delete(v);},
 };
}
