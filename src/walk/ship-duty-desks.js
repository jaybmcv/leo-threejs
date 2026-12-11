import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {readyRoom} from './ship-ready-room.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {artSheet,artwork,fixtures} from './ship-workroom-prints.js';

// Dispatch desks use a common frame, but the staff-facing inventory and
// instrument on the desk belong to this particular room.
export const directory={
 couplings:['Machine parts','metal','Joints','Drive belts','Bearings'],
 airlock:['Airlock stores','flight','Pressure suits','Visors','Seals'],
 baggage:['Bag transfer','cargo','Cases','Holdalls','Trunks'],
 emergency:['Emergency kits','cargo','First aid','Buoys','Beacons'],
 spares:['Shuttle spares','metal','Pumps','Filters','Impellers'],
 water:['Water room','green','Reservoir','Filters','Irrigation'],
 grid:['Distribution','metal','Grid meters','Cable','Switchgear'],
 systems:['Systems stores','metal','Boards','Modules','Spools'],
 air:['Air reserve','metal','Regulators','Supply','Manifolds'],
 medical:['Medical stores','care','First aid','Dressings','Prescriptions'],
 sterile:['Sterile services','care','Linen','Trays','Dressings'],
 freezer:['Cold stores','cargo','Drinks','Preserves','Dairy'],
 harvest:['Harvest','green','Orchard','Citrus','Greens'],
 butterhead:['Leaf crops','green','Lettuce','Water','Harvest'],
 crew:['Flight roster','flight','On duty','Briefing','Standby']
};
const skins={flight:'flightBlue',metal:'graphite',care:'deepTeal',green:'petrol',cargo:'walnut'};
export function dutyPiece(theme,part){
 const mode=directory[theme]?.[1];
 if(!mode)return;
 if(part==='desk_top'||part==='desk_cabinet'||part==='console_screen')return 'duty/'+mode+'-'+part;
 if(part.startsWith('seat_'))return 'duty/chair-'+part;
}
function sample(p,mode){
 const {box,roll,lathe,solid,link}=p,x=.815,z=.057;
 box(x,.083,z,.565,.069,.464,'graphite',.025);
 box(x,.112,z,.536,.029,.436,'brass',.009);
 if(mode==='flight'){
  roll(x,.227,z,.017,.209,'brass');
  solid(new T.SphereGeometry(.153,24,14).translate(x,.436,z),'clay');
  solid(new T.TorusGeometry(.211,.006,5,38).rotateX(1.29).rotateZ(.247).rotateY(-.632).translate(x,.436,z),'brass');
  solid(new T.TorusGeometry(.165,.009,5,33,3.42).rotateZ(-1.516).translate(x,.436,z),'aluminium');
 }else if(mode==='metal'){
  for(let j=0;j<3;j++){
   const a=x+.16*(j-1);
   roll(a,.231,z,.041,.196,'aluminium');
   const h=.39-.047*j;
   for(const dz of [-.072,.072])roll(a,h,z+dz,.105,.033,'graphite','z',.105,18);
   roll(a,h,z,.083,.137,j%2?'brass':'petrol','z');roll(a,h,z-.101,.034,.041,'stainless','z',.034,7);
  }
 }else if(mode==='green'){
  lathe(x,.126,z,[[0,0],[.118,0],[.142,.179],[.129,.196],[0,.196]],'enamel',16);
  roll(x,.324,z,.124,.009,'richEarth');
  for(let i=0;i<11;i++){
   const a=i*2.4,r=.164+.037*Math.sin(a*3);
   const q=[x+r*Math.cos(a),.468+.069*Math.sin(i*.81),z+r*Math.sin(a)];
   link([x,.301,z],q,.006,'juniper',5);
   solid(new T.SphereGeometry(1,7,4).scale(.052,.095,.025).rotateZ(-.865).rotateY(-a).translate(...q),i%3?'cropOuter':'sprig');
  }
 }else if(mode==='care'){
  for(const s of [-1,1])box(x+.212*s,.217,z,.024,.193,.246,'stainless');
  box(x,.266,z,.454,.031,.201,'enamel',.008);
  for(let j=0;j<5;j++){
   const a=x+.077*(j-2);
   roll(a,.27,z,.031,.281,'cobalt','y',.031,10);roll(a,.421,z,.038,.05,j<2?'amber':'petrol','y',.038,10);
   roll(a,.339,z,.034,.046,'paper','y',.034,10);
  }
 }else{
  box(x,.196,z,.46,.142,.281,'enamel',.021);
  box(x,.248,z-.142,.295,.074,.017,'graphite',.008);
  box(x,.277,z,.493,.041,.319,'nickel',.012);
  box(x,.372,z,.319,.151,.279,'carton',.006);box(x,.372,z,.057,.154,.283,'tape');
  box(x+.088,.373,z-.14,.083,.077,.007,'manifest');
 }
}
export function dutyModel(part,look){
 const [mode,piece]=part.split('-');
 if(mode==='chair')return readyRoom(piece,look);
 const p=kit(look),{box,roll,link}=p,k=skins[mode],trim=mode==='care'?'aluminium':'brass';
 if(piece==='desk_cabinet'){
  box(0,-.022,0,.524,.729,.674,k,.03);
  box(0,-.332,0,.491,.118,.622,'graphite',.012);
  for(let j=-1;j<=1;j++){
   const y=.026+.201*j;
   box(0,y,-.351,.497,.183,.034,'enamel',.01);
   box(0,y+.031,-.375,.282,.027,.028,trim,.006);
  }
 }else if(piece==='console_screen'){
  box(-.143,.026,-.048,1.127,.624,.094,k,.037);
  box(-.143,.026,-.095,1.101,.589,.024,trim,.013);
  box(-.143,.026,-.111,1.086,.576,.022,'blackglass',.009);
  box(-.143,.026,.007,.987,.525,.021,'perforated',.008);
  box(-.143,.026,.02,.146,.057,.028,trim,.006);
  roll(-.143,-.294,-.047,.036,.132,trim);
  box(-.143,-.331,-.047,.427,.039,.212,k,.012);
 }else{
  box(0,-.008,0,2.394,.074,.839,k,.024);
  box(0,.032,0,2.379,.024,.826,mode==='cargo'||mode==='flight'?'oak':'enamel',.012);
  box(0,-.026,-.419,2.352,.012,.009,trim);
  box(1.038,-.399,0,.093,.682,.718,k,.02);
  box(1.038,-.751,0,.228,.055,.76,'graphite',.02);
  box(.234,-.276,.348,1.557,.455,.057,k,.016);
  box(.234,-.257,.382,1.435,.343,.026,trim,.009);
  box(-.166,.052,-.114,.954,.014,.53,'blotter',.006);
  box(-.132,.076,-.201,.643,.033,.214,'graphite',.01);
  for(let j=0;j<4;j++)for(let i=0;i<12;i++)box(-.409+i*.05,.098,-.269+j*.046,.043,.011,.036,j%3?'enamel':'aluminium');
  box(-.609,.076,-.171,.077,.044,.123,k,.019);
  roll(-.992,.063,.122,.128,.033,k);
  link([-.993,.075,.121],[-1.081,.459,.192],.017,trim);
  link([-1.081,.459,.192],[-.906,.729,-.082],.017,k);
  roll(-.906,.701,-.082,.105,.087,k,'y',.058);
  roll(-.906,.654,-.082,.092,.012,'opal');
  sample(p,mode);
 }
 return finishBucket(p.d);
}
export function dutyPrints(ctx){
 const rows=fixtures(ctx,new Set(['P4_desk_top']),k=>!!directory[k]);if(!rows.length)return;
 const page=artSheet(ctx,'Ship_workroom_registers',2048,2048);if(!page)return;
 const tiles={},ink='#102936',paper='#f9efd4',gold='#f4c07e';
 for(const [i,[key,[title,mode,...items]]] of Object.entries(directory).entries()){
  const x=i%4*512,y=Math.floor(i/4)*480;
  const tint={green:'#a1ddb3',care:'#81dbdf',metal:'#96cfe9',cargo:gold,flight:'#ecac89'}[mode];
  const screen=page.print(x,y,512,264,(g,w,h)=>{
   const {rect,word}=artwork(g);rect(0,0,w,h,ink);
   word(title,24,49,paper,33,'sans','600','left',376);word('LEO',478,46,tint,20,'mono','700','right');rect(25,70,456,2,tint);
   for(const [j,name] of items.entries()){
    word(name,25,122+54*j,paper,22);
    for(let k=0;k<14;k++)rect(251+k*16,101+54*j,13,22,k<(12-(4*j+i)%8)?tint:'#325161');
   }
  });
  const card=page.print(x,y+268,512,117,(g,w,h)=>{
   const {word,rect}=artwork(g);rect(0,0,w,h,ink);word(title,w/2,76,paper,47,'serif','600','center',451);
  });
  tiles[key]=[screen,card];
 }
 for(const row of rows){
  const [screen,card]=tiles[row.key];
  page.face(row,[-.143,.426,.132],1.059,.545,screen);
  page.face(row,[.234,-.257,.399],1.391,.309,card,1);
 }
 page.finish();
}
