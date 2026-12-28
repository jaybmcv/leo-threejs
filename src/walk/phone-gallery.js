import {Color} from 'three';
import {keepsGeometry,keepsPositions} from '../v2/shader-hooks.js';
import {rgb} from '../album.js';
import {LOUNGE_PLAN} from '../plan/lounge-layout-v2.js';
import {fittings} from './light-sources.js';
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
export function colour(m,suffix,draw){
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

export function glassLandings(m,stairs=false){
 if(m.map||!m.vertexColors)return;
 // The two aft flights retain their emitter in the tower material
 // key. Black risers, rail parts and the unlit fore stairs stay separate.
 if(stairs&&!m.transparent&&m.emissive.getHex()===0x1478ff){
  m.defines={...m.defines,PHONE_LIT_STEP:1};
  return;
 }
 if(m.transparent){
  // One stock program for all five sheets of tower glass on phones.
  m.defines={...m.defines,PHONE_STAIR_PANE:1};
  return;
 }
 colour(m,'-blue-lanes',s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>',
   tower+'\n#include <colorspace_fragment>');
 });
}

// The passenger cars have one solid back, 80 mm thick. Aft it
// holds a star print, forward it is a warm liner. Port and starboard
// share their wall stock and move vertically at the same x.
export function hoistPlate(rides){
 liftBack(rides,'aft','Lift_panel',-1);
 liftBack(rides,'forward','Lift_panel_warm',1);
}

