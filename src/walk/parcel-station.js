import {fonts,paint} from '../album.js';

// On the long wall, fresh labels curl out of the roller. Opposite,
// the signed halves of the delivery checks drop into a spring clip.
// Keep all hardware inside the 10 cm reveal beyond the wall face.
export function parcelStation(shop,room){
 const labels=shop.sheet(feed),checks=shop.sheet(ticket),seal=shop.sheet(seals);
 roll(shop.upright(-2,3.65,1,0),labels,seal);
 rack(shop.upright(2,3.65,-1,0),checks,seal);
 const door=room.door,depth=door.center[0]-Math.min(...room.polygon.map(p=>p[0]));
 missedSeal(shop.upright(0,depth,0,-1),door.width/2);
}

// An old handling label beside the return post. The lower corner
// has folded back. A few paper fibres remain on the opposite wall.
function missedSeal({polygon},j){
 // Fit the label between the jamb and the original full-height
 // corner bead. Both edges need a strip of visible wall.
 const x=-j-.352,y=1.63;
 const corner=(u,v,d)=>[x+.86*(u+.12*v),y+.86*(v-.12*u),d];
 polygon('ocean',[corner(-.108,-.113,.085),corner(.114,-.113,.085),corner(.114,.105,.085),corner(-.108,.105,.085)]);
 // At the end of a walk this scrap can fill the phone screen.
 // Cut the rim and the bowl from two inks instead of enlarging
 // the tiny symbol used on a receipt. Fold the lower corner last.
 const cut=(ink,d,points)=>polygon(ink,points.map(([a,b])=>corner(a,b,d)));
 cut('walnut',.089,[[-.095,-.095],[.034,-.095],[.095,-.028],[.095,.095],[-.095,.095]]);
 cut('paper',.092,[[-.087,-.087],[.033,-.087],[.087,-.025],[.087,.087],[-.087,.087]]);
 cut('walnut',.095,[[-.005,-.057],[.005,-.057],[.005,.009],[-.005,.009]]);
 cut('walnut',.095,[[-.034,-.069],[.036,-.069],[.036,-.057],[-.034,-.057]]);
 cut('walnut',.098,[[0,-.006],[.026,.002],[.041,.026],[.044,.067],[-.044,.067],[-.041,.026],[-.026,.002]]);
 cut('paper',.101,[[0,.005],[.02,.012],[.031,.031],[.033,.057],[-.033,.057],[-.031,.031],[-.02,.012]]);
 polygon('walnut',[corner(.034,-.095,.105),corner(.095,-.028,.105),corner(.018,-.032,.119)]);
 polygon('sand',[corner(.036,-.094,.11),corner(.095,-.03,.11),corner(.023,-.036,.123)]);
 const a=j+.386;
 polygon('flight',[[a-.062,1.51,.086],[a+.081,1.536,.086],[a+.07,1.565,.086],[a-.058,1.579,.086]]);
 polygon('paper',[[a-.047,1.551,.089],[a-.01,1.535,.089],[a+.026,1.563,.089],[a-.042,1.574,.089]]);
}

