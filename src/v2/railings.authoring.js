import {inDeckTwoStair,withoutBayGallery} from './deck-two-stair-bounds.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {phase6GuardOwnership} from './atrium-terrace-guards.js';
import {ownerFootprint} from '../plan/envelope-ownership-v2.js';
import {worldPoint} from '../plan/hull-skin-v2.js';
import {planVoidGuards,replaceRasterVoidGuards} from './void-guards.js';
import {recordQueries} from './rail-probes.js';
import {windowReservationCuts} from '../plan/window-reservation-v2.js';
import {cutChartMany} from './hull-prototypes.authoring.js';
import {arrivalWindowVisualCuts,clearArrivalFacadeVisual} from './arrival-glazing-visuals.js';
import {isGardenInternalGuard} from './garden-guards.js';
import {TRANSIT_CORES} from '../plan/v1.js';
import * as T from 'three';
import {planRails as originalPlan,RAIL} from '../walk/railings.authoring.js';
import {mergeBoxes,glass,metal} from './geometry.js';
import layout from '../plan/selected-layout.js';
import {toWorld} from '../plan/rooms.js';
import {finishedSkinAuthority} from './skin-authority.js';
import {clipHullRails,supportedGuardRuns,actualGuardGround} from './hull-guards.js';
import {wingFlight} from '../plan/structure-v2.js';
export {RAIL};
const floorY=deck=>layout.decks[deck-1].y;
export function planRails(decks,col,ship){col=recordQueries(col,ship.v2RailProbes=new Set());const probe={raycast:(...a)=>(col.raycastGround||col.raycast).call(col,...a),overlaps:(seg,r)=>col.overlaps(seg,r)&&col.overlaps(new T.Line3(seg.end.clone(),seg.end.clone().add(new T.Vector3(0,.2,0))),r)},support={},supportGround=actualGuardGround(ship),rows=supportedGuardRuns(originalPlan(decks,probe).filter(row=>!isGardenInternalGuard(row,layout)),supportGround,{stats:support}),out=[];ship.v2GuardSupport=support;for(const row of rows){const [deck,axis,a0,a1,at,y]=row,polys=layout.cabins.filter(c=>c.deck===deck&&Math.abs(c.y-y)<.15).map(c=>c.polygon);let spans=[[a0,a1]];for(const p of polys){const crosses=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],u=axis?0:1,v=1-u;if(at<=Math.min(a[u],b[u])||at>=Math.max(a[u],b[u]))continue;crosses.push(a[v]+(b[v]-a[v])*(at-a[u])/(b[u]-a[u]));}if(crosses.length<2)continue;crosses.sort((a,b)=>a-b);const lo=crosses[0]+.03,hi=crosses.at(-1)-.03;spans=spans.flatMap(([a,b])=>hi<=a||lo>=b?[[a,b]]:[[a,Math.max(a,lo)],[Math.min(b,hi),b]].filter(([a,b])=>b-a>.1));}for(const [a,b] of spans)out.push([deck,axis,a,b,at,y]);}for(const c of [...TRANSIT_CORES.flatMap(c=>[-1,1].map(s=>({...c,z:s*c.stairZ,first:1}))),{stairX:-167,z:-10,lastDeck:17,first:4}])for(let d=c.first;d<=c.lastDeck;d++){const x=c.stairX,z=c.z,y=floorY(d);if(d>c.first){for(const s of [-1,1])out.push([d,0,x-2.53,x+4.54,z+s*2.53,y]);out.push([d,1,z-2.55,z+2.55,x+4.53,y],[d,1,z-.32,z+.32,x-2.52,y]);}if(d<c.lastDeck)for(let k=0;k<12;k++){const a=x-2.5+k*5/12,b=a+5/12;for(const dz of [-2.53,-.28])out.push([d,0,a-.01,b+.01,z+dz,y+(k+1)/6]);for(const dz of [.28,2.53])out.push([d,0,a-.01,b+.01,z+dz,y+2+(12-k)/6]);}}for(const s of layout.circulation.stairs.filter(s=>s.wing!==undefined&&s.deck<15)){const f=wingFlight(s,layout.circulation.stairs),y=layout.decks[s.deck-1].y;for(const [n,z,base,rise,reverse] of [[9,f.outer,0,1.5,false],[15,f.z,1.5,2.5,true]])for(let k=0;k<n;k++){const a=f.x-2.5+k*5/n,b=a+5/n,top=y+base+(reverse?n-k:k+1)*rise/n;for(const side of [-1,1])out.push([s.deck,0,a-.015,b+.015,z+side*.67,top]);}out.push([s.deck,1,s.z-3.03,s.z+3.03,f.x+3.42,y+1.5]);for(const side of [-1,1])out.push([s.deck+1,0,f.x-4.02,f.x+3.45,f.z+side*.82,y+4]);out.push([s.deck+1,1,f.z-.85,f.z+.85,f.x+3.43,y+4]);}const guardProbe={raycastGround:supportGround.raycastGround.bind(supportGround),raycast:col.raycast.bind(col)},platforms=[];ship.inside.traverse(o=>{if(!o.isMesh||o.name!=='Boarding_platform')return;const b=new T.Box3().setFromObject(o,true);platforms.push({number:2,y:b.max.y,slab:{holes:[{id:'boarding-platform',polygon:[[b.min.x,b.min.z],[b.max.x,b.min.z],[b.max.x,b.max.z],[b.min.x,b.max.z]]}]}})});const bayFloors=(layout.hullPrototypes?.prototypes||[]).filter(p=>p.kind==='bay').map(p=>({number:p.deck,y:p.chart.origin[1]+p.rect[2],slab:{holes:[{id:'bay-envelope-edge-'+p.id,polygon:ownerFootprint(p,p.rect[2]).map(q=>{const w=worldPoint(p.chart,q);return[w[0],w[2]];})}]}})),bayEdges=planVoidGuards({decks:bayFloors},guardProbe,{existing:out});support.bayEdges={version:1,floors:bayFloors.length,rows:bayEdges.length,metres:bayEdges.reduce((n,r)=>n+Math.hypot(r[3]-r[2],r[6]-r[4]),0),reason:'Continuous internal balustrades only where an owned bay floor has an unsupported side; actual boarding bridges and level bank approaches stay open.'};const balconyFloors=(layout.circulation.balconies||[]).map(b=>({number:b.deck,y:layout.decks[b.deck-1].y,slab:{holes:[{id:b.id,polygon:b.polygon}]}}));const exact=[...planVoidGuards({decks:balconyFloors},guardProbe,{existing:out}),...planVoidGuards(layout,guardProbe,{existing:out}),...planVoidGuards({decks:platforms},guardProbe,{existing:out}),...bayEdges],authority=finishedSkinAuthority(ship),clipped=clipHullRails(phase6GuardOwnership(replaceRasterVoidGuards(out,exact),layout),authority);support.actualFloorTriangles=supportGround.triangles;supportGround.dispose();return withoutBayGallery(clipped.filter(keepRow),layout);}

