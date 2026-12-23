import {encloseFold} from '../v2/draw-bounds.js';
import {reducePrint} from './print-distance.js';
import {rgb} from '../album.js';
import {PICKUP} from './atrium-provisions.js';
import * as T from 'three';
import {dispatchBoard} from './ship-life-props.js';
import {makePerformer} from './ship-life-cast.js';
import {SHAPES} from './floor-shadows.js';

// Placements measured in the prepared walk. Stay off the tour, interactive
// cushions, treadmill belts and lake bridge. No network identities or colliders.
export function dutyStops(layout,stalls){
 const stops=[];
 function at(slot,role,x,y,z,degrees){
  stops.push({slot,role,x,y,z,yaw:T.MathUtils.degToRad(degrees)});
 }
 function room(id,...marks){
  const room=layout.rooms.find(r=>r.id===id);if(!room)return;
  const [x,y,z]=room.center;
  for(const [slot,role,dx,dz,yaw,dy=.006] of marks)at(slot,role,x+dx,y+dy,z+dz,yaw);
 }
 room('d02-arrival-1',[0,'speaker',-9.15,-5.58,-25],[1,'listener',-9.75,-4.26,155]);
 room('d02-hangar-9',[0,'flight',-8,-16,124],[1,'signal',-5,-17,214,.025]);
 room('d03-inspection-aft',[0,'engineer',6.5,3.4,-114]);
 room('d16-library-2',[0,'reader',3.55,4.6,-42],[1,'lookout',-.9,-19.5,165]);
 room('d16-gym-3',[0,'training',4.5,4.9,-39]);
 const lake=layout.decks[5].y;
 at(0,'listener',64.58,lake,-4.52,96);
 at(1,'speaker',66,lake,-4.66,-84);
 const cafe=stalls.find(s=>s.text==='COFFEE');
 if(cafe){
  at(0,'service',cafe.x+PICKUP.x+PICKUP.across,cafe.y,cafe.z+PICKUP.z+PICKUP.reach,180);
  at(1,'break',cafe.x+1.25,cafe.y,cafe.z-3.06,-53);
 }
 return stops;
}

// Fold the two sides as a unit. The eye sees the larger silhouette
// before the leaf tips in the botanical sheet stop resolving.
const trayUniforms=`
 attribute vec4 cropFold;
 varying vec3 tray;
 ${reducePrint}
`;
const foldLeaves=`
 tray=vec3(0.);
 if(uv.y<.25){
  float shelf=4.404+.88*floor((position.y-4.4)/.88);
  vec3 bank=vec3(9.*round(position.x/9.),shelf+.18,sign(position.z)*(abs(position.z)>9.5?12.:7.));
  float range=length(cameraPosition-(modelMatrix*vec4(bank,1.)).xyz);
  // The chive tips are lost before the wider lettuce and fruit.
  float spacing=floor(uv.x*8.)==4.?.021:.036;
  float group=cropFold.w<0.?0.:reducePrint(range,spacing);
  transformed=mix(position,cropFold.xyz,group);
  tray=vec3(group,cropFold.w,fract(uv.y*8.));
 }else{
  float tip=smoothstep(.015,.99,fract(uv.y*4.));
  float gust=sin(airTime*1.31+position.x*.91+position.z*.66);
  float flutter=sin(airTime*2.67-position.y*3.4+position.x*1.5);
  transformed.xz+=tip*vec2(.042*gust+.013*flutter,.026*flutter);
 }
`;
const drawCrest=`
 if(tray.x>0.){
  float k=floor(vMapUv.x*8.);
  float u=fract(vMapUv.x*8.)-.5,h=tray.z;
  float face=floor(tray.y);
  float tilt=fract(tray.y)-.5;
  // Keep the top in one piece. Draw the fold of each fan *inside*
  // that contour. The high shoulder changes with each planting.
  float px=max(fwidth(h),.002);
  float edge=abs(u+tilt*(h+.16));
  float split=min((k==4.?1.15:.91)*edge,.52+tilt*.27-u*.35);
  float fold=h+split-(.76+tilt*.16);
  float line=max(.54*fwidth(fold),.001);
  vec3 crest=k==1.||k==4.?${rgb('shoot')}:${rgb('leaf')};
  vec3 field=mix(${rgb('pine')},crest,smoothstep(-line,line,fold));
  if(face>1.)field=face>2.?${rgb('pine')}:crest;
  if(face==1.)field=mix(field,${rgb('ink')},1.-smoothstep(.1*px,1.04*px,.98-h));
  if((k==1.||k>4.)&&diffuseColor.r>diffuseColor.g*1.15&&diffuseColor.a>.69&&face==1.)
   field=mix(field,diffuseColor.rgb,.9);
  diffuseColor.rgb=mix(diffuseColor.rgb,field,smoothstep(.32,.82,tray.x));
  diffuseColor.a=max(diffuseColor.a,smoothstep(h-.38,h+.38,tray.x*1.53-.11));
 }
`;

