export const PALETTE=Object.freeze(['#ff8536','#42d6ff','#ff55a2','#a6f044','#bd8aff','#ffe049',
 '#48ebbb','#ff565c','#849dff','#f5a0fc','#ecff76','#e9f2ff',
 '#c51629','#159e99','#952ae3','#a69722','#0078b4','#24a633',
 '#c020a4','#a65c0b','#254de2','#9f9b98','#087443','#895078']);
export const LEGACY_CAPACITY=12;
export const LOBBY_MS=60000,MATCH_MS=300000,COOLDOWN_MS=120000,OFF_DECK_MS=10000,SHOT_MS=250;
export const SPEED=30,GRAVITY=9.8,FLIGHT_MS=1600;
const STEP_MS=25;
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
 const update=(m,phaseChanged=false,starts)=>emit({op:'state',match:m,phaseChanged,starts});
 const gear=(m,p,on)=>emit({op:'gear',match:m,player:p,on});
 function add(m,p){
  const used=new Set([...m.players.values()].map(p=>p.colour)),colour=PALETTE.findIndex((_,i)=>!used.has(i));
  const entry={id:p.id,name:p.name,colour,score:0,lastShot:-Infinity,away:null,paintball24:p.paintball24===true};
  if(colour>=LEGACY_CAPACITY)m.extended=true;
  m.players.set(p.id,entry);membership.set(p.id,m);gear(m,entry,true);
 }
 function stop(m,shot,hit=null){m.shots.delete(shot.id);emit({op:'impact',match:m,shot,hit});}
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
 function fly(m,shot,now){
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
    // Legacy pages cannot move to an assigned start.
    const starts=m.capacity===PALETTE.length?spawns?.(m):undefined;
    if(starts===null){finish(m,m.until,'spawn');continue;}
    // Keep the reserved spot until the player comes back within their existing grace period.
    if(starts)for(const p of m.players.values())if(p.away!==null){
     p.deferredStart=starts.get(p.id);starts.delete(p.id);
    }
    m.phase='match';m.until+=MATCH_MS;update(m,true,starts);
   }
   if(m.phase!=='match')continue;
   for(const shot of m.shots.values())fly(m,shot,now);
   if(now>=m.until)finish(m,m.until,'time');
  }
 }
 return {decks,membership,observe,tick,
  start(p,now){
   tick(now);if(p.deck==null)return {why:'deck'};
   if(membership.has(p.id)||decks.has(p.deck))return {why:'busy'};
   const wait=(cooldowns.get(p.deck)||0)-now;if(wait>0)return {why:'cooldown',wait};
   const m={id:++nextMatch,deck:p.deck,host:p.name,phase:'lobby',until:now+LOBBY_MS,players:new Map(),departed:[],shots:new Map(),extended:false,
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
   if(!Array.isArray(dir)||dir.length!==3||!dir.every(Number.isFinite))return false;
   const len=Math.hypot(...dir);if(len<.9||len>1.1)return false;
   entry.lastShot=now;
   const shot={id:++nextShot,by:p.id,colour:entry.colour,from:shotOrigin(p.pose),dir:dir.map(v=>v/len),at:now,step:now};
   m.shots.set(shot.id,shot);emit({op:'shot',match:m,shot});return true;
  },
 };
}
