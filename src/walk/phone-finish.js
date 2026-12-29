import {Group,Vector4} from 'three';
import {plateLines} from './bridge-paint.js';
import {boardPrint,pressurePanel,readingLid,studioLid} from './ship-print.js';
import {rgb,inkScale} from '../album.js';
import {LOUNGE_PLAN} from '../plan/lounge-layout-v2.js';
import {botany,plantArrival} from './arrival-botany.js';
import {arrivalFinish,coatArrival,glazeArrival,hallUpholstery} from './arrival-materials.js';
import {projectedWell} from './arrival-garden-sky.js';
import {beamGLSL,gardenWell} from './light-sources.js';
import {replaceHallLettering} from './deck-two-signs.js';
import {servicePrint,attenuateShaft} from './lounge-service.js';
import {printStock} from './hardware-ink.js';
import {terraceStock} from './phone-terraces.js';
import {colour,glassLandings,galleryLining,gallerySoffit,galleryRecess,galleryShell,opal,promenadeTiles,upperFront} from './phone-gallery.js';

// The terminal and its copy on the tower share these two images.
// The printed face comes from the geometry on both. Leave the base
// colour and UVs intact and let Three skip uploading unused relief.
function flatLiner(m){
 m.normalMap=m.roughnessMap=null;
}

// The prepared phone ship keeps the terminal's original material names
// and UVs. It has no desktop corner volume or passage refit.
// Use the same world position for the cushion print, without a 3D sampler.
export function printPhoneHall(m,centre){
 if(m.name==='Arrival_Liner_bridge_lens'){m.map=null;m.needsUpdate=true;return;}
 const part=arrivalFinish(m);
 if(!part)return;
 if(part==='liner'){
  flatLiner(m);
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

// The library and exercise room share one phone draw. Fit it once,
// after the first walkable frame. The real bands at
// 20.306 and 23.700 m use one white material shared with fittings.
// Select both the survey colour and height, never an object by hue
// alone. The opposite side of every sheet keeps its own finish.
export function printStudioLining(merged){
 const done=new Set();
 for(const o of merged?.children||[]){
  const list=Array.isArray(o.material)?o.material:[o.material];
  for(const m of list){
   if(m?.name!=='Walk_finish_8|0|0|0'||done.has(m)||!m.vertexColors||m.map||!m.isMeshStandardMaterial)continue;
   done.add(m);
   colour(m,'-studio-library-lining',shader=>{
    shader.uniforms.inkScale=inkScale;
    shader.fragmentShader='uniform float inkScale;\n'+plateLines+beamGLSL+boardPrint+shader.fragmentShader.replace(
     '#include <colorspace_fragment>',`
     #ifdef USE_COLOR
     {
      vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
      if(abs(p.x+45.)<26.&&p.z< -27.4&&p.z> -70.78){
       // Keep the reading fields and both hinge patterns on the same
       // planes as the desktop. At the glazing the two plates step by
       // 6 mm underfoot and 100 mm overhead. The backs stay unprinted.
       float pen=inkScale*1.36*(1.-smoothstep(12.,74.,length(vViewPosition)));
       if(abs(p.y-20.303)<.004&&all(lessThan(abs(vColor.rgb*255.-vec3(97,124,119)),vec3(.54)))){
        gl_FragColor.rgb=boardPrint(p.xz,pen,${rgb('ash')});
       }
       float lidHeight=p.z< -64.322136 ? 23.8 : 23.7;
       if(abs(p.y-lidHeight)<.001&&all(lessThan(abs(vColor.rgb*255.-vec3(183,192,181)),vec3(.54)))){
        vec3 dark=${rgb('ink')},paint;
        ${readingLid}
        gl_FragColor.rgb=paint;
       }
      }else if(abs(p.x-25.)<26.&&p.z< -27.39972&&p.z> -67.72){
       // The G6 zone image uses 0.75 m cells. In this room the aisle
       // occupies columns 414 through 419, with its outer edge at 27.
       if(abs(p.y-20.303)<.004&&all(lessThan(abs(vColor.rgb*255.-vec3(97,124,119)),vec3(.54)))){
        vec3 floorColour=p.x>=22.5&&p.x<27.?${rgb('sand')}:${rgb('flax')};
        gl_FragColor.rgb=deckPlates(floorColour,p.xz,1.36*inkScale);
       }
       if(abs(p.y-23.7)<.001&&all(lessThan(abs(vColor.rgb*255.-vec3(183,192,181)),vec3(.54)))){
        ${studioLid}
        gl_FragColor.rgb=pan;
       }
      }
     }
     #endif
     #include <colorspace_fragment>`);
   });
  }
 }
 return done.size;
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
  if(o.name==='V2_upper_atrium_fronts'){done.add(m);upperFront(m);return;}
  const kind=m.name==='P6_tower_architecture'?'BODY':m.name==='P6_atrium_gardens'?'PAVING':null;
  if(!kind)return;
  done.add(m);
  if(kind==='BODY'&&m.map?.name==='Arrival bridge map')flatLiner(m);
  printStock(m,kind,plain);
  if(kind==='BODY')glassLandings(m,o.name==='P6_tower_stairs');
  m.needsUpdate=true;
 });
}

