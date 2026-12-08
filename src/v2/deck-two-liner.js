import {installPodBerths} from './pod-berths.js';
import {collectDeckTwoRepairs,finishBackings} from './deck-two-repairs.js';
import {patchDepth} from './patch-sampler.js';
import {worldPoint} from '../plan/hull-skin-v2.js';
import * as T from 'three';
import {Batches,installFields,hullCover} from './deck-two-fields.js';
import {emitPart} from './liner-kit/kit/modules.mjs';
import {base} from './liner-kit/bridge/surface-kit.mjs';
import {roomWallBoundary} from './rounded-room-walls.js';
import {entrySegments,ROOM_ENTRY_HEIGHT} from './room-entries.js';
import {chartPoint} from '../plan/hull-skin-v2.js';
import {cutChartMany} from './chart-cut.js';
import {ARRIVAL_ROOM,fitArrivalWindows,fitArrivalPartitions} from './arrival-liner.js';
import {fitArrivalGlass} from './arrival-glazing-visuals.js';
import {glass} from './geometry.js';
import {launchDFitout} from './launch-d-fitout.js';
import {installDeckTwoAccents,accentPads} from './deck-two-landmarks.js';

function finishWindowCheeks(batch,room,ps){
 if(room.id==='d02-hangar-9'){const head=ps.find(p=>p.id.endsWith('--head'));if(!head)return;
 for(const side of ps.filter(p=>p!==head)){const sign=side.chart.v[2],tip=side.rect[1],height=side.rect[3],row=h=>{const u=tip-.002,edge=worldPoint(side.chart,[u,h,patchDepth(side.inner,u,h)])[2],a=tip-.62,b=edge-sign*.55;
  const pt=worldPoint(side.chart,[a,h,patchDepth(side.inner,a,h)-.033]),end=worldPoint(head.chart,[b,h,patchDepth(head.inner,b,h)-.033]);return [pt,end].map(q=>[q[0],q[1]-base,q[2]]);};
 let prev=row(.002);for(let i=1;i<=12;i++){const next=row(.002+(height-.004)*i/12),sink=batch.sink(prev[0][0],prev[0][2]);sink.poly([prev[0],prev[1],next[1],next[0]],undefined,0xe1d8c5,[-1,0,-sign]);prev=next;}}return;}
 if(room.id!=='d02-maintenance-aft')return;
 for(const p of ps.filter(p=>p.openings?.length))for(const end of [0]){
  const u=p.rect[end],Y=p.rect[3]-.15,W=Math.max(.22,patchDepth(p.inner,u+.002,Y/2)-p.fixedV),sg=end?-1:1;
  const map=(a,h,d)=>{const h0=h+.018,skin=patchDepth(p.inner,u+.002,h0),pt=worldPoint(p.chart,[u+sg*(.018+d*.3),h0,p.fixedV+(skin-p.fixedV)*a/W]);pt[1]-=base;return pt;};
  const q=map(W/2,Y/2,0);batch.sink(q[0],q[2]).poly([[0,0],[W,0],[W,Y],[0,Y]].map(([a,h])=>map(a,h,-.035)),undefined,0xc5b898,p.chart.u.map(v=>v*sg));emitPart({solid:batch.sink(q[0],q[2]),light:batch.sink(q[0],q[2],true)},{kind:'wall',W,H:Y,look:'liner',pass:1,map});
 }}
