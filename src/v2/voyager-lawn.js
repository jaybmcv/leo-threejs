import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {ATRIUM_SIGNATURE_TREES} from '../plan/atrium-v2.js';
import {walkCanvas} from '../walk/canvas.js';
import {phase6Programme} from './phase6-programme.js';
import {getAtriumQuality} from './atrium-quality.js';
import {keepsGeometry} from './shader-hooks.js';

const CELL=4,SPACING=.215,CAPACITY=36000,REACH=.08,TOP_TOLERANCE=.003,GROUND_TONE=.98,TONES=[0x7ea95b,0x8bb566],colours=TONES.map(c=>new T.Color(c));
const edgeOffsets=[-REACH,0,REACH].flatMap(x=>[-REACH,0,REACH].filter(z=>x||z).map(z=>[x,z]));
const hash=(x,z,k=0)=>{let n=Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(k+1,1274126177);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;};
const key=(x,z)=>x+','+z;

// Use the finished lawn triangles, including every structural cut. Paving and
// other decks never enter the sampler. This also works on a prepared ship.
export function lawnSampler(paving,y){
 const bins=new Map(),p=paving.geometry.attributes.position,c=paving.geometry.attributes.color,ix=paving.geometry.index,v=new T.Vector3();
 paving.updateWorldMatrix(true,false);
 for(let i=0;i<(ix?.count??p.count);i+=3){
  const ids=[0,1,2].map(k=>ix?ix.getX(i+k):i+k);
  const tone=colours.findIndex(t=>ids.every(n=>Math.hypot(c.getX(n)-t.r,c.getY(n)-t.g,c.getZ(n)-t.b)<.012));if(tone<0)continue;
  const world=ids.map(n=>v.fromBufferAttribute(p,n).applyMatrix4(paving.matrixWorld).toArray());if(world.some(q=>Math.abs(q[1]-y)>TOP_TOLERANCE))continue;
  const tri=world.map(q=>[q[0],q[2]]),xs=tri.map(q=>q[0]),zs=tri.map(q=>q[1]),cross=(tri[1][0]-tri[0][0])*(tri[2][1]-tri[0][1])-(tri[1][1]-tri[0][1])*(tri[2][0]-tri[0][0]);if(Math.abs(cross)<1e-8)continue;
  const sign=Math.sign(cross),edges=tri.flatMap((a,i)=>{const b=tri[(i+1)%3],dx=b[0]-a[0],dz=b[1]-a[1];return[-dz*sign,dx*sign,(dz*a[0]-dx*a[1])*sign];}),row={edges,tone:TONES[tone]};
  for(let x=Math.floor(Math.min(...xs)/CELL);x<=Math.floor(Math.max(...xs)/CELL);x++)for(let z=Math.floor(Math.min(...zs)/CELL);z<=Math.floor(Math.max(...zs)/CELL);z++){
   const k=key(x,z);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(row);
  }
 }
 const sample=(x,z)=>{for(const {edges:e,tone} of bins.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))||[])if(e[0]*x+e[1]*z+e[2]>=-1e-6&&e[3]*x+e[4]*z+e[5]>=-1e-6&&e[6]*x+e[7]*z+e[8]>=-1e-6)return tone;return 0;};
 return {bins,sample};
}