// Canonical flight lines, shared by visible caps and the solid guard infill.
export function stairFlightLines(plan=layout){
 const out=[];
 for(const c of [...TRANSIT_CORES.flatMap(c=>[-1,1].map(s=>({...c,z:s*c.stairZ,first:1}))),{stairX:-167,z:-10,lastDeck:17,first:4}])for(let d=c.first;d<c.lastDeck;d++){const y=floorY(d),x=c.stairX;for(const dz of[-2.53,-.28])out.push({deck:d,axis:0,a:x-2.5,b:x+2.5,at:c.z+dz,y0:y,y1:y+2,n:12,native:true});for(const dz of[.28,2.53])out.push({deck:d,axis:0,a:x-2.5,b:x+2.5,at:c.z+dz,y0:y+4,y1:y+2,n:12,native:true});}
 for(const s of plan.circulation.stairs.filter(s=>s.wing!==undefined&&s.deck<15)){const f=wingFlight(s,plan.circulation.stairs),y=plan.decks[s.deck-1].y;for(const [z,lo,hi,n]of[[f.outer,y,y+1.5,9],[f.z,y+4,y+1.5,15]])for(const side of[-1,1])out.push({deck:s.deck,axis:0,a:f.x-2.5,b:f.x+2.5,at:z+side*.67,y0:lo,y1:hi,n,native:false});}
 return out;
}
function flightFor(row,flights){const[d,axis,a,b,at,y]=row;return flights.find(f=>d===f.deck&&axis===f.axis&&Math.abs(at-f.at)<.14&&a>=f.a-.15&&b<=f.b+.15&&y>=Math.min(f.y0,f.y1)-.02&&y<=Math.max(f.y0,f.y1)+.02);}
const lineHeight=(f,x)=>f.y0+(f.y1-f.y0)*Math.max(0,Math.min(1,(x-f.a)/(f.b-f.a)));
function beamGeometry(a,b,width=.06){const va=new T.Vector3(...a),vb=new T.Vector3(...b),dir=vb.clone().sub(va),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize());return new T.BoxGeometry(width,dir.length(),width).applyQuaternion(q).translate(...va.add(vb).multiplyScalar(.5).toArray());}
// The arrival hall's climbing cat tree and the garden opening above it (src/walk/arrival-atrium.js) have no glass.
// A guard the planner puts on a tree platform or round the opening keeps its pane and cap boxes as
// collision only (hidden from drawing, like the cabins' collision glass), so it stops a walker exactly as its glass did.
// Round each tree platform guarded that way a slim timber ring shows instead (top and mid rails on posts, dressing only);
// round the opening, the hall's own timber balustrade just behind the guard is what shows.
const ARRIVAL=(()=>{const r=layout.rooms.find(r=>r.id==='d02-arrival-1'),hole=layout.decks[2]?.slab?.holes?.find(h=>h.id==='arrival-garden-opening');if(!r||!hole)return null;
 const box=p=>[Math.min(...p.map(q=>q[0])),Math.max(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[1]))],[x0,x1,z0,z1]=box(r.polygon),[h0,h1,k0,k1]=box(hole.polygon),garden=r.y+4;
 return (x,z,y)=>y>r.y+.3&&y<garden-.2&&x>x0&&x<x1&&z>z0&&z<z1?'tree':Math.abs(y-garden)<.15&&x>h0-.6&&x<h1+.6&&z>k0-.6&&z<k1+.6?'opening':null;})();
