import {padVary,padInk} from './ship-lake-lilies.js';
import {ATRIUM_TIMBER_DECKS,ATRIUM_ZONES,phase6ParkPath} from '../plan/atrium-v2.js';
import {dialPrint,dialGLSL} from './cast-tone.js';
import {plateLines} from './bridge-paint.js';
import {rgb} from '../album.js';
import {compass,plazaLightField} from './atrium-inlays.js';
import {WELCOME_COURT} from '../v2/atrium-lobby-park.js';
import {theatreLight} from './atrium-theatre.js';
import {Vector2} from 'three';

// At the scale of the path a blade only covers a fraction of a pixel.
// Resolve its colour against the turf, without writing hundreds of isolated
// tips into the depth contour. Keep the gardener's growth, shade and spacing.
export function lawnCoverage(lawn){
 const m=lawn?.material;
 if(!m||m.name!=='Voyager_short_grass')return;
 const before=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();
 m.transparent=true;m.depthWrite=false;m.forceSinglePass=true;
 lawn.renderOrder=-3;
 m.onBeforeCompile=(s,r)=>{
  before(s,r);
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   #include <opaque_fragment>
   // View-plane width of a pixel in metres. Use the projected width
   // of a 12 mm blade, independent of which way it happens to face.
   float widthM=abs(dFdx(vViewPosition.x/vViewPosition.z)*vViewPosition.z);
   gl_FragColor.a*=1.-smoothstep(.0038,.0108,widthM);`);
 };
 m.customProgramCacheKey=()=>key+'LawnCoverage';
 m.needsUpdate=true;
}

// The two table decks sit 30 mm above the court. Use the same cast
// coordinate as the stone in the open plank seams. The existing wood
// grain stays local to each board. Only its value steps down in shade.
const tableDecks=ATRIUM_TIMBER_DECKS.map(({x0,x1,z0,z1})=>
 `(vPlaza.x>${x0-0.01}&&vPlaza.x<${x1+0.01}&&vPlaza.z>${z0-0.01}&&vPlaza.z<${z1+0.16})`).join('||');

const padColour=`
 if(abs(vPlaza.y-plazaY+.003)<.00084&&vPlaza.z< -6.&&vPlaza.x>3.9&&vPlaza.x<120.1&&vColor.g>1.38*vColor.r){
  gl_FragColor.rgb=lily(vColor.g>.32,.30934);
 }
`;
// The on-axis veneers, compass and brass ring sit on the native slab
// and three thin inlay meshes. All receive one print in deck coordinates.
// A flush stone gutter along the front of Voyager Park. Return it
// on both sides as far as the mouth of the winding path. These
// are the same boundaries as the paved cut-outs and blade sampler.
const [west,east,,avenue]=ATRIUM_ZONES.find(z=>z.id==='atrium6-park').bounds;
const path=phase6ParkPath();
const parkAxis=((east+west)*.5).toFixed(2);
function threshold(end){
 const x=end(...path.map(p=>p[0]));
 return Math.max(...path.filter(p=>p[0]===x).map(p=>p[1])).toFixed(3);
}
const optics=`
#define WALK_PLAZA
${dialGLSL}
varying highp vec3 vPlaza;
uniform float plazaY,plazaNight;
uniform vec2 receptionXZ;
uniform sampler2D plazaField,plazaRose;
vec3 promenadeFloor(vec3 under,bool grass){
 vec2 p=vPlaza.xz,du=dFdx(p),dv=dFdy(p),texel=vec2(1./256.,1./128.);
 vec2 field=textureGrad(plazaField,.5+p*texel,du*texel,dv*texel).rg;
 // The dry deck and the stall courts are the same warm stone. The
 // skylight raises it one step to paper and leaves the casts lavender.
 vec3 stone=${rgb('vellum')};
 // Carry the full-width framing out to the lift doors. This portion
 // of the native inlay runs beyond the right edge of the light atlas.
 float z=abs(p.y);
 bool atLifts=p.x>122.58&&p.x<=148.01;
 bool mainWay=p.x>=-96.&&p.x<=148.01;
 if(!(atLifts&&z<6.01)&&(field.r<.3125||p.x< -125.87||p.x>126.9||z>63.7))return under;
 float edge=max(.003,.58*fwidth(field.r));
 float keyLight=smoothstep(.8125-edge,.8125+edge,field.r);
 stone=mix(stone,${rgb('paper')},keyLight);
 vec2 rose=vec2(10.),desk=p-receptionXZ;
 float radius=length(desk),size=.84;
 float px=max(.0001,length(vec2(du.y,dv.y))*.6);
 if(mainWay&&z<6.01){
  // The stone course tapers the last 1.2 m down from 2.64 to 1.95 m.
  // Return both brass fillets along the tapered edge. No crossbar.
  float turn=clamp((p.x-121.38)/1.2,0.,1.);
  float lane=z+.345*turn-1.32;
  float w=px;
  if(turn>0.&&turn<1.)w=max(.0001,.6*length(vec2(du.y,dv.y)*sign(p.y)+.2875*vec2(du.x,dv.x)));
  vec3 body=atLifts?mix(${rgb('garnet')},${rgb('roseClay')},.72*keyLight):mix(${rgb('sand')},${rgb('warmPool')},keyLight);
  stone=mix(body,stone,smoothstep(-w,w,lane));
  vec3 binding=atLifts?${rgb('walnut')}:${rgb('cedar')};
  stone=mix(stone,binding,(1.-smoothstep(.086-w,.086+w,abs(lane+.04)))*min(1.,.16/w));
  float welt=abs(lane+.071);
  stone=mix(stone,${rgb('ochre')},(1.-smoothstep(.031-w,.031+w,welt))*min(1.,.06/w));
  // Only a cross joint can meet the inlay. Cut the neighbouring
  // paving to the long edging, including the approach to the lifts.
  float border=abs(z-5.32);
  if(z>5.32)stone=deckPlates(stone,p,.8,cameraPosition.xz,false);
  stone=mix(stone,${rgb('ocean')},(1.-smoothstep(.083-px,.083+px,border))*min(1.,.16/px));
  stone=mix(stone,${rgb('oak')},(1.-smoothstep(.021-px,.021+px,abs(border-.138)))*min(1.,.042/px));
  if(p.x<119.){
   size=1.025;
   rose=vec2(mod(p.x+94.,20.)-10.,p.y)/size;
  }
 }else if(grass){
  stone=mix(${rgb('pine')},${rgb('leaf')},.42);
 }else{
  stone=deckPlates(stone,p,.8,cameraPosition.xz,false);
 }
 // Only on the stone outside the actual lawn. Leave the
 // walkable path, live blades and the grass itself alone.
 vec2 curb=vec2(abs(p.x-(${parkAxis}))-${((east-west)*.5).toFixed(2)},p.y-(${avenue.toFixed(2)}));
 float joint=max(curb.x,curb.y);
 float mouth=p.x<${parkAxis}?${threshold(Math.min)}:${threshold(Math.max)};
 vec2 along=sign(p.x-(${parkAxis}))*vec2(du.x,dv.x),across=vec2(du.y,dv.y);
 float width=max(.0002,length(curb.x>curb.y?along:across));
 float gauge=.6*width;
 if(joint>-.012&&joint<.34&&p.y>=mouth){
  float edging=1.-smoothstep(.207-gauge,.207+gauge,joint);
  float d=min(joint-.061,.202-joint);
  vec3 sill=mix(${rgb('ocean')},${rgb('linen')},smoothstep(-gauge,gauge,d));
  // The diagonal can run almost along the line of sight. Its
  // own footprint differs from either straight edge by several pixels.
  float cut=min(abs(joint-.063),abs(joint-.196))/width;
  float mitre=abs(curb.x-curb.y)/max(.0002,length(along-across));
  float ink=1.-smoothstep(.06,1.12,min(cut,mitre));
  stone=mix(stone,mix(sill,${rgb('ink')},ink),edging*(1.-smoothstep(.029,.13,gauge)));
 }
 if(radius<7.65){
  float rim=abs(radius-7.);
  float aa=max(.0001,.55*fwidth(radius));
  stone=mix(stone,${rgb('ocean')},1.-smoothstep(.399-aa,.399+aa,rim));
  float brass=min(abs(radius-2.44)-.034,abs(rim-.44)-.04);
  stone=mix(stone,${rgb('ochre')},1.-smoothstep(-aa,aa,brass));
  rose=vec2(desk.x+3.31,desk.y)/size;
 }
 float roseInk=0.;
 if(max(abs(rose.x),abs(rose.y))<1.){
  vec4 coin=textureGrad(plazaRose,rose*.5+.5,du*(.5/size),dv*(.5/size));
  stone=mix(stone,coin.rgb,coin.a);
  roseInk=coin.a;
 }
 // A single contour on the field's zero crossing. As it goes below
 // a screen pixel, the filtered print takes over and retires as one.
 float aa=max(.008,.58*fwidth(field.g));
 // Hold the cut until a texel (125 mm) fits in a pixel. Releasing
 // earlier blurred the crown and stem into two unrelated shapes.
 float shade=mix(smoothstep(.5-aa,.5+aa,field.g),field.g,smoothstep(.123,.39,length(du)+length(dv)));
 // Carry the shade across the brass and the russet binding.
 // Match the value of the stock below it instead of clipping
 // separate channels, which turned the gold stripe green.
 float stock=dot(stone,vec3(.213,.715,.072));
 vec3 lowTone=grass?stone*.61:${rgb('lavender')}*min(1.,1.76*stock);
 return mix(stone,mix(lowTone,shadeDial(stone),roseInk),shade);
}
`;

export function illuminatePaving(facade,d,parts,night,clock,keyLight){
 dialPrint.value=compass(true);
 const shared={plazaRose:dialPrint,
  plazaField:{value:plazaLightField(d,parts,clock,keyLight)},plazaNight:night,plazaY:{value:d.y},
  receptionXZ:{value:new Vector2(WELCOME_COURT.x,WELCOME_COURT.z)}};
 let receivers=0;
 for(const [name,slab] of [['P6_atrium_floor_actual',true],['P6_atrium_gardens',false]]){
  const o=facade.getObjectByName(name);if(!o)continue;
  const original=o.material,m=slab?original:original.clone();
  // The reduced phone deck has no shipPart stream. This single named
  // floor carries only the native paving. The deck mask and height
  // still bound the print. Never relax the tag test on merged stock.
  const pavingOnly=slab&&!o.geometry.hasAttribute('shipPart');
  const before=original.onBeforeCompile.bind(original),key=original.customProgramCacheKey();
  m.onBeforeCompile=(s,r)=>{
   before(s,r);Object.assign(s.uniforms,shared);
   s.vertexShader='varying highp vec3 vPlaza;\n'+s.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\nvPlaza=(modelMatrix*vec4(transformed,1.)).xyz;');
   if(!slab){
    s.vertexShader=padVary+s.vertexShader.replace('#include <project_vertex>',
     '#include <project_vertex>\nvPad=vec3(2.*length(uv-.5),uv-.5);');
    s.fragmentShader=padVary+padInk+s.fragmentShader;
   }
   const gate=pavingOnly?'abs(vPlaza.y-plazaY)<.009':
    slab?'abs(vPlaza.y-plazaY)<.009 && kitPart>243.5 && kitPart<244.5 && kitFaceNormal.y>.5':
    'abs(vPlaza.y-plazaY-.012)<.002 && ((vPlaza.x>=-96. && vPlaza.x<122.58 && abs(vPlaza.z)<6.02) || (vPlaza.x>=122.58 && vPlaza.x<148.01 && (abs(vPlaza.z)<.976 || (abs(vPlaza.z)>=4.874 && abs(vPlaza.z)<6.01))) || abs(length(vPlaza.xz-receptionXZ)-7.)<.5)';
   s.fragmentShader=plateLines+optics+(slab?'':theatreLight+'\n')+s.fragmentShader.replace('#include <opaque_fragment>',`
    ${slab?'':`if(vPlaza.x>66.27&&vPlaza.z>8.33&&vPlaza.x<120.1&&vPlaza.z<51.75
        && vPlaza.y>plazaY-.001 && vPlaza.y<plazaY+1.01
        && vColor.r>.243 && vColor.r<.689 && vColor.r>1.54*vColor.g && vColor.g>1.45*vColor.b)
      outgoingLight=timberTone(outgoingLight,vColor.rgb);`}
    #include <opaque_fragment>`).replace('#include <colorspace_fragment>',`
    if((${gate})||(abs(vPlaza.y-plazaY)<.032&&abs(vPlaza.z)<6.04&&vPlaza.x>-106.&&vPlaza.x<123.)){
     gl_FragColor.rgb=promenadeFloor(gl_FragColor.rgb,${slab?'vColor.g>vColor.r&&abs(vPlaza.z)>6.04':'false'});
    }
    ${slab?'':`if(abs(vPlaza.y-plazaY-.03)<.001&&(${tableDecks})){
     float cover=texture2D(plazaField,.5+vPlaza.xz*vec2(1./256.,1./128.)).g;
     float aa=max(.008,.58*fwidth(cover));
     vec3 wood=gl_FragColor.rgb;
     gl_FragColor.rgb=mix(wood,wood*${rgb('lavender')},smoothstep(.5-aa,.5+aa,cover));
    }`}
    ${slab?'':padColour}
    #include <colorspace_fragment>`);
  };
  m.onBeforeCompile.desktopRigid=!slab;
  m.customProgramCacheKey=()=>key+'GrandPromenade4'+(pavingOnly?'paving':slab);
  m.needsUpdate=true;o.material=m;receivers++;
 }
 return receivers;
}
