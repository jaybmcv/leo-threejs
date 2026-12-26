import {fonts,paint} from '../album.js';
import {studioCases} from './studio-light.js';

// Look down the bank behind the belts. The equipment has a home at
// eye height, and the lip of the drawer lines up with the existing
// split at 1.30 m. The visible graphics stand 604 mm from the case
// centre on G6. The new rim clears their front faces by 8 mm.
const contents=['WEIGHTS','BANDS','ROPES','MATS','ROLLERS','RINGS','BLOCKS','STRAPS'];
export function kitPresses(shop){
 const stamp=drawLabels(shop.sheet);
 studioCases.forEach((x,i)=>{
  const front=shop.upright(x,-15,0,1);
  const {rect,polygon}=front;
  // 550 mm face. The steel strip and the vents in the old finish
  // stand 7 mm proud. One continuous seal wraps their two returns.
  rect('ink',-1.093,.029,1.093,2.597,.572);
  rect('sky',-1.062,.121,1.062,2.565,.574);
  rect('paper',-1.044,1.315,1.034,2.559,.576);
  rect('porcelain',-1.044,.172,1.034,1.271,.576);
  rect('ocean',-.988,.026,.986,.133,.575);
  rect('ink',-.946,.094,.938,.119,.578);
  rect('flight',-.973,.14,.978,.165,.577);
  // Folded handles. The light catches the upper lip of each one.
  for(const y of [1.073,1.386]){
   rect('ink',-.558,y,.554,y+.139,.579);
   rect('sky',-.528,y+.02,.531,y+.121,.581);
   rect('key',-.516,y+.025,.52,y+.09,.583);
   rect('paper',-.474,y+.084,.48,y+.116,.584);
  }
  rect('ink',-1.015,1.275,1.015,1.332,.592);
  rect('sky',-.987,1.307,.984,1.326,.594);
  for(const at of [-.934,.934]){
   for(const y of [.235,2.471]){
    rect('ocean',at-.024,y-.024,at+.024,y+.024,.580);
    rect('flight',at-.013,y-.007,at+.014,y+.006,.582);
   }
  }
  // A removable filter, with a rail to lift it out at one end.
  rect('ocean',-.916,.324,-.066,.812,.581);
  rect('flight',-.896,.343,-.087,.791,.583);
  for(let j=0;j<5;j++){
   const y=.383+j*.081;
   rect('ink',-.843,y,-.226,y+.045,.585);
   rect('paper',-.841,y+.045,-.227,y+.059,.586);
  }
  rect('ink',-.188,.384,-.132,.741,.585);
  rect('sky',-.169,.442,-.146,.722,.587);
  // The dark cheek turns over a narrow reveal at the right.
  const panel=(tone,l,b,r,t,z)=>{
   const face=[[l,b],[r-.149,b],[r,b+.149],[r,t],[l+.082,t],[l,t-.082]];
   polygon(tone,face.map(([u,v])=>[u,v,z]));
   if(tone==='ink')face.forEach(([x,y],k)=>{
    const [s,t]=face[(k+1)%face.length];
    polygon(k===3?'flight':'ink',[[x,y,.576],[s,t,.576],[s,t,z],[x,y,z]]);
   });
  };
  panel('ink',-.92,1.832,.917,2.428,.612);
  panel('ocean',-.895,1.858,.889,2.402,.614);
  stamp(front,i);
  rect('ink',.386,1.924,.81,2.348,.616);
  tool(front,i,.593,2.136,.386,.618);
  // A small three-window indicator under the drawer.
  for(let j=0;j<3;j++){
   const a=.49+j*.107;
   rect('ink',a,.678,a+.078,.753,.581);
   rect(j===i%3?'mint':'sky',a+.01,.689,a+.068,.742,.583);
  }
  for(const side of [-1,1]){
   const edge=shop.upright(x,-15,side,0);
   edge.rect('ink',-.546,.024,.546,2.592,1.101);
   edge.rect(side<0?'flight':'sky',-.505,.147,.51,2.56,1.103);
   edge.rect('ink',-.27,1.75,.27,2.295,1.105);
   tool(edge,i,0,2.022,.491,1.107);
   edge.rect('ocean',-.506,1.295,.49,1.324,1.105);
  }
 });
}

