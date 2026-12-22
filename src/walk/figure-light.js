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
 shader.vertexShader='varying vec3 vFigureLamp;\n'+keyField()+'\n'+shader.vertexShader.replace(
  '#include <project_vertex>',`#include <project_vertex>
   vFigureLamp=figureLamp(cameraPosition+(vec4(mvPosition.xyz,0.)*viewMatrix).xyz);`);
 shader.fragmentShader='varying vec3 vFigureLamp;\n'+shader.fragmentShader
  .replace('#include <normal_fragment_maps>',`
   float faceLight=dot(normal,vFigureLamp)-.052;
   float edgeWidth=max(.002,.6*fwidth(faceLight));
   float exposed=smoothstep(-edgeWidth,edgeWidth,faceLight);`)
  .replace('#include <opaque_fragment>',`
   vec3 dye=diffuseColor.rgb;
   ${cloth?`// The black pullover reflects a small amount of sky even on
    // the lee side. Keep the print in the original diffuse map.
    dye+=(1.-dye)*mix(.031,.052,exposed)*${rgb('lavender')};`:''}
   outgoingLight=dye*mix(${rgb('lavender')},vec3(1.),exposed);
   ${eyes?`// A single cut reflection of the opal, with no halo.
    vec3 halfway=normalize(vFigureLamp+3.*normalize(vViewPosition));
    float glint=dot(normal,halfway)-.9972;
    float aa=max(fwidth(glint)*.63,.0002);
    outgoingLight=mix(outgoingLight,${rgb('paper')},smoothstep(-aa,aa,glint)*(1.-smoothstep(.01,.04,aa)));`:''}
   #include <opaque_fragment>`);
}

export function lightFigure(material){
 const before=material.onBeforeCompile;
 if(before.figureLight)return;
 const key=material.customProgramCacheKey===Material.prototype.customProgramCacheKey?()=>String(before):material.customProgramCacheKey;
 const kind=material.name==='clothes'||material.name==='body.001'?material.name:'base';
 function draw(shader,renderer){before.call(this,shader,renderer);shade(shader,kind);}
 draw.figureLight=true;
 draw.keepsGeometry=before===Material.prototype.onBeforeCompile||!!before.keepsGeometry;
 draw.keepsPositions=draw.keepsGeometry||!!before.keepsPositions;
 material.onBeforeCompile=draw;
 material.customProgramCacheKey=function(){return key.call(this)+'|figure-light|'+kind;};
 material.toneMapped=false;
}
