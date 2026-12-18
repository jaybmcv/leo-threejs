import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VRMSpringBoneLoaderPlugin} from '@pixiv/three-vrm-springbone';
import {createWalker} from './avatar.js';
import {FUR_COLOURS,cleanFur} from './fur-colours.js';

// Voyager's Reach og-cats/blueberry.glb. Retain all eight VRM spring nodes,
// including the three intermediate bones between Leo's five tail handles.
const tailNames={
 'spine.007':'1','spine.011':'VRM_helper1','spine.009':'2','spine.013':'VRM_helper2',
 'spine.008':'3','spine.012':'VRM_helper3','spine.010':'4','spine.014':'5','spine.014_end':'end'
};
export async function createPlayerWalker(legacy,motion,options){
 if(typeof __BLUEBERRY_URL__!=='undefined'&&__BLUEBERRY_URL__&&!globalThis.LEO_WALK_PHONE&&new URLSearchParams(location.search).get('blueberry')!=='0'){
  try{return await createWalker(loadBlueberry,motion,options);}
  catch(error){console.warn('Blueberry unavailable, using the standard walker.',error);}
 }
 return createWalker(legacy,motion,options);
}

let bytes;
export async function loadBlueberry({height},url=__BLUEBERRY_URL__){
 // Only immutable bytes are shared between the early hall and the full walk.
 bytes??=fetch(url).then(r=>{
  if(!r.ok)throw Error('Blueberry HTTP '+r.status);
  return r.arrayBuffer();
 }).catch(e=>{bytes=null;throw e;});
 return parseBlueberry(await bytes,height);
}

export async function parseBlueberry(buffer,height){
 const loader=new GLTFLoader().register(p=>new VRMSpringBoneLoaderPlugin(p));
 const gltf=await loader.parseAsync(buffer,'');
 const model=gltf.scene,manager=gltf.userData.vrmSpringBoneManager;
 if(!manager?.joints.size)throw Error('Blueberry VRM spring chain missing');
 const meshes=[],skeletons=new Set(),materials=new Set(),textures=new Set(),root=new T.Group();
 root.name='Blueberry';root.add(model);
 // Leo's face and clothing tools work in a 1.7 m bind frame. A change
 // of units on the positions cancels out at the entrance to skinning.
 root.updateMatrixWorld(true);
 const sourceHeight=new T.Box3().setFromObject(model,true).getSize(new T.Vector3()).y;
 const units=1.7/sourceHeight,fromBind=new T.Matrix4().makeScale(1/units,1/units,1/units);
 root.scale.setScalar(height/sourceHeight);
 model.traverse(o=>{
  const name=o.userData.originalName??o.name;
  if(o.isBone&&tailNames[name]){
   o.userData.sourceBoneName=name;
   o.userData.originalName='Tail_springBone_'+tailNames[name];
  }
  o.name=o.userData.originalName??o.name;
  if(!o.isSkinnedMesh)return;
  const g=o.geometry;
  g.scale(units,units,units);
  for(const delta of g.morphAttributes.position??[])for(let i=0;i<delta.count;i++)
   delta.setXYZ(i,delta.getX(i)*units,delta.getY(i)*units,delta.getZ(i)*units);
  o.bindMatrix.multiply(fromBind);
  o.boundingBox=o.boundingSphere=null;
  o.castShadow=o.receiveShadow=true;
  meshes.push(o);skeletons.add(o.skeleton);materials.add(o.material);
  for(const v of Object.values(o.material))if(v?.isTexture)textures.add(v);
 });
 for(const joint of manager.joints)joint.bone.matrixAutoUpdate=true;
 root.updateMatrixWorld(true);
 manager.setInitState();
 const body=meshes.find(m=>m.name==='body');
 // The reduced VRM includes bare arms beneath the sleeves. Suppress
 // only triangles fully inside the fitted sleeve, keeping wrists intact.
 const {position}=body.geometry.attributes,index=body.geometry.index.array,keep=[];
 const covered=i=>{
  const x=Math.abs(position.getX(i)),y=position.getY(i);
  return x>.116&&x<.539&&y>.865&&y<1.115;
 };
 for(let i=0;i<index.length;i+=3){
  if(covered(index[i])&&covered(index[i+1])&&covered(index[i+2]))continue;
  keep.push(index[i],index[i+1],index[i+2]);
 }
 body.geometry.setIndex(keep);
 // Only one boot carries a redundant white vertex colour. Match its
 // partner so both can share a draw without changing the shoe badge.
 const boot=meshes.find(m=>m.name==='shoes.001');
 boot.geometry.deleteAttribute('color');
 boot.material=meshes.find(m=>m.name==='shoes').material;
 const {ears,setFur}=blueberryFinish(materials);
 const spring=tailDynamics(root,manager);
 let clock=0,disposed=false;
 return {
  root,model,meshes,springBoneManager:manager,setFur,blinkSource:body,
  finishPose(dt,state,catnip){
   if(disposed)return;
   clock+=Number.isFinite(dt)?T.MathUtils.clamp(dt,0,.05):0;
   const idle=state.grounded&&(!state.stance||state.stance==='stand')&&!state.emote&&!state.rest&&!state.swimming?1-T.MathUtils.smoothstep(state.speed,0,.85):0;
   // The VRM has eyelid shapes but no ear joints. Flex only the soft
   // tips in bind space. Avoid closing both lids all the way through the lashes.
   const pulse=(period,offset,width)=>1-T.MathUtils.smoothstep(Math.abs((clock+offset)%period-period*.5),0,width);
   ears.set(.075*pulse(5.7,1.1,.17),.067*pulse(6.8,.4,.19)).multiplyScalar(idle);
   const sleep=state.rest?.kind==='lie'&&state.rest.hammock?state.rest.weight:0;
   const blink=Math.max(.79*pulse(4.3,.13,.114),sleep*.94,catnip*.26);
   body.morphTargetInfluences.fill(blink);
   spring(dt,idle,clock);
  },
  dispose(){
   if(disposed)return;disposed=true;
   for(const joint of [...manager.joints])manager.deleteJoint(joint);
   for(const mesh of meshes)mesh.geometry.dispose();
   for(const m of materials)m.dispose();
   for(const texture of textures){texture.dispose();texture.image?.close?.();}
   for(const s of skeletons)s.dispose();
   root.removeFromParent();
  }
 };
}

