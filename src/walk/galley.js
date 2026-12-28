import {Ray,Vector3} from 'three';
import {paint} from '../album.js';
import {GALLEY,changePoint} from '../plan/ship-room-relayout.js';
import {line} from './liner-type.js';
import {lightGalley} from './galley-light.js';
import {fitRanges} from './galley-range.js';
import {roomEnamel} from './room-enamel.js';

const stock=['ink','weft','current','ripple','teal','paper','flight','opal','lavender',
 'cedar','oak','clay','biscuit','walnut','gilt','chalk','lit','frost','pine','celadon','mint','shoot','enamel','warmPool'];

// The passage can move room.center independently of the native equipment.
// Fit to the real collision face in the original workroom frame. This
// also lets a lighter payload adopt the moved cabinets without two skins.
function serviceCase(room,colliders,bay){
 const [ox,oy,oz]=room.frame.origin;
 const ray=new Ray(new Vector3(),new Vector3(0,0,1));
 const old=[bay,0,-15];
 for(const [x,,z] of [changePoint(old,'cabinet'),old]){
  const front=z-.55;
  if(!(bay===18?[-1,0,.36]:[-1,0,1]).every(u=>{
   ray.origin.set(ox+x+u,oy+1.6,oz+front-.36);
   const hit=colliders.raycast(ray,.4);
   return hit&&Math.abs(hit.distance-.36)<.006&&hit.normal.z<-.999;
  }))continue;
  if(bay!==18)return {x,front};
  // On the last bay, passageAxis compresses one edge but leaves
  // the other edge and the centre in place. Measure to the side
  // itself rather than scaling from room.width or a device flag.
  ray.origin.set(ox+x+1.2,oy+1.6,oz+z);
  ray.direction.set(-1,0,0);
  const side=colliders.raycast(ray,.84);
  ray.direction.set(0,0,1);
  if(side?.normal.x>.999&&side.distance>.092)return {x,front,right:1.2-side.distance};
 }
}

export function* galleySteps(rooms,bands,colliders,compact){
 const room=rooms.find(r=>r.id===GALLEY);
 if(!room)return [];
 const cabinet=serviceCase(room,colliders,0);
 if(!cabinet)return [];
 const shop=roomEnamel(room,bands,compact,stock,{},true);
 if(!shop)return [];
 const {x,front}=cabinet;
 const outside=shop.upright(front,-x,-1,0);
 const stamp=shop.inset(g=>{
  const centred=x===0;
  line(g,'BREAD',centred?256:166,64,centred?340:274,73,{display:true,track:.025});
  if(!centred){
   // A wheat ear on the handle end of the plate.
   g.save();g.translate(398,65);g.rotate(.65);
   g.fillStyle=paint.oak;g.fillRect(-4,-31,8,78);
   for(const h of [-1,1])for(let n=0;n<3;n++){
    g.beginPath();g.ellipse(13*h,18-n*19,7,15,-h*.78,0,2*Math.PI);g.fill();
   }
   g.restore();
  }
  if(centred)for(const h of [-1,1]){
   g.save();g.translate(256,63);g.scale(h,1);g.strokeStyle=paint.frost;g.lineWidth=12;
   g.beginPath();g.moveTo(214,-24);g.lineTo(237,0);g.lineTo(214,24);g.stroke();g.restore();
  }
 });
 coolingRack(outside,stamp(3,10,506,106));
 yield;
 countSlip(outside);
 yield;
 sideCasings(shop,x,front);
 loadDoor(shop,x,front);
 yield;
 const cases=[cabinet];
 const pot=serviceCase(room,colliders,-9);
 if(pot){
  cases.push(pot);
  const name=kettle(shop,pot.x,pot.front);
  steamRelief(shop,pot.x,pot.front);
  yield;
  stockPot(shop,pot.x,pot.front,name);
 }

 // The three outer bays share a pressed housing, but the work flows
 // in opposite directions. Used trays go in, drinks come out.
 const bus=serviceLettering(shop);
 for(const [bay,unit] of [[-18,0],[9,1],[18,2]]){
  yield;
  const fitting=serviceCase(room,colliders,bay);
  if(fitting){
   cases.push(fitting);
   serviceDoors(shop,fitting,bus,unit);
  }
 }
 const islands=yield* fitRanges(shop,room,colliders);
 const soup=islands.find(b=>b.slot===1&&b.z<0);
 if(soup)recipeStand(shop,soup.x+2.45,soup.z);
 if(islands.length===8&&room.polygon?.length)yield* lightGalley(shop,room,colliders,islands,cases,pot);
 return shop.finish().map(page=>({...page,printed:true}));
}
export function galley(rooms,bands,colliders){
 const gen=galleySteps(rooms,bands,colliders,false);
 let a=gen.next();
 while(!a.done)a=gen.next();
 return a.value;
}

