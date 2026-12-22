import {Material} from 'three';
import {rgb} from '../album.js';
import {roomKeys} from './light-sources.js';

// Use the horizontal bearing of each actual cast, in reverse. Evaluate
// at the posed vertices: the remote batch and the baked crew both have
// many feet in one draw. Blend into the overhead fill across a threshold.
function keyField(){
 const f=n=>n.toFixed(4);
 return `
 vec3 figureLamp(vec3 p){
  vec2 ray=vec2(-.66,.38);
  ${Object.values(roomKeys).map(({y,bounds:[l,r,a,b],sin,cos})=>`
  if(abs(p.y - (${f(y+1)}))<2.35){
   vec2 d=abs(p.xz-vec2(${f((l+r)*.5)},${f((a+b)*.5)}))-vec2(${f((r-l)*.5)},${f((b-a)*.5)});
   float side=max(d.x,d.y);
   ray=mix(ray,vec2(${f(-sin)},${f(-cos)}),1.-smoothstep(-.85,.85,side));
  }`).join('')}
  return mat3(viewMatrix)*normalize(vec3(ray.x,1.02,ray.y));
 }`;
}

// Keep the rig's texture read, colour selection, costume hooks and
// alpha. The cut follows the posed surface normal before the normal
// map can put bumps and glints back on the fabric. A pixel of coverage
// at the terminator keeps a turning cheek smooth in motion.
function shade(shader,kind){
 const cloth=kind==='clothes',eyes=kind==='body.001';
 const vary=cloth?'varying vec3 vBind;\n':'';
 shader.vertexShader=vary+'varying vec3 vFigureLamp;\n'+keyField()+'\n'+shader.vertexShader.replace(
  '#include <project_vertex>',`#include <project_vertex>
   ${cloth?'vBind=position;':''}
   vFigureLamp=figureLamp(cameraPosition+(vec4(mvPosition.xyz,0.)*viewMatrix).xyz);`);
 if(kind==='head'){
  // Both standing rigs face +Z in their 1.7 m bind frames. Skin a
  // single ovoid for the crown, sockets and muzzle together. All UV
  // islands consequently meet the cut at the same place, even mid-blink.
  // Preserve the actual folds of the ears above the dome.
  shader.vertexShader=shader.vertexShader.replace('#include <skinnormal_vertex>',`
   if(position.y>1.096){
    vec3 cheek=(position-vec3(0.,1.324,-.008))*vec3(.76,1.43,1.);
    float ear=smoothstep(1.46,1.54,position.y)*smoothstep(.042,.099,abs(position.x));
    objectNormal=mix(cheek,objectNormal*.23,ear);
   }
   #include <skinnormal_vertex>`);
 }
 shader.fragmentShader=vary+'varying vec3 vFigureLamp;\n'+shader.fragmentShader
  .replace('#include <normal_fragment_maps>',`
   float faceLight=dot(normal,vFigureLamp)-${kind==='baked'?'.36':kind==='stood'?'.23':'.052'};
   float edgeWidth=max(.002,.6*fwidth(faceLight));
   float exposed=smoothstep(-edgeWidth,edgeWidth,faceLight);`)
  .replace('#include <opaque_fragment>',`
   vec3 dye=diffuseColor.rgb;
   ${cloth?`// Use the cut of the sleeves and waist from wardrobe.js. A slim
    // seam where the cotton folds into the ribbing, and the hood's
    // shadow on the back. Keep the print and ties in the original map.
    float sleeve=abs(vBind.x);
    float roll=max(sleeve-.506,.632-vBind.y);
    float w=max(.0001,fwidth(roll));
    float lip=smoothstep(-.5*w,.5*w,roll)*smoothstep(.55,.58,vBind.y);
    float join=1.-smoothstep(.12,.92,abs(roll)/w);
    float nearSeam=(1.-smoothstep(4.,10.,vViewPosition.z))*(1.-smoothstep(.011,.026,w));
    float hoodEdge=vBind.y-.879-5.2*sleeve*sleeve;
    float edge=max(.0001,fwidth(hoodEdge));
    float under=smoothstep(-.5*edge,.5*edge,hoodEdge)*smoothstep(.042,.09,-vBind.z)*(1.-smoothstep(.12,.134,-vBind.z));
    float cotton=(1.-max(lip*.7,under*.75))*(1.-.95*join*nearSeam);
    dye+=(1.-dye)*mix(.051,.082,exposed)*cotton*${rgb('lavender')};`:''}
   ${kind==='baked'?`// The pockets and the knitted cuffs are sewn on separate UV islands.
    // They stay put even on the pre-posed, crouching and lying figures.
    float cotton=1.;
    #ifdef USE_MAP
     if(vMapUv.y<.16&&vMapUv.x>.412)cotton=.19;
     if(vMapUv.y<.212&&vMapUv.x<.329)cotton=.48;
    #endif
    dye+=(1.-dye)*mix(.05,.082,exposed)*cotton*${rgb('lavender')};`:''}
   outgoingLight=dye*mix(${rgb('lavender')},vec3(1.),exposed);
   ${eyes?`// A single cut reflection of the opal, with no halo.
    vec3 halfway=normalize(vFigureLamp+3.*normalize(vViewPosition));
    float glint=dot(normal,halfway)-.9972;
    float aa=max(fwidth(glint)*.63,.0002);
    outgoingLight=mix(outgoingLight,${rgb('paper')},smoothstep(-aa,aa,glint)*(1.-smoothstep(.01,.04,aa)));`:''}
   #include <opaque_fragment>`);
}