// Print the eighteen letters once in the same 512 by 128 layer.
// Even the 256 px mobile copy gives each letter up to 26 by 29
// texels. Leave padding for the downsample and the first two mips.
function drawLabels(sheet){
 const alphabet=[...new Set(contents.join(''))];
 const metrics=new Map();
 const pick=sheet(g=>{
  g.fillStyle=paint.ocean;g.fillRect(0,0,512,128);
  g.font='900 56px '+fonts.title+',sans-serif';
  g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle=paint.paper;
  alphabet.forEach((letter,i)=>{
   const u=4+i%9*56,v=i<9?0:64,w=Math.min(48,Math.ceil(g.measureText(letter).width));
   g.fillText(letter,u+28,v+52,48);
   metrics.set(letter,{x:u+28-w*.5,y:v+3,w});
  });
 });
 return (face,i)=>{
  const run=[...contents[i]].map(s=>metrics.get(s));
  const width=run.reduce((sum,l)=>sum+l.w,0);
  const scale=Math.min(1.18/width,.00625);
  const h=Math.min(.367,scale*74);
  let start=-.24-scale*width*.5;
  for(const letter of run){
   const end=start+letter.w*scale;
   face.rect(pick(letter.x,letter.y,letter.w,58),start,2.136-h*.5,end,2.136+h*.5,.617);
   start=end;
  }
 };
}

// Three prints of a tool share one little cutting path. With the
// visitor standing against the side the eye is only 40 cm away.
function tool(face,i,x,y,w,d){
 const {polygon}=face;
 const scale=w/36;
 function shape(tone,points){
  polygon(tone,points.map(([a,b])=>[x+scale*a,y+scale*b,d]));
 }
 function bar(a,b,s,t,tone='mint'){
  shape(tone,[[a,b],[s,b],[s,t],[a,t]]);
 }
 function loop(a,b,u,v,start=0,end=Math.PI*2,n=18){
  const arc=(at,h)=>[a+(u-h)*Math.cos(at),b+(v-h)*Math.sin(at)];
  let last=start;
  for(let j=1;j<=n;j++){
   const t=start+(end-start)*j/n;
   shape('mint',[arc(last,0),arc(t,0),arc(t,3.7),arc(last,3.7)]);
   last=t;
  }
 }
 if(i===0){
  bar(-14,-2,14,2);
  for(const s of [-1,1]){
   bar(s*9-2,-9,s*9+2,9);
   bar(s*14-1.5,-5,s*14+1.5,5);
  }
 }else if(i===1){
  loop(0,0,11,16);
  bar(-9,2,9,5);bar(-9,-5,9,-2);
 }else if(i===2){
  loop(0,-4,14,17,0,Math.PI,14);
  for(const s of [-1,1])bar(s*12-2.6,-13,s*12+2.6,-4,'paper');
 }else if(i===3){
  loop(-6,0,9,9);
  bar(-6,5.3,15,9);bar(-6,-9,9,-5.3);
  shape('mint',[[5,-9],[9,-9],[15,9],[11,9]]);
 }else if(i===4){
  loop(-8,0,7,11);
  bar(-8,-11,9,-7.3);bar(-8,7.3,9,11);bar(9,-9,13,9);
 }else if(i===5){
  for(const s of [-1,1]){
   loop(s*8,-5,7,7,0,Math.PI*2,14);
   bar(s*8-1.5,1,s*8+1.5,13);
  }
 }else if(i===6){
  bar(-14,-11,-10,11);bar(10,-11,14,11);
  for(const y of [-9,0,9])bar(-10,y-2,10,y+2);
 }else{
  for(const s of [-1,1]){
   const a=s*8;
   bar(a-6,-13,a-3,13);bar(a+3,-13,a+6,13);
   for(const y of [-11,11,-4])bar(a-3,y-1.5,a+3,y+1.5);
  }
 }
}
