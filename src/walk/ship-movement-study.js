import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {orchardModel} from './ship-orchard.js';

// Joint coordinates are shared by the boxwood models and their illustrations.
// Facing the reader, the local negative X axis is screen right.
export const motionRooms={
 'd05-launch-d-20':{origin:[16.22,15.055],yaw:Math.PI,panels:5,step:4.424,h:1.578,mid:1.337,art:0},
 'd05-launch-d-26':{origin:[-117.26,19.045],yaw:-Math.PI/2,panels:6,step:4.255,h:2.087,mid:1.598,art:1},
 'd05-launch-d-32':{origin:[61.255,47.636],yaw:Math.PI/2,panels:2,step:4.504,h:1.581,mid:1.343,art:2}
};
const roles={P4_desk_top:'desk',P4_desk_cabinet:'drawers',P4_console_screen:'reader',
 P4_seat_pedestal:'foot',P4_seat_cushion:'seat',P4_seat_back:'back'};
export const movementRecipe=(id,n)=>motionRooms[id]&&roles[n];
export const movementModel=(part,size,look)=>orchardModel(part,size,look);
export const poses=[
 ['Balance', [[-.016,.278],[-.016,.141],[-.016,.023]],[[.035,.278],[.141,.252],[.023,.15]],
  [[-.069,.431],[-.164,.402],[-.252,.398]],[[.068,.431],[.166,.403],[.25,.397]]],
 ['Reach', [[-.034,.278],[-.073,.149],[-.141,.023]],[[.029,.278],[.106,.155],[.141,.023]],
  [[-.067,.431],[-.124,.529],[-.077,.619]],[[.068,.431],[.12,.529],[.073,.619]]],
 ['Stride', [[-.029,.278],[-.054,.141],[-.077,.023]],[[.032,.278],[.153,.317],[.168,.19]],
  [[-.068,.431],[-.156,.382],[-.195,.302]],[[.068,.431],[.16,.389],[.184,.485]]],
 ['Stretch', [[-.032,.278],[-.095,.153],[-.174,.023]],[[.034,.278],[.069,.151],[.101,.023]],
  [[-.067,.431],[-.159,.386],[-.235,.332]],[[.068,.431],[.066,.544],[-.012,.631]]]
];
export function articulatedStudy(j){
 const q=kit('White Refit'),{solid,link,roll,lathe}=q,col=['petrol','clay','cobalt','juniper'][j];
 function oval(x,y,z,w,h,d,k){
  solid(new T.SphereGeometry(1,14,10).scale(w,h,d).translate(x,y,z),k);
 }
 function rod(a,b,r,k){
  const u=new T.Vector3(...a),v=new T.Vector3(...b),d=u.distanceTo(v);
  const g=new T.LatheGeometry([[0,0],[r*.6,0],[r*.98,d*.16],[r,d*.35],[r*.7,d*.84],[r*.53,d],[0,d]].map(([x,y])=>new T.Vector2(x,y)),10);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize()));
  solid(g.translate(...a),k);
 }
 roll(0,.008,0,.251,.016,'brass','y',.251,32);
 roll(0,.021,0,.238,.018,col,'y',.238,32);
 // The supporting pin lets a single foot carry a balancing pose.
 link([0,.026,.034],[0,.295,.021],.005,'brass');
 oval(0,.288,0,.055,.039,.033,'oak');
 lathe(0,0,0,[[0,.294],[.031,.298],[.034,.353],[.056,.407],[.06,.428],[.039,.445],[.018,.453],[0,.453]],col,18);
 roll(0,.466,0,.019,.042,'brass');
 oval(0,.519,-.004,.042,.052,.042,'oak');
 for(const [i,list] of poses[j].slice(1).entries()){
  const leg=i<2,side=i%2?1:-1,pts=list.map(([x,y],n)=>[-x,y,n===1?-.023:side*.008]);
  for(const [n,a] of pts.entries()){
   const r=leg?.022:.018;
   if(n<2){
    oval(...a,r,r,r,'brass');
    rod(a,pts[n+1],n===0?r*1.16:r,'oak');
   }else if(leg)oval(a[0],a[1]+.013,a[2]-.011,.022,.015,.038,'walnut');
   else oval(...a,.016,.024,.015,'oak');
  }
 }
 return finishBucket(q.d);
}
export function landscapeFrame({step,h}){
 const p=kit('White Refit'),{box}=p;
 box(0,0,.029,step-.033,h+.138,.133,'walnut',.042);
 box(0,0,.099,step-.076,h+.089,.041,'brass',.015);
 box(0,0,.122,step-.12,h+.045,.027,'juniper',.011);
 box(0,h*.5+.108,.103,step-.008,.087,.237,'oak',.024);
 box(0,h*.5+.061,.17,step-.197,.015,.079,'opal');
 for(const s of [-1,1])box(s*(step*.5-.219),-h*.5-.069,.053,.224,.118,.132,'brass',.021);
 return finishBucket(p.d);
}
