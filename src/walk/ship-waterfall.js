import * as T from 'three';
import {ATRIUM_WATERFALL} from '../plan/atrium-v2.js';
import {templateBounds} from './template-bounds.js';
// Each indexed waterfall tier keeps its own mouth. Soft, interrupted streams
// reveal the rocks between channels and fan out into aerated water at the foot.
export function dressWaterfalls(objects,clock,slopes){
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
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('flowCoords',new T.Float32BufferAttribute(coords,4));geom.computeBoundingSphere();
 const mat=new T.ShaderMaterial({name:'Ship / cascading water',transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:clock,flow:{value:slopes}},vertexShader:`
 attribute vec4 flowCoords;varying vec4 fall;void main(){fall=flowCoords;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 #include <logdepthbuf_vertex>
 }`.replace('attribute vec4','#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec4'),fragmentShader:`
 #include <common>
 #include <logdepthbuf_pars_fragment>
 varying vec4 fall;uniform sampler2D flow;uniform float time;
 void main(){
 #include <logdepthbuf_fragment>
 float px=fall.z,py=fall.w,t=time;
 float a=texture2D(flow,vec2(px*.31+.003*t,py*.060+t*.091)).b;
 float b=texture2D(flow,vec2(px*.87+.028*a,py*.117+t*.20)).r;
 float c=texture2D(flow,vec2(px*1.81+.05*a,py*.19+t*.275)).b;
 float side=min(fall.x,1.-fall.x);float edge=smoothstep(.004,.17,side-.05*a+.022*b);
 float ribs=smoothstep(.31,.78,a*.42+b*.38+c*.20);
 float foam=(1.-smoothstep(.015,.29,fall.y))*(.12+.44*c);
 vec3 colour=mix(vec3(.21,.45,.46),vec3(.91,.97,.94),.16+.68*ribs+.16*foam);
 float alpha=edge*(.09+.60*ribs+.17*foam);if(alpha<.035)discard;
 gl_FragColor=vec4(colour,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});o.geometry=geom;o.material=mat;o.renderOrder=2;count++;
 }return count;
}
