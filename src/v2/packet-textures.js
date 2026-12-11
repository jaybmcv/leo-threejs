import * as T from 'three';
const plain=T.Material.prototype.onBeforeCompile;
const image=t=>t?.isTexture&&t.mapping===T.UVMapping&&!t.isVideoTexture&&!t.isExternalTexture&&!t.isRenderTargetTexture&&!t.isDepthTexture&&!t.isCubeTexture&&!t.isDataArrayTexture&&!t.isData3DTexture&&!t.isCompressedArrayTexture&&!t.compareFunction&&(t.format===T.RGBAFormat||t.format===T.RGBFormat||t.format===T.RedFormat)&&t.type===T.UnsignedByteType;
// Each member keeps its real map, mip chain, filtering and color space. A
// packet may share a UV varying only when the native UV transforms match.
export function sameMapUV(a,b){
 if(!image(a.map)||!image(b.map)||a.onBeforeCompile!==plain||b.onBeforeCompile!==plain||a.map.channel!==b.map.channel||a.transparent||b.transparent)return false;
 const A=a.map,B=b.map;
 if(A.matrixAutoUpdate)A.updateMatrix();if(B.matrixAutoUpdate)B.updateMatrix();
 return A.matrix.equals(B.matrix);
}
// The guide and corner wrappers installed by the ship leave Three's map fragment
// in place. An absent map is the multiplicative identity, including alpha.
export function optionalMapUV(a,b,maps,perMap=false,limit=4){
 const known=m=>m.onBeforeCompile===plain||m.onBeforeCompile?.poseMatrices===true||m.onBeforeCompile?.shipPlateOffsets===true&&m.onBeforeCompile?.solidPlateWitness===true;
 if(!known(a)||!known(b)||a.transparent||b.transparent)return false;
 const used=[...new Set([...maps,a.map,b.map].filter(Boolean))];if(used.length>limit||!used.every(image))return false;
 const ref=used[0];return used.every(t=>{if(t.matrixAutoUpdate)t.updateMatrix();return t.channel===ref.channel;})&&(perMap||used.every(t=>t.matrix.equals(ref.matrix)));
}
export function packetTextureShader(s,maps,indices,transforms=null){
 const first=maps.findIndex(Boolean);if(first<0)return;
 s.uniforms.deckMapIndex={value:indices};
 const uniforms=[];
 for(let i=0;i<maps.length;i++)if(i!==first&&maps[i]){s.uniforms['deckPicture'+i]={value:maps[i]};uniforms.push('uniform sampler2D deckPicture'+i+';');}
 s.vertexShader='uniform highp int deckMapIndex[32];\nflat varying highp int deckPictureSlot;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndeckPictureSlot=deckMapIndex[gl_DrawID];');
 if(transforms){
  s.uniforms.deckPictureTransform={value:transforms};
  s.vertexShader='uniform highp mat3 deckPictureTransform['+maps.length+'];\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv=(deckPictureTransform[deckMapIndex[gl_DrawID]]*vec3(MAP_UV,1.)).xy;');
 }
 let code='vec2 deckDx=dFdx(vMapUv),deckDy=dFdy(vMapUv);vec4 sampledDiffuseColor;';
 for(let i=0;i<maps.length;i++)if(i!==first)code+='if(deckPictureSlot=='+i+')sampledDiffuseColor='+(maps[i]?'textureGrad(deckPicture'+i+',vMapUv,deckDx,deckDy)':'vec4(1.)')+';else ';
 code+='sampledDiffuseColor=textureGrad(map,vMapUv,deckDx,deckDy);diffuseColor *= sampledDiffuseColor;';
 s.fragmentShader='flat varying highp int deckPictureSlot;\n'+uniforms.join('\n')+'\n'+s.fragmentShader.replace('#include <map_fragment>',code);
}
