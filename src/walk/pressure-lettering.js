import {paint as p,fonts} from '../album.js';

// Three things checked in the lock. The open collar, cam-and-ring seal
// and differential gauge read in silhouette before the words resolve.
function emblem(g,step){
 const disc=(x,y,r,ink)=>{g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=ink;g.fill();};
 const bar=(x,y,w,h,ink)=>{g.fillStyle=ink;g.fillRect(x,y,w,h);};
 const path=(d,ink)=>{g.fillStyle=ink;g.fill(new Path2D(d));};
 if(!step){
  path('M16 79V57Q18 10 62 10Q104 10 107 59L113 71L104 82V91L76 104H31L31 84Z',p.paper);
  path('M57 34Q84 29 101 40L107 62L97 79L70 81Q55 77 54 59Z',p.ink);
  path('M63 39Q83 36 99 43L102 57L66 62Z',p.teal);
  path('M69 40L76 39L65 56L64 46Z',p.opal);
  disc(40,64,16,p.ink);disc(40,64,9,p.teal);
  bar(19,91,71,5,p.ink);bar(23,104,66,6,p.teal);
 }else if(step===1){
  disc(65,60,50,p.paper);disc(65,60,39,p.ink);
  disc(65,60,30,p.teal);disc(65,60,21,p.ink);
  for(let i=0;i<3;i++){
   g.save();g.translate(65,60);g.rotate(i*2*Math.PI/3);
   bar(-14,-54,28,24,p.ink);bar(-8,-55,16,19,p.teal);g.restore();
  }
  path('M49 58L61 67L80 46L87 52L63 80L43 64Z',p.paper);
 }else{
  disc(65,57,49,p.paper);disc(65,57,42,p.ink);
  for(let i=-3;i<=3;i++){
   g.save();g.translate(65,57);g.rotate(i*.56);bar(-3,-39,6,10,i===1?p.teal:p.paper);g.restore();
  }
  path('M55 63L83 32L71 68Z',p.teal);disc(65,57,10,p.paper);
  bar(54,99,22,13,p.paper);bar(41,110,48,5,p.teal);
 }
}

export function lockLabels(sheet){
 const labels=['SUIT UP','SEAL CHECK','PRESSURE'];
 const action=labels.map((name,i)=>sheet(g=>{
  emblem(g,i);
  g.fillStyle=p.teal;g.fillRect(140,22,62,7);
  g.font='bold 19px '+fonts.label;g.fillText('AIRLOCK',213,33);
  g.fillStyle=p.paper;g.font='900 '+[80,56,61][i]+'px '+fonts.title;
  g.fillText(name,136,99,358);
 })());
 const id=[];
 for(let row=0;row<2;row++){
  const number=sheet(g=>{
   g.fillStyle=p.paper;g.textAlign='center';g.font='900 110px '+fonts.title;
   for(let i=0;i<3;i++)g.fillText('0'+(row*3+i+1),86+170*i,104,149);
  });
  for(let i=0;i<3;i++)id.push(number(5+170*i,3,162,122));
 }
 return {action,id};
}
