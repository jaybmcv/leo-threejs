import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {artSheet,artwork,fixtures} from './ship-workroom-prints.js';

export const serviceParts={water:['service_tank','tank_riser','pipe_manifold'],sterile:['steriliser','steriliser_display','wash_bench']};
serviceParts.air=serviceParts.water;
function vessel(p,water){
 const {box,roll,link,lathe,solid}=p,coat=water?'petrol':'flightBlue',trim=water?'brass':'aluminium';
 lathe(0,0,0,[[0,-.933],[.28,-.933],[.362,-.872],[.398,-.759],[.398,.647],[.38,.757],[.293,.84],[.153,.899],[.126,.958],[0,.958]],'stainless',26);
 roll(0,-.89,0,.417,.143,coat,'y',.417,26);
 for(const y of [-.673,-.025,.61]){
  roll(0,y,0,.407,.139,coat,'y',.407,26);
  for(const s of [-1,1])roll(0,y+.066*s,0,.412,.013,trim,'y',.412,26);
 }
 for(const s of [-1,1]){
  roll(.353*s,.007,-.262,.023,1.24,trim);
  for(const y of [.581,-.636])roll(.353*s,y,-.241,.041,.128,'nickel','z');
  box(0,.29,s*.4,.398,.319,.099,coat,.028);
  box(0,.29,s*.446,.355,.278,.029,trim,.013);
  box(0,.29,s*.462,.341,.265,.017,'blackglass',.011);
  box(0,-.358,s*.406,.434,.334,.069,coat,.024);
  for(const x of [-.106,.106]){
   roll(x,-.318,s*.452,.09,.037,trim,'z');
   roll(x,-.318,s*.477,.076,.026,'gauge','z');
  }
  for(let i=0;i<7;i++)box((i-3)*.044,-.467,s*.446,.027,.032,.018,i<5?'opal':'blackglass');
  roll(.451*s,.127,0,.083,.186,trim,'x');
  solid(new T.TorusGeometry(.146,.017,6,21).rotateY(Math.PI/2).translate(.544*s,.127,0),water?'petrol':'red');
  for(let i=0;i<3;i++){
   const y=.146*Math.cos(i*Math.PI/3),z=.146*Math.sin(i*Math.PI/3);
   link([.544*s,.127-y,-z],[.544*s,.127+y,z],.012,trim);
  }
 }
 roll(0,.939,0,.175,.069,coat);roll(0,.976,0,.144,.024,trim);
}
function steriliser({box,roll},display){
 if(display){
  box(0,0,0,1.86,.487,.054,'graphite',.022);
  box(0,0,-.031,1.806,.428,.024,'deepTeal',.012);
  for(const s of [-1,1])roll(.771*s,0,-.046,.105,.034,'stainless','z');
 }else{
  box(0,-.685,0,2.194,.166,.714,'graphite',.02);
  box(0,.053,0,2.373,1.372,.838,'stainless',.041);
  box(0,.657,0,2.398,.165,.853,'petrol',.034);
  for(let j=-1;j<=1;j++){
   const x=j*.766;
   box(x,-.32,-.415,.699,.578,.051,'petrol',.024);
   box(x,-.32,-.442,.643,.531,.029,'enamel',.023);
   box(x,-.207,-.463,.374,.047,.044,'aluminium',.01);
   box(x,-.425,-.461,.382,.107,.017,'vents');
   box(x,.018,.417,.701,1.062,.03,'aluminium',.018);
   box(x,.241,.434,.592,.372,.027,'vents',.012);
  }
 }
}
function bench(p){
 const {box,roll,edge}=p;
 box(0,-.351,0,2.191,.197,.829,'graphite',.021);
 box(0,-.014,0,2.36,.672,.953,'deepTeal',.026);
 for(const x of [-.866,-.291,.291,.866]){
  box(x,-.012,-.478,.551,.578,.037,'enamel',.023);
  box(x,.159,-.513,.294,.032,.049,'aluminium',.009);
 }
 box(0,.275,0,2.391,.064,.988,'nickel',.018);
 for(const z of [-.447,.447])box(0,.361,z,2.398,.133,.096,'stainless',.012);
 for(const x of [-1.152,-.553,0,.553,1.152]){
  if(Math.abs(x)!==.553)box(x,.361,0,.096,.133,.835,'stainless',.011);
  else{
   box(x,.302,0,1.02,.019,.775,'aluminium');
   roll(x,.316,.048,.081,.014,'nickel');
   for(let k=-1;k<=1;k++)box(x,.327,.048+k*.031,.086,.01,.009,'graphite');
   const v=(y,z)=>new T.Vector3(x,y,z);
   edge([v(.409,.448),v(.66,.448),v(.798,.384),v(.81,.185),v(.689,.104)],.026,'stainless');
   roll(x,.692,.105,.035,.06,'nickel');
   for(const s of [-1,1]){
    roll(x+.134*s,.45,.434,.031,.081,'aluminium');
    roll(x+.134*s,.491,.434,.022,.014,s<0?'red':'cobalt');
   }
  }
 }
}
export function serviceModel(key,part,look){
 const p=kit(look),{roll}=p,water=key==='water';
 if(part==='wash_bench')bench(p);
 else if(part.startsWith('steriliser'))steriliser(p,part.endsWith('_display'));
 else if(part==='service_tank')vessel(p,water);
 else if(part==='tank_riser'){
  roll(0,0,0,.066,.947,'aluminium');
  for(const y of [-.279,.255])roll(0,y,0,.093,.077,water?'petrol':'flightBlue');
 }else{
  roll(0,0,0,.082,4.777,'stainless','x');
  for(const x of [-2.36,-2,-1.66,0,1.66,2,2.36])roll(x,0,0,.102,.091,water?'petrol':'flightBlue','x');
 }
 return finishBucket(p.d);
}
export function servicePrints(ctx){
 const rows=fixtures(ctx,new Set(['P4_service_tank','P4_steriliser_display']),key=>!!serviceParts[key]);
 if(!rows.length)return;
 const art=artSheet(ctx,'Ship_plant_displays',1024,512);if(!art)return;
 const paper='#fff1cf',mint='#8be2cb',navy='#13313b';
 const trays=art.print(0,0,1024,320,(g,w,h)=>{
  const {word,rect,path}=artwork(g);rect(0,0,w,h,navy);
  word('Sterile services',42,85,paper,54);word('CYCLE    03',963,79,mint,33,'mono','600','right');
  for(let j=0;j<3;j++){
   const x=45+j*323;
   word(['Steam','Rinse','Dry'][j],x,249,paper,36);
   rect(x,173,279,10,'#41636e');rect(x,173,j===2?185:279,10,mint);
   path([[x,145],[x+194,145]],'#9cc3c5',2);
  }
 });
 const display={};
 for(const [i,key] of ['air','water'].entries()){
  display[key]=art.print(i*256,322,248,188,(g,w,h)=>{
   const {word,rect}=artwork(g);rect(0,0,w,h,navy);
   word(i?'Water':'Air',17,52,paper,39);word('02',224,46,mint,23,'mono','600','right');
   for(let j=0;j<15;j++)rect(17+14.4*j,86,11,41,j<(i?10:12)?mint:'#41636e');
   word(i?'RESERVOIR':'RESERVE',17,167,paper,22,'mono');
  });
 }
 for(const row of rows){
  if(row.key==='sterile')art.face(row,[0,0,-.051],1.258,.394,trays);
  else for(const s of [-1,1])art.face(row,[0,.29,.476*s],.327,.251,display[row.key],s);
 }
 art.finish();
}
