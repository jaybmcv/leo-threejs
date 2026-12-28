import {barBraces,colourLight,leafCast,potCast,rinseCast} from './colour-light.js';
import {paint} from '../album.js';
import {line} from './liner-type.js';
import {roomEnamel} from './room-enamel.js';

const COLOUR_WORKS='nose-commons-03';
const colours=['clay','gilt','ocean','current','garnet'];
const stock=['ink','ocean','weft','current','ripple','teal','leaf','paper',
 'chalk','enamel','flight','underside','lavender','cedar','walnut','brass',
 'gilt','clay','tuck','biscuit','garnet','lit','opal','warmPool'];

export function* colourWorksSteps(rooms,bands,compact,rests,visibility){
 const room=rooms.find(r=>r.id===COLOUR_WORKS);
 if(!room)return [];
 const shop=roomEnamel(room,bands,compact,stock,{},true);
 if(!shop)return [];
 const tool=pressingTool(shop,(u,v,d)=>shop.point(9.05-d,.97+v,5+u));
 const print=instrument(shop);
 shoulder(tool);
 fascia(tool,print);
 yield;
 pour(tool);
 hopper(tool);
 yield;
 const labels=menuPrint(shop);
 mountMenus(tool,labels);
 barBraces(tool);
 lowerCase(tool);
 serviceDrawers(tool.rear);
 yield;
 // The gallery supplies the trays on desktop. The same brush
 // and five paint colours travel on the counter on both ships.
 const bench=pressingTool(shop,(u,v,d)=>shop.point(11.4-d,.93+v,6.2+u));
 rinseBench(pressingTool(shop,(u,v,d)=>shop.point(11.4-d,.93+v,5+u)));
 jarLabels(bench);
 brushPots(bench);
 const proof=pressingTool(shop,(u,v,d)=>shop.point(9.4-d,.97+v,3.84+u));
 paintSlip(proof);
 yield;
 yield* tableSteps(shop);
 yield;
 waterBoxes(shop);
 yield* colourLight(shop,room,rests,tableSites,alcoveTables,colours,reservoirs,blades);
 yield* seatShells(shop,room,rests);
 let plants;
 if(compact){
  yield;
  pigmentBench(bench,labels);
  sampleBoard(proof);
  yield;
  plants=visibility?.stageFitting(COLOUR_WORKS,'P4_plant_foliage');
  if(plants)plants.points.forEach((p,i)=>growingPoint(shop,room,p,i));
 }
 const pages=shop.finish().map(page=>({...page,printed:true,lining:!!page.platePrint}));
 if(plants)pages[0].onPrint=plants.commit;
 return pages;
}
export function colourWorks(rooms,bands,rests){
 const steps=colourWorksSteps(rooms,bands,false,rests);
 let a=steps.next();
 while(!a.done)a=steps.next();
 return a.value;
}

// The front of the counter faces -Z. In the room frame, u increases
// along the counter to the customer's right, and d towards the customer.
// The returned edges and the enamel inlays all draw on one page.
function pressingTool(shop,at){
 const front=shop.face(at),rear=shop.face((u,v,d)=>at(-u,v,-d));
 const top=shop.face((u,v,d)=>at(u,d,-v));
 const end=hand=>shop.face((u,v,d)=>at(hand*d,v,-hand*u));
 // Closed pressings save a cap where the casting meets the old case.
 function casework(colour,edge,h,b,open=false){
  front.pressing(colour,edge.map(([u,v])=>[u,v,h]),b);
  if(!open)front.polygon(colour,edge.map(([u,v])=>[u,v,b]).reverse());
 }
 function disc(u,v,d,r,steps=12){
  return Array.from({length:steps},(_,i)=>{
   const t=(i+.5)*Math.PI*2/steps;
   return [u+r*Math.cos(t),v+r*Math.sin(t),d];
  });
 }
 // Turn a small vessel about its vertical axis. Follow the profile
 // through the rim and back down into the cup. Keep whole planes of
 // colour between the light and the shaded side.
 function turn(u,d,profile,n=12){
  const ring=(h,r)=>disc(u,-d,h,r,n).map(([x,y,v])=>[x,v,-y]);
  let bottom;
  for(const [v,r,lit,dark] of profile){
   const next=ring(v,r);
   if(!bottom){
    if(lit)front.polygon(lit,next.slice().reverse());
   }else{
    const strip=(i,stop,tone)=>{
     const points=[],ix=[];
     for(let a=i;a<=stop;a++){
      const j=(a+n)%n,t=points.length;
      points.push(bottom[j],next[j]);
      if(a>i)ix.push(t-2,t,t+1,t-2,t+1,t-1);
     }
     front.polygon(tone,points,ix);
    };
    if(dark){
     const p=Math.round(n*.26),q=Math.round(n*.68);
     strip(p,q,dark);
     strip(q-n,p,lit);
    }else strip(0,n,lit);
   }
   bottom=next;
  }
  return tone=>front.polygon(tone,bottom);
 }
 return {front,rear,top,end,casework,disc,turn};
}

function shoulder({front,rear,end,top,casework}){
 // The metal core in the prepared ship is 1150 by 650 by 700.
 // Fold an enamel shell around it without extending the counter.
 // End the lower casing just inside the hood. The oak and the
 // hood already close it. The two short returns face the aisle.
 front.rect('ink',-.607,0,.607,.38,.009);
 rear.rect('ink',-.607,0,.607,.38,.72);
 end(1).rect('ink',-.009,0,.72,.38,.607);
 end(-1).rect('ink',-.72,0,.009,.38,.607);
 const bow=[[-.62,.369],[.62,.369],[.62,.579],[.604,.632],[.565,.673],
  [.505,.691],[-.505,.691],[-.565,.673],[-.604,.632],[-.62,.579]];
 casework('weft',bow,.151,-.725);
 // A single light enamel pressing and a flush brass fillet. The
 // lip underneath shades the whole recess above the group heads.
 casework('paper',[[-.6,.417],[.601,.417],[.601,.572],[.582,.626],
  [.548,.657],[.495,.669],[-.493,.669],[-.556,.657],[-.59,.62],[-.6,.577]],.157,.147,true);
 front.rect('brass',-.582,.394,.583,.406,.154);
 front.rect('ocean',-.503,.055,.506,.363,.012);
 front.rect('ink',-.51,.276,.51,.366,.013);
 for(const hand of [-1,1]){
  const x=.554*hand;
  casework('current',[[x-.05,.059],[x+.05,.059],[x+.05,.37],[x-.05,.37]],.128,0,true);
  front.rect('ripple',x-.032,.081,x+.031,.35,.132);
  front.rect('brass',x-.028,.074,x+.027,.087,.134);
  const side=end(hand);
  const b=hand<0?-.669:.048;
  side.rect('current',b,.033,b+.621,.363,.61);
  side.rect('teal',b,.326,b+.621,.35,.613);
  for(let i=0;i<5;i++)side.rect('ink',b+.044+i*.057,.076,b+.071+i*.057,.222,.614);
  sightGlass(side,b+.31);
 }
 // Back inspection panel, visible from the service passage.
 rear.rect('current',-.573,.037,.573,.355,.723);
 rear.rect('brass',-.575,.391,.575,.412,.728);
 for(let i=0;i<7;i++)rear.rect('ink',-.377,.069+i*.035,.392,.084+i*.035,.727);
 for(const x of [-.537,.533])for(const y of [.069,.316])rear.rect('gilt',x-.01,y-.01,x+.01,y+.01,.728);
 top.rect('brass',-.449,-.137,.457,-.12,.694);
 top.rect('ink',-.449,-.096,.457,.671,.694);
 top.rect('ripple',-.408,-.073,.418,.64,.697);
}
// Through the side windows the crew can check the boiler before
// the next shot. A cut water drop, two bounds and the float.
function sightGlass(face,x){
 const strip=(tone,l,b,r,t,d)=>face.rect(tone,x+l,b,x+r,t,.62+d);
 strip('ink',-.274,.405,.274,.594,.003);
 strip('brass',-.264,.415,.264,.584,.005);
 strip('paper',-.256,.423,.256,.576,.007);
 strip('ink',-.223,.423,-.093,.576,.009);
 const drop=[[-.204,.483],[-.158,.557],[-.113,.483],[-.126,.46],[-.146,.451],
  [-.166,.451],[-.19,.461]];
 face.polygon('teal',drop.map(([u,v])=>[x+u,v,.631]).reverse());
 strip('paper',-.188,.48,-.18,.495,.013);
 strip('ink',-.071,.454,.215,.542,.009);
 strip('current',-.06,.465,.204,.531,.011);
 strip('ripple',-.06,.465,.091,.531,.013);
 strip('flight',-.06,.51,.09,.521,.015);
 strip('gilt',.09,.458,.1,.538,.015);
 for(const u of [-.02,.163]){
  strip('ink',u,.433,u+.014,.46,.011);
  strip('ink',u,.537,u+.014,.564,.011);
 }
}

