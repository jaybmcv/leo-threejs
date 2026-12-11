import * as T from 'three';
import {ARENA_FIRE_M,LEGACY_CAPACITY,LIMIT_MINUTES,LIMIT_SCORES,MATCH_MS,OUT_PAINT,PALETTE,SCORE_CAP_MINUTES,SHOT_MS,TAG_MS,bodyHeight,
 createPaintballRules,lob,matchLimit,shotOrigin} from './rules.js';
import {createPaintballGear} from './gear.js';
import {createPaintballEffects} from './effects.js';

const node=(tag,props={},...children)=>{const e=Object.assign(document.createElement(tag),props);e.append(...children);return e;};
const button=(id,textContent,onclick)=>node('button',{id,textContent,type:'button',onclick});
const time=seconds=>`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
// The host's last choice, kept in this browser as 'minutes:5' or 'score:20' (rules.js matchLimit); today's match is the default.
const LIMIT_KEY='leo-paintball-limit',DEFAULT_LIMIT='minutes:5';
// A limit as the server echoes it (notice, state): first to a score, else a match length.
const goal=limit=>limit?.score?`first to ${limit.score}`:limit?.minutes?`${limit.minutes}-minute match`:'';
const left=(until,now)=>Math.max(0,Math.ceil((until-now)/1000));
// Your own cat holds the marker towards the point AIM_M out along the view, as near as his arms turn (gear.js).
const AIM_M=25;
function roster(label){
 const list=node('ol',{tabIndex:0});list.setAttribute('aria-label',label);
 list.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End','Space'].includes(e.code))e.stopPropagation();});
 return list;
}

export function createPaintball({startButton,surface,scene,camera,colliders,ready,canFire,touch,pose,muted,link,solo,deck,place,walker,remotes,releasePointer}){
 // (gear.outs: those tagged out, for the crowd's colours: remotes.js)
 const gear=new Map(),worn=new Map(),outs=new Set();gear.outs=outs;let effects=null,match=null,offer=null,dismissed=null,lastFire=-Infinity,local=null;
 let pending=0,toastUntil=0,renderedSecond=-1,outUntil=0,popUntil=0,flashUntil=0,warnUntil=0;
 // (asked: the limit this page sent with its start, until the server answers that start: with the lobby it opened, this
 // page alone in it, or with a refusal; a join's own refusals, closed and full, and a join's lobby, leave it waiting)
 let asked=null;
 const status=node('p',{id:'paintball-status',className:'paintball-card',hidden:true});status.setAttribute('role','status');
 // (Tag-outs come later: this page does not yet send tags with start or join, so every match it plays runs as before
 // them, server/paintball.mjs. Its tag-out display stays ready for the state a tag-out match sends.)
 const message=node('p'),join=button('paintball-join','Join Paintball',()=>{if(offer&&ready())link()?.paintball('join',{match:offer.match});});
 const skip=button('paintball-dismiss','Dismiss',()=>{dismissed=offer?.match;offer=null;notice.hidden=true;});
 const notice=node('section',{id:'paintball-notice',className:'paintball-card',hidden:true},message,join,skip);
 const header=node('strong'),timer=node('span',{id:'paintball-timer'}),score=node('p'),scores=roster('Paintball players');
 const hud=node('section',{id:'paintball-hud',className:'paintball-card',hidden:true},header,timer,score,scores);
 const ranks=roster('Final standings'),winner=node('p'),result=node('section',{id:'paintball-results',className:'paintball-card',hidden:true},
  node('h2',{textContent:'Paintball results'}),winner,ranks,button('paintball-close','Close',()=>{result.hidden=true;}));
 const aim=node('span',{id:'paintball-aim',hidden:true});aim.setAttribute('aria-hidden','true');
 // A tag of yours: a mark on the crosshair and a +1. Tagged yourself: the screen's edge in the shooter's paint.
 const pop=node('span',{id:'paintball-pop',hidden:true,textContent:'+1'});pop.setAttribute('aria-hidden','true');
 const flash=node('div',{id:'paintball-flash',hidden:true});flash.setAttribute('aria-hidden','true');
 const out=node('p',{id:'paintball-out',className:'paintball-card',hidden:true});out.setAttribute('role','status');
 const trigger=button('paintball-fire','Fire',fire);trigger.hidden=true;
 // Before starting, the host picks a time limit or first to a score (which still ends by SCORE_CAP_MINUTES): one radio
 // group over both, so the arrow keys move along it, and Enter starts. Start and Cancel are inputs too: the walk's keys
 // (input.js, Alt's skate and the rest, and unstuck.js) leave a key pressed in an input alone, so none of them reach the
 // walk from anywhere in the chooser.
 const radios=[],choice=(value,textContent)=>{const r=node('input',{type:'radio',name:'paintball-limit',value});radios.push(r);return node('label',{},r,textContent);};
 const setup=node('form',{id:'paintball-setup',className:'paintball-card',hidden:true,onsubmit(e){
  e.preventDefault();const value=radios.find(r=>r.checked)?.value??DEFAULT_LIMIT,[key,n]=value.split(':');
  try{localStorage.setItem(LIMIT_KEY,value);}catch{/* storage blocked: this visit only */}
  closeSetup(false);start({[key]:Number(n)});
 }},node('h2',{textContent:'Start Paintball'}),
  node('fieldset',{},node('legend',{textContent:'Time limit'}),...LIMIT_MINUTES.map(n=>choice('minutes:'+n,n+' min'))),
  node('fieldset',{},node('legend',{textContent:`Score limit (ends by ${SCORE_CAP_MINUTES} min)`}),...LIMIT_SCORES.map(n=>choice('score:'+n,'First to '+n))),
  node('input',{type:'submit',value:'Start'}),node('input',{type:'button',id:'paintball-setup-cancel',value:'Cancel',onclick:()=>closeSetup()}));
 setup.setAttribute('aria-label','Start Paintball');
 // Where focus goes when the chooser closes unused: Start Paintball if its menu is open, else Settings, which holds it,
 // else More, which holds Settings on a phone (as the settings menu does on Escape, walk.html).
 const launcher=()=>[startButton,document.getElementById('settings-toggle'),document.getElementById('tools-more')].find(e=>e?.getClientRects().length);
 // Closed unused (Cancel, Escape, an invitation, a disconnect), focus goes back to the launcher; closed by a start or a
 // match joined, to the walk (nothing focused, so its keys move the walker).
 function closeSetup(back=true){
  if(setup.hidden)return;
  const focused=document.activeElement,held=setup.contains(focused);setup.hidden=true;if(!held)return;
  const to=back&&launcher();if(to)to.focus();else focused.blur();
 }
 for(const panel of [notice,result,trigger,setup])panel.addEventListener('keydown',e=>{if(e.code==='Enter'||e.code==='Space')e.stopPropagation();});
 document.body.append(status,notice,hud,result,aim,pop,flash,out,trigger,setup);
 const me=()=>solo?'solo':link()?.id;
 const remote=id=>remotes()?.remotes.get(id);
 const mark=(text,ms=5200)=>{status.textContent=text;status.hidden=false;toastUntil=performance.now()+ms;};
 const visuals=()=>effects??=createPaintballEffects(scene,muted);
 function clear(){match=null;lastFire=-Infinity;outUntil=popUntil=flashUntil=0;outs.clear();hud.hidden=aim.hidden=trigger.hidden=pop.hidden=flash.hidden=out.hidden=true;effects?.clear();}
 // Out of the arena (server/paintball.mjs): balls only fly from within ARENA_FIRE_M of where the match began.
 const inArena=()=>{const a=match?.tagging&&match.arena,p=pose()?.pos;return !a||!p||Math.hypot(p[0]-a.at[0],p[2]-a.at[2])<=ARENA_FIRE_M;};
 function list(target,rows,showScore=true){target.replaceChildren(...rows.map(p=>{
  const chip=node('i');chip.style.background=PALETTE[p.colour];
  const row=node('div',{},chip,node('span',{textContent:p.name+(p.id===me()?' (you)':'')}));
  if(showScore)row.append(node('b',{textContent:p.score}));
  return node('li',{},row);
 }));}
 function receive(msg){
  const now=performance.now();
  switch(msg.op){
   case 'gear':if(msg.colour==null)gear.delete(msg.id);else gear.set(msg.id,msg.colour);return;
   case 'notice':
    offer=msg.match&&msg.match!==dismissed?{...msg,until:now+msg.ms}:null;notice.hidden=!offer;if(offer)closeSetup();return;
   case 'status':{
    pending=msg.why==='loading'?Infinity:0;if(!['loading','closed','full'].includes(msg.why))asked=null;
    const info={busy:'Paintball is already running or taking players.',closed:'The paintball lobby is closed.',full:'The paintball lobby is full.',
     deck:'Start Paintball from a deck floor.',loading:'Preparing paintball on Leo live…',unavailable:'Paintball is unavailable on Leo live.'};
    if(msg.why==='cooldown')mark(`This deck can start Paintball again in ${time(Math.ceil(msg.wait/1000))}.`);
    else if(info[msg.why])mark(info[msg.why],msg.why==='loading'?20000:5200);
    return;
   }
   case 'state':{
    const own=msg.players.find(p=>p.id===me());if(!own)return;
    const fresh=msg.match!==match?.match||msg.phase!==match.phase,capacity=msg.capacity??LEGACY_CAPACITY;
    // (place: which placement this answers, server/paintball.mjs)
    if(msg.phase==='match'&&msg.spawn){const ok=place(msg.spawn);link()?.paintball('landed',{match:msg.match,ok,place:msg.place});}
    match={...msg,own,capacity,until:fresh?now+msg.ms:match.until};offer=null;notice.hidden=true;hud.hidden=false;pending=0;closeSetup(false);
    // (the server's answer clears whatever status was up, except the warning below for its time)
    if(now>=warnUntil)status.hidden=true;
    // The host chose a limit and the server answered without it (a server from before limits, or rolled back to one):
    // it plays its standard match, so say so rather than let the choice pass unnoticed.
    if(asked&&msg.phase==='lobby'&&msg.players.length===1){if(!msg.limit){mark(`This server plays the standard ${MATCH_MS/60000}-minute match.`,8000);warnUntil=toastUntil;}asked=null;}
    if(fresh){renderedSecond=-1;result.hidden=true;}
    // Tagged out: a countdown to the fresh start (rules.js TAG_MS); back in when the server says so.
    if(own.out&&!outUntil)outUntil=now+TAG_MS;else if(!own.out)outUntil=0;
    if(msg.phase==='match'&&msg.tagging&&msg.arena)visuals().arena(msg.arena);
    // Everyone tagged out wears their suit grey until they are back, so nobody spends paint on them.
    outs.clear();for(const p of msg.players)if(p.out)outs.add(p.id);
    const lobby=msg.phase==='lobby';header.textContent=lobby?'Paintball lobby':'Paintball';
    // (the host's limit: first to a score throughout, a match length while the timer still counts the lobby down)
    const goalText=msg.limit?.score||lobby?goal(msg.limit):'';
    score.textContent=(lobby?`${msg.players.length} / ${capacity} players`:`Your score ${own.score}`)+(goalText&&` · ${goalText[0].toUpperCase()}${goalText.slice(1)}`);
    list(scores,lobby?msg.players:[...msg.players].sort((a,b)=>b.score-a.score||a.colour-b.colour),!lobby);
    if(fresh)scores.scrollTop=0;
    return;
   }
  }
  if(!match||msg.match!==match.match)return;
  switch(msg.op){
   case 'shot':visuals().shot(msg,now,muzzleOf(msg));break;
   case 'impact':{
    // (scored: the hit counted; a server before the overhaul says nothing, and every hit on a player counted there)
    const target=msg.hit?.target,counted=!!target&&(msg.scored??true),mine=counted&&msg.colour===match.own.colour;
    effects?.impact(msg,now,match.capacity,!msg.hit?null:mine?'tag':counted&&target===me()?'tagged':target?'hit':'splat');
    if(mine){popUntil=now+700;pop.hidden=false;for(const e of [pop,aim]){e.classList.remove('go');void e.offsetWidth;e.classList.add('go');}}
    if(counted&&target===me()){flashUntil=now+450;flash.style.setProperty('--paint',PALETTE[msg.colour]);flash.hidden=false;}
    break;
   }
   case 'left':gear.delete(me());clear();mark(msg.why==='spawn'?'Your paintball start is blocked.':'You left the paintball deck.');break;
   case 'end':
    gear.delete(me());clear();
    if(msg.why==='short'){mark('Paintball closed: not enough players.');break;}
    if(msg.why==='spawn'){mark('Paintball closed: no clear starts on this deck.');break;}
    const first=msg.results?.[0];if(!first)break;
    visuals().sound('end');releasePointer();
    // (why it ended: the winner reached the host's score limit, rules.js, or the time ran out)
    winner.textContent=msg.why==='score'?`${first.name} reached ${first.score} first and wins`
     :`Time's up. ${first.name} wins with ${first.score} ${first.score===1?'point':'points'}`;
    list(ranks,msg.results);result.hidden=false;ranks.scrollTop=0;break;
  }
 }
 // The chooser, first on the choice saved here (only one of its own values counts), then on the last one picked, saved
 // or not, in place of the last results. With a lobby on offer or a match under way there is nothing to choose: the
 // start goes as before, and the server says why not.
 function choose(){
  if(!ready()||pending)return;
  if(offer||match){start();return;}
  if(!radios.some(r=>r.checked)){
   let saved=DEFAULT_LIMIT;try{saved=localStorage.getItem(LIMIT_KEY)??saved;}catch{/* storage blocked: the default */}
   (radios.find(r=>r.value===saved)??radios.find(r=>r.value===DEFAULT_LIMIT)).checked=true;
  }
  result.hidden=true;setup.hidden=false;radios.find(r=>r.checked).focus();
 }
 // (limit: the host's choice; the server and solo's rules keep only what rules.js matchLimit allows)
 function start(limit){
  if(!ready())return;
  if(solo){
   local??=createPaintballRules({emit(e){const m=e.match,data={match:m.id};
    if(e.op==='gear')receive({op:e.op,id:e.player.id,colour:e.on?e.player.colour:null});
    else if(e.op==='state')receive({op:e.op,...data,phase:m.phase,deck:m.deck,ms:m.until-performance.now(),capacity:m.capacity,players:[...m.players.values()],limit:m.limit});
    else if(e.op==='shot')receive({op:e.op,...data,...e.shot});
    else if(e.op==='impact')receive({op:e.op,...data,id:e.shot.id,colour:e.shot.colour,hit:e.hit,scored:e.scored});
    // (results for a match played out, as the server sends them)
    else if(e.op==='end'||(e.op==='left'&&e.id===me()))receive({op:e.op,...data,why:e.why,results:e.why==='time'||e.why==='score'?e.results:undefined});
   }});
   const r=local.start({id:me(),name:'Voyager',deck:deck(),paintball24:true},performance.now(),limit);if(r.why)receive({op:'status',...r});return;
  }
  if(pending)return;
  if(link()?.paintball('start',{limit})){pending=performance.now()+4000;asked=matchLimit(limit)?limit:null;}
  else mark('Paintball needs a connection to Leo live.');
 }
 const direction=new T.Vector3(),target=new T.Vector3(),origin=new T.Vector3(),ray=new T.Ray(),chest=new T.Sphere(new T.Vector3(),.5),through=new T.Vector3();
 // What the crosshair is on: the nearest player in the match (their chest, roughly as rules.js bodyHeight stands them)
 // nearer than the ship's own surfaces, else the surface, else 48 m out.
 function aimPoint(){
  const hit=colliders.raycast(ray,48,.04);let far=hit?.distance??48;ray.at(far,target);
  for(const p of match.players){
   const r=p.id===me()||outs.has(p.id)?null:remote(p.id);if(!r?.cur)continue;
   // (their middle as the server holds it for their stance: crouched, prone and lying present lower: rules.js)
   chest.center.set(r.cur.x,r.cur.y+bodyHeight({stance:r.tgt?.stance,rest:r.tgt?.rest})*.51,r.cur.z);
   if(ray.intersectSphere(chest,through)){const d=through.distanceTo(ray.origin);if(d<far){far=d;target.copy(chest.center);}}
  }
 }
 function fire(){
  const now=performance.now();if(match?.phase!=='match'||now>=match.until||now-lastFire<SHOT_MS||!canFire()||outUntil||!inArena())return;
  // (the page's pose says its stance as st: the server's shot leaves from that stance's height, rules.js shotOrigin)
  const body=pose(),shooter={pos:body.pos,stance:body.st,rest:body.rest};
  camera.getWorldPosition(ray.origin);camera.getWorldDirection(ray.direction);aimPoint();origin.fromArray(shotOrigin(shooter));
  // Lobbed through the aim point (rules.js lob) so the ball drops onto it; straight at it when out of reach.
  const arc=lob(origin.toArray(),target.toArray());
  if(arc)direction.fromArray(arc);else direction.copy(target).sub(origin).normalize();
  if(direction.dot(ray.direction)<.1)direction.copy(ray.direction);
  const dir=direction.toArray();
  if(solo?local?.fire({id:me(),deck:deck(),pose:{...shooter}},dir,now):link()?.paintball('fire',{dir}))lastFire=now;
 }
 startButton.onclick=()=>{if(document.getElementById('settings-toggle').getAttribute('aria-expanded')==='true')document.getElementById('settings-toggle').click();choose();};
 surface.addEventListener('mousedown',e=>{if(e.button===0&&match?.phase==='match')fire();});
 // Where a shot leaves its shooter's marker: theirs, if their cat is drawn here in the suit (found by id; from a server
 // that sends none, by colour), else null.
 function muzzleOf(msg){
  let id=msg.by;if(id==null)for(const [p,c] of gear)if(c===msg.colour){id=p;break;}
  const w=id==null?null:id===me()?walker():remote(id)?.walker;
  return w&&worn.get(w)?.art.muzzle(muzzle)||null;
 }
 const aimAt=new T.Vector3(),view=new T.Vector3(),muzzle=new T.Vector3();
 function clothes(){
  const id=me(),keep=new Set();
  for(const [player,colour] of gear){const w=player===id?walker():remote(player)?.walker;if(!w)continue;
   keep.add(w);let held=worn.get(w);const paint=outs.has(player)?OUT_PAINT:PALETTE[colour];
   if(!held||held.colour!==colour){held?.art.dispose();held={colour,paint,art:createPaintballGear(w,paint)};worn.set(w,held);}
   // (tagged out and back: the same suit repainted, not rebuilt)
   if(held.paint!==paint){held.art.paint(paint);held.paint=paint;}
   if(player===id)held.art.aim(camera.getWorldPosition(aimAt).addScaledVector(camera.getWorldDirection(view),AIM_M));
   held.art.update();
  }
  for(const [w,held] of worn)if(!keep.has(w)){held.art.dispose();worn.delete(w);}
 }
 return {receive,gear,
  get active(){return !!(gear.size||worn.size||match||offer||toastUntil||pending);},get phase(){return match?.phase??null;},
  get playerGear(){return worn.get(walker())?.art.root??null;},
  // Only the walk test hook can change the duration of a solo lobby.
  finishSoloLobbyIn(ms){
   const lobby=local?.membership.get(me());if(!match||lobby?.phase!=='lobby'||!Number.isFinite(ms)||ms<0)return;
   match.until=lobby.until=Math.min(lobby.until,performance.now()+ms);
  },
  // The browser verifier has one visitor and no live server.
  ...(typeof __WALK_DEBUG__!=='undefined'&&__WALK_DEBUG__?{startSoloMatch(){
   const lobby=local?.membership.get(me());if(lobby?.phase!=='lobby')return;
   const now=performance.now();
   if(local.join({id:'opponent',name:'Opponent',deck:lobby.deck,paintball24:true},lobby.id,now).why)return;
   lobby.until=now;local.tick(now);
  }}:{}),
  // (with the chooser: Escape and every other panel close it, main.js closePanels)
  closeResults(){result.hidden=true;closeSetup();},
  reset(){gear.clear();clothes();offer=null;pending=0;asked=null;notice.hidden=true;closeSetup();if(match){clear();mark('Disconnected from paintball.');}},
  update(now){
   // (a late answer to the start still says whether its limit holds)
   if(pending&&now>=pending){pending=0;mark('Paintball did not answer on Leo live.');}
   if(toastUntil&&now>=toastUntil){status.hidden=true;toastUntil=0;}
   if(local&&match){local.observe({id:me(),deck:deck()},now);local.tick(now);}
   if(offer){const s=left(offer.until,now),goalText=goal(offer.limit);if(!s){offer=null;notice.hidden=true;}
    else message.textContent=goalText?`${offer.host} started Paintball: ${goalText} · join within ${time(s)}.`:`${offer.host} started Paintball. Join within ${time(s)}.`;}
   if(match){const s=left(match.until,now);if(s!==renderedSecond){renderedSecond=s;timer.textContent=time(s);}
    const arena=inArena(),firing=match.phase==='match'&&s>0&&canFire()&&!outUntil&&arena;aim.hidden=!firing;trigger.hidden=!firing||!touch;
    if(outUntil){out.hidden=false;out.textContent=`Tagged! Back in ${Math.max(1,Math.ceil((outUntil-now)/1000))}…`;}
    else if(match.phase==='match'&&!arena){out.hidden=false;out.textContent='Back inside the ring to fire.';}
    else out.hidden=true;
    if(popUntil&&now>=popUntil){pop.hidden=true;popUntil=0;}
    if(flashUntil&&now>=flashUntil){flash.hidden=true;flashUntil=0;}
    effects?.update(now,id=>id===me()?walker()?.holder.position:remote(id)?.cur);}
   if(gear.size||worn.size)clothes();
  },
 };
}
