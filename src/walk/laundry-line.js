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
 rect('key',-1.108,1.559,-.699,1.707,.093);
 rect('ocean',-.95,1.692,-.854,1.756,.101);
 // The two flanges project beyond the windings. The last turn
 // runs through the eye at the top right.
 const reel=[];
 for(const [y,r,t] of [[1.735,.142,0],[1.796,.142,.19],[1.814,.096,.22],
                        [1.974,.096,.78],[1.992,.142,.81],[2.053,.142,1]]){
  reel.push([-.902-r,y,.103,0,t],[-.902+r,y,.103,1,t]);
 }
 polygon(labels(393,1,116,126),reel,[0,1,2,2,1,3,2,3,4,4,3,5,4,5,6,6,5,7,6,7,8,8,7,9,8,9,10,10,9,11]);
 rect('ink',-.819,1.918,-.666,2.002,.107);
 rect('paper',-.744,1.942,-.688,1.992,.112);
 rect(labels(7,2,245,60),-1.104,1.569,-.705,1.697,.114);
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
 // Five verticals across the load. The middle hangs under its own
 // weight. The warp changes direction at the two pegs, the two
 // stripes turn around the cloth and the patch sits on the face.
 const warp=[
  [-.554,-.599,1.899,1.203,.113],[-.464,-.49,1.947,1.239,.132],
  [-.166,-.243,1.894,1.186,.118],[.193,.14,1.947,1.221,.135],
  [.258,.284,1.91,1.203,.11]
 ];
 const seams=[0,2,1,1,2,3,2,4,3,3,4,5,4,6,5,5,6,7,6,8,7,7,8,9];
 function stripe(tone,a,b,offset,first=0,last=4){
  const sheet=[];
  for(const [x,u,h,v,d] of warp.slice(first,last+1))for(const t of [a,b])
   sheet.push([u+(x-u)*t,v+(h-v)*t,d+(.115-d)*t+offset]);
  polygon(tone,sheet,seams.slice(0,6*(last-first)));
 }
 const rim=[];
 for(const [i,[x,u,h,v,d]] of warp.entries()){
  const w=i===0?-.014:i===4?.014:0;
  rim.push([u+w,v-.013,d-.005],[x+w,h+.013,.107]);
 }
 polygon('lavender',rim.map(([x,y])=>[x-.03,y-.034,.057]),seams);
 polygon('key',rim,seams);
 stripe('lavender',0,1,0,0,1);
 stripe('paper',0,1,0,1,3);
 stripe('flight',0,1,0,3,4);
 stripe('teal',.103,.181,.005);
 stripe('ink',.05,.071,.005);
 // Crop tightly around the mend. Two passes across the same narrow
 // sheet meet on the centre line of the patch. Stop the flat
 // paper on this side of the turn, even at the lowest corner.
 for(const k of [0,1]){
  const point=(s,t)=>{
   const u=s-.5,v=k+1-t;
   return [.327*u-.039,1.73-.121*v-.031*u,.143-.004*v,s,t];
  };
  polygon(cloth(3+256*k,3,250,122),[point(0,0),point(1,0),point(1,1),point(0,1)]);
 }
 for(const x of [-.492,.19,.548,.783]){
  polygon(labels(334,66,51,60),[[x-.035,1.898,.125,0,0],[x+.031,1.898,.125,1,0],
   [x+.072,2.019,.124,1,1],[x+.003,2.019,.124,0,1]]);
 }
}

