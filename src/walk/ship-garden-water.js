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
 const u={value:0},night={value:0},seen=new Set(),geos=new Set(),rx=/^(?:(?:P6|V2)_distant_)?(?:P6_lake_water|Blossom_pond_water|Zen_pond_water)$/;
 for(const o of objects)if(o.isMesh&&rx.test(o.name))geos.add(o.geometry);
 for(const o of objects){if(!o.isMesh||!(rx.test(o.name)||geos.has(o.geometry))||!o.material||Array.isArray(o.material)||seen.has(o.material))continue;
  const mat=o.material,base=mat.onBeforeCompile,key=mat.customProgramCacheKey.bind(mat),pond=!/lake_water/.test(o.name+mat.name);seen.add(mat);
  slopes??=rippleTexture();
  mat.onBeforeCompile=function(s,renderer){
   base.call(this,s,renderer);s.uniforms.gardenWaterTime=u;s.uniforms.gardenNight=night;s.uniforms.gardenSlopes={value:slopes};
   s.vertexShader='varying vec3 vGardenSurface;\n'+s.vertexShader.replace('#include <project_vertex>',`vGardenSurface=(modelMatrix*vec4(transformed,1.)).xyz;
#include <project_vertex>`);
   s.fragmentShader='varying vec3 vGardenSurface;uniform sampler2D gardenSlopes;uniform float gardenWaterTime,gardenNight;\n'+s.fragmentShader;
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`vec2 surfaceXZ=vGardenSurface.xz;
float sec=gardenWaterTime;
vec3 a=texture2D(gardenSlopes,surfaceXZ*.116+vec2(sec*.009,sec*.004)).rgb;
vec3 b=texture2D(gardenSlopes,mat2(.78,-.626,.626,.78)*surfaceXZ*.42+vec2(-sec*.013,sec*.016)).rgb;
vec3 viewDir=normalize(cameraPosition-vGardenSurface);
vec2 slope=(a.rg-.5)*.38+(b.rg-.5)*.20;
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
float shallow=.37;
#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
shallow=clamp(vColor.r,.08,1.);
#endif
float sheen=pow(max(0.,dot(refl,normalize(vec3(-.23,.37,-.84)))),13.0)*.10;
outgoingLight=mix(outgoingLight,tint,.30+.59*grazing)+vec3(.018,.039,.031)*caustic*shallow*(1.-grazing)*(.9-.60*gardenNight)+vec3(.6,.76,.82)*sheen*(1.-.65*gardenNight)+sparkle*vec3(.98,.87,.65)*(.64-.42*gardenNight);
diffuseColor.a=clamp(diffuseColor.a+grazing*.18,0.,1.);
#include <opaque_fragment>`);
  };
  mat.onBeforeCompile.keepsGeometry=true;mat.customProgramCacheKey=()=>key()+'|rippling-horticulture-1';mat.needsUpdate=true;
 }
 report.waterfalls=dressWaterfalls(objects,u,slopes??=rippleTexture());report.water=seen.size;return (dt,n)=>{u.value+=dt;night.value=n;report.waterSeconds=u.value;};
}
