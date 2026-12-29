import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {baggage} from './ship-stock-packs.js';
import {artSheet,artwork,fixtures} from './ship-workroom-prints.js';

export const luggageParts=new Set(['baggage_belt','belt_surface','baggage_trolley']);
function bag(p,k,x,y,z,a=0){
 const c=Math.cos(a),s=Math.sin(a);
 const at=([u,v,w])=>[x+c*u+s*w,y+v,z-s*u+c*w];
 baggage({
  box:(u,v,w,b,h,d,...rest)=>p.box(...at([u,v,w]),a?d:b,h,a?b:d,...rest),
  pad:(u,v,w,b,h,d,...rest)=>p.pad(...at([u,v,w]),a?d:b,h,a?b:d,...rest),
  link:(l,r,...rest)=>p.link(at(l),at(r),...rest)
 },k);
}
function cart(p){
 const {box,roll,link}=p;
 for(const s of [-1,1]){
  const x=s*.449;
  for(const z of [-.59,.59]){
   roll(x,-.286,z,.112,.088,'graphite','x');roll(x,-.286,z,.066,.103,'aluminium','x');
   roll(x,-.286,z,.028,.112,'brass','x',.028,8);
   box(x,-.206,z,.069,.16,.082,'softblack');
  }
  link([x,-.12,.722],[x,.725,.722],.029,'brass');
  link([x,-.11,-.648],[x,.191,-.648],.022,'aluminium');
  link([x,.19,-.648],[x,.19,.722],.024,'aluminium');
  for(let j=-2;j<=2;j++)box(x,.025,j*.229,.025,.322,.027,'aluminium');
  box(x,.092,0,.039,.186,.826,'deepTeal',.008);
 }
 link([-.482,.72,.722],[.482,.72,.722],.032,'brass');
 link([-.382,.72,.722],[.382,.72,.722],.041,'graphite');
 box(0,-.144,0,1.061,.092,1.57,'graphite',.029);
 box(0,-.091,0,.887,.023,1.42,'oak',.009);
 box(0,.334,.718,.915,.633,.046,'deepTeal',.009);
 bag(p,'carry',0,.094,.343);bag(p,'trunk',0,.094,-.336);
 bag(p,'weekender',.029,.444,-.319);
}
function conveyor(p){
 const {box,roll}=p;
 box(0,-.303,0,2.321,.186,4.806,'graphite',.03);
 box(0,.021,0,2.438,.531,4.914,'deepTeal',.058);
 box(0,.304,0,2.492,.143,4.991,'stainless',.033);
 for(const s of [-1,1]){
  box(1.203*s,.406,0,.079,.093,4.778,'graphite',.019);
  box(1.202*s,.454,0,.047,.007,4.581,'brass');
  for(let j=-2;j<=2;j++){
   const z=.946*j;
   box(1.217*s,0,z,.023,.387,.906,'brass',.011);
   box(1.231*s,0,z,.021,.362,.872,'deepTeal',.009);
   box(1.246*s,.043,z,.013,.177,.568,'vents');
  }
  box(0,.017,2.46*s,1.759,.394,.037,'graphite',.014);
  for(const x of [-1.036,1.036])roll(x,.057,2.454*s,.063,.044,'opal','z');
 }
 // Read the cases from the overhead. Leave room for a visitor
 // standing on the belt. The pair of eyes now sits on the rails.
 box(0,2.875,.562,2.467,.199,.244,'deepTeal',.031);
 box(0,2.773,.562,2.116,.019,.135,'opal');
}
function belt(p){
 p.box(0,-.003,0,2.25,.022,4.698,'graphite',.008);
 for(let i=-13;i<=13;i++){
  p.box(0,.013,i*.172,2.216,.014,.155,'softblack',.004);
  for(const s of [-1,1])p.box(s*1.037,.022,i*.172,.066,.006,.114,i%4?'aluminium':'amber');
 }
 bag(p,'trunk',.489,.194,-1.66);
 bag(p,'carry',-.461,.194,-.992,Math.PI/2);
 bag(p,'tote',.326,.194,-.535);
 bag(p,'weekender',-.189,.194,.556);
 bag(p,'carry',.378,.194,1.604);
}
export function luggageModel(part,look){
 const p=kit(look);
 if(part==='baggage_belt')conveyor(p);
 else if(part==='belt_surface')belt(p);
 else cart(p);
 return finishBucket(p.d);
}
export function luggagePrints(ctx){
 const rows=fixtures(ctx,new Set(['P4_baggage_belt','P4_baggage_trolley']),k=>k==='baggage');
 if(!rows.length)return;
 const page=artSheet(ctx,'Ship_luggage_tags',1024,512);if(!page)return;
 function stamp(x,y,w,h,txt,fs,code){
  return page.print(x,y,w,h,(g,w,h)=>{
   const {rect,word,path}=artwork(g);rect(0,0,w,h,'#143745');
   rect(0,0,w,5,'#d8bb7f');rect(0,h-5,w,5,'#d8bb7f');
   word(txt,w*.065,h*.64,'#fff2ce',fs,'sans','600','left',w*.6);
   word(code,w*.914,h*.64,'#ffe1a3',fs*.84,'mono','600','right');
   const s=h*.095;path([[w*.706-s,h*.52-s],[w*.706,h*.52],[w*.706-s,h*.52+s]],'#e6bf73',s*.34);
  });
 }
 const main=stamp(0,0,1024,200,'Baggage transfer',71,'02');
 const scan=stamp(0,204,1024,98,'TAG READER',51,'01');
 const cart=[0,1].map(i=>stamp(461*i,312,457,163,'Transfer',47,'0'+(i+1)));
 for(const row of rows){
  if(row.part==='baggage_belt'){
   for(const s of [-1,1]){
    page.face(row,[0,.017,s*2.484],1.692,.341,main,s);
    page.face(row,[0,2.875,.562+s*.128],1.834,.176,scan,s);
   }
  }else page.face(row,[0,.329,.747],.841,.312,cart[row.n],1);
 }
 page.finish();
}
