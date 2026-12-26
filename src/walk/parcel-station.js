import {fonts,paint} from '../album.js';

// On the long wall, fresh labels curl out of the roller. Opposite,
// the signed halves of the delivery checks drop into a spring clip.
// Keep all hardware inside the 10 cm reveal beyond the wall face.
export function parcelStation(shop,room){
 const labels=shop.sheet(feed),checks=shop.sheet(ticket),seal=shop.sheet(seals);
 roll(shop.upright(-2,3.65,1,0),labels,seal);
 rack(shop.upright(2,3.65,-1,0),checks,seal);
 const door=room.door,depth=door.center[0]-Math.min(...room.polygon.map(p=>p[0]));
 missedSeal(shop.upright(0,depth,0,-1),seal,door.width/2);
}

// An old handling label on the return post. The lower corner has
// folded back. The opposite post still bears the paper fibres.
function missedSeal({polygon},seal,j){
 const x=-j-.267,y=1.63;
 const corner=(u,v,d=.096,s=0,t=0)=>[x+u+.12*v,y+v-.12*u,d,s,t];
 polygon('lavender',[corner(-.088,-.115,.085),corner(.113,-.115,.085),corner(.113,.087,.085),corner(-.088,.087,.085)]);
 polygon(seal(135,5,117,114),[
  corner(-.095,-.095,.091,0,0),corner(.034,-.095,.091,.68,0),
  corner(.095,-.028,.091,1,.35),corner(.095,.095,.091,1,1),corner(-.095,.095,.091,0,1)
 ]);
 polygon('walnut',[corner(.034,-.095),corner(.095,-.028),corner(.018,-.032,.116)]);
 polygon('sand',[corner(.036,-.094,.1),corner(.095,-.03,.1),corner(.023,-.036,.12)]);
 const a=j+.245;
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
 const l=-.709,r=.359;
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
 rect('ink',r,1.719,r+.012,1.974,.091);
 rect('ink',-.636,1.767,-.588,1.917,.144);
 rect('sand',-.618,1.767,-.592,1.917,.147);
 rect('paper',-.555,1.87,.02,1.879,.147);
 // A partly cut sheet, one corner folded back.
 polygon('lavender',[[-.608,1.31,.082],[.363,1.252,.082],[.363,1.706,.082],[-.608,1.706,.082]]);
 polygon('sand',[[-.692,1.415,.097],[.093,1.285,.107],[.345,1.442,.098],[.345,1.766,.094],[-.692,1.766,.094]]);
 polygon('clay',[[.093,1.285,.107],[.111,1.457,.123],[.345,1.442,.098]]);
 polygon('paper',[[.092,1.299,.124],[.346,1.443,.099],[.108,1.465,.126]]);
 // One of the three handling labels on the parcels above the drawers.
 rect(labels(),-.45,1.462,.1,1.611,.122);
 // A second, narrow roll of pre-cut marks.
 rect('paper',.401,1.427,.637,1.919,.096);
 for(let i=0;i<2;i++)rect(seal(8+i*127,5,117,114),.416,1.446+i*.233,.622,1.655+i*.233,.101);
 rect('ink',-.833,1.649,.73,1.739,.11);
 rect('flight',-.831,1.68,.729,1.731,.118);
 rect('opal',-.818,1.717,.721,1.726,.121);
 rect('teal',.389,1.674,.498,1.739,.124);
 for(let i=0;i<13;i++)rect('sky',-.702+i*.081,1.687,-.696+i*.081,1.712,.121);
 rect(seal(265,4,236,60),-.779,1.257,-.404,1.353,.097);
}