const X=p=>p.filter(q=>q?.length>=3);
const bounds=P=>[Math.min(...P.map(p=>p[0])),Math.min(...P.map(p=>p[1])),Math.max(...P.map(p=>p[0])),Math.max(...P.map(p=>p[1]))];
const clip=(pieces,fa)=>{
 const out=[];for(const [a,b] of pieces){let l=0,r=1;
 for(const f of fa){const v=f(a),w=f(b);if(v<0&&w<0){r=-1;break}if(v<0)l=Math.max(l,-v/(w-v));if(w<0)r=Math.min(r,v/(v-w))}
 if(r<=l){out.push([a,b]);continue}
 const at=t=>a.map((v,i)=>v+(b[i]-v)*t);if(l>1e-6)out.push([a,at(l)]);if(r<1-1e-6)out.push([at(r),b]);}return out;
};
function clearFront(spans,ps,y){for(const p of ps){const q=a=>chartPoint(p.chart,[a[0],y,a[1]]);spans=clip(spans,[a=>q(a)[0]-p.rect[0]+.13,a=>p.rect[1]+.13-q(a)[0],a=>q(a)[2]-p.fixedV+.16]);}return spans;}
function part(batch,kind,W,H,origin,U,V,N,depth=1,pass=2){
 const map=(x,y,d)=>origin.map((o,i)=>o+U[i]*x+V[i]*y+N[i]*d*depth-(i===1?base:0)),x=origin[0]+U[0]*W/2,z=origin[2]+U[2]*W/2;
 return emitPart({solid:batch.sink(x,z),light:batch.sink(x,z,true)},{kind,W,H,map,look:'liner',pass});
}
function wallRun(batch,a,b,normal,y,H,rich){
 const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.13||H<.22)return;
 const count=Math.ceil(len/3.25),U=[dx/len,0,dz/len],N=[normal[0],0,normal[1]],W=len/count;
 for(let i=0;i<count;i++)part(batch,'wall',W,H,[a[0]+U[0]*W*i+N[0]*.051,y,a[1]+U[2]*W*i+N[2]*.051],U,[0,1,0],N,.32,rich?2:1);
}
// Claimed ranges on each oriented wall face prevent joined rooms from dressing the same surface twice.
function claimFace(map,a,b,n,y,H){const U=[-n[1],n[0]],dot=(p,v)=>p[0]*v[0]+p[1]*v[1],q=t=>Math.round(t*1000),k=[...n,dot(a,n),y,H].map(q).join(),A=dot(a,U),B=dot(b,U),lo=Math.min(A,B),hi=Math.max(A,B),used=map.get(k)||[];let spans=[[lo,hi]];
 for(const [x,X] of used)spans=spans.flatMap(([s,e])=>e<=x||s>=X?[[s,e]]:[[s,Math.min(x,e)],[Math.max(s,X),e]].filter(([v,w])=>w-v>.001));
 if(spans.length){used.push(...spans);map.set(k,used)}const at=t=>[a[0]+U[0]*(t-A),a[1]+U[1]*(t-A)];return spans.map(([s,e])=>A<B?[at(s),at(e)]:[at(e),at(s)]);}
function walls(batch,shell,r,ps,seen){
 const poly=roomWallBoundary(r,r.polygon).polygon,sign=Math.sign(poly.reduce((v,a,i)=>{const b=poly[(i+1)%poly.length];return v+a[0]*b[1]-b[0]*a[1]},0));
 const doors=[r.door,r.fittingDoor,...r.bayAccessDoors||[],...r.galleryDoors||[]].filter(d=>d?.center&&Math.abs(d.center[1]-r.y)<.15);
 const spans=[];let wallCount=0,portalCount=0;
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.02)continue;
  const normal=[sign*dz/l,-sign*dx/l],front=r.outer||r.publicFront&&r.door?.outward&&[a,b].every(q=>Math.abs((q[0]-r.door.center[0])*r.door.outward[0]+(q[1]-r.door.center[2])*r.door.outward[1])<.02);
  let segments=clearFront([[a,b]],ps,r.y);for(const d of doors)segments=segments.flatMap(([aa,bb])=>entrySegments(aa,bb,d.center,d.width+.16));
  for(const [a,b] of segments){if(front){spans.push([a,b]);continue}for(const side of [1,-1]){const n=normal.map(v=>v*side),y=r.y+.012,H=(r.height>4?r.height-.138:3.32)-.012;for(const [s,e] of claimFace(seen,a,b,n,y,H))wallRun(batch,s,e,n,y,H,side<0);}wallCount++}
 }
 for(const d of doors){let out=d.outward;if(!out&&d.polygon?.length){const P=d.polygon,dx=P.reduce((s,p)=>s+p[0],0)/P.length-d.center[0],dz=P.reduce((s,p)=>s+p[1],0)/P.length-d.center[2],L=Math.hypot(dx,dz);if(L>.01)out=[dx/L,dz/L];}if(!out)continue;
  const n=[out[0],0,out[1]],u=[n[2],0,-n[0]],w=d.width+.06;
  for(const s of [-1,1]){const a=[d.center[0]-u[0]*w/2+n[0]*s*.064,r.y+.015,d.center[2]-u[2]*w/2+n[2]*s*.064];part(batch,'portal',w,(d.height??ROOM_ENTRY_HEIGHT)+.012,a,u,[0,1,0],n.map(v=>v*s),.75)}
  portalCount++;
 }
 if(spans.length)fitArrivalPartitions(shell,r,spans,null);
 let glazing=fitArrivalGlass(shell,r.id,glass);const lite=shell.getObjectByName('Arrival_Liner_single_glazing');
 // Exterior reveals own the glazing from their threshold out to the hull.
 if(lite&&ps.length){lite.updateWorldMatrix(true,false);cutChartMany(lite,ps.map(p=>({p,rect:[p.rect[0]-.001,p.rect[1]+.001,-.25,p.rect[3]+.35],v0:p.fixedV-.12,v1:Math.max(...p.surface.flat().map(q=>q[2]))+.50,ignoreOwner:true})));glazing=(lite.geometry.index?.count??lite.geometry.attributes.position.count)/3;}
 const windows=ps.some(p=>p.openings?.length||p.window)?fitArrivalWindows(shell,ps,r.id):null;
 return {wallCount,portalCount,glazing,windows:windows?.count??0};
}
function roomParts(r,ps,roof){const primary=roof?(r.envelope?.at(-1)?.polygon??r.polygon):r.polygon;
 return X([primary,...ps.map(p=>hullCover(p,roof?p.rect[3]:p.rect[2]))]);}
