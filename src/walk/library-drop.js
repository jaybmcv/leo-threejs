import * as T from 'three';
import {fonts,paint} from '../album.js';
import {fixtureStops} from './album-kit.js';

// On the unused strip below the lending cards. Leave the enamel sample
// at the lower right corner clear.
const title=[6,1696,950,247],slip=[982,1698,383,274],count=[1393,1699,596,217];
export function dropPlates(g){
 g.save();
 const rect=(x,y,w,h,c)=>{g.fillStyle=paint[c];g.fillRect(x,y,w,h);};
 function print(s,x,y,h,c,f=fonts.label){
  g.font='800 '+h+'px '+f;g.fillStyle=paint[c];g.fillText(s,x,y);
 }
 g.textAlign='left';g.textBaseline='alphabetic';
 rect(...title,'ink');
 // Folded book with a striped spine passing into the return slot.
 rect(35,1879,181,17,'teal');
 rect(115,1826,20,43,'teal');
 g.fillStyle=paint.teal;
 g.beginPath();g.moveTo(84,1841);g.lineTo(166,1841);g.lineTo(125,1876);g.fill();
 rect(46,1743,153,81,'chalk');rect(61,1755,126,57,'ink');
 rect(70,1765,120,36,'chalk');
 print('BOOK DROP',251,1859,112,'chalk',fonts.title);
 rect(...slip,'chalk');
 print('HOLD',1019,1801,81,'pine',fonts.title);
 rect(1019,1818,310,7,'cedar');
 print('P.118',1014,1913,81,'ink');
 rect(...count,'key');
 for(let i=0;i<3;i++){
  rect(1417+112*i,1723,97,162,'paper');
  print('042'[i],1425+112*i,1854,130,'ink');
 }
 print('VOL',1774,1827,102,'teal');
 g.restore();
}

