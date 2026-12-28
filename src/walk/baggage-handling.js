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
  polygon('ink',chamfer(.34,.26,.036,-.175).map(([u,v,h])=>[u-.046,v+.067,h]));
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