// A pressed frame, a cooling rack and two loaves under the brow.
// Just the return and the handle project beyond the steel door.
function coolingRack(face,header){
 const {rect,polygon,pressing}=face;
 const folded=(colour,l,b,r,t,d,c=.06,back=0)=>pressing(colour,
  [[l+c,b,d],[r-c,b,d],[r,b+c,d],[r,t-c,d],[r-c,t,d],[l+c,t,d],[l,t-c,d],[l,b+c,d]],back);
 rect('ink',-1.1,.008,1.1,2.595,.004);
 rect('weft',-1.08,.085,1.08,2.56,.006);
 folded('paper',-1.046,.156,1.046,2.48,.012,.09,.006);
 rect('flight',-1.04,.32,-.948,2.29,.014);
 rect('ink',-.935,.48,.935,2.065,.016);
 rect('current',-.9,.528,.9,2.03,.018);
 rect('ink',-.852,.676,.852,1.607,.02);
 folded('ink',-1,2.075,1,2.527,.042,.068,.013);
 rect(header,-.958,2.101,.958,2.502,.044);
 rect('teal',-.77,2.052,.77,2.075,.023);
 for(let h of [-1,1]){
  for(const y of [.23,.596,2.53]){
   rect('ink',.987*h-.024,y-.024,.987*h+.024,y+.024,.02);
   rect('flight',.987*h-.014,y-.006,.987*h+.014,y+.006,.023);
  }
  for(const y of [.825,1.195])rect('ripple',h<0?-.85:.81,y,h<0?-.81:.85,y+.1,.025);
 }
 // Floured steel shelves. The last two loaves sit together on the
 // lower one. Scored crust opens in offset crescents along the spine.
 rect('ripple',-.81,.796,.81,.856,.022);
 breadPair(polygon);
 // Parchment curling over the empty shelf, with the front fold unrolled.
 polygon('biscuit',[[-.61,1.199,.039],[.31,1.198,.039],[.46,1.306,.022],[-.4,1.278,.022]]);
 polygon('chalk',[[-.642,1.134,.047],[-.39,1.148,.046],[-.352,1.234,.039],[-.61,1.226,.039]]);
 polygon('flight',[[-.642,1.134,.047],[-.61,1.126,.047],[-.39,1.148,.046]]);
 for(const y of [.745,1.19,1.397]){
  rect('walnut',-.868,y-.054,.869,y+.012,.034);
  rect('biscuit',-.82,y-.028,.82,y+.023,.036);
  rect('paper',-.82,y+.007,.71,y+.023,.038);
 }
 // Tare stop and folded basket handle.
 folded('ink',.856,.913,1.036,1.386,.051,.03,.012);
 rect('lit',.892,.99,.998,1.33,.062);
 rect('clay',.892,.96,.998,.99,.061);
 rect('chalk',.907,1.303,.983,1.316,.064);
 rect('lavender',-.886,.185,.91,.401,.019);
 rect('ink',-.904,.218,.888,.423,.021);
 rect('flight',-.886,.238,.87,.402,.023);
 for(const u of [-.758,-.642,-.526,-.41,.282,.398,.514,.63])
  rect('ink',u,.294,u+.071,.355,.025);
 rect('ink',-.24,.289,.20,.415,.027);
 rect('paper',-.211,.339,.173,.393,.029);
}

function drawPencil(polygon,slip,path){
 const trim=[],tri=[];
 for(let i=0;i<path.length;i++){
  const [x,y]=path[i],a=path[Math.max(i-1,0)],b=path[Math.min(i+1,path.length-1)];
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const r=(!i||i===path.length-1?2.4:4.1)/Math.hypot(dx,dy);
  for(const s of [r,-r])trim.push(slip(x-s*dy,y+s*dx,.0015));
  const k=i*2;
  if(i)tri.push(k-2,k,k-1,k-1,k,k+1);
 }
 polygon('ink',trim,tri);
}

function countSlip({rect,polygon}){
 // A scribbled ticket caught under a magnetic jaw. Its last edge
 // curls away from the face. Place it on the standing sightline.
 rect('ink',-.894,1.433,.894,1.993,.021);
 rect('weft',-.84,1.78,.84,1.955,.023);
 rect('teal',-.817,1.895,-.32,1.917,.025);
 rect('teal',.34,1.895,.807,1.917,.025);
 // The detents show how far the service shutters have opened.
 for(let i=0;i<7;i++){
  const u=i*.204-.69;
  rect('current',u,1.502,u+.16,1.676,.023);
  rect('weft',u+.012,1.528,u+.15,1.665,.024);
 }
 for(const u of [-.758,.758]){
  rect('ink',u-.065,1.815,u+.065,1.958,.026);
  rect('paper',u-.031,1.866,u+.031,1.928,.028);
 }
 // Chinagraph strokes follow the sloping paper. The walker can put
 // their nose about 18 cm from it, closer than one atlas texel per pixel.
 const slip=(u,v,ink=0)=>[(u-212)*.001,1.608+(64-v)*.0012+(212-u)*.00006,.037+(v-64)*.00013+ink];
 polygon('weft',[[-.203,1.478,.025],[.273,1.461,.025],[.241,1.69,.025],[-.219,1.715,.025]]);
 polygon('chalk',[slip(0,128),slip(379,128),slip(424,95),slip(424,0),slip(0,0)]);
 polygon('biscuit',[slip(379,128),slip(424,95),slip(376,99,.004)]);
 const pencil=path=>drawPencil(polygon,slip,path);
 pencil([[56,46],[69,32],[81,25],[94,23],[104,26],[108,32],[107,42],[99,54],[80,69],[41,96],[71,92],[93,92],[109,94]]);
 pencil([[179,28],[169,48],[159,73],[156,86],[158,92],[165,92],[181,82]]);
 pencil([[185,76],[200,72],[214,63],[218,55],[213,52],[205,53],[191,64],[184,81],[186,89],[194,93],[204,93],[219,88],[233,77]]);
 pencil([[222,111],[231,88],[239,61],[247,39],[255,29],[263,25],[275,27],[279,32]]);
 pencil([[225,62],[243,58],[261,56]]);
 pencil([[316,30],[303,55],[295,75],[294,88],[300,93],[311,92],[329,83]]);
 pencil([[282,60],[302,57],[338,55]]);
 pencil([[148,108],[196,105],[256,105],[306,103],[322,105]]);
 rect('flight',-.139,1.674,.103,1.733,.044);
 rect('paper',-.139,1.708,.103,1.733,.047);
 rect('weft',-.118,1.692,.078,1.703,.047);
 // A mechanical clock set just past the last tick.
 const rim=(r,d,f)=>polygon(f,Array.from({length:20},(_,i)=>{
  const t=Math.PI*i/10;return [.46+r*Math.cos(t),1.858+r*Math.sin(t),d];
 }));
 rim(.151,.028,'ink');rim(.133,.03,'flight');rim(.11,.032,'opal');
 for(let i=0;i<10;i++){
  const tick=t=>[Math.cos(t+i*Math.PI/5),Math.sin(t+i*Math.PI/5)];
  polygon('ink',[[.08,-.08],[.104,-.08],[.104,.08],[.08,.08]].map(([r,t])=>{
   const [x,y]=tick(t);return [.46+x*r,1.858+y*r,.034];
  }));
 }
 polygon('cedar',[[.369,1.887,.036],[.47,1.837,.036],[.486,1.869,.036]]);
 rim(.021,.037,'ink');
}

