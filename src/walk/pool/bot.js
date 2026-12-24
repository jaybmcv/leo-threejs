// Paw Pool's computer opponent: plain state, no drawing and no clock, so scripts/check-pool.mjs can play whole matches
// with it in Node. createBot(level, seed).choose(match) reads an 8-ball match (eightball.js) and says what it would do;
// it changes nothing in the match, so the screen can wait `think` seconds, then place the cue ball and kick. All its
// chance comes from the seed: the same seed and the same match play the same game again.
// POOL.md, "The computer opponent", says how it plays.
import {POCKETS,TABLE,R,HEAD,FOOT,aim,kick,step} from './rules.js';
import {legal,place,judge} from './eightball.js';
const HALF_W=TABLE.w/2,HALF_H=TABLE.h/2;

// The levels. A person's hand is never quite steady, and that is most of what separates them:
//   aim    how far a kick strays from the line it meant, in radians (one standard deviation; never over three)
//   power  the same for how hard it kicks, as a share of the power it meant
//   cut    the widest angle it will try to pot a ball at, in radians
//   ahead  how many of its best shots it plays out in its head first, to see what each leaves (0: it takes the easiest).
//          On a fast PC hard's whole choice took 3 ms as a rule and 33 ms at worst; a phone will be several times slower
//   think  the shortest and longest pause before it kicks, in seconds
export const LEVELS={
 easy:{aim:.034,power:.1,cut:.9,ahead:0,think:[1.1,2]},
 normal:{aim:.01,power:.04,cut:1.1,ahead:0,think:[.9,1.7]},
 hard:{aim:.004,power:.02,cut:1.2,ahead:3,think:[.8,1.5]},
};

// Chance from a seed (mulberry32): 0 up to 1, the same run of numbers for the same seed.
function seeded(seed){let s=seed|0;return()=>{s=(s+0x6d2b79f5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};}

function clearPath(g,ax,ay,bx,by,skip){
 const dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy);
 return g.balls.every(o=>{if(o.potted||skip.includes(o))return true;const t=Math.max(0,Math.min(l,((o.x-ax)*dx+(o.y-ay)*dy)/l));return Math.hypot(ax+dx*t/l-o.x,ay+dy*t/l-o.y)>=2*R;});
}
// Every shot that pots a ball `ok` allows straight into a pocket from where the cue ball lies: for each ball and pocket
// it lines up the ghost ball, keeps both paths clear, and picks enough power for the distance.
//   score  how hard it is, lower is easier (the practice bot's measure)
//   slack  how far the aim may stray before the ball misses the pocket, in radians
//   open   the cue ball can get to the ghost ball, and the ball meets a side pocket steeply enough to go in
export function potShots(g,ok=()=>true,widest=1.2){
 const cue=g.balls[0],shots=[];
 for(const b of g.balls){if(!b.n||b.potted||!ok(b.n))continue;
  for(const p of POCKETS){
   const px=p.x-b.x,py=p.y-b.y,pl=Math.hypot(px,py),gx=b.x-px/pl*2*R,gy=b.y-py/pl*2*R;
   const sx=gx-cue.x,sy=gy-cue.y,sl=Math.hypot(sx,sy),cut=Math.acos(Math.max(-1,Math.min(1,(sx*px+sy*py)/(sl*pl))));
   if(cut>widest||!clearPath(g,cue.x,cue.y,gx,gy,[cue,b])||!clearPath(g,b.x,b.y,p.x,p.y,[b]))continue;
   shots.push({ball:b.n,angle:Math.atan2(sy,sx),power:Math.min(1,.35+(sl+pl)/(14*Math.cos(cut)+1)),score:cut*3+sl/4+pl/4,
    slack:p.r*.8/pl*2*R*Math.cos(cut)/Math.max(sl,.2),open:Math.abs(gx)<=HALF_W-R&&Math.abs(gy)<=HALF_H-R&&(p.corner||Math.abs(px)<Math.abs(py)*1.4)});
  }}
 return shots;
}
// The practice bot's kick: the easiest pot on the table, or a firm kick at the nearest ball. The check clears whole
// racks with it to set the live server's fastest believable time.
export function lineUp(g,ok=()=>true){
 const cue=g.balls[0];let best=null;for(const s of potShots(g,ok))if(!best||s.score<best.score)best=s;
 if(best)return best;
 const near=nearest(g,ok);return {ball:near.n,angle:Math.atan2(near.y-cue.y,near.x-cue.x),power:.8};
}
const nearest=(g,ok)=>{const c=g.balls[0];return g.balls.filter(b=>b.n&&!b.potted&&ok(b.n)).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];};

