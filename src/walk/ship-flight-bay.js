import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';

// All origins below are native fixture pivots. Forward is local -Z, including
// the two banks of benches that face opposite ways in the service workshops.
const stations={'d01-new-2':'wheel','d01-launch-d-04':'meter','d01-launch-d-15':'coil','d01-launch-d-27':'pressure'};
const flightDeck=new Set(['rover_body','rover_canopy','rover_wheel','suit_locker','suit_body','suit_helmet','suit_visor','suit_hanger','suit_arm','suit_leg','suit_boot']);
const lounge=new Set(['sofa_plinth','sofa_arm','low_table','seat_cushion','seat_back','bookshelf_body','bookshelf_shelf','book_spine','pendant_shade','plant_pot']);
export const fieldPart=n=>n==='P4_tool'||flightDeck.has(n.slice(3));
export function fieldRecipe(id,name){
 if(!name.startsWith('P4_'))return;
 const n=name.slice(3);
 if(id==='d01-new-4'&&lounge.has(n))return n;
 if(id==='d01-new-2'&&flightDeck.has(n))return n;
 if(stations[id]&&(n==='tool'||n==='tool_panel'))return stations[id]+(n==='tool'?'Kit':'Bench');
}
const V=T.Vector3,pi=Math.PI,sides=[-1,1];
function oval(p,x,y,z,a,b,c,k){
 p.solid(new T.SphereGeometry(1,20,12).scale(a,b,c).translate(x,y,z),k);
}
function ring(p,x,y,z,r,t,k,side=false,n=24){
 const g=new T.TorusGeometry(r,t,5,n);if(side)g.rotateY(pi/2);
 p.solid(g.translate(x,y,z),k);
}
function tyre(p){
 const {solid,roll}=p;
 // Rounded shoulder, two staggered rows of chevrons and a recessed six-stud rim.
 const section=[[.21,-.163],[.31,-.181],[.369,-.16],[.392,-.101],[.398,0],[.392,.101],[.369,.16],[.31,.181],[.21,.163],[.21,-.163]];
 solid(new T.LatheGeometry(section.map(([r,h])=>new T.Vector2(r,h)),28).rotateZ(-pi/2),'softblack');
 roll(0,0,0,.23,.334,'graphite','x',.23,24);
 for(const s of sides){
  ring(p,s*.171,0,0,.276,.009,'nickel',true);
  ring(p,s*.169,0,0,.213,.017,'aluminium',true);
  roll(.172*s,0,0,.134,.043,'amber','x',.134,12);
  roll(.194*s,0,0,.083,.034,'graphite','x',.083,8);
  roll(.214*s,0,0,.045,.013,'stainless','x',.045,6);
  for(let i=0;i<6;i++){
   const a=i*pi/3;
   roll(s*.177,Math.sin(a)*.165,Math.cos(a)*.165,.019,.027,'stainless','x',.019,6);
  }
  for(let i=0;i<24;i++){
   const a=i*pi/12;
   solid(new T.BoxGeometry(.166,.039,.064).rotateY(.41*s).rotateZ(-.108*s).translate(s*.076,.399,0).rotateX(a),i%3?'softblack':'graphite');
  }
 }
}
function chassis(p){
 const {box,roll,edge,link}=p;
 box(0,-.128,0,1.64,.433,2.77,'graphite',.136);
 box(0,.078,0,2.04,.366,3.01,'enamel',.119);
 box(0,.247,-.103,1.846,.147,2.539,'flightBlue',.063);
 for(const s of sides){
  for(const z of [-.9,1]){
   roll(s*.909,-.24,z,.098,.328,'nickel','x');
   for(const q of sides)link([s*.665,-.19,z+q*.32],[s*1.08,-.24,z],.039,'aluminium');
   // Formed splash guard over the tyre, with a rolled leading edge.
   const guard=[[-.532,.011],[-.379,.238],[-.255,.299],[.252,.299],[.374,.246],[.514,.015]];
   for(let i=1;i<guard.length;i++){
    const [a,b]=guard[i-1],[c,d]=guard[i];
    p.solid(new T.BoxGeometry(.491,.062,Math.hypot(c-a,d-b)+.022).rotateX(-Math.atan2(d-b,c-a)).translate(s*1.113,(b+d)/2,z+(a+c)/2),'flightBlue');
    link([s*1.359,b+.01,z+a],[s*1.359,d+.01,z+c],.016,'aluminium');
   }
  }
  box(s*1.013,.016,.055,.089,.338,.856,'graphite',.027);
  box(s*1.061,.058,.053,.025,.209,.738,'amber',.01);
  for(let j=0;j<6;j++)box(s*1.078,.06,-.177+j*.091,.023,.119,.04,'graphite');
  box(s*1.125,-.205,.059,.326,.058,.828,'perforated',.02);
  roll(s*1.282,-.188,.06,.027,.799,'stainless','z');
  for(const q of sides)roll(s*1.003,-.154,.057+q*.326,.027,.356,'nickel','x');
  box(s*.646,.097,-1.492,.523,.217,.096,'graphite',.04);
  for(let j=0;j<2;j++){
   const x=s*(.524+j*.217);
   roll(x,.109,-1.551,.094,.048,'nickel','z',.094,12);
   roll(x,.109,-1.582,.073,.021,j?'amber':'opal','z',.073,12);
  }
  box(s*.721,.067,1.487,.349,.112,.067,'red',.027);
  box(s*.723,.07,1.523,.264,.047,.012,'amber');
  edge([new V(s*.892,-.203,-1.383),new V(s*.868,-.17,-1.593),new V(s*.678,-.16,-1.625),new V(s*.482,-.16,-1.624),new V(s*.356,-.271,-1.527)],.047,'aluminium');
  box(.42*s,.383,.996,.749,.343,.758,'cobalt',.054);
  box(.42*s,.554,.996,.762,.092,.78,'aluminium',.033);
  for(const q of sides){
   box(.42*s+.212*q,.463,.996,.062,.296,.801,'flightBlue',.011);
   box(.42*s+.212*q,.449,1.405,.069,.11,.028,'amber');
  }
 }
 box(0,.048,-1.502,.704,.265,.055,'vents',.023);
 box(0,-.21,-1.486,.724,.243,.253,'nickel',.047);
 roll(0,-.192,-1.603,.083,.509,'softblack','x');
 for(let i=0;i<11;i++)roll(-.203+i*.041,-.192,-1.603,.089,.031,'aluminium','x',.089,8);
 box(0,.041,1.503,.755,.201,.025,'perforated');
 roll(0,-.184,1.48,.047,1.87,'stainless','x');
 for(const s of sides)box(s*.569,-.189,1.371,.081,.077,.243,'graphite');
}
function cab(p){
 const {box,link,roll,solid}=p;
 // The four chamfered glass faces share a sill and narrow at the roof.
 const ringAt=(a,b,y,offset)=>[[-a+.167,-b],[a-.167,-b],[a,-b+.167],[a,b-.167],[a-.167,b],[-a+.167,b],[-a,b-.167],[-a,-b+.167]].map(([x,z])=>new V(x,y,z+offset));
 const foot=ringAt(.908,.89,-.325,-.084),brow=ringAt(.77,.659,.323,.025);
 for(let i=0;i<8;i++){
  const j=(i+1)%8;
  p.sweep([[foot[i],foot[j]],[brow[i],brow[j]]],i%2?'flightBlue':'blackglass');
  link(foot[i].toArray(),brow[i].toArray(),.039,'stainless');
  link(foot[i].toArray(),foot[j].toArray(),.045,'graphite');
  link(brow[i].toArray(),brow[j].toArray(),.04,'graphite');
 }
 box(0,-.358,-.067,1.877,.126,1.847,'enamel',.06);
 box(0,.366,.029,1.737,.128,1.463,'enamel',.06);
 box(0,.436,.097,1.25,.048,.934,'perforated',.019);
 link([0,-.312,-.982],[0,.317,-.648],.028,'flightBlue');
 for(const s of sides){
  link([s*.14,-.293,-.982],[s*.522,-.222,-.944],.013,'stainless');
  link([s*.554,-.27,-.968],[s*.343,-.061,-.858],.017,'graphite');
  link([s*.92,-.194,-.58],[s*1.081,.109,-.58],.019,'graphite');
  box(s*1.095,.12,-.581,.195,.237,.078,'graphite',.031);
  box(s*1.095,.12,-.539,.15,.198,.016,'stainless');
  box(s*.511,.353,-.717,.474,.076,.081,'flightBlue',.022);
  box(s*.511,.353,-.76,.402,.039,.009,'opal');
  roll(s*.688,.474,.46,.089,.138,'amber');
  roll(s*.688,.454,.46,.098,.064,'graphite');
  solid(new T.BoxGeometry(.028,.643,.032).rotateZ(s*.213).translate(s*.848,0,-.092),'graphite');
 }
 roll(0,.535,.055,.054,.202,'graphite');
 box(0,.689,.055,.541,.191,.237,'flightBlue',.043);
 for(const x of [-.139,0,.139]){
  roll(x,.698,-.078,.063,.069,'stainless','z');
  roll(x,.698,-.121,.049,.022,'blackglass','z');
 }
 link([.68,.429,.221],[.793,1.038,.316],.011,'graphite');
 roll(.793,1.025,.316,.024,.059,'amber');
}

