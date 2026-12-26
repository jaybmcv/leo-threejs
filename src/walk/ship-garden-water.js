import {rgb} from '../album.js';
import {ATRIUM_WATERFALL as falls} from '../plan/atrium-v2.js';
import {dressWaterfalls} from './ship-waterfall.js';
import * as T from 'three';
import {seed} from './arrival-botany.js';

// Tileable, filtered slopes sampled at two independent scales. The shader
// runs on the existing shoreline geometry and never renders a reflection pass.
function rippleTexture(size=256){
 const bytes=new Uint8Array(size*size*4),rnd=seed(906),waves=[];
 for(let i=0;i<16;i++){const k=(i+1)*.59+.65,angle=rnd()*Math.PI*2;waves.push([Math.round(k*Math.cos(angle))||1,Math.round(k*Math.sin(angle)),rnd()*6.28,1.6/(4+i)]);}
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){let dx=0,dz=0,h=0;
  for(const [a,b,f,w] of waves){const q=(x*a+y*b)/size*Math.PI*2+f,n=Math.cos(q)*w,mag=Math.hypot(a,b);dx+=a/mag*n;dz+=b/mag*n;h+=Math.sin(q)*w;}
  const i=(y*size+x)*4;bytes[i]=T.MathUtils.clamp(128+dx*121,0,255);bytes[i+1]=T.MathUtils.clamp(128+dz*121,0,255);bytes[i+2]=T.MathUtils.clamp(128+h*84,0,255);bytes[i+3]=255;
 }
 const map=new T.DataTexture(bytes,size,size);map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;return map;
}

