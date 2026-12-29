import {stanceOrigin,stanceLength,catWidth,figureCastGLSL} from './figure-cast.js';
import {castTone,dialGLSL,dialPrint} from './cast-tone.js';
import {plateLines} from './bridge-paint.js';
import {parquetRose} from './terminal-light-shader.js';
import {keyAt} from './light-sources.js';
import {bayAt,opalReach} from './service-light.js';
import {rgb} from '../album.js';
import {paint} from '../album.js';
import * as T from 'three';
import {contains} from '../plan/geometry-v2.js';

// Graphic shadows on the floor under the cats aboard (the walker, the others with a body of their own and the crowd) and
// the loose things they push about or leave lying (the yarn, the hamster balls, the transporters, the ward trolley).
// Not shadow maps: with renderer.shadowMap.enabled the draw runs, the cabin and feature batches and group occlusion all
// step aside (draw-runs.js, cabin-batches.js, feature-batches.js, group-occlusion.js), every lit shader would be built
// again with shadow lookups, and the ship has no key light to cast from (a hemisphere, a faint overhead fill and the
// environment). Its own fittings already darken where they stand on the floor (corner-shade.js, contact-shade.js).
// So each caster leaves an inked contact shape on the floor under it, as under the ship's overhead lights: all of them one
// instanced draw of a quad, the falloff worked out in its shader (no texture), drawn among the floor decals before any
// glass (renderOrder -1, as the atrium's tree shade), writing no depth and taking no fog (it fades out well before).
// LIFT alone keeps it off the floor, in every depth mode: no polygon offset, which does nothing where the shader writes
// the depth (log depth) and whose units push away from the camera under reversed depth (three flips only the factor).
//   createFloorShadows(scene, {ground, most}) -> {begin(camera, {reach, most, all, rays}), cast(key, x, y, z, yaw, shape,
//   floor, plywood), end(), enabled, mesh, count, rays}
//   ground(x, y, z): the floor's height under a point (a ray straight down from just above it), or NaN.
//   begin: a frame's reach (metres from the eye), most (how many, the nearest first), all (any in reach, in view or
//   not: the selfie booth's lens may see them) and rays (new rays a frame, RAYS when not said). cast: one caster, its
//   lowest point at y; floor: the floor's height when it is known (standing on it), else null and the floor is found by
//   ray, kept until the caster has moved MOVED_M across or dropped below it; key: what that is kept on (an object). A
//   caster still waiting for a ray keeps its last floor within REUSE_M, or casts none this frame. end() writes the
//   frame's contacts. plywood selects the deeper ink for a contact on a container's dark timber.
export const LIFT=.02,RAYS=12;
// A caster's footprint: its half-widths across and along its heading (m), how far the centre sits ahead of the caster's
// point (m), and its darkness at the centre (0 to 1).
export const SHAPES=Object.freeze({
 cat:Object.freeze({across:catWidth,along:.48,ahead:0,dark:.55}),
 crouch:Object.freeze({across:.46,along:.56,ahead:0,dark:.58}),
 prone:Object.freeze({across:.44,along:.9,ahead:0,dark:.58}),
 ball:Object.freeze({across:1,along:1,ahead:0,dark:.32}),
 yarn:Object.freeze({across:.52,along:.52,ahead:0,dark:.5}),
 // The transporter's frame is on the floor under the driver's hips (transporter.js), its body from 1.6 m behind to
 // 1.3 m ahead and 1.4 m across.
 cart:Object.freeze({across:.82,along:1.6,ahead:-.15,dark:.42}),
 trolley:Object.freeze({across:.44,along:.42,ahead:0,dark:.45}),
 // A carried item left at its desk (carry.js): a ball of yarn or a ration tin, 0.13 m across.
 item:Object.freeze({across:.17,along:.17,ahead:0,dark:.45}),
});
// On a phone (main.public.js): the nearest few, close by, and few rays (one is about 0.1 ms of a phone's processor). The
// desktop's come with the Detail level (detail-levels.js).
export const PHONE_SHADOWS=Object.freeze({reach:10,most:16,rays:4});
// Higher than FADE_M above the floor leaves none; the footprint spreads by GROW of itself a metre up. The last FADE_FAR
// of the reach fades it out. A ray looks no further down than FADE_M (a floor further below would leave none).
const FADE_M=2.5,GROW=.3,FADE_FAR=.2,UP_M=.3,DOWN_M=FADE_M,MOVED_M=.25,REUSE_M=1;

