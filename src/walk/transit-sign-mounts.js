import plan from '../plan/desktop-passage-data.json' with {type:'json'};
import {passageAxis} from '../plan/desktop-passage-plan.js';
import {centroid} from '../plan/signs-v2.js';
import {TRANSIT_CORES} from '../plan/v1.js';

export function transitMount(layout,s){
 const [x,z]=centroid(s.polygon),y=layout.decks[s.deck-1].y,side=Math.sign(z);
 if(s.wing!==undefined){
  // Side of the housekeeping shell opposite the wing stair. These two
  // east-facing facets are recessed together with the room's own door.
  const room=layout.rooms.find(r=>r.id==='d'+s.deck+'-housekeeping-'+s.wing+'-'+s.side);
  if(!room)return null;
  const X=room.door.center[0]-1.49+.055, Z=room.door.center[2]-side*1.92;
  return {at:[X,y+2.28,Z],yaw:Math.PI/2,width:1.28,label:'WING '+(side<0?'PORT':'STARBOARD')+'  /  DECKS 06\u201315'};
 }
 if(s.id==='aft-service'||s.id==='aft-service-stair')return {at:[s.kind==='lift'?-154.1:-157.9,y+2.90,5.905],yaw:Math.PI,width:2.35,label:s.kind==='lift'?'AFT SERVICE  /  LIFT':'AFT SERVICE  /  STAIRS'};
 const core=TRANSIT_CORES.find(c=>s.id.startsWith(c.id));if(!core)return null;
 if(s.kind==='lift')return {at:[core.x,y+2.22,side*7.878],yaw:side>0?0:Math.PI,width:2.14,label:core.id.toUpperCase()+'  /  LIFT LOBBY'};
 const end=core.stairX>core.x?1:-1;
 // The stair entry in the plan owns a board on the *side of the
 // lift*. Standing square to it, the forward stair is behind you.
 // Aft, the two stairways are off to either side, 7.5 m outboard.
 // Clear the 300 mm guide lamp at every forward stop from deck 6 up.
 const belowLamp=end>0&&s.deck>=6;
 const at=[core.x+end*1.878,y+(belowLamp?2.17:2.22),side*6];
 const mount={at,yaw:end*Math.PI/2,width:2.03};
 if(s.deck===1)return {...mount,label:'KEEL CLUB ↓  /  UPPER DECKS ↑'};
 const label=end>0?'FWD  /  STAIRS BEHIND YOU':side<0?'← STAIRS  /  AFT':'AFT  /  STAIRS →';
 return {...mount,label,face:'LIFT',turnBack:end>0};
}

const byRoom=new Map(plan.rooms.map(r=>[r.id,r]));
export function doorFront(s,d){
 const [x,y,z]=d.center,[nx,nz]=d.outward,u=nz,v=-nx,w=d.width/2;
 const f=(x,z)=>[passageAxis(x,s.b[0],s.b[1],s.cut[0],s.cut[1]),s.shiftZ?z+s.shiftZ:passageAxis(z,s.b[2],s.b[3],s.cut[2],s.cut[3])];
 const A=f(x-u*w,z-v*w),B=f(x+u*w,z+v*w);
 return {center:[(A[0]+B[0])/2,y,(A[1]+B[1])/2],width:Math.hypot(A[0]-B[0],A[1]-B[1])};
}
// These printed guides are installed before the public layout updates. Seat them
// on the same two native jambs that define the subsequently rendered room door.
export function desktopGuideSchedule(layout,guides,lobbies){
 const entries=new Map(layout.rooms.map(r=>[r.id,r]));for(const g of guides){const s=byRoom.get(g.id),d=entries.get(g.id)?.door;if(!s||!d)continue;
  const now=doorFront(s,d),dx=now.center[0]-d.center[0],dz=now.center[2]-d.center[2];for(const p of [g.at,g.from,g.to]){p[0]+=dx;p[2]+=dz;}
  g.width=Math.min(g.width,Math.max(.85,now.width-.14));}
 for(const b of lobbies){const c=TRANSIT_CORES[b.at[0]>0?0:1],side=c.stairX>c.x?-1:1;
  b.at=[c.x+side*1.892,layout.decks[b.deck-1].y+2.25,-6];b.yaw=side*Math.PI/2;}
}
