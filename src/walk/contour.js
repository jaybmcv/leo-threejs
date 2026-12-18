import * as T from 'three';
import {paint,inkScale} from '../album.js';

// The multisample renderbuffer already contains all opaque contributors,
// including the posed walker and instanced furniture. Resolve only its depth.
// Ink goes back on that same target, before its normal colour resolve.
export function createContour(renderer,pass){
 const gl=renderer.getContext();
 const depth=new T.DepthTexture(1,1,T.FloatType);
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:depth,generateMipmaps:false,format:T.RedFormat});
 const lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const uniforms={surface:{value:depth},texel:{value:new T.Vector2()},clip:{value:new T.Vector2()},
  pen:{value:new T.Color(paint.ink).convertLinearToSRGB()},inkScale,opacity:{value:1}};
 function brush(light){
  const mat=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,uniforms,
   defines:light?{LIGHT_PEN:1}:{},
   vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
   uniform highp sampler2D surface;
   uniform vec2 clip,texel;
   uniform vec3 pen;
   uniform float inkScale,opacity;
   float distanceAt(vec2 p){
    float z=texture2D(surface,p).x;
    #if defined(USE_REVERSED_DEPTH_BUFFER)
     return clip.x*clip.y/(clip.x+z*(clip.y-clip.x));
    #elif defined(USE_LOGARITHMIC_DEPTH_BUFFER)
     return exp2(z*log2(1.+clip.y))-1.;
    #else
     return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
    #endif
   }
   void main(){
    vec2 p=gl_FragCoord.xy*texel;
    float d=distanceAt(p);
    vec2 h=vec2(texel.x,0.),v=vec2(0.,texel.y);
    vec4 n=vec4(distanceAt(p-h),distanceAt(p+h),distanceAt(p-v),distanceAt(p+v));
    // Relative second differences reject the slope of a continuous deck.
    float closest=min(d,min(min(n.x,n.y),min(n.z,n.w)));
    vec4 delta=n-d;
    vec2 curvature=abs(delta.xz+delta.yw);
    float gap=.014+closest*.008;
    vec2 edge=smoothstep(vec2(gap),vec2(gap*2.4),curvature);
    float weight=max(edge.x,edge.y);
    float outer=step(closest+gap,d);
    #ifndef LIGHT_PEN
     vec4 diag=vec4(distanceAt(p-h-v),distanceAt(p+h+v),distanceAt(p+h-v),distanceAt(p-h+v));
     vec2 kink=abs(diag.xz+diag.yw-2.*d);
     weight=max(weight,.30*smoothstep(2.*gap,4.*gap,max(kink.x,kink.y)));
    #endif
    float fade=1.-smoothstep(4.,48.,closest);
    float alpha=mix(.40,.94,outer)*weight*min(inkScale,1.3)*fade;
    gl_FragColor=vec4(pen,opacity*min(alpha,.96));
   }`});
  return new T.Mesh(new T.PlaneGeometry(2,2),mat);
 }
 const fine=brush(false),lite=brush(true);
 return (view,performanceDetail)=>{
  const {x,y,z}=view.position;
  // Introduce the pen on the approach to the command deck. No colour
  // copy, depth resolve or draw in rooms that have not yet been fitted.
  const amount=T.MathUtils.smoothstep(y,34,36.3)*T.MathUtils.smoothstep(x,121,140)*(1-T.MathUtils.smoothstep(Math.abs(z),46,60));
  if(!amount||!pass.usable||renderer.getRenderTarget()!==pass.target)return;
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  target.setSize(w,h);
  pass.resolveDepth(target);
  uniforms.texel.value.set(1/w,1/h);
  uniforms.clip.value.set(view.near,view.far);
  uniforms.opacity.value=amount;
  const reset=renderer.info.autoReset;renderer.info.autoReset=false;
  try{renderer.render(performanceDetail?lite:fine,lens);}finally{renderer.info.autoReset=reset;}
 };
}
