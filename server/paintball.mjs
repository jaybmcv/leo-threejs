import {LEGACY_CAPACITY,createPaintballRules} from '../src/walk/paintball/rules.js';
import {V2_PLACES} from '../src/v2/wayfinding.js';

const displayName=v=>v.name&&!/^Voyager .{4}$/.test(v.name)?v.name:'Voyager';
const row=({id,name,colour,score})=>({id,name,colour,score});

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
// Try each player's area of the deck first, then other public landings on the same deck.
export function paintballSpawns(positions,onDeck,stand){
 const starts=new Map(),checked=new Map(),landings=V2_PLACES.map(p=>p.at).filter(onDeck);
 function pick(here){
  const nearby=[...landings].sort((a,b)=>distance(a,here)-distance(b,here));
  for(const [x,y,z] of [here,...nearby])for(const [dx,dz] of startOffsets){
   const at=[x+dx,y,z+dz];
   if([...starts.values()].some(p=>distance(at,p)<START_GAP)||!onDeck(at))continue;
   const key=at.join(',');if(!checked.has(key))checked.set(key,stand(at));
   const clear=checked.get(key);if(clear&&onDeck(clear))return clear;
  }
  return null;
 }
 for(const [id,here] of positions){const at=pick(here);if(!at)return null;starts.set(id,at);}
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
 const rules=createPaintballRules({player:id=>{const r=record(id);return r?.spawn?null:r;},wall:(a,b)=>collision.wall(a,b),spawns:m=>{
  collision.update();
  return paintballSpawns([...m.players.keys()].map(id=>[id,record(id).pose.pos]),
   pos=>deck({pos,grounded:true},null)===m.deck,at=>collision.stand(at));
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
    const state={phase:m.phase,deck:m.deck,ms:Math.max(0,m.until-clock()),capacity:m.capacity,players:[...m.players.values()].map(row)};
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
 function action(v,op,id,expected){
  const r=seen.get(v);if(!r)return;
  observe(v,r.pose);
  if(expected!==undefined&&expected!==r.deck){packet(v,'status',{why:'deck'});return;}
  const now=clock(),p={...r,name:displayName(v),paintball24:v.paintball24};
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
   if(landed){r.spawn=null;if(!msg.ok)rules.leave(v.id,clock(),'spawn');return;}
   if(msg.op==='fire'){if(!r.spawn)rules.fire(r,msg.dir,clock());return;}
   if(msg.op==='join'){action(v,'join',msg.match);return;}
   if(msg.op!=='start')return;
   if(collision){action(v,'start');return;}
   if(r.pending)return;
   r.pending=true;const wanted=deck(r.pose,r.deck);packet(v,'status',{why:'loading'});
   return prepare().then(ok=>{
    r.pending=false;if(seen.get(v)!==r)return;
    if(ok)action(v,'start',null,wanted);else packet(v,'status',{why:'unavailable'});
   });
  },
  tick(now=clock()){if(rules.decks.size){if([...rules.decks.values()].some(m=>m.shots.size))collision.update();rules.tick(now);}},
  leave(v){if(members.get(v.id)===v){rules.leave(v.id,clock());members.delete(v.id);}seen.delete(v);},
 };
}
