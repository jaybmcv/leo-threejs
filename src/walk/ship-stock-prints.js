import {artSheet,artwork,fixtures} from './ship-workroom-prints.js';
import {stock} from './ship-stock-fittings.js';

const palette={blue:['#193448','#91cfdf'],green:['#124642','#b1dfbd'],red:['#632f39','#ffbea2'],bronze:['#343b40','#eabc84']};
const paper='#fcf3df';
function emblem(g,k,tint){
 const {oval,path,rect,outline}=artwork(g);
 g.save();g.lineJoin='round';g.lineCap='round';
 if(k==='baggage'){
  outline(-102,-66,204,145,tint,6);outline(-35,-87,70,21,paper,5);
  for(const s of [-1,1]){rect(61*s-6,-66,12,145,tint);oval(75*s,89,7,7,paper);}
  outline(12,-39,29,43,paper,3);path([[27,-39],[46,-65]],paper,3);
 }else if(k==='medical'||k==='sterile'){
  oval(0,0,100,100,tint,4);oval(0,0,91,91,tint,2);
  for(let j=0;j<4;j++){path([[-21,-21],[-21,-66],[21,-66],[21,-21]],paper,6);g.rotate(Math.PI/2);}
 }else if(k==='water'||k==='air'){
  path([[0,-102],[-38,-51,-72,-8,-72,24],[-72,118,72,118,72,24],[72,-8,38,-51,0,-102]],tint,6);
  for(let i=0;i<3;i++)path([[-45,7+18*i],[-5,-20+18*i,10,31+18*i,44,7+18*i]],paper,4);
 }else if(k==='airlock'||k==='emergency'){
  for(const r of [100,54])oval(0,0,r,r,paper,4);
  for(let i=0;i<4;i++){g.rotate(Math.PI/2);rect(-18,54,36,45,tint);}
 }else if(k==='systems'||k==='grid'){
  for(let i=-1;i<=1;i++){
   path([[-87,-48*i],[-16,-48*i],[13,20-48*i],[87,20-48*i]],tint,6);
   for(const sign of [-1,1])oval(87*sign,(sign+1)*10-48*i,11,11,paper,5);
  }
 }else{
  for(const r of [101,75,34])oval(0,0,r,r,paper,3);
  for(let j=0;j<12;j++){g.rotate(Math.PI/6);oval(0,55,12,12,tint,4);rect(-5,83,10,10,tint);}
 }
 g.restore();
}
function stockPage(g,k,num,w,h){
 const [title,colour,...groups]=stock[k], [bg,tint]=palette[colour],{rect,path,word}=artwork(g);
 rect(0,0,w,h,bg);
 word('D'+'0'+num+'   /   LOGISTICS',41,50,tint,19,'mono');
 rect(40,74,w-80,2,tint);
 word(title,38,136,paper,45,'sans','600','left',434);
 g.save();g.translate(251,279);emblem(g,k,tint);g.restore();
 rect(40,411,w-80,2,tint);
 for(let i=0;i<3;i++){
  const y=458+i*45;
  word('0'+(i+1),42,y,tint,21,'mono');word(groups[i],114,y,paper,24);
  path([[416,y-8],[463,y-8]],tint,3);path([[452,y-17],[463,y-8],[452,y+1]],tint,3);
 }
}
export function stockPrints(ctx){
 const rows=fixtures(ctx,new Set(['P4_rack_back']),k=>!!stock[k]);
 if(!rows.length)return;
 const art=artSheet(ctx,'Ship_stock_banks',2048,2048);if(!art)return;
 const tiles=new Map(),nums=[];
 for(const {key,deck} of rows){
  if(tiles.has(key))continue;
  const idx=tiles.size,x=512*(idx%4),y=Math.floor(idx/4)*676;
  const [title,col]=stock[key],[bg,tint]=palette[col];
  const label=art.print(x,y,512,68,(g,w,h)=>{
   const {word,rect}=artwork(g);rect(0,0,w,h,bg);
   word('0'+deck,22,45,tint,25,'mono');
   rect(74,16,2,36,tint);word(title,101,46,paper,32,'sans','600','left',386);
  });
  const poster=art.print(x,y+72,512,596,(g,w,h)=>stockPage(g,key,deck,w,h));
  tiles.set(key,{poster,label});
 }
 for(let i=0;i<6;i++)nums.push(art.print(1536+156*(i%3),1430+127*Math.floor(i/3),150,122,(g,w,h)=>{
  const {rect,word}=artwork(g);rect(0,0,w,h,'#c49a62');word('0'+(i+1),w/2,88,'#18292c',80,'mono','700','center');
 }));
 for(const row of rows){
  const {label,poster}=tiles.get(row.key);
  art.face(row,[.004,1.197,-.685],1.824,.237,label);
  art.face(row,[-1.035,1.197,-.686],.247,.211,nums[row.n%6]);
  art.face(row,[0,-.019,.041],1.529,1.777,poster,1);
 }
 art.finish();
}
