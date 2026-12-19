import * as T from 'three';
import {paint as p,fonts} from '../album.js';

// Rectangles in one mipmapped sheet. All type, plot lines and pencil marks
// are drawn once. Glyph sizes are in atlas pixels.
export const plates={
 helm:[0,0,1536,480], nav:[0,488,1536,480],
 note:[1552,0,472,425], stamp:[1552,440,464,214], port:[1552,670,464,133], helmID:[1552,810,464,133],
 exit:[0,984,1512,210], plot:[1536,966,488,108], track:[1536,1081,488,112], controls:[0,1210,1520,414],
 seat:[1540,1210,480,150], power:[1540,1368,224,70], air:[1772,1368,248,70], drive:[1540,1445,224,70], radio:[1772,1445,248,70], relay:[1540,1522,224,70], data:[1772,1522,248,70], bridge:[0,1640,1520,376], bus:[1540,1780,172,76],gas:[0,2050,1032,456],load:[1540,1944,172,76],service:[1040,2050,602,473],
 ...Object.fromEntries(Array.from({length:9},(_,i)=>['log'+i,[1720+i%3*103,1640+Math.floor(i/3)*125,100,122]])),
};

export function bridgePlates(compact){
 const canvas=document.createElement('canvas'),size=compact?1024:3072;
 canvas.width=size;canvas.height=size*1.25;
 const g=canvas.getContext('2d');g.scale(size/2048,size/2048);
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 const text=(s,x,y,h,c,font=fonts.label,weight=650)=>{
  g.font=weight+' '+h+'px '+font+', sans-serif';g.fillStyle=c;g.fillText(s,x,y);
 };
 function path(c,width,...points){
  g.strokeStyle=c;g.lineWidth=width;g.beginPath();
  for(const [x,y] of points)g.lineTo(x,y);
  g.stroke();
 }
 function arc(x,y,r,c,width,start=0,end=Math.PI*2){
  g.strokeStyle=c;g.lineWidth=width;g.beginPath();g.arc(x,y,r,start,end);g.stroke();
 }
 function tile(name,c,draw){
  const [x,y,w,h]=plates[name];g.save();g.translate(x,y);rect(0,0,w,h,c);
  g.beginPath();g.rect(0,0,w,h);g.clip();
  const scale=name==='gas'?6:name==='service'?3.5:1;
  g.scale(scale,scale);draw();g.restore();
 }
 rect(0,0,2048,2560,'#fff');
 for(const nav of [false,true])tile(nav?'nav':'helm',p.key,()=>{
  rect(30,20,18,48,p.teal);text(nav?'NAV   /   ORBITAL FIX':'HELM   /   ATTITUDE',68,59,44,p.frost,fonts.title,800);
  text('LEO    +    D20',1110,56,29,p.porcelain);
  rect(30,84,1476,3,p.teal);
  // An artificial horizon (bank, pitch ladder, boresight) and a separate
  // orbital plot share a heading scale and trim readouts.
  const cx=660,cy=277;
  for(let i=-13;i<=13;i++)rect(cx+i*24,103,3,i%3?11:23,p.sky);
  for(const [x,l,v] of [[260,'ROLL','02°'],[1040,'TRIM','+01']]){
   text(l,x,157,30,p.teal);text(v,x,224,65,p.paper);
   for(let j=0;j<10;j++)rect(x+j*16,247,10,25,j<6?p.teal:p.shade);
   text(x===260?'PITCH':'YAW',x,331,30,p.teal);text(x===260?'−03°':'00°',x,400,56,p.paper);
  }
  if(nav){
   for(const r of [64,110,160])arc(cx,cy,r,p.sky,3);
   arc(cx,cy,56,p.dust,104);
   g.save();g.translate(cx,cy);g.rotate(-.32);g.scale(1,.39);arc(0,0,308,p.frost,6);g.restore();
   arc(935,178,10,p.chalk,14);
  }else{
   g.save();g.translate(cx,cy);g.rotate(-.085);
   arc(0,0,140,p.teal,5,-2.85,-.3);arc(0,0,140,p.sky,4,.3,2.85);
   for(let i=-3;i<=3;i++)if(i){
    const w=i%2?56:91;
    path(p.frost,4,[-w,i*35],[w,i*35]);text(String(Math.abs(i*5)),w+14,i*35+7,20,p.paper);
   }
   for(const s of [-1,1])path(p.teal,8,[s*102,0],[s*205,0]);
   g.restore();
   path(p.lit,11,[550,277],[615,277],[660,304],[705,277],[770,277]);
   arc(cx,cy,7,p.chalk,5);
  }
  for(let i=0;i<3;i++){
   const x=1320+i*68;rect(x,140,19,264,p.shade);rect(x,232+i*34,19,172-i*34,p.teal);
   rect(x-10,224+i*34,39,9,p.paper);
  }
 });
 tile('controls',p.ocean,()=>{
  for(let i=0;i<4;i++){
   const x=18+i*376;
   rect(x,20,354,374,p.key);text(['PITCH','ROLL','YAW','TRIM'][i],x+24,82,40,p.frost);
   for(let j=0;j<7;j++)rect(x+26,128+j*35,j%3?25:50,5,p.sky);
   rect(x+104,120,5,235,p.paper);rect(x+80,165+(i%3)*54,54,26,p.teal);
   for(let j=0;j<3;j++){rect(x+171,116+85*j,144,69,j===i?p.teal:p.shade);text(['−','0','+'][j],x+224,167+j*85,44,p.paper);}
  }
 });
 tile('exit',p.key,()=>{
  rect(28,19,166,172,p.teal);path(p.key,20,[107,56],[107,155],[61,107]);path(p.key,20,[107,155],[153,107]);
  text('EXIT',247,176,193,p.frost,fonts.title,900);
  text('CREW ONLY',882,134,82,p.frost);
 });
 for(const [name,words] of Object.entries({helmID:'HELM  01',port:'HELM  02',plot:'NAV  /  FIX',track:'NAV  /  PLOT'})){
  tile(name,p.ink,()=>{
   const h=plates[name][3];
   rect(16,16,12,h-32,p.teal);
   text(words,50,h/2+24,words.length>10?56:69,p.paper,fonts.title,850);
  });
 }
 tile('bridge',p.key,()=>{
  text('20',40,305,310,p.lit,fonts.title,900);
  text('COMMAND  /  DECK',490,108,56,p.teal);
  text('CAPTAIN’S BRIDGE',476,265,94,p.paper,fonts.title,850);
 });
 tile('stamp',p.paper,()=>{
  g.strokeStyle=p.ink;g.lineWidth=9;g.strokeRect(9,9,446,196);
  text('INSPECTED',38,87,61,p.ink,fonts.title,800);
  text('S2   /   07   ✓',34,173,48,p.ink);
 });
 tile('seat',p.ocean,()=>{
  text('20   /   CMD',26,105,75,p.paper,fonts.title,850);
 });
 for(const id of ['power','air','drive','radio','relay','data'])tile(id,p.ink,()=>{
  rect(10,12,6,46,p.teal);
  text(id.toUpperCase(),26,53,46,p.paper,fonts.title,850);
 });
 for(const [i,copy] of ['V BUS|TEST 3','O2  OK|06:10','COIL|B  03','CALL|08:30','PORT|A / B','BACK|UP  5','FIX|02:18','CHECK|RA  4','TRIM|+ 0.2'].entries()){
  tile('log'+i,i%3===0?p.frost:p.ochre,()=>{
   g.transform(.76,-.07,-.1,1,16,12);
   copy.split('|').forEach((row,j)=>text(row,0,34+j*32,25,p.key,fonts.label,800));
   path(p.key,3,[3,79],[82,80],[101,77]);
   text('S.'+(i%3+1),66,105,18,p.ocean);
  });
 }
 for(const [i,label] of ['bus','gas','load'].entries())tile(label,p.key,()=>{
  text(['28 V','21 %','82 %'][i],14,43,37,p.frost);
  for(let j=0;j<9;j++)rect(14+j*16,51,12,12,j<[6,4,7][i]?p.teal:p.shade);
 });
 tile('service',p.porcelain,()=>{
  g.scale(.358,.358);
  for(const s of [0,1]){
   arc(65+s*342,72,32,p.key,8);path(p.key,8,[46+s*342,91],[84+s*342,53]);
   text('0'+(1+s),109+s*168,94,58,p.key);
  }
  for(let i=0;i<5;i++)rect(36,158+i*37,408,18,p.ocean);
 });
 tile('note',p.ochre,()=>{
  // One person's block capitals, drawn by hand rather than typeset.
  g.lineJoin=g.lineCap='round';g.transform(1,-.05,-.1,1,52,94);
  const glyphs={R:'08 00 40 51 53 44 04 24 58',E:'50 00 08 58 08 04 44',S:'50 10 01 03 14 44 55 57 48 08',T:'00 60 30 38',
   I:'10 50 30 38 18 58',M:'08 00 34 60 68',
   };
  for(const [row,line] of ['RESET','TRIM','S.  2'].entries()){
   [...line].forEach((ch,i)=>{
    const x=i*72,y=row*110+(i%3)*4;
    if(glyphs[ch])path(p.ink,10,...glyphs[ch].split(' ').map(a=>[x+a[0]*9,y+a[1]*10]));
    if(ch==='2')path(p.ink,10,[x,y+15],[x+21,y],[x+45,y+8],[x+46,y+29],[x,y+80],[x+56,y+80]);
    if(ch==='.')rect(x,y+70,12,12,p.key);
   });
  }
  path(p.orange,8,[-7,206],[330,201],[255,211]);
 });
 const map=new T.CanvasTexture(canvas);map.name='Bridge flight instruments';map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map;
}
