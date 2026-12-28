import {Ray,Vector3} from 'three';
import {paint} from '../album.js';
import {GALLEY,changePoint} from '../plan/ship-room-relayout.js';
import {line} from './liner-type.js';
import {roomEnamel} from './room-enamel.js';

const stock=['ink','weft','current','ripple','teal','paper','flight','opal','lavender',
 'cedar','oak','clay','biscuit','walnut','gilt','chalk','lit','frost'];

// The passage can move room.center independently of the native equipment.
// Fit to the real collision face in the original workroom frame. This
// also lets a lighter payload adopt the moved cabinets without two skins.
function breadCase(room,colliders){
 const [ox,oy,oz]=room.frame.origin;
 const ray=new Ray(new Vector3(),new Vector3(0,0,1));
 const old=[0,0,-15];
 for(const [x,,z] of [changePoint(old,'cabinet'),old]){
  const front=z-.55;
  if([-1,0,1].every(u=>{
   ray.origin.set(ox+x+u,oy+1.6,oz+front-.36);
   const hit=colliders.raycast(ray,.4);
   return hit&&Math.abs(hit.distance-.36)<.006&&hit.normal.z<-.999;
  }))return {x,front};
 }
}

export function* galleySteps(rooms,bands,colliders,compact){
 const room=rooms.find(r=>r.id===GALLEY);
 if(!room)return [];
 const cabinet=breadCase(room,colliders);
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
 function pencil(path){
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