// The tree's second and top platforms (arrival-atrium.js TREE: tree frame x -2.5, z 2.2, reach 1.15) stand open: the
// planner's guard runs round their rims are dropped, so neither the timber ring nor the collision boxes exist. The
// bridge keeps its side rails (arrival-atrium.js); the other platforms are untouched.
const OPEN_TREE=ARRIVAL?[[-Math.PI/2,2.25],[Math.PI/2,4]].map(([t,y])=>toWorld('arrival-assembly',[-2.5+Math.cos(t)*1.15,y,2.2+Math.sin(t)*1.15])):[];
const keepRow=([,axis,a0,a1,at,y,z1])=>{const x=axis===2?(a0+a1)/2:axis?at:(a0+a1)/2,z=axis===2?(at+z1)/2:axis?(a0+a1)/2:at;return !OPEN_TREE.some(p=>Math.abs(y-p[1])<.1&&Math.hypot(x-p[0],z-p[2])<1);};
const timber=new T.MeshStandardMaterial({name:'V2_guard_timber',color:0xc28a52,roughness:.6});
// A timber ring round each cluster of tree-platform guard runs: centred on the runs' bounds, on the same floor.
function treeRings(g,ends){const clusters=[];for(const e of ends){const c=clusters.find(c=>Math.abs(c.y-e[2])<.05&&Math.hypot(c.x-e[0],c.z-e[1])<1.5);if(c){c.pts.push(e);}else clusters.push({x:e[0],z:e[1],y:e[2],pts:[e]});}
 const parts=[];for(const c of clusters){const xs=c.pts.map(p=>p[0]),zs=c.pts.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2,r=(Math.max(...xs)-Math.min(...xs)+Math.max(...zs)-Math.min(...zs))/4,n=Math.max(6,Math.round(2*Math.PI*r/.4));
  for(const h of [1.1,.55])parts.push(new T.TorusGeometry(r,.025,4,40).rotateX(Math.PI/2).translate(cx,c.y+h,cz));
  for(let i=0;i<n;i++){const t=i/n*Math.PI*2;parts.push(new T.CylinderGeometry(.018,.018,1.1,6).translate(cx+Math.cos(t)*r,c.y+.55,cz+Math.sin(t)*r));}}
 if(!parts.length)return;const o=new T.Mesh(mergeGeometries(parts.map(p=>p.index?p.toNonIndexed():p)),timber);o.name='V2_guard_timber_ring';o.userData.noCollide=true;g.add(o);parts.forEach(p=>p.dispose());}
