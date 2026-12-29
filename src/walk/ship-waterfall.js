import * as T from 'three';
import {ATRIUM_WATERFALL} from '../plan/atrium-v2.js';
import {addImpactMist} from './atrium-spray.js';
import {templateBounds} from './template-bounds.js';
import {rgb} from '../album.js';

// The standing places at both ends of the three bridges see the
// cheeks of the weir, almost edge-on to the main sheet. Turn some
// of the water over the ends of each lip, inside its original wall.
// The last two rows fold out on the pond, just above the native rings.
function spillEnds(box,pos,coords){
 const crest=box.max.y,water=24.60,height=crest-water;
 const reach=box.min.x+.35;
 const width=box.max.z-box.min.z;
 const tier=width<5?0:width<5.7?1:2;
 const centres=new T.Vector4();
 for(const sign of [-1,1]){
  const z=sign>0?box.max.z:box.min.z;
  const mouth=reach+(sign>0?[.49,.24,.4]:[.22,.48,.31])[tier];
  const span=(sign>0?[.27,.48,.32]:[.52,.24,.37])[tier];
  const row=(a,b,y,l,r)=>[
   [mouth+span*l,y,z+sign*a],[mouth+span*r,y,z+sign*b]
  ];
  // One sightline for the entire sheet, including both folded ends.
  const side=sign<0?0:2;
  centres.setComponent(side,mouth).setComponent(side+1,z+sign*.235);
  const steps=[
   row(-.33,-.31,crest-.085,-.38,.48),
   row(-.19,-.17,crest+.058,-.45,.57),
   row(.046,.055,crest+.02,-.56,.51),
   row(.14,.128,crest-.092,-.44,.50),
   row(.235,.22,water+height*.51,-.47,.37),
   row(.308,.29,water+.078,-.48,.33),
   row(.33,.32,water+.048,-.79,.61),
   row(.39,.4,water+.033,-.67,.74),
   row(.44,.46,water+.022,-.46,.42),
   row(.458,.475,water-.018,-.31,.36)
  ];
  for(let j=1;j<steps.length;j++)for(const [i,k] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){
   const v=steps[j-1+i][k];
   pos.push(...v);
   // Negative w separates the end spill from the main vertical sheet.
   coords.push(k,v[1]-water,sign*(tier+1),-height);
  }
 }
 return centres;
}

// Viewed along the cheek, the falling sheet goes subpixel before its
// foam does. Fade both by the incidence at the centre of the drop. The
// folds have very different normals and must never be culled separately.
const spillView=`
 spillAlpha=1.;
 if(flowCoords.w<0.){
  vec2 xz=flowCoords.z<0.?spillCentres.xy:spillCentres.zw;
  vec3 v=(modelViewMatrix*vec4(xz.x,24.6-flowCoords.w*.5,xz.y,1.)).xyz;
  float incidence=abs(dot(normalize(modelViewMatrix[2].xyz),normalize(v)));
  spillAlpha=smoothstep(.145,.33,incidence);
 }
`;

// Keep one hard return, two pocketed seams of foam and the moving
// highlights on the same clock and in the same draw as the spill.
const turnover=`
 if(fall.w<0.){
  float h=fall.y, lip=h+fall.w, u=fall.x;
  float dx=clamp(.6*fwidth(u),.002,.11);
  float wave=u+.028*sin(9.*h+time*2.6+fall.z);
  float seam=wave-.35-.047*sin(3.5*h+fall.z);
  float phase=fract((h+.65*time)*.78+fall.z*.4);
  float crest=max(.079-h,lip+.10);
  float aerated=max(.036-abs(seam),max(crest,.09-abs(wave-.86)));
  float tail=min(min(phase-.43,.87-phase),.026-abs(seam-.24));
  vec3 c=mix(${rgb('current')},${rgb('teal')},smoothstep(.10-dx,.10+dx,wave));
  c=mix(c,${rgb('mint')},smoothstep(.64-dx,.64+dx,wave));
  c=mix(c,${rgb('frost')},smoothstep(-dx,dx,aerated));
  c=mix(c,${rgb('paper')},smoothstep(-dx,dx,max(tail,crest-.04)));
  gl_FragColor=vec4(c,spillAlpha);
  #include <colorspace_fragment>
  return;
 }
`;

