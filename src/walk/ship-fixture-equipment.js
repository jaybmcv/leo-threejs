import {workroomRecipe,workroomModel} from './ship-workroom-models.js';
import {storeModel,storeRecipe} from './ship-supply-fixtures.js';
import {inspectionRecipe,inspectionModel} from './ship-inspection-desks.js';
import {fieldRecipe,fieldModel} from './ship-flight-bay.js';
import {harvestRecipe,harvestModel} from './ship-harvest-fittings.js';
import {quietRecipe,quietModel,quietNames} from './ship-quiet-bays.js';
import {portRecipe,portModel} from './ship-terminal-desks.js';
import {dispatchRecipe,dispatchModel} from './ship-dispatch-desks.js';
import {alcoveRecipe,alcoveModel} from './ship-alcove-chairs.js';
import {orchardRecipe,orchardModel} from './ship-orchard.js';
import {movementRecipe,movementModel} from './ship-movement-study.js';
import {packingRecipe,packingModel} from './ship-market-cases.js';
import {benchRecipe,benchModel} from './ship-service-benches.js';
import {makerRecipe,makerModel,makerNames} from './ship-maker-rooms.js';
import {publicRecipe,publicModel} from './ship-public-fittings.js';
import * as T from 'three';
import {forumUpholstery} from './ship-forum-fittings.js';
import {studyRecipe,studyModel} from './ship-study-rooms.js';
import {machineParts,machineRoles,fitMachine,airHousing} from './ship-service-machines.js';
import {waterPlant} from './ship-water-plant.js';
import {driveFitting,driveParts} from './ship-drive-fittings.js';
import {clinicParts,clinicFitting} from './ship-treatment-fittings.js';
import {wardParts,wardFitting} from './ship-ward-fittings.js';
import {overlookFitting} from './ship-observatory-fittings.js';
import {deskFittings,fitFreight} from './ship-cargo-fittings.js';
import {diningType,diningFitting} from './ship-dining-fittings.js';
import {bucket,appendBox,appendRange,finishBucket} from './ship-fixture-geometry.js';

