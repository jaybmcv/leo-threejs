import {Ray,Vector3} from 'three';
import {fixtureStops} from './album-kit.js';
import inscriptions from './album-type.json' with {type:'json'};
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
 // The two cart stops are independent. Test the outer faces, top
 // and both ends as well. The customer can walk the old lane if a
 // later equipment pack takes either away.
 const carts=[];
 for(const side of [-1,1]){
  const x=side*2,b=z-2.1;
  if([hit(x,1.165,b,0,-1,0,.47)-.39,
   hit(x-.709,.53,b,1,0,0,.33)-.159,
   hit(x+.709,.53,b,-1,0,0,.33)-.159,
   hit(x,.28,b-1.1,0,0,1,.361)-.3,
   hit(x,.67,b+1.1,0,0,-1,.361)-.3].every(t=>Math.abs(t)<.004))carts.push(x);
 }
 return {z:z-oz,carts};
}

export function* handlingSteps(rooms,bands,colliders,compact){
 const room=rooms.find(r=>r.id==='d02-new-5');
 if(!room)return [];
 const support=conveyor(room,colliders);
 if(!support)return [];
 const {z,carts}=support;
 const shop=roomEnamel(room,bands,compact,stock,{},true);
 if(!shop)return [];
 if(compact)lightBelt(shop,z);
 yield;
 for(const end of [-1,1])turn(shop,z,end);
 const forms=shop.sheet(g=>{
  g.fillStyle=paint.paper;
  g.fillRect(0,0,164,128);
  if(compact)for(let j=0;j<2;j++){
   const a=165+172*j;
   line(g,'Transfer',a+61,31,107,24,{track:.006});
   line(g,'0'+(j+1),a+142,31,37,25,{display:true,ink:paint.gilt});
  }
  line(g,'01',201,95,58,43,{display:true,ink:paint.paper});
  line(g,'TAG READER',367,95,238,34,{track:.018});
  line(g,'05',81,67,142,107,{display:true,ink:paint.ink,track:.014});
 });
 trunk(shop,z,compact,forms(4,6,155,114));
 yield;
 consignments(shop,z,compact);
 yield;
 reader(shop,z,compact,forms(167,65,68,60),forms(238,65,258,60));
 tread(room,z,colliders);
 for(const x of carts){
  yield;
  if(compact)trolley(shop,x,z-2.1,forms(x<0?165:337,4,171,54));
  tally(shop,x,z-2.1,compact);
 }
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
 foot(.489,-1.66,.34,.26,.036);
 for(const [x,b,across] of [[-.461,-.992,true],[.378,1.604,false]]){
  foot(x,b,across ? .252:.332,across ? .332:.252,.044);
  if(compact)roller(frame(shop,x,z+b,across),across);
 }
 for(const [x,b,tote] of [[.326,-.535,true],[-.189,.556,false]]){
  foot(x,b,.321,.219,.059);
  if(compact)canvasBag(frame(shop,x,z+b),tote);
 }
}

