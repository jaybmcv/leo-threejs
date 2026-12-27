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
 // The spool sits in the fork, with its outlet level with the line.
 polygon('key',[[-1.095,1.567,.093],[-.627,1.567,.093],[-.566,1.631,.093],
  [-.566,1.703,.093],[-1.095,1.703,.093]]);
 rect('ink',-1.061,1.684,-1.016,2.043,.098);
 rect('ocean',-1.059,1.692,-.78,1.756,.101);
 rect(labels(393,1,116,126),-1.018,1.74,-.772,2.049,.103);
 rect('ink',-.769,1.918,-.666,2.002,.107);
 rect('paper',-.744,1.942,-.688,1.992,.112);
 rect(labels(7,2,245,60),-1.083,1.577,-.618,1.695,.114);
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
 // One soft turn runs from each peg all the way down to the hem.
 // The teal selvedge turns with the cloth at the left fold.
 polygon('paper',[[-.6,1.18,.131],[.257,1.192,.137],[.25,1.949,.114],[-.552,1.949,.113]]);
 polygon('lavender',[[-.6,1.18,.133],[-.523,1.181,.135],[-.482,1.94,.118],[-.552,1.949,.117]]);
 polygon('flight',[[.191,1.191,.141],[.239,1.192,.141],[.231,1.947,.12],[.185,1.947,.118]]);
 const hem=(ink,l,b,h,d)=>{
  const x=y=>.25+.007*(1.949-y)/.757;
  polygon(ink,[[l,b,d],[x(b+.012),b+.012,d],[x(b+h+.012),b+h+.012,d],[l+.066*h,b+h,d]]);
 };
 hem('teal',-.59,1.266,.058,.146);
 hem('ink',-.596,1.222,.014,.148);
 // Crop tightly around the mend. Two passes across the same narrow
 // sheet meet on the centre line of the patch.
 for(const k of [0,1]){
  const point=(s,t)=>{
   const u=s-.5,v=k+1-t;
   return [.327*u+.002,1.73-.121*v-.031*u,.143-.004*v,s,t];
  };
  polygon(cloth(3+256*k,3,250,122),[point(0,0),point(1,0),point(1,1),point(0,1)]);
 }
 for(const x of [-.492,.19,.548,.783]){
  polygon('ink',[[x-.035,1.898,.125],[x+.031,1.898,.125],[x+.072,2.019,.124],[x+.003,2.019,.124]]);
  polygon('sand',[[x-.023,1.907,.13],[x+.023,1.907,.13],[x+.055,2.01,.13],[x+.013,2.01,.13]]);
  rect('ink',x+.002,1.944,x+.028,1.965,.134);
 }
}

function tin({rect,polygon},labels,kit){
 polygon('lavender',[[-.84,1.226,.056],[.797,1.226,.056],[.89,1.316,.056],
  [.89,1.997,.056],[-.724,1.997,.056],[-.84,1.848,.056]]);
 polygon('key',[[-.869,1.277,.064],[.766,1.277,.064],[.858,1.369,.064],[.858,2.057,.064],
  [-.755,2.057,.064],[-.869,1.891,.064]]);
 rect('ocean',-.799,1.336,.796,1.913,.073);
 rect('ink',-.746,1.396,.759,1.871,.085);
 rect('sky',-.793,1.317,.714,1.374,.091);
 rect('paper',-.778,1.348,.695,1.362,.095);
 rect(labels(4,66,325,60),-.253,1.882,.781,2.044,.102);
 // Three bobbins leave a gap for the tail and its cleat.
 for(let j=0;j<3;j++){
  const u=-.644+j*.141,v=j===0?1.493:1.471,w=j===2?.206:.274;
  const colour=['sky','sand','teal'][j];
  rect('ocean',u-.016,1.404,u+.015,1.851,.097);
  rect('flight',u-.063,v-.024,u+.063,v+w+.024,.103);
  rect('key',u-.064,v+.012,u+.064,v+w-.011,.106);
  rect(colour,u-.058,v+.022,u+.058,v+w-.021,.111);
  rect('paper',u-.046,v+.043,u-.031,v+w-.047,.115);
  const y=v+w*.38;
  polygon('ink',[[u-.057,y+.034,.117],[u+.057,y,.117],[u+.057,y+.01,.117],[u-.057,y+.044,.117]]);
 }
 polygon('teal',[[-.338,1.527,.119],[-.277,1.443,.119],[-.269,1.449,.119],[-.326,1.532,.119]]);
 rect('flight',-.302,1.399,-.253,1.468,.114);
 for(const y of [1.418,1.437])rect('teal',-.312,y,-.247,y+.01,.122);
 // Only the clip touches the card. Centre the diagram in the space
 // between the cleat and the four press studs on the right.
 const card=(left,right,low,high,d,ink)=>{
  function point(u,v){
   const x=left+(right-left)*u,y=low+(high-low)*v;
   return [x+(y-1.61)*.052,y-x*.032,d,u,v];
  }
  polygon(ink,[point(0,0),point(1,0),point(1,1),point(0,1)]);
 };
 card(-.221,.221,1.501,1.731,.108,'key');
 card(-.214,.214,1.508,1.724,.113,'paper');
 card(-.191,.177,1.64,1.701,.115,kit(4,2,504,52));
 card(-.2,.2,1.513,1.638,.115,kit(4,58,504,68));
 // The needle itself sits on the card. Project through the same
 // crop as the thread so the point lands in the third hole.
 function metal(u,v,d){
  const x=-.2+.4*(u-4)/504,y=1.638-.125*(v-58)/68;
  return [x+(y-1.61)*.052,y-x*.032,d];
 }
 polygon('key',[metal(241,84,.117),metal(418,72,.118),metal(437,65,.118),metal(397,64,.118)]);
 polygon('teal',[metal(398,69,.121),metal(424,68,.121),metal(417,66,.121)]);
 rect('sky',-.043,1.709,.044,1.856,.119);
 rect('opal',-.036,1.72,.037,1.838,.122);
 rect('ink',-.017,1.79,.016,1.822,.125);
 for(let i=0;i<4;i++){
  const x=.399+i%2*.187+(i===3 ? .042:0),y=1.539+Math.floor(i/2)*.196;
  rect(labels(261+65*(i===0||i===3?0:1),2,60,60),x-.076,y-.076,x+.076,y+.076,.113);
 }
}

