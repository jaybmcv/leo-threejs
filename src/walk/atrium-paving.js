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

// The on-axis veneers, compass and brass ring sit on the native slab
// and three thin inlay meshes. All receive one print in deck coordinates.
const optics=`
#define WALK_PLAZA
varying highp vec3 vPlaza;
uniform float plazaY,plazaNight;
uniform vec2 receptionXZ;
uniform sampler2D plazaField,plazaRose;
vec3 promenadeFloor(vec3 under,bool grass){
 vec2 p=vPlaza.xz,du=dFdx(p),dv=dFdy(p),texel=vec2(1./256.,1./128.);
 vec2 field=textureGrad(plazaField,.5+p*texel,du*texel,dv*texel).rg;
 // The 2.64 m avenue steps down to the 1.95 m basalt strip at the
 // forward lifts. Cap it at its actual brass border, including the
 // garden inlay beyond the end of the 256 m light field.
 if(p.x>122.58&&p.x<=148.01&&abs(p.y)<.976){
  float w=max(.0001,.55*length(vec2(du.y,dv.y)));
  return mix(${rgb('ocean')},${rgb('ochre')},smoothstep(.915-w,.915+w,abs(p.y)));
 }
 // Finish the two matching edge courses at the tower thresholds.
 // The 12 mm relief continues past the end of the garden.
 if(p.x>122.58&&p.x<=148.01&&abs(p.y)>=4.874&&abs(p.y)<6.01){
  float w=max(.0001,.55*length(vec2(du.y,dv.y)));
  float steel=abs(abs(p.y)-5.32);
  vec3 stock=mix(${rgb('chalkBlue')},${rgb('ocean')},1.-smoothstep(.085-w,.085+w,steel));
  return mix(stock,${rgb('ochre')},1.-smoothstep(.018-w,.018+w,abs(steel-.154)));
 }
 if(field.r<.3125||p.x< -125.87||p.x>126.9||abs(p.y)>63.7)return under;
 float z=abs(p.y);
 bool mainWay=p.x>=-96.&&p.x<=122.58;
 // Beyond the throw the stock returns to a cool blue. The same
 // light reaches both veneer and slab. Keep the enamel and brass intact.
 float edge=max(.003,.58*fwidth(field.r));
 float keyLight=smoothstep(.8125-edge,.8125+edge,field.r);
 vec3 stone=mix(${rgb('chalkBlue')},${rgb('opal')},keyLight);
 vec2 rose=vec2(10.),desk=p-receptionXZ;
 float radius=length(desk),size=.84;
 float px=max(.0001,length(vec2(du.y,dv.y))*.6);
 if(mainWay&&z<6.1){
  // Inlaid brass marks the two long edges. Keep joints off the
  // central inlay. Let the original compass break the long sightline.
  float throat=.345*clamp((p.x-121.38)/1.2,0.,1.);
  float lane=min(abs(z+throat-1.32)-.039,abs(z-5.32)-.085);
  if(z+throat<1.32)stone=mix(stone,${rgb('sand')},.32);
  stone=mix(stone,${rgb('ocean')},1.-smoothstep(-px,px,lane));
  // A single rule at the boundary keeps the luminous strip clear.
  if(p.x>122.14&&z+throat<1.32){
   float edge=abs(p.x-122.445)-.135,aw=max(.001,.5*length(vec2(du.x,dv.x)));
   stone=mix(stone,${rgb('ocean')},1.-smoothstep(-aw,aw,edge));
  }
  if(p.x<119.){
   size=1.025;
   rose=vec2(mod(p.x+94.,20.)-10.,p.y)/size;
  }
 }else if(grass){
  stone=mix(${rgb('pine')},${rgb('leaf')},.42);
 }else{
  stone=deckPlates(stone,p,1.05,cameraPosition.xz,false);
 }
 if(radius<7.65){
  float rim=abs(radius-7.);
  float aa=max(.0001,.55*fwidth(radius));
  stone=mix(stone,${rgb('ocean')},1.-smoothstep(.399-aa,.399+aa,rim));
  float brass=min(abs(radius-2.44)-.034,abs(rim-.44)-.04);
  stone=mix(stone,${rgb('ochre')},1.-smoothstep(-aa,aa,brass));
  rose=vec2(desk.x+3.31,desk.y)/size;
 }
 if(max(abs(rose.x),abs(rose.y))<1.){
  vec4 coin=textureGrad(plazaRose,rose*.5+.5,du*(.5/size),dv*(.5/size));
  stone=mix(stone,coin.rgb,coin.a);
 }
 // A single contour on the field's zero crossing. As it goes below
 // a screen pixel, the filtered print takes over and retires as one.
 float aa=max(.008,.58*fwidth(field.g));
 // Hold the cut until a texel (125 mm) fits in a pixel. Releasing
 // earlier blurred the crown and stem into two unrelated shapes.
 float shade=mix(smoothstep(.5-aa,.5+aa,field.g),field.g,smoothstep(.123,.39,length(du)+length(dv)));
 vec3 lowTone=grass?stone*.61:min(stone,${rgb('lavender')});
 return mix(stone,lowTone,shade);
}
`;

export function illuminatePaving(facade,d,parts,night,clock,keyLight){
 const shared={plazaRose:{value:compass(true)},
  plazaField:{value:plazaLightField(d,parts,clock,keyLight)},plazaNight:night,plazaY:{value:d.y},
  receptionXZ:{value:new Vector2(WELCOME_COURT.x,WELCOME_COURT.z)}};
 let receivers=0;
 for(const [name,slab] of [['P6_atrium_floor_actual',true],['P6_atrium_gardens',false]]){
  const o=facade.getObjectByName(name);if(!o)continue;
  const original=o.material,m=slab?original:original.clone();
  const before=original.onBeforeCompile.bind(original),key=original.customProgramCacheKey();
  m.onBeforeCompile=(s,r)=>{
   before(s,r);Object.assign(s.uniforms,shared);
   s.vertexShader='varying highp vec3 vPlaza;\n'+s.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\nvPlaza=(modelMatrix*vec4(transformed,1.)).xyz;');
   const gate=slab?'abs(vPlaza.y-plazaY)<.009 && kitPart>243.5 && kitPart<244.5 && kitFaceNormal.y>.5':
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
    #include <colorspace_fragment>`);
  };
  m.onBeforeCompile.desktopRigid=!slab;
  m.customProgramCacheKey=()=>key+'GrandPromenade3'+slab;
  m.needsUpdate=true;o.material=m;receivers++;
 }
 return receivers;
}
