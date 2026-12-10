import {artwork,artSheet,fixtures} from './ship-workroom-prints.js';
import {botany} from './ship-plant-cases.js';

const notes={
 radish:['Raphanus sativus','Red stems','TWIN LEAVES'],
 sorrel:['Oxalis acetosella','Three hearts','FOLDED LEAVES'],
 chestnut:['Agaricus bisporus','Chestnut cap','WOODLAND'],
 oyster:['Pleurotus ostreatus','Pearl fans','WOODLAND'],
 butterhead:['Lactuca sativa','Butterhead','NESTED LEAVES'],
 sage:['Salvia officinalis','Silver sage','VELVET LEAVES'],
 mint:['Mentha spicata','Spearmint','TOOTHED LEAVES'],
 basil:['Ocimum basilicum','Sweet basil','PAIRED LEAVES']
};
const paper='#efe7cb',gold='#d2aa67';
function plate(g,key,j){
 const {rect,word,oval,path,outline}=artwork(g),[,,base,ink]=botany[key];
 const [latin,title,tag]=notes[key];
 rect(0,0,976,544,base);outline(18,18,940,508,'#d6cc9a88');
 rect(476,20,480,504,paper);
 word('L E O    /    0 3',56,82,ink,24,'mono');rect(56,114,376,2,ink);
 word('Botanical plates',55,163,paper,22,'serif','italic');
 word(title,49,246,paper,61,'serif','normal','left',401);
 word(latin,54,294,ink,28,'serif','italic');
 rect(56,358,39,3,gold);word(tag,56,403,paper,22,'mono','normal');
 word('FIELD COLLECTION     '+String(j+1).padStart(2,'0'),55,483,ink,19,'mono');
 g.save();g.translate(714,274);g.lineCap='round';
 const olive='#335c43',line='#38513a',sun=key==='radish'||key==='sorrel'?'#e28661':'#e3bb68';
 oval(0,0,180,180,sun);oval(0,0,201,201,'#ae986e',1.5);oval(0,0,209,209,'#ae986e',1);
 for(let k=0;k<60;k++){
  g.rotate(Math.PI/30);rect(-1,201,2,k%5===0?12:6,'#87684d');
 }
 function leaf(x,y,rot,len,span,fill){
  g.save();g.translate(x,y);g.rotate(rot);g.scale(span/60,len/140);
  const heart=key==='sorrel',broad=key==='butterhead';
  const shape=heart?[[0,1],[-93,-73,-42,-155,0,-104],[40,-156,93,-78,0,1]]:
   broad?[[0,0],[-35,-16,-66,-80,-47,-100],[-84,-135,-12,-148,-5,-130],[26,-154,86,-126,51,-93],[65,-61,21,-10,0,0]]:
   [[0,0],[-40,-11,-66,-78,0,-140],[66,-83,41,-20,0,0]];
  path(shape,fill,0,true);path(shape,line,1.4);
  path([[0,1],[7,-58,0,heart?-98:broad?-123:-133]],'#ead498',2.8);
  for(let i=0;i<6;i++){
   const b=-14-i*15,w=10+20*Math.sin(i*Math.PI/6);
   for(const s of [-1,1])path([[2,b],[s*w*.8,b-13,s*w,b-24]],'#ecdbaaab',1.25);
  }
  g.restore();
 }
 function mushroom(x,y,rot,scale,f){
  g.save();g.translate(x,y);g.rotate(rot);g.scale(scale,scale);
  const stem=[[-25,2],[-40,-54,-7,-87,-16,-142],[24,-145],[8,-92,49,-42,27,1],[1,19,-25,2]];
  path(stem,'#fff1cb',0,true);path(stem,'#763d2b',2);
  for(let i=-2;i<=2;i++)path([[10*i,-6],[11*i+8,-79,6*i,-128]],'#bc865e',1.6);
  const crown=f?[[0,-113],[-64,-154,-170,-198,-91,-221],[-27,-230,1,-189,73,-224],[150,-221,119,-149,0,-113]]:
   [[-105,-135],[-88,-255,88,-261,105,-135],[78,-105,-70,-108,-105,-135]];
  path(crown,f?'#d1c6ae':'#994f2c',0,true);path(crown,'#74442e',2);
  if(!f)oval(0,-135,103,15,'#edc993');
  for(let i=-9;i<=9;i++){
   const a=i*10.3;path([[0,-116],[a*.82,-141,a,f?-180-15*Math.sin(i): -136]],'#794930',1.6);
  }
  if(!f)for(let i=-5;i<6;i++)oval(i*12,-195+.81*i*i,2.1,3.1,'#f6d5a5');
  g.restore();
 }
 if(key==='chestnut'||key==='oyster'){
  mushroom(-32,95,-.33,1.05,key==='oyster');mushroom(4,143,.50,1.04,key==='oyster');
  mushroom(-18,161,-.62,.63,key==='oyster');
 }else if(key==='butterhead'){
  for(let i=0;i<16;i++)leaf(0,66-i*2,Math.sin(i*2.4)*(i<8?1.6:1.24),i<8?181:159-i*3,103,i%2?'#769343':'#507845');
 }else{
  const narrow=key==='sage',sprout=key==='radish'||key==='sorrel';
  path([[-37,177],[42,22,-42,-48,2,-107]],sprout?'#7a3541':olive,9);
  for(let i=0;i<3;i++)for(const s of [-1,1]){
   const x=8-i*5,y=98-i*72+6*s;
   path([[x-8,y+8],[s*40,y-28]],line,5);
   leaf(s*26,y-15,s*(1.46-i*.34),133-i*9,narrow?37:68,[olive,'#608542','#416b55','#729357'][(i+s+2)%4]);
  }
  leaf(-3,-70,.12,112,46,key==='sorrel'?'#853746':olive);
 }
 g.restore();
}
export function botanicalPrints(ctx){
 const rows=fixtures(ctx,new Set(['P4_rack_back']),k=>botany[k]);
 if(!rows.length)return;
 const sheet=artSheet(ctx,'Ship_botanical_collection',2048,2784);if(!sheet)return;
 const marks={},numbers=[];
 for(const [j,[key,[,,bg,fg,title]]] of Object.entries(botany).entries()){
  const rear=sheet.print(1024*(j%2),550*(j>>1),976,544,g=>plate(g,key,j));
  const front=sheet.print(1024*(j%2),2200+119*(j>>1),866,104,g=>{
   const {rect,word,oval}=artwork(g);rect(0,0,866,104,bg);oval(55,52,29,29,fg,2);
   word(String(j+1).padStart(2,'0'),55,63,fg,32,'mono','600','center');
   word(title,118,73,paper,56,'serif','normal');word('D 03',829,63,fg,29,'mono','600','right');
  });
  marks[key]={rear,front};
 }
 for(let j=0;j<26;j++)numbers.push(sheet.print(75*j,2700,70,72,g=>{
  const {rect,word}=artwork(g);rect(0,0,70,72,'#1a3236');
  word(String(j+1).padStart(2,'0'),35,52,paper,44,'mono','600','center');
 }));
 const totals={};
 for(const row of rows){
  const {rear,front}=marks[row.key];
  sheet.face(row,[0,.153,.17],1.98,1.103,rear,1);
  sheet.face(row,[0,1.239,-.759],1.55,.178,front);
  sheet.face(row,[-.996,1.24,-.773],.144,.144,numbers[row.n%26]);
  totals[row.id]=(totals[row.id]||0)+1;
 }
 ctx.stats.herbarium=totals;sheet.finish();
}