// The blue cases lie either lengthways or across the belt. The
// folded handles and end pockets follow the same local axes.
function frame(shop,x,b,across=false){
 const pos=across?(u,v,h)=>shop.point(b+u,h,-x-v):(u,v,h)=>shop.point(b+v,h,u-x);
 return {up:shop.face(pos),end:s=>shop.face((u,h,d)=>pos(-s*u,s*d,h)),
  cheek:s=>shop.face((v,h,d)=>pos(s*d,s*v,h))};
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
function canvasBag({up,end,cheek},tote){
 const fill=tote?'clay':'ripple',shade=tote?'cedar':'weft',strap=tote?'paper':'oak';
 const edge=(w,h,d)=>[[-w+.022,.816,d],[w-.022,.816,d],[w,.844,d],[w,h-.086,d],
  [w-.043,h-.027,d],[w-.097,h,d],[.095-w,h,d],[.036-w,h-.034,d],[-w,h-.094,d],[-w,.87,d]];
 end(-1).pressing(shade,edge(.316,1.124,.199),-.199);
 for(const s of [-1,1]){
  // Fold a gusset under the zip at the narrow ends. Leave the
  // dark cloth visible inside the fold.
  const gusset=cheek(s);
  gusset.polygon(fill,[[-.174,.871,.318],[.174,.871,.318],[.174,1.012,.318],
   [-.018,.955,.318],[-.174,1.011,.318]],[0,1,3,1,2,3,0,3,4]);
  gusset.polygon(fill,[[-.158,1.027,.318],[-.017,.97,.318],[.148,1.027,.318]]);
  gusset.rect(strap,-.034,.98,.007,1.019,.32);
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

// A trolley over its real stop. On the light ship the large packing
// chest under each load is solid. Carry the sides down to the axle
// and fold an end plate across each face of that chest.
function trolley(shop,x,b,plates){
 const up=shop.face((u,v,h)=>shop.point(b+v,h,-x+u));
 const lid=x>0?'watchBlue':'cedar',body=x>0?'ocean':'walnut';
 up.rect('ink',-.558,-.808,.558,.808,.781);
 up.rect(body,-.532,-.786,.532,.786,.783);
 up.rect(lid,-.48,-.726,.48,.726,.785);
 const trim=x>0?'flight':'gilt';
 for(const a of [-.346,.346]){
  up.rect('ink',a-.045,-.809,a+.045,.809,.787);
  up.rect(trim,a-.029,-.809,a+.029,.809,.789);
  up.rect('ink',a-.073,-.426,a+.073,-.292,.791);
  up.rect('brass',a-.062,-.412,a+.062,-.306,.793);
  up.rect(trim,a-.049,-.396,a+.049,-.333,.795);
  for(const j of [-1,1])up.rect('ink',a-.012,.41+.073*j,a+.012,.433+.073*j,.791);
 }
 // Fold the push bar flat. The top of the chest is a landing.
 up.rect('ink',-.259,.494,.259,.701,.787);
 up.rect('sky',-.235,.522,.235,.675,.789);
 up.rect('ink',-.215,.545,.215,.66,.791);
 up.rect('flight',-.218,.593,.218,.639,.793);
 up.rect('weft',-.17,.573,.17,.643,.795);
 for(const s of [-1,1]){
  const face=shop.upright(b,-x,s,0);
  face.rect('ink',-.558,.018,.558,.781,.808);
  face.rect(body,-.535,.179,.535,.687,.811);
  face.rect(lid,-.508,.208,.508,.662,.814);
  face.rect('flight',-.522,.733,.522,.762,.816);
  for(const a of [-.346,.346]){
   face.rect('ink',a-.045,.185,a+.045,.788,.818);
   face.rect(trim,a-.029,.192,a+.029,.788,.819);
  }
  face.rect('ink',-.311,.308,.311,.559,.82);
  face.rect(plates,-.29,.335,.29,.533,.822);
  for(const u of [-.423,.423]){
   face.rect('ink',u-.076,.011,u+.076,.258,.817);
   face.rect('brass',u-.073,.198,u+.073,.264,.819);
   face.rect('sky',u-.05,.031,u+.05,.197,.82);
   face.rect('ink',u-.05,.087,u+.05,.102,.822);
  }
  const side=shop.upright(b,-x,0,s);
  side.rect('ink',-.808,.019,.808,.781,.558);
  side.rect('flight',-.801,.73,.801,.762,.561);
  side.rect(body,-.8,.176,.8,.697,.561);
  side.rect(lid,-.423,.248,.423,.66,.564);
  side.rect('gilt',-.727,.66,.732,.674,.566);
  for(const v of [-.595,.595]){
   const rim=(r,d,n=8)=>Array.from({length:n},(_,i)=>
    [v+r*Math.cos(i*2*Math.PI/n),.145+r*Math.sin(i*2*Math.PI/n),d]);
   side.pressing('ink',rim(.137,.575,12),.557);
   side.polygon('flight',rim(.073,.579));
   side.polygon('brass',rim(.04,.581));
   side.polygon('ink',rim(.021,.583));
   side.rect('ink',v-.059,.28,v+.059,.597,.565);
   side.rect('brass',v-.033,.28,v+.033,.591,.567);
  }
  side.rect('ink',-.294,.395,.294,.562,.566);
  side.rect('brass',-.267,.416,.267,.541,.568);
  side.rect('ink',-.217,.401,.217,.489,.571);
  for(const a of [-.243,.243])side.rect('gilt',a-.012,.464,a+.012,.509,.571);
 }
}

// Clip the count to the handle panel or tuck it under the strap.
// One row is still open. Keep the rear sign free to read.
function tally(shop,x,b,compact){
 const u=compact ? x*.019:x*.123;
 const mark=compact?shop.face((a,v,h)=>{
  const c=(v-.92)*1.78;
  return shop.point(b-.173+c+.162*a,.786+h,a*1.59-x-.097*c);
 }):shop.upright(b+.695,-x,-1,0);
 const {polygon,rect}=mark;
 rect('ink',u-.128,.829,u+.13,1.029,.003);
 polygon('paper',[[u-.12,.841,.007],[u+.092,.841,.007],[u+.12,.872,.007],
  [u+.12,1.025,.007],[u-.12,1.025,.007]]);
 rect('brass',u-.041,1.007,u+.041,1.037,.009);
 rect('cedar',u-.094,.968,u+.091,.982,.009);
 for(let j=0;j<3;j++){
  const h=.87+j*.034;
  rect('ink',u-.057,h,u+.052-j*.011,h+.008,.009);
  if(x<0||j)polygon('current',[[u-.091,h-.004,.009],[u-.082,h-.009,.009],
   [u-.068,h+.017,.009],[u-.077,h+.021,.009]]);
 }
 if(x>0)polygon('gilt',[[u-.013,.833,.01],[u+.144,.846,.01],
  [u+.138,.885,.01],[u-.019,.872,.01]]);
}

// From either aisle the two housings show which way to feed the
// cases. Read the tags from the lamp above. A low pair of opposed
// eyes detects a bag, leaving the length of the belt wide open.
function reader(shop,z,compact,number,label){
 const b=z+.562;
 const top=shop.face((u,v,h)=>shop.point(b+v,h,u));
 const cap=(w,d,h)=>[[-w,-d,h],[w,-d,h],[w,d,h],[-w,d,h]];
 top.pressing('ink',cap(1.095,.094,3.402),3.36);
 if(compact){
  top.pressing('weft',cap(1.232,.12,3.375),3.178);
  top.rect('weft',-1.232,-.12,1.232,.12,3.178);
  top.rect('opal',-1.053,-.078,1.053,.078,3.174);
 }
 for(const side of [-1,1]){
  const end=shop.upright(b,0,side,0);
  if(compact){
   end.rect('ink',-.9,3.188,.9,3.365,.123);
   end.rect(label,-.811,3.202,.495,3.349,.125);
   end.rect(number,.58,3.201,.756,3.35,.125);
  }
  for(const s of [-1,1]){
   const a=1.076*s;
   end.rect('ink',a-.084,3.204,a+.084,3.349,.125);
   for(const u of [-.04,0,.04])end.rect('gilt',a+u-.012,3.229,a+u+.012,3.326,.128);
  }
  const x=side*1.164;
  column(shop,b,x,side,label,number);
  const head=z+1.228;
  const block=shop.face((u,v,h)=>shop.point(head+v,h,u-x));
  const lens=shop.upright(head,-x,0,side);
  const out=shop.upright(head,-x,0,-side);
  block.pressing('ink',cap(.079,.33,1.052),.842);
  block.pressing('current',cap(.081,.29,1.128),1.052);
  block.rect('brass',-.06,-.263,.06,.263,1.131);
  block.rect('weft',-.05,-.24,.05,.24,1.133);
  for(let j=-1;j<=1;j++)block.rect(j?'teal':'opal',-.037,j*.063-.018,.037,j*.063+.018,1.135);
  out.rect('brass',-.303,.897,.303,1.084,.083);
  out.rect('ink',-.295,.906,.295,1.077,.086);
  out.rect(number,-.272,.933,-.132,1.056,.089);
  for(let j=0;j<3;j++){
   const u=j*.094-.015;
   const arrow=[[u-.039,.945,.089],[u-.014,.945,.089],[u+.023,.996,.089],
    [u-.014,1.048,.089],[u-.039,1.048,.089],[u-.003,.996,.089]];
   const pattern=[0,1,5,1,2,5,5,2,3,5,3,4];
   if(side>0){
    for(const p of arrow)p[0]=2*u-p[0];
    pattern.reverse();
   }
   out.polygon(j?'teal':'frost',arrow,pattern);
  }
  lens.rect('ink',-.279,.889,.279,1.106,.082);
  lens.rect('flight',-.229,.911,.229,1.08,.084);
  lens.rect('ocean',-.218,.922,.218,1.069,.086);
  for(const u of [-.134,0,.134]){
   lens.rect('teal',u-.047,.953,u+.048,1.047,.088);
   lens.rect('opal',u-.031,.969,u+.031,1.028,.09);
  }
 }
}

// A held jump reaches the original top at 775 mm. The slats and
// package lids are below the 400 mm step. Add them to the feet index
// only. The two uprights stay within the rail footprint. Keep the
// old end stops, both aisles and the passage between them clear.
function tread(room,z,colliders){
 const {frame:{origin:[ox,y,oz]}}=room,b=oz+z;
 const deck=colliders.v2Ground||colliders;
 if(deck.groups.some(g=>g.name==='album-Handling_slats'))return;
 fixtureStops(deck,'Handling_slats',[[ox,y+.775,b]]);
 fixtureStops(deck,'Handling_trunk',[
  [ox+.489,y+.81,b-1.66],
  [ox-.461,y+.81,b-.992,0,Math.PI/2],
  [ox+.378,y+.81,b+1.604]
 ]);
 fixtureStops(deck,'Handling_tote',[[ox+.326,y+.81,b-.535],[ox-.189,y+.81,b+.556]]);
 fixtureStops(deck,'Handling_eye',[-1,1].map(s=>[ox+s*1.164,y+.81,b+1.228]));
 fixtureStops(colliders,'Handling_column',[-1,1].map(s=>[ox+s*1.164,y+.836,b+.562]));
 fixtureStops(colliders,'Handling_scan',[[ox,y+3.164,b+.562]]);
}

// The cable runs are in the two cheeks of the machine. Both sit
// within the old rail footprint. Read the machine at the operator's
// shoulder and keep the two optical heads low, level with the bags.
function column(shop,b,x,side,label,number){
 const plane=shop.face((u,v,h)=>shop.point(b+v,h,u-x));
 const box=(w,d,h)=>[[-w,-d,h],[w,-d,h],[w,d,h],[-w,d,h]];
 plane.pressing('ink',box(.077,.105,2.015),.838);
 plane.pressing('weft',box(.084,.114,1.081),.839);
 plane.pressing('ink',box(.086,.133,2.041),1.944);
 plane.pressing('brass',box(.083,.117,2.052),2.035);
 plane.pressing('teal',box(.069,.101,2.068),2.051);
 for(const sign of [-1,1]){
  const face=shop.upright(b,-x,0,sign);
  face.rect('current',-.087,1.107,.087,1.95,.079);
  face.rect('brass',-.067,1.196,.067,1.923,.081);
  face.rect('ink',-.061,1.204,.061,1.917,.083);
  if(side===sign){
   // The inside faces a long view right down the belt.
   face.polygon(label,[[.056,1.406,.085,0,0],[.056,1.874,.085,1,0],
    [-.056,1.874,.085,1,1],[-.056,1.406,.085,0,1]]);
  }else{
   // A visitor can stand a handspan from the outside panel.
   // The operator's plate uses the same cut Archivo as the helm.
   face.rect('brass',-.046,1.478,.046,1.794,.085);
   face.rect('ink',-.04,1.486,.04,1.786,.087);
   face.rect('teal',-.029,1.827,.029,1.881,.085);
   face.rect('opal',-.022,1.858,.022,1.874,.087);
   const {xy,width,triangles}=inscriptions.tagReader,points=[];
   for(let i=0;i<xy.length;i+=2)points.push([-xy[i+1]*.000033,1.636+xy[i]*.226/width,.089]);
   face.polygon('paper',points,triangles);
  }
  face.rect(number,-.052,1.24,.052,1.331,.085);
  face.rect('gilt',-.055,1.371,.055,1.379,.085);
  for(const h of [1.147,1.985]){
   face.rect('ink',-.022,h-.022,.022,h+.022,.081);
   face.rect('flight',-.013,h-.013,.013,h+.013,.083);
  }
  const rim=shop.upright(b,-x,sign,0);
  rim.rect('weft',-.061,1.11,.061,1.934,.107);
  rim.rect('brass',-.021,1.106,.021,1.915,.108);
  rim.rect('ink',-.054,1.272,.054,1.708,.109);
  rim.rect('teal',-.037,1.298,.037,1.681,.111);
  rim.rect('opal',-.034,1.59,.034,1.677,.113);
  rim.rect('brass',-.057,1.959,.057,2.03,.135);
  for(const h of [1.983,2.01])rim.rect('ink',-.043,h-.009,.043,h+.009,.137);
 }
 const sidewall=shop.upright(b,-x,0,side);
 sidewall.rect('ink',-.101,1.966,.101,2.027,.088);
 for(let i=-1;i<=1;i++)sidewall.rect(i?'teal':'opal',-.024+i*.061,1.974,.024+i*.061,2.016,.09);
}