// The four merged draws and the hidden split parts share materials.
// Apply before remotes distributes a rig between the two instance tiers.
export function lightWalker(walker){
 for(const part of walker.figure.asset.meshes)lightFigure(part.material);
 return walker;
}

// Rigid costume pieces. The drawn reflection travels with the wearer,
// using the piece's existing local coordinates and no second surface.
export function lightEnamel(material,stroke){
 function gleam(shader){
  const decl='varying vec3 vEnamel;\n';
  shader.vertexShader=decl+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n vEnamel=position;');
  shader.fragmentShader=decl+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   {
    ${stroke}
    float w=max(.0001,.55*fwidth(d));
    float glint=(1.-smoothstep(-w,w,d))*(1.-smoothstep(4.,9.,vViewPosition.z));
    diffuseColor.rgb=mix(diffuseColor.rgb,${rgb('opal')},.78*glint);
   }`);
 }
 gleam.keepsGeometry=true;
 material.onBeforeCompile=gleam;
 material.customProgramCacheKey=()=>'enamel:'+material.name;
 lightFigure(material,true);
}

export function lightFigure(material,posed=false){
 const before=material.onBeforeCompile;
 if(before.figureLight)return;
 const key=material.customProgramCacheKey===Material.prototype.customProgramCacheKey?()=>String(before):material.customProgramCacheKey;
 // The kit has already baked its poses. The clothing is no longer in
 // bind coordinates. Read the folds from the posed normals.
 // The kit's smooth cheek needs a wider turn than the animated rig.
 const kind=material.name==='clothes'?(posed?'baked':'clothes'):material.name==='body.001'?'body.001':material.name==='body'?(posed?'stood':'head'):'base';
 function draw(shader,renderer){before.call(this,shader,renderer);shade(shader,kind);}
 draw.figureLight=true;
 if(before.recolourOnly)draw.recolourOnly=true;
 draw.keepsGeometry=before===Material.prototype.onBeforeCompile||!!before.keepsGeometry;
 draw.keepsPositions=draw.keepsGeometry||!!before.keepsPositions;
 material.onBeforeCompile=draw;
 material.customProgramCacheKey=function(){return key.call(this)+'|figure-light|'+kind;};
 material.toneMapped=false;
}
