import * as T from 'three';
import {parts} from './ship-salon-joinery.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {cushion} from './ship-soft-furnishings.js';

// Only these rooms opt in. Keep the native owner runs, activity surfaces, signs,
// interaction targets and instance counts. Related props share the host's origin.
const study={
 P4_sofa_arm:'arm',P4_sofa_plinth:'sofa',P4_seat_back:'back',P4_seat_cushion:'seat',
 P4_low_table:'reader',P4_bookshelf_body:'stack',P4_bookshelf_shelf:'shelf',P4_book_spine:'books',
 P4_plant_pot:'urn',P4_pendant_shade:'pendant_shade'
};
const club={
 Recreation_table_body:'game',Recreation_table_leg:'leg',Recreation_couch_base:'base',
 Recreation_couch_arm:'arm',Seat_cushion:'bench',Seat:'seat',Back:'back',
 Recreation_coffee_table:'coffee',Recreation_coffee_base:'foot',Recreation_table_rail:'rail'
};
const studio={
 Hand_tool:'replaced',Sewing_machine_arm:'replaced',Sewing_machine:'sewing',
 Parts_tray:'tray',Seat:'seat',Back:'back',Seat_base:'stool',Repair_mat:'motor'
};
const library={Equipment_case:'case',Status_display:'desk'};
export const makerNames=new Set([...Object.keys(club),...Object.keys(studio),...Object.keys(library),'Tool']);
const extras=new Set(['P4_sofa_arm','P4_sofa_plinth','P4_bookshelf_body','P4_bookshelf_shelf','P4_plant_pot']);
export const makerPart=n=>extras.has(n);
export function makerRecipe(id,n,c){
 if(id==='d16-new-1')return study[n];
 if(id==='d16-recreation-4')return club[n];
 if(id==='d15-library-aft')return library[n];
 if(id==='d15-repair-aft')return n==='Tool_board'&&c?(c.x<-235?'seam':'service'):studio[n];
 if(id==='d16-community-8'){
  if(n==='Tool')return 'replaced';
  if(n==='Tool_board'&&c)return c.x<85?'railway':c.x<96?'cutter':c.x<106?'flight':'schooner';
 }
}
const pi=Math.PI,V=T.Vector3;
export function kit(look){
 const p=parts(look);
 p.roll=(x,y,z,r,h,k,axis='y',t=r,n=16)=>{
  const g=new T.CylinderGeometry(t,r,h,n);
  if(axis==='x')g.rotateZ(-pi/2);if(axis==='z')g.rotateX(pi/2);
  p.solid(g.translate(x,y,z),k);
 };
 p.link=(a,b,r,k,n=7)=>{
  const v=new V(...a),w=new V(...b),g=new T.CylinderGeometry(r,r,v.distanceTo(w),n);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),w.clone().sub(v).normalize()));
  p.solid(g.translate(...v.lerp(w,.5).toArray()),k);
 };
 p.pad=(x,y,z,w,h,d,k,a=0)=>cushion(p.d,look,[x,y,z],[w,h,d],k,a);
 return p;
}

