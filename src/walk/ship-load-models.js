// Miniatures on the cargo briefing tables. Each lesson shares a single
// instanced model regardless of the row or which way the desk is facing.
import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';

const sides=[-1,1],V=T.Vector3;
function container(p,x,y,z,k){
 const {box}=p;
 box(x,y+.056,z,.232,.11,.111,k,.006);
 for(const s of sides){
  for(let j=-3;j<=3;j++)box(x+j*.028,y+.054,z+s*.056,.008,.081,.008,k);
  for(const t of sides)box(x+s*.114,y+.056,z+t*.054,.012,.112,.013,'stainless');
  box(x,y+.107,z+s*.054,.233,.011,.008,'nickel');
  box(x+.066,y+.079,z+s*.061,.049,.024,.004,'paper');
  for(const t of sides)box(x+s*.116,y+.056,z+t*.023,.006,.071,.007,'aluminium');
 }
}
function dock(p){
 const {box}=p;
 box(0,.02,0,.935,.04,.678,'aluminium',.018);
 box(0,.044,0,.918,.013,.66,'flightBlue',.006);
 for(const s of sides){
  box(0,.052,s*.307,.862,.005,.005,'aluminium');
  box(s*.432,.052,0,.005,.005,.613,'aluminium');
  box(0,.052,s*.081,.852,.005,.005,'amber');
  for(let j=0;j<3;j++)box(-.402+j*.022,.053,s*.284,.011,.004,.013,'amber');
 }
 for(let i=-6;i<=6;i++)box(i*.067,.052,0,.036,.004,.005,'paper');
}
function gantry(p){
 const {roll,box,link}=p;
 dock(p);
 for(const s of sides){
  const x=s*.347;
  box(x,.065,0,.037,.023,.587,'nickel');
  for(const t of sides){
   box(x,.093,t*.149,.082,.054,.134,'graphite',.011);
   for(const j of sides)roll(x,.091,t*.15+j*.04,.026,.083,'softblack','x',.026,8);
   link([x,.116,t*.177],[x,.497,t*.046],.019,'amber',6);
   link([x,.185,t*.151],[x,.307,0],.008,'nickel',5);
   box(x,.487,t*.048,.071,.057,.079,'amber',.006);
   box(x,.51,t*.055,.069,.015,.079,'graphite');
   box(x,.566,t*.059,.029,.028,.032,'opal',.004);
  }
  box(x,.303,0,.025,.018,.219,'amber');
  box(x,.482,0,.036,.023,.208,'graphite');
  // Twin top rails carry the trolley and the four lift lines.
  box(0,.512,s*.045,.818,.048,.021,'amber');
  box(0,.541,s*.045,.817,.011,.03,'nickel');
  box(.15,.548,s*.047,.083,.018,.018,'graphite');
  for(let j=0;j<5;j++)box(-.282+j*.034,.514,s*.056,.015,.022,.004,'softblack');
  for(const t of sides){
   link([.15+s*.057,.486,t*.038],[.15+s*.099,.343,t*.042],.003,'softblack',5);
   box(.15+s*.10,.341,t*.042,.027,.028,.027,'amber');
  }
 }
 box(.15,.503,0,.158,.057,.142,'graphite',.008);
 box(.15,.555,0,.117,.065,.117,'amber',.009);
 box(.15,.342,0,.209,.017,.094,'nickel');
 box(-.276,.451,-.067,.067,.126,.104,'amber',.007);
 box(-.276,.458,-.078,.071,.06,.095,'sightGlass');
 container(p,.15,.218,0,'claret');
 container(p,-.133,.056,-.17,'cobalt');container(p,-.133,.171,-.17,'cargoJade');
 container(p,.135,.056,.186,'clay');
}
function hauler(p){
 const {roll,box}=p;
 dock(p);
 for(const x of [-.284,-.103,.102,.28]){
  roll(x,.111,0,.023,.277,'nickel','z',.023,7);
  for(const s of sides){
   roll(x,.112,.129*s,.057,.048,'softblack','z',.057,12);
   roll(x,.112,.153*s,.041,.014,'aluminium','z',.041,10);
   roll(x,.112,.163*s,.019,.009,'amber','z',.019,9);
  }
 }
 box(0,.137,0,.717,.051,.21,'graphite',.018);
 box(0,.182,0,.747,.058,.257,'amber',.013);
 box(.079,.214,0,.572,.02,.25,'aluminium');
 box(-.298,.257,0,.154,.126,.211,'cobalt',.018);
 box(-.303,.316,0,.138,.084,.195,'blackglass',.014);
 box(-.292,.373,0,.163,.03,.221,'enamel',.012);
 for(const s of sides){
  for(const x of [-.354,-.263])box(x,.318,.098*s,.014,.105,.012,'enamel');
  for(let i=0;i<6;i++)box(-.151+i*.062,.183,.13*s,.033,.021,.005,'flightBlue');
  box(-.376,.249,.076*s,.016,.026,.067,'opal');
  box(.374,.182,.084*s,.014,.027,.049,'claret');
  for(const x of [-.063,.186])container(p,x,.227,s*.06,x<0?'clay':s>0?'petrol':'cobalt');
 }
 roll(-.298,.401,0,.02,.028,'amber');
}
function line(p){
 const {box,roll}=p;
 dock(p);
 for(const s of sides){
  box(0,.162,s*.108,.76,.046,.027,'nickel');
  for(const x of [-.339,.339]){
   box(x,.096,s*.105,.045,.091,.041,'graphite');
   box(x,.064,s*.106,.062,.02,.073,'amber');
  }
  box(.084,.261,s*.141,.124,.396,.048,'cobalt',.011);
  box(.084,.26,s*.168,.092,.312,.019,'enamel');
  box(.084,.359,s*.18,.037,.079,.011,'deepTeal');
  box(.084,.404,s*.17,.093,.014,.019,'opal');
  box(.084,.239,s*.114,.083,.019,.017,'opal');
 }
 for(let i=0;i<19;i++)roll(-.358+i*.04,.174,0,.016,.192,'stainless','z',.016,7);
 box(.084,.454,0,.13,.065,.347,'cobalt',.012);
 box(.084,.426,0,.088,.023,.219,'opal');
 for(const [x,r] of [[-.254,.093],[-.065,.071],[.28,.131]]){
  box(x,.194+r/2,0,r*1.23,r,.128,'carton',.007);
  box(x,.194+r+.001,0,.022,.004,.122,'tape');
  box(x+.027,.194+r+.002,.025,.036,.004,.023,'paper');
  for(const s of sides)box(x,.194+r/2,s*.064,.023,r,.004,'tape');
 }
}
function parcel(p){
 const {roll,box,solid}=p;
 // A desk scale with an indicator, a parcel and a sprung label feed.
 box(-.081,.045,0,.584,.088,.57,'flightBlue',.031);
 box(-.081,.089,0,.536,.024,.531,'nickel',.011);
 box(-.081,.109,.012,.564,.027,.5,'stainless',.013);
 box(-.079,.251,.017,.394,.26,.347,'carton',.01);
 box(-.079,.382,.017,.057,.004,.344,'tape');
 box(.014,.383,-.04,.109,.005,.132,'manifest');
 for(const s of sides)box(-.079,.341,.017+s*.174,.059,.081,.004,'tape');
 for(const s of sides)roll(-.079+s*.186,.012,-.196,.033,.025,'graphite');
 box(-.085,.044,-.286,.207,.058,.011,'sortControl');
 for(let j=0;j<3;j++)box(.052+j*.038,.042,-.289,.032,.025,.012,j?'aluminium':'amber');
 box(.334,.087,.048,.22,.174,.318,'graphite',.025);
 box(.334,.181,.045,.221,.072,.29,'enamel',.026);
 box(.334,.142,-.11,.169,.018,.024,'softblack');
 roll(.334,.225,.1,.076,.138,'paper','x',.076,16);
 for(const s of sides){
  box(.334+s*.091,.225,.103,.023,.135,.198,'flightBlue',.011);
  roll(.334+s*.11,.227,.1,.027,.035,'nickel','x');
 }
 solid(new T.BoxGeometry(.122,.005,.187).rotateX(-.527).translate(.334,.098,-.192),'manifest');
}

export function loadModel(name){
 const p=kit('Flight Test');({gantry,hauler,line,parcel})[name](p);
 return finishBucket(p.d);
}
