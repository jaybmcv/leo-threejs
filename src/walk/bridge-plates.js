import * as T from 'three';
import {paint as p,fonts} from '../album.js';

// Rectangles in one mipmapped sheet. All type, plot lines and pencil marks
// are drawn once. Glyph sizes are in atlas pixels.
export const plates={
 helm:[0,0,1536,480], nav:[0,488,1536,480],
 note:[1552,0,472,425], stamp:[1552,440,464,214], badge:[1552,670,464,276],
 exit:[0,984,1512,210], lock:[1536,976,488,224], controls:[0,1210,1520,414],
 seat:[1540,1210,480,395], bridge:[0,1640,1520,376], service:[1540,1640,480,376],
};

export function bridgePlates(compact){
 const canvas=document.createElement('canvas'),size=compact?1024:2048;
 canvas.width=canvas.height=size;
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
  g.beginPath();g.rect(0,0,w,h);g.clip();draw();g.restore();
 }
 rect(0,0,2048,2048,'#fff');
 for(const nav of [false,true])tile(nav?'nav':'helm',p.key,()=>{
  rect(30,20,18,48,p.teal);text(nav?'NAV   /   ORBITAL FIX':'HELM   /   ATTITUDE',68,59,44,p.frost,fonts.title,800);
  text('LEO    +    D20',1110,56,29,p.porcelain);
  rect(30,84,1476,3,p.teal);
  // An artificial horizon (bank, pitch ladder, boresight) and a separate
  // orbital plot share a heading scale and trim readouts.
  const cx=660,cy=277;
  for(let i=-13;i<=13;i++)rect(cx+i*24,103,3,i%3?11:23,p.sky);
  for(const [x,l,v] of [[46,'ROLL','02°'],[1040,'TRIM','+01']]){
   text(l,x,157,30,p.teal);text(v,x,224,65,p.paper);
   for(let j=0;j<10;j++)rect(x+j*16,247,10,25,j<6?p.teal:p.shade);
   text(x===46?'PITCH':'YAW',x,331,30,p.teal);text(x===46?'−03°':'00°',x,400,56,p.paper);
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
   for(const s of [-1,1])path(p.teal,8,[s*102,0],[s*318,0]);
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
  text('EXIT',245,163,168,p.paper,fonts.title,850);text('CREW ONLY',860,136,80,p.frost);
 });
 tile('lock',p.paper,()=>{
  arc(103,96,39,p.ink,16,Math.PI,2*Math.PI);rect(43,94,120,80,p.ink);rect(96,117,14,32,p.paper);
  text('CREW',192,102,62,p.key,fonts.title);text('ONLY',192,172,62,p.key,fonts.title);
 });
 tile('bridge',p.key,()=>{
  text('20',40,305,310,p.lit,fonts.title,900);
  text('COMMAND  /  CREW ONLY',490,108,56,p.teal);
  text('BRIDGE',476,305,224,p.paper,fonts.title,850);
 });
 tile('stamp',p.paper,()=>{
  g.strokeStyle=p.ink;g.lineWidth=9;g.strokeRect(9,9,446,196);
  text('INSPECTED',30,87,73,p.ink,fonts.title,800);
  text('S2   /   07   ✓',34,173,48,p.ink);
 });
 tile('seat',p.ocean,()=>{
  text('20',70,265,270,p.paper,fonts.title,850);rect(80,301,320,18,p.lit);
 });
 tile('badge',p.key,()=>{
  for(let i=0;i<3;i++)path(p.lit,26,[72,225-i*60],[232,168-i*60],[392,225-i*60]);
 });
 tile('service',p.porcelain,()=>{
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
   I:'10 50 30 38 18 58',M:'08 00 34 60 68',F:'08 00 50 00 04 44',A:'08 30 68 56 16',
   H:'00 08 04 54 50 58',B:'08 00 40 51 53 44 04 44 55 57 48 08',K:'00 08 04 50 04 58',
   U:'00 07 18 48 57 50',G:'50 10 01 07 18 58 54 34'};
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
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map;
}
