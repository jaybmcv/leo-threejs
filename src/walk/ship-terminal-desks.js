import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {booths,plate} from './ship-terminal-marks.js';

const parts={P4_desk_top:'desk',P4_desk_cabinet:'drawers',P4_console_screen:'display',
 P4_seat_pedestal:'swivel',P4_seat_cushion:'seat',P4_seat_back:'back'};
const cloth={help:'deepTeal',guide:'midnight',crew:'claret',check:'blotter',lost:'clay',docs:'juniper'};
const pi=Math.PI,sides=[-1,1],V=T.Vector3;
export const portPart=name=>name in parts;
export function portRecipe(id,n){
 const service=booths[id],piece=parts[n];if(!service||!piece)return;
 // Reuse the same bases even when two neighbours have different cloth.
 if(piece==='swivel'||piece==='drawers')return piece;
 if(piece==='display')return piece+'/'+(service==='guide'||service==='help'?'nav':'schedule');
 return piece+'/'+service;
}
function bell(p,x,y,z){
 const {lathe,roll}=p;
 roll(x,y+.014,z,.113,.028,'walnut','y',.108);
 lathe(x,y+.021,z,[[.103,0],[.105,.014],[.094,.021],[.083,.068],[.064,.087],[.036,.102],[0,.103]],'brass',18);
 roll(x,y+.131,z,.009,.038,'nickel');roll(x,y+.151,z,.027,.012,'brass');
}
function opalLamp(p,x,z,k){
 const {roll,lathe,link,solid}=p;
 // Library lamp with an opal cove, hinged cheek plates and a fine pull chain.
 const y=.056;
 lathe(x,y,z,[[0,0],[.147,0],[.144,.018],[.113,.024],[.103,.046],[.061,.052],[.028,.099],[.021,.37]],'brass',16);
 roll(x,y+.243,z,.023,.216,'walnut');
 for(const s of sides){
  link([x,y+.355,z],[x+s*.201,y+.477,z],.014,'brass');
  roll(x+s*.192,y+.495,z,.033,.051,'brass','x');
 }
 const hood=(r,b,skin)=>solid(new T.CylinderGeometry(r,r,b,14,1,true,0,pi)
  .rotateZ(pi/2).rotateX(.16).translate(x,y+.49,z),skin);
 hood(.114,.357,k);
 for(const s of sides){
  roll(x+s*.177,y+.491,z,.108,.012,k,'x',.108,20);
  roll(x+s*.186,y+.491,z,.071,.013,'brass','x',.071,16);
 }
 roll(x,y+.488,z,.093,.338,'opal','x',.095,18);
 for(const s of sides)roll(x,y+.487+s*.018,z+s*.11,.011,.355,'brass','x',.011,8);
 roll(x+.131,y+.328,z-.039,.004,.24,'brass','y',.004,5);
 solid(new T.SphereGeometry(.015,9,5).translate(x+.131,y+.204,z-.039),'brass');
}
function orrery(p,x,z){
 const {roll,solid,link}=p;
 roll(x,.074,z,.158,.036,'walnut','y',.154,20);
 roll(x,.098,z,.144,.02,'brass','y',.133,20);
 roll(x,.134,z,.076,.062,'brass','y',.024);
 const y=.363;
 const ring=(r,t,k,ax,az)=>solid(new T.TorusGeometry(r,t,5,32).rotateX(ax).rotateZ(az).translate(x,y,z),k);
 solid(new T.SphereGeometry(.157,22,13).translate(x,y,z),'deepTeal');
 link([x-.089,y-.193,z],[x+.089,y+.193,z],.012,'brass');
 ring(.203,.011,'brass',0,-.4);ring(.175,.005,'brass',pi/2,-.4);
 ring(.16,.004,'brass',-.42,-.4);ring(.16,.003,'brass',.94,-.4);
 for(const s of sides)ring(.16,.004,'brass',.39,s*.86);
 solid(new T.SphereGeometry(.027,9,6).translate(x+.086,y+.185,z),'ochre');
}
function folios(p,x,z,k,stamp){
 const {roll,box,lathe}=p;
 box(x,.075,z,.491,.039,.32,'walnut',.017);
 for(let i=0;i<3;i++){
  const y=.105+.036*i,u=x+.058-.019*i;
  box(u,y,z,.364,.029,.256,'paper',.008);
  box(u,y+.018,z,.371,.012,.261,[k,'claret','blotter'][i],.005);
  box(u-.151,y+.026,z,.011,.006,.239,'brass');
 }
 box(x+.021,.204,z,.176,.009,.156,'manifest');
 if(stamp){
  box(x-.145,.079,z-.263,.14,.042,.123,'nickel',.012);
  box(x-.145,.103,z-.263,.122,.011,.101,'claret');
  box(x+.075,.069,z-.265,.126,.031,.085,'walnut',.008);
  lathe(x+.075,.084,z-.265,[[.033,0],[.018,.065],[.042,.089],[.047,.114],[.033,.138],[0,.143]],'claret',12);
 }
}
function luggage(p,x,z){
 const {box,edge}=p;
 // A compact sample case with a stitched address tag and two buckles.
 box(x,.224,z,.467,.333,.225,'claret',.041);
 box(x,.224,z-.078,.471,.329,.027,'brass',.012);
 for(const t of sides){
  box(x+t*.146,.223,z,.039,.337,.235,'walnut',.013);
  for(const f of sides){
   box(x+t*.146,.298,z+f*.119,.054,.058,.008,'brass');
   box(x+t*.146,.298,z+f*.125,.03,.023,.007,'claret');
  }
 }
 edge([new V(x-.079,.394,z),new V(x-.07,.451,z),new V(x,.461,z),new V(x+.069,.451,z),new V(x+.079,.394,z)],.013,'walnut');
 box(x-.013,.268,z-.115,.146,.102,.013,'folio',.004);
 box(x,.254,z+.116,.121,.067,.014,'brass',.005);
}
function fan(p,x,y,z,scale){
 const {link,box}=p;
 for(let i=-5;i<=5;i++){
  const a=i*.169,r=(.237-.008*Math.abs(i))*scale;
  link([x+i*.004*scale,y,z],[x+Math.sin(a)*r,y+Math.cos(a)*r,z],.0065*scale,'brass',5);
 }
 box(x,y-.019*scale,z,.194*scale,.012*scale,.015*scale,'brass');
}
function station(p,k){
 const {box,roll}=p,tone=cloth[k];
 box(0,-.018,0,2.408,.064,.875,'walnut',.027);
 box(0,.009,0,2.411,.014,.878,'brass',.006);
 box(0,.031,0,2.419,.036,.883,'walnut',.017);
 // Solid returns, reeded walnut, brass ferry rail, and a continuous base.
 box(0,-.409,.334,2.238,.702,.095,'walnut',.034);
 box(0,-.714,.323,2.289,.119,.154,'walnut',.033);
 box(0,-.714,.405,2.245,.031,.022,'brass');
 box(.992,-.399,-.01,.232,.685,.756,'walnut',.052);
 box(1,-.715,-.014,.254,.119,.756,'walnut',.041);
 box(.992,-.394,-.383,.155,.567,.024,tone,.012);
 for(const s of sides){
  for(let j=0;j<6;j++)roll(s*(.681+.072*j),-.354,.379,.027,.565,'oak','y',.027,8);
  roll(s*1.11,-.352,.363,.029,.59,'brass','y',.029,9);
  roll(s*.835,-.621,.446,.021,.141,'brass','z');
  box(.998,-.402,s*.281,.242,.585,.03,'brass');
 }
 roll(0,-.614,.517,.023,2.112,'brass','x');
 box(0,-.339,.389,1.293,.544,.032,'brass',.015);
 box(0,-.339,.408,1.261,.506,.025,tone,.011);
 fan(p,0,-.473,.424,1.13);
 for(const s of sides)for(const t of sides)box(s*.413,-.355+t*.019,.426,.305,.008,.006,'brass');
 // Rail and sign leave space for both the screen and the pass-through.
 for(const s of sides){
  roll(.59*s,.496,plate.z,.017,.902,'brass');
  roll(.59*s,.108,plate.z,.036,.123,'brass','y',.026);
  roll(.59*s,.853,plate.z,.03,.108,'walnut');
 }
 box(0,plate.y,plate.z,plate.w+.052,plate.h+.049,.066,'brass',.03);
 box(0,plate.y,plate.z,plate.w+.018,plate.h+.015,.073,'walnut',.019);
 box(0,.06,.22,.381,.022,.276,tone,.01);
 for(const s of sides)roll(.101*s,.147,.259,.024,.167,'brass');
 box(-.012,.053,-.198,1.013,.008,.427,'blotter',.004);
 box(-.044,.068,-.179,.584,.026,.184,'softblack',.011);
 for(let i=0;i<4;i++)for(let j=0;j<12;j++)
  box(-.289+j*.044,.085,-.24+i*.039,.037,.008,.032,i===3&&j===11?'amber':'nickel');
 box(.383,.081,-.18,.091,.047,.143,'alabaster',.023);
 opalLamp(p,.889,.137,k==='crew'||k==='lost'?'claret':'emerald');
 if(k==='guide')orrery(p,-.902,.076);
 else if(k==='lost')luggage(p,-.897,.078);
 else folios(p,-.882,.096,tone,k==='docs'||k==='check');
 if(k!=='docs')bell(p,.912,.05,-.211);
 else{
  box(.902,.076,-.225,.29,.049,.183,'blotter',.009);
  box(.902,.104,-.225,.238,.01,.136,'manifest');
 }
 if(k==='help'||k==='crew'){
  box(-.842,.076,-.238,.399,.052,.156,tone,.019);
  for(let i=-2;i<=2;i++){
   box(-.845+i*.063,.119,-.246,.056,.052,.113,'paper');
   box(-.845+i*.063,.148,-.246,.038,.009,.073,'brass');
  }
 }
}
export function portModel(key,dimensions,look){
 const [part,k]=key.split('/'),p=kit(look),{box,roll,lathe,pad}=p;
 if(part==='desk')station(p,k);
 else if(part==='drawers'){
  box(0,.002,0,.544,.705,.694,'walnut',.023);
  box(0,-.326,0,.561,.119,.701,'walnut',.026);
  box(0,-.284,-.349,.546,.016,.025,'brass');
  for(let j=-1;j<=1;j++){
   const y=.042+.199*j;
   box(0,y,-.344,.489,.181,.038,'oak',.018);
   box(0,y,-.368,.433,.132,.016,'walnut',.008);
   box(0,y+.019,-.395,.176,.028,.043,'brass',.012);
   box(0,y-.034,-.38,.108,.031,.012,'paper');
  }
 }else if(part==='display'){
  box(0,0,0,1,.489,.071,'petrol',.032);
  box(0,0,-.036,.962,.454,.009,'brass',.004);
  box(0,0,-.044,.949,.439,.013,k,.006);
  box(0,0,.042,.93,.417,.021,'walnut',.01);
  box(0,0,.054,.887,.374,.016,'deepTeal',.007);
  fan(p,0,-.101,.069,.83);
  for(const s of sides)for(let j=0;j<4;j++)box(s*.297,-.048+j*.036,.066,.145,.012,.009,'brass');
 }else if(part==='swivel'){
  lathe(0,0,0,[[0,-.20],[.279,-.20],[.282,-.163],[.247,-.149],[.132,-.122],[.091,-.078],[.069,-.05],[.069,.139],[.154,.164],[.229,.192],[0,.198]],'walnut',18);
  roll(0,.024,0,.071,.158,'brass');
  roll(0,-.164,0,.28,.021,'brass','y',.279,20);
 }else if(part==='seat'){
  box(0,-.067,0,.658,.061,.594,'walnut',.03);
  pad(0,.018,0,.662,.164,.611,cloth[k]);
  for(const s of sides){
   roll(s*.341,.086,.084,.018,.311,'brass');
   box(s*.341,.224,-.06,.085,.071,.448,'walnut',.033);
   pad(s*.34,.259,-.06,.088,.053,.43,cloth[k]);
  }
 }else if(part==='back'){
  box(0,.058,-.028,.693,.628,.113,'walnut',.051);
  pad(0,.077,.039,.681,.142,.594,cloth[k],1.494);
  box(0,.061,-.085,.581,.522,.024,cloth[k],.011);
  for(const s of sides)box(.243*s,.057,-.099,.014,.446,.009,'brass');
 }
 return finishBucket(p.d);
}
