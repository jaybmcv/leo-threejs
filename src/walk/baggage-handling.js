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
