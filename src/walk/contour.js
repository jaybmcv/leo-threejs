import * as T from 'three';
import {paint,inkScale} from '../album.js';

// The multisample renderbuffer already contains all opaque contributors,
// including the posed walker and instanced furniture. Resolve only its depth.
// Ink goes back on that same target, before its normal colour resolve.
export function createContour(renderer,pass,floorY){
 const datum=floorY(1),spacing=floorY(2)-datum;
 const gl=renderer.getContext();
 const depth=new T.DepthTexture(1,1,T.FloatType);
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:depth,generateMipmaps:false,format:T.RedFormat});
 const lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const uniforms={deck:{value:new T.Vector4()},surface:{value:depth},texel:{value:new T.Vector2()},clip:{value:new T.Vector4()},
  pen:{value:new T.Color(paint.ink).convertLinearToSRGB()},inkScale};
 function brush(light){
  const mat=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,uniforms,
   defines:light?{LIGHT_PEN:1}:{},
   vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
   uniform highp sampler2D surface;
   uniform vec4 clip;
   uniform vec2 texel;
   uniform vec3 pen;
   uniform vec4 deck;
   const float pitch=${spacing.toFixed(5)};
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
    // Test the neighbours against the surface under the pen. Across a
    // roof or rail the near sample can be metres in front of a sloping
    // background. Using its smaller tolerance for the whole footprint
    // turns the background slope into extra votes against the outline.
    float localGap=.032+.014*d;
    vec4 j=smoothstep(vec4(localGap),vec4(2.2*localGap),abs(delta));
    // Inverse eye depth varies linearly over a projected plane. Cancel
    // a grazing slope in that space, then compare at the nearer scale.
    vec4 slope=delta*(d/max(n,vec4(.001)));
    vec2 bend=abs(slope.xz+slope.yw);
    // Do not put a second stroke down the middle of a thin rail.
    vec2 pinch=min(delta.xz,delta.yw);
    bend*=1.-smoothstep(vec2(gap),vec2(2.*gap),pinch);
    float edge=clamp(1.09*(max(bend.x,bend.y)/gap-0.9),0.,1.);
    // Smooth interiors cannot contribute any ink. Avoid the four
    // diagonal reads and the destination blend over those large fields.
    if(edge==0.)discard;
    // Use the depth *span* at this same five-sample edge, in units
    // of eye depth. A real opening against sky or a second building
    // keeps its hairline long after a handle on the same plane.
    float span=max(max(n.x,n.y),max(n.z,n.w))-closest;
    if(closest>=62.&&span<.075*closest)discard;
    // A stencil and a plate can be centimetres apart in height and
    // metres apart along a grazing ray. Test the landing hit by the
    // pixel, even on approach from the other side of a doorway. All
    // five hits must belong to the SAME deck before we leave the join
    // to the plate drawing. A post, a stair or a real drop keeps ink.
    float ray=dot(2.*p-1.,deck.xy)+deck.z;
    float level=deck.w+ray*d;
    float rise=level-pitch*floor(level/pitch+.5);
    if(abs(rise)<.055){
     vec2 dv=2.*texel*deck.xy;
     vec4 neighbour=rise+delta*ray+n*vec4(-dv.x,dv.x,-dv.y,dv.y);
     if(all(lessThan(abs(neighbour),vec4(.055))))discard;
    }
    // At the turn of a shelf the depth jump along a slanting ray
    // can exceed gap. A horizontal plane has a known inverse-depth
    // slope of one pixel of rise divided by ray. Measure the taps
    // towards the horizon and away from it in those units.
    if(bend.y>.9*gap){
     float pixel=max(1e-6,2.*texel.y*deck.y*d);
     float scale=abs(ray)/pixel;
     vec2 grade=(ray>0.?slope.zw:slope.wz)*scale;
     float band=gap*scale;
     // Face to underside. Beyond the footprint of a continuous
     // fold a real gap must still carry the full outline.
     float lip=min(min(grade.x-.37,1.20-grade.x),min(grade.y+.80,.155-grade.y));
     lip=min(lip,min(band-.24,.93-band));
     // At an inside corner the receding shelf meets a diagonal
     // upstand. Both lateral taps follow that upright. A back
     // edge parallel to the horizon keeps its ink.
     float traverse=min(abs(slope.x),abs(slope.y))*scale;
     float inset=min(min(-grade.y-.35,1.83+grade.y),.16-abs(grade.x));
     inset=min(inset,min(4.*traverse-.04,1.25-band));
     lip=max(lip,inset);
     edge=mix(edge,clamp(1.09*(bend.x/gap-.9),0.,1.),smoothstep(0.,.16,lip));
    }
    float votes=dot(j,vec4(1.));
    float shoulder=0.;
    #ifndef LIGHT_PEN
     // One clean step puts the edge between two adjacent samples.
     // Follow that pair along the rail instead of letting the four
     // diagonal taps change sides together on every pixel stair.
     // At a corner or junction we still need the local 3x3 footprint.
     bool singleStep=max(max(j.x,j.y),max(j.z,j.w))>.999&&votes<1.04;
     vec2 ex=h,ey=v,base=p;
     if(singleStep){
      vec2 offset=sign(j.yw-j.xz)*step(.9,j.xz+j.yw);
      ex=.5*offset*texel;
      ey=4.*offset.yx*texel;
      base=p+ex;
     }
     vec4 diag=vec4(distanceAt(base-ex-ey),distanceAt(base+ex+ey),distanceAt(base+ex-ey),distanceAt(base-ex+ey));
     // At a railing the background can change more than once.
     // Count samples relative to the foreground of the pair.
     vec4 dist=singleStep?diag-closest:abs(diag-d);
     float tol=singleStep?gap:localGap;
     vec4 same=smoothstep(vec4(tol),vec4(2.2*tol),dist);
     float along=dot(same,vec4(1.));
     float support=votes+(singleStep&&d>closest+gap?4.-along:along);
     // Suppress pinpoint background leaks at sloped T joints. On the
     // background side, a real edge continues into the next pixel.
     float farSide=step(closest+gap,d);
     // Bend and neighbourhood support both estimate coverage. Use
     // the lesser once so a half-covered pixel does not become a gap.
     // Two votes include a confirmed edge and its continuation.
     // Keep that pair visible on the far side of a dark inset.
     // Along a long silhouette the sample just outside the turn
     // sees less of the line. Give the opposite sample that share.
     // Leave tight clearances (keys, chair handles) alone.
     float broad=smoothstep(0.86*closest,1.38*closest,span);
     shoulder=broad*clamp(support-3.,0.,1.)*0.96;
     float coverage=singleStep ? .57*(support-2.)+.63-.20*broad : .60*support-.48;
     edge=min(edge,max(coverage,0.));
     edge*=1.-smoothstep(4.,5.85,support)*farSide;
    #else
     edge*=1.-smoothstep(2.75,4.,votes);
    #endif
    float outer=smoothstep(.6*gap,1.9*gap,d-closest);
    // Close, group, silhouette. Thin the *inside* shoulder first,
    // then let the same coverage retire continuously at both scales.
    float silhouette=smoothstep(.075*closest,.44*closest,span);
    float middle=smoothstep(7.,27.,closest);
    float farField=smoothstep(24.,62.,closest);
    float fade=mix(1.,.21+.39*silhouette,middle);
    fade=mix(fade,.32*silhouette,farField);
    fade*=1.-.36*middle*(1.-outer);
    float alpha=mix(.74,1.,max(outer,shoulder))*edge*min(inkScale,1.3)*fade;
    // Judge the post against its projection. The two faces of the
    // 39–52 mm square sections together present about 55 mm across.
    // Thin the background shoulder before the ink on the post. At
    // grazing angles a pan moves a post by nearly twice as much, so
    // keep that shoulder tucked in. Leave close work at full weight.
    vec2 angle=(2.*p-1.)*clip.zw;
    float sweep=smoothstep(.80,.93,abs(angle.x));
    float width=.055/(2.*clip.w*texel.y*closest);
    float solid=smoothstep(2.71,4.44,width);
    float shoulderPress=smoothstep(3.16,4.89,width);
    float inside=mix(.14,1.06,solid);
    float outside=mix(.045,mix(.92,.049,sweep),shoulderPress);
    float oblique=1.-.23*sweep*(1.-smoothstep(8.,14.,width));
    float press=mix(inside*oblique,outside,outer);
    alpha*=mix(press,1.,smoothstep(13.,22.,width));
    gl_FragColor=vec4(pen,min(alpha,.96));
   }`});
  return new T.Mesh(new T.PlaneGeometry(2,2),mat);
 }
 const fine=brush(false),lite=brush(true);
 // Both the boarding hall and the rest of the walk render through
 // this pass. Keep one depth resolve and the same two brush programs.
 const contours=(view,performanceDetail)=>{
  if(!pass.usable||renderer.getRenderTarget()!==pass.target)return;
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  target.setSize(w,h);
  pass.resolveDepth(target);
  uniforms.texel.value.set(1/w,1/h);
  const e=view.matrixWorld.elements,proj=view.projectionMatrix.elements;
  uniforms.clip.value.set(view.near,view.far,1/proj[0],1/proj[5]);
  uniforms.deck.value.set(e[1]/proj[0],e[5]/proj[5],-e[9],e[13]-datum);
  const reset=renderer.info.autoReset;renderer.info.autoReset=false;
  try{renderer.render(performanceDetail?lite:fine,lens);}finally{renderer.info.autoReset=reset;}
 };
 // Link the matching resolve along with the hall. First use would
 // otherwise synchronise the page with every preceding texture upload.
 contours.prepare=performanceDetail=>renderer.compile(performanceDetail?lite:fine,lens);
 pass.contours=contours;
 return contours;
}
