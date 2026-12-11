import {stockPair,stockShading} from './mixed-stock-material.js';
// Native finish materials share vertex data. One ordered multi-draw can retain
// each member's exact roughness and metalness via its draw index.
import * as T from 'three';
import {packetPoses} from './packet-poses.js';
import {sameMapUV,optionalMapUV,packetTextureShader} from './packet-textures.js';
const proto=T.Material.prototype, skip=new Set(['id','uuid','name','version','roughness','metalness','color','emissive','emissiveIntensity','_listeners','userData','onBeforeCompile','customProgramCacheKey','defaultAttributeValues']);
const same=(a,b)=>a===b||a?.isColor&&b?.isColor&&a.equals(b)||(a?.isVector2&&b?.isVector2||a?.isEuler&&b?.isEuler)&&a.equals(b)||a&&b&&Object.getPrototypeOf(a)===Object.prototype&&Object.getPrototypeOf(b)===Object.prototype&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&a[k]===b[k]);
export function nativeFinishFamily(renderer,pictures=false,sided=false,glass=false,optionalMaps=false,tinted=false,wide=false,stock=false,perMap=false,coats=false){
 const capacity=wide&&renderer.capabilities.maxVertexUniforms>=2048?128:32;
 const coated=m=>m.onBeforeCompile?.shipPlateOffsets===true&&m.onBeforeCompile?.solidPlateWitness===true&&m.onBeforeCompile?.orderedMultiDraw===true&&!!m.onBeforeCompile?.finishAtlas&&!!m.onBeforeCompile?.finishZones;
 const native=m=>m.onBeforeCompile===proto.onBeforeCompile||m.onBeforeCompile?.poseMatrices===true&&m.onBeforeCompile.cornerShade===true;
 const stateOK=(a,b)=>a.finishLight===b.finishLight&&a.finishPractical===b.finishPractical&&!!a.cornerShade===!!b.cornerShade;
 const defaults=m=>{const v={...m.defaultAttributeValues};if(v.shipPanelUV?.length===2&&v.shipPanelUV.every(x=>x===0))delete v.shipPanelUV;return JSON.stringify(v);};
 let guide=null,original=null;const layer=new Int32Array(capacity);
 const poses=packetPoses(), moving=new WeakMap();
 const cache=new WeakMap(),tuples=new WeakMap(),physical=new Float32Array(4*capacity),radiance=new Float32Array(4*capacity),slots=new Int32Array(capacity),current=[];
 const opacities=new Float32Array(capacity),faceSlots=new Int32Array(capacity),sideCache=new WeakMap(),poseSide=new WeakMap();let standard=null,basic=null;const shading=new Int32Array(capacity),vertexSlots=new Int32Array(capacity);let mask=0,colorMask=0;
 const face=m=>!m.transparent&&!m.wireframe&&!m.polygonOffset&&!m.stencilWrite&&!m.clippingPlanes&&!m.normalMap&&!m.bumpMap&&!m.transmission&&!m.alphaToCoverage&&(m.side===T.DoubleSide||m.side===T.FrontSide);
 const mapLimit=perMap&&renderer.capabilities.maxTextures>=32?8:4,transforms=perMap?new Float32Array(9*mapLimit):null;
 const multimap=pictures&&(renderer.capabilities?.maxTextures??0)>=16;
 function valid(m){return (m?.constructor===T.MeshStandardMaterial||m?.constructor===T.MeshBasicMaterial)&&!m.roughnessMap&&!m.metalnessMap&&!m.wireframe&&!m.clippingPlanes&&!m.displacementMap&&
 (m.onBeforeCompile===proto.onBeforeCompile||m.onBeforeCompile.solidPlateWitness)&&m.onBeforeRender===proto.onBeforeRender;}
 function like(a,b){
  if(a===b)return true;if(a.constructor!==b.constructor||!valid(a)||!valid(b))return false;
  const pair=coats&&!a.transparent&&!b.transparent&&(coated(a)&&native(b)||native(a)&&coated(b))&&stateOK(a.onBeforeCompile,b.onBeforeCompile);
  if(!pair&&a.customProgramCacheKey()!==b.customProgramCacheKey())return false;
  const A=a.onBeforeCompile,B=b.onBeforeCompile;if(!pair&&(A.finishAtlas!==B.finishAtlas||A.finishZones!==B.finishZones)||A.finishLight!==B.finishLight||A.finishPractical!==B.finishPractical)return false;
  if(a.defaultAttributeValues!==b.defaultAttributeValues&&(pair?defaults(a)!==defaults(b):JSON.stringify(a.defaultAttributeValues)!==JSON.stringify(b.defaultAttributeValues)))return false;
  for(const k of Object.keys(a))if(!skip.has(k)&&!(tinted&&k==='vertexColors'&&!a.transparent&&!b.transparent)&&!(glass&&k==='opacity'&&a.transparent&&b.transparent)&&!same(a[k],b[k])&&!(sided&&k==='side'&&face(a)&&face(b))&&!(multimap&&k==='map'&&(optionalMaps?optionalMapUV(a,b,current,perMap,mapLimit):sameMapUV(a,b))&&(current.includes(b.map)||current.length<mapLimit)))return false;
  for(const k of Object.keys(b))if(!skip.has(k)&&!(k in a))return false;return true;
 }
 function compatible(a,b){
  if(coats&&(guide||coated(b))){if(standard&&basic||guide&&guide.constructor!==b.constructor||original&&original.constructor!==b.constructor)return false;
   if(guide&&!like(guide,b)||original&&!like(original,b))return false;}
  if(!stock)return like(a,b);
  const match=(x,y)=>!x||x===y||((x.constructor===y.constructor)?like(x,y):stockPair(x,y,same,{sided,tinted,mapOK:multimap&&(optionalMaps?optionalMapUV(x,y,current,perMap,mapLimit):sameMapUV(x,y))&&(current.includes(y.map)||current.length<mapLimit)}));
  return match(a,b)&&match(standard,b)&&match(basic,b);
 }
 function material(m,transformed=false,instanceShader=null){const both=coats&&!!guide&&!!original,blend=stock&&!!standard&&!!basic;if(blend)m=standard;if(both)m=guide;const split=sided&&mask===3,tint=tinted&&colorMask===3;const maps=multimap&&current.length>1?current.slice():null,key=maps?.map(t=>t?.id??'white').join('/');let bank=split?(transformed?poseSide:sideCache):transformed?moving:cache,slot=m;
  if(maps||tint||blend||instanceShader||both){bank=tuples.get(m);if(!bank)tuples.set(m,bank=new Map());slot=(both?'|guideLayer':'')+(instanceShader?'|instance-pool':'')+(key||'')+(blend?'|stock':'')+(tint?'|colors':'')+(split?'|s':'')+(transformed?'|poses':'');if(!bank.has(slot)&&bank.size>=12){const oldest=bank.keys().next().value;bank.get(oldest).copy.dispose();bank.delete(oldest);}}
  let row=bank.get(slot);if(!row||row.ver!==m.version||row.hook!==m.onBeforeCompile){const copy=m.clone();
  if(tint)copy.vertexColors=true;if(maps)copy.map=maps.find(Boolean);if(split)copy.side=T.DoubleSide;copy.name='Desktop ordered finish family';copy.defaultAttributeValues=m.defaultAttributeValues;copy.extensions={...m.extensions,multiDraw:true};
  copy.customProgramCacheKey=()=>m.customProgramCacheKey()+(instanceShader?'|instance-pool':'')+(both?'|guideLayer':'')+'|orderedPhysicalV1_'+capacity+(perMap?'|independentUV':'')+(blend?'|stock':'')+(tint?'|tints':'')+(split?'|frontFaces':'')+(transformed?'|pose12':'')+(maps?'|pictures'+maps.map(v=>v?'1':'0').join(''):'');
  copy.onBeforeCompile=(s,r)=>{m.onBeforeCompile.call(m,s,r);
   if(both){
    // The native material still receives the same corner shading in both cases.
    s.uniforms.shipDrawGuide={value:layer};
    s.vertexShader='uniform highp int shipDrawGuide['+capacity+'];\nflat varying highp int shipHasGuide;\n'+s.vertexShader.replace('kitPart=shipPart;', 'shipHasGuide=shipDrawGuide[gl_DrawID];kitPart=shipHasGuide==1?shipPart:0.;').replace('if(kitWorld.y>=-39.88 && shipPart>=64.', 'if(shipHasGuide==1 && kitWorld.y>=-39.88 && shipPart>=64.').replace('else if(shipPart==253.', 'else if(shipHasGuide==1 && shipPart==253.');
    s.fragmentShader='flat varying highp int shipHasGuide;\n'+s.fragmentShader.replace('shipSurface(diffuseColor.rgb);','if(shipHasGuide==1){shipSurface(diffuseColor.rgb);}').replace('totalEmissiveRadiance+=shipRadiance;', 'if(shipHasGuide==1)totalEmissiveRadiance+=shipRadiance;');
   }
s.uniforms.deckPhysical={value:physical};s.uniforms.deckGlow={value:radiance};
   const vary='flat varying highp vec4 deckRM;\nflat varying highp vec4 deckEmission;\n';
   s.vertexShader='uniform highp vec4 deckPhysical[32],deckGlow[32];\n'+vary+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n deckRM=deckPhysical[gl_DrawID];deckEmission=deckGlow[gl_DrawID];');
   s.fragmentShader=vary+s.fragmentShader.replace('vec4( diffuse, opacity )','vec4( deckRM.rgb, opacity )').replace('vec3 totalEmissiveRadiance = emissive;','vec3 totalEmissiveRadiance = deckEmission.rgb;').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=deckRM.a;').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=deckEmission.a;');

   if(tint){s.uniforms.deckVertexColors={value:vertexSlots};s.vertexShader='uniform highp int deckVertexColors[32];\n'+s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)\n if(deckVertexColors[gl_DrawID]==0)vColor=vec4(1.);\n#endif\n');}
   if(split){s.uniforms.deckFace={value:faceSlots};s.vertexShader='uniform highp int deckFace[32];\nflat varying highp int deckFrontOnly;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndeckFrontOnly=deckFace[gl_DrawID];');
    s.fragmentShader='flat varying highp int deckFrontOnly;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(deckFrontOnly==1&&!gl_FrontFacing) discard;');}
   if(glass&&m.transparent){s.uniforms.deckAlpha={value:opacities};s.vertexShader='uniform highp float deckAlpha[32];\nflat varying highp float deckOpacity;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndeckOpacity=deckAlpha[gl_DrawID];');s.fragmentShader='flat varying highp float deckOpacity;\n'+s.fragmentShader.replace('vec4( deckRM.rgb, opacity )','vec4( deckRM.rgb, deckOpacity )');}
   if(blend)stockShading(s,shading,capacity);if(transformed)poses.shader(s);if(instanceShader)instanceShader(s);if(maps)packetTextureShader(s,maps,slots,transforms?.subarray(0,9*maps.length));if(capacity!==32)s.vertexShader=s.vertexShader.replace(/(deck(?:MapIndex|VertexColors|Face|Alpha|Physical|Glow))\[32\]/g,(_,name)=>name+"["+capacity+"]");
  };row?.copy.dispose();bank.set(slot,row={ver:m.version,hook:m.onBeforeCompile,copy});
  }else{
   // Material.version is a shader compile version. JS writes to uniforms,
   // depth state and texture references need not increment it.
   for(const k of Object.keys(m)){
    if(skip.has(k)||k==='extensions'||maps&&k==='map'||split&&k==='side'||tint&&k==='vertexColors')continue;const a=m[k],b=row.copy[k];if(same(a,b))continue;
    if(a?.isEuler||a?.isVector2||a?.isVector3||a?.isColor){if(b?.copy)b.copy(a);else row.copy[k]=a.clone();}
    else row.copy[k]=a;
   }
   row.copy.defaultAttributeValues=m.defaultAttributeValues;
  }return row.copy;}
 return {compatible,material,poses,capacity,set(i,m){opacities[i]=m.opacity;if(i===0){mask=0;colorMask=0;standard=basic=guide=original=null;}if(coats){const b=coated(m);if(b)guide??=m;else original??=m;layer[i]=b?1:0;}if(stock){if(m.isMeshStandardMaterial)standard??=m;if(m.isMeshBasicMaterial)basic??=m;shading[i]=m.isMeshBasicMaterial?1:0;}vertexSlots[i]=m.vertexColors?1:0;colorMask|=m.vertexColors?2:1;mask|=m.side===T.FrontSide?1:2;faceSlots[i]=m.side===T.FrontSide?1:0;if(multimap){if(i===0)current.length=0;let slot=current.indexOf(m.map);if(slot<0){slot=current.length;current.push(m.map);}slots[i]=slot;}const k=i*4;physical[k]=m.color?.r??1;physical[k+1]=m.color?.g??1;physical[k+2]=m.color?.b??1;physical[k+3]=m.roughness??1;const w=m.emissiveIntensity??1;radiance[k]=(m.emissive?.r??0)*w;radiance[k+1]=(m.emissive?.g??0)*w;radiance[k+2]=(m.emissive?.b??0)*w;radiance[k+3]=m.metalness??0;},upload(m,transformed=false){const u=renderer.properties.get(m).currentProgram.getUniforms(),gl=renderer.getContext();if(coats&&guide&&original)u.setValue(gl,'shipDrawGuide',layer);if(stock&&standard&&basic)u.setValue(gl,'deckUnlit',shading);if(tinted&&colorMask===3)u.setValue(gl,'deckVertexColors',vertexSlots);if(sided&&mask===3)u.setValue(gl,'deckFace',faceSlots);if(glass&&m.transparent)u.setValue(gl,'deckAlpha',opacities);if(transformed)poses.upload(u,gl);if(multimap&&current.length>1){u.setValue(gl,'deckMapIndex',slots);
 if(transforms){for(let j=0;j<current.length;j++){const t=current[j];if(!t)continue;if(t.matrixAutoUpdate)t.updateMatrix();t.matrix.toArray(transforms,j*9);}u.setValue(gl,'deckPictureTransform',transforms.subarray(0,9*current.length));}}
u.setValue(gl,'deckPhysical',physical);u.setValue(gl,'deckGlow',radiance);}};
}
