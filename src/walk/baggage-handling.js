import {Ray,Vector3} from 'three';
import {paint} from '../album.js';
import {line} from './liner-type.js';
import {roomEnamel} from './room-enamel.js';

// The handling line is the straight conveyor beyond the public front.
// The reclaim carousels and the luggage that travels on them are separate.
const stock=['ink','weft','current','ripple','flight','paper','opal','frost',
 'teal','lit','oak','cedar','gilt','brass','sky','ocean',
 'walnut','clay','biscuit','celadon','lavender','enamel','warmPool','watchBlue'];

// The public frontage can move independently of the equipment. Look
// along the door axis for both shoulders, then measure the far end,
// sides and supporting plate. A different bench gets no loose parts.
function conveyor(room,colliders){
 const {frame:{origin:[ox,,oz]},door,y}=room;
 const ray=new Ray(new Vector3(),new Vector3());
 function hit(u,h,z,dx,dy,dz,limit){
  ray.origin.set(ox+u,y+h,z);
  ray.direction.set(dx,dy,dz);
  const r=colliders.raycast(ray,limit);
  if(r&&r.normal.dot(ray.direction)<-.999)return r.distance;
 }
 const from=door.center[2]+.32;
 const near=hit(0,.54,from,0,0,1,5);
 if(!(near>2))return;
 const z=from+near+2.5;
 if(!(Math.abs(hit(0,.54,z+2.71,0,0,-1,.3)-.21)<.004))return;
 for(const side of [-1,1]){
  if(![hit(side*.967,.707,z-2.69,0,0,1,.3)-.19,
   hit(side*1.52,.308,z,-side,0,0,.41)-.27,
   hit(0,1.1,z+side*2.364,0,-1,0,.45)-.325].every(t=>Math.abs(t)<.004))return;
 }
 return z-oz;
}

export function* handlingSteps(rooms,bands,colliders,compact){
 const room=rooms.find(r=>r.id==='d02-new-5');
 if(!room)return [];
 const z=conveyor(room,colliders);
 if(z===undefined)return [];
 const shop=roomEnamel(room,bands,compact,stock,{},true);
 if(!shop)return [];
 if(compact)lightBelt(shop,z);
 yield;
 for(const end of [-1,1])turn(shop,z,end);
 const forms=shop.sheet(g=>{
  g.fillStyle=paint.paper;
  g.fillRect(0,0,164,128);
  line(g,'05',81,67,142,107,{display:true,ink:paint.ink,track:.014});
 });
 trunk(shop,z,compact,forms(4,6,155,114));
 yield;
 consignments(shop,z,compact);
 return shop.finish().map(page=>({...page,printed:true}));
}

export function handling(rooms,bands,colliders){
 const built=handlingSteps(rooms,bands,colliders,false);
 let page;
 do page=built.next();while(!page.done);
 return page.value;
}

// A steel return roller ends in two bronze bearing blocks. The five
// facets turn the highlight onto the front. Leave the existing fitted
// ship's transfer plates and round lamps visible below it.
function turn(shop,z,end){
 const shoulder=shop.upright(z+end*2.5,0,end,0);
 const {polygon,rect,pressing}=shoulder;
 rect('ink',-1.25,.632,1.25,.777,.004);
 rect('weft',-1.25,.654,1.25,.731,.006);
 const curve=[[-.136,.783],[-.101,.812],[-.061,.824],[-.024,.814],[.002,.785],[.011,.743],[.003,.71]];
 const tones=['ripple','paper','flight','sky','ocean','ink'];
 for(let i=1;i<curve.length;i++){
  const [a,b]=curve[i-1],[c,d]=curve[i];
  polygon(tones[i-1],[[-.972,d,c],[.972,d,c],[.972,b,a],[-.972,b,a]]);
 }
 for(const side of [-1,1]){
  const x=1.096*side;
  const cheek=(w,h)=>[[x-w,.64,h],[x+w,.64,h],[x+w,.824,h],[x+w-.041,.867,h],
   [x-w+.041,.867,h],[x-w,.824,h]];
  pressing('ink',cheek(.15,.012),-.157);
  rect('flight',x-.131,.661,x+.13,.816,.014);
  rect('ripple',x-.093,.682,x+.096,.794,.015);
  rect('ink',x-.076,.702,x+.077,.767,.016);
  rect('gilt',x-.049,.718,x+.051,.754,.018);
 }
}

