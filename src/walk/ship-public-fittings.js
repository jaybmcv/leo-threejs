// Room-specific replacement pieces for the desktop fixture pass. All origins
// are the existing P4 centres, with the service face towards local -Z.
import * as T from 'three';
import {parts} from './ship-salon-joinery.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {cushion} from './ship-soft-furnishings.js';

const counters=['counter_body','counter_front_strip','counter_top'];
const food=new Set([...counters,'kitchen_base','kitchen_worktop','hob','kitchen_hood','oven','oven_display','prep_bench','bread_tray','bread_loaf','pastry_tray']);
const linen=new Set(['cold_cabinet','cabinet_screen','folded_towel']);
const wellness=new Set([...counters,'pool_base','pool_rim','towel_rack','folded_towel','lounger_frame','lounger_cushion','lounger_head']);
const rooms=new Map([
 ['d03-new-2',['bake',food]],['d03-new-5',['prep',food]],['d05-new-4',['spa',wellness]],
 ['d04-launch-d-08',['blue',linen]],['d04-launch-d-19',['port',linen]],['d04-launch-d-29',['green',linen]],
 ['d02-launch-d-11',['park',new Set(['pallet','supply_crate','loading_lane'])]]
]);
const extras=new Set([...food,...wellness,'loading_lane'].map(k=>'P4_'+k));
export const publicPiece=n=>extras.has(n);
export function publicRecipe(id,n){
 const room=rooms.get(id);
 if(room&&n.startsWith('P4_')&&room[1].has(n.slice(3)))return room[0]+'/'+n.slice(3);
}
const V=T.Vector3,pi=Math.PI;
function kit(look){
 const p=parts(look);
 p.oval=(x,y,z,a,b,c,k,turn=0)=>p.solid(new T.SphereGeometry(1,12,7).scale(a,b,c).rotateZ(turn).translate(x,y,z),k);
 p.bend=(pts,r,k)=>p.edge(pts.map(v=>new V(...v)),r,k);
 p.pad=(x,y,z,w,h,d,k,tilt=0)=>cushion(p.d,look,[x,y,z],[w,h,d],k,tilt,12);
 p.tilt=(x,y,z,w,h,d,k,t)=>p.solid(new T.BoxGeometry(w,h,d).rotateZ(t).translate(x,y,z),k);
 return p;
}
function roller({solid},x,y,z,r,l,k,n=16){
 solid(new T.CylinderGeometry(r,r,l,n).rotateZ(pi/2).translate(x,y,z),k);
}
function cart(p,chair,cloth){
 const {solid,box,bend,pad}=p;
 // Ground level is the top of the shared wheel pad.
 for(const s of [-1,1]){
  for(const rear of [true,false]){
   const r=rear?(chair?.287:.17):.112,x=s*.353,z=rear?.31:-.38;
   solid(new T.TorusGeometry(r-.025,.025,6,22).rotateY(pi/2).translate(x,r,z),'softblack');
   solid(new T.TorusGeometry(r-.051,.012,4,22).rotateY(pi/2).translate(x,r,z),'brass');
   roller(p,x,r,z,.045,.096,'petrol',10);
   for(let i=0;i<4;i++)solid(new T.BoxGeometry(.016,r*2-.103,.014).rotateX(i*pi/4).translate(x,r,z),'nickel');
   roller(p,x+.05*s,r,z,.022,.013,'brass',8);
   bend([[x,r,z],[s*.31,r+.07,z],[s*.305,.46,-z*.68]],.023,'petrol');
  }
  bend([[s*.29,.42,-.32],[s*.29,.53,.23],[s*.29,.94,.48],[s*.29,1.02,.6]],.022,'brass');
  roller(p,s*.314,.333,0,.048,.038,'brass',10);
 }
 roller(p,0,1.02,.6,.033,.63,'walnut');
 pad(0,.45,-.015,.57,.114,.62,cloth);
 if(chair){
  pad(0,.734,.31,.58,.12,.58,cloth,-1.38);
  for(const s of [-1,1]){
   box(.295*s,.568,-.13,.034,.21,.04,'brass');
   pad(.295*s,.684,-.028,.082,.055,.47,'walnut');
   bend([[.26*s,.433,-.23],[.26*s,.29,-.398],[.26*s,.143,-.54]],.017,'nickel');
   box(.16*s,.14,-.56,.23,.026,.18,'petrol',.012);
   solid(new T.TorusGeometry(.19,.012,4,24).rotateY(pi/2).translate(.4*s,.287,.31),'nickel');
  }
 }else{
  pad(0,.66,.259,.536,.11,.51,'creamCloth',-1.23);
  box(0,.274,0,.48,.123,.37,'ticking',.037);
  for(const s of [-1,1])pad(s*.27,.555,-.02,.078,.194,.54,cloth);
  bend([[-.273,.55,-.15],[-.255,.642,-.225],[0,.649,-.248],[.255,.642,-.225],[.273,.55,-.15]],.026,'walnut');
  pad(0,.41,-.36,.471,.078,.23,cloth,.5);
  // The bonnet has a pale lining, a rolled lip and three seam ribs.
  const arc=(z,r)=>Array.from({length:13},(_,i)=>new V(r*Math.cos(i*pi/12),.75+r*Math.sin(i*pi/12),z));
  const rows=[arc(-.12,.323),arc(-.005,.344),arc(.19,.342),arc(.36,.28),arc(.432,.165),arc(.45,.01)];
  p.sweep(rows.map(row=>row.slice().reverse()),cloth);p.sweep(rows.map(row=>row.map(v=>new V(v.x*.98,.75+(v.y-.75)*.98,v.z))),'creamCloth');
  for(let i=0;i<4;i++)p.edge(rows[i],i?.006:.016,i?'braid':'brass');
  for(const s of [-1,1])bend([[s*.28,.561,.16],[s*.318,.747,-.12],[s*.338,.75,.16],[s*.26,.75,.363]],.014,'brass');
 }
}
function dock(p){
 const {box}=p;
 box(0,.04,0,2.4,.08,1.6,'walnut',.035);
 box(0,.083,0,2.35,.016,1.55,'brass');
 for(const x of [-.595,.595]){
  box(x,.097,0,1.139,.024,1.50,'deepTeal',.011);
  for(let i=-3;i<=3;i++)box(x+i*.14,.111,.02,.013,.005,1.25,'petrol');
  for(const s of [-1,1])box(x+s*.35,.131,.52,.15,.048,.096,'brass',.016);
 }
}
export function fitMobilityBays({roomIndex,bands,mat,stats}){
 const room=roomIndex.get('d02-launch-d-23');if(!room)return;
 const group=bands.get(Math.floor((room.y+40.7)/4));if(!group)return;
 const west=Math.min(...room.polygon.map(v=>v[0]));
 const p=kit('Ocean Liner');dock(p);
 // Instance the pair down the wall, leaving the central timber approach clear.
 const mounts=[26.5,30,41,44.5];
 function repeat(model,x,y,z){
  const mesh=new T.InstancedMesh(finishBucket(model.d),mat,mounts.length);
  mesh.name='Ship_mobility_'+z;mesh.userData.shipFixtureFinish=true;mesh.userData.noCollide=true;
  const m=new T.Matrix4().makeRotationY(-pi/2);
  mounts.forEach((v,i)=>mesh.setMatrixAt(i,m.setPosition(west+1.04+x,room.y+y,v+z)));
  group.add(mesh);stats.staticDraws++;
 }
 repeat(p,0,0,0);
 for(const s of [-1,1]){
  const model=kit('Ocean Liner');cart(model,s<0,s<0?'emerald':'claret');repeat(model,0,.109,s*.595);
 }
 stats.mobilityDocks=mounts.length;stats.rooms.add(room.id);
}

