import {paint} from '../album.js';
import {line} from './liner-type.js';
import {roomEnamel} from './room-enamel.js';

const COLOUR_WORKS='nose-commons-03';
const stock=['ink','ocean','weft','current','ripple','teal','frost','paper',
 'chalk','enamel','flight','underside','lavender','cedar','walnut','brass',
 'gilt','clay','tuck','biscuit','garnet','lit','opal','warmPool'];

export function* colourWorksSteps(rooms,bands,compact){
 const room=rooms.find(r=>r.id===COLOUR_WORKS);
 if(!room)return [];
 const shop=roomEnamel(room,bands,compact,stock,{},true);
 if(!shop)return [];
 const tool=counterTool(shop,(u,v,d)=>shop.point(9.05-d,.97+v,5+u));
 const print=instrument(shop);
 shoulder(tool);
 fascia(tool,print);
 yield;
 pour(tool);
 hopper(tool);
 return shop.finish().map(page=>({...page,printed:true}));
}
export function colourWorks(rooms,bands){
 const steps=colourWorksSteps(rooms,bands,false);
 let a=steps.next();
 while(!a.done)a=steps.next();
 return a.value;
}

// The front of the counter faces -Z. In the room frame, u increases
// along the counter to the customer's right, and d towards the customer.
// The returned edges and the enamel inlays all draw on one page.
function counterTool(shop,at){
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
 const edge=[[-.607,0],[.607,0],[.607,.601],[.595,.635],
   [.568,.661],[.511,.677],[-.511,.677],[-.568,.661],[-.595,.635],[-.607,.601]];
 casework('ink',edge,.009,-.72);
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
  side.rect('paper',b-.027,.418,b+.555,.567,.622);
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
function fascia({front,casework,disc},print){
 const u=-.422,v=.54;
 front.pressing('ink',disc(u,v,.18,.125,24),.154);
 front.polygon(print.meter,disc(u,v,.181,.121,24).map(([x,y,z])=>[x,y,z,.5+(x-u)/.242,.5+(y-v)/.242]));
 for(const [x,s] of [[-.152,print.cup],[.127,print.pair]]){
  front.pressing('ink',[[x-.116,.457,.177],[x+.115,.457,.177],
   [x+.12,.468,.177],[x+.12,.594,.177],[x+.11,.606,.177],
   [x-.108,.606,.177],[x-.121,.593,.177],[x-.121,.468,.177]],.153);
  front.rect(s,x-.105,.486,x+.106,.59,.18);
  front.rect('flight',x-.088,.47,x+.088,.479,.18);
 }
 front.rect('ink',.264,.47,.306,.598,.159);
 front.rect('lit',.272,.502,.298,.587,.161);
 // The ticket curls away from its rail, clear of the switches.
 const order=[[.347,.383],[.56,.407],[.538,.6],[.325,.576]];
 front.polygon('brass',order.map(([x,y])=>[x-.01,y-.007,.16]));
 front.polygon(print.order,order.map(([x,y],i)=>[x,y,.191-(i>1 ? .021 : 0),+(i===1||i===2),+(i>1)]));
 casework('ink',[[.407,.568],[.479,.568],[.485,.625],[.399,.625]],.179,.154,true);
 front.rect('brass',.408,.582,.475,.61,.181);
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
 for(let i=0;i<5;i++){
  const pt=(path,j,z)=>[x+path[j][0],y+path[j][1],d+z];
  const a=i,b=i+1,h=.011;
  front.polygon('paper',[pt(outer,a,h),pt(outer,b,h),pt(inner,b,h),pt(inner,a,h)]);
  front.polygon('flight',[pt(outer,b,-h),pt(outer,a,-h),pt(inner,a,-h),pt(inner,b,-h)]);
  front.polygon('paper',[pt(outer,a,h),pt(outer,a,-h),pt(outer,b,-h),pt(outer,b,h)]);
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
   [.354,.086,'ink'],[.376,.086,'ocean']]);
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
// the left and right cup marks are etched into the two different keys.
// Leave the last 136 pixels clear for the order ticket in the clip.
function instrument(shop){
 const crop=shop.inset(g=>{
  g.scale(4/3,1);
  const disk=(x,y,r,t)=>{g.fillStyle=paint[t];g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()};
  const pen=(svg,w,t='ink')=>{g.lineWidth=w;g.strokeStyle=paint[t];g.stroke(new Path2D(svg))};
  const fill=(x,y,w,h,t)=>{g.fillStyle=paint[t];g.fillRect(x,y,w,h)};
  const a=t=>Math.PI*(.74+1.52*t);
  fill(0,0,384,128,'ink');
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
  // Enamel legends, drawn front-on. Reuse the two cup cuts on
  // the second head without another layer or an extra material.
  for(let j=0;j<2;j++){
   const top=7+j*59;
   fill(132,top,108,55,'ocean');
   g.save();g.translate(132,top);
   for(let k=0;k<=j;k++){
    g.save();g.translate(54+(k-j/2)*46,28);g.scale(j ? .87:1.06,j ? .87:1.06);
    pen('M-14 -6 H10 L9 1 Q8 10 -2 10 Q-12 10 -13 1 Z M10 -4 Q22 -5 17 2 Q15 5 10 5 M-18 14 H15',3,'chalk');
    pen('M-7 -10 l1 -5 M1 -10 l2 -6',2.5,'gilt');
    g.restore();
   }
   g.restore();
  }
  fill(244,0,140,128,'chalk');
  g.save();g.translate(250,8);
  for(let i of [15,62,97])fill(2,i,122,1.5,'biscuit');
  // Written on the receipt carbon. Two oat drinks, one ticked off.
  pen('M19 28 C9 21 1 56 13 54 C23 56 31 22 18 28 M26 54 L41 28 L43 54 M32 46 L46 44 M50 28 L72 26 M62 28 L57 53',3.6);
  pen('M77 36 L90 48 M77 49 L91 35 M98 35 C101 22 124 21 114 36 L97 52 L117 51',3.7);
  pen('M13 70 H30 V87 H13 Z M74 69 L92 68 L91 85 L74 87 Z',2.1,'cedar');
  pen('M10 76 L21 85 L39 64',4,'current');
  g.restore();
 });
 const tile=(x,y,w,h)=>crop(x*4/3,y,w*4/3,h);
 return {meter:tile(1,1,126,126),cup:tile(134,9,104,51),pair:tile(134,68,104,51),order:tile(247,4,133,120)};
}