function tin({rect,polygon},labels,kit){
 polygon('lavender',[[-.84,1.226,.056],[.797,1.226,.056],[.89,1.316,.056],
  [.89,2.068,.056],[-.724,2.068,.056],[-.84,1.907,.056]]);
 polygon('key',[[-.869,1.277,.064],[.766,1.277,.064],[.858,1.369,.064],[.858,2.119,.064],
  [-.755,2.119,.064],[-.869,1.958,.064]]);
 rect('ocean',-.799,1.336,.796,1.913,.073);
 rect('ink',-.746,1.396,.759,1.871,.085);
 rect('sky',-.793,1.317,.714,1.374,.091);
 rect('paper',-.778,1.348,.695,1.362,.095);
 // Centre the heading above the tools. Keep the full lower
 // edge of the lid visible between the name and the clip.
 rect(labels(4,66,325,60),-.529,1.934,.529,2.098,.102);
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
 card(-.22,.22,1.491,1.759,.108,'key');
 card(-.211,.211,1.5,1.75,.113,'paper');
 card(-.182,.175,1.646,1.712,.115,kit(4,2,504,59));
 // A stitch passes the same hole twice. Store a single turn and
 // a crossing at their full height, then read the first turn in
 // reverse for the free end. All five holes lie on the same pitch.
 function metal(u,v,d){
  const x=-.2+.4*(u-4)/504,y=1.638-.125*(v-58)/68;
  return [x+(y-1.61)*.052,y-x*.032,d];
 }
 for(let i=0;i<4;i++){
  const u=25+i*108,s=i===3?1:0;
  const shape=[[0,126,s,0],[108,126,1-s,0],[108,84,1-s,1],[0,84,s,1]];
  polygon(kit(i===1||i===2?268:12,65,232,61),
   shape.map(([x,y,a,b])=>[...metal(u+x,y,.115),a,b]));
 }
 polygon('teal',[metal(25,86,.1153),metal(349,86,.1153),metal(349,82,.1153),metal(25,82,.1153)]);
 for(const u of [25,133,241,349,457]){
  const hole=[];
  for(let i=0;i<9;i++){
   const a=2*Math.PI*i/9;
   hole.push(metal(u+9*Math.cos(a),84-4.1*Math.sin(a),.116));
  }
  polygon('ink',hole);
 }
 // Short tail through the eye, held clear of the heading.
 const tail=[];
 for(const [u,v] of [[414,67],[428,62],[440,62],[454,66],[475,68]])
  tail.push(metal(u,v+1.75,.116),metal(u,v-1.75,.116));
 polygon('teal',tail,[0,2,1,1,2,3,2,4,3,3,4,5,4,6,5,5,6,7,6,8,7,7,8,9]);
 polygon('key',[metal(241,84,.117),metal(418,72,.118),metal(437,65,.118),metal(397,64,.118)]);
 polygon('teal',[metal(398,69,.121),metal(424,68,.121),metal(417,66,.121)]);
 rect('sky',-.045,1.731,.045,1.856,.119);
 rect('opal',-.038,1.74,.038,1.838,.122);
 rect('ink',-.017,1.79,.017,1.822,.125);
 for(let i=0;i<4;i++){
  const x=.399+i%2*.187+(i===3 ? .042:0),y=1.539+Math.floor(i/2)*.196;
  rect(labels(261+65*(i===0||i===3?0:1),2,60,60),x-.076,y-.076,x+.076,y+.076,.113);
 }
}

function enamel(g){
 g.fillStyle=paint.ink;g.fillRect(0,0,512,128);
 g.fillStyle=paint.mint;g.font='900 53px '+fonts.title;
 g.fillText('AIR DRY',17,52,222);
 g.fillStyle=paint.key;g.fillRect(0,65,330,63);
 g.fillStyle=paint.paper;g.font='900 64px '+fonts.title;
 g.fillText('MENDING',12,119,307);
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
 // Both jaws turn about the dark pin.
 g.fillStyle=paint.sand;g.fillRect(341,71,36,49);
 g.fillStyle=paint.ink;g.fillRect(351,91,17,9);g.fillRect(357,70,4,15);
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
 g.fillStyle=paint.ink;g.font='900 69px '+fonts.title;g.textAlign='center';
 g.fillText('BACKSTITCH',256,57,475);
 // Each cell is a space between holes. Match the aspect of
 // the card so the thread keeps the same gauge around a bend.
 const aspect=(.125/68)/(.4/504);
 for(const n of [0,1]){
  g.save();g.translate(n*256,0);
  g.beginPath();g.rect(0,63,256,65);g.clip();
  g.translate(12,65);g.scale(232/108,61/(42*aspect));
  g.strokeStyle=paint.teal;g.lineWidth=8.8;g.beginPath();
  for(const start of n?[-108,0]:[0]){
   g.moveTo(start,0);
   g.bezierCurveTo(start+20,48*aspect,start+196,48*aspect,start+216,0);
  }
  g.stroke();g.restore();
 }
}