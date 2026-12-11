import {destination} from './liner-type.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {paint} from './arrival-decor.js';
import {panel,display,podDetail} from './pod-detail.js';
import {transfer} from './transfer-finish.js';
const oak=0xba7442,walnut=0x693f2e,teal=0x123741,ink=0x10232c,ivory=0xefe6ce,
 gold=0xe8a648,light=0xffebae,green=0x89e7cd,sea=0x276160,hide=0xa2583d;
function rounded(b,x,y,z,w,h,d,r,col){
 b.add(new RoundedBoxGeometry(w,h,d,1,r),x,y,z,col);
}
function badge(text,tag){
 const map=paint(1536,256,c=>{
  destination(c,1536,256,text,tag);
 });
 return new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,toneMapped:false}));
}
function chair(b,x,y,z,direction,full){
 const {box,cyl}=b,D=direction;
 cyl(x,y+.069,z,.34,.36,.064,teal,16);
 cyl(x,y+.111,z,.271,.31,.025,gold,16);
 cyl(x,y+.27,z,.218,.233,.31,teal,12,true);
 cyl(x,y+.413,z,.225,.213,.026,gold,12,true);
 rounded(b,x,y+.501,z,.679,.189,.683,.084,hide);
 rounded(b,x,y+.931,z-D*.301,.702,.772,.193,.09,teal);
 rounded(b,x,y+.948,z-D*.221,.602,.629,.134,.066,hide);
 rounded(b,x,y+1.272,z-D*.269,.584,.151,.178,.065,walnut);
 for(const t of [-1,1]){
  box(x+.213*t,y+.963,z-D*.153,.009,.47,.011,0xe0a772);
  box(x+.213*t,y+.596,z+D*.056,.009,.007,.435,0xe0a772);
 }
 for(const h of [.768,.882,.996,1.11])box(x,y+h,z-D*.152,.396,.01,.007,0x814531);
 box(x,y+1.157,z-D*.4,.54,.022,.02,gold);
 for(const s of [-1,1]){
  box(x+s*.323,y+.686,z-D*.077,.037,.257,.067,gold);
  box(x+s*.325,y+.82,z-D*.024,.062,.066,.448,teal);
  if(full)box(x+s*.296,y+.962,z-D*.401,.023,.493,.018,gold);
 }
}
function welcome(group,make,plant,screen){
 const b=make(group,'Welcome • writing stations and check-in'),{box,cyl}=b;
 for(const x of [-5,5])for(const z of (x<0?[4.5,8.2,16,20]:[4.5,8.2,16])){
  rounded(b,x,.785,z,2.465,.121,.916,.042,oak);
  box(x,.708,z,2.396,.039,.857,gold);
  box(x,.479,z+.34,2.294,.387,.061,teal);
  box(x+.982,.388,z,.153,.714,.74,teal);
  box(x+.982,.079,z,.288,.097,.824,gold);
  box(x-.83,.39,z,.569,.728,.737,teal);
  for(let i=0;i<3;i++){
   const y=.201+i*.212;box(x-.83,y,z-.383,.496,.189,.021,walnut);
   box(x-.83,y+.035,z-.404,.163,.023,.04,gold);
  }
  box(x,.861,z+.256,.426,.024,.224,ink);box(x,.94,z+.26,.116,.154,.08,gold);
  rounded(b,x,1.184,z+.26,1.064,.535,.097,.035,ink);
  display(group,screen,x,1.188,z+.203,.983,.446,Math.PI);
  box(x,.862,z-.158,.643,.028,.245,ink);
  for(let j=0;j<4;j++)box(x,.881,z-.236+j*.05,.554,.009,.021,sea);
  chair(b,x,0,z-1.05,1,true);
 }
 for(const x of [-6,0,6]){
  box(x,1.095,11.8,2.478,2.188,.757,walnut);
  for(let j=0;j<4;j++){
   const u=x+(j-1.5)*.601;
   rounded(b,u,1.107,11.392,.579,2.012,.089,.042,ivory);
   box(u,1.511,11.336,.32,.149,.027,teal);box(u,1.511,11.312,.17,.034,.026,light);
   box(u+.183,1.101,11.304,.034,.301,.088,gold);
   for(let i=0;i<4;i++)box(u,.28+.041*i,11.338,.309,.018,.035,walnut);
  }
  box(x,.085,11.383,2.46,.092,.115,teal);box(x,2.16,11.371,2.46,.06,.142,gold);
 }
 rounded(b,0,.92,7,4.217,.144,1.19,.06,oak);
 box(0,.455,6.452,4.067,.801,.109,teal);
 for(let i=-31;i<=31;i++)box(i*.063,.449,6.382,.042,.63,.056,walnut);
 for(const y of [.127,.812])box(0,y,6.369,4.061,.04,.061,gold);
 display(group,badge('Welcome aboard','LEO    /    GUEST SERVICES'),0,.465,6.345,2.72,.454,Math.PI);
 display(group,badge('Welcome Desk & Lockers','DECK 02    /    ARRIVALS'),0,2.624,10.255,7.51,1.25,Math.PI);
 for(const s of [-1,1]){
  const x=s*5;
  cyl(x,2.87,5.5,.364,.481,.161,teal,24);cyl(x,2.773,5.5,.479,.493,.038,gold,24);
  cyl(x,2.744,5.5,.462,.438,.031,light,24);
  const a=plant(group,'Welcome • palm',37+s);
  cyl(s*7.8,.341,10.8,.528,.383,.615,teal);cyl(s*7.8,.665,10.8,.538,.53,.052,gold);
  a.bush(s*7.8,.682,10.8,1.26,0,17);a.bush(s*7.8,.682,10.8,.81,2,9);a.finish();
 }
 b.finish();
}
function consoleDesk(make,screen){
 const g=new T.Group(),b=make(g,'Bay • flight console'),{box}=b;
 rounded(b,0,.448,0,2.436,.915,1.045,.12,teal);
 rounded(b,0,.839,0,2.548,.121,1.122,.059,oak);
 box(0,.757,0,2.483,.044,1.081,gold);
 for(const s of [-1,1]){
  box(s*1.216,.46,0,.031,.469,.749,ivory);
  for(let j=0;j<4;j++)box(s*1.237,.341+j*.061,0,.024,.034,.45,ink);
  box(s*.98,.408,.538,.281,.49,.077,ivory);
  box(s*.98,.541,.587,.194,.055,.03,green);
  box(s*.66,1.088,-.341,.123,.291,.128,gold);
 }
 box(0,.451,.535,1.479,.328,.054,walnut);
 for(let i=-8;i<=8;i++)box(.078*i,.445,.569,.038,.216,.027,ink);
 rounded(b,0,1.269,-.32,1.902,.688,.129,.05,ink);
 display(g,screen,0,1.26,-.248,1.783,.563);
 box(0,1.274,-.389,1.598,.454,.03,teal);box(0,1.267,-.412,1.42,.022,.018,gold);
 display(g,screen,0,.983,0,1.987,.691,0,-Math.PI/2-.17);
 chair(b,0,0,1.1,-1,true);b.finish();return g;
}
function dockDoor(leaf,make,plate){
 const s=Math.sign(leaf.position.z),b=make(leaf,'Hangar • pressure ribs'),{box}=b;
 for(const f of [-1,1]){
  display(leaf,plate,f*.305,-.425,-s*2.205,3.671,.612,f*Math.PI/2);
  const skin=(v,y,w,h,d,c)=>box(f*(.064+d/2),y,s*(v-4.5),d,h,w,c);
  skin(4.5,0,8.91,6.136,.04,teal);
  for(let i=0;i<4;i++){
   const u=1.239+i*2.142;
   skin(u,0,2.054,5.67,.072,0x446068);skin(u,0,1.984,5.595,.089,teal);
   for(let j=0;j<3;j++){
    const y=(j-1)*1.82;skin(u,y,1.89,1.746,.112,j===1?0x234953:0x31545c);
    for(const d of [-1,1])skin(u+.822*d,y,.033,1.474,.138,0x68817e);
   }
   for(let j=0;j<6;j++)skin(u,-2.245+j*.124,1.305,.062,.165,ink);
   for(const y of [-2.755,2.755])skin(u,y,1.787,.061,.16,gold);
  }
  skin(.129,0,.252,6.13,.191,ink);skin(.239,0,.042,6.11,.22,gold);
  for(const y of [-2.51,-1.619,-.638,.638,1.619,2.51]){
   skin(.14,y,.184,.572,.211,gold);skin(.139,y,.077,.371,.232,light);
  }
  for(const u of [2.27,6.55])for(const y of [-1.16,1.16]){
   skin(u,y,.327,.781,.195,ink);skin(u,y,.267,.641,.224,gold);skin(u,y,.129,.419,.244,teal);
  }
  for(let j=0;j<6;j++){
   const z=s*(.857+j*.42-4.5);
   b.add(new T.BoxGeometry(.04,.539,.167).rotateX(s*.45),f*.247,-1.03,z,gold);
  }
 }
 b.finish();
}
export function terminalFittings(scene,layout,make,plant){
 const screen=panel(1,1),pods=podDetail(scene,layout,make,screen),groups=[];
 function site(g,x,z,yaw,r){
  g.position.set(x,layout.decks[1].y,z);g.rotation.y=yaw;scene.add(g);groups.push([g,r]);return g;
 }
 const desk=layout.rooms.find(r=>r.id==='d02-new-2').door.center;
 welcome(site(new T.Group(),desk[0],desk[2],Math.PI,53),make,plant,screen);
 const station=consoleDesk(make,screen);
 for(const z of [-44,-38,38,44])site(station.clone(),152,z,-Math.PI/2,53);
 const work=site(new T.Group(),184,-50,0,53),b=make(work,'Bay • dispatch counter');
 for(let i=-4;i<=4;i++){
  b.box(1.97*i,.46,0,1.929,.816,1.244,teal);b.box(1.97*i,.46,.63,1.802,.678,.035,ivory);
  b.box(1.97*i,.517,.668,.53,.021,.053,gold);
 }
 b.box(0,.946,0,18.1,.143,1.32,oak);b.box(0,.83,0,18,.035,1.27,gold);b.finish();
 for(const s of [-1,1]){
  const shuttle=transfer(make,screen,s,chair,badge);
  for(const x of [167,201])site(shuttle.clone(),x,s*27,0,76);
 }
 const hatch=scene.getObjectByName('Launch_B_hangar_hatch');
 const plate=badge('Shuttle Handling','DECK 02    /    HANGAR');
 for(const leaf of hatch?.children??[])dockDoor(leaf,make,plate);
 // The back of the two-bay log display is also visible from the public route.
 const reverse=site(new T.Group(),-127.848,-35.456,0,54);
 const backing=make(reverse,'Directory • corridor case');
 backing.box(0,1.676,0,6.42,3.29,.056,teal);
 for(const h of [.152,3.206])backing.box(0,h,.043,6.221,.027,.036,gold);
 for(const x of [-3.1,3.1])backing.box(x,1.676,.043,.029,3.081,.036,gold);
 for(const t of [-1,1])for(let j=0;j<3;j++)
  backing.box(t*2.69,1.667+(j-1)*.086,.048,.612-.094*Math.abs(j-1),.024,.025,gold);
 backing.finish();
 display(reverse,badge('Arrival Hall','LEO    /    DECK 02'),0,1.667,.06,4.48,.752);

 return p=>{
  pods(p);
  for(const [g,r] of groups){g.visible=p.y>=g.position.y-.48&&p.y<g.position.y+(g.position.x>148?7.25:3.56)&&Math.hypot(p.x-g.position.x,p.z-g.position.z)<r;
   if(g.visible&&g.children[1]?.name==='Tender • saloon')g.children[1].visible=Math.abs(p.x-g.position.x)<14&&Math.abs(p.z-g.position.z)<12;
  }
 };
}
