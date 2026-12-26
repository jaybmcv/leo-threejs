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
 streetSide(m,plan,'-avenue-lens',`
   vec3 reach=rimData(street);
   float publicFace=smoothstep(.06,.62,reach.g+reach.r);
   gl_FragColor=mix(gl_FragColor,vec4(${rgb('frost')},.056),publicFace);`);
}

// A phone sees the backs and cheeks of the original open boxes where
// the desktop sees a captured cabin. Shade the box itself. Its fade,
// open side and instance order still belong to atrium-visibility.
export function galleryRecess(m){
 colour(m,'-avenue-return',s=>{
  const field='varying float galleryReturn;\n';
  s.vertexShader=field+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   galleryReturn=step(.7,abs(normal.z)+max(0.,normal.y));`);
  s.fragmentShader=field+s.fragmentShader.replace('#include <colorspace_fragment>',`
   gl_FragColor.rgb=mix(${rgb('paper')},${rgb('lavender')},galleryReturn);
   #include <colorspace_fragment>`);
 });
}

function streetSide(m,plan,name,paint){
 colour(m,name,s=>{
  s.uniforms.porticoPlan=plan;
  s.fragmentShader=galleryAddress+s.fragmentShader.replace('#include <colorspace_fragment>',`{
   vec3 street=cameraPosition-vViewPosition*mat3(viewMatrix);
   ${paint}
  }
  #include <colorspace_fragment>`);
 });
}

// On the current level the real lining is visible through the glass.
// The same materials also line private cabins and parts of the hull.
// Admit only an outside view and the few metres of the public reveal.
export function galleryShell(m,plan,pane){
 streetSide(m,plan,pane?'-avenue-clear':'-avenue-lining',`
  vec3 n=normalize(cross(dFdx(street),dFdy(street)));
  float pitch=max(.002,fwidth(street.y));
  if(abs(n.y)<.2&&street.y> -19.71){
   vec3 rim=rimData(street);
   float outside=smoothstep(.38,.98,rimData(cameraPosition).r);
   float reach=outside*smoothstep(.08,.55,rim.r+rim.g);
   ${pane?`gl_FragColor=mix(gl_FragColor,vec4(${rgb('sky')},.19),reach);`:`
   vec3 casing=abs(n.z)>.7?${rgb('paper')}:${rgb('lavender')};
   float h=mod(street.y+19.7,4.);
   float fold=1.-smoothstep(.08,.08+pitch,h);
   gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(casing,${rgb('ocean')},fold),reach);`}
  }`);
}

// The exposed underside is the same .8 stock as stair treads. Its
// stamped height is .36 m below the next floor. Follow the open side
// of the court at *this* tier, including the step beside the sky.
export function gallerySoffit(m,plan){
 if(!plan||!m.isMeshStandardMaterial||!m.vertexColors||m.map)return;
 streetSide(m,plan,'-avenue-soffit',`
  #ifdef USE_COLOR
   vec3 n=normalize(cross(dFdx(street),dFdy(street)));
   if(street.y> -16.1&&n.y<-.95&&abs(mod(street.y+19.7,4.)-3.64)<.04&&
      all(lessThan(abs(vColor.rgb-${selection(0xdce1db)}),vec3(.0021)))){
    vec3 rim=rimData(street);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,${rgb('lavender')},smoothstep(.04,.70,rim.r+rim.g));
   }
  #endif`);
}