function breadPair(polygon){
 function loaf(u,v,s,dome){
  const layer=(colour,pts,d)=>polygon(colour,pts.map(([x,y])=>[u+x*s,v+y*s*(dome?1.34:1),d]));
  layer('cedar',[[-.34,.064],[-.26,0],[.264,0],[.344,.062],[.314,.152],[.196,.225],[-.15,.241],[-.29,.176]],.024);
  layer(dome?'clay':'oak',[[-.329,.077],[-.21,.046],[.19,.068],[.322,.116],[.26,.192],[.122,.239],[-.164,.242],[-.282,.167]],.026);
  if(dome){
   layer('walnut',[[-.264,.159],[-.054,.118],[.147,.15],[.225,.198],[.058,.165],[-.132,.149]],.027);
   layer('oak',[[-.231,.157],[-.152,.149],[.054,.16],[.216,.20],[.152,.23],[-.1,.24]],.028);
   layer('chalk',[[-.096,.239],[-.029,.163],[.004,.168],[-.044,.239]],.029);
  }else for(const x of [-.18,-.03,.13]){
   layer('cedar',[[x-.058,.102],[x+.009,.14],[x+.086,.242],[x+.037,.242],[x-.032,.169]],.028);
   layer('chalk',[[x-.054,.102],[x+.008,.16],[x+.088,.241],[x+.045,.241],[x-.017,.18]],.03);
  }
 }
 loaf(-.38,.748,1.06,false);
 loaf(.393,.752,.827,true);
}

// A pass-through cooler. From the prep aisle the back is a loading
// shutter with a seal and two rails. Leave a window for the supplied
// status graphic above the temperature readout.
function loadDoor(shop,x,front){
 const {rect,pressing,polygon}=shop.upright(front+1.1,-x,1,0);
 const label=shop.sheet(g=>{
  line(g,'COOLING',256,65,434,82,{display:true,track:.022});
 });
 rect('ink',-1.092,.015,1.092,1.818,.016);
 rect('weft',-1.086,1.808,-.293,2.562,.017);
 rect('weft',.293,1.808,1.086,2.562,.017);
 rect('ink',-.31,2.17,.31,2.56,.017);
 for(const [l,r] of [[-1.045,-.37],[.37,1.045]]){
  rect('paper',l,1.781,r,2.514,.024);
  rect('lavender',l,2.184,r,2.247,.026);
 }
 rect(label(2,2,508,124),-.884,2.23,.884,2.55,.035);
 rect('teal',-.67,2.209,.67,2.23,.036);
 for(let h of [-1,1]){
  rect('paper',.97*h-.084,.147,.97*h+.084,1.777,.029);
  for(const y of [.39,.95,1.45]){
   const u=h*.969;
   rect('ink',u-.054,y,u+.054,y+.228,.043);
   rect('flight',u-.035,y+.022,u+.035,y+.189,.045);
  }
 }
 // Brushed metal lip sits over the original split at 1.30 m.
 rect('paper',-1.02,1.18,1.02,1.434,.049);
 rect('lavender',-.7,1.202,.666,1.313,.052);
 rect('ink',-.667,1.233,.68,1.38,.054);
 pressing('weft',[[-.613,1.278,.072],[.618,1.278,.072],[.618,1.363,.072],[-.613,1.363,.072]],.052);
 rect('flight',-.56,1.315,.45,1.363,.073);
 rect('paper',-.56,1.35,.39,1.364,.074);
 for(const h of [-1,1]){
  rect('current',h*.602-.192,1.464,h*.602+.192,1.75,.024);
  for(let i=0;i<3;i++){
   const b=1.51+i*.073;
   rect('ink',h*.602-.141,b,h*.602+.141,b+.031,.027);
   rect('ripple',h*.602-.141,b+.031,h*.602+.141,b+.046,.029);
  }
 }
 // Two stamped numerals and a degree circle, in the same plane as
 // the door. At full contact they fill the central third of the frame.
 function number(x,segments){
  for(const i of segments){
   const length=.039,half=.009;
   const u=i<4?x+.009+i%2*.086:x+.052;
   const v=i<4?1.5565+Math.floor(i/2)*.089:1.512+(i-4)*.089;
   polygon('frost',[[-length,0],[-.031,-half],[.031,-half],[length,0],[.031,half],[-.031,half]]
    .map(([a,b])=>i<4?[u-b,v+a,.028]:[u+a,v+b,.028]));
  }
 }
 number(-.156,[0,3,4,5,6]);number(-.026,[0,1,2,4,5,6]);
 for(const [c,r,d] of [['frost',.027,.028],['ink',.015,.031]]){
  const points=Array.from({length:10},(_,i)=>[.139+r*Math.cos(i*Math.PI/5),1.677+r*Math.sin(i*Math.PI/5),d]);
  polygon(c,points);
 }
 rect('weft',-.842,.678,.842,1.164,.023);
 rect('ripple',-.828,.717,.812,1.153,.025);
 rect('ink',-.755,.738,.751,1.07,.027);
 // Look at the other side of the same pair of loaves.
 breadPair((stock,points)=>polygon(stock,points.map(([u,y,d])=>[-u,y,d+.006]).reverse()));
 rect('biscuit',-.746,.745,.744,.769,.038);
 rect('weft',-.842,.179,.842,.66,.023);
 for(let i=0;i<4;i++){
  const y=.241+.099*i;
  rect('ink',-.658,y,.656,y+.056,.029);
  rect('ripple',-.658,y+.046,.656,y+.076,.03);
 }
}

