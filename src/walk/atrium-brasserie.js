import * as T from 'three';
import {roomKeys} from './light-sources.js';
import {metalwork,gilt,bronze,ivory,marine,teak} from './atrium-metalwork.js';

const hide=[0x984a29,6],welt=[0xd69154,6],shade=[0x4a2317,6],wood=[0x69412b,7],
 china=[0xfff5dc,0],tea=[0x9f5923,0],linen=[0x16434a,0],coffee=[0x4c2414,0];

// A soft radius with straight sides keeps the chair within the original seat
// footprint. Radius and edge profile are independent, in metres.
export function soft(b,x,z,w,d,r,profile){
 const path=[],dx=w*.5-r,dz=d*.5-r;
 let u=0,prev;
 for(let k=0;k<4;k++)for(let i=0;i<=3;i++){
  const a=(k+i/3)*Math.PI/2,c=Math.cos(a),s=Math.sin(a),vx=(k===0||k===3?dx:-dx),vz=(k<2?dz:-dz);
  const X=vx+r*c,Z=vz+r*s;
  if(prev)u+=Math.hypot(X-prev[0],Z-prev[1]);
  path.push([[vx,vz,c,s],u]);prev=[X,Z];
 }
 path.push([path[0][0],u+dz*2]);
 b.rail(profile,([vx,vz,c,s],q,h)=>[x+vx+(r+q)*c,h,z+vz+(r+q)*s],path);
}
function diningChair(b){
 // The foot sits inside the existing inlay. Fold its 18 mm black
 // and brass welt into one return to pay for the tabletop silhouettes.
 soft(b,0,0,.378,.378,.069,[[.007,.008,gilt],[.005,.063,teak],[0,.37,bronze],[.017,.413]]);
 soft(b,0,0,.69,.661,.098,[[-.094,.376,gilt],[0,.39,gilt],[.002,.416,shade],[0,.433,hide],
  [.004,.525,welt],[.002,.535,hide],[-.018,.563,hide],[-.045,.581,hide],[-.098,.585]]);
 b.frame(0,0,0,.496,.469,[[0,.584,hide],[-.235,.584]]);
 soft(b,0,-.287,.699,.222,.098,[[-.036,.41,gilt],[0,.437,marine],[0,.496,marine],[.006,.932,
  gilt],[.002,.953,hide],[-.015,.993,hide],[-.043,1.015,hide],[-.098,1.018]]);
 b.frame(0,0,-.287,.505,.03,[[0,1.0181,hide],[-.015,1.0181]]);
 // The rounded cushion and tambour back share a single enamel frame.
 for(const sign of [-1,1]){
  const z=-.287+sign*.112,detail=sign>0?hide:teak;
  b.frame(0,0,z,.515,.028,[[0,.511,gilt],[0,.533,detail],[0,.924,gilt],[0,.94,gilt],[-.014,.952]]);
  for(const s of [-1,1])b.frame(.256*s,0,z,.016,.035,[[0,.515,gilt],[0,.939]]);
 }
 for(let i=-1;i<=1;i++){
  const x=i*.139;
  b.frame(x,0,-.159,.005,.004,[[0,.583,shade],[0,.919]]);
 }
}

function diningTable(b){
 // A matching parquet cross defines each occupied island. Its arms always
 // follow the four actual seat centres, including the narrower side seats.
 b.frame(0,0,0,1.52,1.22,[[0,.009,gilt],[-.02,.0095,bronze],[-.031,.01,gilt],[-.036,.011,wood],[-.61,.011]]);
 for(const sign of [-1,1]){
  for(const [x,z,w,d] of [[1.14*sign,0,.758,.85],[0,1.016*sign,.85,.81]]){
   b.frame(x,0,z,w,d,[[0,.009,gilt],[-.019,.01,bronze],[-.026,.011,gilt],[-.03,.012,wood],[-Math.min(w,d)/2,.012]]);
  }
 }
 b.round(0,0,0,[[.364,.011,bronze],[.364,.039,gilt],[.351,.075,gilt],[.302,.108,bronze],[.284,.131,teak],
  [.276,.645,gilt],[.273,.673,gilt],[.34,.716]],14);
 soft(b,0,0,1.35,1.107,.116,[[-.096,.699,bronze],[-.007,.708,gilt],[.001,.759,bronze],[.001,.77,ivory],
  [0,.799,china],[-.019,.821,ivory],[-.054,.822,gilt],[-.059,.822,ivory],[-.116,.822]]);
 b.frame(0,0,0,1.119,.876,[[0,.8221,ivory],[-.439,.8221]]);
}

