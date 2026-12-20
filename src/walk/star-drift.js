import {inkScale,paint} from '../album.js';
import * as T from 'three';

// Nearer stars that drift slowly aft past the windows, so space outside reads as a ship in cruise. The fixed star sphere
// stays as the distant sky; these sit in a shell around the ship's axis, clear of the line of sight to Mars ahead.
const SPAN=2400,INNER=420,OUTER=2000;
export function createStarDrift({count=520,still=false}={}){
 let seed=2209;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const p=new Float32Array(count*3),speed=new Float32Array(count);
 for(let i=0;i<count;i++){const a=random()*Math.PI*2,r=INNER+(OUTER-INNER)*Math.sqrt(random());
  p[i*3]=(random()*2-1)*SPAN;p[i*3+1]=r*Math.sin(a);p[i*3+2]=r*Math.cos(a);speed[i]=18+random()*42;}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
 const points=new T.Points(g,new T.PointsMaterial({color:0xdde8f0,size:1.4,sizeAttenuation:false,transparent:true,opacity:.55,depthWrite:false}));
 points.name='Star_drift';points.frustumCulled=false;
 // Each star moves toward -X (aft) at its own pace and comes back in ahead of the nose. Reduced motion keeps them still.
 function update(dt){
  if(still||!dt)return;
  for(let i=0;i<count;i++){let x=p[i*3]-speed[i]*dt;if(x<-SPAN)x+=SPAN*2;p[i*3]=x;}
  g.attributes.position.needsUpdate=true;
 }
 return {points,update};
}

// Keep the fixed 3,800 m sphere and all its original stars. The bright
// navigation stars make a broken diagonal far behind the rake of the
// lounge glass. The gaps either side of Mars are as important as the
// points. No screen texture, time signal, new render pass or bloom.
export function siderealSky(){
 let seed=731,weight=9709;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const sample=()=>{weight=(Math.imul(weight,1664525)+1013904223)>>>0;return weight/4294967296;};
 const p=[],size=[],colours=[];
 const shades=['chalkBlue','sky','opal','sand','frost'].map(k=>new T.Color(paint[k]));
 function pin(x,y,z,r,ink,flux){
  const k=3800/Math.hypot(x,y,z);
  p.push(x*k,y*k,z*k);
  size.push(r,flux);colours.push(...shades[ink].toArray());
 }
 for(let i=0;i<1500;i++){
  const y=random()*2-1,a=random()*Math.PI*2,r=Math.sqrt(1-y*y);
  const mag=sample()**3;
  pin(r*Math.cos(a),y,r*Math.sin(a),.87+mag*2.17,i%11===2?3:i%19===1?4:mag>.58?2:0,.54+mag*.46);
 }
 // Separate knots with a gap between them, like the correspondence of
 // points in the finder card. A few stars have a drawn diffraction cross.
 for(const [z,y,r,hue,n] of [
  [-.91,.591,1.6,4,17],[-.652,.433,2.55,2,23],[-.511,.365,1.7,3,7],
  [-.318,.32,2.75,2,29],[-.285,.271,1.62,4,7],[-.193,.303,2,3,4],
  [-.092,.238,1.3,2,5],[.112,.208,1.52,4,6],[.191,.181,2.24,2,13],
  [.301,.145,1.38,3,18],[.513,.05,2.61,4,21],[.769,-.034,1.56,2,16],
  [.461,.429,1.21,3,4],[.26,.388,1.21,0,0],[-.389,.079,1.78,4,3],
  [-.37,.11,.9,2,1],[.38,.48,1.87,2,6],[.432,.51,1.45,2,1],
  [-.039,.427,1.75,2,4],[.12,.645,2.31,3,3],[.597,.314,1.6,3,7],
 ]){
  pin(1,y,z,1.9*r,hue,1);
  for(let i=0;i<n;i++){
   const dx=(sample()+sample()-1)*.159,dz=(sample()+sample()+sample()-1.5)*.047-.38*dx;
   const mag=sample()**3;
   pin(1,y+dz,z+dx,.74+1.48*mag,i%4===0?1:0,.62+.34*mag);
  }
 }
 const geo=new T.BufferGeometry();
 for(const [name,values,n] of [['position',p,3],['color',colours,3],['star',size,2]])geo.setAttribute(name,new T.Float32BufferAttribute(values,n));
 const mat=new T.PointsMaterial({size:1,sizeAttenuation:false,vertexColors:true,toneMapped:false,transparent:true,depthWrite:false});
 mat.onBeforeCompile=s=>{
  s.uniforms.penScale=inkScale;
  s.vertexShader='attribute vec2 star; varying vec4 dotField; uniform float penScale;\n'+s.vertexShader.replace('gl_PointSize = size;',`
   float k=step(3.7,star.x),r=star.x*penScale;
   gl_PointSize=ceil(2.*r*(1.+k*1.35)+2.);
   dotField=vec4(r,star.y,k,gl_PointSize);`);
  s.fragmentShader='varying vec4 dotField;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 uv=abs(gl_PointCoord-.5)*dotField.w;
   float r=dotField.x,edge=length(uv)-r;
   if(dotField.z>.5)edge=min(edge,min(uv.x,uv.y)+max(uv.x,uv.y)*.092-r*.205);
   diffuseColor.a*=dotField.y*(1.-smoothstep(-.64,.64,edge));`);
 };
 mat.customProgramCacheKey=()=>'Leo fixed magnitudes';
 const shell=new T.Points(geo,mat);
 shell.name='Fixed stars';
 return shell;
}