// The two narrow returns explain the cooling channel. A fan seen
// through its iris on the intake, a row of angled louvres at the outlet.
function sideCasings(shop,x,front){
 for(const h of [-1,1]){
  const {rect,polygon,pressing}=shop.upright(front+.55,-x-h*1.1,0,-h);
  rect('ink',-.548,.016,.548,2.59,.003);
  rect('weft',-.528,.108,.528,2.565,.005);
  rect('paper',-.476,.201,.476,2.232,.007);
  rect('flight',-.476,.201,-.402,2.232,.009);
  rect('lavender',-.478,2.16,.478,2.232,.011);
  rect('teal',-.477,2.232,.477,2.253,.013);
  rect('ink',-.403,.723,.417,1.99,.011);
  rect('current',-.38,.758,.39,1.961,.013);
  if(h===1){
   const disc=(colour,r,d)=>{
    const points=Array.from({length:24},(_,i)=>[r*Math.cos(i*Math.PI/12),1.604+r*Math.sin(i*Math.PI/12),d]);
    polygon(colour,points);
   };
   disc('ink',.351,.015);disc('paper',.316,.017);disc('ink',.283,.019);
   for(let i=0;i<5;i++){
    const a=i*Math.PI*.4,c=Math.cos(a),s=Math.sin(a);
    polygon('ripple',[[.07,-.029],[.194,-.129],[.234,-.085],[.25,0],[.202,.049],[.066,.039]].map(([u,v])=>[u*c-v*s,1.604+u*s+v*c,.022]));
    polygon('flight',[[.074,.011],[.249,-.031],[.232,.018],[.069,.039]].map(([u,v])=>[u*c-v*s,1.604+u*s+v*c,.024]));
   }
   disc('teal',.083,.026);disc('weft',.043,.028);
  }
  for(let j=0;j<(h===1?3:8);j++){
   const y=.822+j*.138;
   rect('ink',-.299,y,.297,y+.089,.016);
   pressing('flight',[[-.303,y+.044,.031],[.297,y+.044,.031],[.31,y+.108,.019],[-.28,y+.108,.019]],.016);
  }
  for(const u of [-.298,.279]){
   rect('ink',u-.059,.333,u+.059,.549,.012);
   rect('flight',u-.035,.362,u+.033,.519,.014);
   rect('weft',u-.022,.407,u+.022,.426,.016);
  }
 }
}

// The batch kettle fills from the kitchen side. A short curved top
// and the flanged steam relief break the run of flat cupboard tops.
function kettle(shop,x,z){
 const face=shop.upright(z,-x,-1,0),{rect,polygon,pressing}=face;
 const letters=shop.sheet(g=>{
  line(g,'SOUP',128,63,214,76,{display:true,track:.02});
  line(g,'PEA + MINT',387,65,223,45,{display:true,ink:paint.mint});
 });
 rect('ink',-1.094,.014,1.094,2.6,.006);
 rect('pine',-1.048,.133,1.048,2.569,.008);
 rect('celadon',-.995,.207,.995,2.472,.01);
 // Coated boiler. Narrow metal reflection on each change of slope.
 const rim=[[-.92,1.76],[-.83,1.495],[-.567,1.324],[.575,1.324],[.846,1.466],[.928,1.721],[.928,2.31],[-.92,2.31]];
 polygon('ink',rim.map(([a,b])=>[a,b,.013]));
 polygon('current',rim.map(([a,b])=>[a*.954,(b-1.799)*.917+1.799,.015]));
 polygon('weft',[[.36,1.36,.017],[.542,1.36,.017],[.788,1.501,.017],[.884,1.784,.017],[.884,2.16,.017],[.606,2.16,.017]]);
 rect('ink',-.953,2.105,.94,2.534,.027);
 rect(letters(5,8,246,112),-.048,2.109,.9,2.53,.028);
 rect('teal',.032,2.084,.842,2.104,.029);
 polygon('mint',[[-.734,2.343,.031],[-.617,2.202,.031],[-.375,2.202,.031],[-.259,2.343,.031]]);
 rect('paper',-.767,2.344,-.231,2.37,.032);
 rect('teal',-.6,2.174,-.385,2.191,.031);
 for(let i=0;i<3;i++){
  const a=-.607+i*.104;
  polygon('paper',[[a,2.397,.032],[a+.031,2.397,.032],[a+.077,2.482,.032],[a+.053,2.482,.032]]);
 }
 // Sight glass, quantity scale and brass shutoff.
 rect('ink',-.236,1.417,.266,2.02,.02);
 rect('pine',-.19,1.456,.206,1.991,.022);
 rect('shoot',-.181,1.455,.194,1.697,.024);
 rect('mint',-.181,1.665,.194,1.698,.026);
 for(let i=0;i<8;i++){
  const b=1.491+i*.065;
  rect(i<4?'ink':'paper',-.18,b,i%2?-.124:-.072,b+.011,.027);
 }
 rect('paper',.139,1.541,.157,1.952,.028);
 for(let i=0;i<3;i++){
  const a=-.806+i*.089;
  rect('teal',a,1.708,a+.027,1.99,.022);
 }
 rect('ink',-.87,.622,.844,1.289,.016);
 rect('weft',-.814,.733,.797,1.184,.02);
 rect('ink',-.706,.731,-.041,1.17,.023);
 rect('ink',-.614,1.147,-.197,1.477,.025);
 rect('clay',-.543,1.247,-.294,1.436,.036);
 rect('oak',-.495,1.247,-.448,1.429,.038);
 rect('flight',-.492,1.091,-.352,1.27,.041);
 rect('current',-.489,1.102,-.462,1.244,.043);
 pressing('ink',[[-.611,1.217,.057],[-.274,1.217,.057],[-.083,1.26,.057],[-.102,1.327,.057],[-.631,1.291,.057]],.032);
 rect('teal',-.57,1.253,-.325,1.283,.058);
 for(let [r,d,c] of [[.081,.059,'ink'],[.058,.061,'oak'],[.029,.063,'walnut']]){
  polygon(c,Array.from({length:12},(_,i)=>[-.417+r*Math.cos(i*Math.PI/6),1.273+r*Math.sin(i*Math.PI/6),d]));
 }
 rect('flight',-.504,1.086,-.343,1.113,.047);
 rect('ink',-.477,1.073,-.383,1.087,.045);
 for(let i=0;i<4;i++){
  const l=i?.168:-.632,b=.73+(i?i-1:0)*.079,d=i? .006*(4-i):0;
  polygon('ink',[[l,b+.193,.031+d],[l+.09,b,.031+d],[l+.404,b,.031+d],[l+.492,b+.193,.031+d]]);
  polygon('paper',[[l+.03,b+.164,.033+d],[l+.109,b+.018,.033+d],[l+.377,b+.018,.033+d],[l+.455,b+.164,.033+d]]);
  rect('pine',l+.049,b+.118,l+.444,b+.136,.035+d);
 }
 rect('ink',-.653,.286,.666,.553,.02);
 rect('paper',-.587,.31,.592,.518,.022);
 rect('pine',-.246,.376,.246,.503,.024);
 return letters(261,36,247,59);
}

