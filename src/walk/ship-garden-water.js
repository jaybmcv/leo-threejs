import {rgb} from '../album.js';
import {dressWaterfalls} from './ship-waterfall.js';
import * as T from 'three';
import {seed} from './arrival-botany.js';

// Tileable, filtered slopes sampled at two independent scales. The shader
// runs on the existing shoreline geometry and never renders a reflection pass.
function rippleTexture(){
 const size=256,bytes=new Uint8Array(size*size*4),rnd=seed(906),waves=[];
 for(let i=0;i<16;i++){const k=(i+1)*.59+.65,angle=rnd()*Math.PI*2;waves.push([Math.round(k*Math.cos(angle))||1,Math.round(k*Math.sin(angle)),rnd()*6.28,1.6/(4+i)]);}
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){let dx=0,dz=0,h=0;
  for(const [a,b,f,w] of waves){const q=(x*a+y*b)/size*Math.PI*2+f,n=Math.cos(q)*w,mag=Math.hypot(a,b);dx+=a/mag*n;dz+=b/mag*n;h+=Math.sin(q)*w;}
  const i=(y*size+x)*4;bytes[i]=T.MathUtils.clamp(128+dx*121,0,255);bytes[i+1]=T.MathUtils.clamp(128+dz*121,0,255);bytes[i+2]=T.MathUtils.clamp(128+h*84,0,255);bytes[i+3]=255;
 }
 const map=new T.DataTexture(bytes,size,size);map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;return map;
}
let slopes;
export function animateGardenWater(objects,report){
 const spa=o=>o.name==='P4_pool_water'&&o.userData.ownerRuns?.length&&o.userData.ownerRuns.every(r=>r.room==='d05-new-4');
 const u={value:0},night={value:0},seen=new Set(),geos=new Set(),rx=/^(?:(?:P6|V2)_distant_)?(?:P6_lake_water|Blossom_pond_water|Zen_pond_water|Keel_club_water|Keel_club_lagoon)$/;
 for(const o of objects)if(o.isMesh&&rx.test(o.name))geos.add(o.geometry);
 for(const o of objects){
  if(!o.isMesh||!(spa(o)||rx.test(o.name)||geos.has(o.geometry))||!o.material||Array.isArray(o.material))continue;
  if(spa(o))o.material=new T.MeshStandardMaterial({color:0x37998c,roughness:.32});
  if(seen.has(o.material))continue;
  const mat=o.material,base=mat.onBeforeCompile,key=mat.customProgramCacheKey.bind(mat),pool=spa(o)||/Keel_club_/.test(o.name+mat.name),pond=/pond_water/.test(o.name+mat.name),lake=/P6_lake_water$/.test(o.name);seen.add(mat);
  slopes??=rippleTexture();
  mat.onBeforeCompile=function(s,renderer){
   base.call(this,s,renderer);const surf=s.fragmentShader.includes('float surfF=');s.uniforms.gardenWaterTime=u;s.uniforms.gardenNight=night;s.uniforms.gardenSlopes={value:slopes};
   s.vertexShader='varying vec3 vGardenSurface;\n'+s.vertexShader.replace('#include <project_vertex>',`#ifdef USE_INSTANCING
vGardenSurface=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
#else
vGardenSurface=(modelMatrix*vec4(transformed,1.)).xyz;
#endif
#include <project_vertex>`);
   s.fragmentShader='varying vec3 vGardenSurface;uniform sampler2D gardenSlopes;uniform float gardenWaterTime,gardenNight;\n'+s.fragmentShader;
   if(lake){
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 cell=vGardenSurface.xz/vec2(5.4,1.18);
     float row=floor(cell.y);
     vec2 d=abs(vec2(fract(cell.x+.37*row+.04*sin(gardenWaterTime*.5+row))-.5,fract(cell.y)-.5));
     float width=max(.001,.43*length(fwidth(cell)));
     float span=max(d.y-.044,d.x+.23*d.y-.34+.12*sin(row));
     float glint=1.-smoothstep(-width,width,span);
     float bank=abs(vGardenSurface.x-60.)+.49*sin(cell.y*.6);
     vec3 pool=bank<3.?${rgb('pine')}:${rgb('teal')};
     pool=mix(pool,${rgb('frost')},glint*.66);
     outgoingLight=mix(pool,${rgb('ocean')},gardenNight*.74);
     diffuseColor.a=.95;
     #include <opaque_fragment>`);
    return;
   }
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`vec2 surfaceXZ=vGardenSurface.xz;
float sec=gardenWaterTime;
vec3 a=texture2D(gardenSlopes,surfaceXZ*.116+vec2(sec*.009,sec*.004)).rgb;
vec3 b=texture2D(gardenSlopes,mat2(.78,-.626,.626,.78)*surfaceXZ*.42+vec2(-sec*.013,sec*.016)).rgb;
vec3 viewDir=normalize(cameraPosition-vGardenSurface);
vec3 c=texture2D(gardenSlopes,mat2(.63,.77,-.77,.63)*surfaceXZ*1.14+vec2(sec*.022,-sec*.029)).rgb;
vec2 slope=(a.rg-.5)*.43+(b.rg-.5)*.25+(c.rg-.5)*.069;
vec3 up=normalize(vec3(slope.x,1.,slope.y)),refl=reflect(-viewDir,up);
float grazing=pow(1.-clamp(dot(viewDir,up),0.,1.),3.);
float above=clamp(refl.y,0.,1.);
// Reflect the broad skylight and warm gallery sides. Rough water blurs
// distant individual rails; drawing each as a line produces bright contours.
float roof=smoothstep(.12,.75,above+.065*refl.z);
float warmSide=(1.-roof)*smoothstep(-.65,.82,refl.z*.74+refl.x*.34);
vec3 tint=mix(vec3(.115,.188,.161),vec3(.36,.54,.62),roof);
tint=mix(tint,vec3(.48,.43,.33),warmSide*.36);
tint=mix(tint,mix(vec3(.035,.068,.097),vec3(.16,.109,.060),warmSide*.68),gardenNight*.80);
float sparkle=pow(max(0.,dot(refl,normalize(vec3(-.23,.83,.49)))),54.)*.56+pow(max(0.,dot(refl,normalize(vec3(.74,.34,-.55)))),90.)*.32;
float caustic=(1.-smoothstep(.012,.14,abs(a.b+b.b-.995)))*smoothstep(.14,.39,length(b.rg-.5))*(1.-smoothstep(.009,.06,fwidth(a.b+b.b)));
// Trace the reflected direction to the illuminated ceiling. Narrow roof lights
// break into varying lengths in the moving wave slopes, without an extra pass.
vec2 ceilingPoint=surfaceXZ+refl.xz*min(66.,9.0/max(.12,refl.y));
vec2 lampCell=fract(ceilingPoint/vec2(8.8,6.4))-.5;
float lamp=(1.-smoothstep(.025,.098,abs(lampCell.y)))*(1.-smoothstep(.26,.43,abs(lampCell.x)))*smoothstep(.12,.55,refl.y);
lamp*=1.-smoothstep(.25,.95,max(fwidth(ceilingPoint.x),fwidth(ceilingPoint.y)));
vec3 reflected=tint+vec3(.51,.56,.55)*lamp;
float shallow=.37;
#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
shallow=clamp(vColor.r,.08,1.);
#endif
float sheen=pow(max(0.,dot(refl,normalize(vec3(-.23,.37,-.84)))),13.0)*.10;
vec3 depthTone=mix(vec3(.014,.093,.108),vec3(.080,.274,.236),clamp(shallow*.65+a.b*.28,0.,1.));
${lake?`
// Reflection Lake sits in the tall central gallery. The long warm bands
// in the ripple field are the reflected cornices and bridge, at their
// four metre vertical spacing, broken up near the foot of the cascade.
float pierDistance=abs(surfaceXZ.x-60.)-1.5;
float rimDistance=abs(58.-abs(surfaceXZ.y));
float trayY=above*min(175.,max(.7,rimDistance)/max(.25,abs(refl.z)));
float tray=abs(fract(.25*trayY+.02)-.5);
float slopeSpread=fwidth(trayY)*.25;
float stripes=mix(1.-smoothstep(.023,.16,tray),.095,smoothstep(.06,.56,slopeSpread));
float reflectedWall=1.-smoothstep(26.,58.,trayY);
float bandNoise=.61+.36*cos(1.2*surfaceXZ.x+4.*a.b+8.*b.r);
vec3 midWater=mix(vec3(.012,.106,.136),vec3(.046,.35,.32),clamp(.06+.68*shallow+.36*a.b,0.,1.));
depthTone=midWater*mix(vec3(1.),vec3(.14,.36,.42),gardenNight);
reflected=mix(vec3(.032,.124,.176),vec3(.26,.56,.664),roof)*mix(1.,.24,gardenNight);
reflected+=vec3(.92,.62,.25)*(.52+.59*gardenNight)*stripes*bandNoise*reflectedWall;
reflected+=lamp*vec3(.44,.68,.72);
float pierShadow=1.-smoothstep(0.,1.45,pierDistance+.17*(a.r+b.g));
reflected=mix(reflected,vec3(.049,.066,.063),.55*pierShadow);
depthTone*=1.-.49*pierShadow;
float distFall=length((surfaceXZ-vec2(51.79,-17.))*vec2(1.,.62));
float eddy=(1.-smoothstep(.2,4.2,distFall))*smoothstep(.18,1.45,distFall);
float ring=smoothstep(.72,.98,sin(15.*distFall-4.*gardenWaterTime+2.*a.r+3.9*b.g));
depthTone+=vec3(.46,.66,.63)*ring*eddy*c.b;
// Intersect the perturbed reflection with the waterfall's vertical plane.
// The broken columns shorten as you move towards the bank. No mirror pass.
vec2 axis=vec2(51.79,-17.)-surfaceXZ;
float along=dot(axis,refl.xz);
float crossFall=abs(axis.x*refl.z-axis.y*refl.x);
float height=above*max(0.,along);
float fan=1.-smoothstep(.35,2.7+.074*max(0.,along),crossFall);
float stream=fan*smoothstep(0.,1.2,along)*(1.-smoothstep(5.,8.,height));
float turquoise=.12+.88*gardenNight;
vec3 spray=vec3(.055,.89,1.07)*turquoise;
reflected+=spray*stream*(.34+1.21*b.b);
float poolLight=exp(-distFall*.39);
depthTone+=spray*poolLight*(.47+caustic+.17*a.g);
reflected+=spray*.54*poolLight;
// Brass rails catch the warm points of the gallery lights at a low angle.
reflected+=vec3(1.,.47,.13)*stripes*gardenNight*smoothstep(.66,.89,b.b)*reflectedWall;`:''}
${surf?`
// The broad gold highlight of the Keel Club's sunset panel rides the
// existing wave normals, below the moving whitecap layer.
float sunset=pow(max(0.,dot(refl,normalize(vec3(.27,.29,.92)))),16.);
reflected=mix(reflected,vec3(.47,.206,.159),.48);
reflected+=vec3(2.1,.83,.26)*sunset*(.38+.62*c.b);
depthTone=mix(depthTone,vec3(.021,.10,.143),.44);`:''}
float fresnel=${surf?'.15+.55*grazing':'.205+.79*grazing'};
outgoingLight=mix(mix(outgoingLight,depthTone,${lake?'.92':surf?'.29':pool?'.54':pond?'.24':'.60'}),reflected,fresnel)
 +vec3(.15,.30,.22)*caustic*(.32+.68*shallow)*(1.-grazing)*(.92-.66*gardenNight)
 +vec3(.64,.78,.81)*sheen*(1.-.54*gardenNight)+sparkle*vec3(.98,.87,.65)*(.65-.38*gardenNight);
${surf?'outgoingLight=mix(outgoingLight,vec3(.78,.94,.92),smoothstep(.055,.81,surfF)*.93);':''}
diffuseColor.a=clamp(${pond?'diffuseColor.a*.69+grazing*.15':'diffuseColor.a+grazing*.18'},0.,1.);
#include <opaque_fragment>`);
  };
  mat.onBeforeCompile.keepsGeometry=true;mat.customProgramCacheKey=()=>key()+'|deck-water-5/'+(lake?'lake':pool?'p':pond?'k':'l');mat.needsUpdate=true;
 }
 report.waterfalls=dressWaterfalls(objects,u,slopes??=rippleTexture(),night);report.water=seen.size;return (dt,n)=>{u.value+=dt;night.value=n;report.waterSeconds=u.value;};
}