function roll({rect,polygon},labels,seal){
 // One-piece steel backstrap and paired brackets.
 // The roll lifts free of the two forks. Keep the crest clear of
 // the backstrap, leaving the wall visible between the forks.
 rect('lavender',-.814,1.157,.935,1.804,.058);
 rect('ink',-.871,1.205,.862,1.818,.069);
 rect('ocean',-.849,1.237,.843,1.805,.073);
 rect('key',-.805,1.398,.789,1.768,.078);
 for(const u of [-.776,.736]){
  polygon('ink',[[u-.056,1.205,.081],[u+.064,1.205,.081],[u+.064,2.018,.081],[u+.027,2.069,.081],[u-.056,2.069,.081]]);
  polygon('flight',[[u-.045,1.241,.084],[u+.051,1.241,.084],[u+.051,2.014,.084],[u+.022,2.054,.084],[u-.045,2.054,.084]]);
  rect('ink',u-.023,1.737,u+.029,1.953,.087);
  rect('sky',u-.018,1.834,u+.019,1.949,.09);
 }
 // A paper roll. Draw the little return on each face and just one
 // streak where the kraft catches the light over the cutting slot.
 const l=-.709,r=.297;
 rect('ink',-.812,1.814,.793,1.883,.087);
 rect('sky',-.801,1.831,.789,1.867,.091);
 const rim=[[1.735,.084],[1.768,.119],[1.872,.143],[1.916,.127],[1.971,.096],[1.978,.079]];
 for(let i=1;i<rim.length;i++){
  const [v,d]=rim[i-1],[w,e]=rim[i];
  polygon(['','ink','clay','sand','sand','walnut'][i],[[l,v,d],[r,v,d],[r,w,e],[l,w,e]]);
 }
 for(const u of [l,r]){
  const edge=rim.map(([v,d])=>[u,v,d]);
  polygon('ink',u===r?edge:edge.reverse());
 }
 rect('ink',l-.014,1.719,l,1.974,.091);
 // The last turn of kraft closes over a hollow tube. Leave the
 // blue axle showing beyond the core.
 const end=Array.from({length:16},(_,i)=>{
  const a=2*Math.PI*i/16,t=Math.cos(a),v=Math.sin(a);
  return [r+.065*t,1.857+.121*v,.148,.5+.489*t,.5+.489*v];
 });
 polygon(labels(349,62,66,64),end);
 rect('ink',-.636,1.767,-.588,1.917,.144);
 rect('sand',-.618,1.767,-.592,1.917,.147);
 rect('paper',-.555,1.87,.02,1.879,.147);
 // A partly cut sheet, one corner folded back.
 polygon('lavender',[[-.608,1.31,.082],[.363,1.252,.082],[.363,1.706,.082],[-.608,1.706,.082]]);
 polygon('sand',[[-.692,1.415,.097],[.093,1.285,.107],[.345,1.442,.098],[.345,1.766,.094],[-.692,1.766,.094]]);
 polygon('clay',[[.093,1.285,.107],[.111,1.457,.123],[.345,1.442,.098]]);
 polygon('paper',[[.092,1.299,.124],[.346,1.443,.099],[.108,1.465,.126]]);
 // One of the three handling labels on the parcels above the drawers.
 rect(labels(2,1,335,126),-.209,1.503,.161,1.632,.122);
 // A second, narrow roll of pre-cut marks.
 rect('paper',.401,1.427,.637,1.919,.096);
 for(let i=0;i<2;i++)rect(seal(8+i*127,5,117,114),.416,1.446+i*.233,.622,1.655+i*.233,.101);
 // Let the cutter stop at the paper edge. The second roll of
 // handling marks at its right runs clear of the blade.
 rect('ink',-.833,1.649,.378,1.739,.11);
 rect('flight',-.831,1.68,.37,1.731,.118);
 rect('opal',-.818,1.717,.368,1.726,.121);
 rect('teal',.196,1.669,.304,1.738,.124);
 for(let i=0;i<8;i++)rect('ocean',-.68+i*.109,1.685,-.674+i*.109,i%2?1.71:1.716,.121);
 rect(labels(344,4,165,55),-.676,1.235,-.198,1.374,.123);
}

