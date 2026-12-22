// Three club surfaces, one program. Coordinates are in metres so the
// planks meet on both edges of a stair or a bridge section.
import * as T from 'three';
import {inkScale,rgb} from '../album.js';

const lines=`
uniform float kStock;
uniform float kPen;
varying vec3 vClub;
varying float vFace;
float stroke(float px){
 return clamp(.5+.87*(kPen*.57-abs(px)),0.,1.);
}
vec3 beach(vec2 p){
 // Two banks left by the rake as it returns along the water. Leave
 // the dry sand round the loungers clear. Only the lips pick up light.
 float da=p.x+9.23+.39*sin(.48*p.y)+.12*sin(1.28*p.y);
 float db=da+1.36+.47*cos(.71*p.y);
 float a=da/max(.0001,fwidth(da)),b=db/max(.0001,fwidth(db));
 float nearBeach=1.-smoothstep(10.,19.,distance(cameraPosition,vClub));
 float cut=stroke(a)+stroke(b)*smoothstep(-.4,.42,sin(.31*p.y));
 vec3 shell=mix(${rgb('sand')},${rgb('sunleaf')},.733);
 vec3 bed=mix(shell,${rgb('clay')},cut*nearBeach);
 return mix(bed,${rgb('chalk')},stroke(a-2.)*nearBeach);
}
vec3 boardwalk(vec2 p){
 vec3 stock=mix(${rgb('cedar')},${rgb('oak')},.21);
 // Single-board heels at the landings. Treat the plank side as a
 // return, with no joints that run down to the water.
 if(vFace<.38)return ${rgb('walnut')};
 if(vClub.x< -142.)p=p.yx;
 const float width=.364;
 vec2 pitch=max(vec2(.00001),sqrt(dFdx(p)*dFdx(p)+dFdy(p)*dFdy(p)));
 float dist=distance(vClub,cameraPosition);
 float bay=p.y/width,course=floor(bay);
 float edge=abs(fract(bay+.5)-.5)*width;
 // Long butt joints break on alternate courses. One pair of plugs
 // at a joint, near the feet only. Retire the boards as a group.
 float lengthM=4.24+fract(course*.374)*1.56;
 float end=(fract(p.x/lengthM+course*.423+.5)-.5)*lengthM;
 float fade=(1.-smoothstep(9.,18.,dist))*(1.-smoothstep(.039,.12,pitch.y));
 float arris=stroke(edge/pitch.y);
 float joint=stroke(abs(end)/pitch.x);
 float plug=length(vec2(abs(end)-.052,edge-.06))-.011;
 float peg=1.-smoothstep(-.004,.004,plug);
 float press=max(max(arris*.82,joint),peg*(1.-smoothstep(2.5,4.8,dist)));
 return mix(stock,${rgb('ink')},fade*press);
}
vec3 fairway(vec2 p){
 float mower=abs(fract((p.x-152.)*.125)-.5)-.25;
 float a=max(.0001,.065*fwidth(p.x));
 return mix(${rgb('pine')},${rgb('leaf')},.59+.24*smoothstep(-a,a,mower));
}
`;

export function keelGround(name,role){
 const mat=new T.MeshBasicMaterial({name:'Keel_club_'+name,side:T.DoubleSide,toneMapped:false});
 mat.onBeforeCompile=s=>{
  s.uniforms.kStock={value:role};
  s.uniforms.kPen=inkScale;
  s.vertexShader='varying vec3 vClub;varying float vFace;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n vClub=position;vFace=abs(normal.y);');
  s.fragmentShader=lines+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   diffuseColor.rgb=kStock<.5?boardwalk(vClub.xz):kStock<1.5?beach(vClub.xz):fairway(vClub.xz);`);
 };
 mat.customProgramCacheKey=()=>'keel-ground';
 return mat;
}
