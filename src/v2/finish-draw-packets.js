// Coalesce ordered submissions from the prepared desktop bands. The original meshes
// still determine the draw list, frustum tests, material hooks and floor occlusion.
// They usually index different parts of the SAME large vertex pool. Share those
// attributes by reference and concatenate only their much smaller index arrays.
import * as T from 'three';
import {isMainTarget} from './main-target.js';
import {HELD} from './floor-occlusion.js';

import {finishCover} from './finish-draw-cover.js';
import {prepareFinishPackets} from './finish-draw-geometry.js';
import {geometryKept,positionsKept} from './shader-hooks.js';
const plain=T.Object3D.prototype,identity=new T.Matrix4();
export function desktopFinishDraws(renderer,scene,camera,bands,{cover=false,clipPresent=false,budget,upper=false,upperDeck=()=>false}={}){
 const ext=renderer.extensions.get('WEBGL_multi_draw');if(!ext)return null;
 const gl=renderer.getContext(),{stats,records,carriers}=prepareFinishPackets(bands,scene,budget);
 if(!stats.sources)return null;
 const api={upperEnabled:upper};const coverTest=cover?finishCover(bands,scene,()=>api.upperEnabled&&upperDeck()):null;
 const inner=renderer.renderBufferDirect;
 let lost=false;renderer.domElement?.addEventListener?.('webglcontextlost',()=>{lost=true;});
 let active=false,needBegin=false,first=null,last=null,len=0,indices=0,starts=new Int32Array(512),counts=new Int32Array(512);
 function flush(){
  if(!len)return;
  const args=first,rec=last,n=len;first=last=null;len=0;
  const [cam,world,geometry,mat,o]=args;
  o.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld);o.normalMatrix.getNormalMatrix(o.modelViewMatrix);
  if(n===1)return inner.apply(renderer,args);
  inner.call(renderer,cam,world,rec.set.packet,mat,o,null);
  ext.multiDrawElementsWEBGL(gl.TRIANGLES,counts,0,rec.set.width===4?gl.UNSIGNED_INT:rec.set.width===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_BYTE,starts,0,n);
  renderer.info.update(indices,gl.TRIANGLES,1);stats.folded+=n-1;
 }
 renderer.renderBufferDirect=function(cam,world,g,m,o,group){
  if(!active||cam!==camera||world!==scene||!isMainTarget(renderer))return inner.apply(this,arguments);
  if(scene.overrideMaterial){flush();return inner.apply(this,arguments);}
  if(o===marker){flush();return;}
  if(needBegin){coverTest?.begin(cam);needBegin=false;}
  if(o.isMesh&&!o.isBatchedMesh&&!m.wireframe){const a=Math.max(0,g.drawRange.start,group?.start??0),b=Math.min(g.index?.count??g.attributes.position?.count??Infinity,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);if(b-a<3)return;}

  const test=renderer.clippingPlanes?.length?null:coverTest;
  if(test?.hidden(o,g,m,group))return;

  const r=records.get(o);
  if(!r||g!==r.g||g.index!==r.i||r.i?.version!==r.version||group&&!r.slice||r.slice&&clipPresent&&geometryKept(m)||!o.matrixWorld.equals(identity)||
     m.wireframe||m.transmission||m.transparent&&!m.forceSinglePass&&!(r.mat===m&&m.version===r.mv&&r.side!==T.DoubleSide&&m.side===r.side)||
     (!positionsKept(m)&&!m.onBeforeCompile?.orderedMultiDraw)||m.onBeforeRender!==T.Material.prototype.onBeforeRender||o.onBeforeRender!==plain.onBeforeRender||o.onAfterRender!==plain.onAfterRender||
     Object.keys(g.attributes).length!==r.attrs.length||!r.attrs.every(([k,a,v])=>g.attributes[k]===a&&(v===null||v===a.version))){
   flush();const before=renderer.info.render?.calls,result=inner.apply(this,arguments);
   if(result===HELD||renderer.info.render?.calls>before)test?.submitted(o,g,m,group);return result;
  }
  if(last&&(last.set!==r.set||first[3]!==m||first[4].receiveShadow!==o.receiveShadow))flush();
  const start=Math.max(0,g.drawRange.start,group?.start??0),count=Math.min(r.count,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity)-start;
  if(count<=0)return;
  test?.submitted(o,g,m,group);
  if(!len){first=group?[cam,world,g,m,o,{...group}]:arguments;last=r;indices=0;}
  if(len===starts.length){const a=new Int32Array(len*2),b=new Int32Array(len*2);a.set(starts);b.set(counts);starts=a;counts=b;}
  starts[len]=(r.off+start)*r.set.width;counts[len++]=count;indices+=count;
  return HELD;
 };
 // Flush opaque work before the first depth query, even when the other draw
 // optimizer's end marker is swallowed without reaching renderBufferDirect.
 const marker=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial());
 marker.name='Finish packet boundary';marker.geometry.setAttribute('position',new T.Float32BufferAttribute([],3));
 marker.geometry.setDrawRange(0,0);marker.frustumCulled=false;marker.layers.enableAll();marker.userData={noCollide:true,renderOnly:true};marker.material.onBeforeRender=()=>{};marker.onBeforeRender=(r,s,c)=>{if(active&&s===scene&&c===camera&&isMainTarget(r))flush();};
 const end=new T.Group();end.renderOrder=2e9;end.name='Desktop finish submissions';end.add(marker,...carriers);end.userData={noCollide:true,renderOnly:true};scene.add(end);
 const after=scene.onAfterRender;scene.onAfterRender=function(r,s,c){if(active&&s===scene&&c===camera&&isMainTarget(r)){flush();needBegin=true;}return after.apply(this,arguments);};
 return Object.assign(api,{stats,coverStats:coverTest?.stats,enabled:true,around(draw){stats.folded=0;if(lost||!this.enabled||renderer.shadowMap.enabled||renderer.xr.isPresenting)return draw();needBegin=true;active=true;try{return draw();}finally{flush();active=false;}}});
}