function rack({rect,polygon},ticket,seal){
 rect('lavender',-.839,1.189,.864,1.98,.058);
 rect('key',-.889,1.238,.821,2.012,.065);
 rect('sky',-.872,1.252,.799,1.99,.071);
 rect('ink',-.864,1.281,.79,1.97,.074);
 rect(ticket(238,2,272,45),-.822,1.819,.073,1.965,.08);
 for(let i=0;i<3;i++){
  const x=.705-i*.061;
  rect(i===0?'teal':'ocean',x,1.866,x+.042,1.938,.079);
 }
 for(const [x,y,w,cant,i] of [[-.58,1.777,.448,.02,0],[.527,1.737,.39,-.012,1],[0,1.814,.459,-.033,2]]){
  const l=x-w*.5,r=x+w*.5;
  const a=y-.438;
  const page=(art,u,v,s,t,h)=>{
   // Register the type to the paper, including the smaller slips.
   const corner=(x,b,m,n)=>[x-(b-a)*cant/w,b+(x-l)*cant/w,h,m,n];
   polygon(art,[corner(u,s,0,0),corner(v,s,1,0),corner(v,t,1,1),corner(u,t,0,1)]);
  };
  page('lavender',l+.034,r+.017,a,y-.022,.081);
  page('paper',l-.026,r-.017,a,y-.027,.085);
  if(i===2){
   // This is the one over the pencil, close enough to read the stamp.
   // Spend pixels on the two lines of type, not on blank card stock.
   page('paper',l,r,a,y,.091);
   page(ticket(2,2,231,46),l+.106,r-.045,y-.106,y-.019,.094);
   page('sky',l+.044,r-.035,a+.304,a+.308,.094);
   page('sky',l+.051,r-.032,a+.096,a+.099,.094);
   const stamp=ticket(3,54,506,72);
   polygon(stamp,[
    [-.161,1.505,.095,0,0],[.2,1.541,.095,1,0],
    [.187,1.644,.095,1,1],[-.174,1.608,.095,0,1]
   ]);
  }else page(seal(260+i*127,3,120,122),l,r,a,y,.091);
  page(seal(8+i%2*127,5,117,114),l+.022,l+.089,a+.333,y-.032,.096);
 }
 // A single folded pocket with a spring clip at the centre.
 rect('ink',-.831,1.22,.762,1.418,.104);
 rect('ocean',-.805,1.247,.742,1.403,.111);
 rect('flight',-.776,1.378,.721,1.395,.115);
 for(const x of [-.767,.7])rect('sky',x-.012,1.296,x+.012,1.329,.119);
 rect('ink',-.115,1.342,.115,1.439,.117);
 rect('flight',-.099,1.354,.099,1.427,.121);
 rect('paper',-.043,1.401,.068,1.422,.123);
 // Catch the ferrule behind the clip. The graphite ends over the
 // rolled lip of the pocket, clear of the edge of the board.
 const stripe=(colour,a,b,h,k,d)=>polygon(colour,[
  [a,h+a*.009,d],[b,h+b*.009,d],[b,k+b*.009,d],[a,k+a*.009,d]
 ]);
 stripe('ink',-.07,.521,1.39,1.455,.112);
 stripe('sand',.084,.523,1.401,1.444,.114);
 stripe('clay',.117,.515,1.401,1.421,.115);
 stripe('sky',.118,.159,1.402,1.443,.116);
 stripe('ink',.17,.184,1.401,1.444,.116);
 polygon('walnut',[[.521,1.395,.113],[.635,1.43,.113],[.521,1.46,.113]]);
 polygon('sand',[[.521,1.406,.114],[.607,1.43,.114],[.521,1.45,.114]]);
 polygon('ink',[[.597,1.418,.116],[.64,1.43,.116],[.597,1.442,.116]]);
}

