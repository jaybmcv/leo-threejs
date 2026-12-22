// The rules of MCT Repairs, in plain Node: the parts, the jobs and their fault reports, the pile, scoring and where the
// drop boxes sit. scripts/check-mct-repair.mjs plays the same game in Chrome.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {PARTS,PUZZLES,JUNK,JUNK_NAMES} from '../src/walk/mct-repair/catalog.js';
import {VIEWS,newRepair,required,workbench,scatterPile,pileMetrics,pilePosition,pileDrop,floatingPosition,pushPileMotion,stepPileMotion,install,nextRound,formatTime} from '../src/walk/mct-repair/rules.js';
import {partArt,cartArt,PART_SPOTS} from '../src/walk/mct-repair/art.js';
import {assemblyLayout} from '../src/walk/mct-repair/layout.js';

const requestedNames=[
 '48V Battery Pack','Wiring Harness','Solenoid Relay','Vacuum Pump','Electric Drive Motor','Rear Axle Assembly','Steering Wheel','Brake Rotor & Caliper','ECU Controller',
 'Wheel & Hub','Safety Roll Cage','Steering & Dash','Modular Seat','Front Bumper','Rear Step & Lights','Side Skirt','Hood Deflector','Fender & Guard'
];
const repairNames=[
 'Bed Anchor Ring','Air Intake Snorkel','Electric Winch','Skid Plate Guard','Warning Triangle','Cargo Barrier Wall','Leaf Spring Assembly','Tailgate Hinge Latch','Auxiliary 12V Battery',
 'Fluid Reservoir','Air Compressor','Heavy Fluid Filter','Radiator Core','Pneumatic Valves','Reinforced Hose','Master Cylinder','Moisture Trap Filter','Spring Latch Mechanism',
 'Coilover Shock','Steering Rack','HV Fuse and Relay Box','Cooling Fan Shroud','Pedal Assembly','Roof Strobe Beacon','Side-View Mirror','Instrument Cluster','Rear Pintle Hitch'
];
const junkNames=[
 'EV Charge Plug','Fire Extinguisher','Hydraulic Floor Jack','Cross Lug Wrench',"Mechanic's Toolbox",'Safety Traffic Cone','Heavy Tow Hook','Diagnostic Scanner','Cargo Ratchet Strap',
 'Cosmic Laser Pointer','Zero-G Tuna Can','Cybernetic Collar','Plasma Yarn Ball','Leo Keycard','Scratched Visor','Holographic Fish Puck','Space-Nip Pouch','Paw-Pad Control Pedal',
 'Zero-G Fish Bowl','Cat-Ear Headphones','Robo-Mouse Decoy','Catnip Hydro-Pod','Scratching Post Core','Space-Milk Carton','Chewed Cargo Box','Feather Teaser Drone','Gravity Kibble Bowl'
];
assert.equal(PARTS.length,45);assert.equal(new Set(PARTS.map(p=>p.id)).size,45);assert.equal(new Set(PARTS.map(p=>p.name)).size,PARTS.length,'No duplicate part names');assert.equal(PUZZLES.length,26);assert.equal(JUNK.length,42);assert.equal(new Set(JUNK).size,JUNK.length);
assert.deepEqual(Object.values(JUNK_NAMES),junkNames,'All 27 junk names are present exactly once');
const namedJunk=Object.keys(JUNK_NAMES),oldArt=new Set(JUNK.filter(id=>!namedJunk.includes(id)).map(partArt));
assert.equal(new Set(namedJunk.map(partArt)).size,27,'Every named junk item has its own icon');
for(const id of namedJunk){
 assert(JUNK.includes(id));assert(!PARTS.some(p=>p.id===id||p.name===JUNK_NAMES[id]),'Junk stays outside the repair parts catalog');
 const art=partArt(id);assert(art.startsWith('<svg'));assert(!oldArt.has(art),'Named junk must not fall back to generic debris art');
 for(const p of PARTS)assert.notEqual(art,partArt(p.id),'Junk and replacement parts have distinct icons');
 for(const puzzle of PUZZLES){
  assert(!puzzle.parts.includes(id),'Junk is never on a Required Parts list');
  const g=newRepair(()=>0);g.rounds=[puzzle,puzzle,puzzle];
  for(const view of VIEWS){g.view=view;assert.equal(install(g,id),false,'Junk cannot be installed in any view');}
  assert.equal(g.score,0);assert.equal(g.placed.size,0);assert.equal(g.phase,'play');
 }
}
// Sampling reaches the whole catalog while retaining the existing bench size and required parts.
let seed=406;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},seen=new Set(),samples=new Set();
for(let i=0;i<32;i++){
 const g=newRepair(random);
 for(let round=0;round<3;round++){
  g.current=round;const pile=workbench(g,1280,664,random),junk=pile.filter(id=>JUNK.includes(id));
  assert.equal(junk.length,28+round*4);assert.equal(new Set(junk).size,junk.length,'Sample without repeats when the catalog fits');
  assert.equal(pile.length,[40,48,56][round]);for(const id of g.rounds[round].parts)assert.equal(pile.filter(p=>p===id).length,1);
  assert(junk.some(id=>namedJunk.includes(id)),'New junk appears in every round');
  junk.forEach(id=>seen.add(id));samples.add(junk.slice().sort().join(','));
 }
}
assert.equal(seen.size,JUNK.length,'Every junk item can appear');assert(samples.size>1,'Rounds sample different junk');
for(const name of repairNames)assert.equal(PARTS.filter(p=>p.name===name).length,1,`${name} appears exactly once`);
for(const name of requestedNames)assert.equal(PARTS.filter(p=>p.name===name).length,1,`${name} appears exactly once`);
assert.equal(new Set(PARTS.map(p=>partArt(p.id))).size,PARTS.length,'Every repair part has a distinct icon');
for(const name of repairNames){const p=PARTS.find(p=>p.name===name);for(const junk of JUNK)assert.notEqual(partArt(p.id),partArt(junk),`${name} must not use generic debris art`);}
for(const name of requestedNames){const p=PARTS.find(p=>p.name===name);for(const junk of JUNK)assert.notEqual(partArt(p.id),partArt(junk),`${name} must not use generic debris art`);}
for(const name of requestedNames){const p=PARTS.find(p=>p.name===name);assert(PUZZLES.some(q=>q.parts.includes(p.id)),`${name} can be required in a repair task`);}
assert.deepEqual([4,8,12].map(n=>PUZZLES.filter(p=>p.count===n).length),[12,8,6]);
for(const [round,count] of [4,8,12].entries()){
 const choices=PUZZLES.filter(p=>p.count===count);
 for(const name of repairNames){const p=PARTS.find(p=>p.name===name);assert(choices.some(q=>q.parts.includes(p.id)),`${name} can be required in round ${round+1}`);}
 for(const [i,puzzle] of choices.entries())assert.equal(newRepair(()=>(i+.5)/choices.length).rounds[round],puzzle,'Every task can be selected');
}
assert.equal(formatTime(125),'2:05');
for(const p of PARTS){
 assert(VIEWS.includes(p.view));assert(partArt(p.id).includes('<svg'));
 const spot=PART_SPOTS[p.view][p.id];assert.equal(spot?.length,2,'Every replacement part has an assembly location');assert(spot.every(n=>Number.isFinite(n)&&n>0&&n<100),'Assembly location is inside the view');
 const g=newRepair(()=>0);g.rounds[0]={parts:[p.id],count:1};g.view=p.view;assert(install(g,p.id),`${p.name} installs in its mounting view`);
}
for(const view of VIEWS){const art=cartArt(view);assert(art.includes('#e8782c'));assert(art.includes('#19c4b6'));assert(art.includes('#1c2023'));}
// ---- the jobs and their fault reports ----
// Each part's hint words, the first from its own name. A fault report hints at a part when one of them stands in it as
// whole words, in capitals or not. A hint word has to fit one part only: "battery", "relay", "wheel", "steering", "latch"
// and "filter" are each in the names of two or more parts, so alone they hint at none.
const HINTS={
 wheel:['hub'],cage:['cage'],steer:['dash'],seat:['seat'],bumper:['bumper'],lights:['lights','taillights','rear lighting'],skirt:['skirt'],hood:['hood'],fender:['fender'],
 battery:['48V'],harness:['harness'],relay:['solenoid'],pump:['pump'],motor:['drive motor'],axle:['axle'],swheel:['steering wheel'],brake:['brake','brakes','braking'],ecu:['ECU'],
 coilover:['coilover'],steerrack:['steering rack'],fusebox:['fuse'],fan:['fan'],pedals:['pedal','pedals'],strobe:['beacon'],mirror:['mirror'],cluster:['cluster'],hitch:['hitch'],
 reservoir:['reservoir'],compressor:['compressor'],fluidfilter:['fluid filter'],radiator:['radiator'],valves:['valves'],hose:['hose'],mastercyl:['master cylinder'],moisture:['moisture'],latch:['spring latch'],
 anchor:['anchor'],snorkel:['snorkel'],winch:['winch'],skidplate:['skid plate'],triangle:['triangle'],barrier:['barrier'],leafspring:['leaf spring'],tailgate:['tailgate'],auxbattery:['auxiliary','aux','12V']
};
const says=(text,words)=>new RegExp(`\\b${words}\\b`,'i').test(text);
assert.deepEqual(Object.keys(HINTS).sort(),PARTS.map(p=>p.id).sort(),'Every part has hint words');
for(const p of PARTS){
 assert(says(p.name,HINTS[p.id][0]),`${p.name}: its first hint word is from its name`);
 for(const words of HINTS[p.id])for(const q of PARTS)if(q!==p)assert(![q.name,...HINTS[q.id]].some(text=>says(text,words)),`"${words}" hints at ${p.name}, but fits ${q.name} too`);
}
// The report takes room above the cart and the bench, and above the parts list in the smallest window, so a longer one
// pushes them down. These are the longest reports check-mct-repair.mjs had passed at its six window sizes by 2026-12-15;
// run it before raising one.
const LONGEST={4:116,8:201,12:154};
const problems=[];
for(const job of PUZZLES){
 const parts=job.parts.map(id=>PARTS.find(p=>p.id===id)),names=list=>list.map(p=>p.name).join(', '),bad=text=>problems.push(`${job.name} (${job.count} parts): ${text}`);
 if(!parts.every(Boolean)){bad('needs a part that is not in the catalogue');continue;}
 if(new Set(job.parts).size!==job.count||job.parts.length!==job.count)bad(`lists ${job.parts.length} parts, not ${job.count} different ones`);
 const hinted=PARTS.filter(p=>HINTS[p.id].some(words=>says(job.diag,words)));
 const left=parts.filter(p=>!hinted.includes(p)),extra=hinted.filter(p=>!parts.includes(p)),views=new Set(parts.map(p=>p.view));
 if(left.length)bad('its fault report leaves out '+names(left));
 if(extra.length)bad('its fault report hints at parts it does not need: '+names(extra));
 if(views.size<2)bad(`every part goes on the ${[...views]} view, so the player never changes view`);
 if(job.diag.length>LONGEST[job.count])bad(`its fault report is ${job.diag.length} characters, over ${LONGEST[job.count]}`);
}
assert(!problems.length,'\n'+problems.join('\n'));
// check-mct-repair.mjs and check-mct-repair-walk.mjs play these two jobs by name and by place in the list.
assert.equal(PUZZLES.find(p=>p.count===4).name,'Basic Drive');assert(PUZZLES.find(p=>p.count===4).parts.includes('wheel'));
const securing=PUZZLES.findLast(p=>p.count===8);assert.equal(securing.name,'Cargo Securing');assert.deepEqual(securing.parts,['anchor','triangle','latch','fusebox','tailgate','hitch','auxbattery','barrier']);
// One seed always deals the same jobs and the same piles.
const deal=seed=>{
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),g=newRepair(random);
 return g.rounds.map((job,round)=>{g.current=round;const ids=workbench(g,1280,664,random);return [job.name,ids,scatterPile(ids.length,random)];});
};
assert.deepEqual(deal(7),deal(7),'One seed deals one game');assert.notDeepEqual(deal(7),deal(8),'Another seed deals another');
console.log('PASS MCT repair jobs: all 26 fault reports hint at every part the job needs and at no other, every job uses at least two views, and a seed deals the same game twice.');
// Every diagnostic task can finish, including late games with no speed bonus.
for(const puzzle of PUZZLES){
 assert.equal(new Set(puzzle.parts).size,puzzle.count);assert(puzzle.diag.length>20);
 const g=newRepair(()=>0);g.rounds=[puzzle,puzzle,puzzle];g.elapsed=95;
 assert.equal(install(g,'bolt'),false);const first=required(g)[0];g.view=VIEWS.find(v=>v!==first.view);assert.equal(install(g,first.id),false);assert.equal(g.score,0);
 const pile=workbench(g,1280,664,()=>.3);assert.equal(pile.length,puzzle.count+8+28);for(const id of puzzle.parts)assert.equal(pile.filter(p=>p===id).length,1);
 for(const p of required(g)){g.view=p.view;assert(install(g,p.id));assert.equal(install(g,p.id),false);}
 assert.equal(g.phase,'clear');assert.equal(g.score,puzzle.count*150);assert(nextRound(g));assert.equal(g.current,1);assert.equal(g.view,'side');assert.equal(g.elapsed,95);assert.equal(g.placed.size,0);
 for(let round=1;round<3;round++){
  for(const p of required(g)){g.view=p.view;assert(install(g,p.id));}
  assert.equal(g.phase,round===2?'complete':'clear');if(round<2)assert(nextRound(g));
 }
 assert.equal(g.score,puzzle.count*150*3);
}
for(const sample of [0,.25,.5,.999999]){
 const g=newRepair(()=>sample);assert.deepEqual(g.rounds.map(p=>p.count),[4,8,12]);assert.equal(nextRound(g),false);
 for(let round=0;round<3;round++){
  assert.equal(g.current,round);g.elapsed=round*50;
  assert.equal(workbench(g,1920,1080,()=>sample).length,[40,48,56][round]);
  assert.equal(workbench(g,3840,2160,()=>sample).length,g.rounds[round].count+8+Math.round((28+round*4)*2.2));
  const wrong=PARTS.find(p=>!g.rounds[round].parts.includes(p.id));g.view=wrong.view;assert.equal(install(g,wrong.id),false);
  for(const p of required(g)){g.view=p.view;assert(install(g,p.id));}
  assert.equal(g.phase,round===2?'complete':'clear');if(round<2)assert(nextRound(g));
 }
 assert.equal(g.score,4*240+8*190+12*150);assert.equal(nextRound(g),false);
}
// Test real rotated bounds after scattering, dropping outside, and resizing.
let pileSeed=401;const pileRandom=()=>((pileSeed=(Math.imul(pileSeed,1664525)+1013904223)>>>0)/4294967296);
for(const round of [0,1,2]){
 const g=newRepair(pileRandom);g.current=round;
 for(const [width,height] of [[260,160],[350,220],[720,160],[1240,250],[1880,660],[3800,1650]]){
  const ids=workbench(g,width,height,pileRandom),points=scatterPile(ids.length,pileRandom),m=pileMetrics(width,height,ids.length);
  assert.equal(points.length,ids.length);for(const p of required(g))assert.equal(ids.filter(id=>id===p.id).length,1,'Every needed part is in the pile');
  assert(new Set(points.map(p=>p.angle)).size>ids.length/2,'Parts have varied angles');
  const bounds=(point,metrics,w,h)=>{
   const p=pilePosition(point,metrics),angle=point.angle*Math.PI/180,half=metrics.size*(Math.abs(Math.cos(angle))+Math.abs(Math.sin(angle)))/2;
   assert(p.x-half>=0&&p.x+half<=w&&p.y-half>=0&&p.y+half<=h,'Every rotated item stays inside the workbench');return p;
  };
  let overlaps=0;
  for(const [i,point] of points.entries()){
   assert(point.x>=0&&point.x<=1&&point.y>=0&&point.y<=1);const p=bounds(point,m,width,height);
   for(const other of points.slice(i+1)){const q=pilePosition(other,m);if(Math.hypot(p.x-q.x,p.y-q.y)<m.size*.6)overlaps++;}
   for(const [x,y] of [[-1000,-1000],[width+1000,height+1000],[p.x,p.y]]){
    const dropped={...pileDrop(x,y,m),angle:point.angle};bounds(dropped,m,width,height);
    bounds(dropped,pileMetrics(260,160,ids.length),260,160);
    if(x===p.x&&y===p.y){assert(Math.abs(dropped.x-point.x)<1e-9);assert(Math.abs(dropped.y-point.y)<1e-9,'An unmoved drop stays put');}
   }
  }
  assert(overlaps>ids.length/3,'The bench has overlapping clumps rather than separated tiles');
  assert(Math.max(...points.map(p=>p.x))-Math.min(...points.map(p=>p.x))>.6,'Scatter covers the bench width');
  assert(Math.max(...points.map(p=>p.y))-Math.min(...points.map(p=>p.y))>.6,'Scatter covers the bench height');
  assert.notDeepEqual(scatterPile(ids.length,pileRandom),points,'A new round gets a fresh scatter');
 }
}
const ui=await fs.readFile('src/walk/mct-repair/game.js','utf8');
assert(!/animation:|grid-template-columns:repeat|createElement\('small'\)/.test(ui),'The pile has no tiles, permanent captions or CSS animations');
assert(ui.includes("b.setAttribute('aria-label',p?.name||JUNK_NAMES[id]||label(id))"),'Every covered item retains its accessible name');
assert(ui.includes("b.addEventListener('focus',()=>{raise(b);itemName();})"),'Keyboard focus uncovers an item');
for(const mode of ['', '.public','.prepared','.authoring']){
 const main=await fs.readFile(`src/walk/main${mode}.js`,'utf8');
 assert(main.includes("import {createMctRepair} from './mct-repair/game.js'"),'Every walk mode uses the same pile');
 for(const s of ["t.kind==='mct-repair'","repairStations.near(p)",'mctRepair.open(t.bay)','mctRepair?.close();','||!!mctRepair?.isOpen||','!mctRepair?.isOpen&&!emergencyDrill?.isOpen){acc+=dt;'])assert(main.includes(s),`${mode}: ${s}`);
}
console.log('PASS MCT repair core: all 18 requested names, distinct icons, valid mounts and playable tasks.');
console.log('PASS MCT repair: 45 repair parts, 27 named junk with unique icons never required or installable, sampled bench counts, all 26 tasks completable, scoring and four walk modes.');
const still={x:0,y:0,vx:0,vy:0,phase:1},center={x:200,y:100},step=1/60,bench=pileMetrics(400,200,40);
let drift=still,reduced=still;
for(let i=0;i<180;i++){
 const next=stepPileMotion(drift,center,bench,step,i*step,false);
 assert(Math.hypot(next.x-drift.x,next.y-drift.y)<.25,'Idle motion is slow enough to click');
 drift=next;reduced=stepPileMotion(reduced,center,bench,step,i*step,true);
}
assert(Math.hypot(drift.x,drift.y)>3,'A resting piece bobs');
assert.deepEqual(reduced,still,'Reduced motion has no idle bob');
const push=(x,y,from=center,to=from)=>pushPileMotion(still,{x,y},from,to,100,180);
const near=push(218,124),far=push(236,148);
assert(near.vx>far.vx&&far.vx>0&&near.vy>far.vy&&far.vy>0,'Push points away and fades with distance');
assert(Math.abs(near.vx/near.vy-18/24)<1e-9,'Push follows the radial direction');
assert.equal(push(99,100),still,'Out-of-range items receive no impulse');
assert(push(120,124,{x:20,y:100},{x:220,y:100}).vy>0,'A fast drag nudges items along its entire path');
let gentle=pushPileMotion(still,center,{x:180,y:100},{x:180,y:100},100,45),peak=0;
for(let i=0;i<180;i++){gentle=stepPileMotion(gentle,center,bench,step,i*step,true);peak=Math.max(peak,gentle.x);}
assert(peak>0&&peak<5&&Math.abs(gentle.vx)<1&&gentle.x<peak,'Reduced motion pushes gently, then settles');
const droppedHome=pilePosition(pileDrop(250,120,bench),bench);
let afterDrop=still;
for(let i=0;i<300;i++){
 afterDrop=stepPileMotion(afterDrop,droppedHome,bench,step,i*step,false);
 assert(Math.hypot(afterDrop.x,afterDrop.y)<17,'A dropped piece bobs near its new spot');
}
for(const round of [0,1,2]){
 const count=[40,48,56][round],points=scatterPile(count,pileRandom);
 const sizes=[[1240,300],[220,84],[340,112]];
 for(const [index,point] of points.entries()){
  let motion={...still,phase:index*2.4};
  for(let i=0;i<1800;i++){
   const [w,h]=sizes[Math.floor(i/600)],m=pileMetrics(w,h,count),home=pilePosition(point,m);
   const before=floatingPosition(home,m,motion);
   if(i%12===0){const pointer={x:before.x+12,y:before.y-16};motion=pushPileMotion(motion,before,pointer,pointer,105,185);}
   motion=stepPileMotion(motion,home,m,step,i*step,false);
   const p=floatingPosition(home,m,motion),half=m.size/Math.SQRT2;
   assert(m.size>=52&&p.x-half>=0&&p.x+half<=w&&p.y-half>=0&&p.y+half<=h,'Pushed pieces remain tappable and inside resized benches');
  }
 }
}
const edgeBench=pileMetrics(120,84,56);
assert.equal(edgeBench.size,52,'A narrow bench favors overlap over smaller targets');
const edge=pilePosition({x:0,y:0},edgeBench);
let returning={...still,vx:-160,vy:-160};
for(let i=0;i<120;i++)returning=stepPileMotion(returning,edge,edgeBench,step,i*step,false);
assert(returning.x>1&&returning.y>0,'Edge pieces turn back toward the bench');
console.log('PASS MCT pile: scattering, drift, push, rotated bounds, reduced motion, persistent drops, resizing and keyboard access.');

// Check each layout without depending on which diagnostic the browser draws.
for(const puzzle of PUZZLES)for(const view of VIEWS)for(const [width,height] of [[768,300],[1920,560],[108,170],[130,133]]){
 const parts=PARTS.filter(p=>puzzle.parts.includes(p.id)&&p.view===view);
 const {slots,size}=assemblyLayout(view,parts,width,height);
 const at=`${puzzle.name}, ${view}, ${width}x${height}`;
 assert.deepEqual(slots.map(p=>p.id).sort(),parts.map(p=>p.id).sort(),at);
 for(const [i,p] of slots.entries()){
  assert(p.x-size/2>=0&&p.x+size/2<=width&&p.y-size/2>=0&&p.y+size/2<=height,`Target ${p.id} leaves panel: ${at}`);
  for(const q of slots.slice(i+1))assert(Math.abs(p.x-q.x)>=size||Math.abs(p.y-q.y)>=size,`Targets ${p.id} and ${q.id} overlap: ${at}`);
 }
}
console.log('PASS MCT assembly bounds: all 26 tasks in all four views.');
