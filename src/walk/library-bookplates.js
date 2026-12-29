import {Color} from 'three';
import {reduceAtMip} from './print-distance.js';
import {paint,fonts} from '../album.js';

// The top ten bands are the existing stack titles. The remaining
// cells carry ten subject plates, two tickets and twelve cloth boards.
// Binding art uses the original 96 by 384 cells on both rows.
export const titleHeight=1680, sheetHeight=2736;
export const cloth=['#762132','#233650','#245455','#994633','#a9824b','#36454d',
 '#975d30','#5c3023','#42578b','#648177','#905727','#165049'];
// Preserve the printed cover at reading distance. When its gold rules
// no longer separate, let the hardware filter five to nine neighbouring
// books together. Both rows use the same source image. They differ only
// in the colour of the last few mips, taken from the actual bindings.
const dyes=cloth.map(hex=>new Color(hex));
const cool=({r,b})=>b>r;
export function fileCloth(spines,first){
 const {p,uv}=spines;
 const count=(uv.length-first)/8;
 const n=count<17?2:3;
 for(let i=0;i<n;i++){
  const begin=first+Math.round(count*i/n)*8,end=first+Math.round(count*(i+1)/n)*8;
  let area=0;
  for(let j=begin;j<end;j+=8){
   const k=j*1.5;
   const page=Math.abs((p[k+3]-p[k])*(p[k+7]-p[k+1]));
   area+=cool(dyes[Math.floor(uv[j]*cloth.length)])?page:-page;
  }
  const half=area>0?0:1;
  for(let j=begin+1;j<end;j+=2)uv[j]=(uv[j]+half)*.5;
 }
}
export function spineLevels(sheet,paper){
 // Linear averaging of the binding cloth, sparing enough of each
 // book's own colour to keep the little changes of height legible.
 const levels=[sheet];
 const ink=[false,true].map(c=>{
  const chosen=dyes.filter(v=>cool(v)===c);
  const base=chosen.reduce((a,b)=>a.add(b),new Color(0)).multiplyScalar(1/chosen.length);
  // 8 px of backstrip, four foil rules, imprint and volume number.
  return '#'+base.lerp(new Color(paint.ink),8/96).lerp(new Color(paint.sand),.056).getHexString();
 });
 let prev=0;
 for(let i=1;i<=Math.floor(Math.log2(sheet.width));i++){
  const m=paper();m.width=sheet.width>>i;m.height=Math.max(1,sheet.height>>i);
  const g=m.getContext('2d');
  g.drawImage(levels.at(-1),0,0,m.width,m.height);
  // One cloth cell is 96 by 384 px. The smallest line of title is
  // 18 texels high. Filter the row once as it shrinks below 3 px.
  const blend=.88*reduceAtMip(18,i);
  if(blend>prev){
   g.globalAlpha=(blend-prev)/(1-prev);
   prev=blend;
   for(let j=0;j<2;j++){
    g.fillStyle=ink[j];
    g.fillRect(0,j*m.height/2,m.width,m.height/2);
   }
  }
  levels.push(m);
 }
 return levels;
}
export const plateCell=i=>[384*(i%4),titleHeight+256*Math.floor(i/4),384,256];
export const clothCell=i=>[256*(i%6),2448+144*Math.floor(i/6),256,144];
const folio=i=>String(i+1).padStart(2,'0');

function vignette(g,i){
 const dark=paint.ink,light=paint.chalk;
 const accent=[paint.ochre,paint.teal,paint.oak,paint.lavender,paint.frost][i%5];
 const line=(path,style=dark,w=4)=>{
  g.beginPath();g.strokeStyle=style;g.lineWidth=w;
  path.forEach(([x,y])=>g.lineTo(x,y));g.stroke();
 };
 const oval=(x,y,r,ink,h=r,turn=0,pen=0)=>{
  g.beginPath();g.ellipse(x,y,r,h,turn,0,Math.PI*2);
  if(pen){g.lineWidth=pen;g.strokeStyle=ink;g.stroke();}
  else{g.fillStyle=ink;g.fill();}
 };
 g.save();g.translate(192,94);
 g.lineJoin='round';
 // Astronomy, exploration, history, culture and science.
 if(i===0){
  oval(-19,1,58,dark);oval(-5,-10,49,light);
  oval(1,1,108,dark,23,-.36,4);oval(71,-42,12,accent);oval(-106,6,6,dark);
 }else if(i===1){
  oval(23,-8,55,accent);line([[-117,41],[-45,-26],[-2,7],[25,-12],[102,44]],dark,8);
  line([[-105,52],[99,52]]);line([[-46,-23],[-46,-62],[-8,-56],[-44,-46]]);
 }else if(i===2){
  oval(-5,4,58,accent);
  for(const s of [-1,1]){
   line([[-57,63*s],[57,63*s]],dark,8);
   line([[-44,55*s],[-41,33*s],[0,0],[41,33*s],[44,55*s]],dark,5);
  }
  line([[-18,-26],[0,-10],[21,-26]],dark,6);line([[0,3],[0,41]]);
  line([[-27,47],[0,38],[27,47]],dark,7);
 }else if(i===3){
  for(const s of [-1,1])oval(42*s,-13,20,dark,31,0,7);
  oval(0,11,42,dark,48);line([[-18,-24],[-18,-53],[18,-53],[18,-24]],dark,9);
  line([[-29,-53],[29,-53]],dark,9);line([[-23,61],[23,61]],dark,9);
  line([[-39,1],[-19,13],[0,1],[19,13],[39,1]],accent,6);
 }else if(i===4){
  oval(-4,0,16,dark);
  for(let a of [-.73,.73])oval(0,0,91,dark,26,a,4);
  oval(61,-36,10,accent);oval(21,47,9,dark);oval(-67,-58,6,dark);
 // Art, cartography, literature, nature and engineering.
 }else if(i===5){
  oval(-18,1,54,dark);oval(18,1,54,accent);
  line([[-84,51],[0,-61],[84,51],[-84,51]],dark,5);
 }else if(i===6){
  oval(0,0,49,accent);oval(0,0,58,dark,58,0,3);
  for(let j=0;j<4;j++){line([[0,-68],[13,-9],[0,0],[0,-68]],dark,5);g.rotate(Math.PI/2);}
 }else if(i===7){
  for(let s of [-1,1]){
   line([[0,46],[s*39,28],[s*84,28],[s*84,-50],[s*39,-50],[0,-32],[0,46]],dark,6);
   for(let j=-29;j<26;j+=17)line([[s*15,j+9],[s*46,j],[s*68,j]],dark,3);
  }
 }else if(i===8){
  for(let j=0;j<4;j++)for(const s of [-1,1])
   oval((3-j)*10+s*(19+j*3)-18,-44+j*24,23+j*4,j===1?paint.pine:dark,9,s*.6);
  line([[-28,63],[21,-59]]);
 }else{
  oval(-29,0,46,dark);oval(-29,0,25,light);
  for(let j=0;j<10;j++){
   const a=j*Math.PI/5;
   line([[-29+41*Math.cos(a),41*Math.sin(a)],[-29+58*Math.cos(a),58*Math.sin(a)]],dark,15);
  }
  line([[-29,0],[72,-24]],dark,14);oval(72,-24,22,accent);oval(72,-24,10,dark);
 }
 g.restore();
}