// Use the cut of each key for its legend. These only cover a few
// screen pixels from the queue, but fill the phone at the counter.
function cupMark(front,x,hand){
 const scale=hand ? .00184 : .00215;
 const icon=(tone,vertices,ix)=>front.polygon(tone,vertices.map(([u,v])=>[x+hand*.047+u*scale,.538+v*scale,.182]),ix);
 // Hollow bowl, with a separate open handle.
 const band=[[-14,7],[-11,4],[-14,-2],[-11,-2],[-11,-8],[-9,-6],
  [-6,-11],[-5,-8],[3,-11],[2,-8],[9,-7],[6,-5],[11,-2],[8,-2],[11,7],[8,4]];
 // The ribbon turns along the two edges in order, without a dark
 // mask on top of an ivory solid. No coplanar overlap.
 const stroke=(points)=>{
  const ix=[];
  for(let i=0;i<points.length-2;i+=2)ix.push(i,i+2,i+3,i,i+3,i+1);
  icon('chalk',points,ix);
 };
 stroke(band);
 icon('chalk',[[-14,7],[-11,4],[8,4],[11,7]]);
 stroke([[11,2],[11,5],[15,2],[16,5],[16,1],[19,2],[16,-1],[19,-2],
  [15,-3],[16,-6],[10.6,-3],[9.4,-6]]);
 icon('chalk',[[-18,-16],[15,-16],[15,-13],[-18,-13]]);
 for(const a of [-7,2])icon('gilt',[[a,11],[a+3,11],[a+4,18],[a+2,17]]);
}
function fascia({front,casework,disc},print){
 const u=-.422,v=.54;
 front.pressing('ink',disc(u,v,.18,.125,24),.154);
 front.polygon(print.meter,disc(u,v,.181,.121,24).map(([x,y,z])=>[x,y,z,.5+(x-u)/.242,.5+(y-v)/.242]));
 for(const x of [-.152,.127]){
  front.pressing('ink',[[x-.116,.457,.177],[x+.115,.457,.177],
   [x+.12,.468,.177],[x+.12,.594,.177],[x+.11,.606,.177],
   [x-.108,.606,.177],[x-.121,.593,.177],[x-.121,.468,.177]],.153);
  front.rect('ocean',x-.105,.486,x+.106,.59,.18);
  if(x<0)cupMark(front,x,0);
  else for(const hand of [-1,1])cupMark(front,x,hand);
  front.rect('flight',x-.088,.47,x+.088,.479,.18);
 }
 // Match the depth of the keys. A recessed indicator set behind
 // them disappears into the right-hand edge at standing distance.
 casework('ink',[[.276,.48],[.311,.48],[.311,.589],[.276,.589]],.177,.155,true);
 front.rect('lit',.282,.501,.305,.578,.178);
 // Keep a finger of enamel between the spring key and the order.
 // The backing follows the clip closely so it clears the key
 // when the customer leans in from the left.
 const order=[[.368,.383],[.572,.407],[.554,.6],[.35,.576]];
 front.polygon('brass',order.map(([x,y])=>[x-.007,y-.007,.172]));
 front.polygon(print.order,order.map(([x,y],i)=>[x,y,.191-(i>1 ? .016 : 0),+(i===1||i===2),+(i>1)]));
 casework('ink',[[.418,.566],[.49,.566],[.496,.625],[.41,.625]],.182,.154,true);
 front.rect('brass',.419,.582,.486,.61,.184);
}

// A pulled shot on the grate. Leave the other position dry. The
// little ear is open so the shelf shows through it at eye height.
function demitasse({front,top,disc,turn},x,d,y){
 top.polygon('ink',disc(x-.014,-d+.008,y+.002,.064,14));
 turn(x,d,[[y,.036],[y+.013,.038,'ink'],[y+.027,.043,'paper','flight'],
  [y+.08,.056,'paper','flight'],[y+.093,.056,'teal','current'],
  [y+.103,.059,'chalk','paper'],[y+.103,.051,'paper'],
  [y+.088,.05,'current']])('cedar');
 top.polygon('tuck',disc(x+.002,-d+.002,y+.089,.043));
 top.polygon('walnut',disc(x-.003,-d-.004,y+.09,.032));
 const outer=[[.05,.042],[.08,.04],[.097,.05],[.101,.075],[.095,.087],[.053,.087]];
 const inner=[[.05,.055],[.077,.053],[.088,.061],[.089,.069],[.086,.075],[.05,.075]];
 handle(front,(u,v,h)=>[x+u,y+v,d+h],outer,inner,.011,'paper','flight');
}
function handle(front,at,outer,inner,h,lit,shade){
 const pt=(path,j,z)=>at(path[j][0],path[j][1],z);
 for(let a=0;a<outer.length-1;a++){
  const b=a+1;
  front.polygon(lit,[pt(outer,a,h),pt(outer,b,h),pt(inner,b,h),pt(inner,a,h)]);
  front.polygon(shade,[pt(outer,b,-h),pt(outer,a,-h),pt(inner,a,-h),pt(inner,b,-h)]);
  front.polygon(lit,[pt(outer,a,h),pt(outer,a,-h),pt(outer,b,-h),pt(outer,b,h)]);
  front.polygon('ocean',[pt(inner,b,h),pt(inner,b,-h),pt(inner,a,-h),pt(inner,a,h)]);
 }
}
function pour(tool){
 const {front,top,casework,turn}=tool;
 casework('ink',[[-.596,.009],[.596,.009],[.609,.026],[.609,.064],
  [.592,.078],[-.592,.078],[-.609,.064],[-.609,.026]],.206,.004,true);
 front.rect('flight',-.566,.029,.565,.051,.207);
 top.rect('flight',-.563,-.19,.563,-.018,.08);
 for(let i=0;i<20;i++){
  const l=-.551+i*.056;
  top.rect('ink',l,-.176,l+.031,-.029,.082);
 }
 for(const [x,h,s] of [[-.152,.111,-1],[.127,.124,1]]){
  turn(x,h,[[.249,.041,'ink'],[.26,.062,'current'],[.296,.067,'brass','cedar'],
   [.306,.077,'gilt'],[.328,.077,'ink'],[.351,.069,'enamel','underside'],
   // The leading arc protrudes past the overhang. Close it
   // with the cap and mark where the handle locks.
   [.354,.086,'ink'],[.376,.086,'ocean']])('ink');
  top.rect('brass',x-.01,-h-.066,x+.01,-h-.045,.378);
  turn(x,h,[[.212,.013,'ink'],[.24,.014,'flight','ocean'],[.25,.028,'enamel','ocean']],8);
  const l=s<0?x-.214:x+.049;
  casework('ink',[[l,.267],[l+.166,.267],[l+.166,.299],[l,.299]],.141,.097);
  front.rect('brass',l+.075,.287,l+.094,.299,.142);
  top.rect('flight',l+.012,-.14,l+.158,-.109,.301);
 }
 demitasse(tool,.127,.129,.083);
 // Return knob and steam tube on the left.
 turn(-.432,.067,[[.294,.026,'ink'],[.313,.04,'ocean'],[.354,.04,'ripple'],
  [.357,.03,'gilt'],[.372,.03,'ink']],9);
 casework('flight',[[-.463,.126],[-.444,.127],[-.42,.186],[-.422,.299],
  [-.443,.299],[-.445,.19]],.08,.057);
 casework('ink',[[-.455,.208],[-.412,.208],[-.412,.265],[-.455,.265]],.087,.049);
 front.rect('brass',-.453,.252,-.414,.264,.088);
}

// Narrow neck under the bean bin, then a shoulder of dark roast.
// One glint tracks an actual flat of the glass. It ends under the lid.
function hopper({front,turn,top,disc}){
 const u=-.245,d=-.329;
 top.polygon('ink',disc(u-.027,-d+.01,.699,.176));
 turn(u,d,[[.696,.118],[.73,.117,'ink'],[.755,.08,'brass','cedar'],
  [.811,.08,'enamel','ripple'],[.873,.174,'ink'],[1.018,.174,'walnut','garnet'],
  [1.038,.174,'cedar','walnut'],[1.112,.174,'flight','underside'],
  [1.114,.182,'ink'],[1.135,.182,'ink'],[1.144,.171,'brass'],
  [1.152,.163,'current'],[1.157,.042,'weft'],[1.177,.037,'ink']])('ocean');
 front.rect('chalk',u+.013,.893,u+.03,1.102,d+.17);
 front.rect('gilt',u+.035,1.012,u+.042,1.092,d+.17);
 // Two warming cups, rim down on the other side of the boiler.
 for(const [x,z,h] of [[.235,-.48,.162],[.263,-.153,.136]]){
  top.polygon('ink',disc(x-.01,-z,.699,.102));
  turn(x,z,[[.697,.084],[.715,.084,'teal','current'],[.697+h-.029,.064,'paper','flight'],
   [.697+h-.021,.047,'paper','flight'],[.697+h,.046,'enamel','underside'],
   [.697+h,.038,'chalk'],[.697+h-.008,.032,'underside']],10)('flight');
 }
}