function porcelain(b){
 b.round(0,0,0,[[0,0,ivory],[.093,.004,china],[.122,.019,gilt],[.122,.023,china],[.112,.022,ivory],[.065,.012,ivory],[0,.011]],12);
 b.round(0,0,0,[[.041,.012,gilt],[.041,.02,ivory],[.068,.047,china],[.079,.104,gilt],
  [.074,.106,ivory],[.071,.088,coffee],[.066,.089,tea],[.047,.089,china],[.039,.089,tea],[0,.089]],12);
 const p=Array.from({length:10},(_,j)=>[Math.PI*1.36*(j/9-.5),.014*j]);
 b.rail([[.023,-.006,china],[.037,-.006,china],[.037,.006,china],[.023,.006,ivory],[.023,-.006]],
  (a,r,d)=>[.069+r*Math.cos(a),.066+r*Math.sin(a),d],p);
 b.frame(-.201,0,0,.109,.233,[[0,0,linen],[0,.021,linen],[-.012,.032,linen],[-.055,.032]]);
 b.frame(-.201,0,0,.111,.027,[[0,0,gilt],[0,.021,gilt],[-.01,.034,gilt],[-.014,.034]]);
}


// The market serves long pots at the front stalls. Some have already
// gone back in the enamel carrier. Keep a path for a seated cat's paws
// at the two ends, and leave the next tables laid as singles.
function centrepiece(x,z){
 if(z===22){
  if(x===-76||x===-36)return 'carrier';
  if(x===-52||x===-20||x===-84)return 'service';
  if(x===-68||x===-28)return 'return';
 }
 if(z===52&&(x===-84||x===-36||x===8||x===56))return 'return';
 if((z===52&&x===-28)||(z===40&&x===48))return 'carrier';
 if(z===52&&x===16)return 'service';
 return 'posy';
}