// The shape a visitor's pose takes (remotes.js keeps their latest pose as tgt): none while seated, lying, in a tube or
// swimming (a seat, a bed and water have their own look), and in the hamster ball the ball's.
export function visitorShape(tgt,{swimming=false}={}){
 if(!tgt||tgt.rest||swimming)return null;
 if(tgt.ball)return SHAPES.ball;
 return tgt.stance==='prone'?SHAPES.prone:tgt.stance==='crouch'?SHAPES.crouch:SHAPES.cat;
}

const heelRoom=.66;
const VERTEX_PARS=`#include <common>
attribute float shadowDark;
attribute vec4 shadowFeet;
attribute vec2 shadowBearing;
varying vec4 vHeels;
varying vec2 vBearing;
varying float walker;
varying float vShadowDark;
varying vec3 vReceiver;
varying vec2 vShadowAt;`;
const VERTEX=`#include <begin_vertex>
 vHeels=shadowFeet;
 vBearing=shadowBearing;
 vReceiver=(instanceMatrix*vec4(position,1.)).xyz;
 walker=shadowDark< -1.?1.:0.;
 vShadowAt=position.xz;vShadowDark=shadowDark+walker;
 if(shadowDark< -2.){
  // One existing quad, with metre coordinates for the short throw.
  float depth=length(instanceMatrix[2].xz);
  vShadowAt=vec2(position.x*${heelRoom},(position.z+1.)*depth-${heelRoom});
  walker=2.+2.*depth-${heelRoom};
  vShadowDark=shadowDark+2.;
 }`;
