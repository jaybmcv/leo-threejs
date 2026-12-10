import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';

const V=T.Vector3,sides=[-1,1],pi=Math.PI;
function keyboard(p,x,y,z,w){
 const {box}=p;
 box(x,y,z,w,.029,.208,'graphite',.014);
 for(let i=-2;i<=2;i++)for(let j=-6;j<=6;j++){
  if(i===2&&Math.abs(j)<3)continue;
  box(x+w*j/13.55,y+.021,z+i*.037,w/15.5,.015,.03,Math.abs(j)===6?'nickel':'aluminium');
 }
 box(x,y+.021,z+.074,w*.344,.015,.03,'aluminium');
}
function consoleDesk(p){
 const {roll,box,solid,link}=p;
 // Keep the original surface at 880 mm and the two supports one metre
 // either side of the station. A service spine mounts the three screens.
 box(0,.768,0,2.318,.11,.952,'graphite',.049);
 box(0,.844,0,2.418,.072,1.081,'enamel',.032);
 box(0,.8,.523,2.272,.022,.017,'deepTeal');
 box(0,.886,.246,1.392,.018,.503,'petrol',.009);
 box(0,.631,-.363,1.978,.216,.137,'flightBlue',.035);
 box(0,.58,-.435,1.788,.028,.021,'aluminium');
 for(const s of sides){
  const x=s*1.001;
  box(x,.389,.001,.137,.732,.77,'graphite',.048);
  box(x,.049,0,.259,.098,.882,'flightBlue',.042);
  box(x+s*.048,.388,0,.137,.632,.599,'alabaster',.046);
  box(x+s*.117,.396,0,.036,.461,.375,'vents',.015);
  box(x,.38,.391,.098,.567,.024,'nickel',.009);
  box(x,.572,.412,.047,.145,.024,'opal',.011);
  box(x,.732,.11,.256,.115,.71,'stainless',.05);
  box(x,.892,.242,.305,.036,.399,'graphite',.015);
  for(let j=0;j<3;j++)for(let i=0;i<4;i++)
   box(x+(i-1.5)*.06,.921,.201+.064*j,.048,.027,.044,i===3&&j===2?'amber':'nickel',.011);
  for(let i=-1;i<=1;i++){
   roll(x+i*.079,.934,.101,.033,.056,'softblack','y',.03,9);
   box(x+i*.079,.964,.108,.009,.006,.027,'paper');
  }
  // Vented hinged side wings, following the same angle as the glass.
  const a=-s*.42;
  function wing(u,z,w,h,d,skin){
   solid(new T.BoxGeometry(w,h,d).translate(u,0,z).rotateY(a).translate(s*.894,1.371,-.156),skin);
  }
  wing(0,0,.516,.478,.075,'flightBlue');wing(0,.041,.482,.423,.019,'stainless');
  wing(0,.054,.456,.393,.017,'blackglass');
  for(let i=0;i<3;i++){
   const q=.076-i*.08;
   solid(new T.BoxGeometry(.377,.015,.012).translate(0,q,-.038).rotateY(a).translate(s*.894,1.371,-.156),'nickel');
  }
  roll(.634*s,1.354,-.254,.033,.415,'nickel','y',.033,10);
  link([s*.117,1.214,-.341],[s*.793,1.344,-.255],.039,'graphite');
  for(const j of [-1,1])roll(s*.53,1.374+j*.236,-.292,.024,.117,'stainless','z');
 }
 box(0,.902,-.271,.716,.044,.302,'flightBlue',.021);
 box(0,1.118,-.36,.243,.42,.136,'nickel',.036);
 box(0,1.371,-.279,1.259,.627,.105,'graphite',.047);
 box(0,1.371,-.346,1.087,.505,.077,'aluminium',.032);
 box(0,1.371,-.393,.797,.298,.032,'vents',.015);
 box(0,1.371,-.22,1.218,.557,.019,'blackglass',.009);
 box(0,1.094,-.206,.204,.011,.012,'opal');
 box(0,1.688,-.282,1.031,.028,.101,'aluminium',.013);
 box(0,1.706,-.275,.277,.016,.06,'deepTeal',.007);
 keyboard(p,-.035,.918,.282,.788);
 // The curved shell lands on the pad, with a seam, two buttons and a wheel.
 box(.516,.91,.317,.126,.027,.185,'graphite',.012);
 solid(new T.SphereGeometry(1,14,5,0,2*pi,0,pi/2).scale(.069,.047,.099).translate(.516,.919,.318),'stainless');
 roll(.516,.962,.292,.017,.018,'graphite','x',.017,10);
 box(.516,.963,.271,.002,.004,.061,'nickel');
 for(const s of sides){
  const a=-s*.42;
  const strip=(u,y,w,h,k)=>solid(new T.BoxGeometry(w,h,.006).translate(u,y,.065).rotateY(a).translate(s*.894,1.371,-.156),k);
  strip(0,.147,.381,.011,'graphite');
  strip(0,-.132,.404,.006,'nickel');
  for(let i=-2;i<=2;i++)strip(i*.07,-.154,.052,.011,i===0?'opal':'graphite');
 }
 for(const s of sides){
  box(.501*s,.938,-.194,.219,.064,.179,'graphite',.021);
  for(let j=-1;j<=1;j++)box(s*.501+j*.062,.979,-.194,.043,.021,.098,j<0?'amber':'aluminium');
 }
}

