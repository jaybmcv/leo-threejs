import * as T from 'three';
import {poses} from './ship-movement-study.js';

// Different times of day along a continuous river. The horizon is drawn
// once and cut into frames only when mounted in the actual room.
const colourways=[
 ['#7199b1','#ffe2bc','#ffd48e','#eeb084','#b5745c','#805366','#433956','#252f45','#8b737c','#eed7ba'],
 ['#769d9e','#faf0cc','#f8e6a1','#bdcc9d','#83a58a','#517d73','#2d595a','#183843','#72a89b','#e2e7ca'],
 ['#282851','#aa829b','#f3ba9f','#bb8690','#745683','#4b4a75','#363562','#17233d','#786d98','#f7cba8']
];
const tau=Math.PI*2;
function hills(c,i,w,h){
 const [sky,mist,sun,far,a,b,d,ink,river,light]=colourways[i],night=i===2;
 let seed=i+2485791;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const u=h/350;
 const path=(pts,k)=>{
  c.fillStyle=k;c.beginPath();for(const xy of pts)c.lineTo(...xy);c.closePath();c.fill();
 };
 function oval(x,y,rx,ry,angle,k){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);c.fillStyle=k;c.fill();
 }
 function wash(y,height,stops){
  const g=c.createLinearGradient(0,y,0,y+height);
  for(const [at,k] of stops)g.addColorStop(at,k);
  c.fillStyle=g;c.fillRect(0,y,w,height);
 }
 function pine(x,y,size,k){
  path([[x-size*.024,y+2],[x,y-size],[x+size*.021,y+2]],k);
  for(let n=0;n<7;n++){
   const u=.11+n*.103,r=(.049+.133*u)*size,t=y-size*(1-u);
   path([[x,t-.12*size],[x-r,t+size*.166],[x-.18*r,t+size*.093],[x+.59*r,t+size*.155],[x+r,t+size*.167],[x+r*.57,t+size*.058]],k);
  }
 }
 wash(0,h,[[0,sky],[.52,mist],[.67,sun],[1,river]]);
 if(night)for(let j=0;j<530;j++)oval(rand()*w,rand()*h*.391,rand()*u+.46,u*.64,0,'#fffada98');
 const sunX=w*[.326,.598,.742][i],sunY=h*(night?.24:.36);
 const glow=c.createRadialGradient(sunX,sunY,h*.089,sunX,sunY,h*.49);
 glow.addColorStop(0,'#fff2b7a8');glow.addColorStop(1,'#fff8c800');
 c.fillStyle=glow;c.fillRect(0,0,w,h);
 oval(sunX,sunY,h*.116,h*.116,0,'#fff6cf');
 if(night)oval(sunX-h*.042,sunY-h*.025,h*.102,h*.102,0,'#7e6988');
 for(let j=0;j<76;j++){
  const x=rand()*w,y=(.06+rand()*.29)*h;
  for(let k=0;k<9;k++)oval(x+(rand()-.5)*h*.56,y+rand()*h*.027,h*(.035+.166*rand()),(.001+.004*rand())*h,0,'#fff5d928');
 }
 for(const [m,k] of [far,a,b,d].entries()){
  const row=[],f=.46+m*.083+rand()*.015;
  for(let t=0;t<=w+4;t+=3){
   const x=t/u+371*m+442*i;
   const ridge=.113*Math.sin(x*.0053)+.064*Math.sin(x*.0097)+.019*Math.sin(x*.031)+.012*Math.sin(.084*x);
   const y=h*(f+ridge*(1-m*.11)+.009*rand());row.push([t,y]);
   if(m===2&&rand()>.68)pine(t,y+3,rand()*h*.073,k);
   if(m===3&&rand()>.56)pine(t,y+3,h*(.013+rand()*.091),k);
  }
  path([...row,[w,h],[0,h]],k);
  if(!m)for(let x=0;x<row.length-50;x+=16){
   const [a,b]=row[x];
   path([[a,b],row[x+8],row[x+16],[a+h*.066,b+h*.136]],'#fff0ba30');
  }
 }
 const water=.741*h;
 wash(water,h-water,[[0,light],[.21,river],[1,b]]);
 for(let j=0;j<3200;j++){
  const t=rand(),x=rand()*w,y=water+t*(h-water);
  c.fillStyle=Math.abs(x-sunX)<h*(.079+t*.31)*rand()?'#fff9c2b5':j%2?'#172e511e':'#ffefcc53';
  c.fillRect(x,y,rand()*h*(.006+t*.113),rand()*u*1.66+.31);
 }
 // Three or four small, distinct islands per panel. Ground every foreground
 // tree on its own sliver of shore so no trunks float above the water.
 for(let j=0;j<(i===2?5:11);j++){
  const x=((j+.1+rand()*.86)/(i===2?5:11))*w,y=h*(.79+.18*rand()),r=h*(.15+.56*rand());
  const base=j%3?ink:d;
  oval(x,y,r,h*.014,0,base);
  for(let t=0;t<21;t++){
   const q=rand()*2-1;
   pine(x+r*.883*q,y,h*(.056+rand()*.41)*(1-.77*Math.abs(q)),base);
  }
  for(let t=0;t<25;t++)oval(x+r*(rand()-.5)*1.42,y+(.016+rand()*.068)*h,r*.18,rand()*u*.99,0,'#122d3a5e');
 }
 for(let i=0;i<6;i++){
  const x=w*(i+.671)/6,y=h*(.161+.122*rand());
  for(let j=0;j<4;j++){
   const v=x+h*.054*j,r=h*(j===2?.024:.014),t=y+Math.sin(j*2.4)*h*.032;
   c.strokeStyle=ink;c.lineWidth=u*1.26;c.beginPath();c.moveTo(v-r,t);
   c.quadraticCurveTo(v-r*.31,t-r*.34,v,t+r*.32);c.quadraticCurveTo(v+r*.4,t-r*.43,v+r,t-r*.13);c.stroke();
  }
 }
 for(let j=0;j<21400;j++) {c.fillStyle=j%2?'#12213415':'#fff4d318';c.fillRect(rand()*w,rand()*h,rand()*1.93,rand()*1.62);}
}
function study(c,j){
 const [name,...limbs]=poses[j],tone=['#226365','#a65239','#325a74','#235747'][j],ink='#153838';
 c.fillStyle='#f7efd9';c.fillRect(0,0,1024,588);
 c.strokeStyle=tone;c.lineWidth=3;c.strokeRect(18,18,988,552);
 c.fillStyle=tone;c.fillRect(53,64,6,91);c.font='600 23px Arial';c.fillText('M O V E M E N T     /     0 5',82,93);
 c.fillStyle=ink;c.font='bold 65px Georgia';c.fillText(name,78,161);
 c.fillStyle=tone;c.fillRect(79,199,306,3);c.font='600 24px Arial';c.fillText('Figure study    /    0'+(j+1),80,251);
 for(let i=0;i<4;i++){
  c.lineWidth=3;c.strokeStyle=i===j?tone:'#d6bf95';c.strokeRect(82+76*i,425,61,63);
  c.fillStyle=i===j?tone:'#8e7143';c.font='bold 23px monospace';c.fillText('0'+(i+1),99+76*i,465);
 }
 const x=712,scale=738;
 function point(a,b){return [x+a*scale,528-b*scale];}
 function circle(a,b,r,k){c.beginPath();c.arc(...point(a,b),r,0,tau);c.fillStyle=k;c.fill();}
 function segment(a,b,size,k){
  c.beginPath();c.moveTo(...point(...a));c.lineTo(...point(...b));c.lineWidth=size;c.strokeStyle=k;c.stroke();
 }
 c.lineCap='round';
 for(let i=0;i<11;i++){
  const v=.044*i;
  segment([-.22+v,.026],[-.22+v,.65],1,'#ddd2bb');
  segment([-.25,.033+v*1.39],[.25,.033+v*1.39],1,'#ddd2bb');
 }
 c.lineWidth=2;c.strokeStyle='#ceb584';c.beginPath();c.arc(...point(0,.34),220,0,tau);c.stroke();
 segment([-.254,.023],[.254,.023],4,ink);
 segment([0,.28],[0,.49],18,ink);
 segment([-.063,.425],[.063,.425],38,tone);segment([0,.313],[0,.41],51,tone);
 segment([-.036,.285],[.036,.285],28,ink);circle(0,.519,32,ink);
 for(const [i,[a,b,d]] of limbs.entries()){
  segment(a,b,i<2?24:21,ink);segment(b,d,i<2?19:16,ink);
  for(const pt of [a,b,d])circle(...pt,10,'#c88845');
  if(i<2)segment([d[0]-.011,d[1]+.004],[d[0]+.025,d[1]+.004],12,ink);
 }
}
const strips=[[0,303],[305,398],[705,726]];
export function artBand(index){return strips[index];}
export function galleryMaterial(make){
 const canvas=make?.()||globalThis.document?.createElement('canvas');if(!canvas)return;
 canvas.width=4096;canvas.height=2048;
 const c=canvas.getContext('2d');
 for(const [i,[y,h]] of strips.entries()){
  c.save();c.translate(0,y);c.beginPath();c.rect(0,0,4096,h);c.clip();hills(c,i,4096,h);c.restore();
 }
 for(let j=0;j<4;j++){
  c.save();c.translate(j*1024,1440);study(c,j);c.restore();
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return new T.MeshBasicMaterial({map,toneMapped:false});
}