function boat(p,two){
 const {box,solid,link,roll}=p;
 // A lofted hull with a sharp stem and a brass sheer line.
 const sections=[[-.98,0,.27,.22],[-.74,.149,.19,.092],[-.46,.182,.16,0],[.12,.19,.155,0],[.67,.145,.18,.066],[.98,0,.255,.241]];
 for(const [a,b,k] of [[0,.32,'claret'],[.32,.91,'deepTeal'],[.91,1,'brass']]){
  for(const s of [-1,1]){
   const rows=[a,b].map(t=>sections.map(([x,r,u,keel])=>new V(x,.134+u*t+keel*(1-t),.624+s*r*(.25+.75*t))));
   if(s<0)rows.reverse();p.sweep(rows,k);
  }
 }
 p.sweep([1,-1].map(s=>sections.map(([x,r,u])=>new V(x,.134+u,.624+s*r))),'oak');
 p.sweep([-1,1].map(s=>sections.map(([x,r,,keel])=>new V(x,.134+keel,.624+s*r*.25))),'claret');
 for(const x of [-.46,.36]){
  latheStand(x,x<0?.08:.112);
 }
 function latheStand(x,h){
  p.lathe(x,.064,.624,[[0,0],[.073,0],[.071,.014],[.031,.028],[.021,h-.025],[.051,h],[0,h]],'brass',12);
 }
 for(let i=-4;i<=4;i++){
  const x=i*.147,t=sections.findIndex(row=>row[0]>x),a=sections[t-1],b=sections[t];
  const lerp=k=>a[k]+(b[k]-a[k])*(x-a[0])/(b[0]-a[0]);
  roll(x,.134+.64*lerp(2)+.36*lerp(3),.624+.73*lerp(1),.016,.023,'brass','z',.016,10);
 }
 const masts=two?[[-.47,.96,.475],[.103,1.24,.60]]:[[-.16,1.235,.74]];
 for(const [x,h,w] of masts){
  roll(x,(h+.28)/2,.624,.019,h-.28,'walnut','y',.011,9);
  link([x-w,.39,.624],[x+.06,.39,.624],.014,'walnut');
  // Stitched, bellied sails. Mirror the winding so they read from both sides.
  for(const dir of [-1,1]){
   if(two&&dir===1&&x<0)continue;
   const width=dir<0?w:two?.75:.88;
   const rows=Array.from({length:8},(_,j)=>Array.from({length:9},(_,i)=>{
    const u=i/8,v=j/7;
    return new V(x+dir*(.019+width*u*(1-.98*v)),.415+(h-.49)*v+.018*u,.624+.116*Math.sin(u*pi)*(1-v));
   }));
   p.sweep(rows,'creamCloth');p.sweep([...rows].reverse(),'creamCloth');
   for(const i of [0,4,8])p.edge(rows.map(row=>row[i]),.0032,'ochre');
  }
  box(x-.072,h-.025,.625,.155,.062,.015,'claret');
 }
 link([two?.105:-.16,1.22,.624],[.95,.37,.624],.005,'walnut');
}
function aircraft({box,roll,solid,link}){
 const body=(x,y,z,w,h,d,k)=>solid(new T.SphereGeometry(1,20,10).scale(w,h,d).translate(x,y,z),k);
 body(0,.504,.61,.855,.155,.15,'amber');
 body(.118,.628,.61,.194,.097,.114,'blackglass');
 for(const y of [.392,.824]){
  box(-.205,y,.61,.408,.047,1.05,'claret',.022);
  for(const s of [-1,1]){
   for(const x of [-.34,-.08])link([x,.398,.61+s*.364],[x-.052,.816,.61+s*.414],.012,'graphite');
   link([-.2,.426,.61+s*.136],[-.24,.8,.61+s*.423],.005,'brass');
   roll(-.195,y+.025,.61+s*.37,.087,.006,'enamel');
   roll(-.195,y+.029,.61+s*.37,.044,.005,'indigo');
  }
 }
 body(.67,.621,.61,.141,.218,.025,'claret');
 body(.63,.522,.61,.182,.023,.313,'claret');
 for(const s of [-1,1]){
  link([-.335,.48,.61],[-.405,.211,.61+s*.196],.023,'graphite');
  roll(-.405,.193,.61+s*.19,.128,.064,'graphite','z');
  roll(-.405,.193,.61+s*.19,.065,.068,'brass','z');
 }
 roll(-.72,.504,.61,.16,.205,'graphite','x');
 for(let i=0;i<4;i++)roll(-.787+i*.04,.504,.61,.166,.012,'brass','x');
 body(-.861,.504,.61,.023,.364,.046,'walnut');
 roll(-.886,.504,.61,.054,.106,'amber','x');
 link([.621,.435,.61],[.7,.078,.61],.021,'brass');
}
function locomotive({box,roll,link}){
 for(const x of [-.71,-.46,-.21,.04,.29,.54,.79])box(x,.088,.61,.119,.043,.55,'walnut');
 for(const s of [-1,1]){
  box(0,.121,.61+s*.175,2,.025,.028,'stainless');
  for(const x of [-.68,-.33,.05,.43,.765]){
   const r=x<-.5||x>.6?.105:.168,y=.139+r,z=.61+s*.176;
   roll(x,y,z,r,.052,'graphite','z');
   roll(x,y,z+s*.03,r*.84,.019,'claret','z');
   for(let i=0;i<4;i++){
    const a=i*pi/4,u=Math.cos(a)*r*.8,v=Math.sin(a)*r*.8;
    link([x-u,y-v,z+s*.044],[x+u,y+v,z+s*.044],.008,'brass');
   }
   roll(x,y,z+s*.046,.046,.034,'brass','z');
  }
  box(.06,.308,.61+s*.237,.799,.033,.025,'stainless');
 }
 box(0,.436,.61,1.78,.101,.394,'claret',.02);
 roll(-.221,.636,.61,.182,1.154,'deepTeal','x');
 for(const x of [-.792,-.72,-.34,.02,.31])roll(x,.636,.61,.19,.026,'brass','x');
 box(.589,.636,.61,.483,.423,.41,'deepTeal',.026);
 box(.589,.804,.61,.438,.216,.426,'blackglass',.01);
 for(const x of [.4,.592,.772])box(x,.806,.61,.035,.225,.44,'brass');
 box(.589,.939,.61,.608,.064,.516,'graphite',.028);
 roll(-.617,.92,.61,.075,.304,'graphite','y',.13);roll(-.617,1.068,.61,.145,.036,'brass');
 roll(-.049,.85,.61,.086,.169,'brass');roll(-.841,.624,.61,.083,.09,'opal','x');
}