// Reserve the actual planting and furniture footprints. Paving is cut out of the sampler.
export function lawnBlocker(layout,planting=[]){
 const y=layout.decks[5].y,{parts,beds}=phase6Programme(layout,{atriumOnly:true}),ground=[...parts.filter(p=>p.deck===6&&p.at[1]-p.size[1]/2<y+.3),...beds],bins=new Map();
 const put=(p,w,d)=>{for(let x=Math.floor((p.x-w)/CELL);x<=Math.floor((p.x+w)/CELL);x++)for(let z=Math.floor((p.z-d)/CELL);z<=Math.floor((p.z+d)/CELL);z++){const k=key(x,z);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(p);}};
 for(const p of ground){const c=Math.cos(p.yaw),s=Math.sin(p.yaw),w=p.size[0]/2+.18,d=p.size[2]/2+.18;put({x:p.at[0],z:p.at[2],c,s,w,d},Math.abs(c)*w+Math.abs(s)*d,Math.abs(s)*w+Math.abs(c)*d);}
 // Voyager Park's top extends beneath two of the residential wings.
 // The passage is only 2 mm above it. Reserve the actual floor plan, not
 // the park rectangle, which also contains the open lawns at its sides.
 // Before the desktop refit, the original cabin footprints include the
 // setback at the door. Keep their planter-side edges in the same place.
 const keepClear=(x0,x1,z0,z1)=>{
  const w=.5*(x1-x0)+REACH,d=.5*(z1-z0)+REACH;
  put({x:.5*(x0+x1),z:.5*(z0+z1),c:1,s:0,w,d},w,d);
 };
 for(const lane of layout.circulation?.corridors||[]){
  if(lane.deck!==6||lane.kind!=='wing')continue;
  const [[x,z],[endX,endZ]]=lane.points;
  if(x===endX)keepClear(x-lane.width/2,x+lane.width/2,Math.min(z,endZ),Math.max(z,endZ));
 }
 for(const room of layout.cabins||[]){
  if(room.deck!==6||room.row!=='wing')continue;
  const xs=room.polygon.map(p=>p[0]),zs=room.polygon.map(p=>p[1]);
  keepClear(Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs));
 }
 for(const t of ATRIUM_SIGNATURE_TREES){const r=1.4+REACH;put({x:t.x,z:t.z,r},r,r);}
 for(const [x,z,radius] of planting){const r=radius+REACH;put({x,z,r},r,r);}
 return (x,z)=>{
  for(const p of bins.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))||[]){const dx=x-p.x,dz=z-p.z;if(p.r?dx*dx+dz*dz<p.r*p.r:Math.abs(p.c*dx-p.s*dz)<p.w&&Math.abs(p.s*dx+p.c*dz)<p.d)return true;}
  return false;
 };
}