// Between the counter and both walls there are ten 512 by 128 pages.
// The close labels use the long edges of the same three pages on both
// clients. Give the stock receipts a whole-height column each.
function feed(g){
 g.fillStyle=paint.sand;g.fillRect(0,0,340,128);
 g.strokeStyle=paint.walnut;g.lineWidth=6;
 g.strokeRect(11,11,317,105);
 g.fillStyle=paint.ink;g.font='900 72px '+fonts.title;
 g.fillText('KRAFT',24,88,158);
 g.fillStyle=paint.walnut;g.fillRect(193,20,5,86);
 g.font='bold 71px '+fonts.label;g.fillText('60 g',205,84,114);
 g.fillStyle=paint.key;g.fillRect(340,0,172,128);
 g.fillStyle=paint.paper;g.font='900 48px '+fonts.title;g.fillText('WRAP',350,47,151);
 // The rolled edge seen just inside the bearing of the dispenser.
 g.fillStyle=paint.biscuit;g.beginPath();g.arc(382,94,29,0,Math.PI*2);g.fill();
 g.strokeStyle=paint.clay;g.lineWidth=4;
 g.beginPath();g.arc(382,94,21,.3,Math.PI*1.82);g.stroke();
 g.fillStyle=paint.ink;g.beginPath();g.arc(382,94,11,0,Math.PI*2);g.fill();
 g.fillStyle=paint.sky;g.beginPath();g.arc(385,92,6,0,Math.PI*2);g.fill();
}

function seals(g){
 // Match the handling marks carried by the parcels, mirroring neither
 // the printing nor the type on the opposite wall.
 g.fillStyle=paint.chalk;g.fillRect(0,0,256,128);
 g.strokeStyle=paint.walnut;g.lineWidth=6;
 for(let i=0;i<2;i++)g.strokeRect(12+i*127,10,108,104);
 g.beginPath();
 for(const x of [43,87]){
  g.moveTo(x,93);g.lineTo(x,29);g.moveTo(x-12,44);g.lineTo(x,29);g.lineTo(x+13,44);
 }
 g.moveTo(36,93);g.lineTo(96,93);g.stroke();
 g.beginPath();g.moveTo(170,24);g.lineTo(218,24);g.quadraticCurveTo(218,61,194,62);
 g.quadraticCurveTo(170,61,170,24);g.lineTo(218,24);
 g.moveTo(194,62);g.lineTo(194,99);g.moveTo(177,99);g.lineTo(211,99);g.stroke();
 g.fillStyle=paint.paper;g.fillRect(256,0,256,128);
 for(let i=0;i<2;i++){
  g.save();g.translate(257+127*i,0);g.scale(126/170,1);
  g.fillStyle=paint.ink;g.font='bold 22px '+fonts.label;g.fillText('No.',44,28);
  g.font='900 26px '+fonts.title;g.fillText(['05','12'][i],96,29);
  g.strokeStyle=paint.sky;g.lineWidth=1.5;
  g.beginPath();g.moveTo(17,38);g.lineTo(152,38);
  g.moveTo(17,67);g.lineTo(152,67);g.moveTo(17,95);g.lineTo(152,95);g.stroke();
  g.lineWidth=3;g.strokeStyle=paint.ocean;
  g.beginPath();g.moveTo(34,42);g.bezierCurveTo(14,73,88,24,56,65);
  g.quadraticCurveTo(77,69,86,48);g.quadraticCurveTo(85,68,97,60);
  g.lineTo(134,56);g.stroke();
  if(i===0){g.beginPath();g.moveTo(25,54);g.lineTo(45,62);g.lineTo(126,36);g.stroke()}
  g.restore();
 }
}

function ticket(g){
 g.fillStyle=paint.paper;g.fillRect(0,0,512,128);
 g.fillStyle=paint.ink;g.font='bold 39px '+fonts.label;g.fillText('No.',8,39);
 g.font='900 48px '+fonts.title;g.fillText('02',131,43);
 g.fillStyle=paint.ink;g.fillRect(235,0,277,48);
 g.fillStyle=paint.mint;g.font='900 44px '+fonts.title;g.fillText('RECEIPTS',243,41,258);
 g.strokeStyle=g.fillStyle=paint.pine;g.lineWidth=6;
 g.strokeRect(10,61,492,59);
 g.save();g.translate(28,60);g.scale(1.1,.77);
 g.font='900 68px '+fonts.title;g.fillText('REPACKED',0,62,416);
 g.restore();
}
