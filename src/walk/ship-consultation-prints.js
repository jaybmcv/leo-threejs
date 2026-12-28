import {artSheet,artwork,fixtures} from './ship-workroom-prints.js';
import {calm,consult,stores} from './ship-consultation-rooms.js';

const themes={
 heart:['The heart','Cardiac study','#ea896a'],ear:['The outer ear','Hearing study','#f6bd7d'],
 eye:['The eye','Vision study','#75c1bf'],rounds:['Daily rounds','Care team','#8acdb9'],
 handover:['Shift chart','Care team','#bfc1f2'],inventory:['Parts registry','Inventory','#f0b863'],
 ledger:['Stores index','Records','#deac7c'],weigh:['Parcel balance','Measures','#92ccac']
};
const landscapes={
 tide:[['#658896','#ecd4a9','#789799','#52767a','#2a5058','#112f39'],['#6a7792','#ffb486','#ab8175','#736677','#424556','#222d40'],['#5a727b','#e1e6cb','#8caaa2','#457478','#29484b','#102e3b']],
 hills:[['#a2baa1','#f2dcae','#9f9e68','#6e8056','#405a42','#16352d'],['#8c8798','#efc597','#ad9075','#8c695e','#524749','#2a2f38'],['#567379','#c8d5b9','#6c9490','#517872','#2a4c4d','#133338']],
 meadow:[['#cd866e','#f6d89e','#be985f','#aa6945','#833f3c','#4a3038'],['#a0868e','#f0dcc5','#bab580','#778b66','#576351','#243d38'],['#62546b','#ebaf8d','#b17167','#7c5054','#532f45','#292539']]
};
function picture(g,key,n){
 const {oval,path,rect}=artwork(g),c=landscapes[key][n],sea=key==='tide';
 let seed=n*641+457;function rnd(){seed=seed*16807%2147483647;return seed/2147483647;}
 const grad=g.createLinearGradient(0,0,0,307);grad.addColorStop(0,c[0]);grad.addColorStop(.9,c[1]);
 rect(0,0,1024,512,grad);const sunX=[701,309,565][n];
 oval(sunX,156,55+15*n,55+15*n,'#fff2c4');
 for(let j=0;j<14;j++){
  const x=rnd()*1040,y=30+rnd()*155;
  oval(x,y,28+93*rnd(),.9+rnd()*5,'#fff5d938');
 }
 for(let j=0;j<4;j++){
  const rim=[],k=c[2+j];
  for(let i=0;i<=128;i++){
   const x=i*8,u=x*.007+j*2.1+n*1.1;
   let y=199+57*j+46*Math.sin(u)+22*Math.sin(u*.71+3)+7*Math.sin(4*u+1)+3*rnd();
   if(sea)y+=Math.sin(Math.PI*i/128)*135;
   rim.push([x,y]);
   if(key==='hills'&&j>=1&&rnd()<.46){
    const h=(14+j*6)*rnd()+j*4;
    path([[x-h*.29,y+7],[x,y-h],[x+h*.29,y+7]],k,0,true);
   }
  }
  path([...rim,[1024,520],[0,520]],k,0,true);
  if(sea&&j===0){
   rect(0,263,1024,256,c[3]);
   for(let h=0;h<410;h++){
    const x=rnd()*1050,y=268+240*rnd();
    rect(x,y,4+42*rnd(),1+2*rnd(),Math.abs(x-sunX)<(25+rnd()*106)?'#ffe09c9c':'#d3edde44');
   }
  }
 }
 if(sea){
  for(let i=0;i<3;i++){
   const x=493+88*i-65*n,y=323+33*i;
   path([[x-24,y],[x+23,y],[x+11,y+8],[x-19,y+8]],c[5],0,true);
   path([[x-17,y-4],[x-1,y-48],[x-1,y-4]],'#ffe9b6',0,true);
   path([[x+2,y-4],[x+2,y-40],[x+16,y-8]],'#e09b63',0,true);
  }
 }else if(key==='meadow'){
  for(let i=0;i<145;i++){
   const x=rnd()*1024,y=353+128*rnd(),h=42+122*rnd(),w=15+rnd()*41;
   path([[x,520],[x-w,y+h*.45,x-w,y]],c[2+i%4],2);
   oval(x-w,y,3+4*rnd(),5+10*rnd(),i%4===0?'#ffcc7a':c[2+i%4],0,-.39);
  }
 }else{
  for(let j=0;j<27;j++){
   const x=j%2?rnd()*201:1024-rnd()*190,y=272+rnd()*171,w=16+rnd()*38;
   for(let h=0;h<5;h++)path([[x,y+h*27],[x-w*(.6+h*.15),y+h*27+75],[x+w*(.6+h*.15),y+h*27+75]],c[5],0,true);
  }
 }
 for(let j=0;j<5;j++){
  const x=481+32*j+94*n,y=78+14*Math.sin(j);
  path([[x-12,y],[x-5,y-1,x,y+6],[x+4,y-2,x+12,y-4]],c[5],2.4);
 }
 for(let j=0;j<6000;j++)rect(rnd()*1024,rnd()*512,1.1,1.1,j%2?'#f7f5d91c':'#0e344d1a');
}
export function consultationPanel(g,key,{largeList=false}={}){
 const [label,type,accent]=themes[key],{rect,path,oval,word,outline}=artwork(g);
 const soft='#8db4b2',dark=stores(key)?'#162635':'#132c31',chalk='#f5e9c9';
 rect(0,0,768,408,dark);
 for(let j=0;j<21;j++)rect(315+j*21,63,1,310,'#29414a');
 for(let j=0;j<16;j++)rect(315,64+j*20,420,1,'#29414a');
 word(type.toUpperCase(),31,51,accent,19,'mono');
 word(label,29,116,chalk,37,'serif','normal','left',275);
 rect(30,140,61,4,accent);
 const lines={heart:['Aorta','Ventricle','Atrium'],eye:['Iris','Pupil','Sclera'],ear:['Helix','Concha','Lobule'],
 rounds:['North','Centre','South'],handover:['Day','Evening','Night'],ledger:['Incoming','In storage','Outgoing'],
 weigh:['Parcel','Balance','Record'],inventory:['Sleeves','Carriers','Housings']}[key];
 lines.forEach((s,j)=>{
  // On a hand-held screen keep whole lines on either side of
  // the centre join, and use the whole width of the list.
  const y=largeList?197+67*j:219+48*j;
  word('0'+(j+1),34,y-1,accent,largeList?27:20,'mono');
  word(s,88,y,chalk,largeList?38:24,'sans',largeList?'600':'normal','left',largeList?205:2000);
 });
 rect(32,358,246,2,soft);g.lineJoin='round';g.lineCap='round';
 g.save();g.translate(525,216);
 if(key==='eye'){
  path([[-189,0],[-85,-117,69,-131,188,0],[80,112,-79,119,-189,0]],chalk,5);
  for(const r of [66,81,102,132])oval(0,0,r,r,r>81?'#628988':accent,r>81?1:4);
  oval(0,0,34,34,'#0c191e');oval(-15,-15,9,9,chalk);
  for(let i=0;i<56;i++){g.rotate(Math.PI/28);rect(-1,37,2,16+7*Math.sin(i*11),accent);}
 }else if(key==='heart'){
  path([[17,128],[-182,33,-122,-114,-21,-84],[85,-130,145,-12,49,117],[41,126,30,132,17,128]],accent,6);
  path([[-64,-64],[-81,-147,59,-170,45,-69],[29,-22,55,2,37,63]],chalk,15);
  path([[-72,-109],[-42,-51,-28,-22],[-63,25,8,92,41,117]],accent,7);
  path([[-56,-68],[-112,-111],[-145,-101]],soft,11);
  path([[-20,-30],[22,-40,49,-9,72,-26],[113,-65,142,-62]],soft,12);
 }else if(key==='ear'){
  path([[22,119],[90,46,123,-119,22,-139],[-63,-151,-117,-54,-64,31],[-27,82,-40,125],[-15,148,22,119]],chalk,7);
  path([[21,62],[77,-16,77,-113,4,-112],[-59,-114,-78,-33,-47,-18],[-15,-13,-19,-55,9,-49],[50,-30,-19,27,21,62]],accent,7);
  oval(-7,22,32,23,soft,5);
 }else if(stores(key)){
  for(let j=-1;j<2;j++){
   const x=j*118;outline(x-45,-60,90,120,accent,4);rect(x-43,-44,86,11,soft);
   rect(x-23,-1,46,23,accent);rect(x-38,72,76,5,chalk);
   for(let b=0;b<8;b++)rect(x-33+b*9,109,b%3+1,20,soft);
  }
 }else{
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){
   const x=-184+i*76,y=-112+j*60;rect(x,y,64,49,(i+j*3)%4===0?accent:'#345760');
   word(String(1+j*5+i).padStart(2,'0'),x+11,y+30,(i+j*3)%4===0?dark:chalk,20,'mono');
  }
 }
 g.restore();
}
export function consultationCaption(g,k){
 const [title,area,col]=themes[k];
 const {rect,word,outline,oval}=artwork(g);
 rect(0,0,768,208,'#17323b');outline(11,11,746,186,col,1.8);
 oval(106,104,65,65,col,2);oval(106,104,56,56,col,1);
 word(stores(k)?'01':'05',106,124,col,53,'serif','normal','center');
 word(area.toUpperCase(),218,76,col,25,'mono');
 word(title,215,146,'#efe4c7',53,'serif','normal');
}

