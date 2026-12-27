import {paint,fonts} from '../album.js';

// Keep the 286 mm bore and its nine millimetres of rubber. Ink
// both lips of the steel ring on the same sheet as the glass.
// On phones the whole window can be less than 40 pixels across.
const radius=.371,seal=.295,aperture=.286,segments=52;

// Share both edges of the return. The web is blue with a narrow
// dark line at the root. Each face meets its neighbour on the
// very same arc, including where the two printed halves meet.
function porthole(polygon,c,sheet){
 const web=[],indices=[],arcs=[[],[]];
 for(let j=0;j<segments;j++){
  const a=j*Math.PI*2/segments,t=Math.cos(a),s=Math.sin(a);
  const x=c+radius*t,y=.56+radius*s;
  web.push([x,y,.975,1,0],[x,y,.897,0,0]);
  const p=2*j,q=2*((j+1)%segments);
  indices.push(p,p+1,q+1,p,q+1,q);
  if(j<=segments/2)arcs[0].push([x,y,.975,.5+.5*t,s]);
  if(j>=segments/2||j===0)arcs[1].push([x,y,.975,.5+.5*t,1+s]);
 }
 // Both fans start at the same end of a diameter, on the equator.
 polygon(sheet(8,7,34,0),web,indices);
 arcs.forEach((face,k)=>polygon(sheet(3+246*k,4,240,120),face));
}

// The fixture in ship-fixture-service has a 1.06 m pitch, with its
// control strip at 990 mm and the work surface at 1.1575 m. Keep
// the protruding rims, catches, button travel and recess between bodies.
// u is the opposite of the fixture's local X, so the dial is on the left.
export function* laundryPair(shop,casework,compact){
 const {rect,polygon}=casework;
 const glass=[0,1].map(i=>shop.sheet(g=>loads(g,i,compact)));
 yield;
 const controls=shop.sheet(panel),readout=shop.sheet(cycle);
 // The bodies sit on the plinth and carry the worktop. No hidden
 // lids at either joint. Keep both cheeks in the narrow gap.
 casework.casing(-1.018,.024,1.018,.115,.889,.21,'key');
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
  casework.casing(c-.516,.099,c+.516,1.081,.8965,.203,'ocean','sky');
  on('paper',0,.59,1.016,.963,.899);
  // From base to control strip. The small number and the stripe
  // use the same enamel. Keep it continuous past the steel ring.
  on(i?'mint':'sky',-.496,.59,.024,.963,.901);
  // Back the original 480 mm intake with one continuous plate.
  // Split its sixteen slots into two banks beyond the swing of
  // the door, so neither disappears under the drum from above.
  on('flight',0,.153,.953,.082,.908);
  for(const x of [-.381,.381]){
   polygon(glass[i](494,5,15,59),[[-.079,.125,0,0],[.079,.125,0,1],
    [.079,.172,1,1],[-.079,.172,1,0]].map(([u,y,s,t])=>[c+x+u,y,.911,s,t]));
  }
  porthole(polygon,c,glass[i]);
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
  // Leave room for the name even when looking down at the handle.
  // Enclose the dispenser all the way back to the control plate.
  // Otherwise the top edge of the old aluminium grip (1.007 m)
  // shows through at standing height. The wall inset is flat.
  if(compact)on('ink',.338,.977,.222,.070,.934);
  else{
   const left=c+.227,right=c+.449;
   casework.pressing('ink',[[left,.942,.935],[right,.942,.935],
    [right,1.009,.935],[left,1.009,.935]],.921);
  }
  on('sky',.338,.974,.21,.038,.937);
  on('paper',.338,.985,.21,.017,.939);
  on(controls(253+130*i,85,125,40),-.418,.837,.115,.049,.901);
 }
 // The prepared top turns back 20 mm over its last 20 mm of
 // height. Wrap this bevel and let the existing lip show between
 // its folds. A raised trim on the square edge would clip at
 // the crouched Performance camera (200 mm in front of the lens).
 const l=-1.081,r=1.081;
 // The casting's flat web is exactly 200 mm from the lens at
 // the stop. Continue its colour 1.5 mm behind it so the edge
 // stays continuous when the near plane coincides with that web.
 casework.pressing('ink',[[l,1.08,.9225],[r,1.08,.9225],[r,1.142,.9225],[l,1.142,.9225]],.174);
 rect('lavender',l+.021,1.1018,r-.021,1.1371,.9235);
 for(const x of [l,r]){
  const end=[[x,1.142,.174],[x,1.142,.9225],[x,1.159,.9065],[x,1.159,.174]];
  polygon('ink',x===l?end:end.reverse());
 }
 polygon('paper',[[l,1.159,.9065],[r,1.159,.9065],[r,1.159,.174],[l,1.159,.174]]);
 polygon('ink',[[l,1.142,.9225],[r,1.142,.9225],[r,1.159,.9065],[l,1.159,.9065]]);
 polygon('opal',[[l+.018,1.144,.922],[r-.018,1.144,.922],[r-.018,1.153,.9135],[l+.018,1.153,.9135]]);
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
 g.fillStyle=paint.opal;
 g.font='900 19px '+fonts.title;
 g.save();g.translate(438,26);g.scale(1.35,1);
 g.textAlign='center';g.fillText('DOSE',0,0,68);g.restore();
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

