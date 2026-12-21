import * as T from 'three';
import {paint as p,fonts} from '../album.js';

// Rectangles in one mipmapped sheet. All type, plot lines and pencil marks
// are drawn once. Glyph sizes are in atlas pixels.
export const plates={
 fixTime:[1411,1468,115,160],
 handover:[1529,1601,181,170],signOut:[924,1979,576,62],
 squelch:[557,1872,328,168],
 trimCard:[0,1873,266,146],correction:[288,1873,256,146],
 charts:[1656,2444,257,96],logSlip:[1921,2442,112,110],
 orbitCard:[1656,2050,375,271],
 helm:[0,0,1536,480], nav:[0,488,1536,480],
 note:[1552,0,472,425], stamp:[1552,440,464,214], port:[1552,670,464,133], helmID:[1552,810,464,133],
 exit:[0,984,1512,210], plot:[1536,966,488,108], track:[1536,1081,488,112], controls:[0,1210,1048,286],
 read0:[1060,1210,460,119],read1:[1060,1341,460,119],
 read2:[0,1508,460,119],read3:[474,1508,460,119],read4:[948,1508,460,119],read5:[1656,2335,377,98],
 seat:[1540,1210,480,150], power:[1540,1368,224,70], air:[1772,1368,248,70], drive:[1540,1445,224,70], radio:[1772,1445,248,70], relay:[1540,1522,224,70], data:[1772,1522,248,70], bridge:[0,1640,894,221],watch:[908,1640,610,330], bus:[1540,1780,172,76],gas:[0,2050,1032,456],load:[1540,1944,172,76],service:[1040,2050,602,473],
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
 tile('trimCard',p.paper,()=>{
  rect(12,17,159,4,p.sky);
  text('RA   /   4',14,52,26,p.ocean);
  for(let j=0;j<8;j++)rect(15+j*20,65,j===5?4:2,j%3===1?28:16,p.ink);
  path(p.pine,4,[92,121],[111,98],[131,121]);
  text('+ 02',191,44,24,p.pine);
  path(p.sky,3,[176,10],[176,129]);arc(220,89,26,p.ink,3);
  path(p.ink,3,[204,75],[236,106],[220,98]);
 });
 // The duty copy stays behind. A pencil stroke confirms the
 // order still taped to the helm. The time is on the chart as well.
 tile('signOut',p.ink,()=>{
  text('SIGN OUT',25,47,52,p.chalk,fonts.title,900);
  rect(316,10,5,41,p.teal);
  text('02:18',371,46,47,p.frost,fonts.label,700);
 });
 tile('handover',p.chalk,()=>{
  g.lineJoin=g.lineCap='round';
  for(const h of [76,116,152])path(p.sky,1.4,[7,h],[174,h]);
  text('TRIM',12,57,42,p.ink,fonts.title,800);
  path(p.pine,3,[142,28],[142,53],[167,53],[167,28],[142,28]);
  path(p.pine,5,[146,38],[153,49],[174,17]);
  g.transform(1,-.113,-.07,1,35,93);
  g.strokeStyle=p.key;g.lineWidth=10;
  g.beginPath();g.moveTo(43,-7);g.bezierCurveTo(16,-21,-9,28,4,45);
  g.bezierCurveTo(20,67,48,37,48,15);g.quadraticCurveTo(48,0,39,-5);g.stroke();
  path(p.ink,10,[79,-6],[68,50]);path(p.ink,10,[122,-4],[77,20],[116,58]);
  path(p.pine,5,[-12,60],[125,70],[86,63]);
  arc(129,53,3,p.key,4);
 });
 tile('squelch',p.chalk,()=>{
  // A radio check, amended by the next watch. Keep the big figure
  // legible at the outer end of the engraved receiver scale.
  rect(0,0,328,31,p.ochre);
  text('RX  /  CHECK',18,26,20,p.key,fonts.label,780);
  for(let v of [47,99,150])path(p.sand,2,[9,v],[320,v]);
  path(p.clay,1.5,[132,31],[132,168]);
  text('CH',23,79,24,p.pine,fonts.label,700);
  text('03',40,130,56,p.sky,fonts.title,810);
  g.lineCap=g.lineJoin='round';
  path(p.key,5,[24,134],[109,82],[36,122],[113,94]);
  path(p.pine,4,[95,137],[115,127],[138,128],[127,122],[138,128],[130,136]);
  g.save();g.translate(150,60);g.rotate(-.093);
  g.strokeStyle=p.ink;g.lineWidth=9;
  g.beginPath();g.moveTo(26,1);g.bezierCurveTo(7,4,-3,58,10,76);
  g.bezierCurveTo(27,95,53,74,54,34);
  g.bezierCurveTo(55,1,40,-10,24,4);g.stroke();
  g.beginPath();g.moveTo(72,18);g.bezierCurveTo(87,-8,129,-1,112,29);
  g.quadraticCurveTo(105,42,68,79);g.quadraticCurveTo(96,76,126,81);g.stroke();
  path(p.pine,4,[4,93],[114,87],[65,93],[138,88]);
  g.restore();
  for(const v of [59,98,137]){
   rect(292,v-15,21,21,p.ocean);rect(294,v-13,17,17,p.chalk);
   if(v!==137)path(p.pine,4,[294,v-6],[302,v-1],[316,v-19]);
  }
 });

 tile('correction',p.chalk,()=>{
  text('T / 2',18,45,22,p.pine);
  path(p.sky,3,[16,57],[237,57]);path(p.sky,3,[16,82],[237,82]);path(p.sky,3,[16,107],[237,107]);
  path(p.ink,3,[31,91],[44,63],[56,72],[73,91],[95,88],[152,54],[184,64],[212,51],[236,35]);
  path(p.pine,3,[123,31],[155,53],[151,39],[155,53],[137,53]);
  g.save();g.translate(175,114);g.rotate(-.19);text('− 06',0,0,24,p.pine,fonts.label,750);g.restore();
 });
 tile('charts',p.ocean,()=>{
  text('CHARTS',15,53,46,p.paper,fonts.title,810);
  path(p.teal,6,[17,72],[172,72]);path(p.teal,6,[158,60],[174,72],[158,84]);
  text('S / 2',188,79,21,p.frost);
 });
 tile('logSlip',p.chalk,()=>{
  g.scale(.65,.6);
  text('DATA   /  05',13,28,19,p.ocean,fonts.label,710);
  for(let i=0;i<6;i++)rect(12,42+17*i,[101,69,122,53,92,103][i],4,i===2?p.pine:p.ink);
  path(p.ink,2,[11,147],[138,147]);text('18:02',11,169,17,p.ink);
  path(p.pine,4,[95,153],[107,166],[136,132]);
 });
 tile('orbitCard',p.chalk,()=>{
  text('02:18    /    FIX',24,41,26,p.ink);
  path(p.ink,3,[21,58],[352,58]);path(p.sky,2,[62,73],[62,240],[338,240]);
  for(const r of [43,81,132])arc(191,225,r,p.sky,2,Math.PI+.115,Math.PI*2-.115);
  path(p.ink,4,[69,202],[121,178],[184,168],[239,136],[293,94]);
  for(const [x,y] of [[121,178],[184,168],[239,136]])arc(x,y,7,p.pine,4);
  g.save();g.translate(234,211);g.rotate(-.18);
  text('RA 4 ?',0,0,29,p.pine,fonts.label,800);g.restore();
 });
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
  g.scale(1048/1520,286/414);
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
  g.scale(894/1520,221/376);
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
 // The watch wrote the bearing time on a separate slip. Link the
 // interrupted final stroke to the same entry on the ledge by hand.
 tile('fixTime',p.frost,()=>{
  g.translate(3,4);g.scale(.936,.922);
  g.lineJoin='round';g.lineCap='round';
  const bold=(...pts)=>path(p.ink,6,...pts);
  bold([20,69],[26,33],[48,31]);
  bold([24,51],[42,49]);
  bold([58,33],[70,33]);bold([65,34],[59,69]);bold([53,69],[67,68]);
  bold([79,33],[98,69]);bold([104,29],[75,68]);
  path(p.pine,2.4,[17,79],[66,77],[106,78]);
  g.transform(.954,-.021,-.066,1,12,0);
  // 02:18 in grease pencil. Keep the two counters of the eight open.
  const mark=(...pts)=>path(p.ink,4.3,...pts);
  g.strokeStyle=p.ink;g.lineWidth=4;
  g.beginPath();g.ellipse(22,101,7,14,.075,0,Math.PI*2);g.stroke();
  mark([36,92],[41,87],[48,87],[51,91],[50,97],[36,115],[51,114]);
  for(const y of [96,109])mark([61,y],[61,y+1]);
  mark([71,94],[80,87],[79,114]);
  mark([73,115],[85,115]);
  g.beginPath();g.moveTo(102,88);
  g.bezierCurveTo(91,85,88,96,99,101);
  g.bezierCurveTo(109,107,108,117,98,116);
  g.bezierCurveTo(89,115,89,106,99,101);
  g.bezierCurveTo(110,96,106,89,102,88);g.stroke();
  path(p.ocean,2.1,[17,124],[45,123],[88,124]);
  path(p.ocean,2.1,[96,124],[107,125]);
  path(p.ocean,3,[81,133],[74,132],[69,135],[71,140],[78,141],[80,147],[76,151],[67,150]);
  path(p.ocean,3,[86,150],[86,149]);
  path(p.ocean,3,[93,138],[101,132],[100,150],[95,150],[106,150]);
 });
 // The sheet on the port table is a bearing check. Two pencil
 // crosses, a datum and a hand-circled time tie it to the sill log.
 tile('watch',p.chalk,()=>{
  rect(11,12,588,306,p.ocean);
  const X=243,Y=316;
  // Three arcs carry marks at five degree intervals. A plot stays
  // readable where the rule and the written scrap cover the sheet.
  g.save();g.beginPath();g.rect(15,16,411,298);g.clip();
  for(const r of [59,109,159,209,258,268])arc(X,Y,r,r>213?p.paper:p.sky,r===258?3:1.7,Math.PI,2*Math.PI);
  for(let i=-15;i<=15;i++){
   const t=i*Math.PI/36,s=Math.sin(t),c=Math.cos(t),r=i%3?249:238;
   if(i%3===0)path(p.sky,1.5,[X+s*42,Y-c*42],[X+s*238,Y-c*238]);
   path(p.paper,2.4,[X+s*r,Y-c*r],[X+s*258,Y-c*258]);
  }
  path(p.frost,4,[15,236],[136,142],[193,152],[227,129],[306,102],[372,139],[412,97]);
  for(const [x,y] of [[136,142],[193,152],[227,129],[306,102],[372,139]]){
   arc(x,y,6,p.frost,4);rect(x-12,y-1,24,2,p.frost);rect(x-1,y-12,2,24,p.frost);
  }
  path(p.ochre,4,[X,Y],[193,152],[166,61]);
  arc(193,152,21,p.ochre,3);path(p.ochre,3,[208,167],[241,211],[322,211]);
  text('02:18',248,203,22,p.ochre);
  g.restore();
  rect(426,16,169,298,p.paper);rect(441,28,134,42,p.teal);
  text('PORT',457,60,30,p.ink,fonts.title,850);
  text('270°',443,116,42,p.ink);
  for(let j=0;j<5;j++)rect(442,135+j*25,j===2?72:132,j===2?6:2,p.ocean);
  text('S. 2',446,289,29,p.ocean);
  g.save();g.translate(505,268);g.rotate(-.22);g.scale(1,.48);arc(0,0,72,p.pine,7,.39,6.93);g.restore();
  text('20',28,65,41,p.paper,fonts.title,800);
  path(p.sky,3,[28,78],[95,78]);
 });
 // The repeater and the desk read the same channels. All six fit
 // beside the controls, leaving the large helm and gas plates intact.
 for(const [n,[a,b]] of [
  ['DC BUS','28 V'],['OXYGEN','21 %'],['THRUST','82 %'],
  ['CH 02','RX'],['RELAY','A / B'],['STORAGE','BUF 05']
 ].entries())tile('read'+n,p.key,()=>{
  if(n===5)g.scale(377/460,98/119);
  text(a,18,45,30,p.teal,fonts.title,850);
  text(b,18,96,n===5?33:42,p.chalk,fonts.label,700);
  path(p.porcelain,3,[172,20],[172,99]);
  if(n===0){
   for(let j=0;j<2;j++){
    const y=25+j*44;
    rect(198,y,214,28,p.shade);rect(412,y+5,8,18,p.shade);
    for(let i=0;i<8-j;i++)rect(205+i*25,y+4,19,20,p.teal);
   }
  }else if(n===1){
   for(let j=0;j<2;j++){
    const x=252+j*122;
    arc(x,75,44,p.sky,7,-3.36,.29);arc(x,75,44,p.frost,7,-2.06,-.67);
    path(p.chalk,6,[x-3,83],[x+9+j*12,40]);arc(x,79,5,p.teal,6);
   }
  }else if(n===2){
   for(let i=0;i<4;i++){
    const y=18+i*24;
    rect(207,y,220,14,p.shade);rect(207,y,[170,179,171,180][i],14,p.teal);
    rect(384,y-2,6,18,p.chalk);
   }
  }else if(n===3){
   for(let j=0;j<5;j++)rect(216+j*50,24,2,72,p.shade);
   path(p.frost,4,...Array.from({length:80},(_,i)=>[196+i*3,62+Math.cos(i*.65)*Math.sin(i*.12)*34]));
   rect(277,17,5,87,p.chalk);
  }else if(n===4){
   for(let j=0;j<3;j++){
    const y=26+j*34,other=26+((j+1)%3)*34;
    path(j===1?p.frost:p.sky,5,[214,y],[252,y],[356,other],[403,other]);
    arc(208,y,7,p.paper,4);arc(412,other,7,p.teal,4);
   }
  }else{
   for(let i=0;i<9;i++)for(let j=0;j<3;j++)rect(205+i*25,24+j*27,18,19,i+j<8?p.frost:p.sky);
  }
 });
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
