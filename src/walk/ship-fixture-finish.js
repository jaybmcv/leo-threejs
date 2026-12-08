import {landingGuardPlan,filterLandingGlass,fitLandingPosts} from './ship-fixture-landings.js';
import {addSignatureFixtures} from './ship-fixture-signatures.js';
import {addServiceFurnishings} from './ship-fixture-service.js';
import * as T from 'three';
import {fixtureMaterial,fixtureLooks} from './ship-fixture-atlas.js';
import {bucket,boundsFor,appendRange,appendBox,finishBucket} from './ship-fixture-geometry.js';
import {wingFlight} from '../plan/structure-v2.js';

const looks=new Set(fixtureLooks),white='White Refit',liner='Ocean Liner';
const P4=new Map();
const define=(map,kind,items)=>items.split(' ').forEach(n=>map.set(n,kind));
define(P4,'cushion','seat_cushion shuttle_seat_cushion shuttle_headrest lounger_head treatment_head');
define(P4,'back','seat_back shuttle_seat_back');
define(P4,'bed','lounger_cushion treatment_mattress cot_mattress');
define(P4,'case','counter_body kitchen_base oven workbench suit_locker desk_cabinet cold_cabinet crew_locker prep_bench wash_bench steriliser p6_service_cabinet atmosphere_cabinet_core');
define(P4,'worktop','table_top counter_top kitchen_worktop workbench_top desk_top low_table community_table bookshelf_shelf rack_shelf locker_shelf play_table atmosphere_terminal_shelf');
define(P4,'metal','seat_pedestal shuttle_seat_base table_pedestal lounger_frame treatment_base');
const fixed=new Map();
define(fixed,'case','Laundry_counter Parcel_locker Community_cafe_counter Equipment_cabinet Service_counter Refreshment_counter Crew_locker Secure_equipment_locker Bridge_storage_cabinet Coffee_bar_counter Cabinet_door Preparation_counter Bedside_cabinet Pod_control_cabinet Coolant_control_cabinet Parcel_locker_door Parcel_locker_bank Media_cabinet');
define(fixed,'worktop','Cafe_table Cafe_stone_worktop Coffee_table Countertop Meeting_table Crew_lounge_table Bridge_storage_worktop Worktop Shared_table Engine_workbench Side_table_top Coffee_table_top');
define(fixed,'cushion','Seat Soft_seat Seat_cushion Passenger_bench Crew_seat Bench_cushion Chair_headrest');
define(fixed,'back','Seat_back Crew_seat_back Bench_back');define(fixed,'bed','Mattress');
define(fixed,'metal','Engine_inspection_hatch Pump_skid');
const stair=new Map();
define(stair,'stepUp','Stair_tread_up Aft_stair_up Wing_gallery_tread');define(stair,'stepReturn','Stair_tread_return Aft_stair_return');
define(stair,'riser','Stair_riser_return Stair_riser_up');define(stair,'landing','Stair_main_landing Stair_half_landing Aft_stair_half_landing V2_wing_stair_entry V2_wing_stair_landing V2_wing_stair_exit');
define(stair,'metal','Stair_support_stringer Transit_handrail V2_diagonal_stair_cap Aft_stair_rail');
const excluded=/^commons-\d+$|d05-aquarium-gallery|d05-shelter-8|d16-arena-1|d16-theater-5|^p6-crew-gallery$|winter|^feature:|^dressing:/;
const mayFit=(id,d,get)=>d!==2&&!excluded.test(id||'')&&looks.has(get(id,d));
const cabinName=/^Cabin_v2_(?:fit_Residential_(?:oak|navy_felt|warm_linen|graphite|ceramic)(?:_polished)?|mattress)$/;
const cabinRole=n=>/bed_cover|mattress/.test(n)?'bed':/pillow|seat|towel/.test(n)?'cushion':/headboard|chair_back/.test(n)?'back':/wardrobe_front|bed_storage_drawer/.test(n)?'case':/desk$|personal_shelf/.test(n)?'worktop':/wardrobe$|ensuite_/.test(n)?'landing':'metal';
const deckAt=(y,layout)=>Math.max(1,Math.min(20,1+Math.floor((y-layout.decks[0].y+.04)/4)));
function cabinMesh(o,g,mat,cache,stats){
 if(!cabinName.test(o.name))return;
 let next=cache.get(g);if(!next){const dst=bucket(),total=g.index?.count||g.attributes.position.count;
  const parts=g.userData.finishParts?.length?g.userData.finishParts:[{start:0,count:total,name:o.name}];
  for(const r of parts){if(!r.count||r.start+r.count>total)continue;appendRange(dst,g,r.start,r.count,white,cabinRole(r.name),boundsFor(g,r.start,r.count));}
  if(!dst.ix.length)return;next=finishBucket(dst);next.userData.finishParts=parts;cache.set(g,next);
 }
 o.geometry=next;o.material=mat;stats.cabinBatches++;for(const id of o.userData.cabinIds||[])stats.cabins.add(id);
}
function fittedShape(g,role,look){
 const b=g.boundingBox||boundsFor(g,0,g.index?.count||g.attributes.position.count),whd=b.getSize(new T.Vector3()).toArray(),centre=b.getCenter(new T.Vector3()).toArray(),[w,h,d]=whd;
 const rounded=['cushion','back','bed','worktop','case'].includes(role);
 const r=Math.min(role==='bed'?.072:role==='worktop'?.018:role==='case'?.032:.047,Math.min(w,h,d)*.27),dst=bucket();
 if(rounded){
  appendBox(dst,whd,centre,look,role,null,r);
 }else appendRange(dst,g,0,g.index?.count||g.attributes.position.count,look,role,b);
 // A recessed toe-line and exposed drawer pull on native work/storage faces.
 // The outermost pull adds at most 25 mm to a cabinet face.
 if(role==='case'&&h>.55&&w>.36&&d>.3&&w>=d*.65){
  const count=Math.min(6,Math.max(1,Math.round(w/1.05))),front=centre[2]-d/2;
  for(let i=0;i<count;i++){const x=centre[0]-w/2+w*(i+.5)/count,z=front-.012;
   appendBox(dst,[Math.min(w/count*.36,.25),.025,.024],[x,centre[1]+Math.min(.16,h*.16),z],look,'metal');
   if(i>0)appendBox(dst,[.012,h*.80,.009],[centre[0]-w/2+w*i/count,centre[1],front-.003],look,'riser');
  }
 }
 return finishBucket(dst);
}
function fitP4(o,role,mat,get,cache,stats){
 const deck=o.userData.v2Deck,runs=o.userData.ownerRuns;if(deck===2||!runs?.length||o.userData.phase6ArchitectureSource||o.instanceColor)return;
 const sources=new Map();let fitted=false;
 for(const r of runs){const design=mayFit(r.room,deck,get)?get(r.room,deck):null;if(design)fitted=true;
  const group=sources.get(design)||[];group.push(r);sources.set(design,group);}
 if(!fitted)return;
 const original=o.geometry,origMat=o.material,parent=o.parent,I=new T.Matrix4(),old=o.instanceMatrix,oldCount=o.count;
 if(!parent||oldCount!==old.count)return;
 let index=0;
 for(const [look,ranges] of [...sources].sort(([a],[b])=>a===null?-1:b===null?1:0)){
  const count=ranges.reduce((n,r)=>n+r.count,0);
  let g=original;if(look){const key=original.uuid+'|'+role+'|'+look;
   if(!cache.has(key))cache.set(key,fittedShape(original,role,look));g=cache.get(key);
  }
  const mesh=index++===0?o:new T.InstancedMesh(g,look?mat:origMat,count);
  if(mesh!==o){mesh.name=o.name;mesh.position.copy(o.position);mesh.quaternion.copy(o.quaternion);mesh.scale.copy(o.scale);mesh.layers.mask=o.layers.mask;mesh.visible=o.visible;mesh.frustumCulled=o.frustumCulled;mesh.renderOrder=o.renderOrder;mesh.castShadow=o.castShadow;mesh.receiveShadow=o.receiveShadow;parent.add(mesh);}
  mesh.geometry=g;mesh.material=look?mat:origMat;mesh.userData={...o.userData,ownerRuns:[],roomOwners:[...new Set(ranges.map(r=>r.room))]};
  if(sources.size>1){
   mesh.instanceMatrix=new T.InstancedBufferAttribute(new Float32Array(count*16),16);mesh.count=count;
   let j=0;for(const r of ranges){mesh.userData.ownerRuns.push({...r,start:j});for(let i=r.start;i<r.start+r.count;i++){I.fromArray(old.array,i*16);mesh.setMatrixAt(j++,I);}}
  }else{mesh.userData.ownerRuns=ranges;}
  mesh.boundingSphere=null;mesh.boundingBox=null;mesh.computeBoundingSphere();mesh.computeBoundingBox();
  if(look){stats.fixtureBatches++;stats.fixtures+=count;for(const r of ranges){stats.rooms.add(r.room);if(r.component?.includes('-escape-'))stats.craft.add(r.component);}}
 }
 stats.splitBatches+=sources.size-1;
}
export function createShipFixtureFinish({scene,ship,layout,finishForRoom,keelClub,colliders,canvasFactory,phone=false}){
 const stats={cabinBatches:0,cabins:new Set(),fixtureBatches:0,fixtures:0,rooms:new Set(),craft:new Set(),nativeFaces:0,stairFaces:0,stairGlassFaces:0,landingGlassFaces:0,landingGuardRuns:0,guardPosts:0,splitBatches:0,staticDraws:0,keelBenches:0,keelSteps:0,serviceRooms:[],serviceOccupied:[],signatureRooms:[],helmStations:0,expeditionCrates:0,expeditionCases:0,expeditionRacks:0};
 if(phone||!ship||!layout||!finishForRoom)return {stats,update(){}};
 const mat=fixtureMaterial(canvasFactory),cache=new Map(),cabCache=new WeakMap(),objects=[];
 ship.root.traverse(o=>{if(o.isInstancedMesh)objects.push(o);});
 const bands=ship.v2PreparedBake?.bands||new Map();addSignatureFixtures({layout,objects,bands,mat,stats});
 for(const o of objects){if(cabinName.test(o.name))cabinMesh(o,o.geometry,mat,cabCache,stats);else {const role=P4.get(o.name.slice(3));if(o.name.startsWith('P4_')&&role)fitP4(o,role,mat,finishForRoom,cache,stats);}}
 const roomDeck=new Map([...(layout.rooms||[]),...(layout.fixedRooms||[])].map(r=>[r.id,r.deck]));
 const batch=new Map(),landing=landingGuardPlan(layout);
 for(const group of bands.values())for(const mesh of [...group.children]){
  if(!mesh.isMesh||mesh.isInstancedMesh)continue;
  filterLandingGlass(mesh,landing,stats);fitStatic(mesh,group,{layout,roomDeck,get:finishForRoom,stats,mat,batch});
 }
 // The original rail cap occupies the upper edge. Replace only the named
 // sloped infill with posts on the same stair line.
 fitLandingPosts(landing,bands,batch,bath,finishForRoom,stats);
 if(stats.stairGlassFaces)addRailPosts(layout,bands,batch,finishForRoom,stats);
 for(const [group,tiles] of batch)for(const dst of tiles.values()){if(!dst.ix.length)continue;const mesh=new T.Mesh(finishBucket(dst),mat);mesh.name='Ship_fitted_native_furniture_and_stairs';mesh.userData.shipFixtureFinish=true;group.add(mesh);stats.staticDraws++;}
 addServiceFurnishings({layout,colliders,mat,bands,stats});
 if(keelClub)addKeel(keelClub,mat,stats);
 return {stats,material:mat,update(){}};
}
function bath(batch,group,x=0,z=0){let tiles=batch.get(group);if(!tiles){tiles=new Map();batch.set(group,tiles);}const key=Math.floor(x/88);let dst=tiles.get(key);if(!dst){dst=bucket();tiles.set(key,dst);}return dst;}
function fitStatic(mesh,group,{layout,roomDeck,get,stats,batch}){
 const g=mesh.geometry,rs=g.userData.preparedRanges||[],p=g.attributes.position,ix=g.index;
 if(!p||!g.attributes.normal||!rs.length||!rs.some(r=>stair.has(r.name)||fixed.has(r.name)||r.name==='V2_stair_infill'))return;
 const decisions=[],removed=[];
 for(const r of rs){
  const kind=stair.get(r.name)||fixed.get(r.name),glass=r.name==='V2_stair_infill'&&mesh.material?.transparent;
  if(!kind&&!glass){decisions.push(false);continue;}
  const id=(r.patchOwner||r.owner||r.userData?.room||'').split('|')[0];
  if(!stair.has(r.name)&&!glass&&(!roomDeck.has(id)||excluded.test(id))){decisions.push(false);continue;}
  const b=boundsFor(g,r.start*3,r.count*3),c=b.getCenter(new T.Vector3()),deck=roomDeck.get(id)??deckAt(c.y,layout);
  if(!mayFit(id,deck,get)||(/Arrival_Liner/.test(mesh.material?.name||''))){decisions.push(false);continue;}
  if(glass){stats.stairGlassFaces+=r.count;decisions.push(true);continue;}
  const wing=/^V2_(wing_stair|diagonal_stair_cap)/.test(r.name)||/^Stair_tread/.test(r.name)&&b.max.z-b.min.z<1.32&&Math.abs(c.z)>24;const look=wing?white:get(id,deck),dst=bath(batch,group,c.x,c.z);appendRange(dst,g,r.start*3,r.count*3,look,kind,b,r);
  if(stair.has(r.name))stats.stairFaces+=r.count;else{stats.nativeFaces+=r.count;stats.rooms.add(id);}
  decisions.push(true);
 }
 if(!decisions.some(Boolean))return;
 for(let k=0;k<rs.length;k++){
  const r=rs[k];if(decisions[k]){removed.push([r.start*3,(r.start+r.count)*3]);continue;}
 }
 const count=ix?.count||p.count;
 // Source ranges normally cover the entire index. Preserve unknown tail/gap
 // triangles as well, and remap only the recorded ranges through the true prefix.
 let at=0,w=0,removedSoFar=0;const data=new (ix?.array?.constructor||(p.count>65535?Uint32Array:Uint16Array))(count-removed.reduce((s,[a,b])=>s+b-a,0));
 const copy=(end)=>{if(ix)data.set(ix.array.subarray(at,end),w);else for(let j=at;j<end;j++)data[w+j-at]=j;w+=end-at;at=end;};
 for(const [lo,hi] of removed){copy(lo);at=hi;}copy(count);
 let ri=0;const remaining=rs.filter((r,i)=>!decisions[i]).map(r=>{while(ri<removed.length&&removed[ri][1]<=r.start*3){removedSoFar+=removed[ri][1]-removed[ri][0];ri++;}return {...r,start:r.start-removedSoFar/3};});
 // Prepared arrays are pooled and can span many meshes. Reuse their immutable
 // attributes without cloning the pool or modifying another owner's triangles.
 const next=new T.BufferGeometry();for(const [k,a] of Object.entries(g.attributes))next.setAttribute(k,a);next.setIndex(new T.BufferAttribute(data,1));next.userData={...g.userData,preparedRanges:remaining};next.boundingBox=g.boundingBox?.clone()||null;next.boundingSphere=g.boundingSphere?.clone()||null;mesh.geometry=next;if(!data.length)mesh.visible=false;
}
function addRailPosts(layout,bands,batch,get,stats){
 const nearest=(y)=>{const k=Math.floor((y+40.7)/4);return bands.get(k)||bands.get(String(k))||[...bands.values()].find(g=>g.userData.band<=k&&(g.userData.top??g.userData.band)>=k);};
 const add=(s,x,z,h0,h1,parts,look)=>{const y=layout.decks[s.deck-1].y;
  for(const i of [0,1,2,3,4]){const t=.025+.95*i/4,u=x-2.5+5*t,ground=y+h0+(h1-h0)*t;
   const group=nearest(ground+.56);if(!group)continue;
   const rise=Math.abs(h1-h0)/parts,low=ground-rise*.7,cap=ground+1.10;
   appendBox(bath(batch,group,u,z),[.052,cap-low,.052],[u,(cap+low)/2,z],look,'metal');stats.guardPosts++;
  }
 };
 for(const s of layout.circulation?.stairs||[]){if(s.deck===2)continue;
  const look=get('',s.deck);if(!looks.has(look))continue;
  if(s.wing!==undefined){if(s.deck>=15)continue;const f=wingFlight(s,layout.circulation.stairs);
   for(const side of [-1,1]){add(s,f.x,f.outer+side*.67,0,1.5,9,white);add(s,f.x,f.z+side*.67,4,1.5,15,white);}continue;
  }
  const limit=s.id.startsWith('forward_stairs')?20:s.id.startsWith('aft_stairs')?19:s.id==='aft-service-stair'?17:0;
  if(!limit||s.deck>=limit)continue;
  const X=s.polygon.map(p=>p[0]),Z=s.polygon.map(p=>p[1]),x=(Math.min(...X)+Math.max(...X))/2-1,z=(Math.min(...Z)+Math.max(...Z))/2;
  for(const dz of [-2.45,-.35])add(s,x,z+dz,0,2,12,look);
  for(const dz of [.35,2.45])add(s,x,z+dz,4,2,12,look);
 }
}
function addKeel(keel,mat,stats){
 const src=keel.group;if(!src)return;
 const step=new T.Color(0xd2c6b0),dst=bucket(),t=T.Vector3,cent=new t(),a=new t(),b=new t(),c=new t(),terraceStarts=[-112,-58,124],FY=-51.5,TY=-47.5;
 const paneBounds=new Map();
 for(const mesh of [...src.children]){
  const render=mesh.name==='Keel_club_finish',glass=mesh.name==='Keel_club_glass';
  if(!render&&!glass)continue;const g=mesh.geometry,p=g.attributes.position,C=g.attributes.color,ix=g.index,sz=ix?.count||p.count,keep=[];
  if(!C)continue;
  for(let i=0;i<sz;i+=3){
   const A=ix?ix.getX(i):i,B=ix?ix.getX(i+1):i+1,D=ix?ix.getX(i+2):i+2;
   if(render&&(Math.abs(C.getX(A)-step.r)>.001||Math.abs(C.getY(A)-step.g)>.001||Math.abs(C.getZ(A)-step.b)>.001)){keep.push(A,B,D);continue;}
   a.fromBufferAttribute(p,A);b.fromBufferAttribute(p,B);c.fromBufferAttribute(p,D);cent.copy(a).add(b).add(c).multiplyScalar(1/3);
   const bounds=new T.Box3().setFromPoints([a,b,c]),x=cent.x,z=cent.z;
   const X=terraceStarts.find(q=>x>=q-.001&&x<=q+9.442&&Math.abs(z)>23);
   if(glass){if(X===undefined||bounds.min.x<X-.006||bounds.max.x>X+9.446||bounds.min.y<FY-.006||bounds.max.y>TY+1.106||bounds.max.z-bounds.min.z>.11||Math.abs(bounds.min.y-FY)>.01&&Math.abs(bounds.max.y-(TY+1.1))>.01){keep.push(A,B,D);continue;}
    const id=X+'/'+Math.sign(z);if(!paneBounds.has(id))paneBounds.set(id,{X,box:bounds.clone()});else paneBounds.get(id).box.union(bounds);stats.stairGlassFaces++;continue;
   }
   const x0=x>0?141.3:-133,z0=x>0?5.3:13.5,core=Math.abs(x-x0)<4.51&&Math.abs(z-z0)<2.55;
   if(!core&&X===undefined){keep.push(A,B,D);continue;}
   const role=core?(Math.abs(x-x0)>=2.496?'landing':z<z0?'stepUp':'stepReturn'):x>=X+6.44?'landing':'stepUp';
   appendRange(dst,g,i,3,liner,role,bounds);stats.keelSteps++;
  }
  if(keep.length<sz){const q=new T.BufferGeometry();for(const [k,v] of Object.entries(g.attributes))q.setAttribute(k,v);q.setIndex(keep);q.boundingSphere=g.boundingSphere?.clone()||null;q.boundingBox=g.boundingBox?.clone()||null;mesh.geometry=q;}
 }
 // The terrace's native flat glass wall also covers the changing flight height.
 // Follow the actual removed pane's Z and the tread rise, ending at the landing.
 for(const {X,box} of paneBounds.values()){
  const z=(box.min.z+box.max.z)/2,l=23*.28;
  const beam=(x0,y0,x1,y1)=>{const dv=new t(x1-x0,y1-y0,0),q=new T.Quaternion().setFromUnitVectors(new t(1,0,0),dv.clone().normalize());appendBox(dst,[dv.length(),.065,.068],[(x0+x1)/2,(y0+y1)/2,z],liner,'metal',q);};
  for(let i=0;i<=7;i++){const x=X+l*i/7,y=FY+4*i/7;appendBox(dst,[.05,1.12,.05],[x,y+.55,z],liner);stats.guardPosts++;}
  for(const x of [X+l+1.5,X+l+2.96]){appendBox(dst,[.05,1.12,.05],[x,TY+.55,z],liner);stats.guardPosts++;}
  for(const h of [.53,1.10]){beam(X,FY+h,X+l,TY+h);beam(X+l,TY+h,X+l+3,TY+h);}
 }
 for(const o of keel.seats?.children||[]){if(o.name!=='Bench_cushion'&&o.name!=='Bench_back')continue;
  const g=o.geometry;g.computeBoundingBox();const box=g.boundingBox,w=box.getSize(new t()),at=box.getCenter(new t());
  if(w.x<1.6||w.x>1.8)continue;
  if(o.name==='Bench_cushion'){appendBox(dst,[w.x,.044,.409],[at.x,box.max.y-.014,at.z],liner,'cushion',null,.018);stats.keelBenches++;}
  else appendBox(dst,[w.x,.332,.103],[at.x,at.y,at.z],liner,'back',null,.027);
 }
 if(dst.ix.length){const o=new T.Mesh(finishBucket(dst),mat);o.name='Keel_club_fitted_stair_and_bench_finishes';src.add(o);stats.staticDraws++;}
}