// Origin at the pegboard axis on the work surface. The repair benches have a
// deeper setback, so their cheeks return forward onto the top.
function workroom(p,key){
 const {box,roll,lathe,link}=p,tailor=key==='seam',repair=key==='service'||tailor;
 const w=repair?'graphite':'walnut',trim=repair?'aluminium':'brass',h=repair?1.674:1.408,z=repair?1:.55;
 box(0,h*.54,0,4.96,h*.89,.129,tailor?'petrol':repair?'flightBlue':'deepTeal',.024);
 for(const s of [-1,1]){
  box(s*2.47,h*.5,.022,.132,h,.19,w,.022);
  box(s*2.468,h*.535,.126,.039,h*.901,.021,trim);
  box(s*2.47,.043,.236,.238,.086,.637,w,.013);
  link([s*2.47,.51,.098],[s*2.47,.081,.48],.035,trim);
  box(s*1.944,h*.54,.079,.815,h*.73,.035,'perforated');
  for(const x of [-.27,0,.27]){
   const dx=s*1.944+x;
   box(dx,h*.62,.136,.032,.418,.032,'aluminium');
   roll(dx,h*.466,.141,.041,.263,x===0?'clay':'ochre','y',.033,9);
   if(x===0)box(dx,h*.735,.137,.221,.093,.093,'stainless',.019);
   else roll(dx,h*.735,.144,.062,.048,'brass','z');
  }
  // Stacked drawers, brass label pulls and sample pots.
  box(1.954*s,.145,z,.788,.289,.407,w,.026);
  for(let j=0;j<3;j++){
   box(1.954*s,.056+j*.09,z+.207,.721,.074,.022,repair?'cobalt':'oak',.007);
   box(1.954*s,.06+j*.09,z+.235,.172,.021,.04,trim,.006);
  }
  for(let j=0;j<4;j++){
   const x=s*1.954+(j-1.5)*.156;
   roll(x,.372,z,.064,.162,['claret','amber','enamel','juniper'][j]);
   roll(x,.453,z,.069,.032,trim);roll(x,.375,z,.065,.054,'paper');
  }
 }
 box(0,h,.108,5.13,.103,.424,w,.023);
 box(0,h-.013,.32,4.968,.024,.018,trim);
 box(0,h-.064,.229,4.77,.035,.141,'opal',.012);
 box(0,.177,.07,4.824,.03,.058,trim);
 for(const s of [-1,1]){
  box(s*1.42,h*.55,.077,.04,h*.767,.038,trim);
  box(s*1.42,h*.55,-.071,.043,h*.743,.029,trim);
 }
 // The aisle side is a finished cabinet too, with inset astronomical prints.
 for(const x of [-1.941,0,1.941]){
  const a=x?.82:2.66;
  box(x,h*.54,-.081,a,h*.732,.04,trim,.01);
  box(x,h*.54,-.108,a-.037,h*.732-.037,.019,x?'salonSun':'flightBlue');
 }
 for(let i=-1;i<=1;i++){
  const r=h*(i===0?.319:.219);
  roll(.889*i,h*.54,-.128,r,.031,'brass','z',r,32);
  roll(.889*i,h*.54,-.148,r-.016,.023,i===0?'midnight':'nav','z',r-.016,32);
  if(i===0){
   for(let j=0;j<16;j++){
    const a=pi*j/8,len=r*(j%4===0?.91:j%2===0?.63:.4);
    const tip=[len*Math.sin(a),h*.54+len*Math.cos(a),-.167];
    for(const dir of [-1,1])link([dir*.046*Math.cos(a),h*.54-dir*.046*Math.sin(a),-.167],tip,.006,'brass',5);
   }
   roll(0,h*.54,-.17,.071,.023,'brass','z');
  }
 }
 if(repair){
  // Bobbins on the loom wall, or suspended cable sets and a tracing panel.
  if(tailor){
   for(let j=0;j<3;j++){
    const y=.671+j*.31;
    box(0,y-.124,.169,2.57,.039,.228,'oak');
    for(let i=-6;i<=6;i++){
     const x=i*.186,r=.078;
     roll(x,y,.176,r,.217,'paper','y',r,10);
     roll(x,y,.176,.082,.172,['sage','clay','amber','ocean','juniper','creamCloth','claret'][(i+6+j*2)%7],'y',.082,10);
    }
   }
  }else{
   box(0,.987,.084,1.497,.712,.063,'aluminium',.021);
   box(0,.987,.121,1.448,.671,.019,'powerControl');
   for(const s of [-1,1]){
    roll(s*1.092,1.244,.166,.043,.213,'aluminium','z');
    for(let i=0;i<3;i++)p.solid(new T.TorusGeometry(.235-i*.014,.018,6,24).translate(s*1.092,.983,.169+i*.037),s<0?'amber':'clay');
   }
  }
 }else{
  box(0,.017,.613,2.594,.034,.883,'graphite',.012);
  box(0,.048,.613,2.514,.032,.802,'walnut',.011);
  box(0,.04,1.021,2.439,.012,.011,'brass');
  for(let i=-6;i<=6;i++)box(i*.2,.717,.069,.006,.942,.006,'cobalt');
  for(let i=-2;i<=2;i++)box(0,.717+i*.2,.069,2.737,.006,.006,'cobalt');
  if(key==='railway')locomotive(p);else if(key==='flight')aircraft(p);else boat(p,key==='schooner');
 }
}
function sewing({box,roll,edge}){
 box(0,.038,0,1.177,.076,.597,'deepTeal',.026);
 box(0,.086,0,1.11,.027,.557,'brass',.01);
 box(.29,.348,0,.292,.567,.352,'deepTeal',.063);
 box(-.022,.602,0,.955,.234,.324,'deepTeal',.062);
 box(-.382,.526,0,.219,.308,.361,'deepTeal',.047);
 box(-.015,.632,.168,.899,.02,.012,'brass');
 box(-.045,.557,.168,.339,.054,.015,'brass',.005);
 roll(.504,.551,0,.186,.106,'brass','x');
 roll(.564,.551,0,.142,.04,'graphite','x');
 roll(.29,.343,.19,.108,.059,'gauge','z');
 roll(-.381,.25,0,.016,.304,'stainless');
 box(-.381,.127,0,.102,.032,.125,'aluminium');
 box(-.523,.117,0,.502,.026,.383,'claret');
 roll(.19,.783,0,.059,.147,'claret');roll(.19,.867,0,.069,.023,'brass');
 edge([new V(.19,.804,.067),new V(-.395,.738,.014),new V(-.411,.554,.176),new V(-.396,.131,0)],.004,'paper');
 for(let i=0;i<4;i++)box(-1.029,.038+i*.078,-.196,.652,.079,.436,['juniper','clay','sage','creamCloth'][i],.031);
 for(let i=0;i<5;i++){
  const x=.68+.145*i;
  roll(x,.136,0,.058,.269,'oak');roll(x,.133,0,.063,.212,i%2?'amber':'ocean');
 }
}
function motor({box,roll,edge}){
 box(0,.015,0,2,.03,1,'blotter',.012);
 box(-.269,.089,0,.944,.128,.53,'graphite',.018);
 roll(-.258,.371,0,.25,.744,'deepTeal','x');
 for(let j=0;j<10;j++)roll(-.571+j*.071,.371,0,.278,.027,'cobalt','x');
 for(const s of [-1,1]){
  roll(-.258+s*.4,.371,0,.252,.079,'brass','x');
  roll(-.258+s*.46,.371,0,.189,.059,'graphite','x');
 }
 roll(-.208,.371,0,.069,1.422,'stainless','x');
 box(.764,.302,0,.406,.541,.332,'amber',.032);
 box(.764,.366,.17,.352,.347,.029,'graphite',.011);
 box(.764,.393,.192,.287,.22,.023,'spectrum');
 for(const s of [-1,1]){
  const x=.761+s*.092;
  roll(x,.124,.187,.046,.054,'graphite','z');
  edge([new V(x,.13,.214),new V(x-.16,.07,.37+s*.06),new V(.167,.079,.396+s*.092),new V(-.23,.194,.222)],.014,s===1?'claret':'graphite');
 }
}
function camera({box,roll},x,y,z,k){
 box(x,y+.157,z,.47,.296,.212,k,.038);
 box(x,y+.28,z,.484,.06,.22,'aluminium',.013);
 box(x,y+.324,z,.169,.084,.17,'graphite',.017);
 box(x+.176,y+.147,z-.053,.115,.269,.219,'graphite',.018);
 roll(x+.153,y+.322,z,.043,.034,'graphite');
 for(const [dz,r,d,skin] of [[.121,.135,.056,'brass'],[.193,.122,.126,'graphite'],[.261,.126,.031,'aluminium'],[.302,.139,.056,'graphite'],[.331,.112,.01,'blackglass'],[.339,.078,.009,'deepTeal']])
  roll(x-.037,y+.155,z-dz,r,d,skin,'z',r,24);
 roll(x-.142,y+.244,z-.11,.017,.016,'claret','z');
 roll(x-.037,y+.155,z-.345,.054,.006,'blackglass','z');
 roll(x-.061,y+.185,z-.35,.012,.005,'aluminium','z');
 for(let j=0;j<9;j++){
  const a=j*.51+.3;
  roll(x-.037+.124*Math.cos(a),y+.155+.124*Math.sin(a),z-.332,.004,.008,'paper','z',.004,6);
 }
}
function optics(p,desk){
 const {box,roll,lathe}=p;
 if(!desk){
  box(0,.104,0,1.124,.203,.697,'flightBlue',.047);
  box(0,.203,0,1.106,.028,.681,'aluminium',.012);
  box(0,.221,0,1.042,.021,.632,'coalCloth');
  box(0,.525,.308,1.123,.655,.121,'flightBlue',.033);
  box(0,.538,.244,1.069,.57,.018,'aluminium');
  box(0,.538,.228,1.04,.546,.022,'perforated');
  for(const s of [-1,1]){
   box(s*.42,.124,-.357,.106,.142,.032,'aluminium',.012);
   box(s*.42,.131,-.376,.064,.077,.02,'graphite');
   box(s*.152,.111,-.393,.04,.039,.107,'stainless');
  }
  box(0,.111,-.442,.341,.059,.046,'graphite',.013);
  camera(p,.147,.232,.032,'juniper');
  for(let j=0;j<2;j++){
   roll(-.33,.354+j*.111,.019,j?.123:.118,.241-j*.213,j?'brass':'graphite');
  }
 }else{
  box(0,.062,0,.556,.125,.286,'graphite',.022);
  box(0,.364,0,1.071,.574,.112,'deepTeal',.024);
  for(const s of [-1,1])box(0,.364,s*.062,.997,.498,.027,s<0?'schedule':'nav');
 }
 for(const s of [-1,1]){
  const x=s*1.827;
  box(x,.058,0,1.32,.116,.69,'petrol',.028);
  box(x,.121,0,1.257,.021,.628,'graphite');
  box(x,.062,-.348,1.16,.017,.01,'brass');
  if(s<0){
   for(let j=0;j<3;j++){
    const t=x+(j-1)*.39,h=.389+j*.136;
    roll(t,.135+h/2,0,.151,h,'graphite');
    for(let i=0;i<4;i++)roll(t,h+.078-i*.093,0,.158,.028,i===2?'brass':'nickel');
    roll(t,h+.145,0,.138,.034,'blackglass');
   }
  }else for(const n of [-1,1])camera(p,x+n*.293,.134,.064,n<0?'claret':'graphite');
 }
 // Overhead inspection light bridges both equipment docks.
 for(const s of [-1,1]){
  box(s*2.462,.654,.251,.078,1.307,.089,'deepTeal',.013);
  box(s*2.462,1.278,.105,.081,.079,.407,'aluminium',.014);
 }
 box(0,1.286,-.06,5.094,.117,.235,'deepTeal',.021);
 box(0,1.221,-.06,4.918,.031,.17,'opal');
 box(0,1.275,-.179,4.972,.022,.012,'brass');
}

