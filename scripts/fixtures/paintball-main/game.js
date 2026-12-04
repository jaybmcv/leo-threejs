// origin/main's page (src/walk/paintball/game.js at 627465a4, before host limits), frozen; gear and effects from this
// checkout. scripts/check-paintball.mjs shows it a score end from this server.
import * as T from 'three';
import {LEGACY_CAPACITY,PALETTE,SHOT_MS,createPaintballRules,shotOrigin} from './rules.js';
import {createPaintballGear} from '../../../src/walk/paintball/gear.js';
import {createPaintballEffects} from '../../../src/walk/paintball/effects.js';

const node=(tag,props={},...children)=>{const e=Object.assign(document.createElement(tag),props);e.append(...children);return e;};
const button=(id,textContent,onclick)=>node('button',{id,textContent,type:'button',onclick});
const time=seconds=>`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
const left=(until,now)=>Math.max(0,Math.ceil((until-now)/1000));
function roster(label){
 const list=node('ol',{tabIndex:0});list.setAttribute('aria-label',label);
 list.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End','Space'].includes(e.code))e.stopPropagation();});
 return list;
}

export function createPaintball({startButton,surface,scene,camera,colliders,ready,canFire,touch,pose,muted,link,solo,deck,place,walker,remotes,releasePointer}){
 const gear=new Map(),worn=new Map();let effects=null,match=null,offer=null,dismissed=null,lastFire=-Infinity,local=null;
 let pending=0,toastUntil=0,renderedSecond=-1;
 const status=node('p',{id:'paintball-status',className:'paintball-card',hidden:true});status.setAttribute('role','status');
 const message=node('p'),join=button('paintball-join','Join Paintball',()=>{if(offer&&ready())link()?.paintball('join',{match:offer.match});});
 const skip=button('paintball-dismiss','Dismiss',()=>{dismissed=offer?.match;offer=null;notice.hidden=true;});
 const notice=node('section',{id:'paintball-notice',className:'paintball-card',hidden:true},message,join,skip);
 const header=node('strong'),timer=node('span',{id:'paintball-timer'}),score=node('p'),scores=roster('Paintball players');
 const hud=node('section',{id:'paintball-hud',className:'paintball-card',hidden:true},header,timer,score,scores);
 const ranks=roster('Final standings'),winner=node('p'),result=node('section',{id:'paintball-results',className:'paintball-card',hidden:true},
  node('h2',{textContent:'Paintball results'}),winner,ranks,button('paintball-close','Close',()=>{result.hidden=true;}));
 const aim=node('span',{id:'paintball-aim',hidden:true});aim.setAttribute('aria-hidden','true');
 const trigger=button('paintball-fire','Fire',fire);trigger.hidden=true;
 for(const panel of [notice,result,trigger])panel.addEventListener('keydown',e=>{if(e.code==='Enter'||e.code==='Space')e.stopPropagation();});
 document.body.append(status,notice,hud,result,aim,trigger);
 const me=()=>solo?'solo':link()?.id;
 const remote=id=>remotes()?.remotes.get(id);
 const mark=(text,ms=5200)=>{status.textContent=text;status.hidden=false;toastUntil=performance.now()+ms;};
 const visuals=()=>effects??=createPaintballEffects(scene,muted);
 function clear(){match=null;lastFire=-Infinity;hud.hidden=aim.hidden=trigger.hidden=true;effects?.clear();}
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
    offer=msg.match&&msg.match!==dismissed?{...msg,until:now+msg.ms}:null;notice.hidden=!offer;return;
   case 'status':{
    pending=msg.why==='loading'?Infinity:0;
    const info={busy:'Paintball is already running or taking players.',closed:'The paintball lobby is closed.',full:'The paintball lobby is full.',
     deck:'Start Paintball from a deck floor.',loading:'Preparing paintball on Leo live…',unavailable:'Paintball is unavailable on Leo live.'};
    if(msg.why==='cooldown')mark(`This deck can start Paintball again in ${time(Math.ceil(msg.wait/1000))}.`);
    else if(info[msg.why])mark(info[msg.why],msg.why==='loading'?20000:5200);
    return;
   }
   case 'state':{
    const own=msg.players.find(p=>p.id===me());if(!own)return;
    const fresh=msg.match!==match?.match||msg.phase!==match.phase,capacity=msg.capacity??LEGACY_CAPACITY;
    if(msg.phase==='match'&&msg.spawn){const ok=place(msg.spawn);link()?.paintball('landed',{match:msg.match,ok});}
    match={...msg,own,capacity,until:fresh?now+msg.ms:match.until};offer=null;notice.hidden=true;hud.hidden=false;status.hidden=true;pending=0;
    if(fresh){renderedSecond=-1;result.hidden=true;}
    const lobby=msg.phase==='lobby';header.textContent=lobby?'Paintball lobby':'Paintball';
    score.textContent=lobby?`${msg.players.length} / ${capacity} players`:`Your score ${own.score}`;
    list(scores,lobby?msg.players:[...msg.players].sort((a,b)=>b.score-a.score||a.colour-b.colour),!lobby);
    if(fresh)scores.scrollTop=0;
    return;
   }
  }
  if(!match||msg.match!==match.match)return;
  switch(msg.op){
   case 'shot':visuals().shot(msg,now);break;
   case 'impact':effects?.impact(msg,now,match.capacity);break;
   case 'left':gear.delete(me());clear();mark(msg.why==='spawn'?'Your paintball start is blocked.':'You left the paintball deck.');break;
   case 'end':
    gear.delete(me());clear();
    if(msg.why==='short'){mark('Paintball closed: not enough players.');break;}
    if(msg.why==='spawn'){mark('Paintball closed: no clear starts on this deck.');break;}
    const first=msg.results?.[0];if(!first)break;
    visuals().sound('end');releasePointer();winner.textContent=`${first.name} wins with ${first.score} ${first.score===1?'point':'points'}`;
    list(ranks,msg.results);result.hidden=false;ranks.scrollTop=0;break;
  }
 }
 function start(){
  if(!ready())return;
  if(solo){
   local??=createPaintballRules({emit(e){const m=e.match,data={match:m.id};
    if(e.op==='gear')receive({op:e.op,id:e.player.id,colour:e.on?e.player.colour:null});
    else if(e.op==='state')receive({op:e.op,...data,phase:m.phase,deck:m.deck,ms:m.until-performance.now(),capacity:m.capacity,players:[...m.players.values()]});
    else if(e.op==='shot')receive({op:e.op,...data,...e.shot});
    else if(e.op==='impact')receive({op:e.op,...data,id:e.shot.id,colour:e.shot.colour,hit:e.hit});
    else if(e.op==='end'||(e.op==='left'&&e.id===me()))receive({op:e.op,...data,why:e.why});
   }});
   const r=local.start({id:me(),name:'Voyager',deck:deck(),paintball24:true},performance.now());if(r.why)receive({op:'status',...r});return;
  }
  if(pending)return;
  if(link()?.paintball('start'))pending=performance.now()+4000;
  else mark('Paintball needs a connection to Leo live.');
 }
 const direction=new T.Vector3(),target=new T.Vector3(),origin=new T.Vector3(),ray=new T.Ray();
 function fire(){
  const now=performance.now();if(match?.phase!=='match'||now>=match.until||now-lastFire<SHOT_MS||!canFire())return;
  const body=pose();
  camera.getWorldPosition(ray.origin);camera.getWorldDirection(ray.direction);
  const hit=colliders.raycast(ray,48,.04);ray.at(hit?.distance??48,target);
  direction.copy(target).sub(origin.fromArray(shotOrigin(body))).normalize();
  if(direction.dot(ray.direction)<.1)direction.copy(ray.direction);
  const dir=direction.toArray();
  if(solo?local?.fire({id:me(),deck:deck(),pose:body},dir,now):link()?.paintball('fire',{dir}))lastFire=now;
 }
 startButton.onclick=()=>{if(document.getElementById('settings-toggle').getAttribute('aria-expanded')==='true')document.getElementById('settings-toggle').click();start();};
 surface.addEventListener('mousedown',e=>{if(e.button===0&&match?.phase==='match')fire();});
 function clothes(){
  const id=me(),keep=new Set();
  for(const [player,colour] of gear){const w=player===id?walker():remote(player)?.walker;if(!w)continue;
   keep.add(w);let held=worn.get(w);
   if(!held||held.colour!==colour){held?.art.dispose();held={colour,art:createPaintballGear(w,PALETTE[colour])};worn.set(w,held);}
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
  closeResults(){result.hidden=true;},
  reset(){gear.clear();clothes();offer=null;pending=0;notice.hidden=true;if(match){clear();mark('Disconnected from paintball.');}},
  update(now){
   if(pending&&now>=pending){pending=0;mark('Paintball did not answer on Leo live.');}
   if(toastUntil&&now>=toastUntil){status.hidden=true;toastUntil=0;}
   if(local&&match){local.observe({id:me(),deck:deck()},now);local.tick(now);}
   if(offer){const s=left(offer.until,now);if(!s){offer=null;notice.hidden=true;}else message.textContent=`${offer.host} started Paintball. Join within ${time(s)}.`;}
   if(match){const s=left(match.until,now);if(s!==renderedSecond){renderedSecond=s;timer.textContent=time(s);}
    const firing=match.phase==='match'&&s>0&&canFire();aim.hidden=!firing;trigger.hidden=!firing||!touch;
    effects?.update(now,id=>id===me()?walker()?.holder.position:remote(id)?.cur);}
   if(gear.size||worn.size)clothes();
  },
 };
}