// Keep the settings in the old posy draw. Including them in the shop
// would submit a whole row of stalls from across the lake. Position
// each service from its actual tabletop, including the winter layout.
function setTables(b,parts,cups){
 const [ux,uz]=roomKeys.promenade.ray,shade=[0xffffff,40];
 // A cast on the china follows the actual service. Keep the edge
 // inside the rolled lip. This mesh has the same visibility extent
 // as the cups and never needs a camera or a per-frame update.
 for(const pose of cups){
  const [x,y,z]=pose.elements.slice(12);
  b.round(x+ux*.092,y+.001,z+uz*.092,[[.092,0,shade],[0,0]],10);
 }
 const ceramic=[0xfaf4df,32],enamel=[0x152339,32],dark=[0x152339,33],
  napkin=[0x62223b,38],band=[0xfac279,33],bottle=[0x43634c,35];
 for(const p of parts){
  if(p.room!=='atrium6-food'||p.part!=='table_top')continue;
  const [x,Y,z]=p.at,y=Y+.063,kind=centrepiece(x,z);
  const hand=x%3===0?-1:1;
  function tray(dx,dz,w,d,h,paint,top,offset=0){
   b.frame(x+dx,y+offset,z+dz,w,d,[[0,0,dark],[0,h*.28,paint],[0,h,top],[-Math.min(w,d)/2,h]]);
  }
  function flask(dx,dz,h,col){
   b.round(x+dx,y+.023,z+dz,[[.081,0,enamel],[.088,.018,col],[.088,h-.092,ceramic],
    [.086,h-.076,col],[.065,h-.05,dark],[.067,h-.01,band],[.061,h,band],[0,h]],9);
  }
  // The return stack sits lower than a filled carafe. Only a carrier
  // has an elevated crossbar which casts a narrow line on the left.
  if(kind==='carrier'){
   const H=.634,L=x-.255+ux*H,Z=z-.055+uz*H;
   const a=x-.646;
   b.quad([a,y+.001,Z-.041],[L+.51,y+.001,Z-.041],[a,y+.001,Z+.041],[L+.51,y+.001,Z+.041],shade,0,1,0,1);
   b.quad([x-.255,y+.001,z-.093],[x-.255,y+.001,z-.017],
    [a,y+.001,Z-.026],[a,y+.001,Z+.05],shade,0,1,0,1);
  }
  if(kind!=='posy'){
   const reach=kind==='service'?.288:.202;
   const a=x-.284,d=z-.18,u=reach*ux,v=reach*uz;
   b.quad([a,y+.001,d],[a,y+.001,z+.18],[a+u,y+.001,d+v],[a+u,y+.001,z+.18+v],shade,0,1,0,1);
   b.quad([a,y+.001,d],[a+.56,y+.001,d],[a+u,y+.001,d+v],[a+.56+u,y+.001,d+v],shade,0,1,0,1);
  }
  if(kind==='posy'){
   b.round(x+.204*ux,y+.001,z+.204*uz,[[.16,0,shade],[0,0]],9);
   b.round(x,y,z,[[.089,0,dark],[.119,.08,band],[.102,.121,band],[.076,.145,napkin],[0,.145]],9);
   // Rolled leaves in the remaining bud vases. Fold each leaf
   // back along its midrib, with the point above the outside edge.
   for(let j=0;j<6;j++){
    const a=x+j*2.4,v=Math.cos(a),w=Math.sin(a),h=.27+.055*j;
    const reach=.19-.024*j,L=[x,y+.127,z];
    const pt=(r,t,H)=>[x+r*v-w*t,y+H,z+r*w+v*t];
    const tip=pt(reach,0,h),vein=pt(reach*.55,0,h-.043);
    for(const s of [-1,1]){
     const edge=pt(reach*.58,.067*s,h-.105);
     b.quad(L,edge,vein,tip,s<0?bottle:dark,0,1,0,1);
    }
   }
   continue;
  }
  // The hem hangs over the narrow edge. Only the empty quarter of
  // the top takes cloth. A pair of milk-white bars marks the fold.
  const X=x+.023*hand;
  const stripe=(w,col,over)=>{
   const Z=z-.555-over;
   b.quad([X-w,y+over,z-.07],[X+w,y+over,z-.07],[X-w,y+over,Z],[X+w,y+over,Z],col,0,1,0,1);
   b.quad([X-w,y+over,Z],[X+w,y+over,Z],[X-w,y-.307,Z],[X+w,y-.274,Z],col,0,1,0,1);
  };
  if(kind!=='return'){
   stripe(.228,bottle,.002);
   stripe(.176,ceramic,.003);
   stripe(.161,bottle,.004);
  }
  tray(0,0,.572,.373,.024,band,napkin,.005);
  if(kind==='carrier'){
   tray(0,0,.566,.358,.174,napkin,enamel,.026);
   for(const s of [-1,1]){
    flask(s*.144,.018,s===hand?.408:.315,s===hand?ceramic:bottle);
    tray(.255*s,-.055,.028,.07,.43,band,band,.20);
   }
   tray(0,-.055,.539,.081,.054,dark,band,.58);
  }else if(kind==='service'){
   flask(hand*-.111,0,.355,ceramic);
   flask(hand*.126,.015,.24,bottle);
  }else{
   for(let j=0;j<4;j++){
    b.round(x-hand*.072,y+.03+.041*j,z,[[.112,0,ceramic],[.165,.039,band],[.165,.043,ceramic],[0,.043]],10);
   }
   tray(hand*.185,0,.092,.263,.132,bottle,ceramic,.031);
  }
 }
}

export function brasserie(root,plan,night){
 const seats=[],tables=[],cups=[];
 const add=(list,x,y,z,yaw=0)=>list.push(new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z));
 for(const p of plan){
  if(p.room!=='atrium6-food')continue;
  const [x,y,z]=p.at;
  if(p.part==='seat_cushion')add(seats,x,y-.49,z,p.yaw);
  if(p.part!=='table_top')continue;
  add(tables,x,y-.76,z);
  const n=tables.length,kind=centrepiece(x,z);
  for(let i=0;i<4;i++){
   if(kind==='posy'){
    if((i===2&&n%3===0)||(i===3&&n%2===0))continue;
   }else if(i===0||i===2||(i===1&&kind==='return'))continue;
   const a=i*Math.PI*.5;
   add(cups,x-.449*Math.sin(a),y+.063,z-.352*Math.cos(a),a);
  }
 }
 const chair=metalwork(night,'cafe'),table=metalwork(night,'cafe'),cup=metalwork(night,'cafe');
 diningChair(chair);diningTable(table);porcelain(cup);
 chair.finish(root,'Atrium / café • saddle and enamel',seats);
 table.finish(root,'Atrium / café • travertine and tambour',tables);
 cup.finish(root,'Atrium / café • porcelain and linen',cups);
 const service=metalwork(night);
 setTables(service,plan,cups);
 service.finish(root,'Atrium / posies and table service');
 return {seats:seats.length,tables:tables.length,cups:cups.length};
}