function readingLamp({lathe,roll},x,y,z){
 lathe(x,y,z,[[0,0],[.135,0],[.137,.023],[.108,.039],[.047,.049],[.019,.086],[.012,.31],[.08,.337],[0,.34]],'brass');
 lathe(x,y,z,[[0,.316],[.189,.316],[.185,.348],[.155,.406],[.103,.453],[.038,.48],[0,.48]],'opal',24);
 roll(x,y+.329,z,.19,.018,'brass','y',.19,24);roll(x,y+.491,z,.024,.032,'brass');
}
function lounge(p,key,w,h,d){
 const {box,roll,pad,lathe}=p;
 if(key==='stack'){
  box(0,.021,.178,w,2.192,.081,'walnut',.015);
  box(0,-.891,0,w,.379,.437,'walnut',.023);
  for(const s of [-1,1]){
   box(s*1.139,.163,0,.121,2.48,.486,'walnut',.024);
   box(s*1.139,.188,-.248,.021,2.292,.019,'brass');
   box(s*.54,-.863,-.229,1.047,.278,.036,'juniper',.014);
   box(s*.54,-.86,-.259,.234,.026,.04,'brass');
  }
  box(0,1.418,0,2.48,.111,.532,'walnut',.021);
  box(0,1.393,-.272,2.41,.019,.016,'brass');
  box(0,1.212,.178,w,.301,.081,'walnut');
 }else if(key==='shelf'){
  box(0,0,-.011,w,h,d+.053,'walnut',.012);
  box(0,.006,-.302,w-.036,.014,.014,'brass');
 }else if(key==='books'){
  for(const [i,cloth] of ['juniper','claret','midnight','ochre','sage'].entries()){
   const x=(i-2)*.065,y=[.362,.396,.378,.325,.342][i],t=-.155+y/2;
   box(x,t,.026,.062,y,.24,cloth,.006);
   box(x,t+y/2,.037,.049,.003,.206,'paper');
   for(const off of [.034,y-.033,y-.059])box(x,off-.155,-.096,.054,.007,.006,'brass');
   box(x,t+.026,-.097,.037,.07,.007,i%2?'paper':'brass');
  }
 }else if(key==='sofa'||key==='base'){
  box(0,0,0,w,h-.024,d,'walnut',.038);
  box(0,-.12,0,w*.95,.18,d*.92,'graphite',.019);
  box(0,.113,0,w+.008,.026,d+.011,'brass',.009);
  box(0,.161,0,w-.027,.073,d-.023,'juniper',.028);
  if(key==='sofa'){
   box(0,.421,-.363,w,.835,.121,'walnut',.045);
   for(const s of [-1,1]){
    box(s*.495,.548,-.206,.98,.594,.141,'juniper',.06);
    box(s*.491,.281,0,.969,.166,.668,'juniper',.058);
    pad(s*.76,.505,.066,.342,.177,.351,s<0?'clay':'ochre',-1.2);
   }
   box(0,.726,-.426,w-.122,.019,.009,'brass');
  }else box(0,.279,-.332,w-.324,.244,.188,'juniper',.032);
 }else if(key==='arm'){
  box(0,-.013,0,w,h-.026,d,'walnut',.034);
  box(0,h*.5-.034,0,w+.008,.033,d+.012,'brass',.013);
  pad(0,h*.5+.027,0,w+.048,.116,d+.015,'juniper');
 }else if(key==='seat'||key==='bench'){
  const count=key==='seat'?1:3;
  for(let i=0;i<count;i++){
   const x=(i-(count-1)/2)*w/count;
   box(x,-.04,0,w/count-.009,.093,d,'juniper',.04);
   pad(x,.008,0,w/count+.003,h+.026,d+.039,'juniper');
   box(x,-.017,d/2+.006,w/count-.08,.009,.009,'ochre');
  }
 }else if(key==='back'){
  const side=d>w,wide=w>2;
  box(0,0,0,w,h,d,'walnut',.037);
  if(wide){
   for(let i=-1;i<=1;i++)pad(i*.932,.008,.112,.953,.204,.686,'juniper',-1.435);
   for(const s of [-1,1])pad(s*1.137,-.048,.393,.473,.218,.452,s>0?'clay':'ochre',-1.13);
   box(0,.224,-.094,w-.098,.02,.014,'brass');
  }else for(const s of [-1,1]){
   box(side?s*w*.5:0,0,side?0:s*d*.5,w-(side?.036:.045),h-.053,d-(side?.045:.029),'juniper',.032);
   for(const t of [-1,1])box(side?s*(w-.015):t*.14,.042,side?t*.14:s*(d-.011),side?.009:.018,h-.186,side?.018:.009,'petrol');
  }
 }else if(key==='pendant_shade'){
  lathe(0,0,0,[[.226,-.071],[.328,-.069],[.333,-.025],[.286,.033],[.141,.096],[.064,.109],[0,.109]],'juniper',28);
  roll(0,-.057,0,.338,.022,'brass','y',.338,28);
 }else if(key==='urn'){
  lathe(0,-h/2,0,[[0,0],[.19,0],[.201,.045],[.249,.339],[.246,.432],[.26,.465],[.244,.484],[.223,.466],[.213,.419],[0,.419]],'deepTeal',24);
  roll(0,.22,0,.262,.029,'brass','y',.262,24);
 }else if(key==='foot'){
  box(0,0,0,w,h,d,'walnut',.061);box(0,-.14,0,w+.027,.027,d+.027,'brass');
 }else{
  if(key==='reader')for(const s of [-1,1]){
   box(s*.365,-.244,0,.077,.392,.451,'walnut',.021);
   box(s*.365,-.415,0,.156,.05,.51,'brass',.014);
  }
  box(0,-.018,0,w,h-.034,d,'walnut',.021);
  box(0,h/2-.033,0,w+.008,.029,d+.008,'brass',.011);
  box(0,h/2-.008,0,w-.032,.016,d-.032,'enamel',.007);
  const y=h/2;
  readingLamp(p,.5*w-.212,y,.066);
  for(let i=0;i<2;i++){
   const x=-w*.5+.242+i*.022;
   box(x,y+.025+.052*i,0,.316,.05,.403,i?'claret':'juniper',.008);
   box(x,y+.025+.052*i,.006,.313,.029,.4,'paper');
  }
  box(-w*.5+.263,y+.107,0,.187,.008,.266,'folio');
 }
}
function gameTable(p,w,d){
 const {box,lathe,roll}=p;
 // No alteration to the game planes above the cabinet. Keep the label clear.
 box(0,-.023,0,w,.154,d,'walnut',.024);
 box(0,.054,0,w+.005,.028,d+.005,'brass',.011);
 box(0,.085,0,w,.03,d,w===3?'blotter':'deepTeal',.012);
 box(0,-.111,0,w-.04,.037,d-.04,'graphite',.009);
 const n=w>3.8?3:2;
 for(let i=0;i<n;i++){
  const x=(i-(n-1)*.5)*w*.47;
  // A rigid pair of rods suspended from the deck liner.
  const ceiling=w<2.75&&w>2.7?2.74:2.644;
  for(const s of [-1,1])roll(x+s*.135,(1.793+ceiling)/2,0,.014,ceiling-1.793,'brass','y',.014,8);
  roll(x,ceiling-.044,0,.215,.125,'walnut');
  lathe(x,1.612,0,[[0,0],[.352,0],[.376,.032],[.351,.073],[.227,.194],[.102,.232],[0,.235]],'deepTeal',24);
  roll(x,1.617,0,.38,.03,'brass','y',.38,24);
  roll(x,1.601,0,.327,.016,'opal','y',.327,24);
 }
 for(const s of [-1,1])for(const t of [-1,1]){
  const x=s*(w*.5-.107),z=t*(d*.5-.022);
  box(x,-.019,z,.123,.127,.056,'brass',.012);
  roll(x,-.019,z+t*.032,.027,.012,'graphite','z');
 }
}
export function makerModel(key,[w,h,d],look){
 const p=kit(look),{box,roll}=p;
 let shift=0;
 if(['cutter','railway','schooner','flight','seam','service'].includes(key)){
  workroom(p,key);shift=key==='seam'||key==='service'?-1.02:-.82;
 }else if(key==='motor'){motor(p);shift=-.02;}
 else if(key==='sewing'){sewing(p);shift=-h/2;}
 else if(key==='case'||key==='desk'){optics(p,key==='desk');shift=-h/2-(key==='desk'?.035:.02);}
 else if(key==='game')gameTable(p,w,d);
 else if(key==='rail'){
  box(0,0,0,w,h,d,'walnut',.013);box(0,.041,0,w+.007,.015,d+.007,'brass');
 }else if(key==='leg'||key==='stool'){
  const r=key==='leg'?.068:.126;
  roll(0,0,0,r*.84,h,r>.1?'graphite':'walnut','y',r,10);
  for(const s of [-1,1])roll(0,s*(h/2-.055),0,r*1.064,.094,'brass','y',r*1.064,10);
  if(r>.1)roll(0,-h/2+.024,0,.243,.048,'graphite');
 }else if(key==='tray'){
  box(0,-.027,0,w,.073,d,'graphite',.02);
  for(let j=0;j<4;j++)for(let i=0;i<2;i++)roll((j-1.5)*.134,.048,(i-.5)*.186,.058,.089,i?'brass':'aluminium','y',.042,8);
 }else lounge(p,key,w,h,d);
 return finishBucket(p.d).translate(0,shift,0);
}

