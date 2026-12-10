import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';

const washing={'d03-launch-d-07':'citrus','d03-launch-d-18':'greens','d03-launch-d-28':'root'};
const labs={'d03-launch-d-06':'growth','d03-launch-d-14':'quality','d03-launch-d-17':'flora','d03-launch-d-27':'orchard'};
const colors={citrus:'amber',greens:'juniper',root:'red',growth:'deepTeal',quality:'red',flora:'juniper',orchard:'ochre'};
export const harvestPart=n=>n==='P4_tool';
export function harvestRecipe(id,n){
 const wash=washing[id],lab=labs[id];
 if(wash&&n==='P4_tool_panel')return wash;
 if(wash&&n==='P4_tool')return 'head';
 if(lab&&n==='P4_desk_top')return lab;
 if(lab&&n==='P4_console_screen')return 'display'+lab;
}
const pi=Math.PI,V=T.Vector3,sides=[-1,1];
function fruit(p,x,y,z,r,k,j){
 const {solid,link}=p,red=k==='root';
 const skin=red?(j%3===1?'red':'claret'):j%4===3?'ochre':'amber';
 solid(new T.SphereGeometry(1,8,5).scale(r,r*(red?1.08:.938),r).translate(x,y,z),skin);
 if(j%2)return;
 link([x,y+r*.8,z],[x+r*.238,y+r*1.266,z],r*.088,'walnut',5);
 leaf(p,x,y+r,z,j*2.7,.036,r*1.13,r*.43,'petrol');
}
function leaf(p,x,y,z,a,h,d,w,skin){
 const rows=[];
 for(const t of [0,.31,.71,1]){
  const u=t*d,v=t*h+Math.sin(pi*t)*.29*d,b=w*(.015+Math.sin(pi*t)**.75);
  rows.push([-1,0,1].map(s=>new V(x+Math.sin(a)*u+Math.cos(a)*s*b,y+v-Math.abs(s)*b*.344,z+Math.cos(a)*u-Math.sin(a)*s*b)));
 }
 p.sweep(rows,skin);p.sweep(rows.slice().reverse(),skin);
}
function herbage(p,x,y,z,r,phase,n=9){
 for(let i=0;i<n;i++){
  const k=(i+.6)/n;
  leaf(p,x,y,z,i*2.4+phase,r*(.39+k*.938),r*(1.05-.83*k),r*.336,i%3?'cropOuter':'cropHeart');
 }
}
function basket(p,x,y,z,k){
 const {box,link}=p,color=colors[k];
 box(x,y+.015,z,.657,.03,.562,'graphite',.013);
 for(const s of sides){
  for(const t of sides)box(x+s*.31,y+.115,z+t*.263,.034,.206,.037,color);
  for(let i=0;i<3;i++){
   const v=y+.055+i*.068;
   box(x,v,z+s*.261,.651,.05,.023,i===2?color:'oak',.005);
   box(x+s*.309,v,z,.022,.05,.513,i===2?color:'oak',.005);
  }
  box(x,y+.119,z+s*.277,.214,.108,.015,'manifest');
  link([x+s*.31,y+.205,z-.096],[x+s*.31,y+.205,z+.096],.021,'aluminium');
 }
 if(k==='greens'){
  for(let i=0;i<3;i++)for(const s of sides)herbage(p,x+(i-1)*.173,y+.076,z+s*.112,.188+i*.012,i+s*.5);
 }else{
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
   const t=i*3+j;
   fruit(p,x+(i-1.5)*.145,y+.119+.018*Math.sin(i*2+j),z+(j-1)*.144,.081,k,t);
   if(i<3&&j<2)fruit(p,x+(i-1)*.144,y+.231,z+(j-.5)*.143,.083,k,t+1);
  }
 }
}
function wash(p,k){
 const {box,roll,edge}=p,trim=colors[k],y=-.74;
 // Replace the workshop board with a supported splashback and a cantilevered
 // canopy. Each separate native tool now supplies one washing head.
 for(const s of sides){
  box(s*1.077,-.086,.003,.068,1.314,.092,'stainless',.014);
  box(s*1.077,-.706,-.051,.112,.065,.229,'graphite',.016);
  box(s*1.077,.521,-.155,.053,.073,.372,'graphite',.01);
 }
 box(0,-.36,.014,2.11,.716,.056,'enamel',.024);
 box(0,-.16,-.018,2.101,.054,.019,trim);
 for(let i=-2;i<=2;i++)box(i*.392,-.387,-.017,.014,.276,.01,'aluminium');
 box(0,.51,-.239,2.334,.123,.592,'stainless',.034);
 box(0,.496,-.531,2.233,.076,.026,trim,.011);
 box(0,.445,-.333,2.112,.014,.273,'opal');
 box(0,.279,-.017,2.134,.128,.098,'graphite',.02);
 for(const x of [-.7,0,.7])box(x,.28,-.073,.273,.086,.014,'manifest');
 // Rectangular sink has a lowered inner bed, rolled lip and a removable drainboard.
 const x=-.053,z=-.458;
 box(x,y+.048,z,.913,.094,.703,'aluminium',.029);
 box(x,y+.098,z,.808,.012,.63,'blackglass');
 for(const s of sides){
  box(x+s*.445,y+.133,z,.048,.178,.724,'nickel',.017);
  box(x,y+.133,z+s*.335,.878,.178,.057,'nickel',.018);
  box(x+s*.443,y+.218,z,.066,.026,.738,'stainless',.012);
  box(x,y+.218,z+s*.334,.853,.026,.067,'stainless',.011);
 }
 for(let i=0;i<7;i++)box(-.399+i*.112,y+.112,z,.039,.012,.57,'cobalt');
 // Flexible swan neck and knurled tap handles.
 edge([new V(x,y,-.071),new V(x,y+.53,-.071),new V(x,y+.697,-.225),new V(x,y+.643,-.437)],.026,'stainless');
 roll(x,y+.606,-.437,.039,.085,'graphite');
 for(const s of sides){
  roll(x+s*.177,y+.295,-.079,.034,.161,'stainless');
  roll(x+s*.177,y+.375,-.079,.052,.063,s>0?'red':'cobalt','y',.051,8);
 }
 basket(p,.796,y+.003,z,k);
 box(-.839,y+.034,z,.532,.064,.656,'deepTeal',.017);
 for(let i=0;i<9;i++)box(-.839,y+.069,z+(i-4)*.071,.48,.017,.032,'stainless');
 if(k==='greens')herbage(p,-.809,y+.078,z,.197,.5,12);
 else for(let i=0;i<3;i++)fruit(p,-.829+Math.sin(i*2)*.102,y+.159,z+(i-1)*.132,.088,k,i);
}
function head(p){
 const {box,roll,link}=p;
 // The native hooks are 20 mm below the rack centre, 70 mm toward the aisle.
 box(0,.405,-.173,.084,.137,.079,'flightBlue',.014);
 roll(0,.341,-.173,.102,.053,'aluminium','y',.078,12);
 roll(0,.309,-.173,.076,.018,'perforated','y',.076,12);
 for(const s of sides){
  link([s*.036,.369,-.173],[s*.111,.458,-.218],.013,'stainless');
  box(s*.134,.13,.003,.024,.252,.023,'graphite');
  box(s*.134,.017,-.019,.044,.109,.049,'amber',.012);
 }
}
function optic(p,x,z,y){
 const {box,roll,link,edge}=p;
 box(x,y+.041,z,.432,.083,.439,'flightBlue',.033);
 box(x,y+.072,z-.061,.36,.024,.263,'stainless',.01);
 roll(x,y+.091,z-.056,.09,.014,'opal');
 edge([new V(x,y+.068,z+.135),new V(x,y+.375,z+.18),new V(x,y+.518,z+.127),new V(x,y+.55,z-.048)],.052,'enamel');
 box(x,y+.23,z-.046,.336,.039,.218,'graphite',.012);
 box(x,y+.254,z-.053,.212,.009,.116,'stainless');
 roll(x,y+.264,z-.055,.038,.012,'cropOuter','y',.038,9);
 roll(x,y+.339,z+.17,.069,.219,'graphite','x');
 for(const s of sides){
  roll(x+s*.12,y+.339,z+.17,.041,.052,'aluminium','x');
  link([x,y+.452,z-.046],[x+.061*s,y+.364,z-.046],.026,'stainless');
  link([x,y+.599,z-.065],[x+.055*s,y+.744,z-.16],.034,'flightBlue');
  link([x+.051*s,y+.725,z-.147],[x+.067*s,y+.771,z-.172],.048,'graphite');
 }
 roll(x,y+.47,z-.046,.079,.059,'nickel');
 roll(x,y+.537,z-.046,.072,.101,'enamel');
 box(x,y+.598,z-.062,.169,.068,.165,'flightBlue',.028);
 roll(x,y+.349,z-.046,.022,.157,'graphite');
}
function specimen(p,x,y,z,type){
 const {box,roll,link,lathe}=p;
 roll(x,y+.026,z,.198,.052,'graphite');
 lathe(x,y+.053,z,[[0,0],[.147,0],[.172,.124],[.178,.146],[.167,.16],[.154,.143],[0,.143]],'enamel',16);
 roll(x,y+.194,z,.149,.013,'walnut');
 roll(x,y+.141,z,.174,.024,colors[type]);
 if(type==='flora'){
  for(let i=0;i<5;i++){
   const a=i*2.4,h=.526+.173*Math.sin(i*1.73);
   const u=x+.152*Math.sin(a),v=z+.152*Math.cos(a);
   link([x,y+.197,z],[u,y+h,v],.008,'juniper',5);
   leaf(p,(x+u)/2,y+.098+h/2,(z+v)/2,a,.081,.121,.044,'cropOuter');
   for(let j=0;j<7;j++)leaf(p,u,y+h,v,j*.897,.031,.066,.026,i%2?'paper':'ochre');
   roll(u,y+h+.022,v,.025,.027,'amber','y',.02,8);
  }
  herbage(p,x,y+.194,z,.163,1.3,8);
 }else if(type==='orchard'){
  link([x,y+.19,z],[x+.027,y+.714,z],.012,'walnut');
  for(let i=0;i<6;i++){
   const a=i*2.4,v=y+.304+.059*i,b=x+.126*Math.sin(a),c=z+.126*Math.cos(a);
   link([x+.013,v,z],[b,v+.077,c],.008,'juniper');
   leaf(p,b,v+.077,c,a,.08,.092,.059,'cropOuter');
   leaf(p,b,v+.077,c,a+2,.108,.071,.044,'cropHeart');
   if(i!==5)fruit(p,b,v+.03,c,.047,'root',i*2+1);
  }
 }else herbage(p,x,y+.198,z,.311,1.7,16);
}
function desk(p,k){
 const {box,roll,link}=p,trim=colors[k],y=.045;
 box(0,-.02,0,2.393,.048,.843,'graphite',.017);
 box(0,.01,0,2.398,.019,.847,trim,.008);
 box(0,.032,0,2.394,.026,.842,'enamel',.012);
 for(const z of [-.318,.318])box(1.05,-.387,z,.063,.692,.063,'flightBlue',.009);
 for(const h of [-.757,-.066])box(1.05,h,0,.078,.046,.757,'stainless',.009);
 box(.217,-.124,.321,1.705,.13,.052,'flightBlue',.018);
 box(0,y+.016,-.154,.579,.032,.203,'graphite',.011);
 for(let j=0;j<4;j++)for(let i=0;i<10;i++)box((i-4.5)*.053,y+.035,-.152+(j-1.5)*.042,.046,.008,.033,'nickel');
 box(.396,y+.015,-.175,.125,.031,.156,'stainless',.014);
 box(0,y+.021,.26,.312,.042,.181,'graphite',.014);
 box(0,y+.142,.26,.083,.204,.058,'stainless',.013);
 // Individual stations keep an uninterrupted writing edge along the front.
 if(k==='quality'){
  box(-.819,y+.123,.049,.532,.245,.464,'enamel',.029);
  box(-.819,y+.132,-.191,.484,.142,.018,'spectrum');
  roll(-.819,y+.271,.049,.218,.069,'stainless');
  roll(-.819,y+.309,.049,.203,.014,'perforated');
  for(let i=0;i<3;i++)fruit(p,-.819+.087*Math.cos(2.094*i),y+.388,.049+.087*Math.sin(2.094*i),.074,'citrus',i);
  optic(p,.833,.013,y);
 }else{
  specimen(p,-.823,y,.024,k);
  for(const s of sides)box(-.823+s*.268,y+.44,.226,.026,.876,.035,'nickel');
  box(-.823,y+.874,.014,.609,.083,.496,trim,.021);
  box(-.823,y+.827,.014,.535,.014,.408,'opal');
  box(-.823,y+.853,-.236,.232,.056,.012,'manifest');
  if(k==='growth')optic(p,.845,.017,y);
  else{
   box(.843,y+.063,.047,.54,.126,.471,'flightBlue',.022);
   for(const s of sides){
    box(.843+s*.224,y+.229,.216,.033,.341,.042,'nickel');
    for(let i=0;i<4;i++){
     const x=.843+(i-1.5)*.112,z=.043+.106*s,r=.042,t=.171+i*.032;
     roll(x,y+.118+t/2,z,r,t,i%2?'stainless':'enamel','y',r,10);
     roll(x,y+t+.122,z,r+.004,.041,i%2?trim:'amber','y',r+.004,10);
     roll(x,y+.185,z,r+.001,.039,i%2?'cobalt':'ochre','y',r+.001,10);
    }
   }
   box(.843,y+.403,.215,.532,.059,.059,trim,.014);
   box(.843,y+.064,-.192,.307,.083,.016,'manifest');
  }
 }
 for(const s of sides){
  const x=.529*s;
  link([x,y,.372],[x,y+.629,.372],.016,'stainless');
  box(x,y+.61,.241,.056,.045,.286,trim,.011);
 }
 box(0,y+.608,.101,1.126,.053,.085,'flightBlue',.012);
 box(0,y+.581,.099,1.021,.012,.056,'opal');
}
export function harvestModel(key,size,look){
 const p=kit(look),{box}=p;
 if(key==='head')head(p);
 else if(key.startsWith('display')){
  const k=key.slice(7);
  box(0,0,0,1,.478,.07,'graphite',.024);
  box(0,.014,-.037,.947,.394,.012,{growth:'spectrum',quality:'spectrum',flora:'airControl',orchard:'schedule'}[k]);
  box(0,-.215,-.036,.753,.014,.009,colors[k]);
  box(0,.017,.035,.877,.322,.026,'stainless',.012);
  box(0,.028,.051,.719,.168,.012,'vents');
 }else if(Object.values(labs).includes(key))desk(p,key);
 else wash(p,key);
 return finishBucket(p.d);
}
