import * as T from 'three';
import {ATRIUM_WATERFALL as rock} from '../plan/atrium-v2.js';

// Horizontal lace at the point of impact, vertical veil of spray behind it.
// Both use the exact same clock and filtered water map as the falling sheets.
export function addImpactMist(water,base,clock,slopes){
 const geometry=new T.BufferGeometry(),pos=[],coord=[],index=[];
 const ys=[0,1.3,2.6,3.8,4.9,5.9,6.9],half=[2.1,1.8,1.5,1.25,1,.8,.58],launch=[1.3,.7,.1,-.5,-1.1,-1.6,-2.57];
 for(let j=0;j<ys.length;j++){
  const height=base+ys[j]+(j?.06:.031),front=launch[j]+.432;
  for(const vertical of [0,1]){
   const k=pos.length/3;
   for(let i=0;i<4;i++){
    const u=(i%2)*2-1,v=i>>1;
    pos.push(u*(half[j]+(j?.27:.55)),height+(vertical?v*(j?.296:.56):0),
     front+(vertical?.12-v*.046:(v-.46)*(j?.71:2.37)));
    coord.push(u,v,vertical,j);
   }
   index.push(k,k+1,k+2,k+1,k+3,k+2);
  }
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute('impact',new T.Float32BufferAttribute(coord,4));
 geometry.setIndex(index);geometry.rotateY(rock.yaw).translate(rock.x,0,rock.z);
 const material=new T.ShaderMaterial({
  name:'Atrium / aerated water',depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
  uniforms:{clock,slopes:{value:slopes}},
  vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   attribute vec4 impact;
   varying vec4 uvImpact;
   void main(){
    uvImpact=impact;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   #include <common>
   #include <logdepthbuf_pars_fragment>
   varying vec4 uvImpact;
   uniform sampler2D slopes;
   uniform float clock;
   void main(){
    #include <logdepthbuf_fragment>
    vec2 uv=uvImpact.xy;
    vec2 p=vec2(uv.x,uv.y*.33)-vec2(uvImpact.w*.69,clock*.19);
    float a=texture2D(slopes,p*.73).b;
    float b=texture2D(slopes,p*vec2(2.3,1.41)+vec2(clock*.052,.046*a)).g;
    float c=texture2D(slopes,p*4.9+vec2(-clock*.12,0.)).b;
    float d=a*.37+b*.32+c*.31;
    float w=1.-smoothstep(.68,.987,abs(uv.x)+.14*(.5-d));
    float amp=mix(.33,.73,smoothstep(.25,.71,d));
    float radi=length(vec2(.84*uv.x,2.*(uv.y-.49)));
    float base=1.-smoothstep(.34,1.,radi+.57*(.52-d));
    float foam=mix(base,1.-smoothstep(.0,amp,uv.y),uvImpact.z)*w;
    float airy=foam*(.13+smoothstep(.22,.75,d)*.85+.27*b);
    if(airy<.025)discard;
    gl_FragColor=vec4(mix(vec3(.45,.75,.79),vec3(.93,1.,.99),d),min(.94,airy));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const foam=new T.Mesh(geometry,material);foam.name='Atrium / waterfall spray';
 foam.renderOrder=3;foam.userData={noCollide:true,renderOnly:true};water.add(foam);
}
