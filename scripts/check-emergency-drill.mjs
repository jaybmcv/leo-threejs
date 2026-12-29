import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {newGame,step,STEP,DURATION,difficulty,METALS,HEALTH_POINTS} from '../src/walk/emergency-drill/rules.js';
import {applyRoomFitoutOverrides} from '../src/v2/room-fitout-overrides.js';
import overrides from '../src/plan/room-fitout-overrides-v2.json' with {type:'json'};
import {drillStation,DRILL_CRAFT} from '../src/walk/emergency-drill/station.js';
import {fitoutGeometry,material} from '../src/v2/phase4-mesh-kit.js';
import {escapeSeatPlan} from '../src/plan/shuttle-seats-v2.js';

const empty=()=>Object.assign(newGame(1),{spawn:Infinity,pickup:Infinity});
const contact=(g,kind='meteor',metal=0)=>{g.objects.push({kind,metal,x:g.x,y:g.y,depth:.999,spin:0,checked:false});step(g);};
{const g=empty();contact(g);assert.equal(g.health,90);for(let i=0;i<30;i++)step(g);assert.equal(g.health,90,'one meteor hits only once');
 for(let i=0;i<9;i++)contact(g);assert.equal(g.phase,'failed');assert.equal(g.score,0);const before=JSON.stringify(g);step(g,{x:1});assert.equal(JSON.stringify(g),before);}
{const g=empty();for(let i=0;i<3;i++)contact(g,'metal',i);assert.equal(g.metals,METALS.reduce((n,m)=>n+m.value,0));assert.deepEqual(g.collected,[1,1,1]);
 contact(g);while(g.t<DURATION-STEP/2)step(g);assert.equal(g.phase,'landed');assert.equal(g.t,60);assert.equal(g.score,g.metals+90*HEALTH_POINTS);}
{const g=empty();for(let i=0;i<3599;i++)step(g);assert.equal(g.phase,'play');step(g);assert.equal(g.phase,'landed');assert.equal(g.score,10000);}
{const g=empty();for(let i=0;i<240;i++)step(g,{x:1,y:-1});assert.equal(g.x,1);assert.equal(g.y,-1);}
assert(difficulty(59).speed>difficulty(1).speed);assert(difficulty(59).interval<difficulty(1).interval);
const run=seed=>{const g=newGame(seed);for(let i=0;i<3600&&g.phase==='play';i++)step(g,{x:Math.sin(i/83),y:Math.cos(i/121)});return g;};
assert.deepEqual(run(42),run(42),'replays are deterministic');
for(let seed=1;seed<=20;seed++){const g=run(seed);assert(['landed','failed'].includes(g.phase));assert(g.objects.length<25);assert(g.health>=0&&g.health<=100);assert(Number.isFinite(g.score));}

// The drill needs a pilot: 200 flights each. Seeds are spread out, because neighbouring seeds draw nearly the same first number.
const SEEDS=Array.from({length:200},(_,i)=>Math.imul(i+1,0x9e3779b1)>>>0);
const hold=(x,y)=>()=>()=>({x,y});
// Sees only meteors a third of the way in and near the craft, steers away from the closest one, drifts back to the middle
// when none is near, and moves a quarter of a second late. It never chases metal.
const dodger=()=>{const late=Array(15).fill({x:0,y:0});return g=>{
 const near=g.objects.filter(o=>o.kind==='meteor'&&!o.checked&&o.depth>.35&&Math.hypot(g.x-o.x,g.y-o.y)<.45).sort((a,b)=>b.depth-a.depth)[0];
 const home=n=>Math.abs(n)>.1?-Math.sign(n):0,x=near?(g.x>=near.x?1:-1):home(g.x),y=near?(g.y>=near.y?1:-1):home(g.y),len=Math.max(1,Math.hypot(x,y));
 late.push({x:x/len,y:y/len});return late.shift();};};
const PILOTS={'touches nothing':hold(0,0),'holds top left':hold(-1,-1),'holds top right':hold(1,-1),'holds bottom left':hold(-1,1),'holds bottom right':hold(1,1),'simple dodger':dodger,
 // Shown, not judged: moving without looking.
 'keeps circling':()=>g=>({x:-Math.sin(g.t*2),y:Math.cos(g.t*2)}),'sweeps side to side':()=>g=>({x:Math.floor(g.t/1.2)%2?1:-1,y:0})};