export function railingMesh(rows){rows=withoutBayGallery(rows,layout);const g=new T.Group();g.name='Walk_railings';const arrivalPanes=[],treeEnds=[],panes=[],caps=[],loungePanes=[],glow=[],slopedPanes=[],slopedCaps=[],flights=stairFlightLines(),r=layout.rooms.find(r=>r.id==='commons-1'),xs=r.polygon.map(p=>p[0]),zs=r.polygon.map(p=>p[1]);for(const row of rows){const [,axis,a0,a1,at,y,z1]=row;const len=axis===2?Math.hypot(a1-a0,z1-at):a1-a0,mid=(a0+a1)/2,x=axis===2?mid:axis?at:mid,z=axis===2?(at+z1)/2:axis?mid:at,yaw=axis===2?-Math.atan2(z1-at,a1-a0):0,inLounge=y>=r.y-.1&&y<r.y+r.height&&x>=Math.min(...xs)-.1&&x<=Math.max(...xs)+.1&&z>=Math.min(...zs)-.1&&z<=Math.max(...zs)+.1;
 // The pressure partition replaces the short guard at each launch recess.
 if(layout.shuttles.some(s=>Math.abs(y-s.y)<.14&&Math.abs(x-s.x)<5.25&&Math.abs(z-s.z)<16&&Math.abs(z)>Math.abs(s.z)+8))continue;
 const pane=[axis===1?[.07,1.1,len]:[len,1.1,.07],[x,y+.55,z],yaw],cap=[axis===1?[.06,.05,len]:[len,.05,.06],[x,y+1.1,z],yaw];const floor2=layout.decks[1].y,land=inDeckTwoStair(layout,x,z);
 if(land&&(row[0]===2&&y>=floor2-.05&&y<=floor2+4.01||row[0]===3&&Math.abs(y-floor2-4)<.02||row[0]===1&&y>=floor2-2-.02&&y<=floor2+.02)){
  arrivalPanes.push(pane);const flight=flightFor(row,flights);
  if(!flight){caps.push(cap);caps.push([cap[0],[x,y+.56,z],yaw]);}
  // Vertical pickets support both the existing sloping rails and the new open landing rails.
  if(!flight||Math.abs((a0-flight.a)/(5/12)-Math.round((a0-flight.a)/(5/12)))<.08&&Math.round((a0-flight.a)/(5/12))%4===0){
   const n=flight?1:Math.max(1,Math.ceil(len/1.35));for(let j=0;j<n;j++){const t=flight?.5:(j+.5)/n;caps.push([[.045,1.08,.045],[axis===1?x:a0+(a1-a0)*t,y+.54,axis===1?a0+(a1-a0)*t:z],0]);}
  }continue;
 }
 const where=ARRIVAL?.(x,z,y);if(where){arrivalPanes.push(pane,cap);if(where==='tree')treeEnds.push(...(axis===2?[[a0,at],[a1,z1]]:axis?[[at,a0],[at,a1]]:[[a0,at],[a1,at]]).map(p=>[...p,y]));continue;}const f=flightFor(row,flights);if(f){const g=new T.BoxGeometry(...pane[0]).translate(...pane[1]),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>y+.6)p.setY(i,lineHeight(f,p.getX(i))+1.1);g.computeVertexNormals();slopedPanes.push(g);}else{(inLounge?loungePanes:panes).push(pane);(inLounge?glow:caps).push(cap);}if(inLounge)glow.push([axis===1?[.05,.04,len]:[len,.04,.05],[x,y+.04,z],yaw]);}
 for(const f of flights.filter(f=>!f.native))slopedCaps.push(beamGeometry([f.a,f.y0+1.1,f.at],[f.b,f.y1+1.1,f.at]));
 for(const [name,parts,mat]of[['V2_stair_infill',slopedPanes,glass],['V2_diagonal_stair_cap',slopedCaps,metal]])if(parts.length){const o=new T.Mesh(mergeGeometries(parts),mat);o.name=name;g.add(o);parts.forEach(p=>p.dispose());}
 const guard=mergeBoxes(g,'V2_guard_glass',panes,glass);{const o=mergeBoxes(g,'V2_guard_collision',arrivalPanes,metal);if(o){o.visible=false;Object.assign(o.userData,{collisionOnly:true,baked:true});}}treeRings(g,treeEnds);const cap=mergeBoxes(g,'V2_guard_cap',caps,metal);mergeBoxes(g,'Lounge_rail_glass',loungePanes,glass);mergeBoxes(g,'Lounge_rail_glow',glow,new T.MeshBasicMaterial({name:'Lounge_rail_glow',color:0xff6b20,toneMapped:false}));g.updateMatrixWorld(true);const cuts=windowReservationCuts(layout);g.traverse(o=>{if(o.isMesh)cutChartMany(o,cuts);});
 const arrivalCut=arrivalWindowVisualCuts(layout,true);
 clearArrivalFacadeVisual(guard,arrivalCut,cutChartMany);
 clearArrivalFacadeVisual(cap,arrivalCut,cutChartMany);
 return g;}