// Four prints share one canvas. Each pair across the reading bay is a day
// and night view of the same coast, behind shallow louvred walnut frames.
function coastPrints(canvasFactory){
 const sheet=canvasFactory?.()||globalThis.document?.createElement('canvas');if(!sheet)return;
 sheet.width=2048;sheet.height=1024;const ctx=sheet.getContext('2d');
 for(let i=0;i<4;i++){
  ctx.save();ctx.translate(i%2*1024,Math.floor(i/2)*512);
  ctx.beginPath();ctx.rect(0,0,1024,512);ctx.clip();
  const night=i%2===1,x=i<2?685:337,y=182,sun=night?'#f9df9c':'#fff3ce';
  const sky=ctx.createLinearGradient(0,0,0,324);
  sky.addColorStop(0,night?'#081a35':'#913b34');sky.addColorStop(1,night?'#257586':'#ffbc67');
  ctx.fillStyle=sky;ctx.fillRect(0,0,1024,512);
  const fill=(a,b,w,h,k)=>{ctx.fillStyle=k;ctx.fillRect(a,b,w,h);};
  const disk=(x,y,r,k)=>{ctx.beginPath();ctx.arc(x,y,r,0,2*pi);ctx.fillStyle=k;ctx.fill();};
  const stroke=(a,b,c,d,k,r=1)=>{ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.lineWidth=r;ctx.strokeStyle=k;ctx.stroke();};
  let seed=i<2?963:357;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  if(night)for(let j=0;j<186;j++){
   const a=rand()*1024,b=rand()*267;disk(a,b,.3+rand()*1.24,sun);
   if(j%21===0){fill(a-4,b-.5,8,1,sun);fill(a-.5,b-5,1,10,sun);}
  }
  else for(let j=0;j<72;j++){
   const a=j*pi/36;
   stroke(x,y,x+1250*Math.cos(a),y+1250*Math.sin(a),'#f7c26c79',1.5);
  }
  for(const radius of [126,134,163]){
   ctx.beginPath();ctx.arc(x,y,radius,0,2*pi);ctx.strokeStyle='#f4c67ca1';ctx.lineWidth=1.5;ctx.stroke();
  }
  disk(x,y,104,sun);
  if(night)disk(x+30,y-27,89,'#0f334c');
  for(let j=0;j<17;j++){
   const a=rand()*1024,b=rand()*148+76;
   for(let m=0;m<4;m++)fill(a+rand()*38,b+m*4,22+rand()*114,1,night?'#95c8c54d':'#ffdba687');
  }
  // Layered headlands and a trail of broken light on the water.
  for(let j=0;j<3;j++){
   const k=(night?['#24566a','#12394c','#0a2739']:['#b6563f','#773442','#3b2639'])[j];
   ctx.beginPath();ctx.moveTo(0,338);
   for(let t=0;t<=1048;t+=17)ctx.lineTo(t,227+j*39+32*Math.sin(t*.016+j)+Math.cos(t*.032)*13+rand()*26-90*Math.abs(t-x)/700);
   ctx.lineTo(1048,359);ctx.lineTo(0,359);ctx.fillStyle=k;ctx.fill();
  }
  fill(0,324,1024,191,night?'#1e5c69':'#305560');
  for(let j=0;j<392;j++){
   const a=rand()*1024,b=324+rand()*184;
   fill(a,b,rand()*77+2,1+rand()*2,Math.abs(x-a)<(b-273)*.6?sun:'#abc0b476');
  }
  // A liner silhouette, a pair of slim funnels and window ribbons.
  ctx.translate(1024-x,336);
  const k='#071e2b';
  ctx.beginPath();ctx.moveTo(-149,-13);ctx.lineTo(151,-13);ctx.lineTo(126,5);ctx.lineTo(-125,5);ctx.closePath();ctx.fillStyle=k;ctx.fill();
  for(let j=0;j<3;j++){
   fill(-124+j*12,-23-j*9,232-j*39,11,k);
   for(let m=0;m<27-j*5;m++)fill(-118+j*12+m*8,-20-j*9,4,2.7,sun);
  }
  for(const a of [-45,6]){fill(a,-65,26,26,k);fill(a,-58,26,6,'#d7874f');}
  for(const a of [-89,74]){fill(a,-88,3,59,k);stroke(a,-82,a+50,-34,k,1.6);stroke(a,-82,a-41,-24,k,1.6);}
  ctx.restore();
 }
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return new T.MeshBasicMaterial({map,toneMapped:false});
}