function steamRelief(shop,x,z){
 const {polygon}=shop.face((u,v,d)=>shop.point(z+.55-d,v,-x+u));
 // True sections. Leave a dark reveal where the hood rests on the case.
 function bell(u,sections,n=12){
  let lower;
  for(const [height,wide,deep,lit,shade] of sections){
   const ring=Array.from({length:n},(_,i)=>{
    const t=(i+.5)*Math.PI*2/n;
    return [u+wide*Math.cos(t),height,-deep*Math.sin(t)];
   });
   if(lower)for(let i=0;i<n;i++){
    const j=(i+1)%n;
    polygon(i>n/4&&i<=n*.57?shade:lit,[lower[i],lower[j],ring[j],ring[i]]);
   }
   lower=ring;
  }
  polygon('paper',lower);
 }
 bell(0,[[2.588,.939,.46],[2.682,.939,.46,'weft','ink'],[2.784,.787,.411,'celadon','lavender']]);
 bell(-.421,[[2.771,.201,.201],[2.947,.17,.17,'pine','ink'],[2.966,.258,.258,'ink','ink'],[3.036,.258,.258,'oak','clay']]);
 bell(.431,[[2.77,.11,.11],[2.91,.11,.11,'flight','current'],[2.94,.123,.123,'weft','ink']],8);
}

function stockPot(shop,x,z,recipe){
 const {rect,polygon}=shop.upright(z+1.1,-x,1,0);
 rect('ink',-1.096,.016,1.096,1.78,.016);
 rect('celadon',-1.075,.153,1.075,1.762,.021);
 rect('pine',-1.08,2.19,1.08,2.58,.021);
 for(let i of [-1,1]){
  const u=.706*i;
  rect('pine',u-.369,1.734,u+.369,2.21,.02);
  rect('weft',u-.284,1.856,u+.284,2.062,.028);
  rect('flight',u-.22,1.95,u+.22,2.039,.033);
  rect('ink',u-.055,.318,u+.055,1.332,.054);
  rect('teal',u-.027,.536,u+.027,1.183,.057);
  rect('paper',u-.028,1.084,u+.028,1.12,.058);
 }
 rect('ink',-.61,.364,.61,1.785,.045);
 rect('weft',-.574,.409,.574,1.358,.047);
 rect(recipe,-.647,2.237,.647,2.551,.026);
 peaMint({rect,polygon});
 rect('flight',-.415,1.299,.415,1.334,.054);
 for(let i=0;i<4;i++)rect('ink',-.414,.47+i*.091,.415,.514+i*.091,.051);
 // Recipe cassette and the flat rim of a half-open filling hatch.
 rect('lavender',-.43,.936,.478,1.167,.049);
 rect('ink',-.492,.974,.388,1.22,.052);
 polygon('paper',[[-.491,.993,.066],[.389,.993,.066],[.35,1.156,.055],[-.448,1.156,.055]]);
 for(let h of [-1,1]){
  const {rect,polygon}=shop.upright(z+.55,-x-h*1.1,0,-h);
  rect('ink',-.549,.02,.549,2.59,.005);
  rect('celadon',-.513,.16,.512,2.57,.008);
  rect('pine',-.513,2.189,.512,2.57,.011);
  rect('current',-.42,.369,.412,2.013,.011);
  rect('weft',-.378,.412,.371,1.973,.013);
  for(let i=0;i<2;i++){
   const a=-.237+.299*i;
   rect('ink',a-.031,.455,a+.212,1.872,.015);
   rect(i?'oak':'mint',a,.466,a+.113,1.827,.018);
   rect('paper',a+.024,.48,a+.052,1.827,.02);
   for(const b of [.692,1.395,1.787]){
    rect('ink',a-.044,b,a+.195,b+.104,.023);
    rect('flight',a-.061,b+.031,a+.179,b+.089,.026);
   }
  }
  polygon('weft',[[-.36,.485,.021],[.35,.485,.021],[.35,.62,.021],[-.36,.62,.021]]);
 }
}

