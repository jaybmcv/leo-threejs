import * as T from 'three';
import {finishBucket} from './ship-fixture-geometry.js';
import {kit} from './ship-maker-rooms.js';

const bundlesByRoom={
 laundry:['folds','basket','bath','kit','case','towels','kit','folds','basket','towels','bath','case','towels','basket','case','folds'],
 folding:['basket','folds','towels','case','kit','towels','folds','case','basket','kit','folds','towels']
};
export const bundleFor=(theme,index)=>{
 const order=bundlesByRoom[theme];
 return order?order[index%order.length]:'folds';
};
export const linen=new Set(['laundry','folding','press']);
const sides=[-1,1];
function base({box},skin,washer){
 box(0,-.598,0,2.284,.161,.757,'graphite',.029);
 box(0,-.546,0,2.377,.062,.835,'aluminium',.018);
 box(0,-.106,.374,2.356,.857,.083,skin,.022);
 for(const s of sides){
  box(s*1.151,-.109,0,.093,.856,.789,skin,.03);
  box(s*1.188,-.029,0,.039,.563,.586,'enamel',.019);
  for(let j=0;j<5;j++)box(1.211*s,-.116-j*.038,0,.013,.019,.429,'nickel');
  const x=s*.581;
  box(x,-.068,.423,1.059,.602,.032,'aluminium',.015);
  box(x,-.083,.441,.951,.422,.019,washer?'vents':'enamel');
  if(!washer)for(const s of sides)for(let j=0;j<3;j++)box(x+s*(.246+j*.085),-.087,.454,.036,.345,.016,skin);
 }
 box(0,-.105,0,.065,.849,.773,'aluminium');
}
function washers(p){
 const {box,roll}=p;base(p,'deepTeal',true);
 for(const s of sides){
  const x=s*.6;
  box(x,.031,-.017,1.174,1.149,.804,'enamel',.034);
  box(x,.448,-.417,1.14,.213,.045,'petrol',.021);
  box(x+.344,.447,-.448,.268,.131,.026,'vents');
  roll(x-.378,.449,-.469,.067,.075,'aluminium','z',.067);
  roll(x-.378,.449,-.508,.053,.012,'graphite','z',.053);
  box(x-.378,.479,-.517,.009,.027,.008,'opal');
  box(x-.039,.447,-.446,.447,.142,.023,'blackglass',.01);
  for(const sign of sides)box(x+sign*.402,-.427,-.43,.184,.034,.044,'aluminium',.013);
 }
 box(0,.627,0,2.411,.104,.883,'deepTeal',.036);
 box(0,.674,0,2.354,.036,.841,'enamel',.017);
 box(0,.598,.427,2.27,.098,.041,'aluminium',.018);
}
function drum({solid,roll,box}){
 const y=-.061;
 roll(0,y,0,.381,.069,'graphite','z',.386,28);
 roll(0,y,-.037,.314,.019,'perforated','z',.314,24);
 for(let j=0;j<3;j++){
  const theta=j*Math.PI*2/3;
  solid(new T.BoxGeometry(.108,.21,.027).translate(0,.169,0).rotateZ(theta).translate(0,y,-.052),'nickel');
 }
 roll(0,y,-.069,.126,.029,'blackglass','z',.126,22);
 for(const [r,t,z,k] of [[.373,.029,-.03,'aluminium'],[.324,.037,-.051,'deepTeal'],[.288,.014,-.07,'stainless']])
  solid(new T.TorusGeometry(r,t,6,30).translate(0,y,z),k);
 box(.369,y,-.057,.105,.261,.076,'aluminium',.028);
 box(-.349,y,-.076,.077,.212,.075,'petrol',.032);
}
function sorting(p,press){
 const {box,roll,link}=p,skin=press?'flightBlue':'petrol';
 base(p,skin,false);
 // The mat is at normal worktop height. Towels adopt the new top
 // elevation with the same placement on the prepared plan.
 box(0,.305,0,2.415,.099,.866,'oak',.035);
 box(0,.357,-.037,2.289,.014,.667,press?'aluminium':'blotter');
 for(const s of sides){
  box(s*1.067,.742,.337,.091,.864,.108,skin,.021);
  box(s*1.069,.478,.331,.131,.168,.166,'aluminium',.022);
 }
 if(press){
  for(const x of [-.598,.598]){
   roll(x,.633,.138,.188,.942,'linen','x',.188,20);
   for(const s of sides){
    roll(x+.457*s,.633,.138,.193,.055,'aluminium','x',.193,18);
    box(x+.457*s,.643,.177,.069,.519,.327,skin,.031);
    roll(x+.506*s,.635,.138,.07,.062,'brass','x',.07,12);
   }
  }
  box(0,.967,.187,2.287,.227,.424,skin,.044);
  box(0,.936,-.037,2.092,.049,.028,'amber');
  box(0,.826,.174,2.058,.046,.316,'nickel');
  for(const x of [-.54,.54])box(x,.373,-.109,.711,.018,.457,'creamCloth');
 }else{
  roll(0,1.002,.252,.023,2.155,'brass','x');
  for(const x of [-.855,-.437,0,.437,.855]){
   const k=x<0?'sage':x>0?'ocean':'creamCloth';
   link([x,1.005,.251],[x,.919,.245],.016,'nickel');
   link([x,.936,.245],[x-.161,.873,.244],.018,'oak');
   link([x,.936,.245],[x+.161,.873,.244],.018,'oak');
   box(x,.711,.243,.313,.341,.073,k,.029);
   for(const y of [.57,.602])box(x,y,.243,.298,.015,.081,'linen');
  }
 }
 box(0,1.142,.284,2.286,.098,.206,skin,.031);
 box(0,1.089,.237,2.106,.021,.083,'opal');
 box(0,1.143,.389,1.896,.044,.021,'aluminium');
}
function drawer(p,press){
 const {box}=p;
 box(0,-.129,.432,1.071,.768,.776,'graphite',.018);
 for(let j=0;j<3;j++){
  const y=.114-j*.247;
  box(0,y,.027,1.052,.231,.061,'enamel',.023);
  box(0,y+.013,-.012,.336,.087,.037,press?'flightBlue':'petrol',.016);
  box(0,y+.024,-.038,.228,.029,.021,'aluminium',.012);
  box(.362,y,-.014,.109,.082,.022,['clay','sage','ocean'][j]);
 }
}
function bundles(p,part,theme){
 const {box,roll}=p,low=theme!=='laundry',y=low?-.416:-.088;
 if(theme==='press'){
  box(0,y+.025,-.308,.704,.043,.205,'linen',.019);
  for(const x of [-.26,-.21])box(x,y+.051,-.313,.015,.012,.195,'ocean');
 }else if(part==='kit'){
  // A low tray, measuring scoop, capped bottles and folded cloth.
  const z=low?-.093:0;
  box(0,y+.037,z,.794,.072,.45,'cargoJade',.028);
  for(const s of sides)box(.379*s,y+.079,z,.043,.066,.442,'aluminium',.014);
  for(const [x,h,c] of [[-.263,.297,'sage'],[-.083,.346,'ocean']]){
   box(x,y+.072+h*.5,z,.162,h,.22,'enamel',.042);
   box(x,y+.067+h*.512,z,.164,h*.49,.229,c,.008);
   box(x,y+.078+h*.512,z-.116,.087,.027,.008,'paper');
   roll(x,y+.079+h,z,.046,.053,c,'y',.048,12);
  }
  box(.201,y+.118,z,.303,.095,.37,'creamCloth',.027);
  roll(.204,y+.211,z,.087,.095,'aluminium','y',.101,12);
  roll(.204,y+.259,z,.083,.004,'nickel','y',.083,12);
 }else if(part==='case'||part==='basket'){
  const casework=part==='case';
  box(0,y+.161,-.057,.849,.318,.472,casework?'clinicTeal':'perforated',.051);
  for(const h of [.067,.284])box(0,y+h,-.057,.88,.051,.505,casework?'aluminium':'oak',.021);
  if(casework){
   box(0,y+.32,-.055,.849,.048,.485,'petrol',.023);
   box(0,y+.179,-.298,.339,.098,.014,'manifest');
   for(const s of sides)box(.316*s,y+.235,-.317,.055,.154,.028,'nickel',.009);
  }else for(let j=-2;j<=2;j++){
   const x=j*.153;
   roll(x,y+.329,-.058,.073,.396,j%2?'creamCloth':'sage','z',.073,10);
   roll(x,y+.329,-.261,.039,.017,'alabaster','z',.039,10);
  }
 }else{
  const count=low?2:part==='bath'?5:part==='towels'?3:4;
  for(let j=0;j<count;j++){
   const h=y+.044+j*.087,x=j%2?.013:-.009,z=low?-.13:0,d=low?.426:.581;
   box(x,h,z,.766,.088,d,part==='bath'?(j%2?'sage':'ocean'):part==='towels'?(j%2?'clay':'creamCloth'):j%2?'creamCloth':'linen',.035);
   for(const offset of [.212,.269]){
    box(x+offset,h+.044,z,.021,.004,d-.042,part==='bath'?'linen':'ocean');
    for(const s of sides)box(x+offset,h,z+d*.5*s,.021,.054,.012,part==='bath'?'linen':'ocean');
   }
  }
 }
}
export function linenModel(theme,part,look){
 const p=kit(look),wash=theme==='laundry';
 if(part==='cold_cabinet')wash?washers(p):sorting(p,theme==='press');
 else if(part==='cabinet_screen')wash?drum(p):drawer(p,theme==='press');
 else bundles(p,part,theme);
 return finishBucket(p.d);
}
