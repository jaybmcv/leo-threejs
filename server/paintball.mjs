import {LEGACY_CAPACITY,PALETTE,createPaintballRules} from '../src/walk/paintball/rules.js';
import {V2_PLACES} from '../src/v2/wayfinding.js';

const displayName=v=>v.name&&!/^Voyager .{4}$/.test(v.name)?v.name:'Voyager';
// (out: tagged and waiting to start again, rules.js TAG_MS)
const row=({id,name,colour,score,out})=>({id,name,colour,score,...(out!=null?{out:true}:{})});
// A page that never answers a fresh start after a tag is taken to have landed after this long (meanwhile it can neither
// fire nor be hit, so this stays close to rules.js GUARD_MS).
const LANDED_MS=2500;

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
// Still clear now (a lift car may have moved onto or off it since the survey): the floor `stand` finds there, or null.
const clearAt=(at,onDeck,stand)=>{const clear=stand(at);return clear&&onDeck(clear)&&distance(clear,at)<.5?clear:null;};
// After a tag (or for a start no longer clear): of the spots at least RESPAWN_GAP from everyone else, the farthest that
// still has clear floor, checking the best RESPAWN_TRIES only.
export function respawnSpot(spots,others,onDeck,stand){
 const gap=s=>{let g=Infinity;for(const p of others)g=Math.min(g,distance(s,p));return g;};
 const ranked=spots.map(s=>[gap(s),s]).filter(([g])=>g>=RESPAWN_GAP).sort((a,b)=>b[0]-a[0]).slice(0,RESPAWN_TRIES);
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
   const clear=checked.get(key);if(clear&&onDeck(clear))return clear;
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
  packet(v,'notice',id?{match:id,host:m.host,ms:Math.max(0,m.until-clock())}:{match:null});
 }
 const notices=()=>{for(const v of everyone()){const r=seen.get(v);if(v.ready&&r)notice(v,r,rules.decks.get(r.deck));}};
 const record=id=>seen.get(members.get(id));
 // Each match's arena spots, surveyed a point a tick during its lobby (each stand() takes a couple of milliseconds, too
 // long to take them all at once on this server), and finished at its start if the lobby was cut short.
 const arenas=new WeakMap();
 function surveyed(m,budget){
  if(!m.arena||!collision)return [];
  let a=arenas.get(m);if(!a){a={spots:[],todo:arenaPoints(m.arena.at)};arenas.set(m,a);}
  const onDeck=pos=>deck({pos,grounded:true},null)===m.deck,stand=at=>collision.stand(at);
  // (the lifts where they are now, as the start search always had them)
  if(a.todo.length)collision.update();
  for(let i=0;i<budget&&a.todo.length;i++)survey(a.spots,a.todo.shift(),onDeck,stand);
  return a.spots;
 }
 // Every start is checked again as it goes out (a lift car may stand there now). One no longer clear moves to the clear
 // spot farthest from the others; with none, the player keeps where they are. Nobody is sent somewhere blocked.
 function confirmed(m,starts){
  collision.update();
  const onDeck=pos=>deck({pos,grounded:true},null)===m.deck,stand=at=>collision.stand(at),spots=arenas.get(m)?.spots??[];
  const out=new Map(),placed=[];
  for(const [id,at] of starts){
   let clear=clearAt(at,onDeck,stand);
   if(!clear){
    const others=[...m.players.keys()].filter(o=>o!==id&&!starts.has(o)).map(o=>record(o)?.pose.pos).filter(Boolean);
    clear=respawnSpot(spots,[...others,...placed,...[...starts].filter(([o])=>o!==id&&!out.has(o)).map(([,s])=>s)],onDeck,stand);
   }
   if(clear){out.set(id,clear);placed.push(clear);}
  }
  return out;
 }
 const rules=createPaintballRules({player:id=>{const r=record(id);return r?.spawn?null:r;},wall:(a,b)=>collision.wall(a,b),spawns:(m,only)=>{
  collision.update();
  const onDeck=pos=>deck({pos,grounded:true},null)===m.deck,stand=at=>collision.stand(at),at=id=>record(id).pose.pos;
  const spots=surveyed(m,Infinity);
  if(!only)return paintballSpawns([...m.players.keys()].map(id=>[id,at(id)]),onDeck,stand,spots,m.arena?.at);
  const others=[...m.players.keys()].filter(id=>!only.includes(id)).map(at),starts=new Map();
  for(const id of only){const spot=respawnSpot(spots,others,onDeck,stand);if(spot){starts.set(id,spot);others.push(spot);}}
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
    const state={phase:m.phase,deck:m.deck,ms:Math.max(0,m.until-clock()),capacity:m.capacity,players:[...m.players.values()].map(row),
     ...(m.arena?{arena:m.arena}:{}),...(m.tagging?{tagging:true}:{})},starts=e.starts?.size?confirmed(m,e.starts):null;
    for(const p of m.players.values()){
     const v=members.get(p.id);if(!v)continue;
     const spawn=starts?.get(p.id);
     if(spawn){
      // (before: where they were, kept should the page decline the start)
      const r=seen.get(v);r.before=r.pose;r.spawn=m.id;r.pose={pos:spawn,grounded:true};r.respawn=e.respawn;r.spawnAt=clock();
     }
     packet(v,'state',{match:m.id,...state,spawn});
    }
    if(e.phaseChanged)notices();break;
   }
   case 'shot':{const {step,at,...shot}=e.shot;each(m,'shot',shot);break;}
   case 'impact':each(m,'impact',{id:e.shot.id,colour:e.shot.colour,hit:e.hit});break;
   case 'left':{const v=members.get(e.id);if(v){record(e.id).spawn=null;packet(v,'left',{match:m.id,why:e.why});}members.delete(e.id);break;}
   case 'end':
    each(m,'end',{why:e.why,results:e.why==='time'?e.results:undefined});
    for(const id of m.players.keys()){record(id).spawn=null;members.delete(id);}
    notices();break;
  }
 }});
 function observe(v,pose){
  let r=seen.get(v);
  if(!r){r={id:v.id,pose,deck:null,notice:null,gear:new Map()};seen.set(v,r);}
  if(r.spawn)return; // Poses sent before the page received its start still arrive before its reply.
  r.pose=pose;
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
 function action(v,op,id,expected,tags=false){
  const r=seen.get(v);if(!r)return;
  observe(v,r.pose);
  if(expected!==undefined&&expected!==r.deck){packet(v,'status',{why:'deck'});return;}
  const now=clock(),p={...r,name:displayName(v),paintball24:v.paintball24,tags};
  rules.tick(now);
  members.set(v.id,v);
  const result=op==='start'?rules.start(p,now):rules.join(p,id,now);
  if(result.why){if(!rules.membership.has(v.id))members.delete(v.id);packet(v,'status',result);}
  notice(v,r,rules.decks.get(r.deck));
 }
 return {
  observe,
  message(v,msg,allow){
   const r=seen.get(v);if(!v.ready||!r)return;
   // One reply can clear this placement even when the paintball budget is empty.
   const landed=msg.op==='landed'&&r.spawn&&msg.match===r.spawn&&typeof msg.ok==='boolean';
   if(!landed&&allow&&!allow())return;
   // A declined start (the page could not put them there) keeps them where they were, in the match.
   if(landed){r.spawn=null;if(!msg.ok&&r.before)r.pose=r.before;r.respawn=false;return;}
   if(msg.op==='fire'){if(!r.spawn)rules.fire(r,msg.dir,clock());return;}
   const tags=msg.tags===true;
   if(msg.op==='join'){action(v,'join',msg.match,undefined,tags);return;}
   if(msg.op!=='start')return;
   if(collision){action(v,'start',undefined,undefined,tags);return;}
   if(r.pending)return;
   r.pending=true;const wanted=deck(r.pose,r.deck);packet(v,'status',{why:'loading'});
   return prepare().then(ok=>{
    r.pending=false;if(seen.get(v)!==r)return;
    if(ok)action(v,'start',null,wanted,tags);else packet(v,'status',{why:'unavailable'});
   });
  },
  tick(now=clock()){
   if(!rules.decks.size)return;
   // A fresh start after a tag that the page never answered: back in where the server put them.
   for(const v of members.values()){const r=seen.get(v);if(r?.spawn&&r.respawn&&now-r.spawnAt>LANDED_MS){r.spawn=null;r.respawn=false;}}
   for(const m of rules.decks.values())if(m.phase==='lobby'&&m.capacity===PALETTE.length)surveyed(m,1);
   if([...rules.decks.values()].some(m=>m.shots.size))collision.update();rules.tick(now);
  },
  leave(v){if(members.get(v.id)===v){rules.leave(v.id,clock());members.delete(v.id);}seen.delete(v);},
 };
}