const grain=`
float lawnHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float lawnNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(lawnHash(i),lawnHash(i+vec2(1,0)),f.x),mix(lawnHash(i+vec2(0,1)),lawnHash(i+vec2(1,1)),f.x),f.y);}
`;
const shadedMaterials=new WeakSet();
let turfTexture;
function clippedTurf(){
 if(turfTexture)return turfTexture;
 const cv=walkCanvas();if(!cv)return null;
 cv.width=cv.height=384;const ctx=cv.getContext('2d');
 ctx.fillStyle='#879582';ctx.fillRect(0,0,384,384);
 for(let i=0;i<21000;i++){const x=hash(i,23)*384,y=hash(i,28)*384,angle=hash(i,17)*6.28+.52*Math.sin(x*.031),len=1+hash(i,41)*8;
  ctx.strokeStyle=i%3?'rgba(52,72,45,.45)':'rgba(219,226,173,.65)';ctx.lineWidth=.5+hash(i,63)*1.3;
  for(const dx of x<10?[0,384]:x>374?[0,-384]:[0])for(const dy of y<10?[0,384]:y>374?[0,-384]:[0]){
   ctx.beginPath();ctx.moveTo(x+dx,y+dy);ctx.lineTo(x+dx+Math.cos(angle)*len,y+dy+Math.sin(angle)*len);ctx.stroke();}
 }
 turfTexture=new T.CanvasTexture(cv);turfTexture.wrapS=turfTexture.wrapT=T.RepeatWrapping;turfTexture.anisotropy=4;return turfTexture;
}
export function shadeLawn(material,y,rich=false){
 // Prepared materials and clones keep userData, but lose shader functions.
 // Only a material patched in this runtime can skip installing the shader.
 if(shadedMaterials.has(material))return;shadedMaterials.add(material);material.userData.voyagerLawn=true;
 const base=material.onBeforeCompile,cache=material.customProgramCacheKey.bind(material);
 material.onBeforeCompile=function(shader,renderer){
  base.call(this,shader,renderer);
  const turf=rich&&clippedTurf();if(turf)shader.uniforms.clippedTurf={value:turf};
  shader.vertexShader='varying vec2 vLawnPlan; varying float vLawnMask;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`vec4 lawnWorld=modelMatrix*vec4(transformed,1.0);
vLawnPlan=lawnWorld.xz;vLawnMask=0.0;
#ifdef USE_COLOR
vLawnMask=step(abs(lawnWorld.y-(${y.toFixed(4)})),${TOP_TOLERANCE})*max(1.0-step(0.012,distance(color,vec3(${colours[0].toArray().join(',')}))),1.0-step(0.012,distance(color,vec3(${colours[1].toArray().join(',')}))));
#endif
#include <project_vertex>`);
  shader.fragmentShader=(turf?'uniform sampler2D clippedTurf;\n':'')+'varying vec2 vLawnPlan; varying float vLawnMask;\n'+grain+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
if(vLawnMask>0.5){
 float mottling=lawnNoise(vLawnPlan*2.7);
 float flecks=lawnNoise(vLawnPlan*23.0+19.3);
 float grainFade=1.0-smoothstep(.018,.085,max(length(dFdx(vLawnPlan)),length(dFdy(vLawnPlan))));
 ${turf?`vec3 fibre=texture2D(clippedTurf,vLawnPlan*.53).rgb;
 float turfPatch=lawnNoise(vLawnPlan*.61+vec2(19.,7.));
 vec2 second=mat2(.69,-.72,.72,.69)*vLawnPlan*.97+vec2(.38,.69);
 fibre=mix(fibre,texture2D(clippedTurf,second).rgb,.28+.18*turfPatch);
 diffuseColor.rgb*=mix(vec3(.70,.79,.70),vec3(.95,.97,.80),turfPatch)*(.52+fibre.g*.98);`:''}
 diffuseColor.rgb*=${GROUND_TONE}+(mottling-.5)*.10+(flecks-.5)*.28*grainFade;
}`);
 };
 material.onBeforeCompile.keepsGeometry=keepsGeometry(base);
 material.customProgramCacheKey=()=>cache()+'|voyager-lawn-3'+rich;material.needsUpdate=true;
}

// Sample the existing tree shade at each tuft's root when its cell is filled.
function treeShade(decal){
 const map=decal?.material.map,image=map?.image;
 if(!image?.width||!image.height)return null;
 const canvas=walkCanvas();if(!canvas)return null;
 const w=canvas.width=image.width,h=canvas.height=image.height,ctx=canvas.getContext('2d');
 ctx.drawImage(image,0,0);const {data}=ctx.getImageData(0,0,w,h);
 // The decal texture uses the same tint throughout and varies its alpha.
 let solid=0;
 for(let i=4;i<data.length;i+=4)if(data[i+3]>data[solid+3])solid=i;
 const tint=new T.Color().setRGB(data[solid]/255,data[solid+1]/255,data[solid+2]/255,T.SRGBColorSpace).multiply(decal.material.color);
 decal.updateWorldMatrix(true,false);if(map.matrixAutoUpdate)map.updateMatrix();
 const y=new T.Vector3().fromBufferAttribute(decal.geometry.attributes.position,0).applyMatrix4(decal.matrixWorld).y;
 const bvh=new MeshBVH(decal.geometry,{indirect:true,setBoundingBox:false}),inverse=decal.matrixWorld.clone().invert();
 const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0).transformDirection(inverse)),opacity=decal.material.opacity/255;
 const at=(x,z)=>data[(z*w+x)*4+3],{clamp,lerp}=T.MathUtils;
 return {tint,y,alpha(x,z){
  ray.origin.set(x,y+1,z).applyMatrix4(inverse);let light=1;
  for(const {uv} of bvh.raycast(ray,decal.material.side)){
   map.transformUv(uv);
   const u=clamp(uv.x*w-.5,0,w-1),v=clamp(uv.y*h-.5,0,h-1),i=Math.floor(u),j=Math.floor(v),k=Math.min(i+1,w-1),l=Math.min(j+1,h-1);
   const alpha=lerp(lerp(at(i,j),at(k,j),u-i),lerp(at(i,l),at(k,l),u-i),v-j);
   light*=1-alpha*opacity;
  }
  return Math.round((1-light)*255);
 }};
}

function tuftGeometry(){
 const p=[],c=[],normals=[];
 for(let k=0;k<3;k++){
  const a=k*2.39996,cs=Math.cos(a),sn=Math.sin(a),r=.012+k*.003,w=.006+.003*(k%2),reach=.029+.008*(k%3),height=.066+.017*((k*3)%5);
  // Each tuft contains three narrow grass blades and tapers to points. The
  // lawn's existing edge clearance, growth fade and shade decals stay intact.
  for(const [x,y,z,tone] of [[-w,0,r,.64],[w,0,r,.72],[-w*.5,height,r+reach,1.21]]){
   p.push(x*cs+z*sn,y,-x*sn+z*cs);normals.push(0,1,0);c.push(tone*.97,tone,tone*.85);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));return g;
}

export function createVoyagerLawn(ship,scene,layout,{phone=false,getQuality=getAtriumQuality}={}){
 const paving=ship.facade?.getObjectByName('P6_atrium_floor_actual');if(!paving)return null;
 const y=layout.decks[5].y+.006;
 shadeLawn(paving.material,y,!phone);
 // The far/phone floor uses the same geometry with a Basic material.
 ship.v2DistantArchitecture?.traverse(o=>{if(o.isMesh&&o.geometry===paving.geometry)shadeLawn(o.material,y,!phone);});
 if(phone)return {update(){},stats:{phone:true,instances:0}};
 const planting=ship.facade.getObjectByName('P6_atrium_gardens')?.userData.lawnPlanting;
 const shade=treeShade(ship.facade.getObjectByName('P6_atrium_tree_shade'));
 const shadeAlpha=new T.InstancedBufferAttribute(new Uint8Array(CAPACITY),1,true).setUsage(T.DynamicDrawUsage);
 const {bins,sample}=lawnSampler(paving,y),blocked=lawnBlocker(layout,planting),cells=new Map(),matrix=new T.Matrix4(),tint=new T.Color();
 const uniforms={lawnRadius:{value:getQuality()==='balanced'?12:18},lawnGrowth:{value:getQuality()==='performance'?0:1},lawnShadeTint:{value:shade?.tint??new T.Color(0)},lawnShadeY:{value:shade?.y??y}},material=new T.MeshStandardMaterial({name:'Voyager_short_grass',vertexColors:true,side:T.DoubleSide,roughness:paving.material.roughness});
 material.onBeforeCompile=shader=>{
  const shadeVarying='varying vec2 vLawnShade;\n';
  Object.assign(shader.uniforms,uniforms);shader.vertexShader=shadeVarying+'attribute float lawnShadeAlpha; uniform float lawnRadius; uniform float lawnGrowth;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`vec3 lawnBase=(modelMatrix*instanceMatrix*vec4(0,0,0,1)).xyz;
float growth=(1.0-smoothstep(lawnRadius*.48,lawnRadius,distance(lawnBase,cameraPosition)))*lawnGrowth;
transformed*=vec3(sqrt(growth),growth,sqrt(growth));
#if defined(USE_COLOR) && defined(USE_INSTANCING_COLOR)
vColor.rgb=instanceColor*mix(vec3(${GROUND_TONE}),color,growth);
#endif
vLawnShade=vec2(lawnShadeAlpha,(modelMatrix*instanceMatrix*vec4(transformed,1.0)).y);
#include <project_vertex>`);
  // Both faces take the light from above, like the floor beneath them.
  shader.fragmentShader=shadeVarying+'uniform vec3 lawnShadeTint; uniform float lawnShadeY;\n'+shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal *= faceDirection;');
  // Blend like the floor decal above its plane. The decal still covers the blade roots.
  shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`#include <fog_fragment>
if(vLawnShade.x>0.0&&vLawnShade.y>=lawnShadeY){
 vec3 shade=lawnShadeTint;
 #ifdef TONE_MAPPING
 shade=toneMapping(shade);
 #endif
 shade=linearToOutputTexel(vec4(shade,1.0)).rgb;
 #ifdef USE_FOG
 shade=mix(shade,fogColor,fogFactor);
 #endif
 gl_FragColor.rgb=mix(gl_FragColor.rgb,shade,vLawnShade.x);
}`);
 };
 // Keep the blade program distinct when corner shading wraps the compile hook.
 material.customProgramCacheKey=()=>'voyager-short-grass';
 const mesh=new T.InstancedMesh(tuftGeometry(),material,CAPACITY);mesh.name='Voyager_lawn_blades';mesh.userData={noCollide:true,keepLive:true,v2Deck:6};mesh.frustumCulled=false;mesh.count=0;
 mesh.geometry.setAttribute('lawnShadeAlpha',shadeAlpha);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.setColorAt(0,tint);mesh.instanceColor.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 const stats={instances:0,capacity:CAPACITY,draws:1},last=new T.Vector3(Infinity,Infinity,Infinity);let lastRange=0,lastTime=0;
 const cell=(cx,cz)=>{
  const k=key(cx,cz);if(cells.has(k))return cells.get(k);const points=[];
  // A global jittered lattice avoids overlapping samples at cell boundaries.
  for(let ix=Math.ceil(cx*CELL/SPACING);ix<Math.ceil((cx+1)*CELL/SPACING);ix++)for(let iz=Math.ceil(cz*CELL/SPACING);iz<Math.ceil((cz+1)*CELL/SPACING);iz++){
   const x=(ix+.15+hash(ix,iz)*.7)*SPACING,z=(iz+.15+hash(ix,iz,1)*.7)*SPACING,tone=sample(x,z);
   if(!tone||blocked(x,z)||!edgeOffsets.every(([a,b])=>sample(x+a,z+b)))continue;
   points.push({x,z,tone,turn:hash(ix,iz,2)*Math.PI*2,size:.68+hash(ix,iz,3)*.48,tint:.94+hash(ix,iz,4)*.10,shade:shade?.alpha(x,z)??0});
  }
  cells.set(k,points);return points;
 };
 return {mesh,stats,update(camera,now=performance.now()){
  const level=getQuality(),target=level==='performance'?0:1,range=level==='balanced'?12:18,dt=lastTime?Math.min(.1,(now-lastTime)/1000):.1;lastTime=now;
  uniforms.lawnGrowth.value=T.MathUtils.damp(uniforms.lawnGrowth.value,target,6,dt);
  uniforms.lawnRadius.value=T.MathUtils.damp(uniforms.lawnRadius.value,range,5,dt);
  const at=camera.position,radius=Math.max(range,uniforms.lawnRadius.value)+2;
  mesh.visible=uniforms.lawnGrowth.value>.002&&Math.abs(at.y-y)<radius;
  if(!mesh.visible)return;
  if(at.distanceToSquared(last)<1&&Math.abs(radius-lastRange)<.15)return;
  last.copy(at);lastRange=radius;const radiusSq=radius*radius;let n=0;
  for(let cx=Math.floor((at.x-radius)/CELL);cx<=Math.floor((at.x+radius)/CELL);cx++)for(let cz=Math.floor((at.z-radius)/CELL);cz<=Math.floor((at.z+radius)/CELL);cz++){
   if(!bins.has(key(cx,cz)))continue;
   for(const p of cell(cx,cz)){if((p.x-at.x)**2+(p.z-at.z)**2>radiusSq)continue;
    if(n===CAPACITY)throw Error('Voyager grass instance budget exceeded');
    matrix.makeRotationY(p.turn);matrix.elements[5]=p.size;matrix.setPosition(p.x,y,p.z);mesh.setMatrixAt(n,matrix);
    shadeAlpha.array[n]=p.shade;
    tint.setHex(p.tone).multiplyScalar(p.tint);mesh.setColorAt(n++,tint);
   }
  }
  mesh.count=n;stats.instances=n;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;shadeAlpha.needsUpdate=true;
 }};
}