// Select only the four vertices on the outside before interpolation.
// The inner face, edge returns and Mars disc all keep their own finish.
function liftBack(rides,bank,stock,side){
 const port=rides.lifts.find(l=>l.spec.id===bank+'-port');
 const m=port?.car.children.find(o=>o.name==='Car_wall'&&o.material.name===stock)?.material;
 if(!m||m.onBeforeCompile.hoistPlate||(side<0&&!m.map))return;
 const {x,width}=port.spec.car;
 const outer=(x+side*width*.5).toFixed(4);
 // The forward shaft has a horizontal rail 1 m above the landing.
 // Fit the chevrons between its upper edge and the 1.916 m name rail.
 // The aft car has no such transom.
 const badge=bank==='forward'?'.10,.73':'0.,1.';
 colour(m,'-'+bank+'-lift-back',s=>{
  s.vertexShader='varying vec4 vSaddle;\n'+s.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   vec3 east=viewMatrix[0].xyz;
   float planeX=cameraPosition.x+dot(east,mvPosition.xyz);
   bool cover=abs(planeX-(${outer}))<.012&&dot(east,transformedNormal)${side<0?'<-.9':'>.9'};
   vSaddle=cover?vec4(uv,${badge}):vec4(-1.);
  `);
  s.fragmentShader=`
   varying vec4 vSaddle;
   float hoistCut(float edge,float w){
    return 1.-smoothstep(-w,w,edge);
   }
   vec3 sheave(vec2 p){
    // Work in metres, resolving the pen at one screen pixel. The
    // two guide channels fold around a removable service panel.
    vec2 a=abs(p);
    float w=clamp(.52*max(fwidth(p.x),fwidth(p.y)),.001,.055);
    vec3 seam=${rgb('key')},base=${rgb('sky')},rail=${rgb('flight')};
    float guide=abs(a.x-1.38);
    vec3 c=mix(${rgb('ocean')},base,hoistCut(a.x-1.29,w));
    c=mix(c,seam,hoistCut(guide-.109,w));
    c=mix(c,rail,hoistCut(guide-.068,w));
    c=mix(c,base,hoistCut(abs(guide-.036)-.008,w));

    vec2 d=a-vec2(1.213,1.257);
    float lid=max(max(d.x,d.y),d.x+d.y+.176);
    c=mix(c,seam,hoistCut(lid,w));
    c=mix(c,${rgb('watchBlue')},hoistCut(lid+.023,w));
    c=mix(c,rail,hoistCut(lid+.085,w));
    c=mix(c,${rgb('paper')},hoistCut(lid+.11,w)*hoistCut(-p.y+.115,w));

    // Raised horizontal saddle with a row of short baffle slots.
    vec2 axis=vec2(p.x,p.y-vSaddle.z);
    float slot=max(a.x-1.245,abs(axis.y)-.248);
    c=mix(c,seam,hoistCut(slot,w));
    c=mix(c,${rgb('ocean')},hoistCut(slot+.026,w));
    float slat=max(abs(a.x-.85)-.223,abs(abs(axis.y)-.086)-.028);
    c=mix(c,seam,hoistCut(slat,w));
    c=mix(c,base,hoistCut(max(slat-.008,abs(abs(axis.y)-.122)-.009),w));

    // Chamfered heads on the four inspection screws.
    vec2 k=a-vec2(.956,.99);
    float bolt=max(max(abs(k.x),abs(k.y)),abs(k.x)+abs(k.y)-.041);
    c=mix(c,seam,hoistCut(bolt-.069,w));
    c=mix(c,base,hoistCut(bolt-.046,w));
    c=mix(c,seam,hoistCut(max(abs(k.x)-.046,abs(k.y)-.011),w));

    // Reuse the two-way shutter emblem. No button on this face.
    vec2 arrows=abs(axis)/vSaddle.w;
    float r=length(arrows);
    w/=vSaddle.w;
    c=mix(c,seam,hoistCut(r-.525,w));
    c=mix(c,base,hoistCut(r-.488,w));
    c=mix(c,${rgb('ink')},hoistCut(r-.422,w));
    c=mix(c,${rgb('teal')},hoistCut(abs(r-.458)-.017,w));
    // The forward side posts are 200 mm deep. The tips of a
    // full-width chevron would hit their near corners on approach.
    // Allow for interpolation error on the full-size aft face.
    arrows.x*=vSaddle.w<.86?1.22:1.;
    float arrow=max(abs(arrows.y+.76*arrows.x-.244)-.061,arrows.x-.205);
    c=mix(c,${rgb('frost')},hoistCut(arrow,w));
    return c;
   }
  `+s.fragmentShader.replace('#include <colorspace_fragment>',`
   if(vSaddle.x>=0.)gl_FragColor.rgb=sheave((vSaddle.xy-.5)*vec2(${port.spec.car.depth.toFixed(2)},${port.spec.car.height.toFixed(2)}));
   #include <colorspace_fragment>
  `);
 });
 m.onBeforeCompile.hoistPlate=true;
}

// On the upper walks a sky garden is open for three storeys. A
// ray across the street reaches the *far* ceiling long after leaving
// the one-deck rim map. Measure from the glazing plane, so the masks
// go to zero on entry. Keep the interior and the view out untouched.
const upperBanks=`
 float throughGarden(vec3 pos){
  if(pos.y<24.24||pos.y>36.36||pos.x< -142.||pos.x> -32.||abs(pos.z)<17.)return 0.;
  return smoothstep(5.,19.,24.-sign(pos.z)*cameraPosition.z);
 }
`;

// Resolve the two sheets separately. The front already has the deck's
// colour from lightGalleries. Its clear inner leaf is still part of a
// whole-ship draw. Use the same exposure map to protect private glass.
export function galleryLining(m,plan){
 if(!plan||!m.isMeshStandardMaterial||!m.transparent||m.map)return;
 if(m.name==='V2_prototype_hull_glass'){
  streetSide(m,plan,'-upper-reveal',`
   if(street.y>20.29&&street.y<36.32&&street.x< -55.&&abs(abs(street.z)-25.)<.025){
    gl_FragColor=vec4(${rgb('sky')},.065);
   }`);
  return;
 }
 if(m.name!=='V2_smart_glass')return;
 streetSide(m,plan,'-avenue-lens',`
   vec3 reach=rimData(street);
   float across=throughGarden(street);
   float publicFace=max(across,smoothstep(.06,.62,reach.g+reach.r));
   gl_FragColor=mix(gl_FragColor,vec4(${rgb('frost')},.056),publicFace);`);
}

// In facade.js these leaves have the real door cutouts. A sill on
// a continuous inner sheet would cross them. The upper skin reads as
// sky reflected above the interior, with the dark jamb in the return.
export function upperFront(m){
 if(!m.transparent||m.map||m.name!=='Atrium / clerestory glazing')return;
 colour(m,'-upper-leaves',s=>{
  s.fragmentShader=upperBanks+s.fragmentShader.replace('#include <colorspace_fragment>',`{
   vec3 street=porticoW;
   float width=max(.01,fwidth(street.y));
   float across=throughGarden(street);
   if(across>0.&&abs(abs(street.z)-24.)<.13){
    float jamb=min(street.y-24.3,35.5-street.y);
    float hem=1.-smoothstep(.29-width*.5,.29+width*.5,jamb);
    vec4 lens=vec4(mix(gl_FragColor.rgb,${rgb('returnFace')},.42),max(.36,gl_FragColor.a*.7));
    vec4 finish=mix(lens,vec4(${rgb('paper')},.94),hem);
    gl_FragColor=mix(gl_FragColor,finish,across);
   }
  }
  #include <colorspace_fragment>`);
 });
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
  s.fragmentShader=galleryAddress+upperBanks+s.fragmentShader.replace('#include <colorspace_fragment>',`{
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


// The lens and both sides of its housing are different stocks on
// the phone. Carry the light across the full recess. Let a short
// clamp close each end instead of blacking out the continuous rail.
export const opal=`
 float u=p.x/${fittings.panel.spacing[0]};
 float edge=abs(fract(u+.5)-.5);
 float aa=max(.0001,fwidth(u));
 float lens=1.-smoothstep(.174-aa,.174+aa,edge);
 float clampLine=1.-smoothstep(.012,.012+aa,abs(edge-.182));
 vec3 base=mix(${rgb('ocean')},${rgb('key')},clampLine);
 gl_FragColor.rgb=mix(base,${rgb('frost')},mix(.22,lens,1.-smoothstep(21.,44.,dist)));
`;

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
    float court=smoothstep(.04,.70,rim.r+rim.g);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,${rgb('lavender')},court);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,${rgb('paper')},throughGarden(street)*(1.-court));
   }
   if(street.y>20.27&&street.y<36.33&&street.x< -55.&&abs(street.z)<29.){
    bool edging=all(lessThan(abs(vColor.rgb-${selection(0x637772)}),vec3(.0021)));
    bool apron=all(lessThan(abs(vColor.rgb-${selection(0xa6b9b6)}),vec3(.0021)));
    if(edging||apron){
     vec3 rim=rimData(street);
     float exposed=max(throughGarden(street),smoothstep(.08,.61,rim.g+rim.r));
     vec3 enamel=edging?${rgb('ocean')}:(n.y< -.4?${rgb('lavender')}:${rgb('paper')});
     gl_FragColor.rgb=mix(gl_FragColor.rgb,enamel,exposed);
    }
    // Two .40 m trims sit .014 m above the .16 m lamps in
    // finish-kit.ceilingRun. Only give the underside the lens colour.
    if(edging&&n.y<-.95&&abs(street.y-27.77)<.012&&
       street.x>${LOUNGE_PLAN.tank[0]}&&street.x<${LOUNGE_PLAN.tank[1]}&&
       street.z>${LOUNGE_PLAN.tank[3]}&&street.z< -18.09){
     vec3 p=street;
     float dist=length(vViewPosition);
     ${opal}
    }
   }
  #endif`);
}

// The public walks on decks 17 to 19 meet the glass backs of the
// commons and the lifts. Only their exposed façade and the return
// toward the court are seen through the upper window. A theatre or
// a private floor may use the same hex tile away from the opening.
export function promenadeTiles(m,plan){
 if(!plan||!m.isMeshStandardMaterial||m.name!=='V2_public_hex_floor')return;
 streetSide(m,plan,'-promenade-tile',`
  if(street.y>20.26&&street.y<36.35&&street.x< -55.&&abs(street.z)<29.){
   vec3 rim=rimData(street);
   float outside=max(throughGarden(street),smoothstep(.13,.61,rim.g+rim.r));
   gl_FragColor.rgb=mix(gl_FragColor.rgb,${rgb('paper')},outside);
  }`);
}
