import fs from 'node:fs';
import {SWIM,swimLocal,distance,limitSwim,gemNear} from '../src/walk/aquarium-treasure/layout.authoring.js';

// A best swim per signed-in visitor, in a file of its own like the Container Maze's board.
// Poses must visit all seven gems, stay inside the water and travel at swimming speed before the chest can finish.
// A slow connection costs nobody a swim: when the link stalls, what the page sent arrives late and all at once, so the
// speed is judged over the whole swim, never from one pose to the next, and the page's time is kept.
//   START_LATE_S  the start may reach the server this much after the page's clock began
//   JITTER_MS     how far the page's time may be under the server's own without a stall to explain it
//   QUIET_MS      a silence this long is a stall; a finish within FRESH_MS of its end was held up by it, so the page's
//                 time may be under the server's by the stall as well, up to LATE_MOST_MS
//   FASTEST_MS    no swim is faster: the shortest way through the gems takes 13.9 s (scripts/check-treasure.mjs)
const START_LATE_S=2,JITTER_MS=1000,QUIET_MS=500,FRESH_MS=1000,LATE_MOST_MS=10000;
export const FASTEST_MS=13000;
// The most a swimmer covers in s seconds, in metres, with some to spare.
const farthest=s=>1.75+s*SWIM.speed*1.15;
export function createTreasureBoard({send,log,file=process.env.LEO_LIVE_TREASURE||new URL('../../leo-live-treasure.json',import.meta.url),now=Date.now}){
 const best=new Map(),runs=new WeakMap(),buckets=new WeakMap();let saving=null;
 try{for(const e of JSON.parse(fs.readFileSync(file,'utf8')))if(e&&typeof e.id==='string'&&typeof e.name==='string'&&typeof e.at==='string'&&Number.isInteger(e.ms)&&e.ms>0){
  // Ignore obsolete local-test course tags; retain the fastest record if an id appears twice.
  const {course:ignored,...record}=e,had=best.get(e.id);
  if(!had||e.ms<had.ms||(e.ms===had.ms&&e.at<had.at))best.set(e.id,record);
 }}catch{}
 const ranked=()=>[...best.values()].sort((a,b)=>a.ms-b.ms||a.at.localeCompare(b.at));
 function save(){if(saving)return;saving=setTimeout(()=>{saving=null;fs.writeFile(file,JSON.stringify([...best.values()],null,1),e=>{if(e)log('aquarium times not saved',e.message);});},1000);}
 function reply(v,msg){send(v.ws,{m:'treasure',...msg});}
 function board(v){const all=ranked(),mine=v.discord?best.get(v.discord.discordId):null;
  reply(v,{op:'board',verified:!!v.discord,top:all.slice(0,10).map(e=>({name:e.name,ms:e.ms})),you:mine?{ms:mine.ms,rank:all.indexOf(mine)+1}:null});}
 function observe(v){
  const run=runs.get(v);if(!run||!v.pos)return;
  const at=now(),q=swimLocal(v.pos),d=distance(q,run.last);
  if(at-run.lastAt>QUIET_MS){run.quiet=at-run.lastAt;run.quietAt=at;}
  run.swum+=d;
  if(at-run.at>30*60*1000||distance(q,limitSwim(q))>.35||run.swum>farthest((at-run.at)/1000+START_LATE_S)){runs.delete(v);return;}
  // Samples between poses catch a gem even when a frame crossed its edge between two network updates.
  const n=Math.max(1,Math.ceil(d/.25));
  for(let k=1;k<=n;k++){
   const p=q.map((x,i)=>run.last[i]+(x-run.last[i])*k/n);
   if(distance(p,limitSwim(p))>.35){runs.delete(v);return;}
   SWIM.gems.forEach((g,i)=>{if(gemNear(p,g,SWIM.reach+.25))run.found.add(i);});
  }
  run.last=q;run.lastAt=at;
 }
 function finish(v,msg){
  observe(v);const run=runs.get(v);runs.delete(v);
  if(!v.discord){reply(v,{op:'result',ok:false,why:'sign-in'});return;}
  const at=now(),elapsed=run?at-run.at:0,said=msg.ms;
  if(!run||run.found.size!==7||!Number.isInteger(said)||said<FASTEST_MS||said>elapsed+START_LATE_S*1000||run.swum>farthest(said/1000)||!v.pos||distance(swimLocal(v.pos),SWIM.chest)>2.4){
   reply(v,{op:'result',ok:false,why:'rejected'});return;}
  const late=at-run.quietAt<=FRESH_MS?Math.min(run.quiet,LATE_MOST_MS):0,ms=Math.max(said,elapsed-late-JITTER_MS);
  const id=v.discord.discordId,had=best.get(id),newBest=!had||ms<had.ms;
  if(newBest){best.set(id,{id,name:v.name||'Voyager',ms,at:new Date(now()).toISOString()});save();}
  else if(v.name&&had.name!==v.name){had.name=v.name;save();}
  const mine=best.get(id);log('aquarium swim',`discord:${id}`,(ms/1000).toFixed(1)+'s',newBest?'(best)':'');
  reply(v,{op:'result',ok:true,ms,best:mine.ms,rank:ranked().indexOf(mine)+1,newBest});
 }
 return {observe,
  message(v,msg){
   const at=now(),bucket=buckets.get(v)||{at,tokens:6};bucket.tokens=Math.min(6,bucket.tokens+(at-bucket.at)/1000*2);bucket.at=at;buckets.set(v,bucket);
   if(bucket.tokens<1)return;bucket.tokens--;
   if(msg.op==='start'){
    runs.delete(v);if(v.pos&&distance(swimLocal(v.pos),SWIM.door)<3)runs.set(v,{at,lastAt:at,last:[...SWIM.entry],swum:0,quiet:0,quietAt:-Infinity,found:new Set()});
   }else if(msg.op==='cancel')runs.delete(v);
   else if(msg.op==='finish')finish(v,msg);
   else if(msg.op==='board')board(v);
  },
 };
}