// Only the public shells and their open boxes, once per stock material.
export function avenueFronts(shells,standIns,plan){
 if(!plan)return;
 const seen=new Set();
 for(const o of standIns){
  const m=o.material;
  if(o.name!=='P6_atrium_room_returns'||!m?.isMeshBasicMaterial||m.map||seen.has(m))continue;
  seen.add(m);
  galleryRecess(m);
 }
 for(const o of shells){
  const m=o.material;
  if(!m?.isMeshStandardMaterial||m.map||seen.has(m))continue;
  const pane=o.name==='Cabin_v2_shell_V2_cabin_view_glass';
  if(!pane&&o.name!=='Cabin_v2_shell_V2_lining_polished')continue;
  seen.add(m);
  galleryShell(m,plan,pane);
 }
}

export function printLakeSeats(deck,y){
 const seen=new Set();
 deck?.traverse(o=>{
  const m=o.material;
  if(!o.isInstancedMesh||!o.name.startsWith('P4_p6_reflection_')||!m?.isMeshStandardMaterial||
     seen.has(m)||m.map||m.transparent)return;
  seen.add(m);
  terraceStock(m,y);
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
  // the back wall. Stand the lining 9 mm proud on the room side. Work
  // in ship coordinates before projection, including reversed depth.
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   if(cameraPosition.x<${plane}&&abs(position.x-(${plane}))<.001&&abs(normal.x)>.99&&
      position.y>=24.29&&position.y<35.39&&position.z<=${lip}&&position.z> -67.)
    transformed.x-=.009;`);
  s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>',`{
   vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
   if(cameraPosition.x<${plane}&&abs(p.x-(${plane}))<.011&&
      p.y>=24.29&&p.y<35.39&&p.z<=${lip}&&p.z> -67.){
    gl_FragColor.rgb=mix(${rgb('velvet')},${rgb('bearing')},p.y<27.025?.225:.204);
   }
  }
  #include <colorspace_fragment>`);
 };
 m.needsUpdate=true;
}

// The phone's version of the pressure deck has two narrow fixtures.
// Carry the same pressed returns as the desktop along the existing
// beam. The opal is printed on the lamp itself, never on the ceiling.
function tankTransom(m,fixture){
 const before=m.onBeforeCompile,key=m.customProgramCacheKey();
 const [x0,x1,,front]=LOUNGE_PLAN.tank;
 m.customProgramCacheKey=()=>key+'-dry-approach-'+fixture;
 m.onBeforeCompile=function(s,r){
  before.call(this,s,r);
  const face=fixture?opal:`
   const bool night=true;
   vec3 dark=${rgb('ink')};
   ${pressurePanel}
   gl_FragColor.rgb=mix(c,lip,smoothstep(24.,52.,dist)*.87);
  `;
  if(!fixture){
   s.uniforms.inkScale=inkScale;
   s.fragmentShader='uniform float inkScale;\n'+plateLines+s.fragmentShader;
  }
  s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>',`{
   vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
   if(p.x>${(x0-.10).toFixed(3)}&&p.x<${(x1+.10).toFixed(3)}&&
      p.z>${front}&&p.z< -18.09&&abs(p.y-${fixture?'27.766':'27.84'})<${fixture?'.015':'.006'}){
    float dist=length(vViewPosition);
    ${face}
   }
  }
  #include <colorspace_fragment>`);
 };
 m.needsUpdate=true;
}