function pressureSuit(p,key){
 const {box,roll,lathe,link,solid,edge}=p;
 if(key==='suit_helmet'){
  oval(p,0,-.007,0,.316,.299,.291,'enamel');
  roll(0,-.265,0,.243,.092,'nickel');
  roll(0,-.228,0,.248,.035,'flightBlue');
  for(const s of sides){
   roll(s*.302,-.01,0,.122,.062,'graphite','x');
   roll(s*.337,-.01,0,.098,.022,'amber','x');
   roll(s*.351,-.01,0,.066,.013,'aluminium','x',.066,8);
   box(s*.258,.161,-.113,.106,.102,.172,'graphite',.026);
   box(s*.258,.161,-.201,.071,.057,.013,'opal',.006);
  }
 }else if(key==='suit_visor'){
  oval(p,0,.003,.082,.285,.214,.167,'graphite');
  oval(p,0,.004,.055,.27,.199,.154,'amber');
  oval(p,0,.005,.036,.258,.184,.148,'blackglass');
  const pts=[];
  for(let i=0;i<=8;i++){
   const x=-.157+i*.024;
   pts.push(new V(x,.119,-.148*Math.sqrt(1-(x/.258)**2-(.114/.184)**2)+.034));
  }
  edge(pts,.005,'aluminium');
 }else if(key==='suit_body'){
  box(0,.063,.138,.604,.736,.244,'flightBlue',.067);
  lathe(0,0,0,[[0,-.413],[.246,-.404],[.315,-.33],[.269,-.093],[.326,.136],[.317,.263],[.264,.363],[.21,.411],[0,.412]],'enamel',24);
  for(const s of sides){
   oval(p,s*.269,.194,0,.158,.162,.176,'enamel');
   box(s*.194,.176,-.216,.061,.393,.082,'coalCloth',.021);
   box(s*.191,.134,-.271,.066,.094,.034,'amber',.012);
   roll(s*.232,-.203,-.174,.072,.102,'flightBlue','z');
   roll(s*.232,-.203,-.238,.056,.036,'amber','z');
   edge([new V(s*.232,-.203,-.244),new V(s*.263,-.277,-.309),new V(s*.352,-.287,-.302),new V(s*.367,-.157,-.242),new V(s*.294,.172,-.167)],.022,'nickel');
  }
  roll(0,-.132,0,.294,.103,'flightBlue');
  box(0,-.14,-.291,.147,.11,.05,'aluminium',.012);
  box(0,.112,-.285,.349,.257,.133,'graphite',.033);
  box(0,.117,-.353,.319,.222,.027,'stainless',.011);
  box(.042,.154,-.37,.181,.092,.017,'monitor');
  for(let i=0;i<4;i++)roll(-.093+i*.067,.053,-.375,.021,.02,i===3?'amber':'graphite','z',.021,8);
  roll(-.094,.152,-.373,.047,.018,'gauge','z');
  roll(0,.369,0,.254,.04,'amber');
 }else if(key==='suit_arm'||key==='suit_leg'){
  const leg=key==='suit_leg',r=leg?.143:.119;
  roll(0,-.021,0,r*.86,.602,'creamCloth','y',r);
  oval(p,0,.176,0,r*1.1,.181,r*1.08,'enamel');
  for(let i=0;i<6;i++)roll(0,-.078+i*.028,0,r+.006,.022,i%2?'stainless':'aluminium','y',r,12);
  roll(0,.126,0,r*1.103,.059,'amber');
  roll(0,-.162,0,r,.146,'enamel','y',r+.009);
  roll(0,-.26,0,r*1.009,.068,'graphite');
  roll(0,-.218,0,r*1.03,.026,'amber');
  if(leg)box(0,-.035,-.133,.186,.178,.058,'flightBlue',.027);
  else{
   oval(p,0,-.354,-.014,.096,.137,.103,'enamel');
   oval(p,0,-.34,-.089,.055,.084,.05,'coalCloth');
   box(0,.226,-.123,.094,.083,.023,'flightBlue',.01);
   for(let j=-1;j<=1;j++)box(j*.022,.226,-.137,.01,.045,.006,'amber');
  }
 }else if(key==='suit_boot'){
  box(0,.032,-.011,.268,.159,.386,'graphite',.053);
  box(0,-.049,-.008,.28,.057,.397,'softblack',.024);
  for(let i=-2;i<=2;i++)box(0,-.079,i*.071,.254,.024,.03,'nickel');
  box(0,.049,-.121,.261,.114,.185,'aluminium',.034);
 }else if(key==='suit_hanger'){
  for(const s of sides){
   link([s*.492,-.171,.201],[s*.492,.047,-.111],.023,'nickel');
   box(.492*s,.052,-.275,.062,.042,.362,'amber',.014);
  }
  box(0,.063,-.478,1.104,.066,.161,'graphite',.025);
  box(0,.033,-.492,.981,.014,.104,'opal');
 }else{
  box(0,-.019,.059,1.63,2.305,.494,'flightBlue',.074);
  box(0,0,-.186,1.472,2.119,.089,'perforated',.042);
  box(0,-1.113,-.123,1.637,.13,1.166,'graphite',.047);
  box(0,-1.049,-.49,1.473,.052,.594,'perforated',.021);
  for(const s of sides){
   box(s*.769,-.006,-.224,.117,2.263,.354,'stainless',.041);
   box(s*.73,.065,-.409,.028,1.779,.021,'opal');
   box(s*.774,-.822,-.412,.068,.362,.018,'amber');
   roll(s*.598,.018,-.277,.074,1.843,'nickel');
   for(const t of sides)roll(s*.598,.013+t*.829,-.277,.092,.089,'graphite');
   box(s*.65,.217,-.373,.135,.335,.054,'graphite',.018);
   box(s*.65,.235,-.404,.101,.229,.013,'monitor');
  }
 }
}
function service(p,key,w){
 const {box,link,roll,edge}=p,wide=key==='wheelBench',half=w*.5;
 const finish=wide?'amber':key==='meterBench'?'cobalt':key==='coilBench'?'red':'petrol';
 box(0,0,0,w,1.089,.074,'perforated');
 box(0,0,.048,w-.206,.954,.027,'flightBlue',.012);
 box(0,.319,.066,w-.272,.031,.013,finish);
 for(const s of sides){
  box(s*.488,-.054,.067,.804,.483,.022,'vents');
  box(s*.488,-.354,.069,.817,.028,.026,'aluminium');
 }
 for(const s of sides){
  box(s*(half-.058),-.1,0,.099,1.282,.131,'flightBlue',.018);
  box(s*(half-.058),-.708,-.101,.154,.063,.328,'nickel',.017);
  box(s*(half-.056),.114,-.068,.046,.642,.01,finish);
  box(0,s*.518,0,w,.086,.099,'aluminium',.019);
 }
 box(0,.508,-.112,w,.089,.233,finish,.022);
 box(0,.461,-.133,w-.216,.013,.117,'opal');
 box(0,-.731,-.433,w-.114,.02,.724,'coalCloth');
 // Label rail, horizontal socket rack and shallow parts bins.
 for(let i=-1;i<=1;i++){
  box(i*(wide?.9:.7),.343,-.042,.361,.089,.023,'flightBlue');
  box(i*(wide?.9:.7),.341,-.056,.319,.062,.009,'manifest');
 }
 box(0,-.432,-.116,w-.177,.054,.208,'graphite',.014);
 for(let i=0;i<9;i++){
  const x=half-.246-i*.086;
  roll(x,-.355,-.131,.029,.089+i*.006,'stainless','y',.029,8);
  roll(x,-.311+i*.003,-.131,.019,.007,'graphite','y',.019,6);
 }
 box(-half+.477,-.378,-.143,.608,.108,.135,finish,.015);
 for(let i=0;i<4;i++)box(-half+.268+i*.135,-.322,-.145,.103,.02,.082,'graphite');
 if(wide){
  // Axle and a spare rim laid flat on the assembly mat.
  roll(-.812,-.612,-.536,.337,.207,'graphite','y',.337,24);
  roll(-.812,-.501,-.536,.263,.053,'stainless','y',.263,24);
  roll(-.812,-.466,-.536,.173,.044,'nickel');
  for(let i=0;i<8;i++)roll(-.812+Math.cos(i*pi/4)*.208,-.475,-.536+Math.sin(i*pi/4)*.208,.028,.026,'graphite','y',.028,6);
  for(const s of sides)box(.667+s*.298,-.623,-.544,.147,.214,.39,'cobalt',.039);
  roll(.667,-.493,-.544,.087,1.059,'stainless','x');
  for(let i=-3;i<=3;i++)roll(.667+i*.043,-.493,-.544,.171,.029,'nickel','x',.171,12);
 }else if(key==='meterBench'){
  box(.465,-.56,-.481,.712,.323,.457,'aluminium',.028);
  box(.465,-.555,-.717,.681,.271,.022,'flightBlue');
  box(.562,-.555,-.735,.418,.213,.019,'spectrum');
  for(let j=0;j<2;j++)roll(.234,-.623+j*.132,-.753,.044,.071,j?'amber':'stainless','z',.044,8);
  box(-.524,-.698,-.519,.672,.042,.362,'circuit');
  for(let i=0;i<3;i++)box(-.324-i*.179,-.655,-.525,.113,.052,.134,'graphite');
  edge([new V(.141,-.618,-.747),new V(.02,-.644,-.841),new V(-.157,-.637,-.763),new V(-.285,-.617,-.53)],.012,'red');
 }else if(key==='coilBench'){
  for(let i=0;i<3;i++){
   const x=-.651+i*.285;
   roll(x,-.541,-.501,.102,.321,'red');
   for(let j=-3;j<=3;j++)roll(x,-.54+j*.037,-.501,.109,.02,'amber','y',.109,12);
   for(const s of sides)roll(x,-.544+s*.156,-.501,.132,.034,'flightBlue');
  }
  roll(.513,-.51,-.544,.203,.396,'cobalt','x');
  for(const s of sides)roll(.513+s*.208,-.51,-.544,.218,.041,'nickel','x');
  roll(.513,-.51,-.544,.087,.747,'stainless','x');
 }else{
  box(0,-.676,-.49,1.846,.086,.457,'flightBlue',.027);
  for(const x of [-.618,0,.618]){
   roll(x,-.503,-.504,.154,.247,'stainless');
   roll(x,-.411,-.504,.16,.058,'petrol');
   roll(x,-.29,-.497,.036,.212,'brass');
   roll(x,-.163,-.526,.149,.104,'graphite','z');
   roll(x,-.163,-.592,.127,.034,'gauge','z');
  }
  roll(0,-.535,-.477,.047,1.68,'brass','x');
 }
}
function tools(p,key){
 const {box,roll,link}=p;
 if(key==='wheelKit'||key==='meterKit'){
  for(const s of sides){
   const x=s*.094;
   link([x,-.228,0],[x,.147,0],.024,'aluminium');
   box(x,-.131,-.002,.079,.259,.079,'amber',.014);
   if(key==='wheelKit'){
    ring(p,x,.201,0,.061,.022,'stainless',false,10);
    box(x,.201,.023,.082,.053,.085,'graphite');
   }else{
    box(x,.131,0,.123,.222,.104,'stainless',.022);
    box(x,.148,-.058,.092,.104,.021,'blackglass');
    roll(x,.044,-.061,.029,.031,'graphite','z',.029,8);
   }
  }
 }else{
  box(0,-.013,0,.214,.454,.09,'flightBlue',.027);
  box(0,-.004,-.054,.186,.408,.052,key==='coilKit'?'red':'petrol',.023);
  box(0,.101,-.087,.147,.144,.016,key==='coilKit'?'spectrum':'gauge');
  for(const s of sides)roll(s*.05,-.126,-.093,.032,.031,'stainless','z',.032,8);
 }
}

