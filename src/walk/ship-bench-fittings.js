import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';

export const workshops={parts:['deepTeal','oak'],turbine:['petrol','stainless'],shuttleWheel:['flightBlue','oak']};
export const workshopParts=new Set(['workbench','workbench_top','tool','tool_panel']);
const tau=Math.PI*2;
function cabinet({box,roll},colour){
 box(0,-.413,0,2.23,.074,.875,'graphite',.017);
 box(0,.03,0,2.37,.845,.98,colour,.03);
 for(const sign of [-1,1]){
  const x=.584*sign;
  for(const [y,h] of [[-.196,.32],[.072,.188],[.29,.224]]){
   box(x,y,-.493,1.12,h,.027,'graphite',.009);
   box(x,y,-.513,1.095,h-.023,.038,colour,.012);
   box(x,y+h*.23,-.54,.76,.033,.033,'aluminium',.007);
   box(x+.413,y-.035,-.533,.16,.051,.009,'manifest');
  }
  box(x,0,.492,1.114,.737,.022,'perforated',.01);
  for(const y of [-.285,-.25,.25,.285])box(x,y,.507,1.042,.012,.015,colour);
  for(const a of [-1,1])roll(x+a*.491,.346,.51,.013,.014,'stainless','z',.013,6);
 }
 for(const x of [-1.19,1.19]){
  box(x,.024,0,.022,.738,.878,'brass',.006);
  box(x*1.008,.024,0,.026,.716,.852,colour);
 }
}
function jig(p,k){
 const {box,roll,solid,link}=p,y=.505,z=-.083,x=.208,tyre=k==='shuttleWheel',vanes=k==='turbine';
 const ring=(r,t,v,key,n=32)=>solid(new T.TorusGeometry(r,t,7,n).translate(x,y,z+v),key);
 box(.16,.065,-.08,1.385,.05,.688,'graphite',.022);
 box(.16,.094,-.08,1.33,.012,.642,'cargoJade');
 for(const i of [-1,1]){
  const a=x+i*.341;
  box(a,.132,z,.155,.06,.434,'stainless',.017);
  link([a,.14,z-.144],[a,y-.13,z],.032,'aluminium');
  link([a,.14,z+.144],[a,y-.13,z],.032,'aluminium');
  box(a,y-.134,z,.071,.068,.25,'amber',.014);
 }
 if(tyre){
  for(const u of [-1,0,1])ring(.302,.075,.067*u,'graphite');
  for(const u of [-1,1]){
   ring(.263,.018,.101*u,'softblack');ring(.209,.025,.093*u,'aluminium');
  }
  roll(x,y,z,.213,.195,'graphite','z',.213,32);
  for(let i=0;i<10;i++){
   const a=i*tau/10;
   solid(new T.BoxGeometry(.167,.045,.063).translate(.135,0,0).rotateZ(a).translate(x,y,z-.081),'stainless');
  }
 }else if(vanes){
  roll(x,y,z+.074,.344,.126,'flightBlue','z',.32,32);
  ring(.347,.022,-.04,'stainless');ring(.349,.013,-.071,'brass');
  for(let i=0;i<17;i++){
   const a=i*tau/17;
   solid(new T.BoxGeometry(.266,.075,.014).rotateX(-.54).rotateZ(.32).translate(.209,0,0).rotateZ(a).translate(x,y,z-.048),i%3?'stainless':'aluminium');
  }
 }else{
  roll(x,y,z,.345,.14,'nickel','z',.345,36);ring(.309,.023,-.075,'brass');
  roll(x,y,z-.073,.28,.02,'graphite','z',.28,30);
  for(let i=0;i<14;i++){
   const a=i*tau/14;
   solid(new T.SphereGeometry(.048,10,6).translate(x+.225*Math.cos(a),y+.225*Math.sin(a),z-.094),'stainless');
  }
  ring(.158,.019,-.099,'stainless');
 }
 roll(x,y,z-.083,.102,.125,'brass','z',.102,18);
 roll(x,y,z-.155,.067,.055,'aluminium','z',.055,8);
 roll(x,y,z-.186,.026,.014,'graphite','z',.026,8);
 for(let i=0;i<6;i++)roll(x+.079*Math.cos(tau*i/6),y+.079*Math.sin(tau*i/6),z-.154,.011,.027,'graphite','z',.011,6);
}
function lamp({link,roll,box,solid}){
 const a=[-1.036,.086,.169],b=[-1.115,.61,.118],c=[-.68,.945,-.106];
 roll(a[0],.064,a[2],.108,.045,'graphite');
 for(const r of [-.025,.025]){
  const at=q=>[q[0],q[1],q[2]+r];link(at(a),at(b),.014,'aluminium');link(at(b),at(c),.014,'petrol');
 }
 for(const [x,y,z] of [a,b,c])roll(x,y,z,.045,.106,'brass','z',.045,12);
 solid(new T.CylinderGeometry(.073,.166,.141,20).rotateZ(-.32).translate(-.642,.846,-.106),'enamel');
 solid(new T.CylinderGeometry(.151,.151,.009,20).rotateZ(-.32).translate(-.619,.777,-.106),'opal');
 box(-.881,.074,-.255,.455,.068,.345,'aluminium',.021);
 box(-.881,.111,-.255,.403,.012,.299,'graphite');
 for(let i=0;i<3;i++)for(const sign of [-1,1]){
  const x=-.881+.121*(i-1),z=-.255+.072*sign;
  roll(x,.139,z,.041,.05,'brass','y',.041,7);roll(x,.165,z,.026,.007,'softblack','y',.026,9);
 }
}
function pegboard({box},key){
 box(0,0,0,2.294,1.094,.074,key,.024);
 box(0,0,-.044,2.237,1.04,.024,'perforated');
 for(const x of [-1.066,1.066])box(x,-.242,.028,.076,1.013,.071,'aluminium',.009);
 box(0,.502,-.085,2.201,.045,.091,'graphite');box(0,.478,-.109,2.155,.007,.031,'opal');
 box(0,.054,.042,2.088,.746,.024,'brass',.012);
 box(0,.054,.057,2.061,.718,.02,'graphite',.007);
}
// Original three coloured bars are the pivots for three different gauges.
function gauges(p,slot){
 const {box,roll,link}=p;
 if(slot===1){
  box(0,.195,0,.567,.372,.062,'flightBlue',.021);
  box(0,.195,-.034,.532,.335,.02,'brass');
 }else if(slot===0){
  for(let i=-1;i<=1;i++){
   const x=.154*i;
   roll(x,.247,0,.071,.061,'graphite','z',.071,14);
   roll(x,.247,-.034,.061,.012,'gauge','z',.061,14);
   link([x,.176,0],[x,-.161+i*.021,0],.014,'stainless');
   roll(x,-.152+i*.021,0,.031,.092,'amber');
  }
 }else{
  box(0,.027,0,.486,.525,.042,'graphite',.013);
  for(let j=0;j<5;j++){
   const x=.087*(j-2),h=.33-.038*j;
   roll(x,.165,0,.031,.091,'nickel','z',.031,8);
   box(x,.173-h/2,-.043,.022,h,.015,'stainless');
   roll(x,.164-h,-.043,.032,.103,j%2?'amber':'petrol','y',.029,8);
  }
 }
}
export function workshopModel(theme,part,look){
 const p=kit(look),[body,top]=workshops[theme];
 if(part==='workbench')cabinet(p,body);
 else if(part==='tool_panel')pegboard(p,body);
 else if(part==='workbench_top'){
  p.box(0,0,0,2.494,.08,1.092,top,.017);
  p.box(0,-.017,-.546,2.437,.014,.008,'brass');
  jig(p,theme);lamp(p);
 }else gauges(p,+part);
 return finishBucket(p.d);
}
