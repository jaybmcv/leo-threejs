import {linenPlates} from './ship-linen-plates.js';
import {workroomLight} from './ship-workroom-light.js';
import {stockPrints} from './ship-stock-prints.js';
import {provisionPrints} from './ship-provision-cases.js';
import {luggagePrints} from './ship-luggage-line.js';
import {servicePrints} from './ship-service-islands.js';
import {crewPrints} from './ship-ready-room.js';
import {dutyPrints} from './ship-duty-desks.js';
import {benchPrints} from './ship-bench-prints.js';
import {freightPrints} from './ship-freight-prints.js';
import {consultationPrints} from './ship-consultation-prints.js';
import {botanicalPrints} from './ship-botanical-prints.js';
import {orientPlantings,workroomPart,workroomSlots} from './ship-workroom-models.js';
import {fitEngineHall} from './ship-engine-fitting.js';
import {cabinFitting,trimCabinStitching} from './ship-cabin-fittings.js';
import {observatoryTableMaterial} from './ship-observatory-fittings.js';
import {loungePrints} from './ship-lounge-art.js';
import {marineExhibition} from './ship-marine-exhibition.js';
import {fixtureLightMap,practicalMaps,pendantMaterial} from './ship-practical-lighting.js';
import {landingGuardPlan,filterLandingGlass,fitLandingPosts} from './ship-fixture-landings.js';
import {addBowGallery} from './ship-fixture-bow-gallery.js';
import {measurePurposeAnchors,addPurposeFixtures} from './ship-fixture-purpose.js';
import {signatureFixtureSteps} from './ship-fixture-signatures.js';
import {addServiceFurnishings} from './ship-fixture-service.js';
import * as T from 'three';
import {fixtureMaterial,fixtureLooks} from './ship-fixture-atlas.js';
import {printTowerFlight,bucket,boundsFor,appendRange,appendBox,finishBucket} from './ship-fixture-geometry.js';
import {equipmentPart,equipmentRecipe,equipmentGeometry,equipmentNativeNames} from './ship-fixture-equipment.js';
import {stationSteps} from './ship-fixture-station-layout.js';
import {buildInTurns} from '../v2/yield-to-page.js';
import {fitAlcoves} from './ship-alcoves.js';
import {fitOrchard} from './ship-orchard.js';
import {fitAftExchange} from './ship-aft-exchange.js';
import {fitSystemsBay} from './ship-systems-bay.js';
import {commandRoomSteps} from './ship-command-fittings.js';
import {machineVariant,machineRoles} from './ship-service-machines.js';
import {returnVariant} from './ship-water-plant.js';
import {grandDining} from './ship-grand-dining.js';
import {library} from './ship-library-fittings.js';
import {finLounge} from './ship-fin-lounge.js';
import {studioTextiles} from './ship-studio-textiles.js';
import {fitStudies} from './ship-study-rooms.js';
import {fitMobilityBays,publicPiece} from './ship-public-fittings.js';
import {fitServicePrints} from './ship-public-prints.js';
import {fitStores} from './ship-supply-tags.js';
import {fitInspection} from './ship-inspection-plates.js';
import {fitMovement} from './ship-movement-gallery.js';
import {fitPacking} from './ship-market-print.js';
import {fitWorkshopModels} from './ship-workshop-displays.js';
import {dispatchDisplays} from './ship-dispatch-prints.js';
import {fitTerminalSigns} from './ship-terminal-marks.js';
import {fitFlightPrints} from './ship-flight-prints.js';
import {fieldPart} from './ship-flight-bay.js';
import {harvestPart} from './ship-harvest-fittings.js';
import {quietPart} from './ship-quiet-bays.js';
import {portPart} from './ship-terminal-desks.js';
import {dispatchPart} from './ship-dispatch-desks.js';
import {makerPart,fitReadingScreens} from './ship-maker-rooms.js';
import {crownSalon,salonSources} from './ship-crown-salon.js';
import {addLoungeDetails,crownSkin,crownCoffeeOriginals} from './ship-fixture-lounges.js';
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
define(stair,'stairFace','Stair_riser_return Stair_riser_up');define(stair,'landing','Stair_main_landing Stair_half_landing Aft_stair_half_landing V2_wing_stair_entry V2_wing_stair_landing V2_wing_stair_exit');
define(stair,'metal','Stair_support_stringer Transit_handrail V2_diagonal_stair_cap Aft_stair_rail');
const excluded=/^commons-\d+$|d05-aquarium-gallery|d05-shelter-8|d16-arena-1|d16-theater-5|^p6-crew-gallery$|winter|^feature:|^dressing:/;
const mayFit=(id,d,get)=>d!==2&&!excluded.test(id||'')&&looks.has(get(id,d));
const cabinName=/^Cabin_v2_(?:fit_Residential_(?:oak|navy_felt|warm_linen|graphite|ceramic|carpet)(?:_polished)?|mattress)$/;
const cabinRole=n=>/bed_cover|mattress/.test(n)?'bed':/pillow|seat|towel/.test(n)?'cushion':/headboard|chair_back/.test(n)?'back':/wardrobe_front|bed_storage_drawer/.test(n)?'case':/desk$|personal_shelf/.test(n)?'worktop':/wardrobe$|ensuite_/.test(n)?'landing':'metal';
const deckAt=(y,layout)=>Math.max(1,Math.min(20,1+Math.floor((y-layout.decks[0].y+.04)/4)));
function cabinMesh(o,g,mat,cache,stats){
 if(!cabinName.test(o.name))return;
 let next=cache.get(g);if(!next){const dst=bucket(),total=g.index?.count||g.attributes.position.count;
  const parts=g.userData.finishParts?.length?g.userData.finishParts:[{start:0,count:total,name:o.name}];
  const updated=[];
  for(const r of parts){
   if(!r.count||r.start+r.count>total)continue;
   const bounds=boundsFor(g,r.start,r.count),start=dst.ix.length;
   if(!cabinFitting(dst,r.name,bounds))appendRange(dst,g,r.start,r.count,white,cabinRole(r.name),bounds);
   updated.push({...r,start,count:dst.ix.length-start});
  }
  if(!dst.ix.length)return;next=finishBucket(dst);next.userData.finishParts=updated;cache.set(g,next);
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
function fitP4(o,role,mat,get,cache,stats,roomIndex){
 const deck=o.userData.v2Deck,runs=o.userData.ownerRuns;if(!runs?.length||o.userData.phase6ArchitectureSource||o.instanceColor)return;
 const sources=new Map();let fitted=false;
 for(const r of runs){const room=roomIndex.get(r.room),look=get(r.room,deck);let custom=looks.has(look)&&!excluded.test(r.room)&&!o.material?.map?equipmentRecipe(o.name,room,look,r.component?.includes('-escape-')):null;
  if(custom==='table'&&o.name==='P4_low_table'&&Number.isFinite(room?.y)){const pose=new T.Matrix4();o.getMatrixAt(r.start,pose);const b=(o.geometry.boundingBox||boundsFor(o.geometry,0,o.geometry.index?.count||o.geometry.attributes.position.count)).clone().applyMatrix4(pose),sy=Math.hypot(...pose.elements.slice(4,7)),gap=(b.min.y-room.y)/sy;if(gap>.12&&gap<.90)custom='lowTable/'+gap.toFixed(3);}
  if(custom?.startsWith('workroom/pair/')){
   for(let j=0;j<r.count;j++){
    const key=look+'|'+workroomSlots(custom,j);
    const list=sources.get(key)||[];
    list.push({...r,start:r.start+j,count:1});sources.set(key,list);
   }
   fitted=true;continue;
  }
  const design=custom?[look,custom].join('|'):mayFit(r.room,deck,get)&&P4.has(o.name.slice(3))?look:null;if(design)fitted=true;
  const group=sources.get(design)||[];group.push(r);sources.set(design,group);}
 if(!fitted)return;
 const original=o.geometry,origMat=o.material,parent=o.parent,I=new T.Matrix4(),old=o.instanceMatrix,oldCount=o.count;
 if(!parent||oldCount!==old.count)return;
 let index=0;
 for(const [design,ranges] of [...sources].sort(([a],[b])=>a===null?-1:b===null?1:0)){
  const [look,custom]=design?.split('|')||[],count=ranges.reduce((n,r)=>n+r.count,0);
  let g=original;if(look){const key=original.uuid+'|'+role+'|'+design;
   if(!cache.has(key))cache.set(key,custom?equipmentGeometry(custom,original.boundingBox||boundsFor(original,0,original.index?.count||original.attributes.position.count),look):fittedShape(original,role,look));g=cache.get(key);
  }
  const mesh=index++===0?o:new T.InstancedMesh(g,look?mat:origMat,count);
  if(mesh!==o){mesh.name=o.name;mesh.position.copy(o.position);mesh.quaternion.copy(o.quaternion);mesh.scale.copy(o.scale);mesh.layers.mask=o.layers.mask;mesh.visible=o.visible;mesh.frustumCulled=o.frustumCulled;mesh.renderOrder=o.renderOrder;mesh.castShadow=o.castShadow;mesh.receiveShadow=o.receiveShadow;parent.add(mesh);}
  mesh.geometry=g;mesh.material=custom?.endsWith('/pendant_shade')?pendantMaterial(mat):['overlook/table','waiting/table','reading/table'].includes(custom)?observatoryTableMaterial(mat):look?mat:origMat;mesh.userData={...o.userData,ownerRuns:[],roomOwners:[...new Set(ranges.map(r=>r.room))]};
  if(sources.size>1){
   mesh.instanceMatrix=new T.InstancedBufferAttribute(new Float32Array(count*16),16);mesh.count=count;
   let j=0;for(const r of ranges){mesh.userData.ownerRuns.push({...r,start:j});for(let i=r.start;i<r.start+r.count;i++){I.fromArray(old.array,i*16);mesh.setMatrixAt(j++,I);}}
  }else{mesh.userData.ownerRuns=ranges;}
  if(custom?.endsWith('/crop_greens'))orientPlantings(mesh,I);
  mesh.boundingSphere=null;mesh.boundingBox=null;mesh.computeBoundingSphere();mesh.computeBoundingBox();
  if(look){stats.fixtureBatches++;stats.fixtures+=count;for(const r of ranges){if(custom)recordPart(stats,r.room,custom,r.count);stats.rooms.add(r.room);if(r.component?.includes('-escape-'))stats.craft.add(r.component);}}
 }
 stats.splitBatches+=sources.size-1;
}
function recordPart(stats,id,kind,n){const tally=stats.equipment[id]||={};tally[kind]=(tally[kind]||0)+n;}
// The ship stays off-camera while its fixtures are being assembled. Give
// the early hall time between complete components, in the same order as
// the synchronous bake and the native placement checks.
export function createShipFixtureFinish(options,turn=null){
 return buildInTurns(fixtureSteps(options),turn);
}
function* fixtureSteps({scene,ship,layout,finishForRoom,keelClub,colliders,framing,canvasFactory,phone=false}){
 const stats={equipment:{},cabinBatches:0,cabins:new Set(),fixtureBatches:0,fixtures:0,rooms:new Set(),craft:new Set(),nativeFaces:0,stairFaces:0,stairGlassFaces:0,landingGlassFaces:0,landingGuardRuns:0,guardPosts:0,splitBatches:0,staticDraws:0,keelBenches:0,keelSteps:0,serviceRooms:[],serviceOccupied:[],signatureRooms:[],helmStations:0,expeditionCrates:0,expeditionCases:0,expeditionRacks:0};
 if(phone||!ship||!layout||!finishForRoom)return {stats,update(){}};
 const mat=fixtureMaterial(canvasFactory),cache=new Map(),cabCache=new WeakMap(),objects=[];
 stats.towerPans=0;
 ship.facade?.traverse(o=>{stats.towerPans+=printTowerFlight(o,mat);});
 ship.root.traverse(o=>{if(o.isInstancedMesh)objects.push(o);});
 const roomIndex=new Map([...(layout.rooms||[]),...(layout.fixedRooms||[])].map(r=>[r.id,r]));
 const bands=ship.v2PreparedBake?.bands||new Map(),purposeAnchors=measurePurposeAnchors({objects,bands});yield;
 fitEngineHall(bands,mat,stats);yield;
 yield* signatureFixtureSteps({layout,objects,bands,mat,stats});yield;
 addBowGallery({layout,objects,bands,mat,canvasFactory,stats});yield;
 addLoungeDetails({bands,mat,stats});yield;
 crownSalon({bands,mat,stats,canvasFactory});yield;
 const contacts=[],replacedParts=yield* commandRoomSteps({bands,mat,canvasFactory,stats,contacts});yield;
 fitAlcoves({bands,layout,roomIndex,mat,stats,canvasFactory,finishForRoom});yield;
 fitAftExchange({bands,mat,stats,contacts,omit:replacedParts,canvasFactory});yield;
 fitSystemsBay({bands,mat,canvasFactory,stats,contacts,omit:replacedParts});yield;
 grandDining({bands,framing,mat,stats,contacts,omit:replacedParts,canvasFactory});yield;
 library({bands,framing,mat,stats,contacts,omit:replacedParts,canvasFactory});yield;
 finLounge({bands,mat,stats,contacts,omit:replacedParts,canvasFactory});yield;
 studioTextiles({bands,stats,omit:replacedParts,canvasFactory});yield;
 fitStudies({roomIndex,bands,objects,mat,stats,canvasFactory,finishForRoom});yield;
 fitMobilityBays({roomIndex,bands,mat,stats});yield;
 fitServicePrints({roomIndex,bands,mat,stats,canvasFactory,finishForRoom});yield;
 const workroomContext={objects,bands,stats,canvasFactory};
 workroomLight(workroomContext,contacts);yield;
 for(const print of [stockPrints,provisionPrints,luggagePrints,servicePrints,crewPrints,dutyPrints,
  benchPrints,linenPlates,freightPrints,consultationPrints,botanicalPrints]){print(workroomContext);yield;}
 fitOrchard({objects,bands,roomIndex,mat,stats,canvasFactory});yield;
 fitStores({objects,bands,mat,stats,canvasFactory});yield;
 fitInspection({objects,bands,mat,stats,canvasFactory});yield;
 fitMovement({objects,bands,roomIndex,mat,stats,canvasFactory});yield;
 fitPacking({objects,bands,mat,stats,canvasFactory});yield;
 fitWorkshopModels({objects,bands,mat,stats,canvasFactory});yield;
 dispatchDisplays({objects,bands,mat,stats,canvasFactory});yield;
 fitTerminalSigns({objects,bands,stats,canvasFactory});yield;
 fitFlightPrints({roomIndex,bands,mat,stats,canvasFactory,finishForRoom,contacts});yield;
 fitReadingScreens({roomIndex,bands,mat,stats,canvasFactory,finishForRoom});yield;
 for(const o of objects){
  yield;
  if(o.name==='Cabin_v2_fit_Polish_tailored_seam')trimCabinStitching(o,cabCache);else if(cabinName.test(o.name))cabinMesh(o,o.geometry,mat,cabCache,stats);else {const role=P4.get(o.name.slice(3))||equipmentPart(o.name)||publicPiece(o.name)||makerPart(o.name)||dispatchPart(o.name)||portPart(o.name)||quietPart(o.name)||harvestPart(o.name)||fieldPart(o.name)||workroomPart(o.name);if(o.name.startsWith('P4_')&&role)fitP4(o,role,mat,finishForRoom,cache,stats,roomIndex);}}
 const roomDeck=new Map([...(layout.rooms||[]),...(layout.fixedRooms||[])].map(r=>[r.id,r.deck]));
 const batch=new Map(),nativeInstances=new Map(),landing=landingGuardPlan(layout);
 const flushBatch=()=>{for(const [group,tiles] of batch)for(const dst of tiles.values()){if(!dst.ix.length)continue;const mesh=new T.Mesh(finishBucket(dst),mat);mesh.name='Ship_fitted_native_furniture_and_stairs';mesh.userData.shipFixtureFinish=true;group.add(mesh);stats.staticDraws++;}batch.clear();};
 for(const group of bands.values()){for(const mesh of [...group.children]){
  yield;
  if(!mesh.isMesh||mesh.isInstancedMesh)continue;
  filterLandingGlass(mesh,landing,stats);fitStatic(mesh,group,{layout,roomDeck,roomIndex,get:finishForRoom,stats,mat,batch,nativeInstances,replacedParts,contacts});
 }
 flushBatch();yield;}
 if(scene){
  const light=fixtureLightMap(objects,roomIndex,contacts);
  if(light){const {map,...counts}=light;stats.practicals=counts;practicalMaps.set(scene,map);}
 }
 for(const [group,parts] of nativeInstances)for(const rec of parts.values()){yield;const o=new T.InstancedMesh(rec.geometry,mat,rec.matrices.length);o.name='Ship_native_equipment_'+rec.recipe;o.userData.shipFixtureFinish=true;rec.matrices.forEach((m,i)=>o.setMatrixAt(i,m));o.computeBoundingBox();o.computeBoundingSphere();group.add(o);stats.staticDraws++;}nativeInstances.clear();
 // The original rail cap occupies the upper edge. Replace only the named
 // sloped infill with posts on the same stair line.
 fitLandingPosts(landing,bands,batch,bath,finishForRoom,stats);yield;
 if(stats.stairGlassFaces)addRailPosts(layout,bands,batch,finishForRoom,stats);yield;
 flushBatch();yield;
 addServiceFurnishings({layout,colliders,mat,bands,stats});yield;
 loungePrints({layout,bands,finishForRoom,mat,stats});yield;
 marineExhibition({colliders,room:roomIndex.get('d05-aquarium-gallery'),bands,mat,stats,canvasFactory});yield;
 // Keel Club keeps the original club meshes, finishes and railing.
 const extraSeats=yield* stationSteps({layout,bands,colliders,mat,stats});yield;
 addPurposeFixtures({layout,bands,colliders,anchors:purposeAnchors,mat,stats});
 return {stats,material:mat,extraSeats,update(){}};
}
function bath(batch,group,x=0,z=0){let tiles=batch.get(group);if(!tiles){tiles=new Map();batch.set(group,tiles);}const key=Math.floor(x/88);let dst=tiles.get(key);if(!dst){dst=bucket();tiles.set(key,dst);}return dst;}
function fitStatic(mesh,group,{layout,roomDeck,roomIndex,get,stats,batch,nativeInstances,replacedParts,contacts}){
 const g=mesh.geometry,rs=g.userData.preparedRanges||[],p=g.attributes.position,ix=g.index;
 if(!p||!g.attributes.normal||!rs.length||!rs.some(r=>stair.has(r.name)||fixed.has(r.name)||r.name==='V2_stair_infill'||equipmentNativeNames.has(r.name)||crownSkin.has(r.name)||crownCoffeeOriginals.has(r.name)||salonSources.has(r.name)||replacedParts.has(r)))return;
 const decisions=[],removed=[];
 for(const r of rs){
  if(replacedParts.has(r)||crownCoffeeOriginals.has(r.name)||(stats.crownSalons&&salonSources.has(r.name))){decisions.push(true);continue;}
  const crown=crownSkin.get(r.name);if(crown){const b=boundsFor(g,r.start*3,r.count*3),c=b.getCenter(new T.Vector3());appendRange(bath(batch,group,c.x,c.z),g,r.start*3,r.count*3,liner,crown,b,r);decisions.push(true);recordPart(stats,'crown-lounge',r.name,1);continue;}
  const kind=stair.get(r.name)||fixed.get(r.name),glass=r.name==='V2_stair_infill'&&mesh.material?.transparent;
  if(!kind&&!glass&&!equipmentNativeNames.has(r.name)){decisions.push(false);continue;}
  const id=String(r.patchOwner||r.owner||r.userData?.room||'').split('|')[0];
  if(!stair.has(r.name)&&!glass&&(!roomDeck.has(id)||excluded.test(id))){decisions.push(false);continue;}
  const b=boundsFor(g,r.start*3,r.count*3),c=b.getCenter(new T.Vector3()),deck=roomDeck.get(id)??deckAt(c.y,layout);
  const lookHere=get(id,deck),custom=looks.has(lookHere)&&!mesh.material?.map&&equipmentRecipe(r.name,roomIndex.get(id),lookHere,false,c);
  if(custom==='makers/replaced'){decisions.push(true);continue;}
  if(r.name==='Refined_vessel_instruments'&&/^d04-water-/.test(id)&&looks.has(lookHere)){decisions.push(true);continue;}
  if(custom==='tank'||custom==='filter')contacts.push([deck,c.x,c.z,custom==='tank'?3.9:1.21,.96]);
  if(['exchanger','reclaimer','switchgear','sorting'].includes(custom)){
   const radius=(b.max.z-b.min.z)*.64,step=(b.max.x-b.min.x)/3;
   for(let i=-1;i<=1;i++)contacts.push([deck,c.x+i*step,c.z,radius,.58]);
  }
  if(custom==='manifold'){
   const v=returnVariant(c);
   contacts.push([deck,c.x,c.z+[2.78,-2.78,-1.60][v],.65,.94]);
  }
  if((!custom&&(!mayFit(id,deck,get)||!kind&&!glass))||(/Arrival_Liner/.test(mesh.material?.name||''))){decisions.push(false);continue;}
  if(glass){stats.stairGlassFaces+=r.count;decisions.push(true);continue;}
  const wing=/^V2_(wing_stair|diagonal_stair_cap)/.test(r.name)||/^Stair_tread/.test(r.name)&&b.max.z-b.min.z<1.32&&Math.abs(c.z)>24;const look=wing?white:get(id,deck),dst=bath(batch,group,c.x,c.z);if(custom){const size=b.getSize(new T.Vector3()),v=machineRoles.has(custom)?machineVariant(custom,c):custom==='manifold'?returnVariant(c):custom==='crate/freight'?Math.abs(Math.round(c.x*3+c.z))%3:0;const turn=/^(ward\/(curtain|wall|counter|files)|conveyor|container|pegboard|rackback|table|screen|back|benchSeat|flightScreen|missionWall|touch)/.test(custom)&&size.z>size.x; if(Math.min(size.x,size.y,size.z)<.001){decisions.push(false);continue;}
    // The hundreds of cartons on a pharmacy shelf share one native-size shape.
    // Keep their instance matrices instead of duplicating every vertex into a global surface.
    if(turn){const k=size.x;size.x=size.z;size.z=k;}const key=[custom,lookHere,v,...size.toArray().map(n=>n.toFixed(3))].join('|'),sets=nativeInstances.get(group)||new Map();nativeInstances.set(group,sets);
    const share=sets.get(key)||{geometry:equipmentGeometry(custom,new T.Box3(size.clone().multiplyScalar(-.5),size.clone().multiplyScalar(.5)),lookHere,v),recipe:custom,matrices:[]};sets.set(key,share);
    share.matrices.push(new T.Matrix4().makeRotationY(turn?Math.PI/2:0).setPosition(c));recordPart(stats,id,custom,1);}else appendRange(dst,g,r.start*3,r.count*3,look,kind,b,r);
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
   appendBox(bath(batch,group,u,z),[.052,cap-low,.052],[u,(cap+low)/2,z],look,'railStock');stats.guardPosts++;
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
