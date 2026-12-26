import {paint,fonts} from '../album.js';

// The fixture in ship-fixture-service has a 1.06 m pitch, with its
// control strip at 990 mm and the work surface at 1.1575 m. Keep
// the protruding rims, catches, button travel and recess between bodies.
// u is the opposite of the fixture's local X, so the dial is on the left.
export function* laundryPair(shop,casework){
 const {rect,box,polygon}=casework;
 const face=shop.sheet(enamel),glass=shop.sheet(loads);
 yield;
 const controls=shop.sheet(panel),readout=shop.sheet(cycle);
 box(-1.018,.024,1.018,.115,.889,.21,'key');
 for(const i of [0,1]){
  const c=i? .53:-.53;
  const on=(colour,x,y,w,h,d)=>rect(colour,c+x-w/2,y-h/2,c+x+w/2,y+h/2,d);
  function disc(art,x,y,r,d,n){
   const path=[];
   for(let j=0;j<n;j++){
    const a=j*Math.PI*2/n,t=Math.cos(a),s=Math.sin(a);
    path.push([c+x+r*t,y+r*s,d,.5+.5*t,.5+.5*s]);
   }
   polygon(art,path);
  }
  box(c-.516,.099,c+.516,1.081,.8965,.203,'ocean','sky');
  on(face(4+256*i,2,248,124),0,.59,1.016,.963,.899);
  // The circular insert seats inside the outer return. Let the real
  // plinth and deck show between the two machines.
  disc('ocean',0,.56,.373,.939,32);
  disc('ink',0,.56,.362,.969,32);
  disc('flight',0,.56,.343,.972,32);
  disc('ink',0,.56,.309,.973,32);
  disc(glass(i*256+4,2,248,124),0,.56,.286,.975,32);
  on('ink',.287,.56,.088,.147,.977);
  on('porcelain',.287,.572,.071,.105,.979);
  on(i?'orange':'sky',.287,.593,.069,.063,.981);
  // Raised control strip, knurled selector, three keys, cycle
  // display and the recessed pull of the original dispenser.
  on(controls(2,2,508,79),0,.99,.941,.133,.923);
  disc('key',-.323,.99,.059,.942,16);
  disc(controls(4+123*i,85,116,41),-.323,.99,.051,.945,16);
  for(const k of [-1,0,1]){
   const x=-.126-.05*k;
   on('key',x,.989,.045,.029,.934);
   on(k===(i?1:0)?'frost':'flight',x,.992,.038,.018,.936);
  }
  on(readout(1+256*i,3,254,122),.092,.99,.214,.108,.931);
  on('ink',.338,.99,.222,.062,.934);
  on('sky',.338,.991,.21,.038,.937);
  on('paper',.338,1.002,.21,.017,.939);
  on(controls(253+130*i,85,125,40),-.418,.837,.115,.049,.901);
 }
 box(-1.081,1.080,1.081,1.159,.927,.174,'ink','ocean','paper');
 rect('sky',-1.068,1.116,1.068,1.148,.929);
 rect('opal',-1.067,1.142,1.067,1.152,.931);
 rect('key',-.018,1.085,.018,1.156,.934);
}

function enamel(g){
 for(const i of [0,1]){
  g.save();g.translate(i*256,0);g.scale(2,1);
  g.fillStyle=paint.paper;g.fillRect(0,0,128,128);
  g.fillStyle=paint.porcelain;g.fillRect(0,107,129,23);
  g.fillStyle=paint.lavender;g.fillRect(0,0,128,4);
  g.beginPath();g.arc(66,72,46,0,Math.PI*2);g.fill();
  g.fillStyle=paint.key;g.fillRect(32,116,64,5);
  g.fillStyle=paint.sky;
  for(let x=34;x<95;x+=4)g.fillRect(x,117,2,3);
  for(const x of [8,120]){
   g.fillStyle=paint.ocean;
   g.fillRect(x-1,7,2,2);g.fillRect(x-1,119,2,2);
  }
  g.fillStyle=paint.ocean;g.fillRect(103,67,18,1);g.fillRect(108,73,13,1);
  g.fillStyle=i?paint.mint:paint.sky;g.fillRect(1,30,3,67);
  g.restore();
 }
}

function cycle(g){
 for(let i=0;i<2;i++){
  g.save();g.translate(i*256,0);
  g.fillStyle=paint.key;g.fillRect(0,0,256,128);
  g.strokeStyle=paint.sky;g.lineWidth=3;g.strokeRect(5,5,246,118);
  g.fillStyle=i?paint.ochre:paint.frost;
  g.font='900 61px '+fonts.title;
  g.fillText(i?'DONE':'RINSE',22,70,210);
  for(let n=0;n<6;n++){
   if(!i&&n===4)g.fillStyle=paint.ocean;
   g.fillRect(23+n*36,89,28,15);
  }
  g.restore();
 }
}

