import {stock,stockParts,stockModel,pick} from './ship-stock-fittings.js';
import {provisions,cabinetParts,provisionModel} from './ship-provision-cases.js';
import {luggageParts,luggageModel} from './ship-luggage-line.js';
import {serviceParts,serviceModel} from './ship-service-islands.js';
import {crewPieces,readyRoom} from './ship-ready-room.js';
import {breakSeat} from './ship-workroom-seating.js';
import {dutyModel,dutyPiece} from './ship-duty-desks.js';
import {workshops,workshopModel,workshopParts} from './ship-bench-fittings.js';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {linen,linenModel,bundleFor} from './ship-linen-workrooms.js';
import {freight,loadForSlot} from './ship-freight-register.js';
import {kits,fittedKit} from './ship-freight-kits.js';
import {pallet,freightCase} from './ship-freight-cases.js';
import {expedition,expeditionLoad} from './ship-expedition-loads.js';
import {hardware,industrialLoad} from './ship-industrial-loads.js';
import {workrooms} from './ship-workroom-plan.js';
import {consult,consultingPart,consultationModel} from './ship-consultation-rooms.js';
import {botany,botanicalModel} from './ship-plant-cases.js';

const extra=new Set(['P4_tool','P4_service_tank','P4_pipe_manifold','P4_tank_riser','P4_cabinet_handle',
 'P4_belt_surface','P4_baggage_belt','P4_baggage_trolley','P4_steriliser_display']);
export const workroomPart=name=>extra.has(name);
const planting=new Set(['rack_back','rack_shelf','rack_post','crop_tray','crop_greens']);
export function workroomRecipe(id,name){
 const theme=workrooms.get(id);if(!theme||!name.startsWith('P4_'))return;
 const part=name.slice(3);
 if(theme==='crew'&&crewPieces.has(part))return part.startsWith('seat_')?'pair/crew-'+part:'crew/'+part;
 const duty=dutyPiece(theme,part);if(duty)return duty;
 if(part.startsWith('seat_')&&(botany[theme]||freight[theme]||linen.has(theme)||workshops[theme])){
  const fabric=botany[theme]?'nursery':linen.has(theme)?'laundry':id.startsWith('d01')?'handling':id.startsWith('d02')?'flight':'service';
  return 'pair/rest:'+fabric+':'+part;
 }
 if(serviceParts[theme]?.includes(part))return theme+'/'+part;
 if(theme==='baggage'&&luggageParts.has(part))return 'baggage/'+part;
 if(provisions.has(theme)&&cabinetParts.has(part))return part==='cold_cabinet'?'pair/'+theme:theme+'/'+part;
 if(stock[theme]&&stockParts.has(part))return part==='supply_crate'?'pair/'+theme:theme+'/'+part;
 if(workshops[theme]&&workshopParts.has(part))return part==='tool'?'pair/'+theme:theme+'/'+part;
 if(linen.has(theme)&&['cold_cabinet','cabinet_screen','folded_towel'].includes(part))
  return part==='folded_towel'?'pair/'+theme:theme+'/'+part;
 if(freight[theme]){
  if(part==='pallet')return 'skid/'+(id.startsWith('d01')?'timber':'steel');
  if(part==='supply_crate')return 'pair/'+theme;
 }
 if(consult[theme]&&consultingPart.has(part))return theme+'/'+part;
 if(botany[theme]&&planting.has(part))return theme+'/'+part;
}
export function workroomSlots(recipe,n){
 if(recipe?.startsWith('workroom/pair/')){
  const theme=recipe.slice(14);
  if(theme.startsWith('rest:')){
   const [,fabric,part]=theme.split(':');
   return 'workroom/rest/'+fabric+':'+(n%2?'right':'left')+':'+part;
  }
  if(theme.startsWith('crew-'))return 'workroom/crew/'+(n<8?'bench-':'')+theme.slice(5);
  if(provisions.has(theme))return 'workroom/'+theme+'/'+n%3;
  if(stock[theme])return 'workroom/pick/'+pick(theme,n);
  if(workshops[theme])return 'workroom/'+theme+'/'+n%3;
  if(linen.has(theme))return 'workroom/'+theme+'/'+bundleFor(theme,n);
  return 'workroom/load/'+loadForSlot(theme,n);
 }
 return recipe;
}
export function workroomModel(recipe,size,look){
 const [theme,part]=recipe.split('/');
 if(theme==='rest')return breakSeat(part,look);
 if(theme==='duty')return dutyModel(part,look);
 if(theme==='crew')return readyRoom(part,look);
 if(serviceParts[theme]?.includes(part))return serviceModel(theme,part,look);
 if(theme==='baggage'&&!stockParts.has(part))return luggageModel(part,look);
 if(provisions.has(theme))return provisionModel(theme,part,look);
 if(stock[theme]||theme==='pick')return stockModel(theme,part,look);
 if(workshops[theme])return workshopModel(theme,part,look);
 if(linen.has(theme))return linenModel(theme,part,look);
 if(theme==='skid'||theme==='load'){
  const p=kit(look);
  if(theme==='skid')pallet(p,part);
  else if(kits.has(part))fittedKit(p,part);
  else if(expedition.has(part))expeditionLoad(p,part);
  else if(hardware.has(part))industrialLoad(p,part);
  else freightCase(p,part);
  return finishBucket(p.d);
 }
 if(consult[theme])return consultationModel(theme,part,size,look);
 if(botany[theme])return botanicalModel(theme,part,look);
 throw Error('Missing workroom model '+recipe);
}

// Different silhouettes, even within a single row. Rotate about the base
// so every cutout and stem remains on the tray. Never animate these batches.
export function orientPlantings(mesh,m){
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,m);
  const e=m.elements,seed=Math.sin(e[12]*13.5+e[13]*7.2+e[14]*51.23)*3456;
  const r=seed-Math.floor(seed),theta=(r-.5)*1.42,c=Math.cos(theta),s=Math.sin(theta);
  if(mesh.userData.roomOwners[0]!=='d03-new-6'){
   for(const k of [0,2]){
    const a=e[k],b=e[k+8];e[k]=c*a-s*b;e[k+8]=s*a+c*b;
   }
  }
  const factor=.83+.18*r;
  e[13]+=.108*(factor-1);e[5]*=factor;
  mesh.setMatrixAt(i,m);
 }
 mesh.userData.desktopCrop=true;mesh.instanceMatrix.needsUpdate=true;
}