// The two koi pools share the gallery key with garden-crossings.js.
// Use the arch and the waterline in *garden* space. The last colour
// remains transparent to the native swimming fish and bed below it.
const koiPools=`
 vec2 p=vGardenSurface.xz;
 bool cherry=vGardenSurface.y<24.59;
 bool west=p.x<128.;
 bool east=p.x>137.5;
 float span=cherry?3.60:west?22.5:east?10.5:21.;
 vec2 q=cherry?p.yx-vec2(35.,136.45):p-vec2(west?123.:east?142.:131.,14.5);
 vec2 rake=cherry?vec2(1.08,1.33):vec2(1.33,1.08);
 float u=clamp(q.y/span,0.,1.);
 float lift=(cherry?.7*u-.23:-.255)+sin(3.14159265*u)*(cherry?.5:west?.9:east?.65:.85);
 float halfDeck=cherry?.64:1.36;
 float bar=cherry?.84:.96;
 float gap=span/(cherry?4.:8.);
 float edge=q.x-halfDeck;
 float strike=q.y-max(0.,edge)*rake.y/rake.x;
 float height=edge/rake.x-lift;
 float post=abs(mod(strike+gap*.5,gap)-gap*.5)-.073;
 float rail=min(abs(height-bar),abs(height-.5*bar))-.045;
 float d=min(abs(q.x-lift*rake.x)-halfDeck,max(-height,min(rail,max(post,height-bar))));
 d=max(d,max(-strike,strike-span));
 if(!cherry){
  // Stone foot at the spill, then its silhouette at the rear in
  // the deep pool. The flights taper towards the highest lip.
  vec2 fall=p-vec2(126.5,26.);
  float lee=clamp((fall.x-2.7)/rake.x,0.,2.75);
  float shelf=abs(fall.y-lee*rake.y)-3.18+.21*clamp(fall.x,0.,3.);
  d=min(d,max(shelf,max(-.4-fall.x,fall.x-6.4)));
 }else{
  d=min(d,length((p-vec2(139.65,33.72))*vec2(.74,1.))-.63);
 }
 float aa=clamp(.66*fwidth(d),.005,.15);
 vec3 deep=mix(${rgb('pine')},${rgb('ocean')},.46);
 vec3 water=mix(${rgb('teal')},${rgb('mint')},cherry?.26:.12);
 float shade=1.-smoothstep(-aa,aa,d);
 vec3 c=mix(water,deep,shade);
 // Reflected opal and its broken return beside the spill. Two tiny
 // offsets move the boundary. The light never sweeps across the pool.
 vec2 mouth=cherry?vec2(139.18,33.72):vec2(126.15,26.);
 vec2 spray=p-mouth;
 float wake=length(spray*vec2(1.,cherry?1.:.19));
 float ripple=.027*sin(8.*spray.y+gardenWaterTime*1.8)+.018*sin(5.*spray.x-gardenWaterTime);
 float crest=cherry?.51:.93;
 float b=max(.002,.63*fwidth(wake));
 float foam=min(abs(wake+ripple-crest)-.018,max(spray.y+.23,abs(wake+ripple-crest-.13)-.008));
 c=mix(c,${rgb('frost')},1.-smoothstep(-b,b,foam));
 float light=abs(p.x-.086*p.y+ripple-(cherry?134.91:122.36));
 float slot=min(light-.12,abs(light-.24)-.019);
 float band=max(slot,abs(p.y-(cherry?36.:22.))-(cherry?1.44:3.6));
 c=mix(c,${rgb('mint')},(1.-smoothstep(-b,b,band))*(1.-shade));
 outgoingLight=c;
 // The low end of each arched landing begins in the pond bed.
 // Let the original treads and their gaps show through until they
 // rise above the water. Keep all of the swimming area to the sides.
 float under=max(abs(q.x)-(cherry?.60:1.30),max(-q.y,q.y-span));
 float lip=max(under,lift-.025);
 float pen=clamp(.6*fwidth(lip),.001,.02);
 float dry=1.-smoothstep(-pen,pen,lip);
 diffuseColor.a=mix(.51,.65,shade)*(1.-dry);
 #include <opaque_fragment>
`;
let slopes;
export function animateGardenWater(objects,report,{compact=false}={}){
 const spa=o=>o.name==='P4_pool_water'&&o.userData.ownerRuns?.length&&o.userData.ownerRuns.every(r=>r.room==='d05-new-4');
 const u={value:0},night={value:0},seen=new Set(),geos=new Set(),rx=/^(?:(?:P6|V2)_distant_)?(?:P6_lake_water|Blossom_pond_water|Zen_pond_water)$/;
 for(const o of objects)if(o.isMesh&&rx.test(o.name))geos.add(o.geometry);
 for(const o of objects){
  if(!o.isMesh||!(spa(o)||rx.test(o.name)||geos.has(o.geometry))||!o.material||Array.isArray(o.material))continue;
  if(spa(o))o.material=new T.MeshStandardMaterial({color:0x37998c,roughness:.32});
  if(seen.has(o.material))continue;
  const mat=o.material,base=mat.onBeforeCompile,key=mat.customProgramCacheKey.bind(mat),pool=spa(o),pond=/pond_water/.test(o.name+mat.name),lake=/P6_lake_water$/.test(o.name);seen.add(mat);
  if(!lake&&!pond)slopes??=rippleTexture();
  mat.onBeforeCompile=function(s,renderer){
   base.call(this,s,renderer);s.uniforms.gardenWaterTime=u;s.uniforms.gardenNight=night;
   if(!lake&&!pond)s.uniforms.gardenSlopes={value:slopes};
   s.vertexShader='varying vec3 vGardenSurface;\n'+s.vertexShader.replace('#include <project_vertex>',`#ifdef USE_INSTANCING
vGardenSurface=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
#else
vGardenSurface=${pond?'transformed':'(modelMatrix*vec4(transformed,1.)).xyz'};
#endif
#include <project_vertex>`);
   s.fragmentShader='varying vec3 vGardenSurface;uniform sampler2D gardenSlopes;uniform float gardenWaterTime,gardenNight;\n'+s.fragmentShader;
   if(pond){
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',koiPools);
    return;
   }
   if(lake){
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     // Clear water in two fields. The shallows are already measured
     // to the actual shoreline in the prepared sheet, islands included.
     vec2 p=vGardenSurface.xz;
     vec3 deep=mix(${rgb('teal')},${rgb('ocean')},.26+.44*gardenNight);
     vec3 shelf=mix(${rgb('mint')},${rgb('teal')},.55+.26*gardenNight);
     vec3 pool=deep;
     #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
      float shelfEdge=max(.004,.6*fwidth(vColor.r));
      pool=mix(deep,shelf,smoothstep(.96-shelfEdge,.96+shelfEdge,vColor.r));
     #endif
     // The bottom sheet hits the lake 1.736 m past the stone.
     // Carry two tones of aerated water under the moving rings,
     // right back to the rock. Leave the bridge piers in calm water.
     vec2 d=p-vec2(${falls.x},${falls.z});
     vec2 axis=vec2(${Math.sin(falls.yaw)},${Math.cos(falls.yaw)});
     vec2 q=vec2(dot(d,axis)-1.736,dot(d,vec2(axis.y,-axis.x)));
     float pen=max(.002,.52*length(fwidth(q)));
     if(abs(q.x)<5.&&abs(q.y)<4.){
      // A pair of lobes along the spread of the mouth, trailing
      // further out on the near side. No separate flecks in open water.
      float a=length((q-vec2(.4,-.62))*vec2(.66,1.)) - 2.24;
      float b=length((q-vec2(.19,.91))*vec2(.92,1.)) - 2.07;
      float throat=max(abs(q.y)-2.09,abs(q.x+.56)-1.38);
      float drive=min(min(a,b),throat);
      float shore=1.-smoothstep(-pen,pen,drive);
      float cut=min(throat,min(a+.98,b+.79));
      pool=mix(pool,${rgb('teal')},shore);
      pool=mix(pool,${rgb('mint')},1.-smoothstep(-pen,pen,cut));
     }
     // At the two dry ends the coping turns round at the level of
     // the promenade. Keep its inside ink edge continuous on a turn.
     float end=58.-abs(p.x-62.);
     float cap=max(.001,.57*fwidth(end));
     float joint=abs(fract((p.y-1.)*.5)-.5)*2.;
     float px=max(.002,.65*fwidth(p.y));
     vec3 slab=mix(${rgb('biscuit')},${rgb('paper')},smoothstep(.12-cap,.12+cap,end));
     slab=mix(slab,${rgb('ink')},max((1.-smoothstep(0.,1.53*px,joint))*min(1.,.10/px),smoothstep(.415-2.1*cap,.415-cap,end)*min(1.,.16/cap)));
     pool=mix(slab,pool,smoothstep(.42-cap,.42+cap,end));
     outgoingLight=pool;
     diffuseColor.a=1.;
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
float fresnel=.205+.79*grazing;
outgoingLight=mix(mix(outgoingLight,depthTone,${pool?'.54':'.60'}),reflected,fresnel)
 +vec3(.15,.30,.22)*caustic*(.32+.68*shallow)*(1.-grazing)*(.92-.66*gardenNight)
 +vec3(.64,.78,.81)*sheen*(1.-.54*gardenNight)+sparkle*vec3(.98,.87,.65)*(.65-.38*gardenNight);
diffuseColor.a=clamp(diffuseColor.a+grazing*.18,0.,1.);
#include <opaque_fragment>`);
  };
  mat.onBeforeCompile.keepsGeometry=true;mat.customProgramCacheKey=()=>key()+'|deck-water-5/'+(lake?'shelf':pool?'p':pond?'pond-landing':'l');mat.needsUpdate=true;
 }
 const streams=compact?objects.filter(o=>/^Zen_(waterfall_tier|falls_flow)$/.test(o.name)):objects;
 report.waterfalls=streams.length?dressWaterfalls(streams,u,slopes??=rippleTexture(compact?64:256),night):0;
 report.water=seen.size;
 return (dt,n)=>{u.value+=dt;night.value=n;report.waterSeconds=u.value;};
}