function seat(p){
 const {box,roll,pad,link}=p;
 // Positive Z points to the seat back. The steel side hoops are kept
 // outside the cushion and attached to the actual pedestal.
 roll(0,.026,0,.309,.049,'graphite','y',.307,20);
 roll(0,.068,0,.303,.043,'nickel','y',.138,20);
 roll(0,.182,0,.104,.238,'flightBlue');
 roll(0,.294,0,.073,.148,'aluminium');
 box(0,.348,.005,.613,.095,.644,'graphite',.043);
 pad(0,.457,0,.663,.169,.674,'juniper');
 box(0,.803,.321,.634,.771,.108,'flightBlue',.05);
 pad(0,.836,.259,.662,.163,.682,'clinicTeal',-1.444);
 pad(0,.68,.163,.508,.101,.193,'juniper',-1.458);
 box(0,.855,.377,.551,.59,.053,'aluminium',.024);
 box(0,.882,.408,.413,.371,.024,'graphite',.011);
 box(0,.891,.424,.333,.225,.018,'vents',.007);
 box(0,1.174,.283,.444,.058,.113,'stainless',.021);
 pad(0,1.241,.241,.516,.195,.194,'juniper');
 for(const s of sides){
  link([s*.27,.354,.024],[s*.359,.677,-.141],.023,'nickel');
  link([s*.359,.685,-.133],[s*.359,.685,.231],.024,'nickel');
  box(.358*s,.717,.041,.081,.067,.472,'graphite',.032);
  box(.358*s,.754,.041,.065,.022,.448,'clinicTeal',.009);
  box(.291*s,.921,.332,.046,.283,.114,'amber',.018);
 }
}
function wall(p){
 const {box}=p;
 // No new plinth in the aisle. Ceiling standards carry the panels in
 // front of the glazed return with room for the existing risers above.
 for(const s of sides){
  box(s*1.543,.394,-.049,.081,3.385,.095,'nickel',.021);
  for(const y of [-1.241,2.022])box(s*1.543,y,-.032,.184,.107,.171,'graphite',.033);
  box(s*1.69,0,.087,.161,1.53,.091,'aluminium',.03);
  box(s*1.685,.37,.142,.091,.438,.037,'vents',.011);
  for(let j=0;j<4;j++)box(s*1.686,-.32-j*.079,.14,.059,.022,.026,j?'nickel':'opal');
 }
 box(0,0,0,3.573,1.533,.163,'flightBlue',.073);
 box(0,0,-.086,3.019,1.23,.036,'graphite',.018);
 box(0,0,-.104,2.478,.78,.025,'vents',.012);
 box(0,0,.091,3.232,1.366,.047,'nickel',.021);
 box(0,0,.117,3.187,1.337,.023,'blackglass',.011);
 box(0,.771,.041,2.41,.04,.097,'graphite',.02);
 box(0,-.749,.083,.462,.018,.021,'opal');
}
function reviewTable(p){
 const {box,roll,edge,lathe}=p;
 box(0,.723,0,3.18,.096,1.342,'graphite',.042);
 box(0,.794,0,3.426,.091,1.522,'alabaster',.044);
 box(0,.835,0,3.289,.019,1.409,'deepTeal',.009);
 box(0,.853,0,2.256,.029,1.015,'blackglass',.014);
 for(const s of sides){
  box(s*1.351,.364,0,.184,.693,1.011,'flightBlue',.061);
  box(s*1.351,.042,0,.39,.083,1.16,'graphite',.037);
  box(s*1.439,.357,0,.081,.49,.644,'vents',.033);
  box(s*1.418,.869,s*.23,.352,.042,.435,'walnut',.019);
  box(s*1.418,.898,s*.23,.329,.018,.408,'paper');
  box(s*1.418,.911,s*.23,.283,.009,.374,'folio');
  const x=s*1.42,z=-s*.348;
  roll(x,.852,z,.128,.016,'petrol');
  lathe(x,.858,z,[[.069,0],[.084,.056],[.082,.159],[.071,.158],[.069,.126],[0,.126]],'enamel',16);
  roll(x,.991,z,.067,.011,'walnut');
  // Two coloured paths loop back along a scale service manifold.
  for(let j=-1;j<=1;j++){
   const a=j*.386,b=s*.117;
   roll(a,.944,b,.093,.118,'nickel');
   roll(a,1.042,b,.085,.128,'alabaster');
   roll(a,1.068,b,.088,.031,s===1?'amber':'deepTeal');
   roll(a,1.133,b,.068,.071,'graphite','y',.037);
  }
  edge([new V(-.386,1.13,s*.116),new V(-.391,1.248,s*.119),new V(-.255,1.28,s*.129),new V(.256,1.28,s*.129),new V(.387,1.248,s*.119),new V(.386,1.13,s*.116)],.023,s===1?'amber':'deepTeal');
  roll(0,1.207,s*.119,.018,.153,'nickel');
  box(s*.68,.966,0,.181,.223,.39,'flightBlue',.044);
  box(s*.68,1.086,0,.136,.026,.321,'vents',.012);
 }
 box(0,.879,0,1.648,.049,.537,'aluminium',.022);
 box(0,.908,0,1.137,.021,.445,'graphite',.01);
}
export function systemsFurniture(kind){
 const p=kit('Flight Test');({consoleDesk,seat,wall,reviewTable})[kind](p);
 return finishBucket(p.d);
}