// On a phone each strip holds three tickets over three cloth dyes.
// Print into the destination, with no full-size intermediate.
export function pressBookplates(g,sections,row=null){
 const phone=row!==null;
 const slot=i=>!phone||Math.floor(i/3)===row;
 function start(i){
  g.save();
  if(phone){
   g.translate(6+168*(i%3),2);
   g.scale(160/384,108/256);
  }else g.translate(...plateCell(i).slice(0,2));
 }
 const rect=(ink,x,y,w,h)=>{g.fillStyle=ink;g.fillRect(x,y,w,h);};
 const rule=(ink,x,y,w,h,n)=>{g.strokeStyle=ink;g.lineWidth=n;g.strokeRect(x,y,w,h);};
 function type(font,col,text,x,y,w){
  g.textAlign='center';g.fillStyle=col;g.font=font;g.fillText(text,x,y,w);
 }
 cloth.forEach((ink,i)=>{
  if(!slot(i))return;
  if(phone){
   rect(ink,6+168*(i%3),112,160,16);
   return;
  }
  g.save();g.translate(...clothCell(i).slice(0,2));
  rect(ink,0,0,256,144);rule(paint.ink,3,3,250,138,5);
  for(const a of [12,240]){rect(paint.ink,a,0,4,144);rect(paint.oak,a<120?a+5:a-3,0,2,144);}
  rule(paint.oak,23,11,210,122,2);
  for(let s of [-1,1])for(let t of [-1,1]){
   g.save();g.translate(128+102*s,72+59*t);g.scale(-s,-t);
   rect(paint.oak,0,0,17,3);rect(paint.oak,0,0,3,12);g.restore();
  }
  type('bold 26px '+fonts.label,paint.chalk,folio(i),128,79,67);
  for(let x of [67,157])rect(paint.oak,x,69,32,2);
  g.restore();
 });
 sections.forEach((title,i)=>{
  if(!slot(i))return;
  start(i);
  rect(paint.chalk,0,0,384,256);
  rule(paint.ink,8,8,368,240,5);
  vignette(g,i);rect(paint.ink,34,174,316,3);
  type('800 44px '+fonts.title,paint.ink,title.toUpperCase(),192,226,317);
  g.restore();
 });
 for(let i=10;i<12;i++){
  if(!slot(i))continue;
  start(i);
  rect(paint.paper,0,0,384,256);rule(paint.walnut,8,8,368,240,4);
  if(i===10){
   type('800 38px '+fonts.label,paint.ink,'ON LOAN',195,56,332);
   for(let j=0;j<4;j++)rect(paint.plum,23,75+j*44,338,3);
   rect(paint.plum,137,77,3,155);
   type('bold 31px '+fonts.label,paint.walnut,'02 / 16',83,109,98);
   g.translate(241,151);g.rotate(-.13);
   rule(paint.pine,-113,-37,226,74,6);
   type('bold 39px '+fonts.title,paint.pine,'RETURNED',0,14,196);
  }else{
   rect(paint.ink,7,7,370,87);
   type('bold 49px '+fonts.title,paint.paper,'REFERENCE',192,67,328);
   for(let j=0;j<32;j++)rect(paint.walnut,58+j*8,116,2+(j*11%5),51);
   type('bold 38px '+fonts.label,paint.ink,'D16   /   07',192,218,312);
  }
  g.restore();
 }
}
