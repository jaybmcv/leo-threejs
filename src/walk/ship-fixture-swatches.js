import {paint} from '../album.js';
import {cabinSwatches,drawCabinPrint} from './ship-cabin-textiles.js';
/** Shared samples for fitted cargo, machinery, upholstery and instruments. */
export const equipmentSwatches={
 clinicTeal:['#548784','#305757','weave'],
 blotter:['#284c3f','#17382e','leather'],emerald:['#389459','#0b3d2e','jade'],
 folio:['#f8f1d9','#e8daba','leaflet'],skyPage:['#f8efd9','#decead','leaflet'],
 vents:['#334446','#18292e','vents'],airControl:['#223f4b','#162934','diagram'],heatControl:['#383c40','#202c31','diagram'],
 powerControl:['#35404b','#1c2d37','diagram'],sortControl:['#213f42','#162a2b','diagram'],
 reclaimGreen:['#285958','#143436','reclaim'],reclaimGold:['#9c6334','#804b2e','reclaim'],
 deepTeal:['#28616b','#11414d','paint'],tankEdge:['#174353','#143541','tankBand'],waterBelt:['#174353','#143541','tankBand'],sightGlass:['#354f57','#142832','level'],
 flightBlue:['#344657','#1e2b38','paint'],
 nickel:['#767470',null,'pressed'],
 claret:['#9f2634','#570e20','weave'],salonSun:['#223247','#101626','sunburst'],alabaster:['#f3dfb7','#ddc598','stonework'],
 cargoJade:['#426766','#355253','paint'],cargoSeal:['#345653','#2d4846','freight'],cargoCard:['#354b4c','#2b4142','freight'],
 graphite:['#354347','#223035','paint'],aluminium:['#aeb9b8',null,'pressed'],stainless:['#d4d9d1','#9faeac','brushed'],oak:['#af845a','#875d3e','wood'],
 carton:['#bc966c','#a47e58','paper'],tape:['#d9b98c','#bb9873','paper'],petrol:['#285455',null,'pressed'],cobalt:['#497383','#305867','paint'],
 enamel:['#ebe9db','#c6cfc6','paint'],ochre:['#d0a263','#a57d4d','paint'],clay:['#a26352','#884b42','weave'],sage:['#849c88','#65796d','weave'],
 ocean:['#577b87','#385d6e','weave'],coalCloth:['#53656a','#3b4b50','weave'],perforated:['#506265','#37494d','holes'],gauge:['#dcdcc9','#485f60','dial'],
 manifest:['#e6ddd0','#344342','label'],medical:['#d4e4db','#376c68','medical'],cold:['#d7e4e6','#477281','cold'],circuit:['#394d4c','#6cafa2','circuit'],
 monitor:['#203943','#8ed2c4','trace'],nav:['#233d50','#a5cfcc','nav'],schedule:['#233e4c','#e1c992','schedule'],spectrum:['#253e45','#8ab8b1','spectrum'],
 blackglass:['#304d52','#16292e','glass'],creamCloth:['#d7ccae','#b4aa93','weave'],paper:['#eee9da','#d3cdbf','paper'],amber:['#e5a24d','#be7438','paint'],
 red:['#a76051','#854638','paint'],brass:['#b19a71',null,'pressed'],softblack:['#55605a','#394640','paint'],indigo:['#536d85','#394d67','paint'],
 cropOuter:['#6a943f','#305933','leaf'],cropHeart:['#adc05c','#558440','leaf'],
 ...cabinSwatches,
 berryLeaf:['#b36258','#642e40','leaf'],sprig:['#67ad68','#275845','leaf'],
 richEarth:['#4e3929','#251e19','earth'],
 silverLeaf:['#b0c89b','#477969','leaf'],chestnutCap:['#ce9152','#753d22','paper'],
 midnight:['#304355','#172333','weave'],walnut:['#89563c','#502e21','wood'],
 opal:['#fff6d1','#ffe09e','opal'],orrery:['#223c52','#1b293a','orrery'],juniper:['#285658','#123c3e','weave'],
 damask:[paint.biscuit,paint.tuck,'damask']
};
export const equipmentNames=Object.keys(equipmentSwatches);
export function drawEquipmentTile(ctx,S,key){
 const [base,edge,type]=equipmentSwatches[key];
 if(type==='damask'){
  // The four chips are picked at the fold, never stretched over it.
  [base,paint.custard,edge,paint.walnut].forEach((ink,i)=>{
   ctx.fillStyle=ink;ctx.fillRect((i%2)*S/2,i<2?S/2:0,S/2,S/2);
  });
  // The four returns in the reading room occupy the centre strip.
  // The napkins sample the four quarter points well clear of this.
  [paint.mint,paint.lavender,paint.weft,paint.oak].forEach((ink,i)=>{
   ctx.fillStyle=ink;
   ctx.fillRect(S*([.25,.375,.5,.75][i]-.05),S*.445,S*.1,S*.11);
  });
  return;
 }
 // The print assigns the two face colours from the base swatch and
 // the side that faces the key. A painted ramp crosses that decision
 // halfway down a flat lid. Keep the book trim on its original tile.
 if(type==='pressed'||type==='weave'){
  ctx.fillStyle=base;ctx.fillRect(0,0,S,S);return;
 }
 const grad=ctx.createLinearGradient(0,0,S*.65,S);grad.addColorStop(0,base);grad.addColorStop(1,edge);ctx.fillStyle=grad;ctx.fillRect(0,0,S,S);
 const rect=(x,y,w,h,k)=>{ctx.fillStyle=k;ctx.fillRect(x,y,w,h);},line=(x,y,x1,y1,k,w=1)=>{ctx.strokeStyle=k;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x1,y1);ctx.stroke();};
 const label=(s,x,y,k,size=12)=>{ctx.fillStyle=k;ctx.font='bold '+size+'px sans-serif';ctx.fillText(s,x,y);};
 const p=(n)=>{const t=Math.sin(n*132.8+4.35)*7821.53;return t-Math.floor(t);};
 if(type==='leaflet'){
  if(key==='skyPage'){
   rect(16,13,160,147,'#1b3342');ctx.strokeStyle='#f1cf99';ctx.lineWidth=1.8;
   for(let i=1;i<5;i++){
    ctx.beginPath();ctx.ellipse(96,86,17*i,12*i,-.4,0,Math.PI*2);ctx.stroke();
   }
   for(let j=0;j<74;j++)rect(20+151*p(j),19+133*p(j+71),2,2,'#fff3ce');
   rect(37,168,118,3,'#82755c');
  }else{
   label('ORBIT',18,35,'#333e48',31);rect(18,48,156,1.8,'#935c38');
   for(let j=0;j<15;j++)for(let i=0;i<2;i++)rect(18+i*81,60+7.5*j,74*(j%5===4?.55:.94+p(i*j)*.06),2.9,'#594839');
  }
 }else if(type==='jade'){
  const v=ctx.createLinearGradient(0,0,0,S);
  for(const [t,k]of [[0,'#174f3c'],[.3,'#266647'],[.39,'#51a26a'],[.55,'#195336'],[.91,'#194d31'],[1,'#518043']])v.addColorStop(t,k);
  rect(0,0,S,S,v);
 }else if(type==='leather'){
  for(const k of [2,4]){
   ctx.lineWidth=.55;ctx.strokeStyle='#a29264';ctx.strokeRect(k,k,192-2*k,192-2*k);
  }
  for(const x of [18,96,174]){
   const v=ctx.createRadialGradient(x,96,2,x,96,34);
   v.addColorStop(0,'rgba(255,193,104,.34)');v.addColorStop(1,'rgba(218,184,113,0)');
   rect(x-35,61,70,70,v);
  }
 }else if(type==='vents'){
  for(let y=9;y<187;y+=12){
   rect(6,y,180,8,'#101c22');rect(6,y,180,1.6,'#8e9a99');rect(7,y+2,178,1.8,'#47565a');
  }
  rect(94,4,4,184,'#39474c');
 }else if(type==='diagram'){
  const gold=key==='heatControl'||key==='powerControl',ink=gold?'#ffd493':'#a0e4db';
  const legend={airControl:'AIR',heatControl:'HEAT',powerControl:'GRID',sortControl:'SORT'}[key];
  rect(9,11,174,3,ink);
  ctx.save();ctx.scale(.53,1);label(legend,21,72,'#f4f4e8',50);ctx.restore();
  for(let i=0;i<4;i++)rect(137+i*11,62-i*11,7,14+i*11,i===3?'#87b9aa':ink);
  for(let i=0;i<3;i++){
   const y=94+i*33;rect(12,y,27,16,'#90a6a7');
   line(49,y+8,181,y+8,'#40595e',10);line(49,y+8,49+[106,77,92][i],y+8,ink,9);
   rect(49+[106,77,92][i],y-2,2.6,20,'#fff3dd');
  }
 }else if(type==='reclaim'){
  const ink='#faf0d8',n=key==='reclaimGreen'?'02':'01';
  ctx.save();ctx.scale(.48,1);label(n,22,144,ink,134);ctx.restore();
  rect(94,28,2,137,ink);
  for(let y=60;y<145;y+=42){
   line(116,y-17,144,y+4,ink,8);line(144,y+4,172,y-17,ink,8);
  }
 }else if(type==='tankBand'){
  rect(0,3,192,5,'#c1bb9f');rect(0,184,192,5,'#a7b6ad');
  if(key==='waterBelt'){
   ctx.save();ctx.scale(.395,1);ctx.font='700 94px "Segoe UI",sans-serif';ctx.fillStyle='#e2e5d9';
   ctx.fillText('H₂O',29,128);
   ctx.font='600 48px "Segoe UI",sans-serif';ctx.fillText('WR  /  04',236,114);ctx.restore();
   rect(84,56,1.2,81,'#abaf99');
  }
 }else if(type==='level'){
  rect(9,45,174,141,'#047d8c');rect(33,46,115,135,'#26c7c3');rect(33,44,115,2,'#bafff9');
  for(let j=0;j<=25;j++)rect(12,9+j*6.95,j%5?44:93,1.6,'#effcf4');
  rect(138,9,11,169,'rgba(255,255,255,.32)');
 }else if(type==='sunburst'){
  for(const m of [13,17]){ctx.strokeStyle='#b8945c';ctx.lineWidth=1.5;ctx.strokeRect(m,m,192-2*m,192-2*m);}
  for(let i=0;i<=22;i++){
   const a=Math.PI*i/22,r=i%2?67:75;
   line(96+17*Math.cos(a),144-17*Math.sin(a),96+r*Math.cos(a),144-r*Math.sin(a),'#e6bc74',i%2?1.5:2.5);
  }
  ctx.beginPath();ctx.arc(96,144,12,Math.PI,Math.PI*2);ctx.fillStyle='#f2d299';ctx.fill();
  line(51,150,141,150,'#d9ac65',2);
 }else if(type==='stonework'){
  for(let i=0;i<34;i++){
   let x=-44+p(i)*300,y=0;
   for(let j=1;j<=25;j++){
    const nx=x+3+6*(p(i*30+j)-.5)+2*Math.sin(j*.64+i*.21);
    line(x,y,nx,j*8,'rgba(127,84,46,.075)',.55+p(i)*1.3);x=nx;y=j*8;
   }
  }
  for(const [x,y,r]of [[52,101,28],[124,65,23],[122,137,32]]){
   const shade=ctx.createRadialGradient(x,y,6,x,y,r);
   shade.addColorStop(0,'rgba(64,34,14,.57)');shade.addColorStop(1,'rgba(64,34,14,0)');
   rect(x-r,y-r,r*2,r*2,shade);
  }
 }else if(type==='freight'){
  const ink='#f5f0d8';
  rect(12,12,168,3,'#edb976');rect(12,175,168,2,'#edb976');
  ctx.font='bold 41px Georgia,serif';ctx.fillStyle=ink;
  ctx.fillText(key==='cargoSeal'?'LEO':'C  /  01',16,60);
  label(key==='cargoSeal'?'F R E I G H T':'STANDARD',18,83,ink,15);
  for(const [i,s] of (key==='cargoSeal'?['DECK    01','HOLD    C','TRANSIT']:['UNIT    3.60 M','BEAM   2.20 M','LIFT    4 POINT']).entries())label(s,17,112+19*i,ink,13);
 }else if(type==='orrery'){
  for(let i=0;i<4800;i++)rect(p(i)*S,p(6600+i)*S,1.5,1,i%2?'rgba(111,163,202,.06)':'rgba(9,14,21,.12)');
  for(const [x,y] of [[57,49],[135,49],[96,142]]){
   const shade=ctx.createRadialGradient(x,y,3,x,y,20);shade.addColorStop(0,'rgba(3,11,12,.83)');shade.addColorStop(1,'rgba(2,10,13,0)');rect(x-20,y-20,40,40,shade);
  }
 }else if(type==='opal'){
  const glass=ctx.createLinearGradient(0,0,0,S);glass.addColorStop(0,'#fff9dc');glass.addColorStop(.68,'#ffecb4');glass.addColorStop(1,'#edc27c');rect(0,0,S,S,glass);
 }else if(cabinSwatches[key]&&type!=='weave')drawCabinPrint(ctx,S,key,rect,line,p);
 else if(type==='earth'){
  for(let i=0;i<3700;i++){
   const t=p(i+249),x=p(i+51)*S,y=p(i*37+200)*S;
   rect(x,y,.48+t*4,.4+p(i+18)*3,['#37291e','#271b16','#573a27','#70513b','#403324'][i%5]);
   if(!(i%11))rect(x,y,t*2.1,.95,'#99724c');
  }
 }else if(type==='leaf'){
  for(let i=0;i<370;i++){const x=p(i)*S,y=p(i+510)*S;rect(x,y,1+p(i+800)*4,1.3,i%2?'rgba(194,217,111,.24)':'rgba(37,76,38,.20)');}
  for(const side of [-1,1])for(let j=0;j<8;j++){const y=24+j*19;ctx.strokeStyle='rgba(202,217,126,.47)';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(S*.5,y+29);ctx.quadraticCurveTo(S*(.5+side*.14),y+22,S*(.5+side*(.27+.065*p(j))),y-8);ctx.stroke();}
  line(S*.5,S,S*.5,3,'rgba(211,223,150,.76)',3);
 }else if(['wood','brushed','paper','paint','glass'].includes(type)){
  if(type==='wood'){for(let i=0;i<45;i++){ctx.strokeStyle=i%3?'rgba(77,49,26,.18)':'rgba(246,212,157,.28)';ctx.lineWidth=.75;ctx.beginPath();ctx.moveTo(0,i*4.7);ctx.bezierCurveTo(S*.26,i*4.7+7*p(i),S*.61,i*4.7-6*p(i+1),S,i*4.7+2);ctx.stroke();}}
  if(type==='brushed')for(let i=0;i<S;i+=2)line(0,i,S,i,'rgba(255,251,234,.11)');
  for(let i=0;i<450;i++)rect(S*p(2*i),S*p(2*i+1),1+(i%2),1,i%3?'rgba(35,45,41,.07)':'rgba(255,247,228,.13)');
 }else if(type==='holes'){for(let y=6;y<190;y+=10)for(let x=7+(y%20?4:0);x<190;x+=10){rect(x,y,3,3,'#19292c');rect(x,y+3,3,1,'#788788');}}
 else if(['label','medical','cold'].includes(type)){rect(7,7,178,178,base);rect(10,11,172,21,edge);label(type==='medical'?'MEDICAL SUPPLY':type==='cold'?'COLD CHAIN':'CARGO  /  01',17,27,base,14);if(type==='medical'){rect(16,46,46,46,edge);rect(24,65,30,8,base);rect(35,54,8,30,base);}else label(type==='cold'?'−18°':'↑ ↑',18,91,edge,42);for(let i=0;i<4;i++)rect(75,48+i*12,94-i*12,3,edge);for(let i=0;i<39;i++)rect(15+i*4.1,113,1+(i*3%4),35,edge);label('LEO   /   SERVICE',16,171,edge,12);}
 else if(type==='dial'){
  const dot=(x,y,r,k)=>{ctx.fillStyle=k;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();};
  dot(96,96,94,'#273338');dot(96,96,88,'#e4e2d4');
  for(let j=0;j<=30;j++){
   const a=2.28+j*.162,x=Math.cos(a),y=Math.sin(a),r=j%5?72:64;
   line(96+r*x,96+r*y,96+80*x,96+80*y,j>26?'#b75034':'#283632',j%5?1.6:3.5);
   if(!(j%5))label(String(j/5),91+50*x,102+50*y,'#2c3738',16);
  }
  label('LEO',81,136,'#4c5653',13);line(84,108,140,52,'#242a2d',4.5);
  dot(96,96,8,'#192529');dot(96,96,3,'#dfa05c');
 }
 else{rect(6,6,180,180,base);const c=edge;label(({trace:'BIO  /  OBS',nav:'ORB  /  NAV',schedule:'OPS  /  DESK',spectrum:'SYS  /  MON',circuit:'TEST  /  02'})[type],13,22,c,12);line(10,30,181,30,c,2);for(let x=15;x<185;x+=16)line(x,41,x,159,'rgba(183,218,209,.12)');for(let y=44;y<163;y+=15)line(10,y,182,y,'rgba(183,218,209,.15)');
  if(type==='nav'){for(let j=0;j<3;j++){ctx.beginPath();ctx.strokeStyle=c;ctx.ellipse(98,99,63-j*13,31-j*4,-.45,0,Math.PI*2);ctx.stroke();}rect(137,70,5,5,'#edba73');}
  else if(type==='schedule'){for(let j=0;j<5;j++){rect(14,48+j*22,20,5,'#b7a178');rect(41,48+j*22,48+j*9,4,c);rect(139,48+j*22,30,4,c);}}
  else if(type==='spectrum'){for(let j=0;j<21;j++){let h=22+p(j)*70;rect(16+7.8*j,150-h,4,h,c);}}
  else if(type==='circuit'){for(let j=0;j<14;j++){let x=16+p(j)*133,y=48+p(j+33)*90;line(x,y,x+14,y,c);line(x+14,y,x+14,y+18,c);rect(x-2,y-2,4,4,'#cfbe8a');}}
  else{let old=105;for(let j=0;j<42;j++){let y=105+[0,0,-7,9,-33,15,0,0,0][j%9];line(10+j*4,old,14+j*4,y,c,2);old=y;}}
  line(10,162,180,162,c);for(let j=0;j<7;j++)rect(13+j*12,172,7,4,j<4?c:'#718180');
 }
}