function readyRoom(p,key,w,h,d){
 const {box,roll,pad,lathe,link,edge}=p;
 if(key==='sofa_plinth'){
  box(0,-.105,0,1.817,.21,.667,'graphite',.051);
  box(0,-.013,0,2.12,.21,.803,'flightBlue',.057);
  box(0,.086,0,2.147,.04,.812,'amber',.018);
  box(0,.147,0,2.083,.099,.806,'ocean',.038);
  box(0,.471,.344,2.009,.717,.147,'flightBlue',.065);
  for(let i=-3;i<=3;i++)box(i*.252,.449,.419,.221,.497,.024,'perforated',.011);
  for(const x of [-.48,.48]){
   pad(x,.577,.253,.91,.217,.487,'ocean',-1.405);
   box(x,.187,0,.931,.072,.751,'midnight',.029);
  }
  pad(0,.445,.134,.255,.194,.424,'ochre',-1.12);
 }else if(key==='sofa_arm'){
  box(0,-.014,0,.185,.466,.804,'flightBlue',.049);
  pad(0,.237,0,.208,.106,.807,'ocean');
  box(0,.173,-.011,.19,.023,.8,'amber',.01);
  box(0,.036,-.403,.092,.134,.012,'stainless');
 }else if(key==='seat_cushion'){
  pad(0,.014,-.022,.796,.175,.69,'ocean');
  box(0,-.038,-.02,.786,.096,.679,'midnight',.044);
 }else if(key==='seat_back'){
  box(0,.003,.01,w,h,d,'flightBlue',.041);
  pad(0,.01,-.064,.62,.187,.477,'ocean',-1.475);
  for(const s of sides)box(s*.185,.008,.064,.03,.324,.013,'amber');
 }else if(key==='low_table'){
  for(const s of sides){
   box(s*.379,-.241,0,.081,.368,.398,'flightBlue',.026);
   box(s*.379,-.416,0,.181,.048,.47,'stainless',.017);
  }
  box(0,-.013,0,w,.094,d,'flightBlue',.039);
  box(0,.031,0,w,.021,d,'aluminium',.009);
  box(0,.054,0,w-.02,.032,d-.013,'oak',.012);
  box(-.18,.093,-.016,.451,.037,.32,'graphite',.013);
  box(-.18,.113,-.016,.421,.006,.286,'nav');
  for(const s of sides){
   const x=.292+.07*s,z=s*.137;
   roll(x,.082,z,.112,.02,'midnight');
   lathe(x,.094,z,[[.058,0],[.079,.027],[.081,.162],[.072,.166],[.07,.142],[0,.142]],'enamel',16);
   roll(x,.239,z,.068,.004,'walnut');
   roll(x,.127,z,.08,.028,'amber');
   edge([new V(x+.074,.216,z),new V(x+.124,.208,z),new V(x+.127,.149,z),new V(x+.074,.14,z)],.011,'stainless');
  }
 }else if(key==='bookshelf_body'){
  box(0,.156,.153,w,h+.312,.146,'perforated',.029);
  for(const s of sides){
   box(s*1.164,.178,-.053,.101,2.43,.581,'flightBlue',.032);
   box(s*1.162,.107,-.35,.036,1.774,.015,'amber');
   box(s*.594,-.859,-.037,1.173,.427,.547,'indigo',.027);
   box(s*.59,-.821,-.324,.33,.059,.039,'aluminium',.017);
  }
  box(0,1.360,-.053,w,.081,.597,'flightBlue',.032);
  box(0,1.316,-.201,2.174,.016,.162,'opal');
 }else if(key==='bookshelf_shelf'){
  box(0,0,-.044,w,h,d+.056,'oak',.018);
  box(0,-.017,-.331,w-.035,.032,.029,'stainless');
 }else if(key==='book_spine'){
  for(let i=0;i<4;i++){
   const x=(i-1.5)*.077,ht=[.291,.334,.308,.282][i],k=['flightBlue','red','ochre','ocean'][i];
   box(x,(ht-h)/2,0,.072,ht,.231,k,.006);
   box(x,ht*.71-h*.5,-.119,.05,.066,.009,'manifest');
   for(const y of [.044,.06])box(x,y-h*.5,-.119,.059,.009,.008,'stainless');
  }
 }else if(key==='plant_pot'){
  lathe(0,0,0,[[0,-.24],[.197,-.24],[.244,-.172],[.258,.166],[.246,.225],[.217,.225],[.203,.18],[0,.18]],'flightBlue');
  roll(0,.173,0,.263,.038,'amber');
 }else{
  lathe(0,0,0,[[.222,-.071],[.387,-.066],[.372,.01],[.181,.106],[.072,.113],[0,.115]],'flightBlue',24);
  roll(0,-.043,0,.386,.023,'amber','y',.386,24);
  for(const s of sides)link([s*.082,.055,0],[s*.016,.238,0],.014,'stainless');
 }
}
export function fieldModel(key,[w,h,d],look){
 const p=kit(look);
 if(key==='rover_wheel')tyre(p);
 else if(key==='rover_body')chassis(p);
 else if(key==='rover_canopy')cab(p);
 else if(key.startsWith('suit_'))pressureSuit(p,key);
 else if(key.endsWith('Bench'))service(p,key,w);
 else if(key.endsWith('Kit'))tools(p,key);
 else readyRoom(p,key,w,h,d);
 const g=finishBucket(p.d);
 // The crew benches face the window. Desk backs and the freestanding cases
 // use the same original pivots, but the case doors face into the room.
 if(['sofa_plinth','sofa_arm','seat_back'].includes(key))g.rotateY(pi);
 return g;
}