// Solve in world space after all of Leo's body, seat and board overrides.
// A held render frame restores the last solution. A discontinuity restarts
// from the current hips, without yanking the tail across the ship.
function tailDynamics(root,manager){
 const joints=[...manager.joints].map(({bone})=>({bone,q:bone.quaternion.clone()}));
 const base=root.getObjectByName('Tail_springBone_1'),rest=base.quaternion.clone();
 const last=new T.Vector3(),pos=new T.Vector3(),rotation=new T.Quaternion(),prev=new T.Quaternion();
 const swish=new T.Quaternion(),axis=new T.Vector3(0,0,1);
 let first=true,time=0;
 return (dt,idle,clock)=>{
  root.updateWorldMatrix(true,false);
  pos.setFromMatrixPosition(root.matrixWorld);
  root.getWorldQuaternion(rotation);
  const reset=first||dt>.25||dt<0||!Number.isFinite(dt)||pos.distanceToSquared(last)>9||prev.angleTo(rotation)>2.5;
  if(idle>0)base.quaternion.copy(rest).multiply(swish.setFromAxisAngle(axis,.135*idle*Math.sin(clock*1.9)));
  for(const {bone,q} of joints)bone.quaternion.copy(q);
  base.updateWorldMatrix(true,true);
  if(reset){manager.reset();time=0;first=false;}
  else{
   time+=Math.min(dt,.05);
   while(time+1e-9>=1/60){manager.update(1/60);time-=1/60;}
  }
  for(const {bone,q} of joints)q.copy(bone.quaternion);
  last.copy(pos);prev.copy(rotation);
 };
}

function blueberryFinish(materials){
 const ears=new T.Vector2(),tint=new T.Vector3();
 for(const m of materials){
  if(m.name!=='body'&&m.name!=='clothes')continue;
  const fur=m.name==='body';
  m.roughness=fur?.85:.88;
  m.onBeforeCompile=s=>{
   s.uniforms.berryTint={value:tint};s.uniforms.berryEars={value:ears};
   s.vertexShader='varying vec3 berryBind; uniform vec2 berryEars;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    berryBind=position;
    ${fur?`float tip=smoothstep(1.46,1.68,position.y);
    float flex=position.x>0.?berryEars.x:berryEars.y;
    transformed.z-=tip*flex;
    transformed.x+=sign(position.x)*tip*flex*.45;`:''}`);
   s.fragmentShader='varying vec3 berryBind; uniform vec3 berryTint;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    ${fur?`float coat=smoothstep(.018,.13,diffuseColor.b-diffuseColor.r);
    if(berryTint.b>0.)diffuseColor.rgb=mix(diffuseColor.rgb,berryTint*diffuseColor.b,coat);
    vec2 grain=vMapUv*vec2(1240.,540.);
    grain.x+=sin(grain.y*.31+berryBind.y*23.)*.51;
    float tuft=fract(52.982*fract(dot(floor(grain),vec2(.06711,.005837))))-.5;
    diffuseColor.rgb*=1.+.19*coat*tuft*(1.-smoothstep(.0006,.003,length(fwidth(vMapUv))));`:`
    float fleece=(1.-smoothstep(.047,.22,diffuseColor.r))*smoothstep(.55,.67,berryBind.y);
    float crease=sin(berryBind.y*73.+3.7*sin(berryBind.x*16.)+berryBind.z*22.);
    diffuseColor.rgb+=fleece*vec3(.009,.010,.016)*(.91+.42*crease);`}`)
    .replace('#include <opaque_fragment>',`
    float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    float nap=fract(52.982*fract(dot(floor(vMapUv*2048.),vec2(.06711,.005837))))-.5;
    float nearDetail=1.-smoothstep(.001,.009,length(fwidth(vMapUv)));
    outgoingLight+=${fur?'coat*vec3(.049,.129,.21)':'fleece*vec3(.024,.031,.05)'}*edge*edge*(1.+nap*.38*nearDetail);
    // The low sun at the end of a room catches the nap along the silhouette.
    #if NUM_DIR_LIGHTS > 0
     vec3 key=directionalLights[0].direction;
     float back=smoothstep(.34,.94,-dot(key,normalize(vViewPosition)));
     float contour=smoothstep(-.39,.25,dot(normal,key));
     outgoingLight+=directionalLights[0].color*back*contour*pow(edge,2.4)*2.85;
    #endif
    #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>fur?'blueberry-fur':'blueberry-clothes';
  m.onBeforeCompile.keepsGeometry=!fur;m.onBeforeCompile.keepsPositions=!fur;
 }
 return {ears,setFur(value){
  const index=cleanFur(value),rgb=FUR_COLOURS[index].rgb;
  if(!index)tint.set(0,0,0);
  else tint.set(...rgb.map(v=>Math.pow(v/209,2.2)));
 }};
}