// One face shared by both hot taps. The needle is boiler pressure,
// the order is on a slip clipped to its right. Use the pixels vacated
// by the old button labels to sharpen both at arm’s length.
function instrument(shop){
 const crop=shop.inset(g=>{
  g.scale(4/3,1);
  const disk=(x,y,r,t)=>{g.fillStyle=paint[t];g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()};
  const pen=(svg,w,t='ink')=>{g.lineWidth=w;g.strokeStyle=paint[t];g.stroke(new Path2D(svg))};
  const fill=(x,y,w,h,t)=>{g.fillStyle=paint[t];g.fillRect(x,y,w,h)};
  const a=t=>Math.PI*(.74+1.52*t);
  fill(0,0,384,128,'ink');
  g.save();g.scale(1.46,1);
  disk(64,64,60,'brass');
  disk(64,64,56,'ink');
  disk(64,64,51,'paper');
  g.beginPath();g.arc(64,64,43,a(.49),a(.719));
  g.strokeStyle=paint.teal;g.lineWidth=8;g.stroke();
  g.save();
  g.translate(64,64);
  for(let i=0;i<=20;i++){
   g.save();g.rotate(a(i/20));
   const big=i%5===0;
   fill(big?35:41,big?-2:-1,big?13:7,big?4:2,'ink');
   g.restore();
  }
  g.restore();
  for(let i=0;i<3;i++){
   const t=a(i*.5);
   line(g,''+i,64+26*Math.cos(t),64+26*Math.sin(t),17,17,{ink:paint.ink,display:true});
  }
  line(g,'bar',64,95,31,14,{ink:paint.ocean});
  g.save();g.translate(64,64);g.rotate(a(.639));
  pen('M-11 0 H43',4);
  g.restore();
  disk(64,64,8,'ink');disk(64,64,4,'gilt');
  g.restore();g.save();
  g.translate(193,0);g.scale(1.36,1);g.translate(-244,0);
  fill(244,0,140,128,'chalk');
  g.save();g.translate(250,8);
  for(let i of [15,62,97])fill(2,i,122,1.5,'biscuit');
  // Written on the receipt carbon. Two oat drinks, one ticked off.
  pen('M19 28 C9 21 1 56 13 54 C23 56 31 22 18 28 M26 54 L41 28 L43 54 M32 46 L46 44 M50 28 L72 26 M62 28 L57 53',3.6);
  pen('M77 36 L90 48 M77 49 L91 35 M98 35 C101 22 124 21 114 36 L97 52 L117 51',3.7);
  pen('M13 70 H30 V87 H13 Z M74 69 L92 68 L91 85 L74 87 Z',2.1,'cedar');
  pen('M10 76 L21 85 L39 64',4,'current');
  g.restore();g.restore();
 });
 const tile=(x,y,w,h)=>crop(x*4/3,y,w*4/3,h);
 return {meter:tile(1.46,1,126*1.46,126),order:tile(197,4,133*1.36,120)};
}

// The menu stems belong to the counter. The other plate projects out
// over the seats by the glass. Match its five swatches to the tray,
// in order, without hanging the name of the café twice.
function menuPrint(shop){
 const crop=shop.sheet(g=>{
  function path(d,w,fill){
   const p=new Path2D(d);
   if(w){
    g.lineWidth=w;
    g.strokeStyle=paint[fill];
    g.stroke(p);
   }else{
    g.fillStyle=paint[fill];
    g.fill(p);
   }
  }
  function block(left,top,width,height,tone){
   g.fillStyle=paint[tone];
   g.fillRect(left,top,width,height);
  }
  // Small enamel cup and an ink-loaded brush share a handle.
  g.save();g.translate(-2,0);g.scale(.91,1);
  path('M16 25 H43 V33 Q42 44 29 44 Q17 44 16 32 Z',0,'paper');
  path('M43 28 C57 23 55 40 43 38 M13 48 H46',3,'paper');
  path('M26 33 L34 13',4,'ink');
  path('M29 22 L33 12 Q34 9 36 11 L37 13 L33 23 Z',0,'gilt');
  path('M21 40 C26 37 22 31 27 30 C33 32 31 39 21 40',0,'teal');
  g.restore();
  // Keep both lines to the left of the projecting workshop
  // rail. The bow mark can disappear behind the swatches.
  line(g,'The Colour Works',178,42,248,30,{display:true,track:-.016});
  block(57,15,43,2,'teal');
  line(g,'BOW CAFÉ',178,16,134,21,{display:true,track:.07});
  block(255,15,43,2,'teal');

  // Seen from above, the bow glazing is cut into three lights.
  // A single bearing mark picks out the middle light.
  block(315,14,2,38,'current');
  g.save();g.translate(-9,0);
  path('M343 47 Q358 18 420 8 Q482 18 497 47 L485 47 Q470 26 420 18 Q370 26 355 47 Z',0,'teal');
  path('M364 44 Q374 32 397 26 L391 36 L364 49 Z',0,'paper');
  path('M476 44 Q466 32 443 26 L449 36 L476 49 Z',0,'paper');
  path('M400 34 L405 24 L420 21 L435 24 L440 34 L420 31 Z',0,'gilt');
  path('M412 53 L420 39 L428 53 Z',0,'paper');
  g.restore();
  block(0,65,512,63,'paper');
  line(g,'PIGMENT WORKSHOP',153,97,275,27,{display:true,ink:paint.ink});
  // Five cuts of colour as on the working board below.
  for(let i=0;i<colours.length;i++){
   const x=310+i*38;
   block(x,77,32,38,colours[i]);
   block(x,77,32,4,'ink');
   block(x,81,32,5,'flight');
   block(x+14,79,4,5,'paper');
  }
 });
 return {header:crop(3,3,506,59),pigment:crop(3,68,506,57)};
}

function mountMenus({front,rear,casework},labels){
 // At the queue the 3.4 m pitch is fixed by the existing uprights.
 // Fold back a cap, insulate the two feet and stop at the top surface.
 for(const hand of [-1,1]){
  const u=hand*1.7;
  casework('ink',[[u-.041,0],[u+.041,0],[u+.041,1.34],[u-.041,1.34]],-.021,-.078);
  front.rect('flight',u-.015,.023,u+.013,1.21,-.017);
  front.rect('brass',u-.041,1.157,u+.041,1.225,-.016);
  casework('weft',[[u-.083,0],[u+.083,0],[u+.071,.094],[u-.071,.094]],.028,-.116);
  front.rect('gilt',u-.026,.036,u+.025,.056,.031);
 }
 function plate(u,v,d,h,half,label,lip){
  const a=u-half,b=u+half,top=v+h,y=v-h;
  casework('ink',[[a,y],[b,y],[b,top],[a,top]],d+.049,d-.049);
  front.rect(label,a+.039,y+.028,b-.039,top-.032,d+.055);
  rear.rect(label,-b+.039,y+.028,-a-.039,top-.032,-d+.055);
  // The turned edge carries the same datum on both faces.
  casework(lip,[[a+.1,y-.029],[b-.1,y-.029],[b-.1,y+.004],[a+.1,y+.004]],d+.05,d-.05);
 }
 plate(0,1.63,-.05,.339,2.713,labels.header,'teal');
 // The specimen rail is suspended from two straps on the inboard
 // side of the bow glass, clear of the table and the service lane.
 for(const u of [.061,2.662]){
  casework('ocean',[[u-.044,2.01],[u+.044,2.01],[u+.044,2.531],[u-.044,2.531]],4.198,4.102);
  front.rect('paper',u-.023,2.117,u+.021,2.53,4.202);
  front.rect('brass',u-.044,2.056,u+.044,2.102,4.202);
 }
 plate(2,1.73,4.15,.319,2.616,labels.pigment,'brass');
}

// The stock oak top keeps its worn lip and its existing task light.
// The service aisle is the gap between the two counters. Everything
// here, including the folded drying cloth, stays under the oak edge.
function serviceDrawers(r){
 const panel=(t,l,b,h,y,d)=>r.rect(t,l,b,h,y,.85+d);
 panel('ink',-2.798,-.968,2.798,-.087,.004);
 for(const [a,b] of [[-2.726,-1.78],[-1.744,-.71],[.71,1.693],[1.727,2.726]]){
  panel('paper',a,-.835,b,-.13,.008);
  panel('lavender',a,-.221,b,-.13,.009);
  panel('current',a,-.811,b,-.755,.009);
  panel('ink',a+.089,-.274,b-.083,-.212,.011);
  panel('flight',a+.094,-.238,b-.086,-.216,.013);
 }
 // Knock drawer and a low pull-out filter under the heads.
 panel('current',-.666,-.843,.666,-.453,.009);
 for(let i=0;i<4;i++){
  const y=-.773+i*.068;
  panel('ink',-.538,y,.531,y+.031,.011);
 }
 panel('weft',-.666,-.424,.666,-.133,.008);
 panel('ink',-.598,-.317,.582,-.202,.012);
 r.pressing('brass',[[-.561,-.26,.878],[.536,-.26,.878],[.536,-.205,.878],[-.561,-.205,.878]],.862);
 panel('gilt',-.557,-.226,.532,-.208,.03);
 // One corner has slipped a little.
 const cloth=(t,d,q)=>r.polygon(t,q.map(([u,v])=>[u,v,.85+d]));
 cloth('ink',.032,[[.019,-.609],[.334,-.565],[.313,-.202],[-.025,-.202]]);
 cloth('teal',.033,[[.031,-.592],[.319,-.554],[.299,-.21],[-.011,-.21]]);
 cloth('current',.034,[[.126,-.579],[.201,-.57],[.11,-.261]]);
 cloth('ripple',.034,[[.227,-.566],[.285,-.56],[.251,-.311]]);
 cloth('paper',.035,[[.026,-.551],[.317,-.516],[.315,-.494],[.023,-.528]]);
 cloth('paper',.035,[[.029,-.575],[.319,-.538],[.317,-.529],[.027,-.565]]);
 cloth('flight',.034,[[-.009,-.238],[.299,-.238],[.299,-.211],[-.011,-.211]]);
}