const FRAGMENT_PARS=`#include <common>
${castTone}
#ifndef WARM_INLAY
uniform sampler2D plazaRose;
${dialGLSL}
#endif
varying float walker;
varying float vShadowDark;
varying vec3 vReceiver;
varying vec2 vShadowAt;
varying vec4 vHeels;
varying vec2 vBearing;
// For a source almost overhead the head overlaps the torso. Keep
// the shoes at full scale. A long human outline scaled in Z alone
// cut the quad off only 95 mm behind the heels. This is one contact
// continued into a short, tapering cast, in metres on the receiver.
float opalFoot(vec2 p,vec2 shoe,float pull){
 vec2 d=p-shoe;
 vec2 axis=vec2(-shoe.x*.61,pull*.52-shoe.y);
 float t=clamp(dot(d,axis)/max(.00001,dot(axis,axis)),0.,1.);
 return length(d-t*axis)-(.119+.073*t);
}
float opalCast(vec2 p,vec4 feet,vec2 bearing,float span){
 float gain=length(bearing);
 vec2 right=bearing/gain;
 float rate=clamp(gain-1.,0.,1.);
 // At the sill use exactly the contact ellipse in the adjoining
 // passage. The throw opens under the light, never at a paint edge.
 vec2 a=p-feet.xy,b=p-feet.zw;
 vec2 forward=vec2(-right.y,right.x);
 float ground=min(length(vec2(dot(a,right),.64225*dot(a,forward))),
                  length(vec2(dot(b,right),.64225*dot(b,forward))))-.168;
 float body=min(opalFoot(p,feet.xy,span),opalFoot(p,feet.zw,span));
 vec2 crown=vec2(p.x,(p.y-span*.635)*(.296/(span*.355)));
 body=min(body,length(crown)-.296);
 return mix(ground,min(ground,body),rate);
}
${figureCastGLSL}`;
// Integrate the hard contact edge across a screen pixel.
const FRAGMENT=`#include <alphamap_fragment>
 vec2 q=vShadowAt;
 q.x+=.24*q.y;
 float edge=length(q)-.724;
 if(vShadowDark<0.){
  if(walker>2.)edge=opalCast(vShadowAt,vHeels,vBearing,walker-2.);
  else edge=walker>.5?figureCast(vShadowAt,vHeels,vBearing):length(vShadowAt)-.74;

  diffuseColor.rgb=receiverTone(vReceiver);
  #ifndef WARM_INLAY
   // Reproject onto the brass-on-navy medallions of Deck 6. The
   // original 12 mm inlay and the neighbouring 6 mm stone carry the
   // same drawing. Keep the dial legible through the visitor's cast.
   if(abs(vReceiver.y+19.68)<.03&&abs(vReceiver.z)<2.){
    vec2 deck=vReceiver.xz+(vReceiver.xz-cameraPosition.xz)*(vReceiver.y+19.688)/max(.12,cameraPosition.y-vReceiver.y);
    vec2 rose=vec2(mod(deck.x+94.,20.)-10.,deck.y)/1.025;
    vec2 dx=dFdx(deck)*(.5/1.025),dy=dFdy(deck)*(.5/1.025);
    if(deck.x>=-96.&&deck.x<119.&&max(abs(rose.x),abs(rose.y))<1.){
     vec4 dial=textureGrad(plazaRose,.5*rose+.5,dx,dy);
     diffuseColor.rgb=mix(diffuseColor.rgb,shadeDial(dial.rgb),dial.a);
    }
   }
  #endif
 }else if(dot(vBearing,vBearing)>.5){
  // Diffuse overhead fill outside the registered pools. Bind the
  // short contact to the shoes without projecting a second light.
  vec4 boots=(vShadowAt.xyxy-vHeels)*vec4(1.,.734,1.,.734);
  edge=min(length(boots.xy),length(boots.zw))-.4;
 }
 float aa=max(fwidth(edge),.001);
 if(vShadowDark<0.)diffuseColor.a*=-vShadowDark*(1.-smoothstep(-aa*.5,aa*.5,edge));
 else if(vShadowDark>1.){
  // A lavender contact disappears on dark plywood under MIN.
  // Keep its cut, including the fade, in the timber's shadow tone.
  diffuseColor.rgb=.46*${rgb('walnut')};
  diffuseColor.a*=(vShadowDark-1.)*(1.-smoothstep(-aa*.5,aa*.5,edge));
 }
 else diffuseColor.a*=min(.86,1.55*vShadowDark)*(1.-smoothstep(-aa*.5,aa*.5,edge));
 #ifdef WARM_INLAY
  // Reproject the raised footprint to the plane of the parquet print.
  vec2 floorPoint=vReceiver.xz+(cameraPosition.xz-vReceiver.xz)*((-35.675-vReceiver.y)/(cameraPosition.y-vReceiver.y));
  vec2 tree=floorPoint+vec2(117.5,50.31751);
  // Inside edge of the brass surround in buildArrivalDeck. Neither the
  // brass nor the planter medallion takes the second ink.
  vec2 landing=abs(tree-vec2(.36,0.));
  float chamfer=max(max(landing.x-6.79,landing.y-6.9),.707107*(landing.x+landing.y-12.54));
  float timber=min(chamfer,abs(tree.y+2.2)-3.27);
  if(abs(vReceiver.y+35.655)>.008||floorPoint.x< -141.||floorPoint.x> -89.||
     timber>-.197||length(tree)<3.84||diffuseColor.a<=0.)discard;
  vec2 rose=floorPoint+vec2(129.6,52.51751);
  if(abs(rose.x)<1.7&&abs(rose.y)<1.7)
   leoRose(diffuseColor.rgb,rose,max(.003,length(fwidth(floorPoint))*.35),0.,true);
  diffuseColor.rgb=deckPlates(diffuseColor.rgb,floorPoint,1.08,cameraPosition.xz,true);
 #else
  diffuseColor.rgb=mix(vec3(1.),diffuseColor.rgb,diffuseColor.a);
  diffuseColor.a=1.;
 #endif`;
