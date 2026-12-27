import {paint,fonts} from '../album.js';

// Above the hand rails. Each wall gets a single
// station at standing height, inside the original kick rail.
export function airingBay(shop){
 const labels=shop.sheet(enamel),cloth=shop.sheet(repair),kit=shop.sheet(sewing);
 line(shop.upright(-2,3.65,1,0),labels,cloth);
 tin(shop.upright(2,3.65,-1,0),labels,kit);
}

function line({rect,polygon},labels,cloth){
 // Two forks and the spring drum for the retracting line.
 for(const x of [-.978,.992]){
  rect('lavender',x-.096,1.839,x+.047,2.111,.057);
  rect('ink',x-.069,1.879,x+.069,2.156,.067);
  rect('sky',x-.051,1.924,x+.03,2.135,.08);
  rect('paper',x-.019,2.088,x+.01,2.115,.088);
 }
 rect('key',-.989,1.94,1.019,1.981,.096);
 rect('paper',-.981,1.962,1.003,1.978,.099);
 polygon('ink',[[-1.104,1.587,.093],[-.722,1.587,.093],[-.678,1.658,.093],
  [-.678,1.988,.093],[-.728,2.028,.093],[-1.104,2.028,.093]]);
 rect('flight',-1.083,1.688,-.713,1.958,.098);
 rect(labels(7,6,245,65),-1.078,1.594,-.733,1.694,.1);
 rect(labels(373,7,119,116),-1.019,1.707,-.787,1.943,.103);
 rect('ocean',-.757,1.798,-.616,1.868,.107);
 rect('paper',-.729,1.835,-.634,1.853,.113);
 // The light leaves both wall shadows towards the door. On this
 // side positive local X goes towards the machines.
 // A small, turned cloth behind the patched one. The two lower
 // edges fall at different heights. Leave the wall in the gap.
 polygon('lavender',[[.394,1.314,.056],[.902,1.369,.056],[.818,1.91,.056],[.396,1.917,.056]]);
 polygon('key',[[.418,1.363,.077],[.928,1.414,.086],[.843,1.968,.096],[.422,1.968,.096]]);
 polygon('sky',[[.434,1.379,.081],[.91,1.429,.09],[.831,1.958,.101],[.435,1.958,.101]]);
 for(const y of [1.451,1.499]){
  polygon('flight',[[.437,y,.092],[.892,y+.051,.096],[.889,y+.07,.097],[.437,y+.019,.093]]);
 }
 polygon('ocean',[[.736,1.946,.106],[.856,1.595,.106],[.803,1.946,.106]]);
 polygon('lavender',[[-.645,1.123,.057],[.243,1.136,.057],[.238,1.916,.057],[-.588,1.916,.057]]);
 polygon('key',[[-.616,1.164,.128],[.273,1.177,.134],[.261,1.961,.108],[-.563,1.961,.107]]);
 // Give the stitched band twice the pixels of the turned edges.
 // Neighbouring bands share their endpoints on the hanging cloth.
 function band(a,b,...area){
  const edge=(s,y)=>{
   const t=y/128;
   return [-.551-.051*t+s*(.799+.062*t),1.952-.776*t+.015*s*t,.112+(.02+.006*s)*t,s,y===a?1:0];
  };
  polygon(cloth(...area),[edge(0,b),edge(1,b),edge(1,a),edge(0,a)]);
 }
 band(0,38,1,1,182,37);
 band(38,86,193,4,318,120);
 band(86,128,1,86,182,41);
 for(const x of [-.492,.19,.548,.783]){
  polygon('ink',[[x-.035,1.898,.125],[x+.031,1.898,.125],[x+.072,2.019,.124],[x+.003,2.019,.124]]);
  polygon('sand',[[x-.023,1.907,.13],[x+.023,1.907,.13],[x+.055,2.01,.13],[x+.013,2.01,.13]]);
  rect('ink',x+.002,1.944,x+.028,1.965,.134);
 }
}