// Slip the cold cabinet faces under the overhang, inside the footprint.
function lowerCase({front,casework,end}){
 front.rect('ink',-2.798,-.968,2.798,-.086,.155);
 front.rect('ocean',-2.797,-.889,2.796,-.833,.157);
 front.rect('weft',-2.795,-.832,2.795,-.173,.162);
 for(const hand of [-1,1]){
  const x=hand*2.68,side=end(hand);
  front.rect('brass',x-.034,-.833,x+.035,-.105,.167);
  const b=hand===1 ? -.15:-.85;
  side.rect('ink',b,-.969,b+1,-.089,2.805);
  side.rect('paper',b+.048,-.814,b+.955,-.153,2.809);
  side.rect('lavender',b+.049,-.25,b+.954,-.153,2.813);
  side.rect('teal',b+.049,-.763,b+.955,-.73,2.814);
 }
 // Narrow doors at each end, with the vent under the hot group.
 for(const [a,b] of [[-2.595,-1.658],[-1.622,-.709],[.759,1.672],[1.71,2.591]]){
  casework('ink',[[a,-.811],[b,-.811],[b,-.153],[a,-.153]],.179,.155,true);
  front.rect('paper',a+.017,-.794,b-.017,-.168,.182);
  front.rect('lavender',a+.017,-.263,b-.017,-.168,.184);
  front.rect('brass',a+.017,-.763,b-.017,-.723,.186);
  const h=a<0?b-.258:a+.05;
  front.rect('ink',h,-.339,h+.207,-.264,.188);
  front.rect('flight',h+.012,-.29,h+.195,-.27,.189);
 }
 front.rect('teal',-.62,-.793,.68,-.758,.164);
 for(let i=0;i<6;i++){
  const v=i*.068-.644;
  front.rect('ink',-.58,v,.626,v+.027,.165);
  front.rect('ripple',-.58,v+.027,.626,v+.038,.166);
 }
}

function* seatShells(shop,room,rests){
 const edge=Math.max(...room.polygon.map(p=>p[0]));
 let n=0;
 for(const s of rests){
  if(s.room!==room.id)continue;
  colourChair(shop,room.y,s,s.point.x>edge);
  if(++n%5===0)yield;
 }
}

const earFaces=[
 0,1,2,0,2,3, 7,6,5,7,5,4,
 1,5,6,1,6,2, 2,6,7,2,7,3, 3,7,4,3,4,0
];

// The launch-F seats and the original viewing seats have identical
// shells. Form a grab slot above the existing back, clear of the sitter.
// Keep the cushion height and the front edge of the pedestal.
function colourChair(shop,y,seat,atGlass){
 const {point:{x,z},facing:{x:n,z:m}}=seat;
 const at=(u,v,d)=>[x+m*u+n*d,y+v,z-n*u+m*d];
 const {front,rear,top,end,casework}=pressingTool(shop,at);
 const glaze=atGlass?'teal':'clay';
 const shell=atGlass?'current':'cedar';
 const shoulder=[[-.322,.539],[.322,.539],[.322,.968],[.3,.993],[.265,1.007],
  [-.265,1.007],[-.3,.993],[-.322,.968]];
 casework('ink',shoulder,-.24,-.362);
 const back=[[-.302,.59],[.302,.59],[.302,.953],[.284,.977],[.248,.991],
  [-.248,.991],[-.284,.977],[-.302,.953]];
 // The enamel covers the whole upper back. Keep a 10 mm lap
 // beneath the diagonal instead of printing the entire back twice.
 rear.polygon(shell,[[...back[0],.365],[...back[1],.365],
  [.302,.832,.365],[-.302,.752,.365]]);
 rear.polygon(glaze,[[-.302,.742,.368],[.302,.822,.368],[.302,.953,.368],
  [.284,.977,.368],[.248,.991,.368],[-.248,.991,.368],[-.284,.977,.368],[-.302,.953,.368]]);
 front.polygon(glaze,back.map(([u,v])=>[u,v,-.237]));
 front.rect(shell,-.302,.59,.302,.656,-.235);
 // Fold two triangular ears out of the back, then bridge them
 // with a rounded bar. The hole goes all the way through.
 for(const sign of [-1,1]){
  const ear=[[.152,1.004],[.288,.981],[.209,1.097],[.179,1.08]];
  // The bottom edge between the two broad ends sits entirely
  // inside the shoulder. Leave its two buried triangles out.
  const outline=(sign>0?ear:[ear[1],ear[0],ear[3],ear[2]]).map(([u,v])=>[sign*u,v]);
  front.polygon('ink',[-.265,-.353].flatMap(d=>outline.map(([u,v])=>[u,v,d])),earFaces);
  const c=.247*sign;
  rear.rect('gilt',c-.012,.604,c+.012,.629,.372);
 }
 rear.rect('ocean',-.316,.578,.316,.65,.37);
 rear.rect('brass',-.182,.608,.182,.621,.373);
 casework('ink',[[-.211,1.078],[.211,1.078],[.206,1.105],[.187,1.121],[-.187,1.121],[-.206,1.105]],-.268,-.35);
 rear.rect('brass',-.152,1.09,.152,1.11,.352);
 top.rect('flight',-.158,.278,.155,.345,1.122);
 // The front panel tucks in below the pad. Two steps on the
 // shoe are enough to separate the post from the floor.
 front.rect(atGlass?'flight':'biscuit',-.254,.908,.254,.923,-.234);
 casework('ink',[[-.318,.412],[.318,.412],[.318,.478],[-.318,.478]],.309,-.346);
 front.rect(shell,-.306,.444,.306,.479,.311);
 // The view row gets fresh sea-green upholstery. A single welt
 // tucked under the clay pad makes the cushion legible at a table.
 if(atGlass){
  casework('current',[[-.316,.474],[.316,.474],[.316,.573],[-.316,.573]],.307,-.31);
  top.rect('teal',-.305,-.284,.305,.224,.575);
  front.rect('teal',-.303,.536,.303,.569,.309);
 }else{
  top.rect('cedar',-.31,.174,.31,.241,.572);
  top.rect('biscuit',-.281,-.272,.281,-.257,.572);
 }
 // Only the five faces above the deck show.
 top.pressing('ink',[[-.199,-.195,.061],[.199,-.195,.061],
  [.199,.189,.061],[-.199,.189,.061]],.014);
 // Use the shoe and the pan as the ends of the post.
 for(const face of [front,rear,end(1),end(-1)]){
  face.rect('current',-.156,.06,.156,.413,.156);
 }
 front.rect('flight',-.146,.065,-.115,.407,.159);
 rear.rect('ripple',-.111,.064,.117,.405,.159);
}

// A round-ended ferrule is just wide enough to be read from the pass.
// Plane the sides down to four flats. The same brush lies across the
// sample card, so the colour on its tip can have come from that jar.
function brush(face,place,tip,buried=false){
 let last;
 for(const [z,r,tone] of [[0,.009],[.285,.013,'walnut'],[.332,.017,'gilt'],
  [.371,.022,tip],[.422,.004,tip]]){
  const ring=[[r,0],[0,r],[-r,0],[0,-r]].map(([u,v])=>place(u,v,z));
  if(last){
   const ix=[];
   for(let i=0;i<4;i++){
    const j=(i+1)%4;
    ix.push(i,j,j+4,i,j+4,i+4);
   }
   face.polygon(tone,[...last,...ring],ix);
  }else if(!buried)face.polygon('walnut',ring.slice().reverse());
  last=ring;
 }
 face.polygon(tip,last);
}

// Five screw pots. The lid and its coloured seal now share the
// same turning on both ships. A darker step of the same pigment
// follows the turn, with a separate foot on the timber.
function jarLabels({front,top,disc,turn}){
 const shade=['cedar','brass','ink','weft','walnut'];
 for(let i=0;i<colours.length;i++){
  const x=-.78+i*.18,tint=colours[i];
  potCast(top,x,-.045,.071,.221,5);
  turn(x,.045,[[.17,.066],[.193,.071,'ink'],[.354,.071,tint,shade[i]],
    [.368,.072,'ink'],[.389,.073,'flight','underside'],[.396,.066,'paper']],10)('chalk');
  top.polygon(tint,disc(x,-.045,.397,.042,10));
  front.rect('ink',x-.027,.23,x+.027,.315,.117);
  front.rect('paper',x-.024,.234,x+.024,.312,.118);
  front.polygon(tint,[[x-.015,.261,.119],[x+.016,.266,.119],
    [x+.016,.282,.119],[x-.015,.28,.119]]);
 }
 // Give both brush pots a raised foot where they meet the timber.
 for(const x of [.34,.72]){
  potCast(top,x,0,.118,.253,6);
  turn(x,0,[[.17,.119],[.197,.119,'ink'],[.21,.117,'brass']],12)('walnut');
 }
}

