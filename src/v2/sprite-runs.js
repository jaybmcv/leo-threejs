import * as T from 'three';
// Consecutive stock sprite quads may use a single hardware instance draw.
// The billboard still runs Three's own fog, map, blending, depth and tone mapping.
const limit=24,M=T.Material.prototype,O=T.Object3D.prototype;
const skip=new Set(['id','uuid','name','version','userData','_listeners','color','opacity','rotation']);
function equal(a,b){if(a===b)return true;return !!(a?.equals&&b?.constructor===a.constructor&&a.equals(b));}
export function sameBillboardState(a,b){
 if(a===b)return true;
 for(const k of Object.keys(a))if(!skip.has(k)&&!equal(a[k],b[k]))return false;
 return Object.keys(b).every(k=>skip.has(k)||k in a);
}
export function spriteRuns(inner,renderer,carriers){
 if(renderer.capabilities.maxVertexUniforms<384)return null;
 const sample=new T.Sprite(),quad=sample.geometry,g=new T.InstancedBufferGeometry();
 g.attributes={...quad.attributes};g.setIndex(quad.index);g.instanceCount=0;const carrier=new T.Mesh(g,[]);
 carrier.name='Desktop billboard quad';carrier.userData={renderOnly:true,noCollide:true};carrier.frustumCulled=false;carriers.push(carrier);
 // Alternate the two private materials so Three uploads every new row.
 const cache=new WeakMap(),model=new Float32Array(limit*16),view=new Float32Array(limit*16),tint=new Float32Array(limit*4),layout=new Float32Array(limit*4),mv=new T.Matrix4();
 let args=null,n=0,slot=0;
 function copy(m,i){let bank=cache.get(m);if(!bank){bank=[];cache.set(m,bank);}let row=bank[i];if(!row||row.v!==m.version){row?.m.dispose();const a=m.clone();a.customProgramCacheKey=()=>'stock-billboard-array-v1';a.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{spriteView:{value:view},spriteModel:{value:model},spriteTint:{value:tint},spriteLayout:{value:layout}});
  s.vertexShader='uniform mat4 spriteModel[24],spriteView[24];uniform vec4 spriteTint[24],spriteLayout[24];flat varying vec4 rowsTint;\n'+s.vertexShader.replace('void main() {','void main() {\nrowsTint=spriteTint[gl_InstanceID];').replaceAll('modelViewMatrix[','spriteView[gl_InstanceID][').replaceAll('modelMatrix[','spriteModel[gl_InstanceID][').replace('( center -','( spriteLayout[gl_InstanceID].xy -').replaceAll('( rotation )','( spriteLayout[gl_InstanceID].z )');
  s.fragmentShader='flat varying vec4 rowsTint;\n'+s.fragmentShader.replace('vec4( diffuse, opacity )','rowsTint');
 };bank[i]=row={m:a,v:m.version};}row.m.copy(m);return row.m;}
 function flush(){if(!n)return;const [c,s,G,m,o,gr]=args,count=n;args=null;n=0;if(count===1)return inner.call(renderer,c,s,G,m,o,gr);
  g.instanceCount=count;const a=copy(m,slot^=1);inner.call(renderer,c,s,g,a,o,null);g.instanceCount=0;}
 function eligible(o,G,m,gr){return o.isSprite&&o.geometry===quad&&G===quad&&gr==null&&quad.drawRange.start===0&&quad.drawRange.count===Infinity&&m.constructor===T.SpriteMaterial&&m.onBeforeCompile===M.onBeforeCompile&&m.onBeforeRender===M.onBeforeRender&&m.customProgramCacheKey===M.customProgramCacheKey&&o.onBeforeRender===O.onBeforeRender&&o.onAfterRender===O.onAfterRender&&!m.stencilWrite&&!m.alphaHash&&!m.clippingPlanes?.length&&o.matrixWorld.determinant()>0;}
 function hold(c,s,G,m,o,gr){if(n&&(n===limit||!sameBillboardState(args[3],m)))flush();
  if(!n)args=[c,s,G,m,o,gr];o.matrixWorld.toArray(model,n*16);mv.multiplyMatrices(c.matrixWorldInverse,o.matrixWorld).toArray(view,n*16);
  const j=n*4;tint[j]=m.color.r;tint[j+1]=m.color.g;tint[j+2]=m.color.b;tint[j+3]=m.opacity;
  layout[j]=o.center.x;layout[j+1]=o.center.y;layout[j+2]=m.rotation;n++;
 }
 return {eligible,hold,flush};
}