function tin({rect,polygon},labels,kit){
 polygon('lavender',[[-.84,1.226,.056],[.797,1.226,.056],[.89,1.316,.056],
  [.89,1.957,.056],[-.724,1.957,.056],[-.84,1.848,.056]]);
 polygon('key',[[-.869,1.277,.064],[.766,1.277,.064],[.858,1.369,.064],[.858,2.008,.064],
  [-.755,2.008,.064],[-.869,1.891,.064]]);
 rect('ocean',-.799,1.336,.796,1.913,.073);
 rect('ink',-.746,1.396,.759,1.871,.085);
 rect('sky',-.793,1.317,.714,1.374,.091);
 rect('paper',-.778,1.348,.695,1.362,.095);
 rect(labels(8,73,291,50),-.726,1.877,-.177,1.977,.102);
 for(let j=0;j<3;j++){
  const u=-.62+j*.169,v=j===0?1.481:1.458,w=j===2?.22:.28;
  const colour=['sky','sand','teal'][j];
  rect('ocean',u-.026,v-.065,u+.017,v+w+.102,.097);
  rect('flight',u-.069,v-.029,u+.069,v+w+.029,.103);
  rect('key',u-.072,v+.014,u+.072,v+w-.018,.106);
  rect(colour,u-.062,v+.027,u+.062,v+w-.031,.111);
  rect('paper',u-.051,v+.049,u-.036,v+w-.066,.115);
  const y=v+w*.42;
  polygon('ink',[[u-.061,y+.047,.117],[u+.062,y,.117],[u+.062,y+.014,.117],[u-.061,y+.063,.117]]);
 }
 // A short tail has been tucked twice around the keeper.
 polygon('teal',[[-.317,1.541,.119],[-.14,1.42,.119],[-.14,1.438,.119],[-.317,1.556,.119]]);
 rect('flight',-.167,1.383,-.109,1.474,.114);
 for(const x of [-.181,-.135])rect('teal',x,1.409,x+.062,1.422,.122);
 // The card is pinned inside the recess, over the last thread.
 const paper=(l,b,r,t,d,ink)=>{
  const point=(u,v)=>[l+u*(r-l)+.06*v*(t-b),b+v*(t-b)-.06*u*(r-l),d,u,v];
  polygon(ink,[point(0,0),point(1,0),point(1,1),point(0,1)]);
 };
 paper(-.256,1.462,.251,1.772,.11,'key');
 paper(-.247,1.474,.242,1.76,.114,kit(5,2,422,124));
 rect('sky',-.007,1.738,.084,1.85,.12);
 rect('opal',.001,1.771,.058,1.832,.123);
 rect('ink',.014,1.783,.045,1.812,.125);
 // Spare buttons. One pin is bare.
 for(let i=0;i<4;i++){
  const x=.466+i%2*.153,y=1.54+Math.floor(i/2)*.189;
  if(i!==3)rect(kit(438,i===0?1:65,62,62),x-.074,y-.074,x+.074,y+.074,.113);
  else{
   rect('key',x-.042,y-.039,x+.047,y+.044,.115);
   rect('sky',x-.011,y-.01,x+.014,y+.016,.12);
  }
 }
}

function enamel(g){
 g.fillStyle=paint.ink;g.fillRect(0,0,512,128);
 g.fillStyle=paint.mint;g.font='900 53px '+fonts.title;
 g.fillText('AIR DRY',21,58,222);
 g.fillStyle=paint.paper;g.font='900 51px '+fonts.title;
 g.fillText('MENDING',13,116,273);
 g.fillStyle=paint.flight;g.fillRect(355,0,157,128);
 for(const [r,tone] of [[57,'ink'],[48,'sky'],[40,'key'],[28,'paper'],[22,'ink']]){
  g.fillStyle=paint[tone];g.beginPath();g.arc(433,64,r,0,Math.PI*2);g.fill();
 }
 g.lineWidth=6;g.strokeStyle=paint.paper;
 g.beginPath();g.moveTo(427,59);g.lineTo(418,44);g.moveTo(478,71);g.lineTo(468,78);g.stroke();
}

function repair(g){
 for(const [x,y,w,h] of [[0,0,184,1],[192,-91,320,2.5]]){
  g.save();
  g.beginPath();g.rect(x,0,w,128);g.clip();
  g.translate(x,y);g.scale(w/128,h);
  stitches(g);
  g.restore();
 }
}