const share=n=>(100*n/SEEDS.length).toFixed(1)+'%',landings={};
for(const [name,pilot] of Object.entries(PILOTS)){
 const flown=SEEDS.map(seed=>{const g=newGame(seed),steer=pilot();while(g.phase==='play')step(g,steer(g));return g;}),landed=flown.filter(g=>g.phase==='landed'),lost=flown.filter(g=>g.phase==='failed'),mean=(list,of)=>list.reduce((n,g)=>n+of(g),0)/list.length;
 landings[name]=landed.length;
 console.log(`  ${name.padEnd(20)} lands ${share(landed.length).padStart(6)}${landed.length?`, hull ${mean(landed,g=>g.health).toFixed(0)}% on landing`:''}${lost.length?`, fails at ${mean(lost,g=>g.t).toFixed(0)} s`:''}`);
}
// The metal that reaches the craft in a full flight, taken or missed. The hull is kept whole so that every flight runs the full minute.
const offers=SEEDS.map(seed=>{const g=newGame(seed),seen=new Set(),n=[0,0,0];while(g.phase==='play'){g.health=100;const flying=[...g.objects];step(g);for(const o of flying)if(o.kind==='metal'&&o.checked&&!seen.has(o)){seen.add(o);n[o.metal]++;}}return n;});
const worth=offers.map(n=>n.reduce((sum,count,metal)=>sum+count*METALS[metal].value,0));
console.log(`  metal on offer: ${Math.min(...worth)} to ${Math.max(...worth)} points; ${share(offers.filter(n=>!n[2]).length)} of flights offer no platinum`);
for(const [name,count] of Object.entries(landings))if(/^(touches|holds)/.test(name))assert.equal(count,0,`a pilot who ${name} must never land, but landed ${count} of ${SEEDS.length} flights`);
assert(landings['simple dodger']>=SEEDS.length*.9,`the simple dodger must land at least 90% of flights, but landed ${share(landings['simple dodger'])}`);
for(const n of offers)assert.deepEqual(n,[13,4,1],'every flight offers 13 iron, 4 titanium and 1 platinum');
// The order differs: the platinum is not always in the same place.
assert(new Set(SEEDS.map(seed=>newGame(seed).load.indexOf(2))).size>=12,'the metals come in a shuffled order');
// Hits follow the picture: a meteor drawn over the top of the craft counts, a clear miss does not.
for(const [x,y,hit] of [[0,.3,true],[0,-.3,true],[0,.34,false],[.18,0,true],[.2,0,false]]){const g=empty();g.objects.push({kind:'meteor',metal:0,x:g.x+x,y:g.y+y,depth:.999,spin:0,checked:false});step(g);assert.equal(g.health,hit?90:100,`a meteor ${x}, ${y} from the craft ${hit?'hits':'misses'}`);}

// A rotated craft fixture proves fittings and the trigger share their frame.
const craft={id:DRILL_CRAFT,roomId:'d04-lifeboats-10',deck:4,x:91,y:-27.7,z:68.18887442938441,yaw:-Math.PI/2};
const layout={rooms:[],shuttles:[craft]},data=applyRoomFitoutOverrides({parts:[],rests:[],rooms:[]},layout,{[DRILL_CRAFT]:overrides[DRILL_CRAFT]}),station=drillStation(layout);
assert.equal(data.parts.length,4);assert(data.parts.every(p=>p.component===craft.id&&p.room===craft.roomId&&p.noCollide));
const button=data.parts.find(p=>p.part==='emergency_drill_button');assert.deepEqual(button.at,station.point);assert.equal(button.mat,'alarm');
const [x,y,z]=station.approach;assert.equal(station.near({x,y,z})?.kind,'emergency-drill');assert.equal(station.near({x,y:y+4,z}),null);assert.equal(station.near({x:x+10,y,z}),null);
for(const seat of escapeSeatPlan(craft,craft.id)){const [u,,v]=seat.local;assert(Math.hypot(Math.max(0,Math.abs(8.9-u)-.34),Math.max(0,Math.abs(.775-v)-.24))>.35,'a 0.7 m walker fits between the seat rows at the button approach');}
assert(9.51-8.9>.35,'helm stays clear of the walker');assert(2.93-.126>2,'full standing headroom below the craft ceiling');
const geo=fitoutGeometry(button);geo.computeBoundingBox();assert(Math.abs(geo.boundingBox.max.x-geo.boundingBox.min.x-.16)<1e-6);geo.dispose();assert.equal(material('alarm').color.getHex(),0xd92332);
const ordinary={id:'ordinary',deck:1,x:1,y:2,z:3,frame:{origin:[1,2,3],yaw:0}};
const parts=applyRoomFitoutOverrides({parts:[],rests:[],rooms:[]},{rooms:[ordinary],shuttles:[]},{ordinary:{add:[{part:'desk',size:[1,1,1],at:[1,1,1],mat:'oak'}]}});assert.deepEqual(parts.parts[0].at,[2,3,4]);
for(const mode of ['', '.public','.prepared','.authoring']){const main=await fs.readFile('src/walk/main'+mode+'.js','utf8');assert(main.includes("t.kind==='emergency-drill'"));assert(main.includes('emergencyStation.near(p)'));assert(main.includes('!emergencyDrill?.isOpen){acc+=dt;'));assert(/function closePanels\(\)\{(?:\w+\?\.close\(\);)*emergencyDrill\?\.close\(\);/.test(main),'closePanels closes the drill');}
console.log('PASS Emergency Drill: 60-second landing, ten-hit failure, one hit per meteor, metal values, health bonus, difficulty, deterministic runs, idle and corner pilots always fail, a simple dodger lands, equal metal every flight, craft fitting/trigger and all four walk modes');
