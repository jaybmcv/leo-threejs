import * as T from 'three';

function cylinderSet({roll,box},item){
 const air=item==='airBottle',small=item==='bottle',light=item==='beacon';
 const glass=air?'stainless':light?'amber':item==='waterJar'?'cobalt':item==='amberJar'||small?'chestnutCap':'enamel';
 const top=air?'brass':light?'amber':small?'enamel':'petrol';
 const n=small?4:3,r=small?.061:.084,h=small?.217:.292;
 box(0,-.142,0,.637,.066,.431,'aluminium',.014);
 for(let j=0;j<n;j++){
  const x=(j-(n-1)*.5)*(.578/n);
  for(const z of (air||small||light?[-.083]:[-.093,.092])){
   roll(x,-.109+h/2,z,r,h,glass,'y',r,10);
   roll(x,-.087+h,z,r,.047,glass,'y',r*.51,10);
   roll(x,-.043+h,z,r*.55,.048,top,'y',r*.55,10);
   roll(x,-.112+h*.54,z,r+.002,h*.32,air?'deepTeal':light?'graphite':'paper','y',r+.002,10);
   if(air){
    roll(x,-.013+h,z,.015,.057,'nickel','x',.015,7);
    roll(x,-.013+h,z,.032,.016,'amber','y',.032,8);
   }else if(small)box(x,.003,z-r-.002,.058,.029,.009,'clinicTeal');
  }
 }
 for(const z of [-.208,.208])box(0,-.062,z,.635,.081,.015,'graphite');
}
export function component(p,k){
 const {roll,solid,box}=p;
 if(['airBottle','filter','waterJar','amberJar','beacon','bottle'].includes(k))return cylinderSet(p,k);
 if(k==='reel'||k==='belt'){
  box(0,-.148,0,.658,.054,.432,'graphite',.012);
  for(const x of [-.156,.156]){
   roll(x,.036,0,.124,.315,k==='belt'?'graphite':x<0?'amber':'petrol','z');
   for(const z of [-.168,.168])roll(x,.036,z,.153,.024,'aluminium','z');
   roll(x,.036,-.192,.045,.034,'graphite','z');
   roll(x,.036,-.213,.025,.014,'brass','z',.025,8);
   for(let j=0;j<5;j++){
    const a=j*2*Math.PI/5;
    roll(x+Math.sin(a)*.094,.036+Math.cos(a)*.094,-.183,.029,.008,'deepTeal','z',.029,7);
   }
  }
 }else if(k==='joint'||k==='impeller'||k==='flange'){
  box(0,-.147,0,.58,.056,.463,'graphite',.012);
  for(const x of [-.143,.143])box(x,-.059,0,.086,.138,.29,'amber',.01);
  roll(0,.071,.032,.172,.24,k==='joint'?'petrol':'nickel','z');
  roll(0,.071,-.099,.191,.025,'aluminium','z',.191,24);
  roll(0,.071,-.112,.148,.032,'graphite','z');
  const blades=k==='impeller',count=blades?12:8;
  for(let j=0;j<count;j++){
   const a=Math.PI*2*j/count;
   if(blades)solid(new T.BoxGeometry(.114,.032,.012).rotateX(.477).rotateZ(.35).translate(.091,0,0).rotateZ(a).translate(0,.071,-.151),'stainless');
   else roll(.167*Math.sin(a),.071+.167*Math.cos(a),-.119,.014,.024,'brass','z',.014,6);
  }
  roll(0,.071,-.155,k==='joint'?.105:.052,.084,'brass','z');
  roll(0,.071,-.196,k==='joint'?.079:.036,.013,'graphite','z');
 }else if(k==='board'||k==='meter'||k==='grid'){
  box(0,.014,.008,.644,.378,.441,k==='meter'?'deepTeal':'graphite',.024);
  for(const x of [-.272,.272])box(x,.014,-.218,.022,.326,.031,'aluminium');
  if(k==='meter'){
   for(const x of [-.123,.123]){
    roll(x,.057,-.221,.103,.027,'nickel','z');
    roll(x,.057,-.237,.089,.014,'gauge','z');
    box(x,-.095,-.22,.16,.037,.019,'manifest');
   }
  }else for(let j=0;j<5;j++){
   const x=(j-2)*.09;
   box(x,.01,-.215,.083,.279,.046,k==='grid'?'enamel':'circuit',.006);
   box(x,.076,-.246,.04,.079,.028,j%2?'amber':'deepTeal');
   box(x,-.087,-.243,.052,.023,.019,'aluminium');
  }
 }else throw Error('Unmapped stock item '+k);
}
