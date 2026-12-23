import {parts} from './ship-salon-joinery.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {cushion} from './ship-soft-furnishings.js';

// All replacements use the baked instance centre, in metres. Local -Z
// is the playing side. Key bed and music desk share the stage datum.
export function studyModel(kind,look){
 const {d,box,lathe}=parts(look);
 const synth=kind==='organ',wood=synth?'deepTeal':'walnut';
 if(kind==='stage'||kind==='tealStage'){
  box(0,-.015,0,3.2,.11,2.8,'walnut',.025);
  box(0,.042,0,3.17,.016,2.77,'brass');
  box(0,.057,0,3.14,.014,2.74,'oak');
  box(0,.065,0,2.93,.006,2.53,'brass');
  box(0,.069,0,2.89,.004,2.49,kind==='stage'?'claret':'juniper');
 }else if(kind==='piano'||synth){
  box(0,-.23,.129,1.58,1.186,.364,wood,.029);
  box(0,-.207,.313,1.437,.931,.021,'graphite');
  for(let i=-8;i<=8;i++)box(.081*i,-.207,.33,.046,.922,.035,i%4?wood:'brass');
  box(0,-.796,.096,1.645,.108,.46,'softblack',.016);
  box(0,-.744,.096,1.627,.016,.448,'brass');
  box(0,-.425,-.058,1.422,.51,.024,synth?'perforated':'oak',.011);
  for(const s of [-1,1]){
   box(s*.777,-.216,.023,.085,1.162,.554,wood,.019);
   box(s*.773,-.465,-.275,.082,.68,.083,wood,.012);
   box(s*.773,-.804,-.133,.109,.091,.401,wood,.014);
   for(const y of [-.71,-.18])box(s*.773,y,-.275,.09,.022,.09,'brass');
   box(s*.774,.014,-.18,.109,.164,.36,wood,.02);
   box(s*.649,-.422,-.077,.011,.491,.013,'brass');
  }
  for(let i=-1;i<=1;i++)box(i*.097,-.739,-.196,.056,.035,.174,'brass',.011);
  box(0,.39,.073,1.68,.064,.524,wood,.016);
  box(0,.35,.068,1.634,.017,.487,'brass');
  box(0,.204,-.076,1.447,.23,.058,synth?'graphite':'walnut',.012);
  for(const s of [-1,1])for(let i=0;i<11;i++){
   const x=s*(.276+i*.039);
   box(x,.203,-.112,.016,.174,.014,synth?'nickel':'oak');
   if(synth)box(x,.157+(i*7%9)*.012,-.126,.029,.023,.021,i%4?'alabaster':'amber');
  }
  box(0,.211,-.113,.415,.147,.02,synth?'spectrum':'softblack');
  if(!synth)for(let i=-5;i<=5;i++)box(i*.021,.207,-.126,.01,.068-Math.abs(i)*.01,.01,'brass');
  box(0,-.08,-.194,1.625,.115,.407,wood,.02);
  box(0,-.066,-.398,1.552,.012,.009,'brass');
  // A0 to C8. Continuous dark key slip underneath cut keys.
  box(0,-.017,-.254,1.436,.027,.241,'softblack');
  for(let i=0;i<52;i++){
   const x=(25.5-i)*.027;
   box(x,.008,-.251,.0257,.027,.232,'alabaster');
   if(i<51&&[0,2,3,5,6].includes(i%7))box(x-.0135,.036,-.206,.015,.035,.14,'softblack');
  }
  // Low upholstered bench entirely within the existing platform.
  for(const x of [-.403,.403])for(const z of [-1.1,-.781]){
   box(x,-.638,z,.067,.417,.067,wood,.008);
   box(x,-.818,z,.072,.063,.072,'brass',.006);
  }
  box(0,-.446,-.94,.926,.093,.451,wood,.016);
  box(0,-.399,-.94,.912,.016,.432,'brass');
  cushion(d,look,[0,-.354,-.94],[.957,.107,.47],synth?'ocean':'creamCloth',0,20);
 }else if(kind==='score'){
  for(const s of [-1,1])box(s*.196,-.249,.013,.023,.223,.045,'brass');
  box(0,0,0,.642,.418,.045,'walnut',.011);
  box(0,-.197,-.036,.692,.03,.096,'brass',.009);
  for(const s of [-1,1]){
   box(s*.146,.006,-.027,.284,.363,.012,'paper');
   for(let line=0;line<4;line++){
    const y=.126-line*.081;
    for(let i=0;i<5;i++)box(s*.146,y-i*.008,-.034,.24,.0018,.002,'graphite');
    for(let i=0;i<8;i++){
     const x=s*.146-.101+i*.028,mid=y-.004*((i*i+3*line+5*s+9)%9);
     box(x,mid,-.036,.009,.006,.003,'softblack');
     box(x-.004,mid+.011,-.036,.002,.024,.002,'softblack');
    }
   }
  }
 }else if(kind==='base'){
  lathe(0,0,0,[[0,-.45],[.402,-.45],[.416,-.414],[.39,-.366],[.24,-.332],[.22,-.286],[0,-.286]],'deepTeal',32);
  lathe(0,0,0,[[.406,-.434],[.419,-.416],[.414,-.397],[.404,-.39]],'brass',32);
 }else if(kind==='post'){
  box(0,0,0,.08,2.15,.70,'deepTeal',.014);
  box(0,0,-.353,.026,2.13,.009,'brass');
 }else if(kind==='shelf'){
  box(0,0,0,2.45,.06,.78,'walnut',.011);
  box(0,.002,-.39,2.43,.013,.008,'brass');
  box(0,-.04,-.243,2.18,.026,.063,'opal');
  for(let i=-2;i<=2;i++){
   box(i*.4,0,-.4,.168,.05,.016,'brass');
   box(i*.4,0,-.41,.144,.036,.006,'paper');
  }
 }else if(kind==='tray'){
  box(0,-.009,0,2.18,.102,.56,'deepTeal',.014);
  box(0,.036,0,2.19,.018,.571,'brass',.006);
  box(0,.048,0,2.116,.021,.494,'walnut');
  for(let j=-2;j<=2;j++)lathe(.4*j,0,0,[[.122,.053],[.138,.086],[.143,.093],[.123,.098],[.121,.058]],'oak',16);
 }else if(kind==='archive'){
  box(0,0,0,2.4,2.15,.05,'deepTeal');
  box(0,1.068,-.309,2.482,.08,.854,'walnut',.014);
  box(0,1.019,-.308,2.354,.023,.779,'brass');
  box(0,1.001,-.422,2.199,.026,.33,'opal');
  for(let j=0;j<6;j++)for(let i=0;i<5;i++){
   const x=(i-2)*.451,y=(2.5-j)*.328;
   box(x,y,.049,.438,.314,.066,(i+j)%3?'walnut':'oak',.009);
   box(x,y+.043,.09,.207,.084,.022,'brass',.008);
   box(x,y+.043,.104,.177,.059,.008,'paper');
   box(x,y-.054,.104,.149,.026,.056,'brass',.008);
  }
  for(const x of [-1.151,1.151])box(x,0,.049,.035,2.059,.061,'brass');
 }
 return finishBucket(d);
}