function panel(g){
 g.fillStyle=paint.ink;g.fillRect(0,0,512,128);
 g.strokeStyle=paint.sky;g.lineWidth=3;g.strokeRect(5,6,502,69);
 // Marks follow the selector bezel instead of the centre of the strip.
 for(let k=0;k<11;k++){
  const a=-.84*Math.PI+k*.168*Math.PI;
  g.fillStyle=k===5?paint.frost:paint.flight;
  g.fillRect(80+33*Math.sin(a),40-34*Math.cos(a),3,3);
 }
 g.fillStyle=paint.porcelain;
 g.font='800 12px '+fonts.label;
 g.fillText('DOSE',419,24);
 for(const i of [0,1]){
  g.save();g.translate(62+123*i,105);g.scale(1,.35);
  g.fillStyle=paint.flight;g.fillRect(-60,-58,120,116);
  g.fillStyle=paint.paper;g.beginPath();g.arc(0,-4,48,0,Math.PI*2);g.fill();
  g.rotate(i?1.28:-.58);
  g.fillStyle=paint.key;g.fillRect(-7,-56,14,63);
  g.fillStyle=paint.teal;g.fillRect(-4,-51,8,21);
  g.restore();
  g.fillStyle=paint.paper;g.font='900 36px '+fonts.title;
  g.fillText(i?'02':'01',264+130*i,118);
  g.fillStyle=i?paint.mint:paint.sky;g.fillRect(331+130*i,88,37,35);
 }
}

function loads(g){
 for(const i of [0,1]){
  g.save();g.translate(256*i,0);g.scale(2,1);
  g.fillStyle=paint.key;g.fillRect(0,0,128,128);
  // A pressed steel liner behind the glass, with two lifters.
  for(const [r,k] of [[58,'sky'],[56,'ocean'],[47,'ink'],[45,'key']]){
   g.fillStyle=paint[k];g.beginPath();g.arc(64,64,r,0,Math.PI*2);g.fill();
  }
  g.fillStyle=paint.sky;
  g.save();g.translate(64,64);g.rotate(i ? .46 :-.43);
  for(let j=0;j<3;j++){
   g.rotate(Math.PI*2/3);
   for(const x of [-8,-3,2,7])g.fillRect(x,36,2,2);
   g.fillRect(-3,44,6,9);
  }
  g.restore();
  // A folded towel against the seal, or a low collar of suds.
  const shape=(c,d)=>{g.fillStyle=paint[c];g.fill(new Path2D(d))};
  if(i){
   shape('sky','M6 88 Q15 77 44 59 L57 45 Q60 41 68 43 L81 49 L93 81 L124 78 L127 124 L6 124Z');
   shape('lavender','M10 91 Q46 69 60 45 L81 51 L73 90 L110 65 Q123 62 127 84 L127 126 L10 127Z');
   shape('mint','M11 85 Q38 48 62 47 L81 52 L69 79 L41 54 L32 79 L48 102 L21 101Z');
   shape('ocean','M19 82 L45 54 L58 72 L66 86 L99 96 L61 104 L29 90Z');
   shape('teal','M17 91 Q43 75 81 95 L64 113 L22 108Z');
   shape('sky','M63 100 L91 76 Q113 68 116 77 L122 105 L77 120 L44 114Z');
   shape('paper','M64 97 Q85 79 103 79 L112 88 Q87 89 70 103Z');
  }else{
   shape('ocean','M4 75 Q37 70 63 85 L123 69 L122 122 L5 121Z');
   shape('teal','M8 92 Q45 64 91 91 L116 79 L122 112 L6 115Z');
   shape('mint','M2 80 Q12 69 48 82 T126 82 L118 97 Q96 90 80 96 L62 98 Q32 81 16 97 L4 95Z');
   for(const [x,y,r] of [[25,78,8],[35,81,6],[42,72,4],[69,89,3],[55,66,2],[87,91,7],[103,84,10],[96,64,3]]){
    g.fillStyle=paint.paper;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
   }
  }
  g.strokeStyle=paint.ink;g.lineWidth=6;g.beginPath();g.arc(64,64,61,0,Math.PI*2);g.stroke();
  g.strokeStyle=paint.flight;g.lineWidth=3;g.beginPath();g.arc(64,64,53,3.28,4.5);g.stroke();
  shape('flight','M27 55 L54 26 L74 23 L35 63Z');
  shape('paper','M45 61 L73 32 L78 31 L47 64Z');
  g.restore();
 }
}