function rack({rect,polygon},ticket,seal){
 rect('lavender',-.839,1.189,.864,1.98,.058);
 rect('key',-.889,1.238,.821,2.012,.065);
 rect('sky',-.872,1.252,.799,1.99,.071);
 rect('ink',-.864,1.281,.79,1.97,.074);
 rect(seal(264,65,241,58),-.806,1.832,-.267,1.961,.079);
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
   page(ticket(252,3,252,46),l+.106,r-.045,y-.106,y-.019,.094);
   page('sky',l+.044,r-.035,a+.304,a+.308,.094);
   page('sky',l+.051,r-.032,a+.096,a+.099,.094);
   const stamp=ticket(245,55,262,69);
   polygon(stamp,[
    [-.161,1.505,.095,0,0],[.2,1.541,.095,1,0],
    [.187,1.644,.095,1,1],[-.174,1.608,.095,0,1]
   ]);
  }else page(ticket(3+i*120,3,114,122),l,r,a,y,.091);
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
 // A pencil wedged between the receipt cards and the spring clip.
 const stripe=(colour,a,b,h,k,d)=>polygon(colour,[
  [a,h+a*.079,d],[b,h+b*.079,d],[b,k+b*.079,d],[a,k+a*.079,d]
 ]);
 stripe('ink',.134,.699,1.381,1.446,.126);
 stripe('sand',.229,.677,1.392,1.435,.129);
 stripe('clay',.228,.642,1.392,1.414,.131);
 stripe('sky',.138,.203,1.397,1.432,.133);
 stripe('ink',.586,.597,1.392,1.435,.134);
 polygon('walnut',[[.699,1.436,.131],[.818,1.48,.131],[.699,1.501,.131]]);
 polygon('sand',[[.699,1.449,.132],[.789,1.477,.132],[.699,1.492,.132]]);
 polygon('ink',[[.779,1.466,.133],[.823,1.48,.133],[.779,1.488,.133]]);
}

function feed(g){
 g.fillStyle=paint.sand;g.fillRect(0,0,512,128);
 g.strokeStyle=paint.walnut;g.lineWidth=4;
 g.strokeRect(11,11,489,105);g.strokeRect(18,18,475,91);
 g.fillStyle=paint.walnut;g.font='900 56px '+fonts.title;
 g.fillText('KRAFT',43,86,191);
 for(const x of [271,313]){g.beginPath();g.moveTo(x,77);g.lineTo(x+17,52);g.lineTo(x+32,77);g.stroke()}
 g.font='bold 36px '+fonts.label;g.fillText('60 g',381,82,94);
}
function seals(g){
 // Match the handling marks carried by the parcels, mirroring neither
 // the printing nor the type on the opposite wall.
 g.fillStyle=paint.chalk;g.fillRect(0,0,256,128);
 g.strokeStyle=paint.walnut;g.lineWidth=5;
 for(let i=0;i<2;i++)g.strokeRect(12+i*127,10,108,104);
 g.beginPath();
 for(const x of [43,87]){
  g.moveTo(x,93);g.lineTo(x,29);g.moveTo(x-12,44);g.lineTo(x,29);g.lineTo(x+13,44);
 }
 g.moveTo(36,93);g.lineTo(96,93);g.stroke();
 g.beginPath();g.moveTo(170,24);g.lineTo(218,24);g.quadraticCurveTo(218,61,194,62);
 g.quadraticCurveTo(170,61,170,24);g.lineTo(218,24);
 g.moveTo(194,62);g.lineTo(194,99);g.moveTo(177,99);g.lineTo(211,99);g.stroke();
 g.fillStyle=paint.paper;g.font='800 41px '+fonts.title;g.fillText('WRAP',277,47,196);
 g.fillStyle=paint.mint;g.font='800 38px '+fonts.title;g.fillText('RECEIPTS',274,112,222);
}

function ticket(g){
 g.fillStyle=paint.paper;g.fillRect(0,0,512,128);
 for(let i=0;i<2;i++){
  g.save();g.translate(120*i,0);g.scale(120/170,1);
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
 g.fillStyle=paint.ink;g.font='bold 39px '+fonts.label;g.fillText('No.',259,39);
 g.font='900 48px '+fonts.title;g.fillText('02',385,43);
 g.strokeStyle=g.fillStyle=paint.pine;g.lineWidth=4;
 g.strokeRect(251,61,249,56);
 g.font='900 42px '+fonts.title;g.fillText('REPACKED',262,104,227);
}