// Flat stock behind the pigment block. The upper sleeve holds
// A3, with a wide paper band. A blue offcut has slipped out of
// the lower one. Leave the cut edges showing through the pulls.
function paperStock(front,l,r){
 front.rect('ink',l,-.808,r,-.16,.407);
 const card=(tone,d,xy)=>front.polygon(tone,xy.map(([x,y])=>[x,y,d]));
 for(const [tone,b,x] of [['current',-.783,-.16],['cedar',-.459,.557]]){
  front.rect('biscuit',l+.075,b+.11,r-.075,b+.278,.41);
  front.rect('paper',l+.075,b+.225,r-.075,b+.267,.412);
  const rim=[[l+.023,b],[r-.023,b],[r-.023,b+.235],[x+.458,b+.235],
   [x+.398,b+.143],[x+.062,b+.143],[x,b+.235],[l+.023,b+.235]];
  front.polygon(tone,rim.map(([u,v])=>[u,v,.418]),[0,1,4,1,2,3,1,3,4,0,4,5,0,5,6,0,6,7]);
 }
 card('teal',.42,[[.424,-.745],[.921,-.699],[.953,-.493],[.58,-.506],[.432,-.64]]);
 card('paper',.422,[[.432,-.64],[.567,-.647],[.58,-.506]]);
 front.rect('ink',.065,-.427,.482,-.182,.422);
 front.rect('paper',.076,-.41,.465,-.182,.424);
 // Stamp close to the paper so the counters stay open from
 // the ends of the aisle.
 card('ink',.4252,[[.116,-.338],[.152,-.338],[.202,-.208],[.16,-.208]]);
 card('ink',.4252,[[.221,-.338],[.259,-.338],[.202,-.208],[.174,-.208]]);
 front.rect('ink',.155,-.306,.225,-.282,.4252);
 front.rect('ink',.281,-.233,.401,-.208,.4252);
 card('ink',.4252,[[.307,-.26],[.351,-.27],[.401,-.233],[.358,-.232]]);
 card('ink',.4252,[[.307,-.284],[.37,-.284],[.391,-.275],[.379,-.26],[.307,-.26]]);
 card('ink',.4252,[[.37,-.338],[.407,-.317],[.407,-.278],[.379,-.26],[.37,-.277]]);
 front.rect('ink',.278,-.338,.371,-.312,.4252);
 front.rect('gilt',.076,-.41,.465,-.366,.4252);
}

// The wet bench behind the coffee side uses the original 5.68 m
// stainless worktop. The top overhang of 30 mm is also the depth
// available for the drawer pulls on the staff side.
function rinseBench(tool){
 const {top,front,rear,end,casework,disc,turn}=tool;
 const span=(a,b,y,h)=>[[a,y],[b,y],[b,h],[a,h]];
 // Fold the nosing down over the metal. Keep the pigment tray on
 // the actual worktop, with the ceramic finish running beneath it.
 casework('ink',span(-2.842,2.842,-.087,.003),.433,-.433);
 top.rect('enamel',-2.822,-.411,2.822,.411,.005);
 top.rect('paper',-2.816,-.402,2.816,-.345,.006);
 top.rect('paper',-2.816,.345,2.816,.401,.006);
 front.rect('flight',-2.81,-.053,2.816,-.014,.435);
 rear.rect('flight',-2.81,-.053,2.816,-.014,.435);
 // The removable pan holds three bowls. The rinse gets clearer
 // from the pigment rack towards the comb where a brush is drying.
 top.pressing('ink',span(-1.88,-.29,-.314,.322).map(([x,z])=>[x,z,.019]),.005);
 top.rect('paper',-1.861,-.296,-.309,.304,.022);
 for(const [x,tint,edge] of [[-.604,'ocean','current'],[-1.08,'ripple','teal'],[-1.555,'flight','paper']]){
  const sectors=20;
  rinseCast(top,disc,x,sectors);
  // A fired blue wall and a rolled lip. Draw the foot vertically
  // before the flare so it reads even from above the drying comb.
  turn(x,0,[[.022,.174],[.038,.176,'ink'],[.088,.209,'underside','current'],
   [.106,.213,'ink'],[.106,.205,'ink'],[.106,.183,'chalk'],[.082,.183,'current']],sectors)(tint);
  top.polygon(edge,[[x-.14,.066,.084],[x-.095,.015,.084],[x+.132,.015,.084],[x+.08,.066,.084]]);
  top.polygon('chalk',[[x-.074,.139,.086],[x-.026,.092,.086],[x+.067,.092,.086],[x+.018,.139,.086]]);
 }
 // The ferrule rests on the near rim. The wet end is submerged.
 brush(front,(u,v,d)=>[-.159-.86*d+u,.347-.704*d,-.13+.207*d+v],'teal');
 // A brush left across a ridge. A shallow shadow ends at the lip.
 for(let i=0;i<6;i++){
  const u=-2.62+.106*i;
  top.rect('current',u,-.21,u+.061,.23,.008);
  top.rect('flight',u+.006,-.183,u+.04,.223,.009);
 }
 top.polygon('lavender',[[-2.519,-.207,.01],[-2.507,-.218,.01],[-2.092,.215,.01],
  [-2.102,.23,.01],[-2.165,.184,.01]]);
 // The butt touches the second ridge, the belly the fifth. Tilt
 // the shaft by their height difference, including the bristles.
 brush(front,(u,v,d)=>[-2.503+.966*d-.79*u,.018+.012*d/.371+v,.216-1.027*d-.65*u],'ocean');
 front.rect('ink',-2.801,-.923,2.801,-.065,.404);
 front.rect('current',-2.75,-.84,2.75,-.084,.405);
 for(const [x,hi,trays] of [[-2.70,-1.58],[-1.53,-.41],[-.36,1.236,true],[1.285,2.71]]){
  if(trays){
   paperStock(front,x,hi);
  }else{
   casework('ink',span(x,hi,-.806,-.14),.416,.405,true);
   front.rect('enamel',x+.023,-.782,hi-.023,-.159,.419);
   front.rect('lavender',x+.023,-.243,hi-.023,-.159,.421);
   front.rect('ink',x+.08,-.357,x+.40,-.269,.422);
   front.rect('paper',x+.103,-.303,x+.371,-.283,.424);
  }
 }
 rear.rect('ink',-2.801,-.923,2.801,-.065,.404);
 for(const [l,r] of [[-2.752,-.884],[-.845,.84],[.883,2.751]]){
  rear.rect('paper',l,-.842,r,-.134,.409);
  rear.rect('lavender',l,-.215,r,-.134,.411);
  rear.rect('current',l,-.798,r,-.74,.412);
 }
 // Look through the service side at the level in the rinse trap.
 // The brass witness should be just above the water. The filter
 // grating sits at the opposite end, behind the flat files.
 rear.polygon('ink',disc(1.405,-.46,.414,.215,20));
 rear.polygon('brass',disc(1.405,-.46,.416,.188,20));
 rear.polygon('current',disc(1.405,-.46,.418,.157,20));
 rear.polygon('teal',[[1.26,-.48,.420],[1.285,-.54,.420],[1.35,-.592,.420],
  [1.455,-.592,.420],[1.526,-.54,.420],[1.55,-.48,.420]]);
 rear.rect('gilt',1.26,-.453,1.386,-.437,.422);
 rear.rect('flight',1.468,-.448,1.478,-.359,.422);
 rear.polygon('current',[[1.77,-.354,.414],[1.714,-.451,.414],
  [1.74,-.49,.414],[1.785,-.49,.414],[1.82,-.451,.414]]);
 for(let i=0;i<7;i++){
  const l=-1.293-i*.096;
  rear.rect('ink',l,-.625,l+.049,-.396,.414);
 }
 for(const side of [-1,1]){
  const cheek=end(side);
  cheek.rect('ink',-.404,-.923,.404,-.079,2.805);
  cheek.rect('weft',-.357,-.833,.357,-.14,2.809);
  cheek.rect('gilt',-.314,-.758,.107,-.734,2.812);
  for(let n=0;n<5;n++){
   const v=-.45+n*.049;
   cheek.rect('ink',-.195,v,.263,v+.027,2.813);
  }
 }
}

function pigmentBench(bench,labels){
 const {front,top,casework}=bench;
 casework('cedar',[[-1.02,.006],[1.02,.006],[1.02,.174],[-1.02,.174]],.23,-.23);
 top.rect('tuck',-1.004,-.21,1.004,.219,.175);
 casework('ink',[[-.838,.009],[.838,.009],[.838,.155],[-.838,.155]],.295,.228,true);
 front.rect(labels.pigment,-.81,.021,.81,.146,.297);
}

