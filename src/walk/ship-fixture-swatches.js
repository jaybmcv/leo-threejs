import {cabinSwatches,drawCabinPrint} from './ship-cabin-textiles.js';
/** Shared samples for fitted cargo, machinery, upholstery and instruments. */
export const equipmentSwatches={
 cargoJade:['#426766','#355253','paint'],cargoSeal:['#345653','#2d4846','freight'],cargoCard:['#354b4c','#2b4142','freight'],
 graphite:['#354347','#223035','paint'],aluminium:['#bec8c3','#869397','brushed'],stainless:['#d4d9d1','#9faeac','brushed'],oak:['#af845a','#875d3e','wood'],
 carton:['#bc966c','#a47e58','paper'],tape:['#d9b98c','#bb9873','paper'],petrol:['#326661','#214c4e','paint'],cobalt:['#497383','#305867','paint'],
 enamel:['#ebe9db','#c6cfc6','paint'],ochre:['#d0a263','#a57d4d','paint'],clay:['#a26352','#884b42','weave'],sage:['#849c88','#65796d','weave'],
 ocean:['#577b87','#385d6e','weave'],coalCloth:['#53656a','#3b4b50','weave'],perforated:['#506265','#37494d','holes'],gauge:['#dcdcc9','#485f60','dial'],
 manifest:['#e6ddd0','#344342','label'],medical:['#d4e4db','#376c68','medical'],cold:['#d7e4e6','#477281','cold'],circuit:['#394d4c','#6cafa2','circuit'],
 monitor:['#203943','#8ed2c4','trace'],nav:['#233d50','#a5cfcc','nav'],schedule:['#233e4c','#e1c992','schedule'],spectrum:['#253e45','#8ab8b1','spectrum'],
 blackglass:['#304d52','#16292e','glass'],creamCloth:['#d7ccae','#b4aa93','weave'],paper:['#eee9da','#d3cdbf','paper'],amber:['#e5a24d','#be7438','paint'],
 red:['#a76051','#854638','paint'],brass:['#cab084','#98835d','brushed'],softblack:['#55605a','#394640','paint'],indigo:['#536d85','#394d67','paint'],
 cropOuter:['#6a943f','#305933','leaf'],cropHeart:['#adc05c','#558440','leaf'],
 ...cabinSwatches,
 midnight:['#304355','#172333','weave'],walnut:['#89563c','#502e21','wood'],
 opal:['#fff6d1','#ffe09e','opal'],orrery:['#223c52','#1b293a','orrery'],juniper:['#285658','#123c3e','weave']
};
export const equipmentNames=Object.keys(equipmentSwatches);
export function drawEquipmentTile(ctx,S,key){
 const [base,edge,type]=equipmentSwatches[key],grad=ctx.createLinearGradient(0,0,S*.65,S);grad.addColorStop(0,base);grad.addColorStop(1,edge);ctx.fillStyle=grad;ctx.fillRect(0,0,S,S);
 const rect=(x,y,w,h,k)=>{ctx.fillStyle=k;ctx.fillRect(x,y,w,h);},line=(x,y,x1,y1,k,w=1)=>{ctx.strokeStyle=k;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x1,y1);ctx.stroke();};
 const label=(s,x,y,k,size=12)=>{ctx.fillStyle=k;ctx.font='bold '+size+'px sans-serif';ctx.fillText(s,x,y);};
 const p=(n)=>{const t=Math.sin(n*132.8+4.35)*7821.53;return t-Math.floor(t);};
 if(type==='freight'){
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
 else if(type==='leaf'){
  for(let i=0;i<370;i++){const x=p(i)*S,y=p(i+510)*S;rect(x,y,1+p(i+800)*4,1.3,i%2?'rgba(194,217,111,.24)':'rgba(37,76,38,.20)');}
  for(const side of [-1,1])for(let j=0;j<8;j++){const y=24+j*19;ctx.strokeStyle='rgba(202,217,126,.47)';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(S*.5,y+29);ctx.quadraticCurveTo(S*(.5+side*.14),y+22,S*(.5+side*(.27+.065*p(j))),y-8);ctx.stroke();}
  line(S*.5,S,S*.5,3,'rgba(211,223,150,.76)',3);
 }else if(['wood','brushed','paper','paint','weave','glass'].includes(type)){
  if(type==='wood'){for(let i=0;i<45;i++){ctx.strokeStyle=i%3?'rgba(77,49,26,.18)':'rgba(246,212,157,.28)';ctx.lineWidth=.75;ctx.beginPath();ctx.moveTo(0,i*4.7);ctx.bezierCurveTo(S*.26,i*4.7+7*p(i),S*.61,i*4.7-6*p(i+1),S,i*4.7+2);ctx.stroke();}}
  if(type==='brushed'||type==='weave')for(let i=0;i<S;i+=type==='weave'?3:2){line(0,i,S,i,'rgba(255,251,234,.11)');if(type==='weave')line(i,0,i,S,'rgba(36,39,37,.14)');}
  for(let i=0;i<450;i++)rect(S*p(2*i),S*p(2*i+1),1+(i%2),1,i%3?'rgba(35,45,41,.07)':'rgba(255,247,228,.13)');
 }else if(type==='holes'){for(let y=6;y<190;y+=10)for(let x=7+(y%20?4:0);x<190;x+=10){rect(x,y,3,3,'#19292c');rect(x,y+3,3,1,'#788788');}}
 else if(['label','medical','cold'].includes(type)){rect(7,7,178,178,base);rect(10,11,172,21,edge);label(type==='medical'?'MEDICAL SUPPLY':type==='cold'?'COLD CHAIN':'CARGO  /  01',17,27,base,14);if(type==='medical'){rect(16,46,46,46,edge);rect(24,65,30,8,base);rect(35,54,8,30,base);}else label(type==='cold'?'−18°':'↑ ↑',18,91,edge,42);for(let i=0;i<4;i++)rect(75,48+i*12,94-i*12,3,edge);for(let i=0;i<39;i++)rect(15+i*4.1,113,1+(i*3%4),35,edge);label('LEO   /   SERVICE',16,171,edge,12);}
 else if(type==='dial'){ctx.fillStyle='#e4e2d4';ctx.beginPath();ctx.arc(96,96,83,0,Math.PI*2);ctx.fill();for(let j=0;j<20;j++){let a=2.25+j*.24;line(96+62*Math.cos(a),96+62*Math.sin(a),96+75*Math.cos(a),96+75*Math.sin(a),edge,3);}line(96,96,135,57,'#ab6449',5);}
 else{rect(6,6,180,180,base);const c=edge;label(({trace:'BIO  /  OBS',nav:'ORB  /  NAV',schedule:'OPS  /  DESK',spectrum:'SYS  /  MON',circuit:'TEST  /  02'})[type],13,22,c,12);line(10,30,181,30,c,2);for(let x=15;x<185;x+=16)line(x,41,x,159,'rgba(183,218,209,.12)');for(let y=44;y<163;y+=15)line(10,y,182,y,'rgba(183,218,209,.15)');
  if(type==='nav'){for(let j=0;j<3;j++){ctx.beginPath();ctx.strokeStyle=c;ctx.ellipse(98,99,63-j*13,31-j*4,-.45,0,Math.PI*2);ctx.stroke();}rect(137,70,5,5,'#edba73');}
  else if(type==='schedule'){for(let j=0;j<5;j++){rect(14,48+j*22,20,5,'#b7a178');rect(41,48+j*22,48+j*9,4,c);rect(139,48+j*22,30,4,c);}}
  else if(type==='spectrum'){for(let j=0;j<21;j++){let h=22+p(j)*70;rect(16+7.8*j,150-h,4,h,c);}}
  else if(type==='circuit'){for(let j=0;j<14;j++){let x=16+p(j)*133,y=48+p(j+33)*90;line(x,y,x+14,y,c);line(x+14,y,x+14,y+18,c);rect(x-2,y-2,4,4,'#cfbe8a');}}
  else{let old=105;for(let j=0;j<42;j++){let y=105+[0,0,-7,9,-33,15,0,0,0][j%9];line(10+j*4,old,14+j*4,y,c,2);old=y;}}
  line(10,162,180,162,c);for(let j=0;j<7;j++)rect(13+j*12,172,7,4,j<4?c:'#718180');
 }
}
