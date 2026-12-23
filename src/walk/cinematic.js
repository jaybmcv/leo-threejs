import * as T from 'three';

// Run on the resolved canvas, after the walk has composited its three depth
// ranges. The framebuffer already contains ACES-mapped display RGB. Do not
// apply three's output conversion again or touch the DOM / instrument panels.
const vertexShader=`
 varying vec2 st;
 void main(){st=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}
`;
const header=`
 varying vec2 st;
 uniform vec2 pixel;
 uniform sampler2D image;
 vec3 readAt(vec2 offset){return texture2D(image,st+offset*pixel).rgb;}
 float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
`;
// Four bilinear taps cover each 4x4 footprint. Threshold each separately
// so a thin bright trim can survive reduction without lifting the whole deck.
const isolate=header+`
 vec3 light(vec2 p){
  vec3 c=readAt(p);
  float peak=max(max(c.r,c.g),c.b);
  return c*c*smoothstep(.74,.99,peak)*smoothstep(.46,.94,luma(c));
 }
 void main(){
  gl_FragColor=vec4(.25*(light(vec2(-1.,-1.))+light(vec2(1.,-1.))+
   light(vec2(-1.,1.))+light(vec2(1.,1.))),1.);
 }
`;
const blur=header+`
 void main(){
  vec3 c=readAt(vec2(0.))*.227027;
  c+=(readAt(vec2(1.384615,0.))+readAt(vec2(-1.384615,0.)))*.316216;
  c+=(readAt(vec2(3.230769,0.))+readAt(vec2(-3.230769,0.)))*.070270;
  gl_FragColor=vec4(c,1.);
 }
`;
const finish=header+`
 uniform sampler2D glow;
 uniform float dy;
 // Filter along a high-contrast contour. Preserve pixels at a local
 // extremum (including single-pixel stars) and skip flat regions.
 vec3 edgeAA(){
  vec3 c=readAt(vec2(0.));
  float m=luma(c),a=luma(readAt(vec2(-.65,.65))),b=luma(readAt(vec2(.65,.65)));
  float d=luma(readAt(vec2(-.65,-.65))),e=luma(readAt(vec2(.65,-.65)));
  float lo=min(min(a,b),min(d,e)),hi=max(max(a,b),max(d,e));
  if(hi-lo<max(.048,hi*.125)||m<lo-.075||m>hi+.075)return c;
  vec2 along=vec2(a+b-d-e,a+d-b-e);
  along*=min(4.,.87/max(.001,length(along)));
  vec3 filtered=.5*(readAt(along)+readAt(-along));
  float y=luma(filtered);
  return y<lo||y>hi?c:mix(c,filtered,.58);
 }
 vec3 bloom(float offset){return texture2D(glow,st+vec2(0.,dy*offset)).rgb;}
 void main(){
  vec3 c=edgeAA();
  vec3 light=bloom(0.)*.227027+(bloom(1.384615)+bloom(-1.384615))*.316216
    +(bloom(3.230769)+bloom(-3.230769))*.070270;
  float y=luma(c);
  // A gentle S curve with cool shadows and warm highlights. Preserve
  // endpoints and ease the glow back out of white enamel and pale sky.
  c+=c*(1.-c)*(.24*(y-.46)+mix(vec3(-.036,.006,.078),vec3(.075,.017,-.042),y));
  c+=.135*light*(1.-c);
  vec2 q=st*2.-1.;
  c*=1.-.074*smoothstep(.32,1.97,dot(q,q));
  gl_FragColor=vec4(c,1.);
 }
`;

const storageKey='leo-cinematic';
export function createCinematic(renderer){
 let enabled=true;
 try{enabled=localStorage.getItem(storageKey)!=='off';}catch{}
 const size=new T.Vector2(),step=new T.Vector2(),small=new T.Vector2();
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const triangle=new T.BufferGeometry();
 triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const original={value:null},vertical={value:0};
 const target=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false});
 const bright=target(),soft=target();
 function make(fragmentShader,uniforms){
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false});
  const mesh=new T.Mesh(triangle,material);mesh.frustumCulled=false;return mesh;
 }
 const extract=make(isolate,{image:original,pixel:{value:step}});
 const horizontal=make(blur,{image:{value:bright.texture},pixel:{value:small}});
 const result=make(finish,{image:original,pixel:{value:step},glow:{value:soft.texture},dy:vertical});
 function release(){
  original.value?.dispose();original.value=null;
  bright.dispose();soft.dispose();
 }
 function draw(){
  if(!enabled||renderer.getRenderTarget())return;
  const {x:w,y:h}=renderer.getDrawingBufferSize(size);
  if(!w||!h||Math.max(w,h)>renderer.capabilities.maxTextureSize)return;
  const img=original.value?.image;
  if(!img||img.width!==w||img.height!==h){
   original.value?.dispose();
   const t=original.value=new T.FramebufferTexture(w,h);
   t.minFilter=t.magFilter=T.LinearFilter;
   const x=Math.ceil(w/4),y=Math.ceil(h/4);
   bright.setSize(x,y);soft.setSize(x,y);
   step.set(1/w,1/h);small.set(1/x,1/y);vertical.value=1/y;
  }
  renderer.copyFramebufferToTexture(original.value);
  // Keep the ship and all three finishing draws in the frame counters.
  const reset=renderer.info.autoReset;
  renderer.info.autoReset=false;
  try{
   renderer.setRenderTarget(bright);renderer.render(extract,camera);
   renderer.setRenderTarget(soft);renderer.render(horizontal,camera);
   renderer.setRenderTarget(null);renderer.render(result,camera);
  }finally{
   renderer.setRenderTarget(null);renderer.info.autoReset=reset;
  }
 }
 return {
  draw,release,
  prepare(){
   if(!enabled)return;
   const target=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel();
   try{
    renderer.setRenderTarget(bright);renderer.compile(extract,camera);
    renderer.setRenderTarget(soft);renderer.compile(horizontal,camera);
    renderer.setRenderTarget(null);renderer.compile(result,camera);
   }finally{renderer.setRenderTarget(target,face,level);}
  },
  get enabled(){return enabled;},
  set enabled(value){
   enabled=!!value;
   if(!enabled)release();
   try{localStorage.setItem(storageKey,enabled?'on':'off');}catch{}
  },
  dispose(){release();triangle.dispose();for(const o of [extract,horizontal,result])o.material.dispose();}
 };
}