// A removable enamel recipe tile. The pea pod opens underneath the
// sprig. Keep the drawing sharp at the 20 cm stop under the name.
function peaMint({rect,polygon}){
 rect('celadon',-.347,1.446,.347,1.76,.048);
 for(let u of [-.286,.286]){
  rect('weft',u-.019,1.571,u+.019,1.642,.052);
  rect('paper',u-.012,1.593,u+.011,1.616,.053);
 }
 sprig(polygon);
}
function sprig(polygon){
 function leaf(c,d,points){
  polygon(c,points.map(([a,b])=>[a*.001,b*.001+1.6,d]));
 }
 leaf('ink',.05,[[-214,21],[-189,-28],[-138,-62],[-67,-76],[5,-63],[61,-26],[72,3],[-28,13],[-108,10]]);
 leaf('pine',.051,[[-196,12],[-178,-22],[-124,-56],[-63,-65],[0,-53],[47,-24],[56,-4],[-63,-4]]);
 for(const [x,y,r] of [[-143,0,31],[-76,-18,35],[-6,-9,33]]){
  for(const [c,z,size] of [['ink',.052,r],['shoot',.053,r-7]]){
   leaf(c,z,Array.from({length:12},(_,i)=>[x+size*Math.cos(i*Math.PI/6),y+size*Math.sin(i*Math.PI/6)]));
  }
  leaf('chalk',.054,[[x-17,y+5],[x-9,y+6],[x-3,y+14],[x-13,y+16]]);
 }
 leaf('mint',.055,[[-165,-35],[-108,-61],[-24,-60],[28,-31],[-42,-57],[-105,-56]]);
 leaf('pine',.05,[[47,-40],[56,-45],[126,12],[116,13]]);
 leaf('ink',.051,[[101,1],[114,22],[106,51],[72,77],[29,85],[36,40],[54,14]]);
 leaf('teal',.052,[[100,9],[108,19],[97,46],[73,65],[40,73],[48,43],[66,22]]);
 leaf('ink',.053,[[82,-8],[123,-38],[166,-39],[216,-7],[181,16],[147,25],[110,15]]);
 leaf('pine',.054,[[95,-6],[128,-28],[164,-30],[201,-7],[163,13],[144,16],[111,6]]);
 leaf('opal',.055,[[101,-6],[173,-5],[142,-1],[108,0]]);
 leaf('paper',.055,[[57,52],[70,29],[97,9]]);
}

// Read from both aisles. The short names share one layer.
function serviceLettering(shop){
 const letter=shop.sheet(g=>{
  for(const [i,text] of ['TRAYS','CLEAN','TEA','STEEP','WATER','FILTER'].entries()){
   const dx=i%2*256;
   line(g,text,128+dx,21+Math.floor(i/2)*43,219,34,{display:true,track:.03});
   g.fillStyle=i===2||i===3?paint.oak:paint.teal;
   g.fillRect(dx+9,14+Math.floor(i/2)*43,4,14);
   g.fillRect(dx+243,14+Math.floor(i/2)*43,4,14);
  }
 });
 return (unit,staff)=>letter(staff?260:4,2+43*unit,248,39);
}
function serviceDoors(shop,{x,front,right=1.1},label,unit){
 const span=(right+1.1)/2.2,mid=(right-1.1)/2;
 const trim=['teal','oak','frost'][unit],skin=['paper','biscuit','flight'][unit];
 for(let h of [-1,1]){
  const {rect,polygon}=shop.upright(front+.55,-x-(h>0?right:-1.1),0,-h);
  rect('ink',-.547,.016,.547,2.59,.004);
  rect(skin,-.514,.169,.514,2.545,.007);
  rect('weft',-.516,2.13,.516,2.526,.011);
  rect(trim,-.521,2.085,.521,2.129,.012);
  rect('ink',-.344,.314,.358,1.918,.009);
  rect('current',-.312,.36,.33,1.736,.011);
  for(let j=0;j<3;j++){
   const y=.526+.359*j;
   rect('ink',-.256,y,.236,y+.129,.014);
   polygon('flight',[[-.253,y+.078,.029],[.24,y+.078,.029],[.23,y+.138,.015],[-.235,y+.138,.015]]);
  }
  rect(trim,-.192,1.799,.193,1.849,.017);
  for(const a of [-.162,.163]){
   rect('ink',a-.037,1.567,a+.037,1.643,.017);
   rect(skin,a-.023,1.587,a+.023,1.621,.019);
   rect('ink',a-.016,1.6,a+.014,1.61,.021);
  }
 }
 for(const staff of [false,true]){
  const face=shop.face((u,v,d)=>shop.point(front+(staff?1.1+d:-d),v,-x-mid+(staff?-1:1)*u*span));
  const {rect}=face;
  // Centre reveal around the native screen. The stainless pull at
  // 1.30 m belongs to the loading door, below the charge indicator.
  const d=staff ? .043:.009;
  rect('ink',-1.097,.015,1.097,1.808,d);
  rect(skin,-1.063,.134,1.063,1.782,d+.002);
  rect('ink',-1.093,2.162,1.093,2.592,d);
  rect(label(unit,staff),-.836,2.22,.836,2.521,d+.003);
  rect(trim,-.998,2.17,.303,2.211,d+.003);
  for(const h of [-1,1]){
   const l=h<0?-1.093:staff?(.284-mid)/span:.285;
   const r=h>0?1.093:staff?(-.284-mid)/span:-.285;
   const third=(r-l)*.25;
   rect('ink',l,1.778,r,2.188,d-.003);
   rect('weft',l+.03,1.816,r-.03,2.141,d+.002);
   rect(trim,l+third,1.926,r-third,2.016,d+.004);
   rect('paper',l+third,1.99,(l+r)*.5,2.013,d+.006);
   rect('ink',h*.969-.032,.401,h*.969+.032,1.636,d+.004);
  }
  if(!staff)rect('ink',-.35,1.773,.35,2.177,d);
  rect('ink',-.856,.223,.856,.401,d+.005);
  rect('ripple',-.796,.261,.799,.324,d+.007);
  rect('weft',-.852,.449,.852,1.751,d+.005);
  rect('ink',-.81,.494,.81,1.718,d+.007);
  if(unit===0)trayRun(face,staff,d+.01);
  else if(staff)cartridges(face,unit,d+.01);
  else fillPoint(face,unit,d+.01);
 }
}