const boundsOf=(r,ps,roof)=>roomParts(r,ps,roof);
export function installDeckTwoLiner(ship,layout){
 if(ship.v2DeckTwoLiner)return ship.v2DeckTwoLiner;const parent=ship.inside.getObjectByName('V2_structure');if(!parent)return;
 const d=layout.decks.find(d=>d.number===2),next=layout.decks.find(d=>d.number===3);
 const rooms=layout.rooms.filter(r=>r.deck===2&&r.polygon.length>=3),protos=layout.hullPrototypes.prototypes.filter(p=>p.deck===2&&p.kind==='room');
 const ps=r=>protos.filter(p=>p.ownerId===r.id),crafts=layout.shuttles.filter(s=>s.deck===2).map(s=>s.polygon),voids=d.slab.holes.map(h=>h.polygon);
 const stairs=layout.circulation.stairs.filter(s=>s.deck===2).map(s=>s.polygon),shafts=layout.circulation.lifts.filter(s=>s.deck===2).map(s=>s.polygon);
 const upperHoles=next.slab.holes.map(h=>h.polygon);
 const starting=new Set();parent.traverse(o=>starting.add(o));const pub=new Batches(parent),R={rooms:[],public:{},accents:null,triangles:0};ship.root.updateMatrixWorld(true);
 // Source desks and table islands supply their footprints. The pads follow the real furniture.
 const fit=launchDFitout({...layout,rooms,circulation:{...layout.circulation,corridors:[]}}),padsByRoom=new Map();
 for(const o of fit.parts){if(!['desk_top','workbench_top','low_table'].includes(o.part))continue;const r=rooms.find(r=>r.id===o.room),u=r.door.outward,offset=o.part==='desk_top'?.65:o.part==='low_table'?1.04:0,halfWidth=o.part==='low_table'?1.57:1.55,depth=o.part==='low_table'?1.74:o.part==='desk_top'?1.51:.90,x=o.at[0]+u[0]*offset,z=o.at[2]+u[1]*offset,hx=Math.abs(u[0])>.5?depth:halfWidth,hz=Math.abs(u[1])>.5?depth:halfWidth;let a=padsByRoom.get(r.id);if(!a)padsByRoom.set(r.id,a=[]);a.push([x-hx,z-hz,x+hx,z+hz]);}
 const wallFaces=new Map();const repair=collectDeckTwoRepairs(ship,layout);R.repair=repair.stats;console.log('Deck 2 repair inventory',JSON.stringify(repair.stats));
 // The starboard end of the arrival window bank extends aft of the
 // partition cut. Dress both sides of this solid return with the wall kit.
 const hall=rooms.find(r=>r.id===ARRIVAL_ROOM),facade=ps(hall)[0];
 if(facade){
  const x=facade.rect[1],end=hall.polygon.find(q=>q[0]===x)?.[1];
  const start=-facade.fixedV+.10;
  if(end<start)for(const n of [-1,1])wallRun(pub,[x,start],[x,end],[n,0],d.y+.025,3.295,true);
 }
 const cuts=rooms.flatMap(r=>boundsOf(r,ps(r),false)),ceilCuts=rooms.flatMap(r=>boundsOf(r,ps(r),true));
 const lanes=(x,z)=>Math.abs(z)<3.86&&Math.abs(x)<127?{axis:0,center:0,width:2.7}:x>-150&&x<-137&&z>-55&&z<3.8?{axis:1,center:-144,width:1.85}:Math.abs(x+85)<2.8&&z<0&&z>-54?{axis:1,center:-85,width:1.4}:Math.abs(x+11.5)<2.8&&z>=20&&z<=54?{axis:1,center:-11.5,width:1.4}:{axis:0,center:0,width:0};
 R.public.floor=installFields(pub,[d.slab.outline],[...cuts,...voids,...stairs,...shafts,...crafts],d.y+.025,'floor',{lanes,pads:accentPads});
 R.public.ceiling=installFields(pub,[d.slab.outline],[...ceilCuts,...upperHoles,...stairs,...shafts],d.y+3.32,'ceiling',{corridor:true});
 for(const r of rooms){
  if(r.id===ARRIVAL_ROOM)continue;
  const shell=parent.getObjectByName('V2_shell_'+r.id);if(!shell)throw Error('Deck 2 finish has no shell for '+r.id);
  const batch=new Batches(shell,r.id),p=ps(r),f=roomParts(r,p,false),c=roomParts(r,p,true),[x0,z0,x1,z1]=bounds(r.polygon);
  const axis=Math.abs(r.door?.outward?.[0]??0)>.5?0:1,center=r.door?.center?.[axis===0?2:0]??(axis===0?(z0+z1)/2:(x0+x1)/2);
  const pads=r.id==='d02-baggage-5'?[-15.25,15.25].flatMap(dx=>[-12.5,12.5].map(dz=>{const x=r.center[0]+dx,z=r.center[2]+dz;return [x-6.40,z-3.62,x+6.40,z+3.62]})):padsByRoom.get(r.id)??[];
  pads.push(...repair.extraPads.get(r.id)??[]);
  const floor=installFields(batch,f,[...voids,...shafts,...stairs,...crafts,...repair.inlays.get(r.id)??[]],r.y+.025,'floor',{axis,center,wood:true,pads});
  const roofHoles=r.y+r.height>next.y+.15?[]:upperHoles;
  const ceiling=installFields(batch,c,[...roofHoles,...shafts,...stairs],r.y+(r.height>4?r.height-.157:3.32),'ceiling',{corridor:true});
  finishBackings(shell,r);const detail=walls(batch,shell,r,p,wallFaces);finishWindowCheeks(batch,r,p);
  // Retire old flat ceiling strips reparented with the furnishings. Operational display lights stay.
  const original=ship.root.getObjectByName('Area_'+r.id);original?.traverse(o=>{if(o.isMesh&&o.visible&&o.name==='Ceiling_light'){o.visible=false;o.userData.baked=true}});
  const triangles=batch.finish();R.triangles+=triangles;R.rooms.push({id:r.id,accentPads:pads.length,floor,ceiling,...detail,triangles});
 }
 R.triangles+=pub.finish();R.accents=installDeckTwoAccents(parent,layout,ship);
 installPodBerths(parent,layout);
 R.fieldTriangles=R.triangles;R.triangles=0;R.staticMeshes=0;
parent.traverse(o=>{if(o.isMesh&&o.visible&&!starting.has(o)){R.triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;R.staticMeshes++;}});
ship.v2DeckTwoLiner=R;console.log('Deck 2 Ocean Liner fit',JSON.stringify({rooms:R.rooms.length,triangles:R.triangles,accents:R.accents,public:R.public}));return R;
}

