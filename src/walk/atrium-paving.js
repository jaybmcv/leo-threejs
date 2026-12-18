import {rgb} from '../album.js';
import {compass,marquetry,plazaLightField} from './atrium-inlays.js';
import {WELCOME_COURT} from '../v2/atrium-lobby-park.js';
import {theatreLight} from './atrium-theatre.js';
import {ATRIUM_PROMENADE_LAMPS} from '../plan/atrium-v2.js';
import {Vector2} from 'three';

// Shade the actual paving and the actual inlay triangles with the same function.
// Both receive the same reflected sky, occlusion and brass mask at a seam.
// No new floor, polygon offset or change to ground height.
const optics=`
varying highp vec3 vPlaza;
uniform float plazaY,plazaNight;
uniform vec2 receptionXZ;
uniform sampler2D plazaField,plazaWood,plazaRose;
float pHash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);
}
float pNoise(vec2 p){
 vec2 f=fract(p),v=f*f*(3.-2.*f),u=floor(p);
 return mix(mix(pHash(u),pHash(u+vec2(1.,0.)),v.x),
            mix(pHash(u+vec2(0.,1.)),pHash(u+1.),v.x),v.y);
}
float lineAt(float q,float halfWidth,float aa){
 return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(q));
}
vec2 pField(vec2 p){return (p+vec2(128.,64.))/vec2(256.,128.);}
vec3 atriumStone(vec3 old, bool grass){
 vec2 p=vPlaza.xz,du=dFdx(p),dv=dFdy(p);
 vec3 ls=texture2D(plazaField,pField(p)).rgb;
 if(ls.r<.025||p.x< -125.87||p.x>126.9||abs(p.y)>63.7)return old;
 float night=plazaNight,day=1.-night;
 float px=max(.0008,.55*max(length(du),length(dv)));
 vec2 fromDesk=p-receptionXZ;
 float radius=length(fromDesk),z=abs(p.y);
 vec3 view=normalize(cameraPosition-vPlaza);
 float grain=pNoise(p*1.7+.14*pNoise(p*3.2))-.5;
 float broad=pNoise(p*.44);
 float stipple=(pHash(floor(p*360.))-.5)*(1.-smoothstep(.002,.008,px));
 float turf=pNoise(p*.61+grain*.25);
 float shade=ls.r;
 float leaf=ls.b*mix(.53,1.,smoothstep(.3,.7,pNoise(p*6.3+.32*grain)));
 float rim=1.-smoothstep(16.,47.,z);
 // Wide pools follow the projecting bays. The changing height of the void
 // calls for a very soft penumbra rather than a hard screen-space shadow.
 float bay=.5+.5*cos((p.x+.8)*.15);
 float sun=.68+.26*rim+.11*broad-.2*smoothstep(10.,37.,z+bay*9.)-.3*leaf;
 if(grass){
  float pebble=pNoise(p*4.6+grain*.77);
  vec3 lawn=old*vec3(.56,.78,.54)*(.62+.44*turf+.17*grain+.28*pebble);
  lawn*=mix(1.,.54,leaf);
  lawn+=vec3(.067,.072,.01)*smoothstep(.39,.82,pebble)*sun*(1.-night*.55);
  return lawn*shade*(.64+.62*sun-.57*leaf)+vec3(.035,.025,.012)*night*ls.g;
 }
 vec2 slabs=p/vec2(1.36,.86);
 slabs.x+=.5*mod(floor(slabs.y),2.);
 vec2 seam=abs(fract(slabs+.5)-.5)*vec2(1.36,.86);
 float edge=min(seam.x,seam.y);
 float mixTile=pHash(floor(slabs));
 // Pearl stone, faint mineral veining and a narrow, honed arris.
 float vein=1.-smoothstep(.006,.045,abs(fract(.34*p.x+.27*p.y+.29*grain+.14*broad)-.5));
 vec3 ivory=mix(vec3(.64,.545,.442),vec3(.86,.785,.669),mixTile)*(.98+.067*grain+.06*stipple-.042*vein);
 ivory*=1.+.085*lineAt(edge-.011,.004,px*.55)-.29*lineAt(edge,.0039,px*.58);
 vec3 metal=mix(vec3(.56,.274,.06),vec3(1.45,.93,.36),.52+.36*sin(2.8*p.y+.41*p.x+view.z*3.)+.11*grain);
 vec3 ink=vec3(.019,.041,.055)*(1.+.25*grain+.13*stipple);
 vec3 base=ivory;
 if(p.x>=-88. && p.x<=-4. && p.y< -15. && p.y> -26.)base=ivory*vec3(1.02,.87,.71);
 float polish=.76,brass=0.;
 vec2 rose=vec2(10.);
 if(p.x>=-96.&&p.x<=122.58){
  if(z<1.43){
   vec2 u=p.yx/2.5+vec2(.5,0.);
   vec3 wood=textureGrad(plazaWood,u,du.yx/2.5,dv.yx/2.5).rgb;
   base=mix(wood,ink,smoothstep(1.124-px,1.124+px,z));polish=.52;
   if(z>1.341)base=ivory;
   brass=max(lineAt(z-1.135,.012,px),max(lineAt(z-1.23,.008,px),lineAt(z-1.332,.025,px)));
   if(p.x<119.)rose=vec2(mod(p.x+94.,20.)-10.,p.y)/1.025;
  }
  if(z>4.64&&z<6.04){
   float lane=abs(z-5.42);
   base=mix(ink,base,smoothstep(.552-px,.552+px,lane));
   brass=max(brass,max(lineAt(lane-.553,.023,px),lineAt(lane-.485,.006,px)));
  }
 }
 if(radius<7.65){
  float band=abs(radius-7.);
  base=mix(ink,ivory,smoothstep(.438-px,.438+px,band));
  brass=max(lineAt(band-.445,.031,px),lineAt(band-.36,.007,px));
  brass=max(brass,max(lineAt(radius-2.44,.018,px),lineAt(radius-2.65,.01,px)));
  float arc=atan(fromDesk.y,fromDesk.x)*7.639437;
  if(radius>2.38&&radius<2.71)brass=max(brass,lineAt(fract(arc+.5)-.5,.036,px));
  if(radius>6.81&&radius<7.19)brass=max(brass,lineAt(fract(arc+.5)-.5,.011,px));
  rose=vec2(fromDesk.x+3.31,fromDesk.y)/.84;
 }
 base=mix(base,metal,brass);
 if(max(abs(rose.x),abs(rose.y))<1.){
  vec4 coin=textureGrad(plazaRose,rose*.5+.5,du*.5,dv*.5);
  base=mix(base,coin.rgb,coin.a);brass=max(brass,coin.a*coin.r);
 }
 // Project the long skylight and lit cornices into the polished surface.
 // The reflection is view dependent, with a broader lobe as the eye falls.
 vec2 ray=-view.xz/max(.095,view.y);
 vec2 sky=p+ray*59.6;
 float open=(1.-smoothstep(9.,19.,abs(sky.y)))*(1.-smoothstep(117.,164.,abs(sky.x)));
 float rib=smoothstep(.0,.13,abs(fract((sky.x-10.)/12.36)-.5));
 vec3 lit=mix(vec3(.123,.103,.097),vec3(.967,.884,.813),day);
 vec3 blue=mix(vec3(.035,.074,.15),vec3(.50,.716,1.04),day);
 vec3 honey=vec3(1.,.633,.268);
 float gloss=.27+.73*pow(1.-max(0.,view.y),2.);

 // Trace the reflected sight line up to the nearest long wall or end
 // gallery. The penumbra widens with reflected height and surface grain.
 float hitSide=(max(36.,z+4.)-sign(ray.y)*p.y)/max(abs(ray.y),.003);
 float hitEnd=(124.-sign(ray.x)*p.x)/max(abs(ray.x),.003);
 float hit=max(0.,min(hitSide,hitEnd));
 float h=min(hit,75.)+.61*grain+.18*mixTile;
 // A brushed finish retains the nearest toe lights and blends the upper
 // galleries into a single colour field. A periodic reflection all the way
 // up the wall would resolve as a moving grate at grazing incidence.
 float clarity=1.-smoothstep(1.2,13.,hit);
 float row=abs(fract(.25*h+.043)-.5);
 float aa=min(.53,max(.21,.17*fwidth(h))+.0061*hit);
 float ribbon=(1.-smoothstep(0.,aa,row))*min(1.,.15/aa)*clarity;
 vec2 wall=p+ray*hit;
 float advance=hitSide<hitEnd?wall.x:wall.y;
 float pocket=pNoise(vec2(advance*.21,3.2)+grain*.021);
 float halo=smoothstep(.23,.91,pocket)*(1.-smoothstep(21.,59.,hit));
 float ribbonGlow=halo*(.45+.41*clarity)+.15*ribbon;
 float pier=abs(fract(dot(p+ray*h,vec2(.128,.093)))-.5);
 float warmth=.63+.37*smoothstep(.04,.4,pier);
 // The four opal standards, desk toe light and plinths have fixed footprint
 // coordinates. Projecting by their actual height gives a soft moving image.
 float lamps=0.,feet=0.;
 if(radius<17.){
  vec2 lamp=abs(fromDesk+ray*3.79)-vec2(3.74767);
  vec2 tail=abs(fromDesk+ray*3.61)-vec2(3.74767);
  lamps=.86*exp(-6.4*dot(lamp,lamp))+.34*exp(-1.08*dot(tail,tail));
  feet=exp(-9.*abs(length(fromDesk+ray*.074)-1.92));
 }
 vec3 plume=texture2D(plazaField,pField(p+ray*.16)).rgb;
 float wisp=smoothstep(.39,.94,plume.g)*(1.-smoothstep(.55,.98,plume.r));
 float edgeGlow=(1.-smoothstep(0.,.58,abs(z-4.72)))*ls.g;
 float shadow=mix(.129,1.,shade);
 vec3 reflectance=blue*(.075+.86*open*(.72+.28*rib)) + honey*(.044+(.38+.12*night)*warmth*ribbonGlow*(.45+.55*smoothstep(.8,2.5,z))+.18*ls.g+.29*edgeGlow);
 reflectance*=.84+.16*grain+.08*mixTile;
 vec3 shine=reflectance*(gloss*polish+.31*brass)*(.85-.54*leaf);
 vec3 bounce=base*honey*ls.g*(.3+.42*night);
 vec3 result=(base*sun*lit+bounce+shine)*shadow;
 result+=honey*ls.g*(night*.123+.024);
 result+=honey*(.36+.68*night)*(lamps+.69*feet+.26*wisp);
 // Broad daylight pools under the glazed spine and one diffuse mirror
 // image under each bank of planters. The penumbra travels with the eye.
 vec2 low=p+ray*.63;
 vec2 reflected=texture2D(plazaField,pField(low)).rg;
 float skirt=(1.-smoothstep(.25,.89,reflected.r))*gloss;
 result*=1.-.245*skirt;
 result+=honey*gloss*(.10+.13*night)*reflected.g*skirt;
 result+=vec3(1.,.74,.465)*sun*day*(.079+.176*gloss)*max(0.,1.-leaf)*ls.g;
 result+=metal*brass*(.03+.105*night);
 // The promenade standards stand at the water's edge. Project their
 // diffusers into the floor from the actual eye, using the same placement
 // list as the fittings, including gaps at the bridge and seating bays.
 float shore=smoothstep(1.,12.,p.x)*(1.-smoothstep(113.,124.,p.x))*(1.-smoothstep(5.,11.,z));
 if(shore>0.){
  vec2 bulb=p+ray*(.82+.048*grain);
  float band=1.-smoothstep(.12,.56,abs(bulb.y+5.75+.085*grain));
  float along=1000.;
  ${ATRIUM_PROMENADE_LAMPS.map(({x})=>'along=min(along,abs(bulb.x-'+x.toFixed(1)+'));').join('\n  ')}
  float glint=band*(1.-smoothstep(.08,.65+.14*abs(ray.x),along));
  result*=mix(vec3(1.),vec3(.59,.77,.96),shore*night);
  result+=vec3(1.,.48,.115)*glint*gloss*shore*(.19+night*1.35)*(.84+.32*grain);
 }
 result*=1.-.16*leaf;
 return result;
}
`;

