// The finish also carries the picking colours used to identify the
// beds, palms, flowerpots and parasols. Read the authors' dye at the
// vertex. Never bake this relief back into their source colours.
import * as T from 'three';
import {rgb,inkScale} from '../album.js';
import {KEEL_KEY} from './keel-club-lantern.js';

const courtArt=`
// One flat court. Dimensions follow the two posts, the old 70 mm
// lines and the 6.75 m arc, but the paint has no depth step to ink.
float clubFieldBox(vec2 p,vec2 halfSize){
 vec2 d=abs(p)-halfSize;return max(d.x,d.y);
}
float clubPigment(float d){
 float aa=max(.0005,.62*fwidth(d));
 return 1.-smoothstep(-aa,aa,d);
}
float clubLine(float d){
 // Filter each side of the stripe before their screen footprints meet.
 float w=max(.0005,fwidth(d));
 return clamp((.035-abs(d))/w+.5,0.,min(1.,.07/w));
}
vec3 hoopsPrint(vec2 p,vec3 clay){
 vec2 q=abs(p);
 float baseline=clubFieldBox(p,vec2(14.5,7.5));
 float centre=length(p);
 float line=max(clubLine(baseline),clubLine(centre-1.8));
 line=max(line,clubLine(p.x)*clubPigment(q.y-7.5));
 float lane=clubFieldBox(vec2(q.x-11.6,p.y),vec2(2.9,2.45));
 // Join the straight return at the same end of the arc.
 float cut=12.925-sqrt(6.75*6.75-6.6*6.6);
 float arc=length(vec2(q.x-12.925,p.y))-6.75;
 float three=q.x>=cut?q.y-6.6:arc;
 line=max(line,max(clubLine(lane),clubLine(three)*clubPigment(q.x-14.5)));

 // The two halves of 01 face the starboard sideline. Keep the
 // white centre line between the digits, clear of both edges.
 p.y=-p.y;
 vec2 b=abs(p-vec2(-.67,0.));
 float zero=max(max(b.x-.49,b.y-.95),b.x+b.y-1.21);
 b=abs(p-vec2(.76,0.));
 float one=max(b.x-.19,b.y-.95);
 float head=clubFieldBox(p-vec2(.5,.765),vec2(.25,.185));
 float foot=clubFieldBox(p-vec2(.76,-.77),vec2(.49,.18));
 float numeral=clubPigment(min(abs(zero+.155)-.155,min(one,min(head,foot))));
 // Keep the fired clay in the key and the same varnish at the rim.
 float zone=clubPigment(abs(lane+.166)-.081);
 vec3 face=mix(clay,${rgb('garnet')},zone);
 vec3 pigment=mix(face,${rgb('garnet')},clubPigment(centre-1.80));
 // Chalk on the dark boss, varnished port lines on maple.
 vec3 mark=mix(${rgb('garnet')},${rgb('opal')},clubPigment(centre-1.79));
 return mix(pigment,mark,max(line,numeral));
}
`;

export function keelShell(dyes,tower){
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
  if(${test('court')}){vKeelPaper=4.;return mix(${rgb('roseClay')},${rgb('paper')},.554);}
  if(${test('machine')})return mix(${rgb('sky')},${rgb('ocean')},.38);
  if(${test('tennisRun')})return ${rgb('ocean')};
  if(${test('bar')})return ${rgb('oak')};
  if(${test('brass')})return mix(${rgb('ochre')},${rgb('clay')},.38);
  if(${test('cushion')})return ${rgb('teal')};
  if(${test('cabana')}){vKeelPaper=2.75;return ${rgb('paper')};}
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
   vKeelPaper=0.; vClubFace=normal;vClubAt=position;vColor.rgb=stamp();
   if(${test('slide')}||${test('slideTube')}||(abs(position.x-${tower.x.toFixed(2)})<4.2&&abs(position.z)>${(tower.deckCentre-4.2).toFixed(2)}&&position.y>=${tower.level.toFixed(2)}))vKeelPaper=-1.;`);
  s.fragmentShader=both+courtArt+'uniform float kPen;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 n=normalize(gl_FrontFacing?vClubFace:-vClubFace);
   vec3 key=vec3(-${KEEL_KEY.dx},1.,-${KEEL_KEY.dz});
   float flank=dot(n,key);
   vec3 dye=diffuseColor.rgb;
   vec3 shade=vKeelPaper>.5?${rgb('lavender')}:mix(dye,${rgb('shade')},.55);
   // One shadow return. Reserve the wine undersides of the bar,
   // treads and roofs for surfaces that genuinely face the ground.
   // A lined canvas. Light filters through the vertical sheet,
   // with a hard return under the wooden batten and under the roof.
   if(vKeelPaper>2.6&&vKeelPaper<2.9){
    if(n.y<-.6||(vClubAt.y>-45.41&&vClubAt.y<-45.218&&abs(n.y)<.2))
     diffuseColor.rgb=${rgb('lavender')};
   }
   else if(n.y<-.64){
    // The flumes continue all the way to the water. Carry
    // their return with the wall of the tube through every bend.
    diffuseColor.rgb=vKeelPaper<-.5?${rgb('lavender')}:mix(${rgb('claret')},${rgb('violet')},.16);
   }
   else if(flank<.58)diffuseColor.rgb=shade;
   if(vKeelPaper>3.5)diffuseColor.rgb=hoopsPrint(vClubAt.xz+vec2(56.,0.),dye);
   // Across the river group the folded steps, postwork and hull
   // into one distant plane. Use radial distance so turning the
   // camera leaves the value of the end wall alone.
   vec3 rel=vClubAt-cameraPosition;
   float span=dot(rel,rel);
   float farSide=.43*smoothstep(576.,6241.,span)+.48*smoothstep(2304.,18496.,span);
   diffuseColor.rgb=mix(diffuseColor.rgb,${rgb('sky')},farSide);
   // The canvas catches its hem cord, clear of the skirt above it.
   if(vKeelPaper>2.5&&vKeelPaper<3.5&&vClubAt.y>-47.48&&vClubAt.y< -45.05&&abs(n.y)<.36){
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