// The atlas uses a quarter-height cell per leaf. Its first row of vertices
// stays pinned to the stem. Lengthen the swing on the pendant fern tips.
function ventilation(scene,time,still){
 const names=still?[]:['Garden / spilling fern border','Garden / trellis and pendant baskets','Garden / shade canopy'];
 for(const line of [-12,-7,7,12])names.push('Hydroponics / row '+line);
 const plants=[];
 let material;
 for(const name of names){
  const o=scene.getObjectByName(name);
  if(!o?.isMesh||!o.geometry.attributes.uv)continue;
  if(!material){
   material=o.material.clone();
   material.name='Garden / ventilated leaves';
   material.customProgramCacheKey=()=>'garden-breeze-v2';
   material.defaultAttributeValues={cropFold:[0,0,0,0]};
   material.onBeforeCompile=shader=>{
    shader.uniforms.airTime=time;
    shader.vertexShader='uniform float airTime;'+trayUniforms+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+foldLeaves);
    shader.fragmentShader='varying vec3 tray;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+drawCrest);
   };
  }
  if(o.geometry.attributes.cropFold)encloseFold(o.geometry,material.onBeforeCompile,'cropFold');
  plants.push([o,o.material]);o.material=material;
 }
 return ()=>{for(const [o,original] of plants)o.material=original;material?.dispose();};
}

