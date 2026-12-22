// The finish also carries the picking colours used to identify the
// beds, palms, flowerpots and parasols. Read the authors' dye at the
// vertex. Never bake this relief back into their source colours.
import * as T from 'three';
import {rgb,inkScale} from '../album.js';
import {KEEL_KEY} from './keel-club-lantern.js';

export function keelShell(dyes){
 const test=role=>{
  const q=new T.Color(dyes[role]).toArray().map(x=>x.toFixed(6));
  return `all(lessThan(abs(color-vec3(${q})),vec3(.00002)))`;
 };
 const both='varying vec3 vClubFace;varying float vKeelPaper;varying vec3 vClubAt;\n';
 const classify=both+`
 vec3 stamp(){
  // Keep the white line paint, clear colour fields on individual
  // courts, brass and the insulated blue faces under the water.
  if(${test('line')})return ${rgb('opal')};
  if(${test('court')})return mix(${rgb('cedar')},${rgb('clay')},.26);
  if(${test('machine')})return mix(${rgb('sky')},${rgb('ocean')},.38);
  if(${test('tennisRun')})return ${rgb('ocean')};
  if(${test('bar')})return ${rgb('claret')};
  if(${test('brass')})return mix(${rgb('ochre')},${rgb('clay')},.38);
  if(${test('cushion')})return ${rgb('teal')};
  if(${test('cabana')})return mix(${rgb('heather')},${rgb('paper')},.38);
  if(${test('lining')}){vKeelPaper=2.;return ${rgb('paper')};}
  if(${test('curtain')}){vKeelPaper=3.;return ${rgb('opal')};}
  if(${test('island')}){vKeelPaper=1.;return ${rgb('porcelain')};}
  if(${test('shaft')}){vKeelPaper=1.;return ${rgb('flight')};}
  if(min(color.r,min(color.g,color.b))>.53){vKeelPaper=1.;return ${rgb('paper')};}
  return color;
 }`;
 const m=new T.MeshBasicMaterial({name:'Keel_club_finish',vertexColors:true,side:T.DoubleSide,toneMapped:false});
 m.onBeforeCompile=s=>{
  s.uniforms.kPen=inkScale;
  s.vertexShader=classify+'\n'+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
   vKeelPaper=0.; vClubFace=normal;vClubAt=position;vColor.rgb=stamp();`);
  s.fragmentShader=both+'uniform float kPen;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 n=normalize(gl_FrontFacing?vClubFace:-vClubFace);
   vec3 key=vec3(-${KEEL_KEY.dx},1.,-${KEEL_KEY.dz});
   float flank=dot(n,key);
   vec3 dye=diffuseColor.rgb;
   vec3 shade=vKeelPaper>.5?${rgb('lavender')}:mix(dye,${rgb('shade')},.55);
   // One shadow return. Reserve the wine undersides of the bar,
   // treads and roofs for surfaces that genuinely face the ground.
   if(n.y<-.64)diffuseColor.rgb=mix(${rgb('claret')},${rgb('violet')},.16);
   else if(flank<.58)diffuseColor.rgb=shade;
   // The canvas catches its hem cord, clear of the skirt above it.
   if(vKeelPaper>2.5&&vClubAt.y>-47.48&&vClubAt.y< -45.05&&abs(n.y)<.36){
    float h=vClubAt.y+47.5;
    float hem=abs(h-.27)-.058;
    float a=max(.0001,fwidth(h));
    vec3 fabric=diffuseColor.rgb;
    float nearFace=1.-smoothstep(10.,30.,distance(cameraPosition,vClubAt));
    float seam=1.-smoothstep(.12*kPen,1.09*kPen,abs(hem-.067)/a);
    fabric=mix(fabric,${rgb('weft')},.96*(1.-smoothstep(-a,a,hem)));
    fabric=mix(fabric,${rgb('ink')},seam*.82);
    diffuseColor.rgb=mix(diffuseColor.rgb,fabric,nearFace);
   }
   // The folded hull is joined to the same 36 m cross-frame
   // stations as the opal. A hairline on the upright liner only.
   if(vKeelPaper>1.5&&vKeelPaper<2.5){
    vec3 P=vClubAt;
    float web=abs(mod(P.x+24.,36.)-18.);
    float joint=abs(mod(P.y+46.85,3.4)-1.7);
    vec2 gap=vec2(web,joint)/max(vec2(.0001),fwidth(P.xy));
    float seam=1.-smoothstep(.06*kPen,1.02*kPen,min(gap.x,gap.y));
    float fade=1.-smoothstep(13.,30.,distance(cameraPosition,P));
    diffuseColor.rgb=mix(diffuseColor.rgb,${rgb('ink')},.65*fade*seam);
   }
  `);
 };
 m.customProgramCacheKey=()=>'keel-folds';
 return m;
}
