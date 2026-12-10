// Printed cotton, channel stitching and two companion landscape prints.
// These are drawn into the existing furniture atlas once, in template space.
export const cabinSwatches={
 garnet:['#a25236','#663929','landscape'],nocturne:['#285067','#172d3b','landscape'],
 ticking:['#abbca7','#78958c','cotton'],ribbing:['#38615a','#193d39','welt'],
 juniper:['#34625d','#1f403d','weave'],down:['#fff6e0','#dcd3c2','weave'],
 braid:['#335766','#204151','runner'],volumes:['#494942','#302e29','books']
};

export function drawCabinPrint(c,S,key,rect,line,p){
 const [a,b,type]=cabinSwatches[key];
 if(type==='landscape'){
  const red=key==='garnet';
  const sky=c.createLinearGradient(0,0,0,140);
  sky.addColorStop(0,red?'#34484b':'#122b45');sky.addColorStop(.76,red?'#e7a360':'#5d929a');sky.addColorStop(1,'#ffde9c');
  rect(0,0,S,S,sky);
  for(let i=0;i<72;i++)rect(p(80+i)*S,p(190+i)*86,.7,1.4,'#f5e5c1');
  const moon=(x,y,r)=>{c.fillStyle='#ffe1a3';c.beginPath();c.ellipse(x,y,r*.42,r,0,0,Math.PI*2);c.fill();};
  moon(red?136:49,58,red?21:33);moon(red?157:77,69,9);
  // Each stratum has an independent silhouette. The valley falls toward the light.
  const tones=red?['#edb575','#c87d4f','#ab5434','#693733','#3a2d32']:['#95babc','#62919a','#335c68','#234154','#162b3c'];
  for(let i=0;i<5;i++){
   c.fillStyle=tones[i];c.beginPath();c.moveTo(0,S);
   for(let x=0;x<=S;x+=2){
    const u=(red?x:S-x)/S,t=Math.abs(u-.59);
    const y=115+i*16-t*(110-i*12)+t*18*Math.sin(20*u+12*i)+Math.sin(u*33+i*2)*3+t*p(x+i)*10;
    c.lineTo(x,y);
   }c.lineTo(S,S);c.fill();
  }
  for(let i=0;i<1800;i++)rect(p(i)*S,p(i+709)*S,1.1,1.8,i%2?'rgba(254,224,171,.07)':'rgba(41,27,31,.07)');
  for(let j=0;j<4;j++){const r=5+j*2;c.strokeStyle='#f3e3c1';c.lineWidth=2.5;c.strokeRect(r,r,S-2*r,S-2*r);}
 }else if(type==='books'){
  for(let i=0;i<3;i++){
   const x=i*62+4;rect(x,1,60,190,['#934731','#2e5b54','#24384b'][i]);
   for(const y of [21,26,75,154,162])rect(x+3,y,54,2,'#c8a86b');
   for(const y of [42,47,53])rect(x+13,y,34,2,'#dcc890');
   rect(x+3,1,4,190,'rgba(255,233,184,.17)');rect(x+51,0,8,190,'rgba(12,14,16,.2)');
  }
 }else if(type==='welt'){
  for(let i=0;i<10;i++){
   const x=i*18.4+4,fill=c.createLinearGradient(x,0,x+18.4,0);
   for(const [t,k]of [[0,'#142e29'],[.09,b],[.34,'#426f65'],[.7,a],[1,b]])fill.addColorStop(t,k);
   rect(x,0,18.5,S,fill);
  }
  const glow=c.createRadialGradient(96,0,0,96,0,99);
  glow.addColorStop(0,'rgba(255,207,115,.51)');glow.addColorStop(1,'rgba(246,199,99,0)');rect(0,0,S,115,glow);
 }else if(type==='runner'){
  for(let y=0;y<S;y+=9)for(let x=-18;x<S;x+=18){line(x,y,x+9,y+2,'#385865',.8);line(x+9,y+2,x+18,y,'#385865',.8);}
  for(const x of [9,14,178,183])rect(x,0,1.7,S,'#b59f76');
  for(const y of [8,182])rect(9,y,174,1.6,'#b59f76');
 }else{
  for(let i=8;i<S;i+=16){line(i,0,i,S,'#e7e2c7',1.3);line(i-1.1,0,i-1.1,S,'rgba(51,79,76,.31)');}
 }
}
