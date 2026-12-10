import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {artSheet,artwork,fixtures} from './ship-workroom-prints.js';

export const provisions=new Set(['freezer','harvest']);
export const cabinetParts=new Set(['cold_cabinet','cabinet_handle','cabinet_screen']);
const sections={
 freezer:[['Cold stores','Chilled drinks','04'],['Cold stores','Preserves','03'],['Cold stores','Dairy','02']],
 harvest:[['Harvest','Orchard fruit','04'],['Harvest','Citrus fruit','06'],['Harvest','Fresh greens','03']]
};
function fruit(p,x,y,seed){
 const {box,solid}=p,shade=['red','amber','cropOuter'][seed%3];
 box(x,y+.045,.007,.803,.09,.48,'walnut',.012);
 for(const sign of [-1,1]){
  box(x,y+.113,sign*.235,.821,.043,.024,'oak',.004);
  box(x+sign*.395,y+.088,0,.034,.171,.486,'oak',.008);
 }
 for(let j=0;j<2;j++)for(let i=-2;i<=2;i++){
  const dx=x+i*.147+j*.023,dz=.094-j*.217,up=y+.135+.014*Math.sin(23*i+19*j+seed);
  const green=shade==='cropOuter';
  if(green){
   for(const s of [-1,1])solid(new T.SphereGeometry(.079,6,4).scale(.67,1.46,.88)
    .rotateZ(-s*.37).translate(dx+.022*s,up+.023,dz),s>0?'cropOuter':'cropHeart');
  }else{
   solid(new T.SphereGeometry(.071,9,5).scale(1,.91,1).translate(dx,up,dz),shade);
   if(!j||i%2)solid(new T.SphereGeometry(.039,6,3).scale(.91,.238,.51).rotateZ(i*.3).translate(dx+.019,up+.066,dz),'sprig');
  }
 }
 box(x,y+.072,-.252,.228,.078,.01,'manifest');
}
function chilled({box,roll},x,y,seed){
 const milk=seed%3===2,jar=seed%3===1;
 box(x,y+.014,0,.81,.028,.469,'aluminium',.007);
 const k=milk?'paper':jar?'chestnutCap':'cobalt';
 for(let i=-2;i<=2;i++){
  const a=x+i*.152,h=jar?.14:.187,r=jar?.069:.061;
  roll(a,y+.028+h/2,-.085,r,h,k,'y',r,10);
  if(!jar)roll(a,y+.24,-.085,r,.054,k,'y',.03,10);
  roll(a,y+(jar?.173:.269),-.085,jar?.069:.033,.021,jar?'brass':'enamel','y',jar?.069:.033,10);
  roll(a,y+.103,-.085,r+.002,.071,milk?'cobalt':jar?'tape':'paper','y',r+.002,10);
 }
 box(x,y+.049,-.221,.8,.039,.028,'nickel');
}
function casework(p,crop,n){
 const {box}=p,trim=crop?'oak':'stainless',shell=crop?'petrol':'flightBlue';
 box(0,-.999,0,2.306,.155,.645,'graphite',.017);
 box(0,-.847,0,2.383,.18,.694,shell,.017);
 box(0,-.836,-.349,2.22,.125,.021,'vents',.008);
 box(0,.942,0,2.39,.269,.702,shell,.019);
 box(0,0,.307,2.28,1.674,.077,'perforated');
 box(0,.077,.35,2.242,1.459,.022,shell,.012);
 box(0,.024,-.002,.358,1.58,.692,shell,.008);
 for(const s of [-1,1]){
  box(1.149*s,0,0,.093,1.656,.693,shell,.011);
  box(1.151*s,0,-.349,.034,1.62,.012,trim);
  box(.211*s,0,-.307,.045,1.618,.062,trim,.006);
  box(1.089*s,0,-.226,.022,1.596,.031,'opal');
  box(s*1.193,.053,0,.015,1.483,.526,trim,.004);
  for(let j=0;j<4;j++){
   const x=s*.657,y=-.723+.38*j;
   box(x,y,0,.922,.034,.623,trim,.006);
   box(x,y,-.313,.791,.026,.012,shell);
   box(x,y+.343,-.192,.819,.019,.053,'opal');
   if(crop)fruit(p,x,y+.017,(j+n+(s<0?0:1))%3);
   else chilled(p,x,y+.017,(j+n+(s<0?0:2))%3);
  }
 }
 for(const y of [-.716,.81])box(0,y,.35,2.113,.048,.034,trim,.005);
}
export function provisionModel(key,part,look){
 const p=kit(look),{box,roll}=p;
 if(part==='cabinet_handle'){
  roll(0,0,-.044,.017,.414,'brass');
  for(const y of [-.18,.18])roll(0,y,-.009,.018,.085,'aluminium','z');
 }else if(part==='cabinet_screen'){
  box(0,0,0,.324,.268,.047,'graphite',.015);
  box(0,0,-.024,.293,.224,.008,'blackglass');
 }else casework(p,key==='harvest',Number(part));
 return finishBucket(p.d);
}
export function provisionPrints(ctx){
 const rows=fixtures(ctx,new Set(['P4_cold_cabinet']),key=>provisions.has(key));
 if(!rows.length)return;
 const page=artSheet(ctx,'Ship_provision_ledger',1536,1024);if(!page)return;
 const ink='#102d35',cream='#fff0ce',tag='#abe2cf',tiles={};
 for(const [key,group] of Object.entries(sections)){
  tiles[key]=group.map(([title,subtitle,temp],n)=>{
   const x=n*512,y=key==='harvest'?512:0;
   const strip=page.print(x,y,512,71,(g,w,h)=>{
    const {word,rect}=artwork(g);rect(0,0,w,h,ink);
    word(title,19,47,cream,33,'serif','600');word(subtitle.toUpperCase(),490,44,tag,21,'mono','600','right');
   });
   const gauge=page.print(x,y+75,217,167,(g,w,h)=>{
    const {word,rect}=artwork(g);rect(0,0,w,h,ink);word('COOLING',25,44,tag,21,'mono');
    word(temp+'°',21,136,cream,98,'sans');word('C',176,135,tag,29,'mono');
   });
   const plate=page.print(x,y+247,512,255,(g,w,h)=>{
    const {word,rect,oval,path}=artwork(g);rect(0,0,w,h,ink);
    word(title.toUpperCase(),28,46,tag,19,'mono');word(subtitle,26,107,cream,36,'serif','600','left',292);
    rect(28,137,261,2,tag);word('LEO     /     0'+(n+1),28,195,cream,23,'mono');
    oval(400,126,83,83,tag,3);
    for(let i=0;i<6;i++){
     g.save();g.translate(400,126);g.rotate(i*Math.PI/3);
     path([[0,0],[0,-62]],cream,4);path([[-15,-45],[0,-31],[15,-45]],cream,4);g.restore();
    }
   });return {strip,gauge,plate};
  });
 }
 for(const row of rows){
  const {strip,gauge,plate}=tiles[row.key][row.n%3];
  page.face(row,[0,.943,-.356],1.749,.221,strip);
  page.face(row,[0,.44,-.399],.286,.211,gauge);
  page.face(row,[0,.168,.367],1.877,.936,plate,1);
 }
 page.finish();
}