function loads(g,i,compact){
 // 4 px of bleed either side of the equator. Keep the vent across
 // the end of the film so the panel and both lenses fit two layers.
 g.fillStyle=paint.ink;g.fillRect(0,0,512,128);
 g.fillStyle=paint.sky;
 for(let k=0;k<8;k++)g.fillRect(497,9+k*7,8,3);
 for(const half of [0,1]){
  g.save();
  g.beginPath();g.rect(246*half,0,246,128);g.clip();
  g.translate(3+246*half,4-120*half);g.scale(1.875,1.875);
  // On the inset front shift the 14 mm stroke inward by 5 mm.
  // It then filters with the surround at the doorway. On the deep
  // model the roll itself shows, so take the ink up to that edge.
  const coat=(r,colour)=>{
   g.fillStyle=paint[colour];g.beginPath();g.arc(64,64,64*r/radius,0,Math.PI*2);g.fill();
  };
  g.fillStyle=compact?paint.sky:paint.ink;g.fillRect(0,0,128,128);
  if(compact)coat(.366,'ink');
  coat(compact ? .352 : .357,'flight');
  coat(seal,'ink');
  const scale=aperture/radius;
  g.translate(64,64);g.scale(scale,scale);g.translate(-64,-64);
  g.beginPath();g.arc(64,64,64,0,Math.PI*2);g.clip();
  // A pressed steel liner behind the glass, with two lifters.
  for(const [r,k] of [[64,'sky'],[56,'ocean'],[47,'ink'],[45,'key']]){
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
  // Stop the liner at the gasket, including the pale highlight.
  g.strokeStyle=paint.sky;g.lineWidth=7;g.beginPath();g.arc(64,64,61.5,0,Math.PI*2);g.stroke();
  g.strokeStyle=paint.ocean;g.lineWidth=1.6;g.beginPath();g.arc(64,64,58,0,Math.PI*2);g.stroke();
  g.strokeStyle=paint.paper;g.lineWidth=1.8;g.beginPath();g.arc(64,64,61,3.11,4.72);g.stroke();
  g.strokeStyle=paint.flight;g.lineWidth=3;g.beginPath();g.arc(64,64,53,3.28,4.5);g.stroke();
  shape('flight','M27 55 L54 26 L74 23 L35 63Z');
  shape('paper','M45 61 L73 32 L78 31 L47 64Z');
  g.restore();
 }
 // A single radial sample for the return, well outside the lens.
 g.fillStyle=paint.ink;g.fillRect(0,0,12,18);
 g.fillStyle=paint.sky;g.fillRect(12,0,44,18);
}