// A match of its own to try things in.
const copy=m=>({...m,g:{...m.g,balls:m.g.balls.map(b=>({...b})),potted:[...m.g.potted],events:[],shot:null},groups:[...m.groups],kicks:[...m.kicks],fouls:[...m.fouls]});
// The shot played out on a copy until the balls stop and judged there: the copy, and the judge's verdict.
function playOut(m,s){
 const t=copy(m);kick(t.g,s.angle,s.power);t.inHand=null;
 while(t.g.phase==='roll')step(t.g);
 return {t,r:judge(t)};
}
// The ball a kick would strike first, cushions and all (0 for none). The cue ball rolls alone, by the rules' own steps,
// while this watches for the others: far quicker than moving the whole table.
function firstOff(g,angle,power){
 const others=g.balls.filter(b=>b.n&&!b.potted),c={...g,balls:g.balls.map(b=>({...b,potted:b.potted||b.n>0})),potted:[],events:[]},cue=c.balls[0];
 kick(c,angle,power);
 while(c.phase==='roll'&&!cue.potted){step(c);const hit=others.find(b=>(b.x-cue.x)**2+(b.y-cue.y)**2<4*R*R);if(hit)return hit.n;}
 return 0;
}
// How likely a hand that strays by `stray` is to keep inside `slack`, 0-1.
const chance=(slack,stray)=>stray?1-Math.exp(-((slack/stray)**1.3)*.8):1;

