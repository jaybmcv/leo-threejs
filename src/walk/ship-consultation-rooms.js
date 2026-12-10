import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {alcoveModel} from './ship-alcove-chairs.js';
import {dispatchModel} from './ship-dispatch-desks.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {study} from './ship-consultation-studies.js';

export const consult={
 tide:['petrol','ocean','shore'],hills:['juniper','sage','shore'],meadow:['walnut','clay','shore'],
 rounds:['cargoJade','clinicTeal','wheels'],handover:['indigo','ocean','wheels'],
 heart:['claret','clay','wheels'],eye:['deepTeal','clinicTeal','wheels'],ear:['cobalt','ocean','wheels'],
 inventory:['flightBlue','amber','freight'],weigh:['petrol','ochre','freight'],ledger:['walnut','amber','freight']
};
export const consultingPart=new Set(['desk_top','desk_cabinet','console_screen','seat_back','seat_cushion','seat_pedestal']);
export const calm=k=>consult[k]?.[2]==='shore',stores=k=>consult[k]?.[2]==='freight';

function lamp(p,x,y,z,skin,trim){
 const {roll,lathe}=p;
 roll(x,y+.012,z,.127,.028,skin,'y',.109);
 roll(x,y+.035,z,.095,.023,trim,'y',.064);
 roll(x,y+.191,z,.018,.326,trim);
 lathe(x,y+.31,z,[[0,.009],[.135,0],[.162,.013],[.165,.055],[.142,.122],[.066,.163],[0,.171]],'opal',19);
 roll(x,y+.447,z,.118,.058,skin,'y',.048,19);
 roll(x,y+.485,z,.024,.024,trim);
}
function arrangement(p,k){
 const {roll,lathe,edge,solid,box}=p,x=.854,z=.113;
 const jars={tide:'cobalt',meadow:'clay',hills:'sage'};
 lathe(x,.058,z,[[0,0],[.094,0],[.123,.063],[.126,.138],[.081,.192],[.06,.225],[.059,.262],[.048,.262],[.041,.202],[0,.184]],jars[k],16);
 roll(x,.309,z,.061,.019,'brass');
 for(let i=0;i<7;i++){
  const a=2.39996*i,dx=.198*Math.cos(a),dz=.155*Math.sin(a);
  const tip=new T.Vector3(x+dx,.57+.128*Math.cos(i*4.2),z+dz);
  edge([new T.Vector3(x,.28,z),new T.Vector3(x+dx*.34,.456,z+dz*.42),tip],.0048,'juniper');
  for(const sign of [-1,1]){
   const y=.432+i*.013;
   solid(new T.SphereGeometry(1,7,4).scale(.028,.092,.018).rotateZ(.85*sign).rotateY(-a)
    .translate(x+dx*.33+.041*sign*Math.cos(a),y,z+dz*.41+.041*sign*Math.sin(a)),i%2?'cropOuter':'sprig');
  }
  if(i%3!==2)for(let j=0;j<5;j++){
   const theta=j*1.2566;
   solid(new T.SphereGeometry(1,6,4).scale(.023,.039,.021).rotateZ(-theta)
    .translate(tip.x+.02*Math.sin(theta),tip.y+.024*Math.cos(theta),tip.z),k==='meadow'?'red':k==='tide'?'opal':'ochre');
  }
 }
 // Open sewing and slightly different cover and page widths catch the light.
 box(.529,.075,-.132,.467,.039,.364,'walnut',.015);
 for(const s of [-1,1]){
  box(.529+.112*s,.104,-.132,.214,.027,.343,'folio',.011);
  box(.529+.112*s,.12,-.132,.209,.007,.339,s>0?'folio':'skyPage');
 }
 p.link([.277,.076,-.167],[.277,.076,-.361],.011,'brass');
}
function screen(p,key,skin,trim){
 const {box,roll}=p;
 // The native panel is centred 400 mm above the desk and 260 mm to the rear.
 box(-.389,.044,-.039,1.105,.642,.097,skin,.043);
 box(-.389,.044,-.086,1.075,.607,.028,trim,.013);
 box(-.389,.044,-.104,1.056,.587,.023,'blackglass',.011);
 box(-.389,.044,.014,.98,.564,.043,'graphite',.021);
 for(let j=0;j<7;j++)box(-.389,.181-j*.038,.04,.46,.017,.011,skin);
 box(-.389,-.248,-.119,.121,.008,.008,'opal');
 roll(-.389,-.317,-.026,.035,.132,trim,'y',.035,12);
 box(-.389,-.333,-.029,.334,.038,.173,skin,.018);
}
function booth(p,key,skin,cloth,trim){
 const {box,solid,roll}=p;
 // Soft-backed wings embrace the writing surface. A single curved screen
 // carries the print on its outward face, above the shallow rear grille.
 const sh=new T.Shape();sh.moveTo(-1.176,-.108);sh.lineTo(1.176,-.108);sh.lineTo(1.176,.733);
 sh.bezierCurveTo(1.176,1.14,.61,1.205,0,1.205);sh.bezierCurveTo(-.61,1.205,-1.176,1.14,-1.176,.733);sh.closePath();
 solid(new T.ExtrudeGeometry(sh,{depth:.067,bevelEnabled:true,bevelSegments:1,bevelSize:.015,bevelThickness:.014,curveSegments:8}).translate(0,0,.343),skin);
 box(0,.494,.428,2.092,1.013,.031,trim,.015);
 box(0,.493,.444,2.056,.976,.02,'blackglass',.009);
 box(0,.498,.313,2.236,.908,.046,cloth,.022);
 for(let i=-10;i<=10;i++)box(i*.104,.517,.288,.014,.823,.019,skin);
 for(const s of [-1,1]){
  box(s*1.165,.347,.074,.094,.81,.643,skin,.045);
  box(s*1.114,.367,.082,.038,.67,.507,cloth,.018);
  box(s*1.165,.748,.077,.087,.019,.573,trim,.009);
  roll(s*1.165,.351,-.242,.024,.716,trim,'y',.024,8);
 }
 box(0,.964,.194,1.941,.055,.259,skin,.026);
 box(0,.936,.136,1.823,.019,.079,'opal',.009);
}
function desk(p,key,skin,cloth,trim){
 const {box,roll}=p,quiet=calm(key),office=stores(key);
 const surface=quiet?'oak':office?'aluminium':'enamel';
 box(0,-.022,0,2.39,.083,.843,skin,.036);
 box(0,.022,0,2.417,.047,.861,surface,.022);
 box(0,.004,-.424,2.311,.013,.016,trim);
 box(-.012,.049,-.014,2.174,.015,.733,quiet?'blotter':office?'graphite':'cargoJade',.007);
 box(1.028,-.392,.01,.164,.705,.698,skin,.048);
 box(1.026,-.72,.02,.289,.116,.748,trim,.029);
 box(.016,-.222,.333,1.902,.354,.091,skin,.03);
 for(let j=-11;j<12;j++)box(.045+j*.069,-.231,.381,.029,.235,.012,quiet?'oak':'aluminium');
 if(quiet)booth(p,key,skin,cloth,trim);
 else{
  for(const s of [-1,1]){
   box(1.136*s,.386,.352,.07,.838,.097,skin,.02);
   box(1.136*s,.801,.353,.082,.053,.105,trim,.014);
  }
  box(0,.411,.364,2.264,.689,.058,skin,.027);
  box(0,.413,.396,2.177,.642,.019,trim,.008);
  box(0,.414,.408,2.141,.61,.016,'graphite',.007);
  box(0,.793,.299,2.233,.074,.208,skin,.025);
  box(0,.754,.248,2.105,.02,.073,'opal');
  for(let j=0;j<4;j++)box(.664,.587-.103*j,.331,.739,.015,.016,trim);
 }
 box(-.375,.074,-.174,.759,.035,.237,skin,.017);
 for(let j=0;j<4;j++)for(let i=0;i<12;i++){
  if(j===0&&i>1&&i<10)continue;
  box(-.696+.058*i,.097,-.251+.049*j,.05,.018,.039,j===3?trim:i===11?'amber':'enamel');
 }
 box(-.376,.098,-.251,.444,.02,.041,'enamel');
 roll(-.91,.071,-.196,.061,.027,trim,'y',.056);
 if(quiet){
  lamp(p,-.975,.056,.121,skin,trim);arrangement(p,key);
 }else{
  study(p,.63,key);
  box(-.963,.077,.109,.147,.045,.234,skin,.021);
  for(let j=0;j<4;j++)box(-.963,.104,.032+j*.048,.091,.012,.018,j===3?'amber':'aluminium');
 }
}
export function consultationModel(key,part,size,look){
 const [skin,cloth,seat]=consult[key],trim=calm(key)?'brass':stores(key)?'ochre':'aluminium';
 const chair={seat_cushion:'seat',seat_back:'back',seat_pedestal:'foot'}[part];
 if(chair)return stores(key)?dispatchModel(chair,size,look):alcoveModel(seat+'/'+chair,size,look,0);
 const p=kit(look);
 if(part==='desk_top')desk(p,key,skin,cloth,trim);
 else if(part==='console_screen')screen(p,key,skin,trim);
 else{
  const {box}=p;
  box(0,-.002,0,.543,.704,.713,skin,.032);
  box(0,-.342,.018,.485,.094,.626,'graphite',.022);
  for(let i=0;i<3;i++){
   const y=.23-i*.20;
   box(0,y,-.359,.502,.184,.033,calm(key)?'oak':'enamel',.016);
   box(0,y+.027,-.385,.205,.057,.026,skin,.013);
   box(.008,y+.048,-.404,.18,.018,.039,trim,.008);
  }
 }
 return finishBucket(p.d);
}