function stitches(g){
 const fill=(tone,path)=>{g.fillStyle=paint[tone];g.fill(new Path2D(path))};
 g.fillStyle=paint.paper;g.fillRect(0,0,128,128);
 g.fillStyle=paint.porcelain;g.fillRect(4,0,15,128);g.fillRect(107,0,9,124);
 fill('lavender','M2 0 H128 L121 11 L87 6 L80 84 L73 110 L75 48 L78 8 L27 14 L21 10 L8 68 Z');
 fill('flight','M27 9 L46 13 L53 85 L47 77 Z');
 fill('flight','M4 97 L21 85 L19 104 L124 105 L128 124 L122 120 L8 122 Z');
 fill('sky','M12 0 L18 0 L24 18 L22 30 Z');
 fill('sky','M110 0 L122 0 L103 19 L112 22 L90 38 Z');
 g.fillStyle=paint.teal;g.fillRect(0,98,128,13);
 g.fillStyle=paint.ink;g.fillRect(0,110,128,2);g.fillRect(0,116,128,3);
 // The mended cloth has a new insert and the same thread as
 // the spool opposite it. The last stitches came loose on the right.
 g.translate(89,61);g.rotate(.112);
 g.fillStyle=paint.ink;g.fillRect(-17,-15,36,33);
 g.fillStyle=paint.mint;g.fillRect(-16,-14,32,30);
 g.fillStyle=paint.sky;g.fillRect(-13,-9,25,18);
 g.lineWidth=1.2;g.strokeStyle=paint.ink;g.beginPath();
 for(let i=-12;i<=12;i+=5){
  for(const v of [-15,15]){g.moveTo(i-2,v+3);g.lineTo(i,v-3)}
  g.moveTo(-20,i+1);g.lineTo(-14,i);
  if(i>3){g.moveTo(13,i+1);g.lineTo(20,i)}
 }
 g.moveTo(18,9);g.bezierCurveTo(29,4,35,20,34,13);g.quadraticCurveTo(31,13,26,17);g.stroke();
 g.lineWidth=2;g.strokeStyle=paint.mint;g.stroke(new Path2D('M-7 -4 L-3 0 L-8 5 M0 -4 L4 0 L-1 5 M7 -4 L11 0 L6 5'));
}

function sewing(g){
 g.fillStyle=paint.ink;g.fillRect(0,0,512,128);
 g.save();g.scale(1.68,1);
 g.fillStyle=paint.vellum;g.fillRect(4,3,249,122);
 g.fillStyle=paint.paper;g.fillRect(8,6,240,110);
 g.fillStyle=paint.ink;g.font='900 29px '+fonts.title;g.fillText('BACKSTITCH',17,32,189);
 g.lineWidth=4;g.strokeStyle=paint.teal;
 g.beginPath();
 for(let i=0;i<3;i++){
  const x=21+i*52;
  g.moveTo(x+50,62);g.lineTo(x,62);
  g.bezierCurveTo(x,100,x+85,103,x+102,62);
 }
 g.stroke();
 g.fillStyle=paint.ink;
 for(const x of [21,73,125,177,229]){
  g.beginPath();g.arc(x,62,4,0,Math.PI*2);g.fill();
 }
 g.fillRect(18,107,37,3);g.fillRect(207,107,25,3);
 g.strokeStyle=paint.key;g.beginPath();
 g.moveTo(129,63);g.lineTo(212,39);g.lineTo(226,39);
 g.lineTo(216,44);g.lineTo(184,47);g.stroke();
 g.lineWidth=2;g.strokeStyle=paint.teal;
 g.beginPath();g.moveTo(215,42);g.bezierCurveTo(215,32,223,23,236,26);g.stroke();
 g.restore();
 for(let i=0;i<2;i++){
  g.save();g.translate(469,32+64*i);g.scale(.5,.5);g.translate(0,-64);
  const x=0;
  for(const [r,ink] of [[58,'key'],[52,i?'porcelain':'sand'],[42,'ocean'],[36,i?'flight':'clay']]){
   g.fillStyle=paint[ink];g.beginPath();g.arc(x,64,r,0,Math.PI*2);g.fill();
  }
  for(let k=0;k<4;k++){
   g.fillStyle=paint.ink;g.beginPath();g.arc(x-12+k%2*24,52+Math.floor(k/2)*24,7,0,Math.PI*2);g.fill();
  }
  g.restore();
 }
}
