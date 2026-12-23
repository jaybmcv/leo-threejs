import * as T from 'three';
import {line} from './liner-type.js';

// Copperplate-inspired fruit studies. The same signed illustrations appear
// on the sloped desk readers and the large plates along the teaching wall.
const fruit=[
 ['Orange','Citrus sinensis','#ffbd41','#ed802d','#a33f0f','Citrus','Segment','Peel'],
 ['Pear','Pyrus communis','#e7d779','#a1b451','#65702b','Pome','Core','Skin'],
 ['Apple','Malus domestica','#fca06a','#c14130','#741a25','Pome','Core','Skin'],
 ['Plum','Prunus domestica','#d097ac','#85537a','#3c2547','Stone fruit','Stone','Bloom']
];
const green='#204940',copper='#9b5636',tau=Math.PI*2;
export function plate(c,i){
 const [name,latin,light,body,dark,type,inside,skin]=fruit[i];
 let seed=i+26807;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function dot(x,y,r,ink){
  c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
 }
 function stroke(pts,width,ink){
  c.strokeStyle=ink;c.lineWidth=width;c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.stroke();
 }
 function leaf(x,y,a,l,w,k){
  c.save();c.translate(x,y);c.rotate(a);
  const g=c.createLinearGradient(0,-w,0,w);
  g.addColorStop(0,k?'#758448':'#95a350');g.addColorStop(.49,k?'#4a7345':'#618146');
  g.addColorStop(.51,k?'#2a5a45':'#3c6649');g.addColorStop(1,'#133934');
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.26*l,-w,.57*l,-w,l,-.22*w);
  c.bezierCurveTo(.6*l,.82*w,.24*l,1.01*w,0,0);c.fillStyle=g;c.fill();
  c.strokeStyle='#264c39';c.lineWidth=1.6;c.stroke();
  c.save();c.clip();
  for(let m=0;m<35;m++){
   const xx=m*l/37;
   for(const s of [-1,1])stroke([[xx,-.18*w*xx/l],[xx+l*.23,.75*w*s]],m%4?.9:1.7,m%4?'#e8df9638':'#d9df8d88');
  }
  c.restore();stroke([[1,0],[l*.63,-.09*w],[l,-.22*w]],1.6,'#cfca82');c.restore();
 }
 const paper=c.createRadialGradient(370,243,80,410,239,710);
 paper.addColorStop(0,'#fff5dd');paper.addColorStop(1,'#d9c7a7');c.fillStyle=paper;c.fillRect(0,0,1024,582);
 for(let j=0;j<9700;j++)dot(1024*rnd(),582*rnd(),rnd()*1.2,j%2?'#ffeec923':'#45391e12');
 for(const [r,k,d] of [[14,green,3],[21,copper,1]]){
  c.strokeStyle=k;c.lineWidth=d;c.strokeRect(r,r,1024-r*2,582-r*2);
 }
 for(const x of [35,989])for(const y of [35,547]){
  dot(x,y,6,copper);dot(x,y,3,'#f9e6bb');
 }
 const desk=(s,x,y,w,h,k,display=false)=>line(c,s,x,y,w,h,{align:'left',ink:k,display,track:display?0:.09});
 desk('LEO    /    ORCHARD',66,79,411,22,copper);
 desk(name,62,154,382,77,green,true);
 c.save();c.font='italic 32px Georgia, serif';c.fillStyle=green;c.fillText(latin,67,215);c.restore();
 stroke([[67,252],[359,252]],2,'#ab805a');
 for(const [j,[label,v]] of [['FORM',type],['SECTION',inside],['SURFACE',skin]].entries()){
  const y=297+j*54;
  desk(label,67,y,139,18,copper);desk(v,229,y,176,26,green,true);
 }
 desk('FIELD NOTES      /      0'+(i+1),68,508,366,22,green);
 stroke([[414,73],[414,505]],1.5,'#b1976b');
 const x=661,y=304;
 c.save();c.translate(x,y);c.rotate([.14,-.24,.091,-.13][i]);
 c.beginPath();c.moveTo(0,-68);c.bezierCurveTo(-43,-166,13,-224,92,-239);c.lineWidth=11;c.strokeStyle='#734827';c.stroke();
 stroke([[-4,-111],[-18,-167],[1,-206],[58,-233]],2,'#b18451');
 leaf(-15,-167,-2.8,182,65,true);leaf(21,-215,.009,202,60,false);
 leaf(-97,-96,-2.01,113,42,true);leaf(41,-157,-.23,203,76,true);
 leaf(-101,34,2.07,166,57,true);
 c.strokeStyle='#93663a';c.lineWidth=3;c.beginPath();
 if(i===1){
  c.moveTo(0,-169);c.bezierCurveTo(68,-172,49,-100,100,-38);c.bezierCurveTo(194,78,109,151,0,151);
  c.bezierCurveTo(-112,151,-196,80,-100,-38);c.bezierCurveTo(-51,-106,-66,-173,0,-169);
 }else if(i===2){
  c.moveTo(0,-118);c.bezierCurveTo(112,-181,178,-64,130,49);c.bezierCurveTo(71,183,43,122,0,129);
  c.bezierCurveTo(-56,119,-64,177,-132,48);c.bezierCurveTo(-184,-86,-105,-172,0,-118);
 }else c.ellipse(0,0,i===0?146:122,148,0,0,tau);
 c.closePath();
 const f=c.createRadialGradient(-56,-69,14,0,4,160);f.addColorStop(0,light);f.addColorStop(.67,body);f.addColorStop(1,dark);
 c.fillStyle=f;c.fill();c.stroke();c.save();c.clip();
 for(let j=0;j<46;j++){
  c.beginPath();c.ellipse(0,0,155-j*2.25,158-j*.77,0,.21,2.72);
  c.strokeStyle='#371b0e30';c.lineWidth=1.2;c.stroke();
 }
 for(let j=0;j<4900;j++)dot(310*rnd()-155,333*rnd()-174,rnd()*1.51+.35,j%2?'#fff2bc46':'#45211540');
 c.restore();
 c.beginPath();c.moveTo(-122,-23);c.quadraticCurveTo(-120,-56,-85,-79);
 c.strokeStyle='#fffbd679';c.lineWidth=7;c.stroke();c.restore();
 // Smaller cross section to the right, with a separate peel and pith ring.
 c.save();c.translate(874,393);c.rotate(.18);c.scale(i?1:1.13,1.16);
 dot(0,0,77,dark);dot(0,0,74,body);dot(0,0,69,i===3?'#e5be62':'#fff0bd');
 if(i===0){
  for(let j=0;j<10;j++){
   c.rotate(tau/10);c.fillStyle=j%3?'#f3a02c':'#fabc43';c.beginPath();c.moveTo(9,1);
   c.arc(0,0,64,.034,.584);c.fill();
   for(let t=0;t<6;t++)stroke([[15,t*1.71],[57,t*5.87]],1,'#fff1b07d');
  }
 }else if(i===3){
  c.beginPath();c.ellipse(0,0,19,34,.24,0,tau);c.fillStyle='#92462b';c.fill();
  for(let k=0;k<5;k++)stroke([[-7+k*3,-22],[-10+k*3,9],[-6+k*3,21]],1.8,'#cf9553');
 }else{
  for(let j=0;j<5;j++){
   c.rotate(tau/5);c.beginPath();c.ellipse(0,17,5,10,-.17,0,tau);c.fillStyle='#744129';c.fill();
   stroke([[0,8],[12,20],[0,40],[-12,18],[0,8]],1.5,'#be8a48');
  }
 }
 c.restore();
 stroke([[459,513],[953,513]],1.6,'#b6a076');desk('FRUIT     /     SECTION',754,535,197,14,copper);
}
export function botanicalMap(make){
 const canvas=make?.()||globalThis.document?.createElement('canvas');
 if(!canvas)return;
 canvas.width=2048;canvas.height=1164;const c=canvas.getContext('2d');
 for(let j=0;j<4;j++){
  c.save();c.translate((j%2)*1024,(j>>1)*582);c.beginPath();c.rect(0,0,1024,582);c.clip();
  plate(c,j);c.restore();
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return new T.MeshBasicMaterial({map,toneMapped:false});
}