const dimensions=new T.Vector3(),mid=new T.Vector3(),translation=new T.Matrix4(),q=new T.Quaternion(),unit=new T.Vector3(1,1,1);
const P4={crop_greens:'planting',crop_tray:'seedTray',stage_pad:'stage',rack_shelf:'seedShelf',rack_post:'seedPost',cargo_container:'freight',container_rib:'freight',container_hazard:'freight',cabinet_screen:'cabinetScreen',book_spine:'book',pallet:'pallet',supply_crate:'crate',seat_pedestal:'pedestal',seat_cushion:'seat',seat_back:'back',table_pedestal:'tableBase',desk_top:'desk',console_screen:'screen',workbench:'bench',tool_panel:'pegboard',cold_cabinet:'cold',folded_towel:'towel',table_top:'table',low_table:'table',community_table:'table',desk_cabinet:'drawers',e_lectern:'lectern',steriliser:'sterile',rack_back:'rackback',music_stand:'music',exhibit:'sculpture',display_plinth:'plinth'};
const native={...machineParts,Raised_display:'flightScreen',Mission_display_wall:'missionWall',Touchscreen:'touch',Supply_crate:'crate',Secured_cargo_container:'container',Pallet_deck:'pallet',Tool_board:'pegboard',Tray_conveyor:'conveyor',Scanner_upright:'scanner',Patient_bed_base:'bedbase',Bedside_cabinet:'drawers',Instrument_cart:'cart',Water_treatment_vessel:'tank',Filter_vessel:'filter',Insulated_storage:'cold',Cooking_pot:'pan',Cooking_surface:'hob',Patient_monitor:'screen',Shared_table:'table',Meeting_table:'table',Coffee_table:'table',Cafe_table:'table',Passenger_bench:'benchSeat',Passenger_bench_back:'back',Crew_lounge_table:'table',Desk_support:'drawers',Suit_locker:'locker',Signal_rack:'electronics',Flight_computer_rack:'electronics',Command_records:'record',Equipment_dispatch_case:'crate'};
export const equipmentPart=n=>clinicParts[n]?'clinic':airHousing.test(n)?'airBank':n.startsWith('P4_')?P4[n.slice(3)]||(['P4_counter_body','P4_counter_top','P4_pendant_shade'].includes(n)?'foodAccessory':null):native[n];
export const equipmentNativeNames=new Set([...quietNames,...makerNames,...Object.values(driveParts).flatMap(Object.keys),...Object.keys(native),...Object.keys(wardParts),'Tank_manifold','Refined_vessel_instruments','Treadmill']);
const chart=r=>/clinical|clinic|medical|surg|rehab|therapy|care|pharmacy|patient/i.test(r.name)?'monitor':/navigation|orbital|captain|observation|garden interpret/i.test(r.name)?'nav':/inventory|stores|briefing|orientation|crew check|plan|training|assistance|screening|control|records/i.test(r.name)?'schedule':'spectrum';
export function equipmentRecipe(name,r,look,craft=false,center){
 if(!r||craft||/lifeboats|^commons-\d+$|shelter-8|aquarium-gallery|d16-arena-1|d16-theater-5/.test(r.id))return;
 if(/Preserve/.test(look||''))return;
 const piece=workroomRecipe(r.id,name);if(piece)return 'workroom/'+piece;
 const store=storeRecipe(r.id,name);if(store)return 'stores/'+store;
 const inspection=inspectionRecipe(r.id,name);if(inspection)return 'inspection/'+inspection;
 const field=fieldRecipe(r.id,name,center);if(field)return 'field/'+field;
 const harvest=harvestRecipe(r.id,name,center);if(harvest)return 'harvest/'+harvest;
 const quiet=quietRecipe(r.id,name,center);if(quiet)return 'quiet/'+quiet;
 const port=portRecipe(r.id,name,center);if(port)return 'port/'+port;
 const dispatch=dispatchRecipe(r.id,name,center);if(dispatch)return 'dispatch/'+dispatch;
 const alcove=alcoveRecipe(r.id,name);if(alcove)return 'alcove/'+alcove;
 const orchard=orchardRecipe(r.id,name);if(orchard)return 'fruitStudy/'+orchard;
 const pose=movementRecipe(r.id,name);if(pose)return 'movement/'+pose;
 const pack=packingRecipe(r.id,name);if(pack)return 'packing/'+pack;
 const repair=benchRecipe(r.id,name);if(repair)return 'serviceBay/'+repair;
 const maker=makerRecipe(r.id,name,center);if(maker)return 'makers/'+maker;
 const fitting=publicRecipe(r.id,name);
 if(fitting)return 'public/'+fitting;
 const study=studyRecipe(r.id,name);if(study)return study;
 if(['P4_crop_greens','P4_crop_tray','P4_stage_pad','P4_rack_post','P4_rack_shelf'].includes(name))return;
 if(driveParts[r.id]?.[name])return 'drive/'+driveParts[r.id][name];
 if(name==='Treadmill'&&r.id==='d16-gym-3')return 'treadmill';
 if(name==='Tank_manifold'&&/^d04-water-/.test(r.id))return 'manifold';
 if(r.deck===5&&clinicParts[name]){
  const part=clinicParts[name];
  if(r.id==='d05-new-3'&&part==='pad')return 'clinic/chair';
  if(r.id==='d05-new-3'&&part==='pillow')return 'clinic/headrest';
  return 'clinic/'+part;
 }
 if(r.id==='d01-new-5'){
  if(name==='P4_cargo_container')return 'freight/body';
  if(name==='P4_container_rib')return 'freight/keeper';
  if(name==='P4_container_hazard')return 'freight/stripe';
  if(name==='P4_desk_top')return 'desk/office';
 }
 if(/^d05-(ward|isolation)-/.test(r.id)&&wardParts[name])return 'ward/'+wardParts[name];
 const menu=diningType(r);
 if(menu&&name.startsWith('P4_')){
  const part=name.slice(3);
  if(['table_top','table_pedestal','counter_body','counter_top','pendant_shade'].includes(part))return menu+'/'+part;
  if(['seat','back','pedestal'].includes(equipmentPart(name)))return 'dining/'+equipmentPart(name);
 }
 const group=r.launchD?.kind;
 if(['overlook','waiting','reading'].includes(group)){
  if(name==='P4_book_spine')return group+'/book';
  if(name==='P4_low_table')return group+'/table';
  if(['seat','back','pedestal'].includes(equipmentPart(name)))return group+'/'+equipmentPart(name);
 }
 const role=equipmentPart(name);if(!role||role==='book'||role==='foodAccessory')return;
 if(r.id==='d16-voyage-forum-bow'&&['seat','back','pedestal'].includes(role))return 'forum/'+role;
 // Painted and interactive screens belong to their original display owner. Only
 // the generic console and patient-monitor placeholder are candidates here.
 if(role==='cabinetScreen')return /laundry|linen processing|linen sorting/i.test(r.name)?'porthole':null;
 if(['flightScreen','missionWall','touch'].includes(role)){if(r.deck!==20||r.id==='d20-bridge-9')return;return role+'/'+(/brief|planning/.test(r.id)?'nav':/data|communication/.test(r.id)?'spectrum':'schedule');}
 if(role==='table'&&name==='Meeting_table'&&r.id==='d20-briefing-5')return 'briefingTable';
 if(role==='screen')return r.id==='d16-launch-d-06'?'galleryLabel':role+'/'+chart(r);
 if(role==='crate')return 'crate/'+(r.deck===5?'medical':/cold|refrigerat/i.test(r.name)?'cold':/dry provision|returnable|packing|food |produce|parcel|galley|bakery/i.test(r.name)?'carton':/pallet|consolidation|container|cargo sort/i.test(r.name)?'freight':'equipment');
 if(role==='cold')return /laundry|linen processing|linen sorting/i.test(r.name)?'washer':/medical|care supplies/i.test(r.name)?'medstore':'cold';
 if(role==='desk')return 'desk/'+(/laboratory|quality|research|crop-training/i.test(r.name)?'lab':/tools|mechanical|electrical|calibration|mobility|repair/i.test(r.name)?'instruments':/consultation|therapy|clinic|care-team/i.test(r.name)?'consult':/office|inventory|brief|assistance|check|planning|orientation|dispatch|control|training|learning|study|reading|project|support/i.test(r.name)?'office':'plain');
 if(role==='bench')return 'bench/'+(/mobility|clinic|medical/i.test(r.name)?'medical':'work');
 if(role==='seat'||role==='back'||role==='benchSeat')return role+'/'+(look==='Ocean Liner'?(r.deck===2?'ocean':'clay'):look==='Observatory'?'ocean':r.deck===5?'sage':look==='Flight Test'?'coalCloth':'ocean');
 return role;
}

