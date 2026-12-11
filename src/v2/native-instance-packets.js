import * as T from 'three';
import {retainedVertexPool,layoutStill} from './retained-vertex-pool.js';
import {nativeFinishFamily} from './native-finish-family.js';
import {POSE_SLOTS} from './packet-poses.js';
// Read exactly the original instance matrix and colour in the stock shader.
// Each multi-draw command keeps its source index range, instance count, and
// position in the submitted list. Changed or unrecognised buffers draw normally.
export function nativeInstancePackets(renderer,scene,inner,ext,carriers,mixedMeshes=false,shadeInstances=false){
 const gl=renderer.getContext();if(!ext.multiDrawElementsInstancedWEBGL||renderer.capabilities.maxVertexTextures<4||renderer.capabilities.maxVertexUniforms<512)return null;
 const bank=retainedVertexPool(scene,(mixedMeshes?56:32)*1048576,mixedMeshes?null:true);carriers.push(...bank.carriers);
 const refs=new WeakMap(),parts=[];let slots=1;
 scene.traverse(o=>{const rec=bank.records.get(o),im=o.instanceMatrix,col=o.instanceColor;
  if(mixedMeshes&&rec&&!o.isInstancedMesh){refs.set(o,{o,rec,plain:true,base:0});return;}
  if(!rec||!im||!(im.array instanceof Float32Array)||im.itemSize!==16||im.normalized||im.usage!==T.StaticDrawUsage||im.count>4096||slots+im.count>100000||o.morphTexture||
   col&&(!(col.array instanceof Float32Array)||col.itemSize!==3||col.normalized||col.count<im.count||col.usage!==T.StaticDrawUsage))return;
  const row={o,rec,im,ver:im.version,col,cv:col?.version,base:slots};slots+=im.count;parts.push(row);refs.set(o,row);
 });
 if(!parts.length)return null;const W=256,H=Math.ceil(slots*5/W);
 if(H>renderer.capabilities.maxTextureSize)return null;
 const tex=new T.DataTexture(new Float32Array(W*H*4),W,H,T.RGBAFormat,T.FloatType);
 tex.generateMipmaps=false;tex.minFilter=tex.magFilter=T.NearestFilter;tex.needsUpdate=true;
 new T.Matrix4().toArray(tex.image.data,0);tex.image.data.fill(1,16,19);
 for(const {im,col,base} of parts)for(let i=0,j=base*20;i<im.count;i++,j+=20){
  tex.image.data.set(im.array.subarray(i*16,i*16+16),j);for(let k=0;k<3;k++)tex.image.data[j+16+k]=col?col.array[i*3+k]:1;
 }
 const matrixSlot=new Int32Array(POSE_SLOTS),starts=new Int32Array(POSE_SLOTS),counts=new Int32Array(POSE_SLOTS),instances=new Int32Array(POSE_SLOTS),
 family=nativeFinishFamily(renderer,true,true,false,true,true,false,true),proxy=new T.Mesh(),raw=T.Material.prototype.onBeforeCompile;
 const instanceShader=s=>{
  if(shadeInstances)s.vertexShader=s.vertexShader.replace(/#ifdef USE_INSTANCING\s+cw=instanceMatrix\*cw;\s+#endif/g,'cw=shipM*cw;');
  const helper='uniform highp sampler2D shipInstanceData;uniform highp int shipSourceSlot['+POSE_SLOTS+'];\nvec4 shipTexel(int n){return texelFetch(shipInstanceData,ivec2(n%256,n/256),0);}\n';
  s.uniforms.shipInstanceData={value:tex};s.uniforms.shipSourceSlot={value:matrixSlot};
  s.vertexShader=helper+s.vertexShader.replace('void main() {','void main() {\n int shipI=(shipSourceSlot[gl_DrawID]+gl_InstanceID)*5;mat4 shipM=mat4(shipTexel(shipI),shipTexel(shipI+1),shipTexel(shipI+2),shipTexel(shipI+3));');
  for(const c of ['defaultnormal_vertex','project_vertex','worldpos_vertex'])s.vertexShader=s.vertexShader.replace('#include <'+c+'>',T.ShaderChunk[c].replaceAll('#ifdef USE_INSTANCING','#if 1').replaceAll('instanceMatrix','shipM'));
  // The pooled geometry provides white vertex colours when the source uses
  // instanceColour alone. Multiplication uses the native linear RGB values.
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n shipInstanceTint=shipTexel(shipI+4).rgb;');
  s.vertexShader='varying vec3 shipInstanceTint;\n'+s.vertexShader;
  s.fragmentShader='varying vec3 shipInstanceTint;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb *= shipInstanceTint;');
 };
 let n=0,first=null,set=null,indices=0;const held=[];
 function flush(){if(!n)return;const count=n,args=first;n=0;first=null;set=null;
  const [cam,world,,m,o]=args;if(count===1){o.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld);o.normalMatrix.getNormalMatrix(o.modelViewMatrix);inner.apply(renderer,args);return;}
  const packet=held[0].rec.set.packet,mat=family.material(m,true,instanceShader);proxy.matrixWorld.copy(o.matrixWorld);proxy.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,proxy.matrixWorld);proxy.normalMatrix.getNormalMatrix(proxy.modelViewMatrix);proxy.receiveShadow=o.receiveShadow;
  inner.call(renderer,cam,world,packet,mat,proxy,null);family.upload(mat,true);
  renderer.properties.get(mat).currentProgram.getUniforms().setValue(gl,'shipSourceSlot',matrixSlot);
  ext.multiDrawElementsInstancedWEBGL(gl.TRIANGLES,counts,0,gl.UNSIGNED_INT,starts,0,instances,0,count);
  renderer.info.update(indices,gl.TRIANGLES,1);
 }
 return {flush,records:bank.records,get pending(){return n;},eligible(o,g,m,group,previous=false){
  const r=refs.get(o);return !!r&&!group&&m===o.material&&(r.plain?mixedMeshes&&!o.isInstancedMesh&&(previous||n>0&&set===r.rec.set&&family.compatible(first[3],m)):o.count>0&&o.count<=r.im.count&&o.instanceMatrix===r.im&&r.im.version===r.ver&&o.instanceColor===r.col&&r.col?.version===r.cv)&&!o.morphTexture&&
   !m.transparent&&!m.alphaHash&&!m.alphaToCoverage&&!m.alphaTest&&!m.displacementMap&&!m.wireframe&&!m.transmission&&!m.stencilWrite&&!m.polygonOffset&&!m.flatShading&&!m.clippingPlanes?.length&&
   (m.onBeforeCompile===raw||shadeInstances&&m.onBeforeCompile?.poseMatrices===true&&m.onBeforeCompile.cornerShade===true&&!m.onBeforeCompile.shipPlateOffsets)&&m.onBeforeRender===T.Material.prototype.onBeforeRender&&o.onBeforeRender===T.Object3D.prototype.onBeforeRender&&o.onAfterRender===T.Object3D.prototype.onAfterRender&&
   r.rec.g===g&&r.rec.i===g.index&&r.rec.version===g.index?.version&&layoutStill(r.rec,g,m);
 },hold(cam,world,g,m,o,group){const r=refs.get(o),rec=r.rec;
  const start=Math.max(0,g.drawRange.start),count=Math.min(rec.count,g.drawRange.start+g.drawRange.count)-start;if(count<=0)return;
  if(n&&(n===POSE_SLOTS||set!==rec.set||!family.compatible(first[3],m)||first[4].receiveShadow!==o.receiveShadow||(first[4].matrixWorld.determinant()<0)!==(o.matrixWorld.determinant()<0)))flush();
  if(!n){set=rec.set;first=[cam,world,g,m,o,group];indices=0;}matrixSlot[n]=r.base;family.set(n,m);family.poses.set(n,o,cam);held[n]=r;starts[n]=(rec.off+start)*4;counts[n]=count;instances[n]=r.plain?1:o.count;indices+=count*instances[n];n++;
 }};
}
