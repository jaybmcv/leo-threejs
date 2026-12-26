import * as T from 'three';
import {passageAxis} from '../plan/desktop-passage-plan.js';

// Only this set of public workrooms uses the fitted workroom assemblies.
// Room numbers on other decks do not imply the same furnishing.
export const workrooms=new Map();
export const EAR_CLASSROOM='d05-launch-d-29';
function section(deck,entries,extra={}){
 const prefix='d0'+deck;
 for(const [n,key] of Object.entries(entries))workrooms.set(prefix+'-launch-d-'+n.padStart(2,'0'),key);
 for(const [n,key] of Object.entries(extra))workrooms.set(prefix+'-new-'+n,key);
}
section(1,{
 1:'consolidate',2:'returns',3:'instruments',5:'fieldpacks',6:'inventory',7:'pool',
 16:'parts',17:'marshal'
},{6:'couplings',7:'freezer'});
section(2,{9:'turbine',21:'shuttleWheel'},
 {3:'airlock',4:'crew',5:'baggage',6:'emergency',7:'spares'});
section(3,{2:'radish',3:'chestnut',5:'sage',10:'basil',15:'sorrel',20:'oyster',21:'mint'},
 {3:'water',4:'harvest',6:'butterhead'});
section(4,{1:'laundry',2:'folding',3:'rollers',4:'spools',6:'textiles',11:'pumps',
 17:'stock',22:'fans',24:'press',25:'pulleys',27:'baskets'},{3:'grid',4:'systems',5:'air'});
section(5,{2:'tide',4:'rounds',6:'heart',13:'hills',15:'handover',17:'eye',23:'meadow',29:'ear'},
 {6:'medical',8:'sterile'});

// Prepared batches separate shelves from posts, and even cushions from seat
// pedestals. Measure one pivot before any of the meshes is moved. Apply its
// translation unchanged to the entire piece, including its existing proxies.
const pivots={
 P4_rack_back:[1.225,.39,-.325],P4_desk_top:[1.2,.425,0,1.33],P4_seat_cushion:[.34,.36],
 P4_pallet:[1.2,.80],P4_workbench:[1.25,.55],P4_cold_cabinet:[1.2,.45],
 P4_crew_locker:[1.2,.45],P4_sofa_plinth:[1.2,.51],P4_low_table:[.55,.325],
 P4_service_tank:[.56,.49],P4_steriliser:[1.2,.53],P4_wash_bench:[1.2,.5],
 P4_baggage_belt:[1.25,2.5],P4_baggage_trolley:[.55,.8]
};
export function workroomFrames(objects,rooms){
 const byRoom=new Map(),matrix=new T.Matrix4();
 function fit(x,r,i,half){
  const lo=r.b[i],hi=r.b[i+1],a=r.cut[i],b=r.cut[i+1];
  const mapped=i===2&&r.shiftZ?x+r.shiftZ:passageAxis(x,lo,hi,a,b);
  return Math.max(lo+a+half+.23,Math.min(hi-b-half-.23,mapped));
 }
 for(const o of objects){
  const shape=pivots[o.name];if(!shape||!o.isInstancedMesh||o.instanceColor||o.material?.map)continue;
  const chair=o.name==='P4_seat_cushion';
  o.updateWorldMatrix(true,false);
  for(const run of o.userData.ownerRuns||[]){
   const id=run.room,r=rooms.get(id);
   if(chair&&id!==EAR_CLASSROOM)continue;
   if(!r||!workrooms.has(id)||run.component?.includes('-escape-'))continue;
   if(!byRoom.has(id))byRoom.set(id,[]);
   const [w,depth,offset=0,front=0]=shape;
   const d=o.name==='P4_cold_cabinet'&&r.d===4?.525:depth;
   for(let i=run.start;i<run.start+run.count;i++){
    o.getMatrixAt(i,matrix);matrix.premultiply(o.matrixWorld);
    const e=matrix.elements,a=e[0],b=e[2],c=e[8],s=e[10];
    const x=e[12]+offset*c,z=e[14]+offset*s;
    // Only the two approach seats at 2.4 m in launchDFitout. Desk
    // chairs already travel with their desks and must stay there.
    if(chair&&Math.abs(x-r.b[0]-2.4)>.01)continue;
    const halfX=Math.abs(a)*w+Math.abs(c)*d,halfZ=Math.abs(b)*w+Math.abs(s)*d;
    // The east bank of crew lockers used to share half of the last desk.
    // At Sterile Services, centre the desk between wash island and last
    // rack so the entire chair has room when the end wall comes in.
    let lateral=fit(x,r,0,halfX);
    if(o.name==='P4_desk_top'){
     if(id==='d02-new-4'&&x>120)lateral=121.62;
     if(id==='d05-new-8')lateral=154.68;
    }
    let along=fit(z,r,2,halfZ);
    if(chair){
     // The new wall leaves less than 60 cm between the seats if
     // they keep straddling the door. Face them towards the teaching
     // desks, one on the desk axis and one 1.7 m nearer the aisle.
     along=r.b[2]+3.4+(z>r.b[3]-3.2?1.7:0);
    }
    const dx=lateral-x,dz=along-z;
    byRoom.get(id).push({name:o.name,x,z,dx,dz,halfX,halfZ,a,b,c,s,w,d,front});
   }
  }
 }
 function move(id,x,z){
  const list=byRoom.get(id);if(!list)return;
  for(const q of list){
   const u=(x-q.x)*q.a+(z-q.z)*q.b,v=(x-q.x)*q.c+(z-q.z)*q.s;
   if(Math.abs(u)<q.w+.01&&v>=-q.d-q.front-.01&&v<=q.d+.01)return [x+q.dx,z+q.dz];
  }
 }
 return {move,byRoom};
}
