import {kitPresses} from './studio-press.js';
import {stretchKit} from './studio-wrap.js';
import {studioLight} from './studio-light.js';
import {fonts,paint} from '../album.js';
import {beltAt} from './paws-off/rules.js';
import {GYM_TREADMILL as belts} from '../v2/activity-layout.js';
import {buildInTurns} from '../v2/yield-to-page.js';
import {roomEnamel} from './room-enamel.js';

// The third bottle cubby at the refill shelf is empty. Its runner has
// left the bottle open, with a towel over the other end of belt 03.
// Keep the running surface, display posts and Paws Off poses as built.
export function exerciseFinish(rooms,bands,phone){
 return buildInTurns(exerciseSteps(rooms,bands,phone));
}
export function* exerciseSteps(rooms,bands,phone){
 const room=rooms.find(r=>r.id==='d16-gym-3');
 if(!room)return [];
 const frame={...room.frame,yaw:room.frame.yaw+Math.PI/2};
 const shop=roomEnamel({...room,frame},bands,phone,[
  'ink','key','ocean','sky','flight','lavender','paper','frost',
  'teal','mint','opal','orange','ochre','pine','porcelain','sand'
 ],{aisleLight:'sand',beltLight:'flax'});
 if(!shop)return [];
 const dash=shop.upright(belts.xs[2],belts.z-1,0,1);
 // Mobile already prints both sides. Desktop shares a front-face
 // draw. Return only the loose cloth and lid into that same draw.
 const loose=(tone,span)=>{
  dash.polygon(tone,span);
  if(!phone)dash.polygon(tone,[span[0],...span.slice(1).reverse()]);
 };
 towel(loose);
 yield;
 bottle(dash,loose);
 yield;
 const art=beltLegends(shop.sheet);
 belts.xs.forEach((x,i)=>beltDisplay(shop,x,belts.z-1,i,art));
 yield;
 studioLight(shop);
 yield;
 stretchKit(shop,phone);
 yield;
 kitPresses(shop);
 const pages=shop.finish();
 for(const page of pages)page.printed=true;
 return pages;
}

// One continuous fold. Follow the cloth from the loose hem up over
// the casing and down the back. Creases die away at the turn.
function towel(strip){
 // Height, depth, gathered edge, width, fold depth, low corner.
 const path=[
  [.845,.156,-.56,.282,1,.11],
  [.860,.155,-.56,.282,1,.11],
  [.889,.155,-.557,.282,1,.11],
  [.902,.154,-.556,.282,1,.11],
  [.91,.154,-.556,.282,1,.11],
  [.952,.152,-.554,.282,1,.106],
  [1.1,.14,-.571,.273,.86,.08],
  [1.4,.112,-.559,.253,.43,.024],
  [1.587,.106,-.555,.246,.32,.004],
  [1.619,.08,-.55,.246,.1,0],
  [1.622,-.077,-.538,.231,0,0],
  [1.6,-.101,-.539,.228,-.3,0],
  [1.399,-.118,-.536,.241,-.5,-.04],
  [1.351,-.13,-.531,.24,-.55,-.05],
  [1.34,-.13,-.53,.24,-.55,-.05]
 ];
 const pleats=[[0,0,0],[.024,.002,0],[.34,.024,.025],[.51,-.03,.03],[.575,-.028,.032],[.7,.016,.01],[.98,0,0],[1,-.001,0]];
 function row([y,z,x,w,rise,slope]){
  return pleats.map(([u,d,h])=>[x+w*u,y+slope*u+rise*h,z+rise*d]);
 }
 const cut=path.map(row),hues=['ink','teal','pine','ocean','teal','mint','ink'];
 for(let i=1;i<cut.length;i++){
  const here=cut[i-1],next=cut[i],stripe=[2,4,13].includes(i);
  for(let j=0;j<hues.length;j++){
   const edge=j===0||j===hues.length-1||i===1||i===14;
   let ink=hues[j];
   if(stripe)ink=j===2||j===3?'lavender':'paper';
   else if(i===10)ink=j===3?'pine':'mint';
   strip(edge?'ink':ink,[here[j],here[j+1],next[j+1],next[j]]);
  }
 }
}