// At the arcade wall the ceiling and slab in the corridor behind it
// end flush with the lining. On phones a multisample can take the
// colour of that hidden end at the depth of the next pixel. Recess
// just the concealed lip when seen from inside. From the corridor
// the complete ceiling still spans the passage.
function behindArcade(m){
 const before=m.onBeforeCompile,key=m.customProgramCacheKey();
 const plane=LOUNGE_PLAN.arcadeWall.toFixed(3);
 m.customProgramCacheKey=()=>key+'-arcade-end';
 m.onBeforeCompile=function(s,r){
  before.call(this,s,r);
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   if(cameraPosition.x<${plane}&&cameraPosition.z< -24.&&cameraPosition.z> -67.&&
      cameraPosition.y>24.2&&cameraPosition.y<35.5){
    if(abs(position.x-(${plane}))<.002&&position.z<=-24.&&position.z>=-67.&&
       (abs(position.y-28.04)<.28||abs(position.y-32.04)<.28))
     transformed.x+=.05;
   }`);
 };
 m.needsUpdate=true;
}

// The trolley, seats and plants keep their own materials. The five
// drums and the timber collar are on three general finish runs.
const collar=`
 vec2 centre=pos.xz-vec2(${gardenWell.centre});
 vec2 cut=centre/vec2(${gardenWell.lip.slice(1)});
 float h=pos.y+35.7;
 // The phone cylinder has fewer straight chords than desktop. Its
 // midpoints reach .989 in squared radius. Keep the trough above it.
 if(h>3.298&&h<4.002&&abs(dot(cut,cut)-1.)<.026){
  float pen=max(.001,fwidth(h));
  vec3 wall=mix(${rgb('claret')},${rgb('cedar')},smoothstep(3.39-pen,3.39+pen,h));
  float lip=1.-smoothstep(.022-pen*.5,.022+pen*.5,abs(h-3.96));
  gl_FragColor.rgb=mix(wall,${rgb('ink')},lip);
 }
`;

function arrivalBand(m,weather){
 if(!m.isMeshStandardMaterial||!m.vertexColors||m.map)return;
 const drum=m.name==='Walk_finish_6|0|0|0'||m.name==='Walk_finish_10|0|0|0';
 const rim=m.name==='Walk_finish_4|7|2|0';
 const sky=weather&&m.name==='Walk_finish_8|0|0|0';
 if(!drum&&!rim&&!sky)return;
 colour(m,drum?'-drum':rim?'-copper':'-well',s=>{
  if(sky){
   s.uniforms.seconds=weather.seconds;
   s.uniforms.weather=weather.weather;
   s.uniforms.night=weather.night;
  }
  const header=drum?hallUpholstery:sky?projectedWell:'';
  const drawing=drum?`
   if(pos.y> -35.71&&pos.y< -34.799&&pos.x> -130.&&pos.x< -99.48&&
      pos.z> -64.&&pos.z< -41.02)drumSeat(gl_FragColor.rgb,pos);`:
   rim?collar:'printWell(gl_FragColor.rgb,pos);';
  s.fragmentShader=header+s.fragmentShader.replace('#include <colorspace_fragment>',`{
   vec3 pos=cameraPosition-vViewPosition*mat3(viewMatrix);
   ${drawing}
  }
  #include <colorspace_fragment>`);
 });
}

// The dispenser shares its stock with other rooms in the phone slab.
// Install after the band merge. The case, readout, feet and tank signs are
// addressed in world space, so a neighbouring panel keeps its own finish.
export function printPhoneBands(baked,merged,plan,weather){
 const service=servicePrint(null,{compact:true}),done=new Set();
 const finish=m=>{
  if(done.has(m))return;
  done.add(m);
  if(m.name==='Walk_finish_8|0|0|0'||m.name==='Walk_finish_9|0|0|0')behindArcade(m);
  if(m.name==='Walk_finish_8|0|0|0')gallerySoffit(m,plan);
  else if(m.name==='V2_smart_glass'||m.name==='V2_prototype_hull_glass')galleryLining(m,plan);
  else if(m.name==='V2_public_hex_floor')promenadeTiles(m,plan);
  else if(m.name==='Aquarium_glass'){printStock(m,'TANK');m.needsUpdate=true;}
  else if(m.name==='Walk_finish_8|0|2|0')arcadeWall(m);
  else if(m.name==='Walk_finish_9|0|0|0')tankTransom(m,false);
  else if(m.name==='V2_public_recessed_light')tankTransom(m,true);
  else service(m);
  arrivalBand(m,weather);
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