// Eight brushes in two cups. The brass ferrules
// pick up the same highlight as the one on the proof.
function brushPots({front,turn}){
 for(const x of [.34,.72]){
  const teal=x===.34,base=teal?'current':'clay';
  turn(x,0,[[.209,.108],[.392,.112,base,teal?'weft':'cedar'],
   [.413,.116,'flight','underside'],[.43,.116,'chalk'],[.43,.099,'paper']],10)('ink');
  for(let n=0;n<4;n++){
   const first=x<.5;
   const dx=(n-1.5)*.069,d=n%2?.038:-.012;
   const rake=first ? n-1.8 : n-.8;
   const height=(first?[.82,1.04,.95,.69]:[.94,.87,.78,1.09])[n];
   const tip=(first?['gilt','current','current','gilt']:['current','clay','gilt','current'])[n];
   brush(front,(u,v,t)=>[x+dx*.51+rake*.124*t+u,.417+height*t,d-v+.035*t],tip,true);
  }
 }
}

// Mix from the same five colours as the jars. Clay and ochre
// both turn brown through the full ship's timber shade cut.
function paintSlip({front,top,turn}){
 top.rect('paper',-.304,-.151,.299,.062,.042);
 top.rect('gilt',-.277,-.181,-.225,-.121,.043);
 top.rect('gilt',.196,.04,.282,.089,.043);
 for(const [j,tone] of colours.entries()){
  const x=-.235+j*.112,v=[-.122,-.106,-.135,-.116,-.102][j];
  top.polygon(tone,[[x-.019,v,.044],[x+.018,v+.005,.044],
   [x+.025,-.058,.044],[x-.017,-.055,.044]]);
  turn(x,.04,[[.043,.045],[.053,.047,'ink'],[.065,.035,tone]],8)(tone);
 }
 brush(front,(u,v,t)=>[-.22+t,.051+u+t*.037,t*.06+v-.13],'current');
}
function sampleBoard({top,casework}){
 casework('walnut',[[-.325,.001],[.325,.001],[.325,.04],[-.325,.04]],.21,-.21);
 top.rect('cedar',-.322,-.206,.322,.206,.041);
}

// Native 1.25 m tables from Phase 6 and the end bays, plus
// the .8 m two-seat tops from Launch F. Coordinates are measured
// in the bow café's frame. The low tables in the recesses differ.
const tableSites=[
 [-2.6,-1],[2.6,-4],[5.5,-8.1],[-5.5,-8.1],[-13,5],
 [-4.4,3.6,true],[4.4,6.4,true],[14.6,6.4,true],[4.4,3.6,true]
];
function* tableSteps(shop){
 const page=colourTrials(shop);
 proofStand(shop,page.proof);
 for(const [z,x,small] of tableSites){
  const tool=pressingTool(shop,(u,h,d)=>shop.point(z-d,h,x+u));
  tableBase(tool,small,z===-2.6);
  if(z===-2.6)studyAtTable(tool);
  if(z===2.6){
   sketchbook(shop,page);
   coffeeBreak(tool);
   tallPot(tool);
  }
  if(!small)yield;
 }
 for(const [z,x,r] of alcoveTables){
  const tool=pressingTool(shop,(u,h,d)=>shop.point(z-d,h,x+u));
  occasionalTable(tool,r);
  if(z===-8)fanDeck(tool);
  if(x===-9.4)skyCard(tool);
 }
}
// The edge of the original board sits at .8 m. The binding folds
// around it and the dark lower lip stops a finger short of the surface.
function tableBase({front,rear,top,end},small,study){
 const w=small ? .4:.625,r=small ? .325:.5,p=small ? .125:.175;
 // The post slides into both collars. Keep the exposed steps at
 // the table edge, but leave the buried mating faces unprinted.
 function wrap(tone,x,z,b,t,lid,sole){
  for(const face of [front,rear])face.rect(tone,-x,b,x,t,z);
  for(const sign of [-1,1])end(sign).rect(tone,-z,b,z,t,x);
  if(lid)top.rect(tone,-x,-z,x,z,t);
  if(sole)top.polygon(tone,[[-x,-z,b],[-x,z,b],[x,z,b],[x,-z,b]]);
 }
 wrap('ink',p+.043,p+.042,.012,.067,true,false);
 wrap('ocean',p+.005,p+.005,.065,.685,false,false);
 wrap('ink',p+.071,p+.074,.68,.722,false,true);
 const line=p+.009;
 rear.rect('ripple',-p+.019,.079,p-.018,.668,line);
 front.rect('ripple',-p+.016,.079,p-.017,.668,line);
 for(const hand of [-1,1]){
  const side=end(hand);
  side.rect('current',-p+.012,.076,p-.013,.672,line);
  side.rect('brass',-p+.036,.601,p-.033,.621,line+.003);
 }
 wrap('ink',w+.013,r+.013,.695,.739,true,true);
 wrap('walnut',w+.011,r+.011,.739,.774,false,false);
 wrap('cedar',w+.011,r+.011,.774,.803,true,false);
 top.rect(study?'paper':'biscuit',-w+.013,-r+.013,w-.013,r-.013,.806);
}

// The little fold-out proof is legible from either seat at the
// mixing table. The extra stroke in the second pass is still wet.
function colourTrials(shop){
 const crop=shop.sheet(g=>{
  const shape=(tone,d,w)=>{
   if(w){
    g.strokeStyle=paint[tone];g.lineWidth=w;
    g.stroke(new Path2D(d));
   }else{
    g.fillStyle=paint[tone];
    g.fill(new Path2D(d));
   }
  };
  const block=(tone,x,y,w,h)=>{
   g.fillStyle=paint[tone];g.fillRect(x,y,w,h);
  };
  block('paper',0,0,268,128);
  block('ink',12,11,39,31);
  line(g,'03',31.5,27,35,22,{display:true,ink:paint.chalk});
  block('cedar',189,17,18,11);
  block('ocean',211,17,18,11);
  block('teal',233,17,18,11);
  // The two passes have different starts and a dry edge at the lift.
  shape('ocean','M15 53 Q63 42 118 48 L124 54 L111 55 L119 58 L109 61 Q74 58 33 66 L17 69 Z');
  shape('current','M15 77 Q83 58 132 65 L125 70 L133 72 Q63 74 27 92 L18 91 Z');
  shape('teal','M24 96 Q77 76 135 78 L133 87 L140 87 Q91 85 56 99 L58 102 L29 113 Z');
  shape('ripple','M27 95 Q66 82 95 81',2);
  shape('paper','M69 74 Q97 68 129 68',2);
  shape('ocean','M120 47 L132 48 M17 92 L24 92',2.5);
  // A pencil reminder, "less blue", in the remaining margin.
  g.save();
  g.translate(141,54);g.rotate(-.097);
  shape('ink','M9 1 Q0 25 4 25 Q7 25 13 18 C25 5 29 22 11 21 Q11 35 31 17 M43 14 Q39 10 34 14 Q30 18 38 21 Q44 27 31 28 M57 14 Q50 11 48 15 Q46 18 53 21 Q61 25 46 29',3.1);
  g.translate(18,33);
  shape('ink','M9 -1 L2 26 C4 16 16 8 16 16 C16 22 9 28 4 26 M29 -1 Q17 27 22 26 L30 21 M37 11 C27 29 36 33 47 11 Q40 28 47 25 L51 21 C64 0 73 18 54 21 Q55 31 73 21 M-3 35 L78 30',3);
  g.restore();
  // A second pair of pages, a few strides closer to the plants.
  // Leave the gutter clear for the staples and the page turn.
  g.save();
  g.translate(278,0);
  block('paper',0,0,234,128);
  block('chalk',5,6,108,116);
  block('chalk',121,6,108,116);
  block('ink',13,15,35,21);
  line(g,'04',30,26,28,16,{display:true,ink:paint.paper});
  block('clay',53,15,13,21);
  block('current',70,15,13,21);
  block('ocean',87,15,13,21);
  // Three quick trials before the brush lands.
  shape('current','M18 48 L87 40 L80 48 L93 48 L83 55 L17 68 Z');
  shape('teal','M21 73 Q48 64 94 59 L89 64 L98 66 Q65 68 16 84 Z');
  shape('clay','M18 90 Q55 76 88 74 L81 79 L92 80 Q75 81 17 105 Z');
  shape('chalk','M73 50 L82 50 M18 77 L27 75 M64 81 L84 78',2);
  // Two leaves held in reserve against a flat wash.
  shape('gilt','M134 23 L202 15 L209 48 L145 65 Z');
  shape('ocean','M164 96 Q130 79 130 31 Q157 63 164 96');
  shape('current','M169 95 Q142 47 161 12 Q183 52 169 95');
  shape('teal','M174 94 Q170 42 212 21 Q209 60 174 94');
  shape('teal','M165 98 Q145 67 127 71 Q132 93 165 98');
  shape('ocean','M179 96 Q192 59 222 54 Q213 79 179 96');
  shape('paper','M162 25 Q159 53 169 91 M203 32 Q184 51 176 79 M137 49 L150 76',2);
  shape('ink','M168 106 Q171 47 160 17 M159 91 L143 60 M171 99 Q176 65 190 47 M174 102 L199 74',2.3);
  shape('clay','M148 94 L195 91 L189 113 L156 116 Z');
  shape('walnut','M145 93 L196 90 L194 98 L145 101 Z');
  g.restore();
 });
 return {proof:crop(3,3,262,122),wash:crop(282,5,110,118),leaf:crop(398,5,110,118)};
}