export function fitReadingScreens({roomIndex,bands,mat,stats,canvasFactory,finishForRoom}){
 const room=roomIndex.get('d16-new-1');if(!room?.polygon?.length)return;
 const group=bands.get(Math.floor((room.y+40.7)/4));if(!group)return;
 const art=coastPrints(canvasFactory);if(!art)return;
 const xs=room.polygon.map(q=>q[0]),front=Math.min(...room.polygon.map(q=>q[1]));
 const p=parts(finishForRoom(room.id,room.deck)),paper=new T.BufferGeometry(),pos=[],uv=[],ix=[];
 // The doorway and central run of glass stay clear. End returns sit just inside
 // the partition, well behind the sofa backs and clear of the side desks.
 const panels=[[-159.91,front+.196,0],[-149.46,front+.196,0],[Math.min(...xs)+.196,37.2,pi/2],[Math.max(...xs)-.196,37.2,-pi/2]];
 panels.forEach(([x,z,a],j)=>{
  const w=j<2?3.917:5.45,h=1.805,dir=Math.sin(a),side=Math.cos(a),y=room.y;
  function frame(u,v,t,b,c,d,skin){
   p.box(x+side*u+dir*t,y+v,z+side*t-dir*u,j<2?b:d,c,j<2?d:b,skin,.008);
  }
  frame(0,1.712,0,w,3.424,.121,'walnut');
  for(let i=0;i<26;i++)frame((i-12.5)*w/26,1.735,.089,w/37,3.36,.073,'walnut');
  for(const v of [.143,3.308])frame(0,v,.127,w,.056,.032,'brass');
  for(const s of [-1,1]){
   frame(s*(w/2-.037),1.73,.129,.061,3.35,.032,'brass');
   frame(s*(w/2-.151),1.73,.118,.034,2.819,.046,'opal');
  }
  const b=w-.77;
  frame(0,1.886,.159,b+.168,h+.158,.098,'graphite');
  frame(0,1.886,.225,b+.08,h+.08,.046,'brass');
  frame(0,1.886,.256,b+.027,h+.027,.019,'flightBlue');
  const start=pos.length/3,tile=j<2?j:5-j;
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   pos.push(x+side*(u-.5)*b+dir*.271,y+1.886+(v-.5)*h,z+side*.271-dir*(u-.5)*b);
   uv.push((tile%2+.007+.986*u)/2,1-(Math.floor(tile/2)+.993-.986*v)/2);
  }
  ix.push(start,start+1,start+2,start,start+2,start+3);
 });
 paper.setAttribute('position',new T.Float32BufferAttribute(pos,3));paper.setAttribute('uv',new T.Float32BufferAttribute(uv,2));paper.setIndex(ix);paper.computeVertexNormals();
 for(const [g,m,n] of [[finishBucket(p.d),mat,'screens'],[paper,art,'seascapes']]){
  const mesh=new T.Mesh(g,m);mesh.userData.noCollide=true;mesh.userData.shipFixtureFinish=true;
  mesh.name='Ship_reading_'+n;group.add(mesh);stats.staticDraws++;
 }
 stats.readingPrints=panels.length;
}