// Single transparent batch. Billboards rooted at the two group heads and
// the cups on the service counter, with depth testing against the machine.
function steam(stalls,time){
 const verts=[],corners=[],indices=[];
 function plume(x,y,z,w,h,seed){
  const i=verts.length/3;
  for(const [s,t] of [[-1,0],[1,0],[1,1],[-1,1]]){
   verts.push(x,y,z);corners.push(s*w,t*h,s,t,seed);
  }
  indices.push(i,i+1,i+2,i,i+2,i+3);
 }
 for(const {x,y,z,text} of stalls){
  for(const s of [-1,1])plume(x+s*.184,y+1.13,z+1.012,.14,.54,x+s);
  if(/COFFEE|TEA/.test(text))for(const i of [-3,0,3])plume(x+i*.26,y+1.084,z-1.26,.17,.58,x+i);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 const a=new T.InterleavedBuffer(new Float32Array(corners),5);
 g.setAttribute('billboard',new T.InterleavedBufferAttribute(a,4,0));
 g.setAttribute('phase',new T.InterleavedBufferAttribute(a,1,4));g.setIndex(indices);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:time},
  vertexShader:`#include <common>
   #include <logdepthbuf_pars_vertex>
   attribute vec4 billboard;
   attribute float phase;
   varying vec3 mist;
   varying float fade;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    fade=1.-smoothstep(7.,18.,length(p.xyz));
    mist=vec3(billboard.zw,phase);
    p.xy+=billboard.xy;
    gl_Position=projectionMatrix*p;
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`#include <common>
   #include <logdepthbuf_pars_fragment>
   varying vec3 mist;
   varying float fade;
   uniform float clock;
   void main(){
    #include <logdepthbuf_fragment>
    float y=mist.y;
    float t=clock*2.7+mist.z;
    float x=mist.x-y*(.32*sin(t-y*7.)+.23*cos(t*.67-y*4.));
    float curl=x+.16*sin(t*1.25-y*12.);
    float strand=exp(-x*x/(.012+.24*y))+.54*exp(-curl*curl/(.008+.083*y));
    float a=fade*strand*(.28+.097*sin(t-y*9.))*smoothstep(0.,.08,y)*(1.-smoothstep(.16,1.,y));
    gl_FragColor=vec4(.94,.93,.89,a);
    #include <colorspace_fragment>
   }`});
 const mesh=new T.Mesh(g,m);mesh.name='Market / espresso steam';return mesh;
}

export async function createShipLife(scene,layout,stalls,createCat,{still=false}={}){
 const stops=dutyStops(layout,stalls);
 const actors=[];
 try{
  for(let i=0;i<2;i++)actors.push(await makePerformer(createCat,i));
 }catch(error){for(const a of actors)a.dispose();throw error;}
 const root=new T.Group();root.name='Ship life';root.userData.noCollide=true;scene.add(root);
 const time={value:0},restore=ventilation(scene,time,still);
 const mist=!still&&stalls.length?steam(stalls,time):null;
 if(mist)root.add(mist);
 const bay=layout.rooms.find(r=>r.id==='d02-hangar-9');
 const board=bay?dispatchBoard():null;
 if(board){
  board.stand.position.set(bay.center[0],bay.center[1]+1.0175,bay.center[2]-50);
  root.add(board.stand);
 }
 const near=[null,null],dist=[0,0];
 function nearest(p){
  near.fill(null);dist.fill(32**2);
  for(const s of stops){
   if(Math.abs(s.y-p.y)>3.1)continue;
   const d=(s.x-p.x)**2+(s.z-p.z)**2;
   if(d<dist[s.slot]){near[s.slot]=s;dist[s.slot]=d;}
  }
 }
 function assign(actor,stop){
  if(actor.stop===stop)return;
  actor.set(stop);actor.stop=stop;
 }
 const sphere=new T.Sphere(),frustum=new T.Frustum(),view=new T.Matrix4();
 return {root,stops,
  // Culled performers still need their skinned programs on the first
  // frame. Let the loader sample them without putting them on stage.
  shaderRoots:actors.map(a=>a.group),
  // Choose the same duties as update(), so the warm-up sees the final
  // maps. No attachment, elapsed time, animation or visibility change.
  prepare(p){
   nearest(p);
   for(let i=0;i<actors.length;i++)if(near[i])assign(actors[i],near[i]);
  },
  update(dt,p,camera,enabled,photo=false){
   root.visible=enabled;
   if(!enabled)return;
   time.value+=Math.min(.08,dt);
   if(board){
    const at=board.stand.position;
    board.stand.visible=Math.abs(p.y-at.y)<3.5&&(p.x-at.x)**2+(p.z-at.z)**2<32**2;
    if(board.stand.visible)board.update(still?1.7:time.value);
   }
   if(mist)mist.visible=stalls.some(s=>Math.abs(p.y-s.y)<4&&(s.x-p.x)**2+(s.z-p.z)**2<22**2);
   nearest(p);
   camera.updateWorldMatrix(true,false);
   frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth);
   for(let i=0;i<actors.length;i++){
    const a=actors[i],s=near[i];
    if(s)sphere.center.set(s.x,s.y+.89,s.z);
    sphere.radius=1.18;
    if(!s||(!photo&&!frustum.intersectsSphere(sphere))||dist[i]<.53**2){
     if(a.group.parent)a.group.removeFromParent();
     continue;
    }
    assign(a,s);
    if(!a.group.parent)root.add(a.group);
    a.update(still?1.7:time.value,still?null:p,dt);
   }
  },
  heads(add){
   if(!root.visible)return;
   for(const a of actors)if(a.group.parent)add(a.group.position);
  },
  shadows(batch){
   if(!root.visible)return;
   for(const a of actors)if(a.group.parent){
    const s=a.stop;batch.cast(a,s.x,s.y,s.z,s.yaw,SHAPES.cat,s.y);
   }
  },
  dispose(){
   for(const a of actors)a.dispose();
   board?.dispose();restore?.();mist?.geometry.dispose();mist?.material.dispose();root.removeFromParent();
  }
 };
}