// An easel small enough to fold flat on the worktop. Tilt the
// top away from the visitor and leave clear air between the legs.
function proofStand(shop,proof){
 const at=(u,v,d)=>shop.point(-2.455+.304*u-.953*d,.806+v,-.985+.953*u+.304*d);
 const face=pressingTool(shop,(u,v,d)=>at(u,v,d+.147-.36*v));
 const {front,rear,casework}=face;
 const slope=(a,b,c,e)=>[[a,b],[c,b],[c,e],[a,e]];
 casework('ink',[[-.395,.018],[.395,.018],[.395,.381],[.367,.408],
  [-.367,.408],[-.395,.381]],.001,-.028);
 front.rect('tuck',-.381,.035,.381,.394,.003);
 front.rect(proof,-.355,.051,.355,.379,.006);
 // The card is clamped above, and lifted just off the bottom ledge.
 for(const x of [-.106,.106]){
  casework('ocean',slope(x-.042,.357,x+.042,.423),.026,-.037);
  front.rect('brass',x-.032,.365,x+.032,.387,.028);
  rear.rect('gilt',x-.025,.37,x+.028,.391,.04);
 }
 casework('ocean',slope(-.406,.018,.406,.048),.049,-.03);
 front.rect('brass',-.37,.026,.37,.035,.052);
 rear.rect('cedar',-.364,.05,.364,.356,.032);
 rear.rect('walnut',-.361,.05,.361,.182,.034);
 const brace=pressingTool(shop,(u,v,d)=>at(u,v,d-.151+.32*v));
 for(const x of [-.267,.267]){
  brace.casework('ink',slope(x-.023,.006,x+.023,.377),.02,-.022);
  brace.rear.rect('brass',x-.014,.038,x+.013,.301,.024);
 }
 brace.casework('ocean',slope(-.288,.067,.288,.098),.021,-.023);
 const feet=pressingTool(shop,at);
 for(const x of [-.267,.267]){
  feet.casework('ink',slope(x-.054,.001,x+.054,.022),.191,-.192);
  feet.top.rect('teal',x-.035,-.048,x+.035,.062,.025);
 }
}

// The lid is off. The rim still shows how much of the mixture
// was wiped off the brush before the second pull.
function studyAtTable({front,top,casework,turn,disc}){
 const jar=-.431,d=.167;
 // Single direction from the mixing light, back and to the left
 // on the worktop. The two jaws and sheet throw one continuous cut.
 top.polygon('lavender',[[.104,-.061,.808], [.431,.104,.808],[.437,.278,.808],[.229,.445,.808],
  [-.511,.205,.808],[-.388,-.107,.808]]);
 top.polygon('lavender',disc(jar-.051,-d+.05,.808,.128,12));
 top.polygon('lavender',disc(-.414,-.356,.808,.08,10));
 turn(jar,d,[[.806,.091],[.825,.099,'ink'],[.852,.09,'paper','flight'],
  [1.006,.09,'current','weft'],[1.02,.083,'ocean'],[1.039,.08,'chalk','paper'],
  [1.044,.064,'brass'],[1.021,.063,'ink']],12)('teal');
 top.polygon('ripple',disc(jar+.01,-d-.003,1.023,.045,13));
 top.polygon('teal',disc(jar+.028,-d+.053,1.046,.014,8));
 front.rect('ink',jar-.049,.886,jar+.052,.971,d+.092);
 front.rect('paper',jar-.046,.891,jar+.049,.965,d+.093);
 front.rect('teal',jar-.034,.917,jar+.037,.94,d+.095);
 turn(-.405,.368,[[.806,.073],[.823,.078,'ocean'],[.829,.078,'paper'],
  [.83,.06,'brass'],[.819,.06,'current']],10)('ink');
 top.polygon('teal',disc(-.403,-.349,.82,.022,10));
 // A card under the wet brush protects the wood.
 const slip=[[-.287,.816,.248],[.282,.816,.389],[.336,.816,.149],[-.232,.816,.014]];
 front.polygon('lavender',slip.map(([x,h,z])=>[x-.009,h-.007,z-.01]));
 front.polygon('chalk',slip);
 top.polygon('teal',[[-.154,-.201,.818],[-.033,-.217,.818],[-.112,-.139,.818],[-.18,-.15,.818]]);
 top.polygon('current',[[-.163,-.186,.82],[.008,-.244,.82],[-.06,-.175,.82]]);
 brush(front,(u,v,t)=>[.266-.947*t,.825+v+.037*t,.28+u-.21*t],'teal');
}

// A small watercolour study of the plant at this table. Bow the
// two pages off the hinge so the ends read edge-on from the window.
function sketchbook(shop,page){
 const press=pressingTool(shop,(u,v,d)=>shop.point(2.528+.326*u-.945*d,.806+v,-3.86+.945*u+.326*d));
 const {front,top,casework}=press;
 top.rect('lavender',-.357,-.172,.302,.225,.002);
 casework('ocean',[[-.321,.002],[.321,.002],[.321,.017],[-.321,.017]],.191,-.191);
 const leaf=(print,a,b,c)=>{
  const shape=[[a,.015],[c,.015],[c,.046],[b,.068],[a,.046]];
  casework('flight',shape,.182,-.182);
  front.rect('biscuit',a+.002,.024,c-.006,.029,.184);
  const edge=(u,v,t,back)=>[u,v+.001,back?-.182:.182,t,+back];
  const l=[a,.046,0],m=[b,.068,(b-a)/(c-a)],r=[c,.046,1];
  front.polygon(print,[edge(...l,false),edge(...m,false),edge(...r,false),
   edge(...l,true),edge(...m,true),edge(...r,true)],[0,1,4,0,4,3,1,2,5,1,5,4]);
 };
 leaf(page.wash,-.309,-.116,-.006);
 leaf(page.leaf,.006,.111,.309);
 // Cloth marker trails over the bottom edge of the cover.
 top.rect('clay',-.006,-.257,.012,-.091,.051);
 front.polygon('clay',[[-.006,.009,.284],[.012,.009,.284],[.012,.051,.257],[-.006,.051,.257]]);
}
// One of the oat orders from the counter, already on its saucer.
function coffeeBreak(tool){
 const {turn,top,disc}=tool;
 const x=-.342,d=.218;
 top.polygon('lavender',disc(x-.033,-d+.026,.809,.146,14));
 turn(x,d,[[.806,.081],[.822,.134,'current','ocean'],
  [.829,.135,'teal'],[.83,.124,'paper'],[.818,.082,'paper']])('flight');
 demitasse(tool,x,d,.821);
}

// The narrow spout starts beneath the twist cap. Put the thumb grip
// above the widest part, so the bent handle stands clear of the body.
function tallPot({front,turn,top,casework,disc}){
 const x=-.304,d=-.211;
 top.polygon('lavender',[[x+.097,.247,.809],[x+.019,.354,.809],
  [x-.207,.414,.809],[x-.266,.297,.809],[x-.018,.138,.809]]);
 turn(x,d,[[.807,.107],[.823,.113,'ink'],[.839,.109,'paper'],
  [1.038,.093,'teal','current'],[1.055,.091,'brass'],[1.082,.068,'teal','current'],
  [1.176,.068,'paper','flight'],[1.187,.082,'ink'],[1.194,.079,'gilt'],[1.195,.065,'brass'],
  [1.202,.066,'ink'],[1.209,.055,'ocean'],[1.21,.027,'ocean'],[1.237,.027,'ink']],12)('teal');
 const outside=[[.062,1.177],[.16,1.177],[.187,1.15],[.187,.972],[.16,.948],[.093,.948]];
 const inside=[[.061,1.14],[.141,1.14],[.152,1.131],[.152,.989],[.141,.981],[.09,.981]];
 handle(front,(u,y,h)=>[x-u,y,d+h],outside,inside,.022,'ink','ocean');
 casework('ink',[[x+.061,1.146],[x+.125,1.18],[x+.119,1.193],[x+.061,1.187]],d+.024,d-.024);
 // Two enamel bands on the pour side use the flats of the flask.
 const stripe=(tone,lo,hi,end)=>{
  const pt=(j,y)=>{
   const a=Math.PI/6*(j+.5),r=.111-(y-.839)*.08;
   return [x+Math.cos(a)*r,y,d-Math.sin(a)*r];
  };
  for(let j=-4;j<end;j++)front.polygon(tone,[pt(j,lo),pt(j+1,lo),pt(j+1,hi),pt(j,hi)]);
 };
 stripe('paper',.987,1.012,-1);
 stripe('ink',.959,.972,-2);
}