function enamel(g){
 g.fillStyle=paint.ink;g.fillRect(0,0,512,128);
 g.fillStyle=paint.mint;g.font='900 53px '+fonts.title;
 g.fillText('AIR DRY',17,52,222);
 g.fillStyle=paint.paper;g.font='900 61px '+fonts.title;
 g.fillText('MENDING',12,117,307);
 for(let i=0;i<2;i++){
  g.save();g.translate(291+65*i,32);g.scale(.5,.5);g.translate(0,-64);
  const x=0;
  for(const [r,ink] of [[58,'key'],[52,i?'porcelain':'sand'],[42,'ocean'],[36,i?'flight':'clay']]){
   g.fillStyle=paint[ink];g.beginPath();g.arc(x,64,r,0,Math.PI*2);g.fill();
  }
  for(let k=0;k<4;k++){
   g.fillStyle=paint.ink;g.beginPath();g.arc(x-12+k%2*24,52+Math.floor(k/2)*24,7,0,Math.PI*2);g.fill();
  }
  g.restore();
 }
 // Cord wound on a vertical spindle. Its loose end emerges at the
 // height of the wire guide. Leave steel visible above and below.
 g.save();g.translate(391,0);
 g.fillStyle=paint.key;g.fillRect(0,0,121,128);
 g.fillStyle=paint.sky;g.fillRect(41,0,38,128);
 g.fillStyle=paint.porcelain;g.fillRect(7,10,107,12);g.fillRect(7,105,107,12);
 g.fillStyle=paint.ocean;g.fillRect(82,10,32,12);g.fillRect(82,105,32,12);
 g.fillStyle=paint.teal;g.fillRect(15,25,88,77);
 g.fillStyle=paint.frost;g.fillRect(23,25,53,77);
 g.fillStyle=paint.paper;g.fillRect(29,25,12,77);
 g.strokeStyle=paint.ink;g.lineWidth=4;
 for(let y=34;y<102;y+=13){
  g.beginPath();g.moveTo(13,y);g.lineTo(107,y-8);g.stroke();
 }
 g.restore();
}

function repair(g){
 for(const k of [0,1]){
  g.save();
  g.beginPath();g.rect(k*256,0,256,128);g.clip();
  g.fillStyle=paint.paper;g.fillRect(256*k,0,256,128);
  g.translate(256*k+128,125-122*k);g.scale(5,5);
  // One cut corner, a doubled hem and the three pale stitches.
  const fill=(tone,path)=>{g.fillStyle=paint[tone];g.fill(new Path2D(path))};
  fill('ink','M-18 -16 H16 V13 L12 16 H-18Z');
  fill('mint','M-16.9 -14.9 H14.7 V12 L11 14.8 H-16.9Z');
  fill('ocean','M-14 -11 H11 V9 H-14Z');
  g.lineCap='round';g.strokeStyle=paint.ink;g.lineWidth=1;
  g.beginPath();
  for(let x=-14;x<=12;x+=5){
   for(const y of [-15,15]){g.moveTo(x-1,y+3.1);g.lineTo(x+1,y-3.3)}
   g.moveTo(-21,x+2);g.lineTo(-15,x+.8);
   if(x>0){g.moveTo(12,x+.6);g.lineTo(18.7,x-.3)}
  }
  g.stroke();
  g.strokeStyle=paint.teal;g.lineWidth=1.3;
  g.stroke(new Path2D('M16 3 C25 -1 19 -12 21 -7 Q22 -4 18 -3'));
  g.lineWidth=2;g.strokeStyle=paint.mint;
  g.stroke(new Path2D('M-10 -5 L-6 -1 L-10 4 M-3 -5 L1 -1 L-3 4 M4 -5 L8 -1 L4 4'));
  g.restore();
 }
}

function sewing(g){
 g.fillStyle=paint.paper;g.fillRect(0,0,512,128);
 g.fillStyle=paint.ink;g.save();g.scale(1.15,1);g.font='900 53px '+fonts.title;g.textAlign='center';
 g.fillText('BACKSTITCH',256/1.15,47,392);g.restore();
 // Five holes, three passes behind the work, and a needle just
 // returning to the preceding stitch. Keep the thread in the eye.
 g.strokeStyle=paint.teal;g.lineWidth=5;
 g.beginPath();
 for(let i=0;i<3;i++){
  const x=25+i*108;
  g.moveTo(x+108,84);g.lineTo(x,84);
  g.bezierCurveTo(x+20,129,x+181,134,x+216,84);
 }
 g.stroke();
 g.fillStyle=paint.ink;
 for(const x of [25,133,241,349,457]){
  g.beginPath();g.ellipse(x,84,8.5,4.4,0,0,Math.PI*2);g.fill();
 }
 g.lineWidth=3;g.strokeStyle=paint.teal;g.beginPath();
 g.moveTo(416,67);g.quadraticCurveTo(430,54,451,65);g.lineTo(475,68);g.stroke();
}