export function shadowMaterial(inlay=false){
 const m=new T.MeshBasicMaterial({name:'Walk_floor_shadow',color:paint.lavender,transparent:true,depthWrite:false,
  // Match the furniture sheet. White is neutral at an uncovered edge.
  blending:T.CustomBlending,blendEquation:T.MinEquation,blendEquationAlpha:T.AddEquation,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,fog:false,toneMapped:false});
 if(inlay){
  m.name='Arrival_parquet_cast';
  m.defines={WARM_INLAY:1};
  m.blending=T.NormalBlending;
 }
 m.onBeforeCompile=shader=>{
  if(!inlay)shader.uniforms.plazaRose=dialPrint;
  for(const [text,chunk] of [[shader.vertexShader,'#include <common>'],[shader.vertexShader,'#include <begin_vertex>'],[shader.fragmentShader,'#include <common>'],[shader.fragmentShader,'#include <alphamap_fragment>']])
   if(!text.includes(chunk))throw Error('floor shadows: the shader has no '+chunk);
  shader.vertexShader=shader.vertexShader.replace('#include <common>',VERTEX_PARS).replace('#include <begin_vertex>',VERTEX);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',FRAGMENT_PARS+(inlay?plateLines+parquetRose:'')).replace('#include <alphamap_fragment>',FRAGMENT);
 };
 m.customProgramCacheKey=()=>inlay?'walk-floor-shadow-inlay':'walk-floor-shadow';
 return m;
}
// CPU reference for the contact print. Pixel width is in local quad units.
export function shadowAt(x,z,dark,pixel=.001){
 const u=Math.abs(x+.24*z),v=Math.abs(z);
 const edge=Math.hypot(u,v)-.724;
 const t=Math.min(1,Math.max(0,.5+edge/Math.max(.001,pixel)));
 return Math.min(.86,1.55*dark)*(1-t*t*(3-2*t));
}

