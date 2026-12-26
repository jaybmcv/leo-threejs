import {Color} from 'three';
import {keepsGeometry,keepsPositions} from '../v2/shader-hooks.js';
import {rgb} from '../album.js';
import {galleryAddress} from './atrium-light.js';

// The tower mesh stores the architect's glass selection as two vertex
// colours (TOWER_SLAB_FACES and TOWER_LANE_FACES in v2/model.js).
// The phone packs these in linear bytes. Allow half a code of rounding.
const selection=hex=>'vec3('+new Color(hex).toArray().map(n=>n.toFixed(6)).join(',')+')';
const tower=`
 #ifdef USE_COLOR
  if(hardwarePoint.x>121.9 && hardwarePoint.y> -19.74){
   bool deckGlass=all(lessThan(abs(vColor.rgb-${selection(0x80b2cc)}),vec3(.0021)));
   bool shaftLane=all(lessThan(abs(vColor.rgb-${selection(0xe6f3f8)}),vec3(.0021)));
   // Bring the two lanes into register with the real 3.6 m shaft
   // openings. Only the far recess darkens. Never tint a car or its
   // lights. Slab tops and the underside of a walked stair stay put.
   if(deckGlass)gl_FragColor.rgb=mix(${rgb('ocean')},${rgb('sky')},.62);
   if(shaftLane)gl_FragColor.rgb=mix(${rgb('watchBlue')},${rgb('key')},
     smoothstep(25.,72.,distance(hardwarePoint,cameraPosition)));
  }
 #endif
`;

// Keep the contracts of the original print (including any cuts). A
// colour change must neither unbatch a deck nor certify a moving part.
function colour(m,suffix,draw){
 const before=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+suffix;
 const hook=m.onBeforeCompile=function(s,r){
  before.call(this,s,r);
  draw(s);
 };
 hook.keepsGeometry=keepsGeometry(before);
 hook.keepsPositions=keepsPositions(before);
 if(before.cornerShade)hook.cornerShade=true;
 if(before.desktopRigid)hook.desktopRigid=true;
 m.needsUpdate=true;
}

export function glassLandings(m){
 if(m.map||!m.vertexColors||m.transparent)return;
 colour(m,'-blue-lanes',s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>',
   tower+'\n#include <colorspace_fragment>');
 });
}

// Resolve the two sheets separately. The front already has the deck's
// colour from lightGalleries. Its clear inner leaf is still part of a
// whole-ship draw. Use the same exposure map to protect private glass.
export function galleryLining(m,plan){
 if(!plan||!m.isMeshStandardMaterial||!m.transparent||m.map||m.name!=='V2_smart_glass')return;
 colour(m,'-avenue-lens',s=>{
  s.uniforms.porticoPlan=plan;
  s.fragmentShader=galleryAddress+s.fragmentShader.replace('#include <colorspace_fragment>',`{
   vec3 street=cameraPosition-vViewPosition*mat3(viewMatrix);
   vec3 reach=rimData(street);
   float publicFace=smoothstep(.06,.62,reach.g+reach.r);
   gl_FragColor=mix(gl_FragColor,vec4(${rgb('frost')},.056),publicFace);
  }
  #include <colorspace_fragment>`);
 });
}