function trayRun({rect,polygon},staff,d){
 // A tilted mouth and nested pans on the return. Separate stack of
 // clean, dry trays inside, with a folded tea towel hooked over one.
 const lip=staff?'mint':'flight';
 const n=staff?6:2;
 for(let i=0;i<n;i++){
  const y=.563+.113*i,x=i===n-1&&!staff ? .113:0;
  polygon('ripple',[[x-.58,y,d],[x+.56,y,d],[x+.62,y+.102,d],[x-.64,y+.102,d]]);
  rect(lip,x-.646,y+.067,x+.624,y+.105,d+.002);
  rect('paper',x-.571,y+.094,x+.343,y+.109,d+.004);
 }
 rect('current',-.733,1.363,.733,1.71,d+.002);
 const h=staff?-1:1;
 for(const u of [-.409,0,.409]){
  // A folded tray with a slot. Chevrons point in or out.
  rect(lip,u-.159,1.427,u+.159,1.452,d+.004);
  for(let i=0;i<2;i++){
   const y=1.553+i*.072;
   for(const s of [-1,1]){
    const pts=[[0,y-.047*h],[.107*s,y+.002*h],[.107*s,y+.04*h],[0,y-.011*h]];
    if(s*h<0)pts.reverse();
    polygon('teal',pts.map(([x,b])=>[x+u,b,d+.004]));
   }
  }
 }
 if(staff){
  rect('lavender',-.39,.745,-.095,1.213,d+.005);
  rect('paper',-.423,.768,-.124,1.234,d+.007);
  for(const x of [-.376,-.33])rect('pine',x,.771,x+.023,1.23,d+.009);
 }else{
  polygon('current',[[-.804,.926,d],[.804,.926,d],[.637,1.062,d-.002],[-.721,1.062,d-.002]]);
  rect('teal',-.805,.898,.804,.941,d+.009);
  rect('paper',-.604,.921,.311,.937,d+.011);
 }
}

function cartridges({rect,polygon},unit,d){
 const hot=unit===1;
 for(let h of [-1,1]){
  const u=h*.37;
  const tone=hot?(h<0?'oak':'mint'):(h<0?'flight':'frost');
  rect('ripple',u-.064,.52,u+.064,1.701,d);
  const r=hot ? .283:.203;
  polygon('current',[[u-r,.829,d+.003],[u-r+.063,.65,d+.003],[u+r-.063,.65,d+.003],[u+r,.829,d+.003],[u+r,1.42,d+.003],[u+r-.094,1.535,d+.003],[u-r+.094,1.535,d+.003],[u-r,1.42,d+.003]]);
  rect(tone,u-r+.02,.82,u+r-.02,1.401,d+.005);
  rect('paper',u-r+.069,.839,u-r+.096,1.372,d+.007);
  rect('weft',u-r,.893,u+r,1.093,d+.009);
  for(let i=0;i<(h<0?1:2);i++)rect(tone,u-.067+i*.078,.922,u-.023+i*.078,1.069,d+.011);
  rect('weft',u-.144,1.486,u+.144,1.658,d+.01);
  rect(tone,u-.124,1.533,u+.124,1.629,d+.012);
 }
 rect('teal',-.046,1.591,.045,1.692,d+.005);
 rect('opal',-.046,1.665,.045,1.692,d+.006);
}

function fillPoint({rect,polygon,pressing},unit,d){
 const hot=unit===1;
 const tone=hot?'oak':'frost';
 // One brow over the tap, bent steel return on each side of it.
 rect('current',-.749,.632,.749,1.629,d);
 rect('weft',-.68,.665,.68,1.42,d+.002);
 rect('ink',-.319,1.168,.288,1.563,d+.004);
 rect('flight',-.069,1.107,.048,1.342,d+.009);
 rect('paper',-.052,1.107,-.03,1.29,d+.01);
 pressing('ink',[[-.752,1.326,d+.023],[.752,1.326,d+.023],[.737,1.709,d+.019],[-.737,1.709,d+.019]],d+.002);
 rect('weft',-.706,1.401,.691,1.677,d+.025);
 for(const h of [-1,1]){
  const u=h*.436;
  rect(tone,u-.138,1.506,u+.135,1.567,d+.029);
  rect('opal',u-.138,1.55,u+.055,1.567,d+.031);
 }
 rect('lavender',-.641,.602,.643,.68,d+.02);
 rect('paper',-.575,.663,.641,.709,d+.022);
 if(hot){
  // Tin mug ready under the spout. Three trails of steam.
  rect('ink',.114,.776,.327,.951,d+.006);
  rect('paper',.145,.802,.305,.933,d+.009);
  rect('weft',.177,.831,.273,.901,d+.011);
  polygon('ink',[[-.232,.711,d+.013],[.176,.711,d+.013],[.213,1.014,d+.013],[-.253,1.014,d+.013]]);
  rect('oak',-.205,.738,.156,.984,d+.016);
  rect('clay',-.206,.738,-.134,.941,d+.018);
  rect('paper',-.212,.956,.158,.99,d+.02);
  // Bent wire handle, flared lip and the lit side of two curls.
  const mark=(c,z,pts,idx)=>polygon(c,pts.map(([a,b])=>[a*.001,1.576+b*.001,d+.026+z*.001]),idx);
  mark('oak',0,[[38,-81],[86,-81],[105,-66],[112,-44],[105,-23],[48,-23]]);
  mark('weft',1,[[45,-68],[80,-68],[92,-56],[95,-44],[92,-37],[54,-37]]);
  mark('paper',2,[[-93,-19],[-85,-78],[-66,-98],[36,-98],[59,-72],[67,-19]]);
  mark('clay',3,[[-81,-26],[-71,-69],[-55,-88],[-35,-88],[-51,-69],[-61,-26]]);
  mark('oak',3,[[-101,-24],[74,-24],[74,-9],[-101,-9]]);
  mark('paper',3,[[-108,-107],[-86,-120],[67,-120],[88,-107]]);
  for(const u of [-36,14]){
   const left=[[-3,1],[-10,24],[-6,48],[7,69],[7,94],[-1,107]];
   const right=[[4,1],[6,22],[17,45],[21,66],[14,96],[3,107]];
   const strip=left.flatMap(([a,b],i)=>[[u+a,b],[u+right[i][0],right[i][1]]]);
   const ix=left.flatMap((_,i)=>i?[2*i-2,2*i-1,2*i,2*i,2*i-1,2*i+1]:[]);
   mark('oak',2,strip,ix);
  }
 }else{
  // The cradle takes a tall bottle. Thumb release behind the neck.
  rect('ink',-.161,.753,.163,1.092,d+.008);
  rect('teal',-.124,.753,.128,1.071,d+.009);
  rect('weft',-.071,.78,.076,1.032,d+.011);
  rect('flight',-.344,.722,.348,.783,d+.012);
  for(let u of [-.471,.472]){
   rect('current',u-.114,.785,u+.118,1.29,d+.009);
   rect('ink',u-.055,.823,u+.062,1.208,d+.01);
   for(let i=0;i<4;i++)rect(i<3?'teal':'ripple',u-.035,.847+i*.089,u+.04,.899+i*.089,d+.012);
  }
  polygon(tone,[[0,1.682,d+.026],...Array.from({length:15},(_,i)=>{
   const angle=-Math.PI*.72+i*Math.PI*1.44/14;
   return [.082*Math.sin(angle),1.533-.082*Math.cos(angle),d+.026];
  })]);
  polygon('teal',[[.018,1.462,d+.027],[.057,1.48,d+.027],[.077,1.524,d+.027],[.026,1.493,d+.027],[-.046,1.482,d+.027]]);
  polygon('paper',[[-.067,1.518,d+.028],[-.05,1.512,d+.028],[-.036,1.557,d+.028],[-.039,1.582,d+.028],[-.062,1.55,d+.028]]);
 }
}