export function consultationPrints(ctx){
 const rows=fixtures(ctx,new Set(['P4_desk_top']),key=>consult[key]);if(!rows.length)return;
 const sheet=artSheet(ctx,'Ship_consultation_collection',3072,2944);if(!sheet)return;
 const screens={},captions={};let index=0;
 for(const k of Object.keys(landscapes)){
  screens[k]=[0,1,2].map(j=>sheet.print(1024*j,index*512,1024,512,g=>picture(g,k,j)));index++;
 }
 index=0;
 for(const k of Object.keys(themes)){
  screens[k]=sheet.print(768*(index%4),1540+416*(index>>2),768,408,g=>consultationPanel(g,k));
  captions[k]=sheet.print(768*(index%4),2384+240*(index>>2),768,208,g=>consultationCaption(g,k));index++;
 }
 const totals={};
 for(const q of rows){
  const {key:k,n}=q,panel=screens[k];
  if(calm(k)){
   sheet.face(q,[-.389,.444,.143],1.025,.541,panel[n%3]);
   sheet.face(q,[0,.493,.456],2.022,.953,panel[(n+1)%3],1);
  }else{
   sheet.face(q,[-.389,.444,.143],1.025,.541,panel);
   sheet.face(q,[0,.414,.417],2.107,.579,captions[k],1);
  }
  totals[q.id]=(totals[q.id]||0)+1;
 }
 ctx.stats.consultation=totals;sheet.finish();
}
