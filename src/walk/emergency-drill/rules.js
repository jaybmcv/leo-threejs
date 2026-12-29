// A solo practice flight. Metals are points; a safe hull earns most of the score.
export const STEP=1/60,DURATION=60,HEALTH_POINTS=100;
export const METALS=[{name:'Iron',value:25,color:'#a9c4d6'},{name:'Titanium',value:150,color:'#72ffe1'},{name:'Platinum',value:500,color:'#e4a5ff'}];
// This share of meteors flies to where the craft is as they appear, give or take AIM_SPREAD: holding still gets hit.
const AIMED=.35,AIM_SPREAD=.12;
// How many of each metal a flight offers, in METALS order: 1,425 points, the same every flight. Only the order is dealt.
const LOAD=[13,4,1];
const clamp=n=>Math.max(-1,Math.min(1,n));
export function newGame(seed=1){
 const g={phase:'play',t:0,x:0,y:.35,health:100,metals:0,score:0,collected:[0,0,0],objects:[],spawn:.5,pickup:2,rng:seed>>>0,flash:0,load:LOAD.flatMap((n,metal)=>Array(n).fill(metal))};
 for(let i=g.load.length-1;i>0;i--){const j=Math.floor(random(g)*(i+1));[g.load[i],g.load[j]]=[g.load[j],g.load[i]];}
 return g;
}
function random(g){g.rng=(Math.imul(g.rng,1664525)+1013904223)>>>0;return g.rng/4294967296;}
export const difficulty=t=>({speed:.28+.44*Math.min(1,t/DURATION),interval:.95-.65*Math.min(1,t/DURATION)});
export function step(g,input={}){
 if(g.phase!=='play')return;
 g.x=clamp(g.x+clamp(input.x||0)*STEP*1.6);g.y=clamp(g.y+clamp(input.y||0)*STEP*1.6);
 g.t=Math.min(DURATION,g.t+STEP);g.flash=Math.max(0,g.flash-STEP);
 const d=difficulty(g.t);
 const spawn=(kind,metal=0)=>g.objects.push({kind,metal,x:random(g)*1.9-.95,y:random(g)*1.9-.95,depth:0,spin:random(g)*Math.PI*2,checked:false});
 g.spawn-=STEP;if(g.spawn<=0){spawn('meteor');g.spawn+=d.interval;
  if(random(g)<AIMED){const o=g.objects.at(-1);o.x=clamp(g.x+(random(g)*2-1)*AIM_SPREAD);o.y=clamp(g.y+(random(g)*2-1)*AIM_SPREAD);}}
 // The last of the load appears at 56.4 s. One more would appear at 59.6 s, too late to reach the craft.
 g.pickup-=STEP;if(g.pickup<=0&&g.load.length){spawn('metal',g.load.pop());g.pickup+=3.2;}
 for(const o of g.objects){o.depth+=STEP*d.speed;
  if(!o.checked&&o.depth>=1){o.checked=true;
   // A meteor's hit area reaches further up and down than a metal's, closer to the drawn shapes touching.
   if(Math.hypot((g.x-o.x)*1.25,(g.y-o.y)*(o.kind==='meteor'?.75:1))<(o.kind==='meteor'?.24:.25)){
    if(o.kind==='meteor'){g.health=Math.max(0,g.health-10);g.flash=.22;}else{g.metals+=METALS[o.metal].value;g.collected[o.metal]++;}o.hit=true;
   }
  }
 }
 g.objects=g.objects.filter(o=>o.depth<1.22&&!o.hit);
 if(g.health===0){g.phase='failed';g.score=0;}
 else if(g.t>=DURATION-1e-8){g.t=DURATION;g.phase='landed';g.score=g.metals+g.health*HEALTH_POINTS;}
}
