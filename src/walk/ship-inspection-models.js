import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';

const pi=Math.PI,sides=[-1,1];
function collar(p,x,y,z,r,t,metal){
 p.solid(new T.TorusGeometry(r,t,7,32).translate(x,y,z),metal);
}
function hub(p,fan){
 const {box,roll,solid}=p;
 box(0,.024,0,.635,.046,.267,'flightBlue',.019);
 for(const s of sides){
  box(.133*s,.097,.006,.045,.116,.124,'nickel',.018);
  box(.278*s,.053,0,.032,.013,.187,'amber');
 }
 const y=.279;
 collar(p,0,y,0,.212,.031,'aluminium');collar(p,0,y,-.024,.224,.008,'brass');
 collar(p,0,y,-.021,.198,.008,'graphite');
 collar(p,0,y,-.011,.099,.019,'stainless');
 if(fan){
  for(let j=0;j<9;j++){
   const b=new T.BoxGeometry(.045,.132,.019).rotateY(.34).rotateZ(-.34).translate(.01,.145,0);
   solid(b.rotateZ(j*2*pi/9).translate(0,y,0),'cobalt');
  }
  roll(0,y,0,.086,.094,'flightBlue','z',.087,20);
  roll(0,y,-.063,.055,.053,'amber','z',.061,18);
  roll(0,y,-.093,.025,.017,'graphite','z',.022,6);
 }else{
  for(let j=0;j<10;j++){
   const a=j*pi/5;
   const g=new T.SphereGeometry(.039,10,6).translate(.151*Math.cos(a),y+.151*Math.sin(a),0);
   solid(g,'brass');
  }
  collar(p,0,y,.016,.083,.012,'graphite');
  collar(p,0,y,.011,.147,.009,'brass');
 }
}
function exchanger(p){
 const {roll,box,link}=p;
 box(0,.033,0,.698,.065,.343,'graphite',.023);
 for(let i=-6;i<=6;i++){
  const x=i*.04;
  box(x,.219,0,.017,.308,.252,i%2?'nickel':'stainless',.007);
 }
 for(const s of sides){
  box(s*.283,.227,0,.049,.343,.294,'cobalt',.024);
  for(const y of [.137,.31]){
   roll(s*.342,y,0,.047,.093,'brass','x');
   roll(s*.394,y,0,.041,.022,'graphite','x');
   roll(s*.406,y,0,.024,.009,'softblack','x');
  }
 }
 for(let i=0;i<3;i++){
  const y=.113+i*.105;
  link([-.276,y,-.126],[.276,y,-.126],.014,'brass');
 }
 box(0,.054,-.177,.353,.038,.017,'amber');
}
function shuttle(p){
 const {box,roll,solid}=p;
 box(0,.027,0,.728,.052,.294,'walnut',.022);
 box(0,.051,0,.683,.012,.267,'brass',.005);
 box(0,.061,0,.663,.013,.248,'deepTeal',.006);
 for(const s of sides){
  const x=.212*s;
  roll(x,.082,0,.067,.03,'brass','y',.035);
  roll(x,.142,0,.014,.113,'brass');
  roll(x,.194,0,.029,.025,'brass');
 }
 // A turned fuselage, dark keel, swept fins and two underslung nacelles.
 const profile=[[0,-.438],[.035,-.432],[.061,-.402],[.086,-.352],[.102,-.267],[.104,.223],[.089,.301],[.071,.335],[0,.336]];
 const shell=new T.LatheGeometry(profile.map(([r,x])=>new T.Vector2(r,x)),24).rotateZ(-pi/2);
 solid(shell.translate(0,.284,0),'enamel');
 solid(new T.SphereGeometry(1,22,10).scale(.316,.047,.084).translate(-.03,.216,0),'deepTeal');
 solid(new T.SphereGeometry(1,18,10).scale(.111,.058,.083).rotateZ(.26).translate(-.285,.338,0),'blackglass');
 for(const s of sides){
  box(.009,.259,s*.103,.478,.012,.011,'brass');
  box(.007,.242,s*.098,.476,.017,.009,'petrol');
  box(.011,.339,s*.089,.432,.007,.006,'brass');
  for(let i=-3;i<=3;i++){
   roll(.065*i,.309,s*.101,.024,.012,'brass','z',.024,12);
   roll(.065*i,.309,s*.108,.019,.01,'blackglass','z',.019,12);
  }
  solid(new T.BoxGeometry(.139,.021,.178).rotateY(.4*s).translate(.138,.242,s*.139),'enamel');
  roll(.207,.242,s*.228,.047,.321,'deepTeal','x',.053);
  roll(.121,.242,s*.228,.05,.013,'brass','x',.05);
  roll(.319,.242,s*.228,.054,.014,'aluminium','x',.054);
  roll(.372,.242,s*.228,.052,.041,'brass','x',.046);
  roll(.396,.242,s*.228,.04,.012,'graphite','x',.04);
  roll(.404,.242,s*.228,.03,.006,'cobalt','x',.03);
  for(let k=0;k<4;k++)box(.184+.027*k,.245,s*.278,.015,.024,.005,'brass');
  solid(new T.SphereGeometry(.047,12,6).translate(.048,.242,s*.228),'aluminium');
 }
 const fin=new T.Shape();
 fin.moveTo(.118,.369);fin.lineTo(.273,.516);fin.lineTo(.34,.515);fin.lineTo(.305,.336);fin.closePath();
 solid(new T.ExtrudeGeometry(fin,{depth:.021,bevelEnabled:false}).translate(0,0,-.0105),'deepTeal');
 for(const s of sides)roll(.282,.46,.012*s,.022,.006,'brass','z',.022,10);
 roll(.334,.284,0,.073,.021,'brass','x',.067);
 roll(.348,.284,0,.05,.016,'graphite','x',.049);
}
function circuit(p,towers){
 const {box,roll,link}=p;
 box(0,.027,0,.823,.054,.51,'enamel',.018);
 box(0,.06,0,.796,.024,.488,'petrol',.011);
 if(towers){
  for(let i=-1;i<=1;i++){
   const x=.233*i,h=i===0?.411:.314;
   roll(x,.079+h*.5,.039,.084,h,'aluminium','y',.084,16);
   for(const y of [.112,h+.048])roll(x,y,.039,.091,.033,'deepTeal','y',.091,16);
   roll(x,h+.088,.039,.044,.038,'nickel');
   box(x,h*.5+.083,-.045,.04,h*.59,.014,'cobalt',.006);
   box(x,h*.5+.067,-.056,.012,h*.45,.01,'opal');
   link([x,.145,.039],[x,.145,-.151],.024,'brass');
  }
  link([-.312,.145,-.151],[.312,.145,-.151],.025,'brass');
  for(const s of sides)roll(.325*s,.145,-.151,.033,.034,'graphite','x');
  for(let i=-1;i<=1;i++)roll(.233*i,.145,-.151,.032,.041,'cobalt','x');
 }else{
  for(const s of sides){
   box(s*.251,.188,.004,.164,.239,.314,'enamel',.018);
   box(s*.251,.191,-.16,.128,.171,.021,'vents');
   for(let j=0;j<4;j++)box(s*.251,.129+j*.037,-.172,.121,.007,.007,'aluminium');
   box(s*.251,.313,.014,.114,.015,.087,'deepTeal');
   for(const side of sides)box(s*.251+side*.05,.1,-.167,.012,.021,.012,'ochre');
   for(const z of [-.088,.086]){
    const h=z<0?.366:.439,k=z<0?'brass':'cobalt';
    link([s*.25,.303,z],[s*.25,h,z],.022,k);
    roll(s*.25,h,z,.038,.054,'nickel');
    link([0,h,z],[s*.25,h,z],.024,k);
   }
  }
  roll(0,.168,0,.089,.191,'cobalt');
  roll(0,.259,0,.096,.039,'aluminium');
  roll(0,.283,0,.071,.02,'deepTeal');
  roll(0,.298,0,.039,.017,'brass');
  for(let i=0;i<14;i++){
   const a=i*2*pi/14;
   roll(.089*Math.sin(a),.182,.089*Math.cos(a),.009,.095,'aluminium','y',.009,6);
  }
  for(const s of sides)link([0,.116,0],[s*.264,.116,0],.031,'brass');
 }
}
function instrument(p,twin){
 const {box,roll,solid}=p;
 box(0,.044,0,.712,.088,.388,'petrol',.03);
 box(0,.096,0,.674,.024,.365,'aluminium',.011);
 for(const x of (twin?[-.158,.158]:[0])){
  const r=twin?.131:.209,y=.144+r;
  roll(x,.128,0,r*.433,.045,'brass','y',r*.331);
  roll(x,.171,0,r*.207,.091,'graphite');
  box(x,.173,.072,.098,.14,.069,'graphite',.018);
  roll(x,y,.024,r,.138,'graphite','z',r,28);
  roll(x,y,-.056,r*.949,.027,'brass','z',r*.949,28);
  roll(x,y,-.072,r*.872,.011,'enamel','z',r*.872,28);
  collar(p,x,y,-.073,r*.909,.005,'stainless');
  for(const side of sides){
   roll(x+r*.591*side,y-r*.491,-.079,.006,.006,'graphite','z',.006,8);
   box(x+r*.591*side,y-r*.491,-.083,.008,.002,.002,'nickel');
  }
  for(let i=-12;i<=12;i++){
   const a=i*.169,len=r*(i%3===0?.186:.098);
   const bar=new T.BoxGeometry(r*.027,len,.006).translate(0,r*.806-len*.5,0).rotateZ(a).translate(x,y,-.08);
   solid(bar,i>8?'red':'graphite');
  }
  const needle=new T.BoxGeometry(.009,r*.795,.008).translate(0,.292*r,0).rotateZ(x<0?-.757:.583);
  solid(needle.translate(x,y,-.088),'claret');
  roll(x,y,-.098,.11*r,.019,'brass','z',r*.11,12);
  box(x,y-r*.47,-.081,r*.64,.14*r,.008,'petrol');
  for(let n=-2;n<=2;n++)box(x+r*.1*n,y-r*.47,-.086,r*.061,r*.076,.003,'enamel');
 }
 for(const s of sides){
  roll(s*.262,.052,-.198,.026,.04,'graphite','z',.026,10);
  roll(s*.262,.052,-.219,.019,.012,s===1?'red':'ochre','z',.019,10);
 }
 box(0,.051,-.195,.26,.041,.014,'manifest');
}
export function inspectionSample(j,look){
 const p=kit(look);
 if(j<2)hub(p,j===1);
 else if(j===2)exchanger(p);
 else if(j===3)shuttle(p);
 else if(j<6)circuit(p,j===5);
 else instrument(p,j===7);
 return finishBucket(p.d);
}
