// One cut-paper coast running through the three consultation room frames.
// All the silhouette edges are drawn in continuous image space, including
// the reflections and the reed beds at the two outer ends.
export function coast(c,w,h){
 let state=8237;
 const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const tau=Math.PI*2;
 const oval=(x,y,a,b,tilt,k)=>{
  c.beginPath();c.ellipse(x,y,a,b,tilt,0,tau);c.fillStyle=k;c.fill();
 };
 function sky(y,z,inks){
  const g=c.createLinearGradient(0,y,0,z);
  inks.forEach((k,i)=>g.addColorStop(i/(inks.length-1),k));
  c.fillStyle=g;c.fillRect(0,y,w,z-y);
 }
 sky(0,h,['#719897','#deceab','#fff0cd','#edc593','#779599']);
 const sunX=914,sunY=174;
 const halo=c.createRadialGradient(sunX,sunY,68,sunX,sunY,322);
 halo.addColorStop(0,'#fff2c2a0');halo.addColorStop(1,'#fde8b000');
 oval(sunX,sunY,331,332,0,halo);oval(sunX,sunY,77,77,0,'#fff7d5');
 for(let i=0;i<54;i++)oval(rnd()*w,44+rnd()*132,18+rnd()*151,1+rnd()*3,0,'#fff4d63a');
 const lake=257;
 function ridge(i,k){
  c.beginPath();c.moveTo(0,lake);
  for(let x=0;x<=w;x+=2){
   const a=x*.005+2.1*i;
   const y=168+i*26+29*Math.sin(a)+22*Math.cos(1.72*a)+9*Math.cos(4.14*a)+
    4*Math.sin(13.8*a)+1.6*Math.sin(32.3*a)+rnd()*2+56*Math.exp(-(((x-908)/198)**2));
   c.lineTo(x,y);
  }
  c.lineTo(w,lake);c.lineTo(w,h);c.lineTo(0,h);c.closePath();
  c.fillStyle=k;c.fill();c.strokeStyle='#f3d49d';c.lineWidth=1.3;c.stroke();
 }
 ['#c5b99a','#9da899','#638988','#397375'].forEach((k,i)=>ridge(i,k));
 sky(lake,h,['#e9cea3','#b6bbab','#6d9c9e','#2b5e67']);
 for(let j=0;j<1220;j++){
  const y=lake+Math.pow(rnd(),1.4)*(h-lake),x=w*rnd(),d=y-lake;
  c.fillStyle=rnd()<.5?'#f9e3b957':'#385c6250';
  c.fillRect(x,y,6+rnd()*65,.65+d*.005);
  if(j%4===0){c.fillStyle='#fff1bfad';c.fillRect(910+(rnd()-.55)*(75+d*.94),y,4+38*rnd(),.7+d*.009);}
 }
 function pine(x,y,len,k){
  c.fillStyle=k;c.fillRect(x-len*.017,y-len,len*.034,len*1.02);
  for(let i=0;i<8;i++){
   const a=y-len*(1-i*.1),r=len*(.04+i*.024);
   c.beginPath();c.moveTo(x,a);c.lineTo(x-r,a+.23*len);c.lineTo(x+.94*r,a+.215*len);c.fill();
  }
 }
 function bank(x,y,len,hgt,k,n){
  oval(x,y,len,hgt,0,k);
  for(let i=0;i<n;i++){
   const t=rnd()*2-1;
   pine(x+t*len,y-hgt*.7,(11+rnd()**2*87)*(1-t*t)+7,k);
  }
  for(let i=0;i<24;i++)oval(x+(rnd()-.5)*len*1.7,y+hgt+1+11*rnd(),rnd()*len*.13,.87,0,k);
 }
 bank(310,276,377,7,'#3b6969',92);bank(1586,297,228,8,'#336165',53);
 bank(31,333,431,25,'#1d525a',73);bank(1988,359,362,17,'#20484f',93);
 for(const x of [105,282,1893,1988])pine(x,346,170+rnd()*104,'#1c4246');
 for(let i=0;i<12;i++){
  const x=1110+33*i,y=142-i*6+28*Math.sin(i*.51)+rnd()*25,s=.49+rnd()*.61;
  c.strokeStyle='#254951';c.lineWidth=s*2.61;c.beginPath();c.moveTo(x-16*s,y-s*7);
  c.quadraticCurveTo(x-5*s,y-s*6,x,y);c.quadraticCurveTo(x+4*s,y-s*10,x+18*s,y-s*11);c.stroke();
 }
 // Broad strokes printed over finer short marks add a paper grain at arm's reach.
 for(let i=0;i<24500;i++){
  c.fillStyle=i%2?'#fff2cf16':'#1429360e';c.fillRect(rnd()*w,rnd()*h,rnd()*4+.4,rnd()*1.4+.3);
 }
 for(const side of [-1,1]){
  const x0=side===1?w:0;
  for(let i=0;i<95;i++){
   const x=x0-side*rnd()*520,t=(1-Math.abs(x-x0)/570),a=(rnd()-.5)*1.33;
   const l=t*(31+87*rnd()),end=x+Math.sin(a)*l;
   c.strokeStyle=i%6?'#254745':'#c3985e';c.lineWidth=1.4;
   c.beginPath();c.moveTo(x,h);c.quadraticCurveTo(x,h-l*.74,end,h-l);c.stroke();
   oval(end,h-l,3,11,-a,i%5?'#223f40':'#dfaa62');
  }
 }
}
