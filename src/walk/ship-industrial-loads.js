import * as T from 'three';

export const hardware=new Set(['drums','hubs','rollers','reel','copper','pump','pipes','fan','motor']);
const sides=[-1,1],tau=Math.PI*2;
function cable(p,copper){
 const {box,roll}=p,frame=copper?'oak':'petrol',strand=copper?'ochre':'cobalt';
 for(const s of sides){
  roll(.418*s,.159,0,.506,.081,frame,'x',.506,24);
  roll(.461*s,.159,0,.37,.012,'graphite','x',.37,24);
  roll(.47*s,.159,0,.219,.023,'aluminium','x',.219,16);
  roll(.492*s,.159,0,.113,.041,'graphite','x',.113,14);
  for(let j=0;j<6;j++){
   const a=tau*j/6;
   roll(.47*s,.159+.294*Math.cos(a),.294*Math.sin(a),.038,.025,frame,'x',.038,8);
  }
  box(0,-.322,s*.362,1.034,.149,.156,'nickel',.013);
 }
 roll(0,.159,0,.404,.791,strand,'x',.404,24);
 for(let i=0;i<14;i++)roll((i-6.5)*.053,.159,0,.418,.037,strand,'x',.418,20);
 box(0,.16,-.414,.225,.136,.017,'manifest');
}
function stock(p,key){
 const {box,roll}=p,wide=key==='rollers';
 for(const s of sides){
  box(0,-.312,s*.34,.964,.171,.173,'oak',.016);
  for(const x of [-.481,.481])box(x,.158,s*.34,.058,1.053,.109,'nickel',.016);
 }
 const r=wide?.206:.142;
 for(let i=0;i<3;i++){
  const n=wide?2:3;
  for(let j=0;j<n;j++){
   const x=(j-(n-1)*.5)*r*2.06,y=-.226+r*(1+i*2.01);
   roll(x,y,0,r,1.153,wide?'cobalt':'aluminium','z',r,14);
   for(const s of sides){
    roll(x,y,s*.582,r*.91,.026,'nickel','z',r*.91,14);
    roll(x,y,s*.598,r*(wide?.526:.78),.023,'graphite','z',r*(wide?.526:.78),14);
    if(wide)roll(x,y,s*.631,r*.31,.059,'brass','z',r*.31,10);
   }
  }
 }
}
function drive(p,k){
 const {roll,box,solid,link}=p;
 for(const x of [-.331,.331])box(x,-.332,0,.168,.121,1.142,'nickel',.014);
 for(const z of [-.326,.326])box(0,-.244,z,.938,.063,.184,'aluminium',.015);
 if(k==='fan'){
  for(const x of [-.356,.356]){
   box(x,.013,0,.137,.46,.46,'deepTeal',.028);
   for(const z of [-.4,.4])link([x,-.248,z],[x,.299,.027],.034,'nickel');
  }
  solid(new T.TorusGeometry(.449,.049,6,32).translate(0,.379,0),'petrol');
  solid(new T.TorusGeometry(.45,.021,5,32).translate(0,.379,-.055),'aluminium');
  roll(0,.379,.187,.151,.54,'graphite','z',.151);
  for(let i=0;i<9;i++){
   const a=tau*i/9;
   solid(new T.SphereGeometry(1,8,5).scale(.069,.176,.033).rotateX(.26).rotateZ(-.42).translate(.033,.254,0).rotateZ(a).translate(0,.379,0),'brass');
   if(i%3===0)link([0,.379,.195],[Math.sin(a)*.457,.379+Math.cos(a)*.457,.011],.014,'aluminium');
  }
  roll(0,.379,-.079,.119,.057,'cobalt','z',.119,20);
  roll(0,.379,-.115,.072,.027,'aluminium','z',.072,12);
  box(0,.274,.428,.317,.338,.197,'flightBlue',.022);
  box(0,.251,.542,.208,.164,.044,'vents');
 }else if(k==='hubs'){
  for(const s of sides)box(s*.273,.034,0,.166,.492,.868,'graphite',.031);
  roll(0,.277,0,.099,1.203,'aluminium','z',.099);
  for(const z of [-.418,-.288,.222,.391]){
   roll(0,.277,z,.38,.09,'petrol','z',.38,20);
   roll(0,.277,z-.039,.286,.043,'nickel','z',.286,20);
   roll(0,.277,z-.055,.15,.054,'brass','z',.15,14);
   for(let i=0;i<8;i++)roll(.221*Math.cos(tau*i/8),.277+.221*Math.sin(tau*i/8),z-.062,.036,.032,'graphite','z',.036,6);
  }
 }else if(k==='drums'){
  for(const s of sides){
   roll(.242*s,.228,0,.214,.885,s<0?'indigo':'petrol','y',.214,16);
   for(const h of [-.179,.104,.389,.65])roll(s*.242,h,0,.227,.053,'aluminium','y',.227,16);
   roll(.242*s,.713,0,.151,.084,'nickel','y',.124,14);
   roll(.242*s,.776,0,.089,.055,'graphite','y',.089,10);
   box(.242*s,.26,-.215,.194,.139,.025,'manifest');
  }
 }else{
  box(0,-.108,0,.618,.219,.764,'flightBlue',.029);
  roll(0,.241,0,.333,.84,'petrol','z',.333,20);
  for(let j=0;j<16;j++){
   const a=tau*j/16;
   solid(new T.BoxGeometry(.035,.078,.787).translate(0,.352,0).rotateZ(a).translate(0,.241,0),'cobalt');
  }
  for(const s of sides){
   roll(0,.241,.418*s,.361,.083,'aluminium','z',.361,20);
   roll(0,.241,.479*s,.219,.089,'flightBlue','z',.219,18);
   roll(0,.241,.532*s,.14,.093,'nickel','z',.14,16);
   roll(0,.241,.584*s,.079,.034,'graphite','z',.079,12);
   for(let j=0;j<8;j++)roll(Math.sin(j*tau/8)*.284,.241+Math.cos(j*tau/8)*.284,.466*s,.029,.026,'graphite','z',.029,6);
  }
  if(k==='pump'){
   roll(0,.697,0,.126,.317,'deepTeal');roll(0,.871,0,.224,.063,'nickel');roll(0,.912,0,.112,.029,'blackglass');
   for(const x of [-.177,.177])roll(x,.911,0,.021,.037,'aluminium','y',.021,6);
  }else{
   box(0,.675,0,.417,.216,.465,'amber',.03);
   box(0,.789,0,.436,.038,.489,'nickel',.014);
   box(0,.682,-.236,.214,.119,.018,'circuit');
  }
 }
}
export function industrialLoad(p,key){
 p.box(0,-.417,0,1.018,.064,1.19,'graphite',.019);
 if(key==='copper'||key==='reel')cable(p,key==='copper');
 else if(key==='rollers'||key==='pipes')stock(p,key);else drive(p,key);
}