// On the smaller ship both original trolley stops and the bare
// steel belt are present. Recover the 27-slat timing track, with
// one brass pickup every fourth slat and an insulated edge rail.
function lightBelt(shop,z){
 const {rect,pressing}=shop.face((u,v,h)=>shop.point(z-v,h,-u));
 rect('ink',-1.248,-2.392,1.248,2.392,.808);
 for(let i=-13;i<=13;i++){
  const v=i*.172;
  rect('current',-1.103,v-.08,1.103,v+.08,.811);
  for(const side of [-1,1]){
   const u=side*1.026;
   rect(i%4?'flight':'gilt',u-.042,v-.056,u+.042,v+.056,.814);
  }
 }
 const logo=shop.inset(g=>{
  line(g,'Baggage transfer',208,66,354,50,{track:.01});
  line(g,'02',463,66,68,55,{display:true,ink:paint.gilt});
 });
 const plate=logo(4,10,502,108);
 for(let side of [-1,1]){
  const x=side*1.178;
  pressing('ink',[[x-.067,-2.354,.867],[x+.067,-2.354,.867],
   [x+.067,2.354,.867],[x-.067,2.354,.867]],.772);
  rect('brass',x-.023,-2.329,x+.022,2.329,.869);
  const nose=shop.upright(z+2.5*side,0,side,0);
  nose.rect('ink',-1.249,.033,1.249,.639,.003);
  nose.rect('weft',-1.236,.131,1.236,.637,.005);
  nose.rect('brass',-.897,.222,.897,.601,.008);
  nose.rect(plate,-.881,.238,.881,.585,.01);
  for(const u of [-1.062,1.062]){
   const lamp=r=>Array.from({length:12},(_,i)=>[u+r*Math.cos(i*Math.PI/6),.417+r*Math.sin(i*Math.PI/6),r<.07 ? .014:.011]);
   nose.polygon('ink',lamp(.097));
   nose.polygon('opal',lamp(.069));
  }
  // Each pair of end service covers lifts away from the drive
  // panel in the middle. Keep the belt edge clear of handles.
  const skin=shop.upright(z,-1.25*side,0,-side);
  skin.rect('ink',-2.496,.033,2.496,.778,.003);
  skin.rect('flight',-2.496,.655,2.496,.764,.006);
  skin.rect('weft',-2.486,.137,2.486,.644,.006);
  for(let i of [-1,0,1]){
   const a=i*1.612;
   skin.rect('brass',a-.782,.17,a+.782,.62,.009);
   skin.rect('current',a-.761,.192,a+.761,.598,.011);
   for(let u of [a-.679,a+.678])skin.rect('flight',u-.019,.478,u+.019,.516,.012);
   if(i===0){
    skin.rect('ink',-.377,.253,.377,.527,.013);
    for(let j=-1;j<=1;j++)skin.rect('ripple',-.328,.366+j*.066,.328,.393+j*.066,.015);
   }else{
    skin.rect('ink',a-.29,.388,a+.29,.524,.014);
    skin.rect('flight',a-.266,.484,a+.266,.511,.016);
   }
  }
 }
}

