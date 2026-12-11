import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {artSheet,artwork,fixtures} from './ship-workroom-prints.js';

export const crewPieces=new Set(['crew_locker','cabinet_screen','cabinet_handle','low_table',
 'seat_pedestal','seat_cushion','seat_back','sofa_plinth','sofa_arm']);
function locker({box,roll,solid,link}){
 box(0,-.997,0,2.243,.156,.599,'graphite',.032);
 box(0,.035,.283,2.377,2.026,.131,'flightBlue',.023);
 box(0,1.008,0,2.395,.127,.713,'deepTeal',.014);
 box(0,-.902,0,2.361,.109,.671,'deepTeal',.009);
 box(0,.026,-.015,.923,1.893,.664,'graphite');
 for(const s of [-1,1]){
  const x=.817*s;
  box(.227*s,.019,-.347,.433,1.855,.045,'walnut',.012);
  box(.225*s,.784,-.372,.309,.18,.024,'vents',.006);
  box(.224*s,-.723,-.372,.309,.18,.024,'vents',.006);
  for(const j of [.48,1.157])box(s*j,.044,0,.055,1.947,.683,'deepTeal');
  for(const j of [.486,1.157])box(s*j,.044,-.347,.018,1.936,.019,'brass');
  box(x,.053,.209,.634,1.802,.023,'perforated');
  box(x,.617,0,.661,.036,.675,'walnut',.007);
  box(x,-.586,0,.661,.036,.675,'walnut',.007);
  box(x,.923,-.138,.571,.019,.066,'opal');
  // A jacket hangs on a visible rail, with separate collar, pockets and cuffs.
  roll(x,.526,-.041,.016,.66,'brass','x');
  link([x,.526,-.041],[x,.427,-.041],.009,'brass');
  const tone=s<0?'ocean':'juniper';
  box(x,-.037,-.026,.374,.782,.201,tone,.064);
  box(x,-.355,-.032,.373,.084,.198,'midnight',.023);
  box(x,-.016,-.125,.012,.727,.016,'brass');
  for(const dir of [-1,1]){
   const arm=x+dir*.201;
   link([x,.427,-.041],[arm,.31,-.041],.016,'oak');
   solid(new T.CylinderGeometry(.056,.083,.68,9).rotateZ(dir*.112).translate(arm,-.019,-.047),tone);
   roll(arm+dir*.035,-.363,-.047,.058,.082,'midnight','y',.061,9);
   box(x+dir*.092,-.147,-.128,.134,.152,.026,'midnight',.012);
   box(x+dir*.092,-.084,-.143,.139,.027,.014,tone);
   box(x+dir*.091,.173,-.129,.112,.029,.012,dir>0?'brass':'enamel');
   solid(new T.BoxGeometry(.058,.152,.046).rotateZ(-dir*.49).translate(x+.057*dir,.326,-.104),'midnight');
  }
  box(x,-.727,-.012,.604,.231,.477,'indigo',.028);
  box(x,-.717,-.257,.199,.051,.021,'manifest');
  box(x,.753,-.029,.439,.217,.372,'oak',.037);
  box(x,.743,-.219,.137,.041,.014,'graphite');
 }
 box(0,.046,.346,2.174,1.745,.026,'walnut',.012);
 box(0,.105,.368,1.991,1.19,.031,'brass',.014);
}
function coffeeTable(p){
 const {box,roll,lathe,solid}=p;
 roll(0,-.421,0,.237,.032,'graphite','y',.204);
 roll(0,-.249,0,.068,.338,'deepTeal','y',.053);
 roll(0,-.093,0,.119,.067,'brass','y',.156);
 box(0,0,0,1.095,.119,.648,'walnut',.04);
 box(0,.014,0,1.098,.011,.65,'brass',.005);
 box(-.167,.069,0,.559,.028,.414,'deepTeal',.011);
 box(-.184,.091,0,.517,.023,.387,'paper',.007);
 box(-.184,.103,0,.504,.008,.371,'skyPage');
 box(.27,.069,.043,.323,.017,.367,'blotter',.007);
 roll(.271,.089,.052,.113,.025,'brass','y',.119);
 lathe(.271,.102,.052,[[0,0],[.053,0],[.08,.041],[.085,.123],[.073,.123],[.069,.103],[0,.101]],'enamel',17);
 roll(.271,.21,.052,.072,.006,'walnut');
 solid(new T.TorusGeometry(.044,.011,6,14).translate(.363,.168,.052),'enamel');
}
export function readyRoom(part,look){
 const p=kit(look),{box,pad,roll}=p;
 if(part==='crew_locker')locker(p);
 else if(part==='cabinet_screen'){
  box(0,0,-.019,.685,.213,.042,'brass',.012);
  box(0,0,-.045,.663,.192,.017,'deepTeal',.009);
 }else if(part==='cabinet_handle'){
  roll(0,0,-.082,.015,.388,'brass');
  for(const y of [-.183,.183])roll(0,y,-.059,.016,.062,'brass','z');
 }else if(part==='low_table')coffeeTable(p);
 else if(part==='sofa_plinth'){
  box(0,-.117,0,1.867,.183,.664,'graphite',.039);
  box(0,.046,0,2.063,.23,.834,'walnut',.041);
  box(0,.082,0,2.065,.021,.838,'brass',.009);
  box(0,.492,-.365,2.106,.764,.167,'deepTeal',.067);
  box(0,.507,-.453,1.954,.487,.033,'walnut',.014);
  for(let i=-7;i<=7;i++)box(i*.12,.507,-.475,.022,.428,.022,'oak',.006);
 }else if(part==='sofa_arm'){
  box(0,-.019,0,.174,.486,.833,'walnut',.054);
  box(0,.139,0,.181,.024,.836,'brass',.009);
  pad(0,.224,0,.212,.091,.812,'midnight');
 }else{
  const sofa=part.startsWith('bench');
  if(part.endsWith('seat_cushion')){
   pad(0,-.011,.034,sofa?.941:.605,sofa?.212:.169,sofa?.701:.608,'midnight');
   pad(0,.036,.034,sofa?.931:.593,.152,sofa?.703:.604,'ocean');
  }else if(part.endsWith('seat_back')){
   if(!sofa)box(0,-.018,-.027,.59,.519,.09,'deepTeal',.043);
   pad(0,.048,.052,sofa?.932:.571,.178,sofa?.558:.462,'ocean',1.48);
   pad(0,.241,.091,sofa?.862:.498,.149,.156,'midnight',1.49);
   box(0,.222,.163,.126,.026,.014,'brass',.005);
  }else if(sofa)roll(0,.156,0,.138,.076,'softblack');
  else{
   roll(0,-.18,0,.278,.04,'graphite','y',.233);
   roll(0,.009,0,.068,.351,'aluminium');
   roll(0,.122,0,.085,.029,'brass');
   box(0,.193,0,.546,.092,.519,'deepTeal',.021);
   box(0,.298,-.296,.349,.24,.067,'deepTeal',.008);
  }
 }
 return finishBucket(p.d);
}
export function crewPrints(ctx){
 const rows=fixtures(ctx,new Set(['P4_crew_locker']),key=>key==='crew');
 if(!rows.length)return;
 const art=artSheet(ctx,'Ship_ready_room',1024,768);if(!art)return;
 for(const row of rows){
  const tag=art.print(512*row.n,612,510,154,(g,w,h)=>{
   const {rect,word}=artwork(g);rect(0,0,w,h,'#123640');
   word(row.n?'Flight crew   B':'Flight crew   A',w/2,99,'#fff0cd',59,'serif','600','center');
  });
  art.face(row,[0,.44,-.424],.62,.176,tag);
 }
 const chart=art.print(0,0,1024,608,(g,w,h)=>{
  const {rect,word,path,oval}=artwork(g);
  rect(0,0,w,h,'#162f3e');
  for(let j=0;j<220;j++)oval(512+488*Math.cos(j*98.293),300+273*Math.sin(j*17.012),j%3+1,j%3+1,'#77a7ac');
  oval(904,562,307,307,'#d77950');oval(964,632,328,328,'#9e4937');
  for(let j=0;j<3;j++)oval(779,404,472+j*66,107+j*24,'#fdd28a',3,-.458);
  path([[300,342],[560,312],[696,232],[729,233],[652,310],[491,371],[341,362]],'#faf1d4',2,true);
  path([[382,364],[688,305],[516,390],[395,387]],'#9bc3c4',2,true);
  word('Shuttle crew',56,112,'#ffeac8',74,'serif');word('DECK  02     /     READY ROOM',59,168,'#bde9e2',24,'mono');
 });
 for(const row of rows)art.face(row,[0,.105,.389],1.932,1.142,chart,1);
 art.finish();
}