export function createBot(level='normal',seed=Date.now()){
 const L=typeof level==='string'?LEVELS[level]:level;if(!L)throw Error('Paw Pool has no such level: '+level);
 const random=seeded(seed),wobble=()=>(random()+random()+random()-1.5)*2;
 const pots=(g,ok)=>potShots(g,ok,L.cut).filter(s=>s.open);
 const easiest=(g,ok)=>pots(g,ok).reduce((best,s)=>Math.max(best,chance(s.slack,L.aim)),0);

 // The shots it could play with ball in hand, each with its spot for the cue ball, tried with the rules' own place():
 // straight behind a ball it can pot, close enough to be sure of it, and from a spread of spots over the table. If
 // nothing can be potted from any of them, the first with a clear line to a ball it may strike.
 function spots(t){
  const g=t.g,cue=g.balls[0],ok=n=>legal(t,n),found=[],was={x:cue.x,y:cue.y};let clear=null;
  const go=(x,y)=>place(t,x,y)&&Math.abs(cue.x-x)<1e-9&&Math.abs(cue.y-y)<1e-9;
  const here=s=>({...s,cue:{x:cue.x,y:cue.y}}),keep=allowed=>{found.push(...pots(g,allowed).map(here));};
  for(const b of g.balls){if(!b.n||b.potted||!ok(b.n))continue;
   for(const p of POCKETS){const l=Math.hypot(p.x-b.x,p.y-b.y);for(const d of [1.1,1.6,2.2])if(go(b.x-(p.x-b.x)/l*d,b.y-(p.y-b.y)/l*d))keep(n=>n===b.n);}}
  for(const x of t.inHand==='kitchen'?[HEAD.x,HEAD.x-1.2,HEAD.x-2.4]:[-6,-4,-2,0,2,4,6])for(const y of [-3,-1.5,0,1.5,3])if(go(x,y)){keep(ok);if(!found.length&&!clear?.length)clear=direct(t).map(here);}
  cue.x=was.x;cue.y=was.y;return found.length?found:clear||[];
 }
 // Nothing to pot: strike a ball it may strike, as full as it can, hard enough to send something to a cushion.
 function direct(t){
  const g=t.g,cue=g.balls[0],ok=n=>legal(t,n),shots=[];
  for(const b of g.balls){if(!b.n||b.potted||!ok(b.n))continue;
   const to=Math.atan2(b.y-cue.y,b.x-cue.x),wide=Math.asin(Math.min(1,2*R/Math.hypot(b.x-cue.x,b.y-cue.y)));
   for(const k of [0,-.4,.4,-.8,.8]){const angle=to+wide*k,a=aim(g,angle);if(a.ball&&ok(a.ball.n))shots.push({ball:a.ball.n,angle,power:.7,slack:wide*(1-Math.abs(k)),full:a.cut});}}
  return shots.sort((a,b)=>a.full-b.full||b.slack-a.slack);
 }
 // The same, and with no straight line to one, a way off the cushions, found by trying kicks round the table.
 function plain(t){
  const shots=direct(t);if(shots.length)return shots;
  const g=t.g,cue=g.balls[0],ok=n=>legal(t,n),from=random()*Math.PI*2;
  for(let i=0;i<120;i++){
   const angle=from+i*2.39996;if(aim(g,angle).ball)continue;
   const n=firstOff(g,angle,.75);if(n&&ok(n))return [{ball:n,angle,power:.75,slack:.02}];
  }
  const b=nearest(g,ok);return [{ball:b.n,angle:Math.atan2(b.y-cue.y,b.x-cue.x),power:.8,slack:0,snookered:true}];
 }
 // What a shot is worth once played out: a win, a loss, a foul, another kick with something easy left, or what the other
 // player is left with. A shot it may well miss is worth less.
 function worth(t,s){
  const {t:after,r}=playOut(t,s);
  if(r.win!==null)return r.win===t.turn?9:-9;
  if(r.foul)return -2;
  const next=easiest(after.g,n=>legal(after,n));
  return r.keep?chance(s.slack,L.aim)*(1+next):-next;
 }
 // The turn: {cue: where to put the cue ball with ball in hand (null leaves it), angle, power, think, ball: the ball it
 // means to strike first, snookered: true when it found no fair kick at all}.
 function choose(m){
  const t=copy(m),cue=t.g.balls[0],think=L.think[0]+(L.think[1]-L.think[0])*random();let s;
  if(!t.broken){
   // The break: hard, from somewhere behind the head string, at the front of the rack.
   if(t.inHand)place(t,HEAD.x,(random()-.5)*2.4);
   s={cue:{x:cue.x,y:cue.y},angle:Math.atan2(FOOT.y-cue.y,FOOT.x-cue.x)+wobble()*L.aim*.5,power:.92+random()*.08,ball:1};
  }else{
   let shots=t.inHand?spots(t):[];if(!shots.length)shots=pots(t.g,n=>legal(t,n));
   if(shots.length)shots.sort((a,b)=>b.slack-a.slack);else shots=plain(t);
   s=shots[0];
   if(L.ahead){
    // Play the best few out, each also a little softer, and take the one that ends best. If every one of them ends in a
    // foul or gives the game away, try the plain shots as well.
    let best=-Infinity;const lie={x:cue.x,y:cue.y},weigh=list=>{for(const q of list){Object.assign(cue,q.cue||lie);const w=worth(t,q);if(w>best){best=w;s=q;}}};
    weigh(shots.slice(0,L.ahead).flatMap(q=>[q,{...q,power:q.power*.7}]));
    if(best<=-2){Object.assign(cue,lie);weigh(plain(t).slice(0,L.ahead*2).flatMap(q=>[q,{...q,power:.95}]));}
   }
   s={...s,angle:s.angle+wobble()*L.aim,power:s.power*(1+wobble()*L.power)};
  }
  return {cue:m.inHand&&s.cue||null,angle:s.angle,power:Math.max(.1,Math.min(1,s.power)),think,ball:s.ball,snookered:!!s.snookered};
 }
 return {choose};
}