// Looking from the public front, the bookcloth trunk is on the
// left of the belt. Its dimensions and two catches follow the
// native trunk. The live handle and registration slip are retained
// when the full load is present.
function trunk(shop,z,compact,slip){
 const x=.489,b=z-1.66,mid=compact ? .99:.984;
 const top=shop.face((u,v,h)=>shop.point(b+v,mid+h,u-x));
 const front=shop.upright(b,-x,-1,0);
 if(compact){
  const {polygon,pressing,rect}=top;
  const chamfer=(w,d,r,h)=>[[-w,-d+r,h],[r-w,-d,h],[w-r,-d,h],[w,r-d,h],
   [w,d-r,h],[w-r,d,h],[r-w,d,h],[-w,d-r,h]];
  pressing('ink',chamfer(.321,.241,.022,.158),-.175);
  pressing('walnut',chamfer(.323,.242,.018,.157),-.146);
  pressing('brass',chamfer(.325,.245,.018,.055),.038);
  pressing('cedar',chamfer(.324,.243,.018,.142),.055);
  polygon('cedar',chamfer(.307,.224,.025,.16));
  // Two webbing straps, cleats at both ends and a brass clasp.
  for(const side of [-1,1]){
   const a=.218*side;
   rect('ink',a-.026,-.238,a+.026,.238,.162);
   rect('gilt',a-.016,-.236,a+.016,.24,.164);
   for(const end of [-1,1]){
    const face=shop.upright(b,-x,end,0);
    face.rect('ink',a-.026,mid-.147,a+.026,mid+.162,.246);
    face.rect('brass',a-.016,mid-.147,a+.016,mid+.162,.248);
    face.rect('ink',a-.052,mid-.025,a+.052,mid+.061,.249);
    face.rect('gilt',a-.039,mid-.013,a+.039,mid+.046,.251);
    face.rect('walnut',a-.012,mid-.003,a+.012,mid+.025,.252);
   }
   const u=.091*side;
   pressing('ink',[[u-.014,-.025,.217],[u+.014,-.025,.217],[u+.014,.024,.217],[u-.014,.024,.217]],.157);
   front.pressing('ink',[[u-.016,mid-.032,.276],[u+.016,mid-.032,.276],
    [u+.016,mid+.003,.276],[u-.016,mid+.003,.276]],.241);
  }
  pressing('ink',[[-.112,-.026,.23],[.112,-.026,.23],[.112,.022,.23],[-.112,.022,.23]],.206);
  front.pressing('biscuit',[[-.096,mid-.031,.29],[.096,mid-.031,.29],[.096,mid-.007,.29],[-.096,mid-.007,.29]],.269);
 }
 claimCheck(top,front,mid,slip);
}

// From the first case follow 05 to the second rack on the left.
// The paper wraps down onto the edge, tied to one end of the grip.
function claimCheck(top,front,mid,slip){
 const h=.168;
 const ticket=[[-.173,-.24],[.141,-.24],[.133,-.093],[.098,-.062],
  [-.11,-.051],[-.164,-.088]];
 const patch=(d,k)=>ticket.map(([u,v])=>[u*k,(v+.15)*k-.15,d]);
 top.polygon('ink',patch(h,1.05));
 top.polygon('paper',patch(h+.002,1));
 top.rect(slip,-.084,-.228,.113,-.082,h+.004);
 top.polygon('teal',[[-.168,-.24,h+.005],[-.113,-.24,h+.005],
  [-.104,-.094,h+.005],[-.158,-.092,h+.005]]);
 // Fold the stub over the front seam, leaving the latches alone.
 top.polygon('paper',[[-.173,-.249,.15],[.141,-.249,.15],[.141,-.24,h+.002],[-.173,-.24,h+.002]]);
 front.rect('ink',-.174,mid+.101,.142,mid+.151,.25);
 front.rect('paper',-.17,mid+.104,.139,mid+.151,.251);
 front.rect('teal',-.165,mid+.105,-.11,mid+.151,.252);
 for(let i=0;i<8;i++){
  const u=i*.024-.08;
  front.rect('ink',u,mid+.111,u+(i%3 ? .009:.016),mid+.142,.253);
 }
 const loop=[[-.119,-.067,.172],[-.099,-.053,.172],[-.054,-.026,.212],
  [-.054,.015,.232],[-.099,.036,.16]];
 const verts=loop.flatMap(([x,y,z])=>[[x-.006,y,z],[x+.006,y,z]]);
 const ix=[];
 for(let j=0;j<8;j+=2)ix.push(j,j+1,j+2,j+2,j+1,j+3);
 top.polygon('gilt',verts,ix);
}

// The registered stock has two blue hard cases and two smaller
// cloth bags after the trunk. Keep the leading pull case crosswise
// so its handle looks towards the spotter at the belt's right.
function consignments(shop,z,compact){
 const belt=shop.face((u,v,h)=>shop.point(z+v,h,u));
 function foot(x,b,w,d,r){
  const h=compact ? .815:.812;
  const ink=[[-w,r-d],[r-w,-d],[w-r,-d],[w,r-d],[w,d-r],[w-r,d],[r-w,d],[-w,d-r]];
  belt.polygon('ink',ink.map(([u,v])=>[u-x-.049,v+b+.066,h]));
 }
 function shape(x,b,across){
  const pos=across?(u,v,h)=>shop.point(z+b+u,h,-x-v):(u,v,h)=>shop.point(z+b+v,h,u-x);
  return {up:shop.face(pos),end:s=>shop.face((u,h,d)=>pos(-s*u,s*d,h))};
 }
 foot(.489,-1.66,.34,.26,.036);
 for(const [x,b,across] of [[-.461,-.992,true],[.378,1.604,false]]){
  foot(x,b,across ? .252:.332,across ? .332:.252,.044);
  if(compact)roller(shape(x,b,across),across);
 }
 for(const [x,b,tote] of [[.326,-.535,true],[-.189,.556,false]]){
  foot(x,b,.321,.219,.059);
  if(compact)canvasBag(shape(x,b),tote);
 }
}