const cache=new Map();
function model(recipe,[w,h,d],look,variant){
 const key=[recipe,w.toFixed(3),h.toFixed(3),d.toFixed(3),look,variant].join('|');if(cache.has(key))return cache.get(key);
 if(recipe.startsWith('study/')){const g=studyModel(recipe.slice(6),look);cache.set(key,g);return g;}
 if(recipe.startsWith('workroom/')){const g=workroomModel(recipe.slice(9),[w,h,d],look);cache.set(key,g);return g;}
 if(recipe.startsWith('stores/')){const g=storeModel(recipe.slice(7),[w,h,d],look);cache.set(key,g);return g;}
 if(recipe.startsWith('inspection/')){const g=inspectionModel(recipe.slice(11),[w,h,d],look);cache.set(key,g);return g;}
 if(recipe.startsWith('field/')){const g=fieldModel(recipe.slice(6),[w,h,d],look);cache.set(key,g);return g;}
 if(recipe.startsWith('harvest/')){const g=harvestModel(recipe.slice(8),[w,h,d],look);cache.set(key,g);return g;}
 if(recipe.startsWith('quiet/')){const g=quietModel(recipe.slice(6),[w,h,d],look);cache.set(key,g);return g;}
 if(recipe.startsWith('port/')){const g=portModel(recipe.slice(5),[w,h,d],look);cache.set(key,g);return g;}
 if(recipe.startsWith('dispatch/')){const g=dispatchModel(recipe.slice(9),[w,h,d],look);cache.set(key,g);return g;}
 if(recipe.startsWith('alcove/')){const g=alcoveModel(recipe.slice(7),[w,h,d],look);cache.set(key,g);return g;}
 if(recipe.startsWith('fruitStudy/')){const g=orchardModel(recipe.slice(11),[w,h,d],look);cache.set(key,g);return g;}
 if(recipe.startsWith('movement/')){const g=movementModel(recipe.slice(9),[w,h,d],look);cache.set(key,g);return g;}
 if(recipe.startsWith('packing/')){const g=packingModel(recipe.slice(8),[w,h,d],look);cache.set(key,g);return g;}
 if(recipe.startsWith('serviceBay/')){const g=benchModel(recipe.slice(11),look);cache.set(key,g);return g;}
 if(recipe.startsWith('makers/')){const g=makerModel(recipe.slice(7),[w,h,d],look);cache.set(key,g);return g;}
 if(recipe.startsWith('public/')){const g=publicModel(recipe.slice(7),[w,h,d],look);cache.set(key,g);return g;}
 const [kind,sub]=recipe.split('/'),dst=bucket(),at=(x,y,z)=>[x*w,(y-.5)*h,z*d];
 const box=(x,y,z,a,b,c,skin='graphite',radius=0,rot=null)=>{const size=[a*w,b*h,c*d];appendBox(dst,size,at(x,y,z),look,skin,rot,Math.min(radius,Math.min(...size)*.3));};
 const ob=(g,point,skin,scale=[1,1,1],rot=q)=>{g.computeBoundingBox();appendRange(dst,g,0,g.index?.count||g.attributes.position.count,look,skin,g.boundingBox,null,new T.Matrix4().compose(new T.Vector3(...point),rot,new T.Vector3(...scale)));g.dispose();};
 const cyl=(x,y,z,a,b,ht,skin,side=false,n=16)=>{const g=new T.CylinderGeometry(.5,.5,1,n);if(side)g.rotateX(Math.PI/2);ob(g,at(x,y,z),skin,side?[w*a,h*b,d*ht]:[w*a,h*ht,d*b]);};
 const ring=(x,y,z,a,b,th,skin,flat=false)=>{const g=new T.TorusGeometry(.45,.05,5,20);if(flat)g.rotateX(-Math.PI/2);ob(g,at(x,y,z),skin,flat?[w*a,h*th*10,d*b]:[w*a,h*b,d*th*10]);};
 const face=(x,y,z,a,b,tex)=>{const g=new T.PlaneGeometry(w*a,h*b);if(z<0)g.rotateY(Math.PI);ob(g,at(x,y,z),tex);};
 const bar=(A,B,r,skin)=>{const from=new T.Vector3(...at(...A)),to=new T.Vector3(...at(...B)),axis=to.clone().sub(from),len=axis.length();if(len<.001)return;appendBox(dst,[r,len,r],from.lerp(to,.5).toArray(),look,skin,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()));};
 const accent=['petrol','cobalt','ochre'][variant%3],textile=sub||'sage',trim=look==='Ocean Liner'?'brass':'aluminium';
 if(machineRoles.has(kind))fitMachine(dst,kind,look,w,h,d,variant);
 else if(kind==='drive')driveFitting(dst,sub,look);
 else if(kind==='treadmill'){
  // Keep the prepared running belt, upper grips and instrument readout.
  // The front cowl also seats the two posts above the original base.
  box(0,.34,0,.954,.48,.953,'graphite',.042);
  box(0,.75,.001,.818,.50,.809,'softblack',.042);
  box(0,.774,-.435,.973,.762,.13,'petrol',.048);
  box(0,.876,-.498,.53,.271,.012,'perforated',.007);
  box(0,.918,-.449,.709,.506,.069,'graphite',.017);
  for(const s of [-1,1]){
   box(s*.444,.63,.029,.11,.738,.92,'enamel',.027);
   box(s*.443,.984,.014,.061,.08,.811,'coalCloth',.008);
   box(s*.499,.611,.012,.005,.104,.789,'brass');
   box(s*.3846,1.153,-.3846,.125,.39,.077,'stainless',.02);
   for(const z of [-.411,.41])box(s*.41,.097,z,.145,.196,.091,'softblack',.012);
   for(let i=0;i<4;i++)box(s*.444,1.03,.311+i*.022,.056,.028,.008,'ochre');
  }
 }
 else if(kind==='clinic')clinicFitting(dst,sub,look,h,d);
 else if(kind==='forum')forumUpholstery(dst,sub,[w,h,d]);
 else if(kind==='freight')fitFreight(dst,sub,look);
 else if(['overlook','waiting','reading','dining'].includes(kind))overlookFitting(dst,sub,look,kind);
 else if(['terrace','brasserie','orchard','coffee','foodcourt'].includes(kind))diningFitting(dst,kind,sub,look,w,h,d);
 else if(kind==='ward')wardFitting(dst,sub,look,[w,h,d],{box,face,cyl});
 else if(kind==='pallet'){
  for(const x of [-.40,0,.40]){box(x,.11,0,.17,.22,.99,'oak');for(const z of [-.37,0,.37])box(x,.49,z,.18,.55,.18,'oak');}
  for(let j=0;j<7;j++)box(0,.86,-.428+j*.1427,.998,.28,.116,'oak');
 }else if(kind==='container'){
  box(0,.52,0,.975,.91,.95,accent,.034);
  for(const s of [-1,1]){for(const x of [-.479,.479])box(x,.5,s*.475,.039,.97,.049,'aluminium');box(0,.95,s*.484,.996,.095,.031,'graphite');box(0,.07,s*.484,.996,.086,.031,'graphite');
   for(let j=0;j<13;j++)box(-.432+j*.072,.51,s*.481,.023,.78,.02,accent);
   // Paired door keepers span the short end of the container.
   for(const z of [-.25,.25])box(s*.493,.50,z,.012,.75,.016,'stainless');}
  face(.31,.66,-.498,.16,.24,'manifest');face(-.31,.66,.498,.16,.24,'manifest');
 }else if(kind==='crate'){
  if(sub==='medical'){ // Each shelf position becomes separate pharmacy cartons.
   for(const x of [-.255,.255]){box(x,.50,0,.485,.96,.98,'enamel',.014);for(const z of [-.492,.492]){face(x,.51,z,.40,.66,'medical');}}
  }else if(sub==='carton'||sub==='cold'){
   box(0,.49,0,.984,.975,.982,sub==='cold'?'enamel':'carton',.008);box(0,.987,0,.12,.018,.98,sub==='cold'?'cobalt':'tape');for(const z of [-.493,.493]){box(0,.68,z,.12,.60,.009,sub==='cold'?'cobalt':'tape');face(.238,.48,z*1.009,.34,.41,sub==='cold'?'cold':'manifest');}
  }else{
   const color=sub==='freight'?accent:'petrol';box(0,.46,0,.96,.86,.95,color,.028);box(0,.915,0,.98,.16,.98,'graphite',.017);
   for(const x of [-.37,.37]){box(x,.985,0,.064,.03,.984,'aluminium');for(const z of [-.478,.478]){box(x,.48,z,.065,.87,.04,'aluminium');box(x,.80,z*1.019,.11,.12,.03,'graphite');}}
   for(const z of [-.48,.48]){face(.07,.52,z,.34,.37,'manifest');box(-.19,.77,z,.21,.07,.026,'graphite');}
  }
 }else if(kind==='porthole'){
  cyl(0,.5,0,.925,.925,.67,'blackglass',true,24);ring(0,.50,-.365,.989,.989,.26,'stainless');ring(0,.50,-.410,.78,.78,.115,'softblack');cyl(0,.50,-.42,.64,.64,.038,'blackglass',true,24);
 }else if(kind==='washer'||kind==='cold'||kind==='medstore'||kind==='locker'||kind==='sterile'){
  box(0,.04,0,.97,.08,.92,'graphite');box(0,.54,.01,.995,.92,.96,'enamel',.03);
  const count=kind==='washer'?2:Math.max(1,Math.min(4,Math.round(w/.95)));
  for(let j=0;j<count;j++){const x=(j+.5)/count-.5;
   box(x,.52,-.478,.95/count,.85,.038,kind==='locker'?'perforated':'aluminium',.012);
   if(kind==='washer'){cyl(x,.47,-.49,.71/count,.57,.031,'blackglass',true,24);ring(x,.47,-.502,.85/count,.70,.024,'stainless');face(x-.09,.87,-.503,.23/count,.10,'spectrum');}
   else{box(x,.51,-.49,.87/count,.75,.021,kind==='medstore'?'enamel':kind==='sterile'?'blackglass':'graphite',.012);box(x,.50,-.502,.77/count,.68,.023,kind==='locker'?'perforated':'enamel',.012);box(x+.27/count,.53,-.521,.045/count,.19,.045,'aluminium');face(x,.76,-.516,.44/count,.12,kind==='medstore'?'medical':kind==='locker'?'manifest':'cold');}
  }
 }else if(kind==='seat'||kind==='benchSeat'){
  const count=kind==='benchSeat'?Math.max(2,Math.round(w/.67)):1;
  for(let j=0;j<count;j++){const x=(j+.5)/count-.5;box(x,.22,0,.985/count,.40,.96,'graphite',.025);box(x,.43,0,.982/count,.18,.98,trim,.014);box(x,.68,0,.986/count,.64,.995,textile,.038);}
 }else if(kind==='back'){
  const count=Math.max(1,Math.round(w/.74));for(let j=0;j<count;j++){const x=(j+.5)/count-.5;box(x,.50,0,.976/count,.995,.90,'graphite',.023);box(x,.50,0,.91/count,.91,.985,textile,.026);for(const y of [.31,.65])for(const z of [-.494,.494])box(x,y,z,.81/count,.016,.010,'softblack');}
 }else if(kind==='pedestal'||kind==='tableBase'){
  cyl(0,.07,0,.98,.98,.14,'graphite',false,16);cyl(0,.155,0,.82,.82,.05,trim);cyl(0,.56,0,.40,.40,.78,'aluminium');cyl(0,.92,0,.78,.78,.16,'graphite');
  }else if(kind==='flightScreen'||kind==='missionWall'){
  box(0,.5,0,.998,.997,.83,'graphite',.009);for(const z of [-.43,.43]){if(kind==='missionWall'){for(let j=0;j<4;j++)face(-.37+j*.247,.50,z,.229,.86,['nav','schedule','spectrum','monitor'][j]);}else face(0,.53,z,.94,.83,sub);}
 }else if(kind==='touch'){box(0,.41,0,1,.82,1,'graphite',.006);box(0,.85,0,.95,.15,.90,sub,.005);}
 else if(kind==='galleryLabel'){
  box(0,.50,0,.998,.985,.84,'brass');
 }
 else if(kind==='screen'){
  box(0,.5,0,.995,.99,.83,'graphite',.014);for(const z of [-.431,.431]){face(0,.53,z,.916,.79,sub);box(.36,.074,z,.075,.018,.035,'amber');}
 }else if(kind==='briefingTable'){
  // A racetrack-shaped conference top, power/data strip down the middle, and
  // paired planning slates leave the occupied seat edges clear for armrests.
  const slab=(width,depth,th,y,skin)=>{const a=width/2,b=depth/2,R=Math.min(b*.96,a),shape=new T.Shape();shape.moveTo(-a+R,-b);shape.lineTo(a-R,-b);shape.quadraticCurveTo(a,-b,a,-b+R);shape.lineTo(a,b-R);shape.quadraticCurveTo(a,b,a-R,b);shape.lineTo(-a+R,b);shape.quadraticCurveTo(-a,b,-a,b-R);shape.lineTo(-a,-b+R);shape.quadraticCurveTo(-a,-b,-a+R,-b);const g=new T.ExtrudeGeometry(shape,{depth:th,bevelEnabled:false,curveSegments:8});g.rotateX(-Math.PI/2);ob(g,[0,y,0],skin);};
  slab(w*.985,d*.965,h*.45,-h*.5,'graphite');slab(w*.996,d*.991,h*.18,-h*.06,'brass');slab(w,d,h*.39,h*.11,'oak');
  box(0,1,0,.81,.09,.098,'graphite',.004);for(const x of [-.34,-.12,.12,.34]){box(x,1.08,0,.024,.12,.074,'aluminium',.004);box(x,1.16,0,.016,.03,.034,'blackglass');}
  for(let j=0;j<4;j++){const x=-.30+j*.20,z=(j%2?1:-1)*.23;box(x,1.13,z,.030,.24,.19,'graphite',.005);box(x,1.27,z,.028,.045,.17,j%2?'schedule':'nav',.003);}
 }else if(kind==='table'||kind==='desk'||kind==='lowTable'){
  const top=look==='Ocean Liner'?'oak':look==='Flight Test'?'graphite':'enamel';
  box(0,.24,0,.986,.46,.976,'graphite',.012);box(0,.52,0,.995,.13,.995,trim,.007);box(0,.765,0,.998,.47,.998,top,.019);
  if(kind==='lowTable'){
   const drop=Number(sub),y=-h/2,base=y-drop;
   // Both solid splayed standards, their stretcher and foot plates are in the
   // tabletop's own draw. Furniture visibility cannot discard just its legs.
   for(const s of[-1,1]){const x=s*w*.30;appendBox(dst,[w*.19,.035,d*.76],[x,base+.019,0],look,'graphite',null,.006);
    const Q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),s*.13);
    appendBox(dst,[Math.min(.115,w*.13),drop-.008,Math.min(d*.40,.32)],[x,y-drop*.5,0],look,'oak',Q,.009);
    appendBox(dst,[w*.24,.034,d*.66],[x,y-.015,0],look,'brass',null,.005);}
   appendBox(dst,[w*.64,.056,Math.min(.080,d*.12)],[0,base+drop*.31,0],look,'graphite',null,.006);
  }
  if(kind==='desk'&&Math.abs(w-2.4)<.001&&Math.abs(h-.09)<.001&&Math.abs(d-.85)<.001)deskFittings(dst,look);
  if(kind==='desk'&&sub!=='plain'&&w>=1.3&&d>.59){
   // Instruments stand on the occupied desk and leave its outer footprint intact.
   const p=(x,y,z,a,b,c,s,rad=.007)=>appendBox(dst,[a,b,c],[x*w,h/2+y,z*d],look,s,null,rad);
   p(0,.021,-.18,Math.min(.58,w*.28),.04,Math.min(.19,d*.26),'perforated');p(.208,.018,-.17,.09,.035,.12,'graphite');
   if(sub==='lab'){p(-.32,.06,.04,.32,.11,.26,'enamel');p(-.32,.24,.08,.048,.37,.052,'stainless');p(-.32,.406,.03,.080,.09,.17,'graphite');p(-.32,.34,-.015,.055,.09,.055,'stainless');p(-.32,.16,-.01,.21,.022,.12,'blackglass');}
   if(sub==='instruments'){p(-.34,.15,.05,.32,.29,.21,'cobalt');p(-.34,.18,-.07,.25,.15,.018,'spectrum');p(-.34,.045,-.08,.25,.04,.025,'amber');}
   if(sub==='consult'){p(-.33,.057,.04,.29,.11,.21,'enamel');p(-.33,.11,.04,.22,.014,.16,'medical');}
   if(sub==='office'){p(-.34,.018,.08,.25,.025,.30,'paper');p(-.34,.034,.08,.22,.009,.28,'schedule');}
  }
 }else if(kind==='electronics'){
  box(0,.46,0,.995,.92,.96,'graphite',.022);for(const side of [-1,1]){
   for(const x of [-.468,.468])box(x,.50,side*.485,.034,.96,.016,'aluminium');
   for(let i=0;i<12;i++){const y=.075+i*.077;box(0,y,side*.485,.882,.064,.024,i%4===0?'blackglass':'perforated',.005);for(const x of [-.396,.396])box(x,y,side*.501,.030,.043,.028,'stainless');for(let j=0;j<3;j++)box(.29-j*.046,y,side*.500,.017,.012,.012,i%4===0?'amber':'sage');}
   face(-.12,.825,side*.503,.33,.072,'spectrum');
  }
 }else if(kind==='drawers'||kind==='bench'||kind==='record'){
  const n=Math.max(1,Math.min(5,Math.round(w/.8)));box(0,.07,0,.94,.14,.9,'graphite');box(0,.55,0,.99,.89,.95,kind==='electronics'?'graphite':'aluminium',.018);
  for(let j=0;j<n;j++)for(const side of [-1,1]){let x=(j+.5)/n-.5;for(let k=0;k<3;k++){box(x,.29+k*.25,side*.486,.91/n,.217,.029,kind==='electronics'?'perforated':kind==='record'?'oak':sub==='medical'?'enamel':look==='Flight Test'?'cobalt':'enamel',.008);box(x,.34+k*.25,side*.504,.48/n,.026,.02,kind==='electronics'?'amber':'graphite');}}
 }else if(kind==='conveyor'){box(0,.45,0,.985,.77,.90,'graphite',.035);for(const z of [-.47,.47])box(0,.86,z,1,.22,.06,'aluminium');for(let i=0;i<30;i++)box(-.483+i*.0333,.89,0,.026,.11,.87,'stainless');for(const x of [-.41,.41])box(x,.10,0,.09,.20,.79,'graphite');}
 else if(kind==='scanner'){box(0,.50,0,.98,1,.98,'enamel',.043);for(const z of [-.49,.49]){box(0,.49,z,.78,.72,.034,'graphite');for(let j=0;j<4;j++)box(0,.32+j*.105,z*1.025,.40,.044,.018,j===3?'amber':'petrol');}}
 else if(kind==='pegboard'||kind==='rackback'){box(0,.5,0,1,.99,.79,'perforated');for(const x of [-.49,.49])box(x,.50,0,.018,1,1,'aluminium');for(const y of [.03,.97])box(0,y,0,.98,.047,.99,'aluminium');
  if(kind==='pegboard')for(const s of [-1,1])for(let j=0;j<7;j++){const x=-.39+j*.129;box(x,.43,s*.49,.018,.36,.26,j%2?'stainless':'amber');box(x,.61,s*.49,.046,.112,.30,'stainless',.006);}
 }else if(kind==='bedbase'){
  box(0,.278,0,.76,.245,.77,'graphite',.021);
  box(0,.52,0,.42,.48,.52,'aluminium',.02);
  box(0,.85,0,.995,.30,.985,'enamel',.036);
  // The original bed base starts 90 mm above the floor. Set each
  // caster on that floor and keep the axle horizontal.
  for(const x of [-.368,.368])for(const z of [-.375,.375]){
   box(x,.102,z,.087,.31,.07,'aluminium',.01);
   for(const [r,th,k] of [[.081,.052,'graphite'],[.048,.058,'aluminium']]){
    const wheel=new T.CylinderGeometry(r,r,th,12);wheel.rotateZ(Math.PI/2);
    ob(wheel,at(x,-.009/h,z),k);
   }
  }
 }else if(kind==='cart'){
  box(0,.19,0,.77,.29,.82,'graphite',.021);box(0,.51,0,.40,.48,.55,'aluminium',.02);box(0,.85,0,.995,.30,.985,'enamel',.036);for(const x of [-.41,.41])for(const z of [-.39,.39])cyl(x,.15,z,.16,.17,.27,'softblack');
 }else if(kind==='tank'||kind==='filter'||kind==='manifold'){
  waterPlant(dst,kind,look,h,variant);
 }else if(kind==='pan'){cyl(0,.48,0,.92,.92,.86,'stainless');cyl(0,.92,0,.99,.99,.10,'graphite');cyl(0,.965,0,.9,.90,.045,'aluminium');cyl(0,.994,0,.24,.24,.036,'graphite');}
 else if(kind==='hob'){box(0,.37,0,1,.74,1,'stainless',.012);box(0,.82,0,.97,.20,.94,'blackglass');for(const x of [-.25,.25])ring(x,.934,0,.30,.66,.01,'aluminium',true);}
 else if(kind==='towel'){for(let i=0;i<3;i++)box(i===1?.009:0,.18+.32*i,0,.98,.32,.99,'creamCloth',.018);}
 else if(kind==='lectern'){
  box(0,.052,0,.86,.105,.81,'graphite',.025);box(0,.107,0,.79,.037,.75,'brass',.012);
  for(const x of [-.34,.34])bar([x,.138,.23],[x,.806,-.22],Math.min(w*.073,.056),'stainless');
  const rake=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-.12);
  box(0,.528,.018,.54,.651,.100,'oak',.03,rake);box(0,.83,-.035,.92,.11,.77,'oak',.028,rake);box(0,.893,-.037,.84,.03,.67,'softblack',.008,rake);
  box(-.13,.897,-.073,.26,.013,.36,'paper',.003,rake);box(.19,.912,-.11,.22,.018,.24,'schedule',.003,rake);
  bar([.33,.877,.14],[.29,.997,-.03],.015,'graphite');bar([.29,.997,-.03],[.22,1.005,-.12],.025,'softblack');
 }
 else if(kind==='music'){box(0,.08,0,.91,.12,.92,'graphite',.015);bar([0,.12,.18],[0,.78,-.10],Math.min(w*.20,.12),'aluminium');box(0,.88,0,.995,.22,.98,kind==='music'?'graphite':'oak',.02);}
 else if(kind==='plinth'){box(0,.12,0,.86,.24,.86,'graphite',.02);box(0,.58,0,.94,.76,.94,'enamel',.025);box(0,.96,0,1,.08,1,trim,.018);}
 else if(kind==='sculpture'){for(let j=0;j<3;j++){const g=new T.TorusGeometry(.37-j*.056,.034,6,24);ob(g,at(0,.49,0),j===2?'brass':'cobalt',[w,h,d],new T.Quaternion().setFromEuler(new T.Euler(0,j*1.04,.43-j*.31)));}box(0,.025,0,.33,.05,.34,'aluminium');}
 else throw Error('Unknown fixture '+kind);
 const out=finishBucket(dst);cache.set(key,out);return out;
}
export function equipmentGeometry(recipe,b,look,variant=0){
 const size=b.getSize(dimensions).toArray(),center=b.getCenter(mid).toArray();
 if(Math.min(...size)<.001)return;const m=model(recipe,size,look,variant);
 // Planting origins are the native tray sockets. Earlier decorative foliage
 // had an off-centre bounding box, so reusing that centre lifted these stems.
 if(recipe.endsWith('/crop_greens'))return m;
 if(center.every(n=>Math.abs(n)<.00001))return m;
 const g=m.clone();g.translate(...center);return g;
}
// The native static geometry already occupies world space. Reuse the template
// and write translated, already-atlased vertices into its existing deck region.
export function insertEquipment(dst,recipe,b,look,variant=0,turn=false){
 const size=b.getSize(dimensions).toArray(),center=b.getCenter(mid).toArray();if(Math.min(...size)<.001)return false;
 if(turn)[size[0],size[2]]=[size[2],size[0]];
 const g=model(recipe,size,look,variant),st=dst.p.length/3,p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,idx=g.index;
 for(let k=0;k<p.count;k++){const x=p.getX(k),z=p.getZ(k),nx=n.getX(k),nz=n.getZ(k);dst.p.push(center[0]+(turn?z:x),center[1]+p.getY(k),center[2]+(turn?-x:z));dst.n.push(turn?nz:nx,n.getY(k),turn?-nx:nz);dst.uv.push(uv.getX(k),uv.getY(k));}
 for(let j=0;j<idx.count;j++)dst.ix.push(st+idx.getX(j));return true;
}