// A batch tally faces the pass, instructions face the cook.
// The clip stands behind the cutting board, inside the worktop.
function recipeStand(shop,x,z){
 const card=shop.upright(z+.438,-x,1,0);
 const high=shop.face((u,v,h)=>shop.point(z-v,h,-x-u));
 high.pressing('ink',[[-.363,-.554,1.013],[-.056,-.554,1.013],[-.056,-.354,1.013],[-.363,-.354,1.013]],.976);
 high.pressing('current',[[-.263,-.454,1.268],[-.187,-.454,1.268],[-.187,-.422,1.268],[-.263,-.422,1.268]],1.008);
 card.rect('flight',-.239,1.02,-.224,1.21,.018);
 const ccw=[[-.301,1.231],[.327,1.205],[.341,1.511],[-.289,1.537]];
 card.pressing('ink',ccw.map(([x,y])=>[x,y,.022]),-.022);
 const back=shop.upright(z+.438,-x,-1,0);
 back.polygon('ink',ccw.map(([x,y])=>[-x,y,.022]).reverse());
 function label(side){
  return (a,b,c=.023)=>[side*((a-266)*.00111+.013-(b-126)*.000045),1.371+(126-b)*.0011+(266-a)*.000046,c];
 }
 // Ticks on the outside, note on the reverse. The rail is drawn
 // through the jaws. The paper barely reaches the right corner.
 const paper=label(1);
 const stamp=label(-1);
 card.polygon('chalk',[paper(0,248),paper(471,248),paper(533,199),paper(533,0),paper(0,0)]);
 card.polygon('biscuit',[paper(471,248),paper(533,199),paper(482,195,.024)]);
 back.polygon('celadon',[stamp(0,0),stamp(533,0),stamp(533,248),stamp(0,248)]);
 // The batch tally carries the same pea and sprig as the kettle.
 sprig((colour,points)=>back.polygon(colour,points.map(([u,y,d])=>[u*.717-.013,(y-1.6)*.731+1.389,d-.026])));
 for(let i=0;i<5;i++){
  const u=i*.076-.138;
  back.rect('ink',u-.019,1.254,u+.016,1.302,.024);
  back.rect(i<3?'teal':'paper',u-.013,1.266,u+.011,1.30,.026);
 }
 for(const g of [back,card]){
  g.rect('ink',-.08,1.478,.07,1.565,.027);
  g.rect('teal',-.066,1.489,.059,1.553,.029);
  g.rect('flight',-.04,1.529,.04,1.544,.031);
 }
 const slip=(x,y,d)=>paper(x,y,.023+d);
 const stroke=path=>drawPencil(card.polygon,slip,path);
 stroke([[36,125],[48,98],[69,50],[75,45],[72,75],[76,104],[84,100],[107,69],[136,44],[130,67],[114,112],[117,120]]);
 stroke([[177,68],[165,92],[160,113],[168,118],[182,108]]);
 stroke([[181,47],[187,38]]);
 stroke([[206,70],[201,89],[190,117],[211,89],[228,74],[240,72],[238,86],[227,112],[234,117],[254,104]]);
 stroke([[296,45],[276,81],[266,107],[271,119],[282,117],[301,103]]);
 stroke([[255,77],[282,73],[317,72]]);
 stroke([[292,127],[272,167],[263,199],[271,212],[294,196]]);
 stroke([[361,157],[344,154],[325,162],[308,182],[302,199],[307,207],[317,204],[343,181],[359,156],[348,181],[343,197],[348,204],[368,192]]);
 stroke([[424,152],[405,151],[390,158],[390,168],[403,179],[405,190],[393,201],[370,202],[366,196]]);
 stroke([[479,127],[455,165],[445,188],[448,199],[460,201],[479,190]]);
 stroke([[432,160],[462,156],[503,153]]);
 stroke([[231,228],[321,223],[392,220],[462,219]]);
}