// The prepared bow has two 520 mm square reservoir planters. Face
// each gauge towards its own table. The compact leaves still sprout
// from the original root, including the rim at +480 mm.
const reservoirs=[[-6.9,-4.6,1],[5.5,4.5,-1]];
function waterBoxes(shop){
 for(const [x,z,sign] of reservoirs){
  const {end,front,rear,top}=pressingTool(shop,
   (u,h,d)=>shop.point(z-u*sign,h,-x-d*sign));
  for(const face of [front,rear,end(1),end(-1)]){
   face.rect('ink',-.264,.012,.264,.484,.264);
   face.rect('flight',-.237,.087,.237,.42,.266);
   face.rect('ripple',-.235,.378,.235,.418,.268);
   face.rect('current',-.219,.033,.219,.061,.266);
  }
  // Recess the sight glass between the folded corners. Read the two
  // water levels against the brass high mark.
  front.rect('ink',.051,.089,.189,.396,.27);
  front.rect('ocean',.084,.114,.156,.362,.272);
  const level=sign>0?.298:.173;
  front.rect('teal',.084,.114,.156,level,.274);
  front.rect('chalk',.084,level-.017,.156,level,.275);
  front.rect('brass',.137,.313,.196,.337,.275);
  top.rect('ink',-.264,-.264,.264,.264,.484);
  top.rect('paper',-.231,-.23,.23,.231,.486);
  top.rect('walnut',-.211,-.211,.211,.211,.488);
 }
}

const blades=[
  [.4,.724,.188,.092,.006,.37],[1.78,.892,.137,.075,.014,-.18],
  [3.41,.94,.118,.084,.002,-.49],[4.76,.747,.205,.092,.035,.21],
  [-.36,.39,.309,.077,.107,.45],[1.48,.275,.287,.063,.137,-.25],
  [2.47,.536,.278,.081,.084,-.11],[3.58,.39,.312,.076,.113,.24],
  [4.33,.18,.292,.067,.141,.42],[5.28,.183,.305,.069,.121,-.44],
  [.84,.121,.288,.063,.146,.27],[2.68,.096,.281,.064,.137,-.38]
 ];
// Read the two pot positions from the intact room run. Bend each
// folded leaf from that stock centre. A narrow ink return runs up
// the outer edge of the longer leaves. The board behind the brush
// pots, the easel and the neighbouring displays have other owners.
function growingPoint(shop,room,centre,slot){
 const {x,y,z}=centre;
 const face=shop.face((u,v,d)=>[x+u,y-.46+v,z+d]);
 // One plane catches the light. Its fold and the reverse read
 // in a cooler tone from any seat. The compact run is two-sided.
 function blade(a,rise,reach,width,sweep,tilt,casting=false){
  const c=Math.cos(a),s=Math.sin(a),rim=casting?[]:null;
  const at=(distance,h,w)=>{
   const u=w*Math.cos(tilt),d=distance+w*Math.sin(tilt);
   return [d*c-u*s,h,d*s+u*c];
  };
  // This plant has no stems suspended in the air. Every blade
  // starts in the dark square and divides at the first shoulder.
  const spine=[at(.036,0,0),at(reach*.39,rise*.44+.54*sweep,0),
   at(reach*.68,rise*.805+sweep,0),at(reach,rise,0)];
  for(const side of [-1,1]){
   const flip=side<0,colour=flip?'current':'leaf';
   const edge=(f)=>[
    at(.043,.003,side*.014),
    at(reach*.39+width*.54,rise*.418+.54*sweep,side*width*f),
    at(reach*.731+width*.31,rise*.775+sweep,side*width*.812*f),
    spine[3]
   ];
   const rail=edge(1);
   const ix=[0,1,4,1,5,4,1,2,5,2,6,5,2,3,6];
   face.polygon(colour,[...spine,...rail.slice(0,3)],ix);
   if(rise>.4){
    const outside=edge(1.14);
    face.polygon('ink',[rail[1],rail[2],rail[3],outside[1],outside[2]],[0,1,3,1,4,3,1,2,4]);
    if(rim)rim.push(outside);
   }else if(rim)rim.push(rail);
  }
  if(rim)leafCast(shop,room,centre,[spine[0],rim[0][1],rim[0][2],spine[3],rim[1][2],rim[1][1]]);
 }
 // At the window end the sight line from the paint table runs
 // along the key. Two outer leaves cross it, one low and one high.
 // Keep both tips inside the old crown's horizontal envelope.
 for(const [n,[a,...shape]] of blades.entries()){
  if(slot===1&&n===6)blade(-.727,.72,.467,.102,.077,.11,true);
  else if(slot===1&&n===7)blade(2.41,.334,.463,.095,.12,-.09,true);
  else blade(a+slot*1.31,...shape);
 }
}

// The four existing Launch F tables in the side recesses are
// separate from the nine worktops. Keep the low tops at 470 mm.
// Each pair of pressed feet folds inward, leaving space for knees.
const alcoveTables=[[-8,7.2,.5],[-9,2.6,.4],[-9,-9.4,.4],[9,-7.6,.4]];
function occasionalTable({front,rear,top,casework,end},r){
 // Both laminations end inside the slab. Leave the inner contact
 // faces out, but retain the two exposed undersides of the step.
 function slab(tone,x,y,h,d){
  for(const face of [front,rear])face.rect(tone,-x,y,x,h,d);
  for(const sign of [-1,1])end(sign).rect(tone,-d,y,d,h,x);
  if(tone==='cedar')top.rect(tone,-x,-d,x,d,h);
  else top.polygon(tone,[[-x,-d,y],[-x,d,y],[x,d,y],[x,-d,y]]);
 }
 for(const hand of [-1,1]){
  const f=(r-.116)*hand;
  const foot=[[-.281,.013],[.281,.013],[.281,.038],[.259,.057],[-.259,.057],[-.281,.038]];
  casework('ink',foot,f+.044,f-.044);
  // The opening is real. The shallow stretcher joins both hoops.
  for(const leg of [-1,1]){
   const post=[[.18,.05],[.244,.05],[.284,.356],[.219,.356]];
   const edge=(leg<0?post.reverse():post).map(([u,h])=>[leg*u,h]);
   // The lower and upper ends disappear into the pressed foot
   // and the rim of the table. Fold just the four exposed faces.
   const pts=edge.flatMap(([x,y])=>[[x,y,f+.032],[x,y,f-.032]]);
   front.polygon('ocean',pts,[0,2,4,0,4,6, 1,5,3,1,7,5,
    2,3,5,2,5,4, 6,7,1,6,1,0]);
   const side=end(leg);
   const centre=-leg*f;
   const strip=(h,u)=>[centre+u,h,.247+.13*(h-.05)];
   side.polygon('ripple',[strip(.069,-.024),strip(.069,.024),strip(.332,.024),strip(.332,-.024)]);
  }
 }
 slab('current',.032,.021,.062,r-.115);
 slab('ink',.343,.347,.382,r-.012);
 slab('ocean',.356,.382,.417,r+.006);
 slab('cedar',.356,.417,.473,r+.006);
 top.rect('biscuit',-.332,-r+.023,.332,r-.023,.475);
 for(const hand of [-1,1]){
  const side=end(hand);
  side.rect('brass',-.101,.389,.108,.402,.358);
 }
}

// Trying four colours against the glass. All the strips turn
// on the same rivet. Leave the unused half of the top clear.
function fanDeck({top,disc,turn}){
 const x=-.119,z=.173;
 for(const [i,name] of ['current','teal','gilt','clay'].entries()){
  const a=-.32+.371*i,c=Math.cos(a),s=Math.sin(a),y=.479+.003*i;
  const patch=(tone,l,r,w,v)=>{
   const pt=(u,d)=>[x+u*c+d*s,z+u*s-d*c,v];
   top.polygon(tone,[pt(-w,r),pt(w,r),pt(w,l),pt(-w,l)]);
  };
  patch('ocean',-.053,.438,.068,y);
  patch('paper',-.045,.43,.06,y+.001);
  patch(name,.134,.419,.054,y+.002);
 }
 turn(x,-z,[[.475,.03],[.476,.034,'brass'],[.492,.036,'ink']],9)('ink');
 top.polygon('brass',disc(x,z,.493,.027));
 top.polygon('paper',disc(x,z,.494,.012));
}

// Clamp the short end. Leave a band of bare paper on all four
// sides of the samples so the keeper never clips a colour.
function skyCard({top,disc}){
 top.rect('lavender',-.246,-.247,.168,.302,.478);
 top.rect('ocean',-.232,-.258,.184,.283,.481);
 top.rect('paper',-.209,-.228,.161,.26,.484);
 top.rect('ink',-.079,-.155,.131,.23,.486);
 top.polygon('clay',disc(.026,.035,.488,.089,24));
 top.polygon('garnet',[[.024,-.038,.49],[.087,.022,.49],[.056,.044,.49],[-.035,-.002,.49]]);
 top.polygon('gilt',[[.01,.077,.49],[.103,.058,.49],[.089,.092,.49],[.026,.115,.49]]);
 for(const [i,tone] of ['gilt','clay','garnet'].entries()){
  const a=.133-i*.136;
  top.rect(tone,-.179,a,-.109,a+.086,.488);
 }
 // One folded spring and the two shoulders of its hinge.
 top.rect('ink',-.138,-.249,.09,-.182,.487);
 top.rect('brass',-.122,-.234,.074,-.192,.489);
 top.rect('gilt',-.122,-.206,.074,-.192,.491);
 top.rect('walnut',-.073,-.249,.025,-.215,.493);
}