function roller({up,end},across){
 const section=(w,d,h)=>[[-w,.05-d,h],[.05-w,-d,h],[w-.05,-d,h],[w,.05-d,h],
  [w,d-.05,h],[w-.05,d,h],[.05-w,d,h],[-w,d-.05,h]];
 up.pressing('ink',section(.317,.241,1.15),.816);
 up.pressing('ocean',section(.321,.245,1.137),.846);
 up.pressing('flight',section(.323,.247,1.034),1.017);
 up.polygon('watchBlue',section(.305,.226,1.153));
 const handle=end(-1);
 for(const side of [-1,1]){
  const u=side*.214;
  up.rect('flight',u-.019,-.22,u+.019,.221,1.155);
  for(const s of [-1,1]){
   const face=end(s);
   face.rect('flight',u-.019,.845,u+.019,1.15,.248);
   face.rect('ink',u-.034,.996,u+.034,1.063,.25);
   face.rect('flight',u-.023,1.006,u+.023,1.046,.252);
  }
  const a=.084*side;
  up.pressing('ink',[[a-.011,-.019,1.207],[a+.011,-.019,1.207],
   [a+.011,.019,1.207],[a-.011,.019,1.207]],1.15);
  handle.pressing('ink',[[a-.014,.95,.28],[a+.014,.95,.28],
   [a+.014,.984,.28],[a-.014,.984,.28]],.245);
 }
 up.pressing('ink',[[-.103,-.021,1.221],[.103,-.021,1.221],[.103,.022,1.221],[-.103,.022,1.221]],1.198);
 handle.pressing('biscuit',[[-.093,.954,.29],[.093,.954,.29],[.093,.98,.29],[-.093,.98,.29]],.269);
 if(across){
  up.polygon('paper',[[-.155,.08,1.155],[-.048,.096,1.155],[-.059,.181,1.155],[-.168,.166,1.155]]);
  up.polygon('teal',[[-.151,.098,1.157],[-.064,.111,1.157],[-.067,.133,1.157],[-.154,.12,1.157]]);
 }
}

// A folded end, straps turning over the shoulders and a luggage
// window. The green bag has an oak handle and the rose one is webbed.
function canvasBag({up,end},tote){
 const fill=tote?'clay':'ripple',shade=tote?'cedar':'weft',strap=tote?'paper':'oak';
 const edge=(w,h,d)=>[[-w+.022,.816,d],[w-.022,.816,d],[w,.844,d],[w,h-.086,d],
  [w-.043,h-.027,d],[w-.097,h,d],[.095-w,h,d],[.036-w,h-.034,d],[-w,h-.094,d],[-w,.87,d]];
 end(-1).pressing(shade,edge(.316,1.124,.199),-.199);
 for(const s of [-1,1]){
  const face=end(s);
  if(s===1)face.polygon(shade,edge(.316,1.124,.199));
  face.polygon(fill,edge(.3,1.112,.202));
  for(const a of [-.146,.146]){
   face.rect(strap,a-.02,.838,a+.02,1.125,.204);
   face.rect(shade,a-.018,.848,a+.018,.86,.207);
  }
  const a=.146*s;
  up.rect(strap,a-.02,-.205,a+.02,.205,1.127);
  const b=.075*s;
  const leg=[[a-.019,1.122,.036],[a+.019,1.122,.036],[b+.02,1.193,.036],[b-.02,1.193,.036]];
  end(-1).pressing(strap,leg,-.016);
 }
 up.pressing(strap,[[-.094,-.036,1.214],[.094,-.036,1.214],[.094,.016,1.214],[-.094,.016,1.214]],1.185);
 const {rect}=end(-1);
 rect(shade,-.105,.91,.102,1.019,.204);
 rect('paper',-.092,.919,.09,1.01,.205);
 rect(tote?'cedar':'current',-.079,.983,.052,.994,.206);
 for(const u of [-.078,-.05,-.026,-.012,.056])rect('ink',u,.934,u+.01,.964,.206);
}
