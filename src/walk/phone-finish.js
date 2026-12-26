import {Group,Vector4} from 'three';
import {rgb} from '../album.js';
import {LOUNGE_PLAN} from '../plan/lounge-layout-v2.js';
import {botany,plantArrival} from './arrival-botany.js';
import {arrivalFinish,coatArrival,glazeArrival} from './arrival-materials.js';
import {replaceHallLettering} from './deck-two-signs.js';
import {servicePrint,attenuateShaft} from './lounge-service.js';
import {printStock} from './hardware-ink.js';

// The prepared phone ship keeps the terminal's original material names
// and UVs. It has no desktop corner volume or passage refit.
// Use the same world position for the cushion print, without a 3D sampler.
export function printPhoneHall(m,centre){
 if(m.name==='Arrival_Liner_bridge_lens'){m.map=null;m.needsUpdate=true;return;}
 const part=arrivalFinish(m);
 if(!part)return;
 if(part==='liner'){
  // TERMINAL reconstructs its face from the world position. Keep the
  // colour sheet for its painted symbols, drop both unused relief maps.
  m.normalMap=m.roughnessMap=null;
  printStock(m,'TERMINAL');
 }else{
  const before=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'-phone-hall-'+part;
  m.onBeforeCompile=function(shader,renderer){
   before.call(this,shader,renderer);
   if(part==='partition'||part==='window'){
    glazeArrival(shader,part,centre);
   }else{
    shader.uniforms.uLounge={value:centre};
    shader.fragmentShader='uniform highp vec4 uLounge;\n'+shader.fragmentShader.replace(
     '#include <colorspace_fragment>',
     'vec3 vCornerW=cameraPosition-vViewPosition*mat3(viewMatrix);\n#include <colorspace_fragment>');
    coatArrival(shader,part);
   }
  };
 }
 m.needsUpdate=true;
}

// Before mergePhoneBands so the fronds share one printed sheet and one
// draw. Leave unrelated maps, including player and community art, intact.
export function phoneArrival(baked,layout){
 const room=layout.rooms.find(r=>r.id==='d02-arrival-1');
 const centre=new Vector4(...room.center,1),done=new Set(),letters=[];
 for(const band of baked.bands.values())band.traverse(o=>{
  const m=o.material;
  if(!o.isMesh||!m||Array.isArray(m))return;
  if(m.name==='Atrium_sign_lettering')letters.push(o);
  if(done.has(m))return;
  done.add(m);
  printPhoneHall(m,centre);
 });
 if(letters.length)replaceHallLettering(letters,[],{compact:true});
 const plants=new Group();
 plants.name='Arrival / living garden';
 plants.userData={noCollide:true,bandMergeParts:true};
 plantArrival(plants,botany(1024),layout,{hallOnly:true});
 return plants;
}

// Match the stock used for the lift towers and the stone of the avenue.
// Limit this to the actual facade, after illuminatePaving has separated
// the paving material from the hanging gardens and printed its light.
export function printPhoneAtrium(facade){
 const done=new Set(),plain=new Map();
 facade?.traverse(o=>{
  const m=o.material;
  if(!m?.isMeshStandardMaterial||done.has(m))return;
  const kind=m.name==='P6_tower_architecture'?'BODY':m.name==='P6_atrium_gardens'?'PAVING':null;
  if(!kind)return;
  done.add(m);
  printStock(m,kind,plain);
  m.needsUpdate=true;
 });
}

// Desktop gets the enamel through the shuttle-door batches. The phone
// keeps each cabinet and the moving vault as separate named groups.
// Never print a marquee, game screen, keypad, side art or sign.
export function printPhoneArcade(row,vault){
 const plain=new Map(),done=new Set();
 const stock=/^(?:Arcade_(?:body|trim)|Vault_(?:wall|black_metal|dark_steel|gold))$/;
 const finish=o=>{
  const m=o.material;
  if(!o.isMesh||!m?.isMeshStandardMaterial||m.map||!stock.test(m.name)||done.has(m))return;
  done.add(m);printStock(m,'BODY',plain);m.needsUpdate=true;
 };
 row?.traverse(finish);
 vault?.traverse(finish);
}

// The laser-striped wall behind the games shares a draw with shell
// panels on other decks. Only its inside face takes the blue of the
// room. Leave the opposite face and the cabinet marquees untouched.
function arcadeWall(m){
 const {arcadeWall:x,tank}=LOUNGE_PLAN;
 const plane=x.toFixed(3),lip=(tank[3]+.06).toFixed(3);
 const before=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+'-phone-arcade-return';
 m.onBeforeCompile=function(s,r){
  before.call(this,s,r);
  // The phone keeps the ends of the corridor deck plates flush with
  // the back wall. Stand the lining 4 mm proud on the room side. Work
  // in ship coordinates before projection, including reversed depth.
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   if(cameraPosition.x<${plane}&&abs(position.x-(${plane}))<.001&&abs(normal.x)>.99&&
      position.y>=24.29&&position.y<35.39&&position.z<=${lip}&&position.z> -67.)
    transformed.x-=.004;`);
  s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>',`{
   vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
   if(cameraPosition.x<${plane}&&abs(p.x-(${plane}))<.009&&
      p.y>=24.29&&p.y<35.39&&p.z<=${lip}&&p.z> -67.){
    gl_FragColor.rgb=mix(${rgb('velvet')},${rgb('bearing')},p.y<27.025?.225:.204);
   }
  }
  #include <colorspace_fragment>`);
 };
 m.needsUpdate=true;
}

// The dispenser shares its stock with other rooms in the phone slab.
// Install after the band merge. The case, readout, feet and tank signs are
// addressed in world space, so a neighbouring panel keeps its own finish.
export function printPhoneLounge(baked,merged){
 const service=servicePrint(null,{compact:true}),done=new Set();
 const finish=m=>{
  if(done.has(m))return;
  done.add(m);
  if(m.name==='Aquarium_glass'){printStock(m,'TANK');m.needsUpdate=true;}
  else if(m.name==='Walk_finish_8|0|2|0')arcadeWall(m);
  else service(m);
 };
 const visit=o=>{
  if(!o.isMesh||o.userData.bandMerged)return;
  if(o.material?.name==='Lounge_additive_glow'){
   o.updateWorldMatrix(true,false);
   attenuateShaft(o);
  }
  if(Array.isArray(o.material))for(const m of o.material)finish(m);
  else if(o.material)finish(o.material);
 };
 merged?.traverse(visit);
 for(const g of baked.bands.values())if(g.name==='Walk_lounge_aquarium'||/^Walk_band_16(?:-|$)/.test(g.name))g.traverse(visit);
}
