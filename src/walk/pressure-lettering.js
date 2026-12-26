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


// A dimension across the actual clear span, read on the other side
// of the external name plate. The short drawing shows the paired leaves
// sliding clear into the two pockets. It isn't another switch.
export function pocketStencil(sheet){
 const paint=sheet(g=>{
  const rect=(x,y,w,h,t)=>{g.fillStyle=t;g.fillRect(x,y,w,h);};
  const polygon=(path,t)=>{g.fillStyle=t;g.fill(new Path2D(path));};
  rect(2,2,238,123,p.ink);
  g.fillStyle=p.frost;
  g.font='900 82px '+fonts.title;
  g.textAlign='center';g.fillText('3.0',93,94,145);
  g.font='bold 56px '+fonts.label;g.fillText('m',198,95,46);
  // Clearance plate on the service door. A split frame, a pair
  // of witness marks, and an open centre through the drawing.
  rect(245,3,264,122,p.paper);
  rect(252,9,250,61,p.ink);
  rect(284,18,53,43,p.sky);
  rect(417,18,53,43,p.sky);
  polygon('M270 40L291 24V35H322V45H291V56Z',p.paper);
  polygon('M483 40L462 24V35H431V45H462V56Z',p.paper);
  rect(339,18,8,43,p.teal);rect(407,18,8,43,p.teal);
  g.font='900 34px '+fonts.title;g.fillStyle=p.ink;g.fillText('KEEP CLEAR',377,110,230);
 });
 return {span:paint(3,9,235,109),clear:paint(245,3,264,122)};
}

// The two leaves are open. The gauge measures the difference across
// them, so leave the needle at zero. This is a repeater, not a switch.
export function differential(sheet){
 const page=sheet(g=>{
  const disc=(x,y,r,ink)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=ink;g.fill();};
  const line=(x,y,w,h,ink)=>{g.fillStyle=ink;g.fillRect(x,y,w,h);};
  const type=(s,x,y,font,ink)=>{
   g.fillStyle=ink;g.textAlign='center';g.font=font;g.fillText(s,x,y);
  };
  // A paper scale under glass, one marked interval either side of zero.
  line(4,4,170,120,p.paper);
  line(4,4,170,8,p.lavender);
  g.save();g.translate(89,93);g.scale(1,.86);
  g.strokeStyle=p.teal;g.lineWidth=14;g.lineCap='butt';
  g.beginPath();g.arc(0,0,62,-1.86,-1.28);g.stroke();
  g.strokeStyle=p.ink;g.lineWidth=2;
  g.beginPath();g.arc(0,0,70,-2.94,-.2);g.stroke();
  for(let i=-6;i<=6;i++){
   g.save();g.rotate(i*.222);const major=i%3===0;
   line(major?-2:-1,-70,major?4:2,major?14:8,p.ink);g.restore();
  }
  g.restore();
  for(const [s,x,y] of [['−',32,95],['0',89,28],['+',146,95]]){
   type(s,x,y,'bold 17px '+fonts.label,p.ink);
  }
  g.fillStyle=p.ink;
  g.fill(new Path2D('M84 102L87 57L89 32L93 59L95 102Z'));
  disc(89,92,10,p.ink);disc(89,92,5,p.sky);
  line(4,110,170,14,p.flight);
  // Two registers behind a single milled rim.
  line(187,4,182,120,p.ocean);
  type('Δ PRESSURE',278,26,'bold 20px '+fonts.title,p.paper);
  line(193,34,170,50,p.ink);
  type('0.0',252,74,'bold 44px '+fonts.label,p.opal);
  type('kPa',322,69,'bold 19px '+fonts.label,p.teal);
  line(193,90,170,28,p.teal);
  line(213,99,18,4,p.ink);line(213,107,18,4,p.ink);
  type('EQUAL',293,113,'900 22px '+fonts.title,p.ink);
  // A separate inspection disc for the turn catches.
  disc(443,64,58,p.ink);disc(443,64,52,p.sky);disc(443,64,43,p.paper);
  disc(443,64,32,p.flight);
  g.save();g.translate(443,64);g.rotate(-.63);line(-25,-5,50,10,p.ink);g.restore();
 });
 return {dial:page(4,4,170,120),readout:page(187,4,182,120),catchHead:page(384,5,118,118)};
}

// Only one paper slip on the way out. Lettered curves let the pen ease
// out of a stroke without depending on a handwriting font on the device.
export function sealSlip(sheet){
 const page=sheet(g=>{
  g.fillStyle=p.custard;g.fillRect(4,4,252,120);
  g.fillStyle=p.beech;g.fillRect(4,113,252,11);
  g.strokeStyle=p.sky;g.lineWidth=1;
  for(const y of [56,94]){g.beginPath();g.moveTo(21,y);g.lineTo(239,y);g.stroke();}
  g.save();g.translate(29,24);g.rotate(-.043);
  g.transform(1,0,-.13,1,0,0);
  const pen=(d,width=3,col=p.ink)=>{
   g.strokeStyle=col;g.lineWidth=width;g.stroke(new Path2D(d));
  };
  // A physical check of a seal, including a quick profile sketch.
  pen('M16 5C-3 -4 -4 15 7 15C28 17 15 42 0 29 M39 4L24 4L24 33L40 32 M25 17L36 16 M47 32L54 2L66 32 M50 22L61 22 M74 3L74 31L88 31');
  pen('M25 47C7 36 7 79 22 71C36 72 35 42 22 46 M43 44L43 70 M61 43L43 60L64 71 M83 60L91 69L116 41',3.3);
  pen('M18 77Q56 75 73 78',1.7,p.sky);
  pen('M150 59C119 36 146 1 178 17C209 33 184 76 151 59 M153 51C136 34 153 15 173 25C193 36 171 68 153 51',2.7,p.ocean);
  pen('M161 43L183 39M182 74Q177 58 167 51 M166 59L166 49L178 51',2.7,p.teal);
  g.restore();
  g.fillStyle=p.ink;g.font='bold 15px '+fonts.label;g.fillText('S.2',209,110);
 });
 return page(4,4,252,120);
}