export function illuminatePaving(facade,d,parts,night){
 const shared={plazaWood:{value:marquetry()},plazaRose:{value:compass()},
  plazaField:{value:plazaLightField(d,parts)},plazaNight:night,plazaY:{value:d.y},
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
    'abs(vPlaza.y-plazaY-.012)<.002 && ((vPlaza.x>=-96. && vPlaza.x<122.58 && abs(vPlaza.z)<6.02) || abs(length(vPlaza.xz-receptionXZ)-7.)<.5)';
   s.fragmentShader=optics+(slab?'':theatreLight+'\n')+s.fragmentShader.replace('#include <opaque_fragment>',`
    if(${gate})outgoingLight=atriumStone(outgoingLight,${slab?'vColor.g>vColor.r':'false'});
    ${slab?'':`if(vPlaza.x>66.27&&vPlaza.z>8.33&&vPlaza.x<120.1&&vPlaza.z<51.75
        && vPlaza.y>plazaY-.001 && vPlaza.y<plazaY+1.01
        && vColor.r>.243 && vColor.r<.689 && vColor.r>1.54*vColor.g && vColor.g>1.45*vColor.b)
      outgoingLight=timberTone(outgoingLight,vColor.rgb);`}
    #include <opaque_fragment>`).replace('#include <colorspace_fragment>',`// Follow the crown of the existing central path. Leave the planted
// margins, fountains and theatre beyond the registered pavement alone.
 if(abs(vPlaza.y-plazaY)<.032&&abs(vPlaza.z)<6.04&&vPlaza.x>-106.&&vPlaza.x<123.){
  vec2 q=vPlaza.xz;
  float z=abs(q.y);
  float d=abs(mod(q.x+.46*q.y,17.)-8.5);
  float cut=smoothstep(5.,5.+max(fwidth(q.x+.46*q.y),.001),d);
  vec3 c=mix(${rgb('paper')},${rgb('lavender')},cut);
  if(z<1.26)c=mix(${rgb('sand')},${rgb('cedar')},cut);
  if(abs(z-1.32)<.069||abs(z-5.32)<.085)c=${rgb('ocean')};
  float line=abs(mod(q.x+2.5,5.)-2.5)/max(.001,fwidth(q.x));
  gl_FragColor.rgb=mix(c,${rgb('ink')},.55*(1.-smoothstep(.05,1.,line)));
 }
    #include <colorspace_fragment>`);
  };
  m.onBeforeCompile.desktopRigid=!slab;
  m.customProgramCacheKey=()=>key+'GrandPromenade2'+slab;
  m.needsUpdate=true;o.material=m;receivers++;
 }
 return receivers;
}
