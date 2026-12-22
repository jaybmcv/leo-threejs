import * as T from 'three';
import {metalwork,gilt,bronze,ivory,marine,teak} from './atrium-metalwork.js';
import {clumps} from './atrium-borders.js';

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
 soft(b,0,0,.378,.378,.069,[[.007,.008,bronze],[.007,.026,gilt],[.005,.063,teak],[0,.37,bronze],[.017,.413]]);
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
 b.round(0,0,0,[[.086,.824,bronze],[.102,.842,gilt],[.119,.907,gilt],[.096,.949,gilt],[.072,.979,
  gilt],[.077,.993,shade],[0,.993]],14);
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

export function brasserie(root,plan,night,mat){
 const seats=[],tables=[],cups=[],blooms=clumps();
 const add=(list,x,y,z,yaw=0)=>list.push(new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z));
 for(const p of plan){
  if(p.room!=='atrium6-food')continue;
  const [x,y,z]=p.at;
  if(p.part==='seat_cushion')add(seats,x,y-.49,z,p.yaw);
  if(p.part!=='table_top')continue;
  add(tables,x,y-.76,z);
  const n=tables.length;
  for(let i=0;i<4;i++){
   if((i===2&&n%3===0)||(i===3&&n%2===0))continue;
   const a=i*Math.PI*.5;
   add(cups,x-.449*Math.sin(a),y+.063,z-.352*Math.cos(a),a);
  }
  for(let j=0;j<4;j++)blooms.tuft(n%4===2?1:0,x,y+.191,z,.31,.24+.033*(j%2),j*1.57+n,.16,.97+j*.061,j%2===0);
 }
 const chair=metalwork(night,'cafe'),table=metalwork(night,'cafe'),cup=metalwork(night,'cafe');
 diningChair(chair);diningTable(table);porcelain(cup);
 chair.finish(root,'Atrium / café • saddle and enamel',seats);
 table.finish(root,'Atrium / café • travertine and tambour',tables);
 cup.finish(root,'Atrium / café • porcelain and linen',cups);
 if(mat)blooms.mesh(root,mat,'Atrium / posies');
 return {seats:seats.length,tables:tables.length,cups:cups.length};
}
