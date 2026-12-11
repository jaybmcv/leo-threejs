import * as T from 'three';

// Twelve original plates on one sheet. Draw once, without external assets
// or per-frame canvas work. Leave a bleed margin around each print.
const tau=Math.PI*2;
export const sheetHeight=3072+3*128;
const captions=['Rust and brass','Tidal lock','Sunward','Polar night','Red shift','Tide jar','Hourglass','Night vessel','Still water','Reed vase','Camellia','Ivory bloom'];
const names=['The red coast','Blue hour','The long thaw','Sea of glass','Citrus','Field pea','Camellia','Wild oat','Orbit and period','Lunar phases','Harmonic series','Celestial sphere'];
export function printSheet(canvasFactory){
 const sheet=canvasFactory?.()||globalThis.document?.createElement('canvas');if(!sheet)return;
 sheet.width=2048;sheet.height=sheetHeight;
 const c=sheet.getContext('2d');
 let seed=723;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function stroke(color,w=1){c.strokeStyle=color;c.lineWidth=w;c.stroke();}
 function fill(color){c.fillStyle=color;c.fill();}
 function dot(x,y,r,color){c.beginPath();c.arc(x,y,r,0,tau);fill(color);}
 function arc(x,y,rx,ry,rot,color,width=1){c.beginPath();c.ellipse(x,y,rx,ry,rot,0,tau);stroke(color,width);}
 function line(x,y,u,v,k,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);stroke(k,w);}
 function label(txt,x,y,size,color){c.fillStyle=color;c.font='600 '+size+'px "Segoe UI", sans-serif';c.fillText(txt,x,y);}
 function coast(i){
  const [sky,haze,sun,mid,shade]=[
   ['#301f43','#f69058','#ffe5a2','#aa4535','#2a2030'],['#112437','#50adba','#faf7cd','#165267','#081b29'],
   ['#23374d','#dfada4','#ffddbe','#566583','#172b49'],['#1a3347','#dfc487','#fff6ca','#337377','#102d34']
  ][i];
  const g=c.createLinearGradient(0,0,0,510);[sky,haze,mid,shade].forEach((q,j)=>g.addColorStop([0,.6,.68,1][j],q));
  c.fillStyle=g;c.fillRect(0,0,1024,512);
  for(let n=0;n<260;n++)dot(random()*1024,random()*218,.35+random()**5*1.65,'#fff6ddad');
  const x=[680,338,580,390][i],y=[200,169,135,196][i],r=[120,91,68,126][i];
  dot(x,y,r,sun);arc(x,y,r+13,r+13,0,sun,1.4);arc(x,y,r+25,r+25,0,sun);
  if(i===2||i===1)arc(x,y,211,18,-.23,sun,3);
  if(i===3)dot(x+49,y-22,r*.87,sky);
  for(let n=0;n<68;n++){const u=random()*990,v=148+random()*115;line(u,v,u+random()*170,v,'#fff8d32b',random()*4);}
  for(let j=0;j<5;j++){
   const chain=[];
   for(let u=-10;u<1040;u+=5){
    const a=u*.011+j*11+i*3.9;
    const v=213+j*34-(1-Math.exp(-Math.abs(u-x)/245))*(48+46*Math.sin(a*.52)+31*Math.cos(a)+11*Math.sin(a*4)+4*Math.cos(a*9)+random()*4);
    chain.push([u,v]);
   }
   c.beginPath();c.moveTo(-10,331+j*4);for(const pt of chain)c.lineTo(...pt);c.lineTo(1040,331+j*4);
   c.globalAlpha=.49+j*.12;fill(j>2?shade:mid);c.globalAlpha=1;
   for(let q=1;q<chain.length;q++){const [u,v]=chain[q];if(v<300&&v<chain[q-1][1])line(u,v,u-17,v+18,'#ffddb630',2);}
  }
  for(let n=0;n<1420;n++){const y=350+random()*162,u=random()*1024;line(u,y,u+random()*42,y,Math.abs(u-x)<random()*(y-294)?sun+'9f':(n%2?shade+'77':haze+'52'),1+random()*2);}
  for(const side of [0,1]){
   c.beginPath();c.moveTo(side*1024,520);
   for(let j=0;j<=54;j++)c.lineTo(side*1024+(side?-1:1)*j*(side?5:7),352+Math.sin(j*.29)*6+random()*11+2.86*j);
   fill(shade);
  }
 }
 function garden(i){
  const colors=['#eda437','#83b997','#e37b6c','#e7c57c'],ink=['#123b39','#172f36','#402439','#1d3e47'][i];
  c.fillStyle=ink;c.fillRect(0,0,1024,512);
  arc(516,248,206,206,0,'#f5cf8055');arc(516,248,195,195,0,'#f5cf8055');
  for(let a=0;a<120;a++){const k=a*tau/120;line(516+199*Math.cos(k),248+199*Math.sin(k),516+204*Math.cos(k),248+204*Math.sin(k),'#ffe9bc99');}
  function leaf(x,y,a,L,W,n,k){
   c.save();c.translate(x,y);c.rotate(a);
   for(const sign of [-1,1]){
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.19*L,sign*W,.63*L,sign*W,L,0);fill(sign>0?n:k);
    for(let j=1;j<=12;j++){
     const u=j/14;
     line(u*L,0,(u+.08)*L,sign*.62*W*Math.sin(u*3.14),'#fff4be55',1.35);
    }
   }
   line(0,0,L,0,'#e7d199',1.5);c.restore();
  }
  for(let j=0;j<4;j++){
   const x=218+j*174,base=444-j*13;
   c.beginPath();c.moveTo(x,base);c.quadraticCurveTo(x+13,base-109,x+173,base-316);stroke('#d4c592',4);
   for(let k=1;k<7;k++){
    const t=k/7,x0=x+26*t+147*t*t,y=base-218*t-98*t*t;
    leaf(x0,y,k%2?-.06:-2.21,75+random()*65,i===3?12:26+random()*20,k%2?'#3c7662':'#6b956e',k%2?'#96b878':'#acc897');
   }
   const u=x+173,v=base-316;
   if(i===0){dot(u,v+9,41,colors[i]);dot(u-11,v,26,'#ffcc6977');for(let k=0;k<130;k++){const a=tau*random(),r=random()*39;dot(u+Math.cos(a)*r,v+9+Math.sin(a)*r,1,'#ffedb099');}}
   else if(i===1){leaf(u,v,-.22,111,35,'#98b652','#bbca73');for(let k=1;k<=4;k++)dot(u+k*20,v-k*4.5,9,'#557953');}
   else if(i===2){for(let k=0;k<15;k++)leaf(u,v,k*2.4,69-2.8*k,28-k*.91,colors[i],'#faa99b');dot(u,v,11,'#f6c463');}
   else for(let k=0;k<12;k++)leaf(u-k*4.7,v+k*6.45,k%2?-.46:-1.62,38,10,colors[i],'#bd8642');
  }
 }
 function science(i){
  c.fillStyle=['#0c2a3a','#1a283e','#17363a','#13233a'][i];c.fillRect(0,0,1024,512);
  for(let j=0;j<32;j++){line(j*32,0,j*32,512,'#bfe4da19');line(0,j*32,1024,j*32,'#bfe4da19');}
  const gold='#f1cc88',white='#f5f3df',jade='#70cfba';
  for(let n=0;n<410;n++)dot(random()*1024,random()*512,random()*1.9,'#fff6dd76');
  if(i===0){
   for(let r=1;r<=7;r++){
    arc(455,248,r*64,r*26,-.24,r%2?gold:jade,1.6);
    const a=r*2.4,x=r*64*Math.cos(a),y=r*26*Math.sin(a);
    dot(455+.971*x+.238*y,248-.238*x+.971*y,5+r*1.63,r%2?white:jade);
   }
   dot(455,248,28,gold);
  }else if(i===1){
   for(let k=0;k<9;k++){
    const x=120+k*98,y=285-95*Math.sin(k*Math.PI/8);
    dot(x,y,39,'#0b1725');c.beginPath();c.arc(x,y,39,-Math.PI/2,Math.PI/2,k>4);
    c.ellipse(x,y,39*Math.abs(Math.cos(k*Math.PI/4)),39,0,Math.PI/2,1.5*Math.PI,k<2||k>=4&&k<=6);fill(white);
    arc(x,y,43,43,0,gold);label(String(k).padStart(2,'0'),x-10,y+76,15,gold);
   }
  }else if(i===2){
   for(let j=0;j<10;j++){c.beginPath();for(let x=0;x<=880;x++)c.lineTo(72+x,240+Math.sin(x*.0214)*Math.sin(x*.00357)*145*Math.cos(j*.29)+j*3);stroke(j%2?jade:gold,2.7);}
  }else{
   for(const x of [301,723]){
    for(let k=0;k<7;k++){arc(x,234,186,186*Math.cos(k*.246),.36,gold);arc(x,234,186,186*Math.cos(k*.246),1.93,jade);}
    for(let k=0;k<70;k++){const a=k*1.44,r=random()*176;dot(x+Math.cos(a)*r,234+Math.sin(a)*r,random()*3,white);}
   }
  }
 }
 for(let i=0;i<names.length;i++){
  c.save();c.translate(1024*(i%2),512*Math.floor(i/2));c.beginPath();c.rect(0,0,1024,512);c.clip();
  if(i<4)coast(i);else if(i<8)garden(i-4);else science(i-8);
  c.strokeStyle='#efcc8c99';c.lineWidth=2;c.strokeRect(25,25,974,462);
  c.fillStyle='#0b2026ed';c.fillRect(26,427,972,59);
  label(names[i],52,469,34,'#fff0ce');label('L E O     /     '+String(i+1).padStart(2,'0'),843,465,20,'#edc380');c.restore();
 }
 captions.forEach((title,i)=>{
  c.save();c.translate(512*(i%4),3072+128*Math.floor(i/4));c.fillStyle='#102c32';c.fillRect(0,0,512,128);
  label(String(i+1).padStart(2,'0'),28,80,42,'#ebc98b');line(101,25,101,103,'#c6a367',2);
  label(title,126,81,49,'#fcf2d9');c.restore();
 });
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return new T.MeshBasicMaterial({map,toneMapped:false});
}