function tailor(p,key,cloth){
 const {box,tilt,bend,pad}=p;
 if(key==='cold_cabinet'){
  box(0,-.61,0,2.27,.14,.73,'graphite',.018);
  box(0,-.519,0,2.39,.065,.838,'oak',.012);
  box(0,.048,.344,2.36,1.105,.139,'walnut',.02);
  for(const x of [-1.16,0,1.16]){
   box(x,.053,-.046,.076,1.082,.755,'oak',.014);
   box(x,.048,-.427,.024,1.07,.009,'brass');
  }
  box(0,.63,0,2.42,.105,.874,'oak',.027);
  box(0,.586,0,2.424,.018,.876,'brass');
  for(const x of [-.58,.58]){
   box(x,-.39,-.03,1.074,.185,.79,cloth,.012);
   box(x,-.386,-.433,.254,.022,.035,'brass',.008);
   for(let j=0;j<3;j++)box(x,j*.29-.218,.42,1.065,.022,.021,'brass');
   box(x,.388,.42,1.06,.39,.035,'ticking');
   for(let i=0;i<7;i++)box(x-.42+i*.14,.38,.445,.117,.258,.032,['claret','braid','ochre',cloth,'sage','ocean','creamCloth'][i]);
  }
  roller(p,0,.494,-.165,.019,2.247,'brass');
 }else if(key==='cabinet_screen'){
  // Lapels, contrast shoulder straps, pocket and twin rows of brass buttons.
  bend([[0,.354,.28],[0,.426,.28],[.043,.478,.28],[0,.518,.28],[-.037,.482,.28]],.009,'brass');
  for(const s of [-1,1]){
   tilt(.12*s,.335,.28,.29,.041,.059,'oak',-.29*s);
   tilt(.284*s,.069,.269,.18,.49,.166,cloth,.22*s);
   tilt(.34*s,-.134,.269,.181,.033,.162,'braid',.22*s);
   tilt(.34*s,-.092,.269,.181,.013,.162,'brass',.22*s);
   tilt(.183*s,.317,.176,.162,.037,.035,'braid',-.33*s);
  }
  box(0,.07,.268,.45,.57,.194,cloth,.038);
  box(0,.346,.267,.196,.076,.159,'creamCloth',.016);
  for(const s of [-1,1]){
   tilt(s*.062,.237,.161,.053,.259,.039,'braid',-s*.385);
   for(let i=0;i<3;i++)p.oval(s*.044,.071-.086*i,.168,.012,.012,.008,'brass');
  }
  box(.139,.111,.168,.102,.055,.016,'braid');
  box(.139,.123,.157,.078,.009,.012,'brass');
 }else{
  for(let i=0;i<3;i++){
   const y=-.062+.062*i,x=i===1?.016:-.01;
   pad(x,y,0,.72,.069,.486,[cloth,'creamCloth',cloth][i]);
   for(const s of [-1,1])box(x+.211*s,y,-.235,.026,.038,.012,'braid');
  }
  pad(0,.098,.143,.25,.079,.125,'creamCloth');
  for(const s of [-1,1])tilt(.053*s,.136,.118,.113,.016,.101,cloth,.14*s);
 }
}
function candle(p,x,y,z,h,skin){
 p.lathe(x,y,z,[[.042,0],[.058,.01],[.058,h*.72],[.027,h*.86],[.027,h],[0,h]],skin,12);
 p.lathe(x,y+h,z,[[.03,0],[.03,.036],[0,.036]],'brass',12);
 p.lathe(x,y+.047,z,[[.059,0],[.059,.049]],'paper',12);
}
function blossom(p,x,y,z){
 const {lathe,bend,oval}=p;
 lathe(x,y,z,[[.081,0],[.12,.03],[.135,.183],[.07,.227],[.059,.271],[.035,.271],[.035,.205]],'deepTeal');
 for(const s of [-1,1]){
  const h=y+(s===1?.71:.583);
  bend([[x,y+.226,z],[x+.06*s,y+.468,z],[x+.238*s,h,z],[x+.32*s,h-.045,z]],.008,'juniper');
  for(let i=0;i<3;i++){
   const a=x+s*(.168+i*.077),b=h-(i===2?.044:.002);
   for(let j=0;j<5;j++)oval(a+.036*Math.cos(j*1.257),b+.036*Math.sin(j*1.257),z-.012,.033,.032,.019,'paper');
   oval(a,b,z-.03,.018,.017,.015,'ochre');
  }
  oval(x+.111*s,y+.309,z,.139,.035,.044,'emerald',.36*s);
 }
}
function wellnessPiece(p,key,w,d){
 const {box,pad,lathe}=p;
 if(key==='pool_base'){
  box(0,-.02,0,4.17,.156,4.17,'walnut',.022);
  box(0,.037,0,4.194,.02,4.194,'brass');
  // Low pair of integrated water-level rails.
  for(const x of [-1.39,-.73]){
   p.bend([[x,.184,1.97],[x,.571,1.953],[x,.624,1.81],[x,.539,1.6],[x,.09,1.44]],.033,'brass');
   lathe(x,.21,1.97,[[.081,0],[.081,.024],[.045,.04],[0,.04]],'walnut',12);
  }
 }else if(key==='pool_rim'){
  const along=w>d,len=along?w:d,n=Math.round(len/.3);
  function strip(x,y,z,a,b,c,k,r){box(along?x:z,y,along?z:x,along?a:c,b,along?c:a,k,r);}
  strip(0,-.008,0,len-.003,.183,.293,'deepTeal');
  for(let j=0;j<n;j++){
   const x=-len/2+(j+.5)*len/n;
   strip(x,.073,0,len/n-.005,.071,.299,'oak',.009);
   for(const s of [-1,1])strip(x,-.014,.147*s,len/n-.007,.083,.009,j%3?'emerald':'petrol');
  }
  for(const s of [-1,1])strip(0,.11,.101*s,len-.006,.005,.012,'brass');
 }else if(key==='lounger_frame'){
  for(const z of [-.795,.795]){
   box(0,-.117,z,.682,.208,.142,'walnut',.02);
   box(0,-.201,z,.694,.048,.15,'brass',.009);
  }
  box(0,.045,0,.793,.157,2.04,'walnut',.025);
  box(0,.097,0,.887,.021,2.203,'brass',.009);
  box(0,.142,0,.91,.071,2.244,'oak',.03);
 }else if(key==='lounger_cushion'){
  pad(0,0,0,.802,.16,2.095,'creamCloth');
  pad(0,.083,.551,.825,.047,.69,'sage');
  for(const i of [-1,1]){
   box(0,.109,.55+i*.239,.779,.007,.029,'braid');
   box(0,.109,.55+i*.19,.779,.006,.009,'creamCloth');
   box(i*.408,.009,.548,.03,.153,.634,'sage',.012);
  }
 }else if(key==='lounger_head'){
  pad(0,-.017,.011,.68,.181,.409,'down',-.09);
  for(const z of [.328,.478])roller(p,0,-.008,z,.079,.43,'creamCloth');
  roller(p,0,.113,.402,.076,.435,'ticking');
  for(const x of [-.15,.15])roller(p,x,.113,.402,.078,.026,'braid');
 }else if(key==='towel_rack'){
  box(0,.003,.24,1.46,2.13,.075,'deepTeal',.02);
  for(let i=-9;i<=9;i++)box(.072*i,0,.283,.048,2.114,.036,'walnut',.01);
  for(const y of [-1,.97])box(0,y,.301,1.409,.024,.012,'brass');
  for(const x of [-.71,.71])box(x,0,0,.069,2.15,.55,'oak',.013);
  for(const y of [-1.03,-.75,-.39,-.14,.11,.36,1.04])box(0,y,0,1.417,.053,.55,'oak',.012);
  for(const s of [-1,1])box(.669*s,0,-.257,.021,2.11,.022,'brass');
  for(let i=0;i<5;i++){
   candle(p,i*.19-.41,.388,0,.197+(i%3)*.061,i%2?'amber':'emerald');
   roller(p,i*.258-.52,-.602,0,.119,.241,'ticking');
  }
 }else{
  for(const x of [-.328,.328])pad(x,0,0,.606,.133,.403,'creamCloth');
 }
}

