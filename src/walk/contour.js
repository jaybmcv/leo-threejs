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
  pen:{value:new T.Color(paint.ink).convertLinearToSRGB()},inkScale};
 function brush(light){
  const mat=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,uniforms,
   defines:light?{LIGHT_PEN:1}:{},
   vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
   uniform highp sampler2D surface;
   uniform vec2 clip,texel;
   uniform vec3 pen;
   uniform float inkScale;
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
    // Vote along the boundary, not across a single sample. A crack at
    // a multisample join gives one isolated deep pixel. It has neither
    // support on its own side nor a second vote from the other side.
    float closest=min(d,min(min(n.x,n.y),min(n.z,n.w)));
    float gap=.032+.014*closest;
    vec4 delta=n-d;
    vec4 j=smoothstep(vec4(gap),vec4(2.2*gap),abs(delta));
    // Inverse eye depth varies linearly over a projected plane. Cancel
    // a grazing slope in that space, then compare at the nearer scale.
    vec4 slope=delta*(d/max(n,vec4(.001)));
    vec2 bend=abs(slope.xz+slope.yw);
    // Do not put a second stroke down the middle of a thin rail.
    vec2 pinch=min(delta.xz,delta.yw);
    bend*=1.-smoothstep(vec2(gap),vec2(2.*gap),pinch);
    float edge=smoothstep(gap,2.3*gap,max(bend.x,bend.y));
    // Smooth interiors cannot contribute any ink. Avoid the four
    // diagonal reads and the destination blend over those large fields.
    if(edge==0.||closest>=72.)discard;
    float votes=dot(j,vec4(1.));
    #ifndef LIGHT_PEN
     vec4 diag=vec4(distanceAt(p-h-v),distanceAt(p+h+v),distanceAt(p+h-v),distanceAt(p-h+v));
     float support=votes+dot(smoothstep(vec4(gap),vec4(2.2*gap),abs(diag-d)),vec4(1.));
     // Suppress pinpoint background leaks at sloped T joints. On the
     // background side, a real edge continues into the next pixel.
     float farSide=step(closest+gap,d);
     float lonely=smoothstep(3.5,5.5,support)*farSide;
     edge*=smoothstep(1.28,2.7,support)*(1.-lonely);
    #else
     edge*=1.-smoothstep(2.75,4.,votes);
    #endif
    float outer=smoothstep(.6*gap,1.9*gap,d-closest);
    float fade=1.-smoothstep(6.,72.,closest);
    float alpha=mix(.43,.93,outer)*edge*min(inkScale,1.3)*fade;
    gl_FragColor=vec4(pen,min(alpha,.96));
   }`});
  return new T.Mesh(new T.PlaneGeometry(2,2),mat);
 }
 const fine=brush(false),lite=brush(true);
 return (view,performanceDetail)=>{
  if(!pass.usable||renderer.getRenderTarget()!==pass.target)return;
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  target.setSize(w,h);
  pass.resolveDepth(target);
  uniforms.texel.value.set(1/w,1/h);
  uniforms.clip.value.set(view.near,view.far);

  const reset=renderer.info.autoReset;renderer.info.autoReset=false;
  try{renderer.render(performanceDetail?lite:fine,lens);}finally{renderer.info.autoReset=reset;}
 };
}