function bottle(face,lid){
 // Spring cage on the right post, open at the top. Two short flanges
 // support the bottom of the cup, inside the existing 1.30 m deck.
 face.rect('ink',.456,1.34,.579,1.464,.081);
 face.rect('sky',.478,1.348,.566,1.454,.084);
 for(const x of [.491,.578]){
  const flange=[[x,1.34,.043],[x,1.412,.157],[x,1.447,.135],[x,1.442,.043]];
  face.polygon('ocean',x>.5?flange.reverse():flange);
 }
 face.polygon('ink',[[.456,1.34,.043],[.578,1.34,.043],[.578,1.412,.157],[.456,1.412,.157]]);
 const ring=(r,y)=>Array.from({length:14},(_,i)=>{
  const a=(i-.5)*Math.PI/7;
  return [.539+r*Math.sin(a),y,.151+r*Math.cos(a)];
 });
 let last=ring(.001,1.41);
 function turn(r,y,skin,shadow=skin,shine=skin){
  const next=ring(r,y);
  for(let i=0;i<14;i++){
   const j=(i+1)%14;
   face.polygon(i===13?shine:i>0&&i<7?shadow:skin,[last[i],last[j],next[j],next[i]]);
  }
  last=next;
 }
 turn(.056,1.411,'ink');
 turn(.06,1.446,'key','ink','sky');
 turn(.06,1.457,'sky','ink','paper');
 turn(.045,1.46,'ink');
 turn(.045,1.504,'teal','pine','frost');
 turn(.05,1.507,'ink');
 turn(.05,1.528,'ocean','ink','sky');
 turn(.045,1.532,'key');
 turn(.045,1.575,'paper','lavender','opal');
 turn(.045,1.611,'teal','pine','frost');
 turn(.03,1.637,'mint','teal','opal');
 turn(.032,1.654,'orange','ink','ochre');
 turn(.022,1.657,'paper');
 turn(.001,1.656,'ink');
 lid('ink',[[.507,1.643,.124],[.573,1.643,.124],[.573,1.692,.091],[.56,1.709,.08],[.518,1.709,.08],[.507,1.692,.091]]);
 lid('orange',[[.512,1.651,.122],[.568,1.651,.122],[.568,1.69,.096],[.557,1.705,.086],[.521,1.705,.086],[.512,1.69,.096]]);
}

// Use the game's two real belt speeds to label the scale. The face
// is always ready for a runner. Prompts and results stay on the HUD.
function beltLegends(sheet){
 const atlas=sheet(g=>{
  g.fillStyle=paint.ocean;g.fillRect(0,0,356,128);
  g.fillStyle=paint.frost;
  g.font='900 67px '+fonts.title+',sans-serif';
  g.fillText('PAWS OFF',7,62,338);
  g.fillStyle=paint.teal;
  g.beginPath();g.moveTo(10,80);g.lineTo(345,69);g.lineTo(345,82);g.lineTo(10,82);g.fill();
  g.fillStyle=paint.paper;
  g.font='bold 33px '+fonts.label+',monospace';
  g.fillText(beltAt(0).toFixed(1),9,116);
  g.fillText(beltAt(90).toFixed(1)+' M/S',197,116,150);
  g.textAlign='center';g.fillStyle=paint.paper;
  g.font='900 54px '+fonts.title+',sans-serif';
  for(let i=0;i<belts.xs.length;i++)g.fillText(String(i+1),389+i%3*48,51+Math.floor(i/3)*64,40);
 });
 return {plate:atlas(1,0,353,128),id:i=>atlas(366+i%3*48,1+Math.floor(i/3)*64,45,62)};
}

function beltDisplay(shop,x,z,i,art){
 const {rect,polygon}=shop.upright(x,z,0,1);
 // The old display graphics project 7 mm from its 80 mm half case.
 rect('ink',-.496,1.203,.496,1.597,.09);
 rect('teal',-.424,1.554,.422,1.571,.091);
 rect('ocean',-.44,1.238,.303,1.543,.091);
 rect(art.plate,-.294,1.266,.269,1.519,.092);
 rect(art.id(i),.321,1.344,.434,1.504,.092);
 for(const u of [-.47,.47]){
  for(const y of [1.232,1.566])rect('sky',u-.009,y-.009,u+.009,y+.009,.092);
 }
 // Belt between two rollers. The return loop is still visible at rest.
 polygon('mint',[[-.419,1.327],[-.35,1.327],[-.314,1.437],[-.364,1.437]].map(([a,b])=>[a,b,.092]));
 rect('ink',-.413,1.344,-.34,1.359,.093);
 rect('ink',-.396,1.387,-.33,1.398,.093);
 rect('teal',.323,1.282,.424,1.307,.091);
 const back=shop.upright(x,z,0,-1);
 back.rect('ink',-.476,1.224,.476,1.579,.082);
 back.rect('ocean',-.452,1.235,.449,1.559,.084);
 back.rect('sky',-.323,1.279,-.295,1.519,.085);
 back.rect(art.id(i),-.246,1.325,-.145,1.469,.086);
 for(let j=0;j<3;j++){
  const y=1.332+j*.059;
  back.rect('key',-.029,y,.29,y+.034,.086);
  back.rect('sky',-.029,y+.034,.29,y+.042,.087);
 }
 const cap=shop.floor(x,z);
 cap.rect('ink',-.495,-.083,.495,.083,1.601);
 cap.rect('sky',-.481,-.062,.481,.071,1.603);
 cap.rect('paper',-.411,-.041,.413,-.027,1.604);
}
