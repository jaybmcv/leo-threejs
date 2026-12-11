import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';

const tau=2*Math.PI,sides=[-1,1];
function hub(p,x,y,z,r,col,fan=false){
 const {solid,roll,link}=p;
 solid(new T.TorusGeometry(r,fan?.009:.028,6,26).translate(x,y,z),fan?'aluminium':'softblack');
 solid(new T.TorusGeometry(r-.024,.009,5,24).translate(x,y,z+.006),col);
 for(let i=0;i<(fan?8:14);i++){
  const a=i*tau/(fan?8:14),c=Math.cos(a),s=Math.sin(a);
  link([x,y,z-.022],[x+r*c,y+r*s,z],.005,'stainless',4);
  if(fan&&!(i%2)){
   solid(new T.SphereGeometry(1,9,6).scale(r*.205,r*.435,.015)
    .rotateZ(-1.25+a).translate(x+r*.475*c,y+r*.475*s,z+.034),col);
  }
 }
 roll(x,y,z,.052,.134,col,'z',.052,14);
 roll(x,y,z-.071,.032,.016,'stainless','z',.032,10);
}
function benchWheels(p,j,col,fan){
 const {roll,box,link}=p,r=fan?.243:[.302,.226,.275][j],height=r+.135;
 box(0,.029,0,.731,.058,.311,'graphite',.021);
 box(0,.063,0,.644,.016,.245,'stainless');
 for(const s of sides)link([s*.184,.065,.073],[0,height,.101],.018,'nickel');
 roll(0,height,.083,.086,.065,'graphite','z');
 hub(p,0,height,-.016,r,col,fan);
 if(fan){
  roll(0,height,.137,.107,.108,'petrol','z',.088,16);
  for(const x of [-.118,0,.118])box(x,.079,-.082,.074,.025,.041,x===0?col:'graphite',.01);
 }else{
  link([.281,.056,-.049],[.281,.124,-.049],.011,'nickel');
  link([.281,.114,-.049],[.219,.114,-.049],.011,col);
 }
}
function lowerLimb(p,j,col,part){
 const {roll,box,link,pad}=p;
 for(const s of sides){
  const x=s*.224;
  if(part==='casters'){
   const r=.108+j*.021;
   roll(x,r,0,r,.102,'softblack','z',r,20);
   for(const t of sides){
    roll(x,r,t*.05,r*.69,.019,col,'z',r*.69,14);
    link([x,r,t*.072],[x-.046*s,2*r+.052,t*.072],.018,'aluminium');
    roll(x,r,t*.089,.037,.031,'stainless','z',.037,8);
   }
   box(x-.046*s,2*r+.05,0,.129,.045,.173,'graphite',.014);
   roll(x-.046*s,2*r+.099,0,.063,.064,'nickel');
   roll(x-.046*s,2*r+.161,0,.031,.071,'stainless','y',.031,8);
  }else if(part==='grips'){
   box(x,.035,0,.319,.07,.372,'nickel',.019);
   const high=.331+.04*j;
   roll(x,.169,.108,.031,.273,'stainless');
   link([x,.296,.108],[x,high,.079],.031,'stainless');
   roll(x,high,-.033,.053,.258,col,'z',.053,11);
   for(let i=0;i<6;i++)roll(x,high,.057-i*.037,.056,.014,'softblack','z',.056,11);
   link([x,high,.093],[x,high-.101,-.056],.014,'graphite');
   link([x,high-.101,-.056],[x,high-.107,-.141],.017,'graphite');
  }else{
   box(x,.019,0,.312,.038,.366,'graphite',.015);
   pad(x,.061,-.015,.287,.067,.312,col);
   for(const t of sides)box(x+t*.152,.076,0,.015,.101,.353,'aluminium');
   link([x+s*.154,.071,.103],[x+s*.233,.349,.142],.021,'stainless');
   roll(x+s*.223,.329,.142,.047,.08,'nickel','x',.047,10);
   link([x+s*.225,.361,.14],[x+s*.225,.486+j*.031,.14],.018,'stainless');
  }
 }
}
function precision(p,j,col,lamp){
 const {box,roll,link,solid}=p;
 box(0,.026,0,.462,.052,.368,'enamel',.023);
 box(0,.056,-.018,.405,.011,.275,'graphite');
 if(lamp){
  const b=[.286,.366,.044],d=[-.157,.593+j*.052,.035];
  for(const z of [-.036,.036]){
   link([.11,.063,z+.044],[.286,.366,z+.044],.014,'nickel');
   link([.286,.366,z+.044],[d[0],d[1],z+.035],.014,col);
  }
  for(const [x,y,z] of [[.11,.065,.044],b,d])roll(x,y,z,.036,.137,'graphite','z',.036,12);
  roll(d[0],d[1]-.074,.035,.058,.094,'stainless');
  roll(d[0],d[1]-.167,.035,.153,.14,col,'y',.067,20);
  roll(d[0],d[1]-.24,.035,.142,.012,'opal');
  box(-.044,.073,-.028,.188,.025,.167,'enamel');box(-.044,.088,-.028,.114,.011,.122,'circuit');
 }else{
  link([.12,.042,.051],[.168,.39,.051],.056,'enamel',10);
  link([.168,.39,.051],[-.057,.548,.051],.053,'enamel',10);
  box(-.039,.227,.027,.341,.034,.237,'graphite',.009);
  box(-.039,.248,.027,.144,.009,.059,'stainless');
  roll(-.055,.132,.046,.059,.151,'nickel');
  roll(-.055,.214,.046,.054,.021,'opal');
  roll(.138,.335,.018,.062,.235,'graphite','z');
  roll(.138,.335,-.107,.044,.026,col,'z');
  roll(-.063,.472,.042,.065,.133,col);
  for(const t of [-1,0,1])roll(-.063+t*.057,.369,.042,.019,.096-.024*t,'stainless','y',.027,9);
  for(const n of [0,1]){
   solid(new T.CylinderGeometry(.033,.041,.154,12).rotateZ(.51).translate(-.09,.583,n*.081),'graphite');
   solid(new T.CylinderGeometry(.037,.037,.032,12).rotateZ(.51).translate(-.13,.649,n*.081),'nickel');
  }
 }
}
function filters(p,j,col,flat){
 const {box,roll,solid}=p;
 if(flat){
  for(const s of sides){
   const x=s*.197,h=s===1?.487:.337+.034*j;
   box(x,h*.5,0,.37,h,.138,'graphite',.014);
   box(x,h*.5,-.07,.345,h-.032,.025,'paper');
   for(let i=-5;i<=5;i++)box(x+i*.027,h*.5,-.091,.009,h-.046,.033,'stainless');
   box(x,h-.018,-.087,.322,.021,.014,col);
   box(x,.029,0,.387,.058,.283,'nickel',.014);
  }
 }else{
  for(const i of [-1,0,1]){
   const x=i*.269,h=.262+((j+4+i)%3)*.107;
   roll(x,h*.5,0,.106,h,i===1?'perforated':'enamel','y',.106,18);
   for(let t=0;t<16;t++){
    const a=t*tau/16;
    solid(new T.BoxGeometry(.013,h-.042,.023).rotateY(a).translate(x+.106*Math.sin(a),h*.5,.106*Math.cos(a)),i===1?'nickel':'aluminium');
   }
   for(const y of [.024,h-.024])roll(x,y,0,.123,.048,col);
   roll(x,h+.001,0,.085,.014,'stainless');
   roll(x,h+.009,0,.061,.007,'graphite');
  }
 }
}
function rotor(p,j,col,kind){
 const {roll,box,link,solid}=p;
 box(0,.022,0,.91,.044,.342,'graphite',.019);
 roll(0,.221,0,.039,.914,'stainless','x',.039,12);
 for(const s of sides){
  box(.354*s,.121,0,.096,.173,.243,'nickel',.015);
  roll(.354*s,.221,0,.082,.107,col,'x',.082,12);
  roll(.456*s,.221,0,.028,.013,'graphite','x',.028,7);
 }
 if(kind==='piston'){
  for(let i=-1;i<=1;i++){
   const x=i*.21,u=.219+.056*Math.cos(j*2.09+i*2.09),y=u+.249;
   roll(x,.221,0,.097,.113,'nickel','x',.097,12);
   link([x,u,-.055],[x,y,0],.029,'stainless');
   roll(x,u,-.068,.038,.073,col,'z',.038,8);
   roll(x,y+.043,0,.084,.145,'aluminium','y',.084,12);
   for(const a of [.062,.087])roll(x,y+a,0,.087,.011,'graphite','y',.087,12);
  }
 }else if(kind==='motor'){
  roll(0,.221,0,.144,.402,'graphite','x');
  for(let i=0;i<10;i++){
   const a=tau*i/10;
   roll(0,.221+.129*Math.sin(a),.129*Math.cos(a),.035,.441,j===2?'ochre':'red','x',.035,8);
  }
  for(const s of sides){
   roll(s*.225,.221,0,.151,.044,col,'x',.151,16);
   roll(s*.274,.221,0,.088,.067,'brass','x',.088,16);
  }
 }else{
  for(let i=-1;i<=1;i++){
   const x=i*.195,r=.083+.032*((i+j+4)%3);
   roll(x,.221,0,r,.058,i===0?col:'aluminium','x',r,16);
   for(let t=0;t<13;t++){
    const a=tau*t/13;
    solid(new T.BoxGeometry(.057,.036,.027).rotateX(a).translate(x,.221+r*Math.cos(a),r*Math.sin(a)),'stainless');
   }
   roll(x,.221,0,.057,.097,'nickel','x',.057,12);
  }
 }
}
function panel(p,j,col){
 const {box,roll}=p;
 box(0,.022,0,.777,.044,.254,'graphite',.02);
 for(const s of sides)box(s*.305,.183,.043,.032,.298,.096,'nickel');
 box(0,.296,.005,.569,.363,.038,'circuit',.009);
 for(const s of sides)roll(s*.3,.297,.011,.047,.085,col,'x',.047,9);
 for(let i=-2;i<=2;i++){
  const x=i*.096;
  box(x,.269,-.022,.069,.107,.025,i===j-1?col:'graphite');
  for(let k=0;k<3;k++)box(x+(k-1)*.024,.196,-.021,.012,.031,.018,'brass');
  roll(x,.396,-.036,.024,.049,kColor(i),'z',.024,9);
 }
 function kColor(i){return i===1?'red':'aluminium';}
}
export function sampleGeometry(kind,j){
 const p=kit('White Refit'),{box,roll}=p,col=['petrol','amber','cobalt'][j];
 if(kind==='wheel'||kind==='reuse')benchWheels(p,j,col,kind==='reuse');
 else if(['casters','grips','footrest'].includes(kind))lowerLimb(p,j,col,kind);
 else if(kind==='light'||kind==='optics')precision(p,j,col,kind==='light');
 else if(kind==='pleats'||kind==='cartridge')filters(p,j,col,kind==='pleats');
 else if(kind==='circuit')panel(p,j,col);
 else rotor(p,j,col,kind);
 // A small desk meter and parts tray. Leave the front edge of the mat clear.
 box(.791,.114,.014,.376,.228,.279,'enamel',.025);
 box(.791,.116,-.128,.334,.191,.021,'graphite',.009);
 box(.742,.118,-.142,.19,.126,.011,j===0?'spectrum':j===1?'monitor':'circuit');
 for(const x of [.876,.929])roll(x,.074,-.149,.02,.026,x===.929?col:'nickel','z',.02,8);
 box(.904,.168,-.143,.068,.033,.015,'opal');
 box(-.8,.027,0,.403,.054,.303,'nickel',.016);
 box(-.8,.054,0,.379,.019,.273,'graphite');
 for(let i=0;i<3;i++){
  const x=-.92+.117*i;
  roll(x,.089,0,.048,.051,i===j?col:'stainless','y',.048,9);
  roll(x,.116,0,.024,.006,'graphite','y',.024,9);
 }
 return finishBucket(p.d);
}