// Each indexed waterfall tier keeps its own mouth. Soft, interrupted streams
// reveal the rocks between channels and fan out into aerated water at the foot.
export function dressWaterfalls(objects,clock,slopes,night={value:0}){
 const rx=/^(?:P6_atrium_waterfall|Zen_waterfall_tier|Blossom_falls)$/;let count=0;
 for(const o of objects){if(!o.isMesh||!rx.test(o.name))continue;
 const zen=o.name==='Zen_waterfall_tier',atrium=o.name==='P6_atrium_waterfall',g=o.geometry,idx=g.index,p=g.attributes.position,n=idx?.count??p.count;
 const pos=[],coords=[],vec=new T.Vector3(),a=ATRIUM_WATERFALL;
 const box=templateBounds(g);const low=box.min.y;
 for(let t=0;t<n;t+=3){
 const tri=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,idx?idx.getX(t+j):t+j));
 const mid=tri.reduce((s,v)=>s+v.y,0)/3-low;
 const tops=[1.3,2.6,3.8,4.9,5.9,6.9],widths=[4.2,3.6,3,2.5,2,1.6];
 const tier=atrium?Math.max(0,tops.findIndex(top=>mid<=top+.081)):0,width=atrium?widths[tier]:box.max.z-box.min.z;
 for(const v of tri){pos.push(v.x,v.y,v.z);
 const x=atrium?((v.x-a.x)*Math.cos(a.yaw)-(v.z-a.z)*Math.sin(a.yaw)):(v.z-(box.min.z+box.max.z)*.5);
 const bottom=atrium?(tier?tops[tier-1]:0):0,top=atrium?tops[tier]:box.max.y-low;
 coords.push(x/Math.max(.1,width)+.5,(v.y-low-bottom)/Math.max(.1,top-bottom),x,v.y);
 }}
 const uniforms={time:clock,night,flow:{value:slopes}};
 if(zen)uniforms.spillCentres={value:spillEnds(box,pos,coords)};
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('flowCoords',new T.Float32BufferAttribute(coords,4));geom.computeBoundingSphere();
 const mat=new T.ShaderMaterial({name:'Ship / cascading water',transparent:true,depthWrite:false,side:T.DoubleSide,uniforms,vertexShader:`
 ${zen?'uniform vec4 spillCentres; varying float spillAlpha;':''}
 attribute vec4 flowCoords;varying vec4 fall;void main(){fall=flowCoords;
 ${zen?spillView:''}
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 #include <logdepthbuf_vertex>
 }`.replace('attribute vec4','#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec4'),fragmentShader:`
 #include <common>
 #include <logdepthbuf_pars_fragment>
 ${zen?'varying float spillAlpha;':''}
 varying vec4 fall;uniform sampler2D flow;uniform float time,night;
 void main(){
 #include <logdepthbuf_fragment>
 ${zen?turnover:''}
 float px=fall.z,py=fall.w,t=time;
 float a=texture2D(flow,vec2(px*.31+.003*t,py*.060+t*.091)).b;
 float b=texture2D(flow,vec2(px*.87+.028*a,py*.117+t*.20)).r;
 float c=texture2D(flow,vec2(px*1.81+.05*a,py*.19+t*.275)).b;
 float side=min(fall.x,1.-fall.x);float edge=smoothstep(.004,.17,side-.05*a+.022*b);
 float filament=texture2D(flow,vec2(px*2.65+.105*a,py*.094+t*.241)).r;
 float ribs=smoothstep(.34,.70,a*.27+b*.27+c*.22+filament*.24);
 float foam=(1.-smoothstep(.015,.29,fall.y))*(.12+.44*c);
 vec3 colour=mix(vec3(.21,.45,.46),vec3(.91,.97,.94),.16+.68*ribs+.16*foam);
 float gaps=smoothstep(.13,.48,a+.14*b-.19*c);
 float drops=smoothstep(.74,.93,c)*smoothstep(.1,.7,filament);
 float channel=.5+.5*sin(px*4.2+.83*sin(px*6.3)+.70*a+.25*c);
 float alpha=edge*(.018+(.32+.58*smoothstep(.12,.88,channel))*ribs*gaps+.19*foam+.10*drops);
 ${atrium?`
 float threads=texture2D(flow,vec2(px*1.52+.047*a,py*.048+t*.136)).b;
 float white=smoothstep(.43,.79,threads*.49+b*.23+filament*.28);
 alpha=edge*.25*white+alpha*.8+edge*(.205+.058*c)*(.67+.33*channel);
 colour=mix(colour,vec3(.72,.94,1.),.23+white*.31);
 colour=mix(colour,vec3(.035,.72,.94)+vec3(.55,.64,.72)*(white+.32*foam),.25+.68*night);
 alpha=min(.96,alpha+edge*(.11+.14*night)*ribs);
 `:''}
 if(alpha<.032)discard;
 gl_FragColor=vec4(colour,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});o.geometry=geom;o.material=mat;o.renderOrder=2;count++;
 if(atrium)addImpactMist(o,low,clock,slopes);
 }
 // The native thirty rectangular mist flecks read as hovering luminous bars
 // from the bridge. The animated cascade shader now supplies those highlights.
 for(const o of objects)if(o.isInstancedMesh&&o.name==='Zen_falls_flow'){o.visible=false;o.count=0;}
 return count;
}