// Intake at the end of the first study table. The throat faces the
// door. On the aisle side a stamped book waits in the mending tray.
export function bookDrop(kit,cast,colliders,room){
 // Short casing tucked up to the table. Leave a turning circle off the
 // tray end for the left bend through the middle aisle.
 const X=room.x-1.755,Z=room.z+13.391,d=.818,form=kit.beginSection();
 const {box,pipe,label}=kit;
 const p=(x,h,z)=>[X+x,h,Z+z];
 const b=(x,h,z,...size)=>box(...p(x,h,z),...size);
 const bar=(a,c,r,tone)=>pipe(p(...a),p(...c),r,tone);
 const mark=(plate,x,h,z,...args)=>label(plate,...p(x,h,z),...args);
 // A continuous cabinet cheek fits inside the length of the desk.
 b(0,.108,0,.912,.206,1.663,'ink',.045,true);
 b(0,.469,0,.957,.711,1.719,'pine',.076,true);
 b(0,.168,0,.96,.045,1.722,'oak',.021);
 b(0,.783,0,.974,.115,1.734,'walnut',.026,true);
 b(0,.891,0,1.059,.143,1.808,'key',.035,true);
 b(0,.956,0,1.021,.044,1.786,'oak',.016);
 b(0,.983,0,.986,.018,1.726,'pine');
 // Front access cover with a cam lock and a slot for the delivery key.
 b(0,.469,.855,.819,.493,.045,'ink',.021,true);
 b(0,.469,.877,.785,.453,.022,'ocean',.009,true);
 // Recessed air slots under the roller bank.
 for(let i=0;i<4;i++){
  b(-.022,.473+.047*i,.89,.564,.027,.014,'ink');
  b(-.018,.486+.047*i,.897,.56,.008,.006,'teal');
 }
 b(.008,.369,.895,.343,.046,.018,'ink');
 bar([.307,.37,.873],[.307,.37,.91],.047,'oak');
 bar([.307,.37,.896],[.307,.37,.914],.026,'key');
 for(const w of [-1,1])bar([w*.314,.291,.881],[w*.314,.454,.881],.014,'clay');
 for(const z of [-.394,.394]){
  b(.481,.468,z,.033,.495,.715,'ink',.014);
  b(.497,.47,z,.017,.466,.686,'walnut',.008,true);
  b(.52,.618,z,.039,.054,.203,'oak',.009,true);
  for(const q of [-1,1])b(.54,.618,z+q*.081,.021,.039,.027,'ink');
 }
 // A deep ink cowl, with a rolled edge over the intake.
 b(-.028,1.209,.054,.914,.452,.481,'ink',.054,true);
 for(const x of [-.414,.36]){
  b(x,1.153,.455,.147,.344,.592,'ocean',.029,true);
  b(x,1.178,.722,.124,.309,.136,'pine',.026,true);
  bar([x,1.172,.757],[x,1.172,.807],.041,x>0?'key':'oak');
  bar([x,1.172,.796],[x,1.172,.81],.023,'ink');
 }
 b(-.027,1.346,.361,1.01,.247,.877,'key',.071,true);
 b(-.027,1.285,.375,1.014,.038,.872,'teal',.017);
 b(-.027,1.344,.793,.876,.172,.053,'ink',.025,true);
 mark(count,-.198,1.344,.823,.394,.142,0);
 // Arrow points *into* the throat. Only the manual release is orange.
 for(const s of [-1,1])bar([.164+s*.075,1.397,.828],[.164,1.296,.828],.014,'paper');
 b(.164,1.371,.827,.027,.091,.02,'paper');
 b(.326,1.353,.826,.076,.094,.044,'ink',.013,true);
 b(.326,1.353,.854,.047,.058,.021,'lit',.008);
 // Deposit instruction on the returning cheek facing the aisle.
 b(.474,1.363,.37,.031,.208,.753,'ink',.014);
 mark(title,.492,1.363,.37,.735,.19,Math.PI/2);
 b(-.007,1.47,.359,.719,.025,.604,'ink',.01);
 b(-.007,1.487,.359,.687,.018,.568,'ocean',.007,true);
 // A lost bookmark turned up on the casing.
 b(.054,1.503,.271,.372,.008,.123,'paper');
 b(.19,1.51,.271,.04,.008,.122,'pine');
 for(const u of [-.235,-.261])b(u,1.501,.359,.014,.015,.327,'key');
 for(const u of [-.305,.299])for(const v of [.12,.587]){
  bar([u,1.493,v],[u,1.5,v],.024,'ink');
  b(u,1.501,v,.025,.006,.007,'oak');
 }
 b(-.029,1.206,.471,.692,.031,.438,'opal');
 for(let i=0;i<4;i++){
  const z=.402+i*.122;
  bar([-.336,1.023,z],[.285,1.023,z],.049,i===0?'key':'sky');
 }
 // The queue tray is accessible from the aisle, behind the return head.
 b(0,1.019,-.537,.824,.058,.611,'cedar',.014,true);
 b(-.386,1.114,-.537,.049,.217,.611,'ink',.016);
 for(const z of [-.26,-.813])b(0,1.093,z,.801,.154,.055,'oak',.018,true);
 for(const [j,c] of ['claret','teal','ink'].entries()){
  const x=.036-j*.033,y=1.059+j*.067;
  b(x,y,-.534,.487,.02,.37,c,.008,true);
  b(x,y+.033,-.534,.468,.045,.356,'paper');
  b(x,y+.056,-.534,.487,.016,.37,c);
  b(x-.234,y+.03,-.534,.038,.062,.369,c,.011);
 }
 // Visible from the stack side, hand slip kept under a strip of binding.
 mark(slip,.038,1.266,-.542,.222,.164,Math.PI/2,.061,-Math.PI/2);
 b(-.052,1.269,-.524,.024,.01,.349,'oak');
 form(new T.Matrix4().makeScale(1,1,d).setPosition(0,0,Z*(1-d)));
 cast.block(X,Z,.959,1.72*d,.847);
 cast.block(X,Z,1.059,1.808*d,.987,.821);
 cast.block(X-.028,Z+.36*d,1.008,.877*d,1.492,1.204);
 cast.block(X-.027,Z+.117*d,.913,.492*d,1.29,.98);
 cast.block(X,Z-.536*d,.569,.385*d,1.263,.979);
 fixtureStops(colliders,'Library_drop_base',[[X,room.y,Z]]);
 fixtureStops(colliders,'Library_drop_head',[[X-.027,room.y+.98,Z+.31*d]]);
 fixtureStops(colliders,'Library_drop_hold',[[X,room.y+.979,Z-.536*d]]);
}