function gateau(p,x,y,z,tall){
 const r=tall?.153:.102,h=tall?.154:.063;
 p.lathe(x,y,z,[[.013,0],[r+.02,.009],[r+.031,.022],[r+.03,.028],[r,.023],[0,.023]],'paper',18);
 p.lathe(x,y+.023,z,[[r*.94,0],[r,h*.84],[r,h],[0,h]],tall?'walnut':'ochre',20);
 p.lathe(x,y+.023,z,[[r*1.003,h*.436],[r*1.003,h*.558]],'creamCloth',20);
 p.lathe(x,y+.023,z,[[r*1.02,h-.016],[r*1.02,h],[r*.85,h+.01],[0,h+.01]],'paper',20);
 for(let i=0;i<6;i++){
  const a=i*pi/3;
  p.oval(x+.64*r*Math.cos(a),y+h+.044,z+.64*r*Math.sin(a),.024,.022,.024,i%2?'claret':'red');
 }
}
function fruit(p,x,y,z){
 p.lathe(x,y,z,[[.092,0],[.106,.009],[.172,.104],[.168,.112],[.151,.11],[.105,.052],[0,.052]],'enamel',16);
 for(let i=0;i<6;i++){
  const a=i*pi*.4,r=i===5?0:.093;
  p.oval(x+r*Math.cos(a),y+(r?.118:.167),z+r*Math.sin(a),.055,.061,.055,['red','ochre','sage'][i%3]);
 }
 p.oval(x+.01,y+.234,z,.047,.012,.017,'emerald',.41);
}
function loaf(p,x,y,z){
 const g=new T.SphereGeometry(1,24,16),a=g.attributes.position;
 for(let i=0;i<a.count;i++){
  const u=a.getX(i),v=a.getY(i),t=a.getZ(i);
  a.setXYZ(i,.156*u,Math.max(.001,.067+.127*v),.245*t);
 }
 g.computeVertexNormals();p.solid(g.translate(x,y,z),'ochre');
 for(const t of [-.58,-.19,.19,.58]){
  const path=[];
  for(let i=-4;i<=4;i++){
   const u=i*.156,v=t+u*.213;
   path.push([x+.156*u,y+.063+.127*Math.sqrt(1-u*u-v*v),z+.245*v]);
  }
  p.bend(path,.014,'creamCloth');
 }
}
function counter(p,key,w,h,d,room){
 const {box,lathe}=p,spa=room==='spa',bake=room==='bake',accent=spa?'emerald':bake?'claret':'deepTeal';
 if(key==='counter_body'){
  box(0,-.375,0,w-.177,.125,.859,'walnut',.021);
  box(0,.056,0,w-.045,.756,.953,accent,.047);
  for(const s of [-1,1]){
   for(let i=0;i<w*9;i++)box((i+.5)/9-w/2,.059,.479*s,.089,.711,.027,spa?'oak':'walnut',.009);
   box(0,-.281,s*.495,w-.045,.03,.024,'brass');
   box(0,.392,s*.487,w-.045,.069,.026,accent);
  }
 }else if(key==='counter_front_strip'){
  box(0,0,.014,w-.023,.092,.029,'brass',.011);
  box(0,0,-.002,w-.068,.072,.012,accent);
 }else{
  box(0,-.026,0,w-.02,.037,d-.023,'brass',.012);
  box(0,.015,0,w,.063,d,'enamel',.029);
  if(spa){
   blossom(p,-1.407,.046,.064);
   box(1.222,.072,0,1.04,.051,.459,'walnut',.023);
   for(let i=0;i<4;i++)candle(p,.874+i*.228,.098,0,.164+i%2*.097,i%2?'amber':'emerald');
   box(.05,.067,0,.72,.038,.415,'deepTeal',.015);
   box(.05,.094,0,.685,.021,.39,'paper');
   box(.05,.106,0,.021,.005,.39,'braid');
  }else if(bake){
   for(const s of [-1,1]){
    const a=s*1.426;
    box(a,.075,0,2.58,.057,.927,'walnut',.018);
    box(a,.11,0,2.546,.018,.89,'brass');
    box(a,.122,0,2.51,.013,.864,'enamel');
    for(const x of [a-1.212,a+1.212]){
     p.bend([[x,.115,-.383],[x,.518,-.383],[x,.624,-.332],[x,.683,0],[x,.624,.332],[x,.518,.383],[x,.115,.383]],.019,'brass');
     for(const z of [-.378,.378])lathe(x,.128,z,[[.039,0],[.039,.028],[.02,.059]],'walnut',10);
    }
    roller(p,a,.683,0,.027,2.49,'brass');
    box(a,.378,.151,2.45,.046,.467,'oak',.016);
    for(let j=-2;j<=2;j++){
     const x=a+j*.461;
     if(s<0)loaf(p,x,.407,.141);else gateau(p,x,.402,.141,true);
     gateau(p,x,.126,-.228,false);
    }
   }
  }else{
   for(let j=-1;j<=1;j++){
    const x=1.83*j;
    box(x,.087,0,1.566,.083,.819,'oak',.028);
    for(const s of [-1,1])box(x+s*.672,.128,0,.018,.003,.771,'walnut');
    fruit(p,x+.35,.13,-.128);
    for(let k=0;k<3;k++)candle(p,x-.493+.19*k,.13,.18,.244-.049*k,k%2?'amber':'emerald');
    lathe(x-.49,.13,-.189,[[.068,0],[.085,.164],[.069,.17],[.052,.055],[0,.055]],'deepTeal',14);
    for(let k=-1;k<=1;k++){
     p.tilt(x-.49+k*.061,.377,-.189,.017,.265,.018,'oak',-.28*k);
     p.oval(x-.49+k*.099,.514,-.189,.031,.064,.012,'walnut',-.28*k);
    }
   }
  }
 }
}
function kitchen(p,key,w,h,d,bake){
 const {box,lathe}=p,finish=bake?'claret':'deepTeal';
 if(key==='kitchen_base'||key==='prep_bench'){
  const n=Math.round(w/.78),a=(w-.096)/n;
  box(0,-h/2+.06,0,w-.164,.12,d-.167,'graphite');
  box(0,.045,0,w-.041,h-.111,d-.091,finish,.016);
  for(let i=0;i<n;i++){
   const x=(i+.5-n/2)*a;
   for(const s of [-1,1]){
    box(x,-.057,s*(d/2-.049),a-.018,.443,.072,'oak',.019);
    box(x,.264,s*(d/2-.049),a-.018,.17,.072,'oak',.013);
    for(const y of [.064,.269])box(x,y,s*(d/2+.004),a*.413,.034,.046,'brass',.013);
   }
  }
  if(key==='prep_bench')box(0,h/2-.021,0,w,.059,d,'enamel',.017);
 }else if(key==='kitchen_worktop'){
  box(0,0,0,w,h,d,'stainless',.019);
  box(0,.013,-d/2,w-.04,.027,.012,'brass');
 }else if(key==='kitchen_hood'){
  box(0,-.084,0,1.03,.075,.819,'brass',.023);
  box(0,.011,0,.981,.148,.78,finish,.034);
  box(0,.434,0,.43,.753,.424,'stainless',.029);
  for(const y of [.119,.69])box(0,y,0,.455,.054,.446,'brass',.009);
  for(let i=-5;i<=5;i++)box(.079*i,-.124,0,.047,.019,.673,'graphite');
 }else if(key==='hob'){
  box(0,0,0,w,h,d,'blackglass',.014);
  lathe(0,.017,0,[[.126,0],[.177,.02],[.184,.156],[.173,.163],[0,.164]],'clay');
  lathe(0,.177,0,[[.19,0],[.19,.021],[.112,.048],[0,.048]],'stainless');
  lathe(0,.225,0,[[.03,0],[.041,.033],[0,.033]],'walnut',12);
  for(const s of [-1,1])box(s*.209,.142,0,.096,.035,.086,'brass',.011);
 }else if(key==='oven'){
  box(0,.481,0,w,.98,d,finish,.031);
  box(0,.759,-.399,.962,.237,.038,'brass',.012);
  for(let i=-2;i<=2;i++)p.solid(new T.CylinderGeometry(.056,.056,.061,12).rotateX(pi/2).translate(.181*i,.758,-.431),'graphite');
  for(let i=-5;i<=5;i++)box(.079*i,.69,.402,.035,.363,.018,'graphite');
 }else if(key==='oven_display'){
  box(0,.065,0,.97,.647,.064,'stainless',.024);
  box(0,.055,-.036,.862,.541,.039,'blackglass',.015);
  for(let j=-1;j<=1;j++)box(0,.056+j*.119,-.058,.693,.012,.008,'walnut');
  roller(p,0,.379,-.099,.028,.876,'brass');
  for(const x of [-.386,.386])box(x,.374,-.059,.041,.045,.092,'brass');
 }else if(key==='bread_loaf'){
  if(bake)loaf(p,0,-.09,0);else fruit(p,0,-.09,0);
 }else{
  box(0,-.009,0,w,.059,d,bake?'walnut':'oak',.016);
  box(0,.024,0,w-.067,.03,d-.042,'paper');
  for(const s of [-1,1])box(0,.018,s*.289,w-.018,.05,.021,'brass');
  if(key==='pastry_tray')for(let i=-1;i<=1;i++)gateau(p,i*.512,.04,0,true);
 }
}
export function publicModel(recipe,[w,h,d],look){
 const [room,key]=recipe.split('/'),p=kit(look);
 let offset=0;
 if(room==='park'){
  if(key==='pallet'){dock(p);offset=-.10;}
  else if(key==='supply_crate'){cart(p,false,'ocean');offset=-.531;}
  else for(const s of [-1,1])p.box(s*.664,.001,0,1.234,.014,.045,'brass');
 }else if(linen.has(key)&&room!=='spa')tailor(p,key,({blue:'flightBlue',port:'claret',green:'deepTeal'})[room]);
 else if(counters.includes(key))counter(p,key,w,h,d,room);
 else if(room==='spa')wellnessPiece(p,key,w,d);
 else kitchen(p,key,w,h,d,room==='bake');
 return finishBucket(p.d).translate(0,offset,0);
}