export function createFloorShadows(scene,{ground=()=>NaN,most=200,arrivalFloor=null}={}){
 const geometry=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);geometry.deleteAttribute('uv');
 const dark=new T.InstancedBufferAttribute(new Float32Array(most),1);dark.setUsage(T.DynamicDrawUsage);geometry.setAttribute('shadowDark',dark);
 const feet=new T.InstancedInterleavedBuffer(new Float32Array(6*most),6).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('shadowFeet',new T.InterleavedBufferAttribute(feet,4,0));
 geometry.setAttribute('shadowBearing',new T.InterleavedBufferAttribute(feet,2,4));
 const mesh=new T.InstancedMesh(geometry,shadowMaterial(),most);mesh.name='Walk_floor_shadows';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.matrixWorldAutoUpdate=false;mesh.renderOrder=-1;mesh.count=0;mesh.visible=false;
 mesh.userData.noCollide=true;scene.add(mesh);
 // The amber inlay has less blue than lavender. MIN on its own would turn
 // a walker's shadow brown as it leaves the light. Reuse the same buffers
 // for the timber, including its actual joints, only when a contact can
 // reach it. Other decks still submit just the original contact batch.
 const inlay=arrivalFloor?new T.InstancedMesh(geometry,shadowMaterial(true),0):null;
 if(inlay){
  inlay.instanceMatrix=mesh.instanceMatrix;
  inlay.name='Parquet contact ink';inlay.visible=false;
  inlay.frustumCulled=false;inlay.matrixAutoUpdate=false;inlay.matrixWorldAutoUpdate=false;
  inlay.userData.noCollide=true;
  inlay.renderOrder=-1.5;mesh.add(inlay);
 }
 // This frame's candidates (struct of arrays, as many as cast), then the nearest `cap` of them written.
 let n=0,size=0,cap=most,reach=0,all=false,enabled=true,rays=0,budget=RAYS,open=false;
 let X=new Float32Array(0),Y=X,Z=X,C=X,S=X,A=X,L=X,D=X,R=X,order=new Uint32Array(0);
 // Left and right boot centres, relative to the cast's origin. A
 // recorded visitor has no live joints. Use the heading and the same
 // neutral stance as the rig rather than decoding another pose.
 let pose=new Float32Array(0);
 const landed=new WeakMap();
 function boot(i,weight,bones,foot,toe,side,x,z,cos,sin,c,s,width,length,metres){
  const a=bones?.get(foot)?.matrixWorld.elements,b=bones?.get(toe)?.matrixWorld.elements;
  let dx=side*.115*cos+.041*sin,dz=-side*.115*sin+.041*cos;
  if(a&&b){
   const u=.5*(a[12]+b[12])-x,v=.5*(a[14]+b[14])-z;
   // A freshly placed or culled rig may still have its old world matrix.
   if(u*u+v*v<.23){dx+=(u-dx)*weight;dz+=(v-dz)*weight;}
  }
  if(metres){
   pose[i]=dx*c-dz*s;pose[i+1]=dx*s+dz*c;
   return;
  }
  pose[i]=T.MathUtils.clamp((dx*c-dz*s)/width,-.64,.64);
  pose[i+1]=T.MathUtils.clamp((dx*s+dz*c)/length,length<1?-.42:-.096,length<1?.42:.16);
 }
 function contact(key,shape,x,z,c,s,i,d,metres=false){
  const k=i*6;
  if(shape!==SHAPES.cat&&shape!==SHAPES.crouch){
   pose.fill(0,k,k+6);return;
  }
  const weight=T.MathUtils.clamp((14-d)*.25,0,1);
  const bones=weight?(key?.figure??key?.walker?.figure)?.bones:null;
  pose[k+4]=c*C[i]+s*S[i];pose[k+5]=c*S[i]-s*C[i];
  boot(k,weight,bones,'foot.L','toe.L',1,x,z,c,s,C[i],S[i],A[i],L[i],metres);
  boot(k+2,weight,bones,'foot.R','toe.R',-1,x,z,c,s,C[i],S[i],A[i],L[i],metres);
 }
 const grow=k=>{size=Math.max(64,k*2);const f=a=>{const b=new Float32Array(size);b.set(a.subarray(0,n));return b;};
  X=f(X);Y=f(Y);Z=f(Z);C=f(C);S=f(S);A=f(A);L=f(L);D=f(D);R=f(R);order=new Uint32Array(size);
  const step=new Float32Array(6*size);step.set(pose);pose=step;
 };
 const frustum=new T.Frustum(),view=new T.Matrix4(),sphere=new T.Sphere(),eye=new T.Vector3(),kept=new WeakMap();
 const nearer=(a,b)=>R[a]-R[b];
 // The floor under a caster: as it was while it stays put, else a new ray while the frame has rays left.
 const floorOf=(key,x,y,z)=>{
  let k=key?kept.get(key):null;const below=k&&!(k.floor>y+.05);
  if(k&&below&&Math.abs(k.x-x)<MOVED_M&&Math.abs(k.z-z)<MOVED_M&&(Number.isFinite(k.floor)||Math.abs(k.y-y)<MOVED_M))return k.floor;
  if(rays>=budget)return below&&Math.abs(k.x-x)<REUSE_M&&Math.abs(k.z-z)<REUSE_M?k.floor:NaN;
  rays++;const floor=ground(x,y,z);
  if(key){if(!k)kept.set(key,k={x,y,z,floor});else Object.assign(k,{x,y,z,floor});}
  return floor;
 };
 return {
  mesh,
  begin(camera,{reach:far=0,most:fewer=most,all:every=false,rays:allowed=RAYS}={}){
   n=0;rays=0;budget=allowed;reach=enabled?far:0;cap=Math.min(most,fewer);all=every;open=true;
   const e=camera.matrixWorld.elements;eye.set(e[12],e[13],e[14]);
   if(!all){view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(view,camera.coordinateSystem,camera.reversedDepth);}
  },
  cast(key,x,y,z,yaw,shape,floor=null,plywood=false){
   if(!open||!(reach>0)||!shape)return false;
   const dx=x-eye.x,dz=z-eye.z,flat=dx*dx+dz*dz;if(flat>reach*reach)return false;
   const g=floor??floorOf(key,x,y,z);if(!Number.isFinite(g))return false;
   const h=Math.max(0,y-g);if(h>=FADE_M)return false;
   const spread=1+GROW*h,across=shape.across*spread,along=shape.along*spread,cos=Math.cos(yaw),sin=Math.sin(yaw);
   const cx=x+sin*shape.ahead,cz=z+cos*shape.ahead,dy=g-eye.y,d=Math.sqrt(flat+dy*dy);
   if(!all&&!frustum.intersectsSphere(sphere.set(sphere.center.set(cx,g,cz),Math.max(across,along)))){
    // The toe box can leave the frame before the end of a cast.
    // Include the far corner when the follow camera folds in.
    if(shape!==SHAPES.cat&&shape!==SHAPES.crouch)return false;
    const span=bayAt(cx,g,cz)?.figureSpan;
    if(!span)return false;
    sphere.radius=Math.hypot(heelRoom,span);
    if(!frustum.intersectsSphere(sphere))return false;
   }
   const fade=Math.min(1,(reach-d)/(reach*FADE_FAR)),k=shape.dark*(1-h/FADE_M)*fade;if(!(k>.004))return false;
   if(n>=size)grow(n+1);
   // The non-colliding finish in arrival-parquet.js is 25 mm above
   // the deck datum. The shell collider is at +6 mm. Clear the finish and
   // its 18 mm pad edging. Platforms retain their own ray height.
   const parquet=arrivalFloor&&Math.abs(g-arrivalFloor.y)<.012&&contains(arrivalFloor.polygon,[cx,cz]);
   const light=keyAt(cx,g,cz)||bayAt(cx,g,cz);
   if(light){
    const walker=shape===SHAPES.cat||shape===SHAPES.crouch;
    if(walker&&light.figureSpan){
     // Reserve the same 660 mm behind the stance as to either side.
     // Keep two real shoes even on the 54 cm crouching throw.
     const span=light.figureSpan*(shape===SHAPES.cat?1:.6),half=(heelRoom+span)*.5;
     const amount=opalReach(light,cx,cz),len=half-heelRoom;
     C[n]=light.cos;S[n]=light.sin;A[n]=heelRoom;L[n]=half;
     X[n]=cx+len*S[n];Z[n]=cz+len*C[n];Y[n]=Math.max(g,light.y+light.lift-LIFT);
     // Below -2 is the high opal. Keep the ordinary fade with
     // distance. A jump never changes the width or the ink.
     D[n]=-2-fade*(.8525+.1475*amount);R[n]=d;
     const offset=n*6;
     const live=key?.figure||key?.walker?.figure;
     let stance=live&&landed.get(key);
     if(h>.008&&stance)pose.set(stance,offset);
     else{
      contact(key,shape,cx,cz,cos,sin,n,d,true);
      if(live){
       if(!stance)landed.set(key,stance=new Float32Array(6));
       for(let j=0;j<6;j++)stance[j]=pose[offset+j];
      }
     }
     pose[offset+4]*=1+amount;pose[offset+5]*=1+amount;
     n++;
     return true;
    }
    const half=shape===SHAPES.cat?stanceLength:shape===SHAPES.crouch?1.36:shape===SHAPES.yarn?.76:along;
    const len=half*(walker?stanceOrigin:.47),s=light.sin,c=light.cos;
    // The static print's lift is relative to the deck datum. Adding
    // both lifts to the collider put bay shadows through the soles.
    const groundPlane=parquet?arrivalFloor.y+.025:g;
    Y[n]=Math.max(groundPlane,light.y+light.lift-LIFT);
    X[n]=cx+s*len;Z[n]=cz+c*len;C[n]=c;S[n]=s;
    // Positive is a local contact, [-1,0) a simple cast, [-2,-1)
    // a walking cast. A long baggage cart used to get two legs.
    A[n]=across*1.29;L[n]=half;
    D[n]=-fade*(1-h/FADE_M)-(walker?1:0);R[n]=d;
    contact(key,shape,cx,cz,cos,sin,n,d);n++;
    return true;
   }
   X[n]=cx;Y[n]=parquet?arrivalFloor.y+.025:g;Z[n]=cz;C[n]=cos;S[n]=sin;A[n]=across;L[n]=along;
   // (1,2] is the dark-stock contact with coverage in the same stream.
   D[n]=plywood?1+(1-h/FADE_M)*fade:k;R[n]=d;
   contact(key,shape,cx,cz,cos,sin,n,d);n++;
   return true;
  },
  end(){
   open=false;let count=n,pick=null;
   // (over the count: the nearest, by index, so nothing is copied or made)
   if(n>cap){for(let i=0;i<n;i++)order[i]=i;order.subarray(0,n).sort(nearer);count=cap;pick=order;}
   const m=mesh.instanceMatrix.array,f=dark.array;
   let sand=false;
   for(let i=0;i<count;i++){const j=pick?pick[i]:i,o=i*16;
    for(let t=0;t<6;t++)feet.array[6*i+t]=pose[6*j+t];
    if(!sand&&Math.abs(Y[j]+35.675)<.008&&Math.abs(X[j]+115)<29&&Math.abs(Z[j]+50.3)<9.6)sand=true;
    m[o]=C[j]*A[j];m[o+1]=0;m[o+2]=-S[j]*A[j];m[o+3]=0;m[o+4]=0;m[o+5]=1;m[o+6]=0;m[o+7]=0;
    m[o+8]=S[j]*L[j];m[o+9]=0;m[o+10]=C[j]*L[j];m[o+11]=0;m[o+12]=X[j];m[o+13]=Y[j]+LIFT;m[o+14]=Z[j];m[o+15]=1;f[i]=D[j];}
   mesh.count=count;mesh.visible=count>0;
   if(inlay){inlay.visible=sand;inlay.count=sand?count:0;}
   if(count){mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,count*16);mesh.instanceMatrix.needsUpdate=true;
    feet.clearUpdateRanges();feet.addUpdateRange(0,count*6);feet.needsUpdate=true;
    dark.clearUpdateRanges();dark.addUpdateRange(0,count);dark.needsUpdate=true;}
   return count;
  },
  get count(){return mesh.count;},get rays(){return rays;},get candidates(){return n;},
  get enabled(){return enabled;},
  set enabled(on){enabled=!!on;if(!enabled){mesh.count=0;mesh.visible=false;}},
  dispose(){mesh.removeFromParent();geometry.dispose();mesh.material.dispose();inlay?.material.dispose();},
 };
}

// A ground function for createFloorShadows over the walk's colliders (collision.js): the highest walkable floor (facing
// up) below a point, from UP_M above it, as the controller finds its feet's (controller.js groundAt).
export function collidersGround(colliders){
 const ray=new T.Ray(),cast=colliders.raycastGround||colliders.raycast;
 return (x,y,z)=>{ray.origin.set(x,y+UP_M,z);ray.direction.set(0,-1,0);const hit=cast.call(colliders,ray,UP_M+DOWN_M);return hit&&hit.normal.y>=.5?hit.point.y:NaN;};
}
