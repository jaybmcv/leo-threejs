import * as T from 'three';
import {rgb} from './album.js';

// Map longitudes turn about geographic north while the sun stays in ship space.
export const MARS_TURN_SECONDS = 240;
const terrain = './brand/mars-mola-normal-2k.webp', colour = './brand/mars-viking-4k.webp';
const surfaceVertex = `
 varying vec2 st;
 varying vec3 globeN, towardsEye, pole;
 void main(){
  vec4 world = modelMatrix * vec4(position,1.);
  st=uv;
  globeN=mat3(modelMatrix)*normal;
  pole=normalize(mat3(modelMatrix)*vec3(0.,1.,0.));
  towardsEye=cameraPosition-world.xyz;
  gl_Position=projectionMatrix*viewMatrix*world;
 }`;
const surfaceFragment = `
 uniform sampler2D albedo,relief;
 uniform float hasAlbedo,hasRelief,phase,observation;
 uniform vec3 sun;
 varying vec2 st;
 varying vec3 globeN,towardsEye,pole;
 void main(){
  vec3 radial=normalize(globeN),eye=normalize(towardsEye);
  vec3 east=cross(pole,radial); // positive longitude on a Three.js sphere
  east*=inversesqrt(max(dot(east,east),1e-8));
  vec3 north=cross(radial,east);
  vec2 uv=vec2(st.x+phase,st.y);
  vec3 sampleN=texture2D(relief,uv).rgb*2.-1.;
  vec3 n=normalize(radial+hasRelief*(east*sampleN.x+north*sampleN.y));
  float solar=dot(radial,sun),inc=max(dot(n,sun),0.);
  float visibility=smoothstep(-.045,.09,solar);
  // Dusty, diffuse terrain catches light near the terminator. Keep the far night dark.
  float light=.009+visibility*(.105+.94*sqrt(inc));
  vec3 ground=mix(vec3(.36,.125,.068),texture2D(albedo,uv).rgb,hasAlbedo);
  vec3 radiance=ground*vec3(1.52,1.18,1.06)*light;
  float grazing=pow(1.-max(0.,dot(radial,eye)),3.6);
  radiance+=vec3(.34,.145,.078)*grazing*smoothstep(-.12,.58,solar);
  radiance*=mix(vec3(1.),vec3(2.52,1.59,1.06),observation);
  radiance+=vec3(.96,.36,.10)*grazing*observation*smoothstep(-.3,.4,solar);
  gl_FragColor=vec4(radiance,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
const airFragment = `
 uniform float observation;
 uniform vec3 sun;
 varying vec3 globeN,towardsEye;
 void main(){
  vec3 n=normalize(globeN),eye=normalize(towardsEye);
  // Ray impact altitude through the outer shell, in atmosphere thicknesses.
  float mu=dot(n,eye);
  float h=clamp((1.018*sqrt(max(0.,1.-mu*mu))-1.)/.018,0.,1.);
  float rim=exp(-3.5*h)*(1.-smoothstep(.60,1.,h));
  float day=smoothstep(-.12,.50,dot(n,sun));
  gl_FragColor=vec4(vec3(.68,.345,.175),rim*day*(.42+.56*observation));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;

// The scientific images are requested when the planet is drawn. The mobile
// walk, lift mural and indoor orrery never request or animate these maps.
// Preserve the turning Viking map and the solar terminator, simplifying
// relief into islands of colour and a single sunlit rim in the walk.
const printedSurface=surfaceFragment.replace('#include <tonemapping_fragment>',`
  vec3 rock=mix(${rgb('mars')},${rgb('dust')},smoothstep(.19,.23,ground.r));
  rock=mix(rock,${rgb('ochre')},smoothstep(.36,.41,ground.r));
  rock=mix(rock,${rgb('paper')},smoothstep(.90,.94,abs(dot(radial,pole))));
  vec3 disk=mix(vec3(.083,.024,.082),rock,smoothstep(-.01,.025,solar));
  gl_FragColor.rgb=mix(disk,${rgb('chalk')},smoothstep(.43,.66,grazing)*visibility);
`);
export function exteriorMars(radius,sun,oldSurface,album=false){
 const uniforms={sun:{value:sun},albedo:{value:null},relief:{value:null},
  hasAlbedo:{value:0},hasRelief:{value:0},phase:{value:.31},observation:{value:0}};
 const globe=new T.Mesh(new T.SphereGeometry(radius,96,56),new T.ShaderMaterial({
  name:'Mars_Viking_surface',uniforms,vertexShader:surfaceVertex,fragmentShader:album?printedSurface:surfaceFragment}));
 globe.name='Mars';globe.rotation.x=-.29;
 const air=new T.Mesh(new T.SphereGeometry(radius*1.018,72,40),new T.ShaderMaterial({
  name:'Mars_dust_limb',uniforms:{sun:uniforms.sun,observation:uniforms.observation},vertexShader:surfaceVertex,fragmentShader:airFragment,
  side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 air.name='Mars_haze';globe.add(air);
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 let started=false,previous=null,turn=.31;
 globe.onBeforeRender=(renderer)=>{
  if(!started){
   started=true;
   const loader=new T.TextureLoader(),aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
   for(const [url,key,flag,srgb] of [[colour,'albedo','hasAlbedo',true],[terrain,'relief','hasRelief',false]]){
    loader.load(url,t=>{
     t.wrapS=T.RepeatWrapping;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=aniso;
     uniforms[key].value=t;uniforms[flag].value=1;
    },undefined,()=>{if(srgb){uniforms.albedo.value=oldSurface();uniforms.hasAlbedo.value=1;}});
   }
  }
  const now=performance.now();
  if(previous!==null&&!reduced?.matches)turn=(turn-Math.min((now-previous)/1000,.1)/MARS_TURN_SECONDS+1)%1;
  previous=now;uniforms.phase.value=turn;
 };
 return globe;
}
