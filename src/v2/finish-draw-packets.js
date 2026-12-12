import {triangleRuns} from './desktop-triangle-runs.js';
import {desktopField} from './desktop-field.js';
import {nativeInstancePackets} from './native-instance-packets.js';
import {retainedVertexPool,layoutStill} from './retained-vertex-pool.js';
import {orderTransparentQuads} from './transparent-quad-order.js';
import {spriteRuns} from './sprite-runs.js';
import {survivingMeshOrder} from './surviving-mesh-order.js';
import {collectRepeatedMeshes} from './repeated-mesh-packets.js';
import {sortGlazing} from './glass-order.js';
import {collectGlass,glassMaterial,glassRecordOK} from './glass-packets.js';
import {poseMaterial,POSE_SLOTS} from './packet-poses.js';
import {opaquePacketOrder} from './opaque-packet-order.js';
import {commutePackets} from './commute-packets.js';
// Coalesce ordered submissions from the prepared desktop bands. The original meshes
// still determine the draw list, frustum tests, material hooks and floor occlusion.
// They usually index different parts of the SAME large vertex pool. Share those
// attributes by reference and concatenate only their much smaller index arrays.
import * as T from 'three';
import {isMainTarget} from './main-target.js';
import {HELD} from './floor-occlusion.js';

import {nativeFinishFamily} from './native-finish-family.js';
import {finishCover} from './finish-draw-cover.js';
import {prepareFinishPackets} from './finish-draw-geometry.js';
import {positionsKept} from './shader-hooks.js';
const plain=T.Object3D.prototype,identity=new T.Matrix4();
export function desktopFinishDraws(renderer,scene,camera,bands,{cover=false,deckCover=false,worldPlanes=false,cellPlanes=false,submittedPlanes=false,contourPlanes=false,spatialRanges=false,depthCube=false,pictures=false,poses=false,moreSurfaces=false,pieceFields=false,angledCells=false,decorations=false,instanceTrees=false,skinCover=false,faceClusters=false,glassRuns=false,repeatMeshes=false,alternatePools=false,posedMaps=false,optionalMaps=false,billboards=false,clearOrder=false,vertexPool=false,tinted=false,wide=false,instanceCommands=false,mixedInstances=false,shadeInstances=false,perMap=false,coats=false,sliceBank=false,poolGraph=false,stock=false,spatialGuides=false,spatialSolids=false,lateOrder=false,wideOrder=false,cellFaces=false,clipBoxes=false,families=false,crossDeck=false,reorder=false,topology=false,fineOrder=false,sided=false,shareSlices=false,budget,upper=false,upperDeck=()=>false}={}){
 const ext=renderer.extensions.get('WEBGL_multi_draw');if(!ext)return null;
 const gl=renderer.getContext(),{stats,records,carriers}=prepareFinishPackets(bands,scene,{...budget,broad:families,crossDeck,shareSlices});
 const moving=poses&&(!pictures||posedMaps&&renderer.capabilities.maxVertexUniforms>=512)&&families&&renderer.capabilities?.maxVertexUniforms>=256?prepareFinishPackets(bands,scene,{localLimit:Math.min(budget?.localLimit??Infinity,24*1048576),sharedLimit:0,secondary:true,broad:true,crossDeck:true}):null;
 const repeat=vertexPool?retainedVertexPool(scene,Math.min((sliceBank?96:56)*1048576,budget?.localLimit??Infinity),false,sliceBank,coats):(repeatMeshes||alternatePools)&&renderer.capabilities.maxVertexUniforms>=256?collectRepeatedMeshes(scene,Math.min(52*1048576,budget?.localLimit??Infinity)):null;if(repeat){carriers.push(...repeat.carriers);stats.repeatBytes=repeat.bytes;}
 const glass=glassRuns?collectGlass(scene,Math.min(32*1048576,budget?.localLimit??Infinity)):null;if(glass){carriers.push(...glass.carriers);stats.glassBytes=glass.bytes;}
 if(moving){carriers.push(...moving.carriers);stats.poseBytes=moving.stats.localBytes;}stats.poseDraws=0;
 if(!stats.sources&&!moving?.stats.sources)return null;
 const api={clearOrderEnabled:true,billboardsEnabled:true,alternatesEnabled:true,upperEnabled:upper,glassEnabled:true,repeatEnabled:true,orderEnabled:true};const profile=(...v)=>globalThis.__nativePacketAudit?.push(v);const coverTest=cover?finishCover(bands,scene,()=>api.upperEnabled&&upperDeck(),deckCover,worldPlanes,cellPlanes,submittedPlanes,contourPlanes,spatialRanges,depthCube,moreSurfaces,pieceFields,angledCells,decorations?renderer:null,instanceTrees,skinCover,faceClusters,cellFaces,clipBoxes,spatialGuides,spatialSolids):null;
 const family=families?nativeFinishFamily(renderer,pictures,sided,glassRuns,optionalMaps,tinted,wide,stock,perMap,coats):null;const capacity=family?.capacity??32;let mixed=false,varied=false;stats.familyDraws=0;
 const inner=renderer.renderBufferDirect,sprites=billboards?spriteRuns(inner,renderer,carriers):null;
 let lost=false;renderer.domElement?.addEventListener?.('webglcontextlost',()=>{lost=true;});
 let active=false,needBegin=false,first=null,last=null,len=0,indices=0,starts=new Int32Array(512),counts=new Int32Array(512);
 const ip=instanceCommands?nativeInstancePackets(renderer,scene,inner,ext,carriers,mixedInstances,shadeInstances):null;
 if(topology)opaquePacketOrder(renderer,scene,repeat&&!alternatePools?{get:o=>api.repeatEnabled&&repeat.records.get(o)||records.get(o)}:records,moving?.records,()=>active&&!scene.overrideMaterial&&isMainTarget(renderer),fineOrder,poolGraph&&repeat?repeat.records:null,shadeInstances?ip?.records:null);
 else if(reorder)commutePackets(renderer,scene,records,()=>active&&!scene.overrideMaterial&&isMainTarget(renderer));
 if(clearOrder)orderTransparentQuads(renderer,scene,camera,()=>api.clearOrderEnabled&&active&&isMainTarget(renderer));
 if(glass)sortGlazing(renderer,scene,camera,glass.records,()=>api.glassEnabled&&active&&isMainTarget(renderer));
 const fixed=[];
 function flush(){
  if(!len)return;
  const args=first,rec=last,n=len;first=last=null;len=0;
  const [cam,world,geometry,mat,o]=args;
  o.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld);o.normalMatrix.getNormalMatrix(o.modelViewMatrix);
  if(globalThis.__nativePacketAudit)profile('flush',n,o.name,mat.name,mat.type,rec.set.width,mat.side,mat.map?.name,mat.onBeforeCompile?.solidPlateWitness??false);
  if(n===1)return issue(...args);
  const batchMat=mixed||varied?family.material(mat,varied):mat;
  // Keep draw IDs (including empty spans) in the original material/pose order.
  const reduced=field?.active&&indices>=3000&&field.combine(rec.set,starts,counts,n,batchMat,indices,fixed,
   !mixed&&!varied&&(positionsKept(mat)||mat.onBeforeCompile?.orderedMultiDraw));
  if(reduced){indices=reduced.sum;if(!indices)return;}
  inner.call(renderer,cam,world,reduced?reduced.packet:rec.set.packet,batchMat,o,null);
  if(mixed||varied){family.upload(batchMat,varied);stats.familyDraws++;if(varied)stats.poseDraws++;}
  const width=reduced?.width??rec.set.width;
  ext.multiDrawElementsWEBGL(gl.TRIANGLES,reduced?.counts??counts,0,width===4?gl.UNSIGNED_INT:width===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_BYTE,reduced?.starts??starts,0,reduced?.n??n);
  renderer.info.update(indices,gl.TRIANGLES,1);stats.folded+=n-1;
 }
 const late=lateOrder&&(renderer.capabilities.reversedDepthBuffer||renderer.capabilities.logarithmicDepthBuffer)?survivingMeshOrder(o=>records.get(o)||moving?.records.get(o),submitOne,wideOrder?o=>[records.get(o),repeat?.records.get(o),moving?.records.get(o)]:null):null;

 const trim=topology&&coverTest?triangleRuns(renderer):null;
 const field=trim&&deckCover?desktopField(renderer,scene,coverTest):null;
 api.clusterCutsEnabled=true;
 function issue(...args){return field?.active?field.submit(inner,...args):inner.apply(renderer,args);}
 function prepare(cam){coverTest?.begin(cam);field?.begin(cam,api.clusterCutsEnabled&&!renderer.clippingPlanes?.length);needBegin=false;}
 api.triangleCutsEnabled=true;
 const endRuns=()=>{ip?.flush();late?.drain();flush();sprites?.flush();};
 renderer.renderBufferDirect=function(cam,world,g,m,o,group){
  if(!active)return inner.apply(this,arguments);
  if(cam!==camera||world!==scene||!isMainTarget(renderer))return inner.apply(this,arguments);
  if(scene.overrideMaterial){endRuns();return inner.apply(this,arguments);}
  if(o===marker){endRuns();return;}
  if(needBegin)prepare(cam);
  if(o.isMesh&&!o.isBatchedMesh&&!m.wireframe){const a=Math.max(0,g.drawRange.start,group?.start??0),b=Math.min(g.index?.count??g.attributes.position?.count??Infinity,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);if(b-a<3)return;}

  const test=renderer.clippingPlanes?.length?null:coverTest;
  if(test?.hidden(o,g,m,group))return;
  if(trim&&api.triangleCutsEnabled&&test&&o.isBatchedMesh&&(o.userData.drawRun||o.userData.cabinBatch||o.userData.phase4Batch)){
   endRuns();return trim(inner,cam,world,g,m,o,group,test.batchReceiver(o,m),field?.active?field:null);
  }

  if(ip?.eligible(o,g,m,group)){late?.drain();
   if(mixedInstances&&len===1&&o.isInstancedMesh&&!ip.pending&&ip.eligible(first[4],first[2],first[3],first[5],true)){const a=first;first=last=null;len=0;ip.hold(...a);}
   flush();sprites?.flush();ip.hold(cam,world,g,m,o,group);return HELD;}ip?.flush();
  if(sprites?.eligible(o,g,m,group)&&api.billboardsEnabled){late?.drain();flush();sprites.hold(cam,world,g,m,o,group);return HELD;}
  sprites?.flush();
  if(api.orderEnabled&&late&&!renderer.clippingPlanes?.length&&late.push(cam,world,g,m,o,group)){test?.submitted(o,g,m,group);return HELD;}
  late?.drain();return submitOne.apply(renderer,arguments);
 };
 function submitOne(cam,world,g,m,o,group){
  const test=renderer.clippingPlanes?.length?null:coverTest;
  const transparent=api.glassEnabled&&glass&&glassMaterial(m)&&glass.records.get(o),rp=api.repeatEnabled&&repeat&&poseMaterial(m)&&repeat.records.get(o),primary=transparent||(!alternatePools&&rp)||records.get(o),alt=alternatePools&&api.alternatesEnabled&&rp&&layoutStill(rp,g,m)&&rp,mobile=transparent?null:(alternatePools?(moving?.records.get(o)||alt):(rp||moving?.records.get(o)));let r=primary||mobile;
  const ok=(v)=>v?.glass?glassRecordOK(g,v):v&&g===v.g&&g.index===v.i&&v.i?.version===v.version&&(!group||v.slice)&&Object.keys(g.attributes).length===v.attrs.length&&v.attrs.every(([k,a,t])=>g.attributes[k]===a&&(t===null||t===(a.data||a).version));
  if(!ok(r)||!transparent&&!crossDeck&&!o.matrixWorld.equals(identity)&&!(mobile&&poseMaterial(m))||
     m.wireframe||m.transmission||m.transparent&&!m.forceSinglePass&&!(r.glass&&m.side!==T.DoubleSide)&&!(r.mat===m&&m.version===r.mv&&r.side!==T.DoubleSide&&m.side===r.side)||
     (!positionsKept(m)&&!m.onBeforeCompile?.orderedMultiDraw)||m.onBeforeRender!==T.Material.prototype.onBeforeRender||o.onBeforeRender!==plain.onBeforeRender||o.onAfterRender!==plain.onAfterRender){
   flush();const before=renderer.info.render?.calls,result=issue(...arguments);
   if(globalThis.__nativePacketAudit&&renderer.info.render?.calls>before)profile('own',o.name,m.name,!!r,ok(r),o.isInstancedMesh||false,o.isBatchedMesh||false,g.index?.count??-1,g.attributes.position?.count,m.transparent,m.type,o.matrixWorld.equals(identity),o.parent?.name,m.onBeforeCompile?.solidPlateWitness||false);
   if(result===HELD||renderer.info.render?.calls>before)test?.submitted(o,g,m,group);return result;
  }
  if(alt&&last&&r.set!==last.set&&ok(alt)){
   if(alt.set===last.set)r=alt;
   else if(len===1&&(!first[5]||sliceBank)&&last.set!==mobile?.set&&poseMaterial(first[3])){
    const prev=repeat.records.get(first[4]);if(prev?.set===alt.set&&(!first[5]||prev.slice)&&layoutStill(prev,first[2],first[3])&&prev.g===first[2]&&prev.i===prev.g.index&&prev.i?.version===prev.version&&prev.attrs.every(([k,a,t])=>prev.g.attributes[k]===a&&(a.data||a).version===t)){
     last=prev;starts[0]=(prev.off+Math.max(0,prev.g.drawRange.start,first[5]?.start??0))*prev.set.width;r=alt;
    }
   }
  }
  if(last&&last.set!==r.set&&mobile&&ok(mobile)){
   if(mobile.set===last.set)r=mobile;
   else if(len===1&&(!first[5]||sliceBank)){const fo=first[4],q=(!alternatePools&&api.repeatEnabled&&repeat?.records.get(fo))||moving?.records.get(fo);
    if(q?.set===mobile.set&&(!first[5]||q.slice)&&layoutStill(q,first[2],first[3])&&q.g===first[2]&&q.i===q.g.index&&q.i?.version===q.version&&q.attrs.every(([k,a,t])=>q.g.attributes[k]===a&&(t===null||t===(a.data||a).version))){
     last=q;starts[0]=(q.off+Math.max(0,q.g.drawRange.start,first[5]?.start??0))*q.set.width;r=mobile;
    }}
  }
  const diffPose=last&&!first[4].matrixWorld.equals(o.matrixWorld);
  if(last&&(last.set!==r.set||((diffPose||varied)&&(!moving||len>=POSE_SLOTS||!(poseMaterial(m)||glassRuns&&glassMaterial(m))||!(poseMaterial(first[3])||glassRuns&&glassMaterial(first[3]))||((first[4].matrixWorld.determinant()<0)!==(o.matrixWorld.determinant()<0))))||first[3]!==m&&(!family||len>=capacity||!family.compatible(first[3],m))||mixed&&len>=capacity||first[4].receiveShadow!==o.receiveShadow))flush();
  if(len&&(diffPose||varied)){if(!varied){for(let j=0;j<len;j++)family.poses.set(j,first[4],cam);varied=true;}family.poses.set(len,o,cam);}
  const start=Math.max(0,g.drawRange.start,group?.start??0),count=Math.min(r.count,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity)-start;
  if(count<=0)return;
  test?.submitted(o,g,m,group);
  if(!len){first=group?[cam,world,g,m,o,{...group}]:arguments;last=r;indices=0;mixed=false;varied=false;}
  if(field?.active)fixed[len]=o.matrixWorld.equals(identity)&&!m.isShaderMaterial&&m.depthTest&&!m.polygonOffset&&!m.stencilWrite&&
   (positionsKept(m)||m.onBeforeCompile.shipPlateOffsets&&m.onBeforeCompile.solidPlateWitness&&r.set.packet.attributes.shipPart&&r.set.packet.attributes.position.count>3000000);
  if(family&&len<capacity){family.set(len,m);if(first[3]!==m)mixed=true;}
  if(len===starts.length){const a=new Int32Array(len*2),b=new Int32Array(len*2);a.set(starts);b.set(counts);starts=a;counts=b;}
  starts[len]=(r.off+start)*r.set.width;counts[len++]=count;indices+=count;
  return HELD;
 };
 // Flush opaque work before the first depth query, even when the other draw
 // optimizer's end marker is swallowed without reaching renderBufferDirect.
 const marker=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial());
 marker.name='Finish packet boundary';marker.geometry.setAttribute('position',new T.Float32BufferAttribute([],3));
 marker.geometry.setDrawRange(0,0);marker.frustumCulled=false;marker.layers.enableAll();marker.userData={noCollide:true,renderOnly:true};marker.material.onBeforeRender=()=>{};marker.onBeforeRender=(r,s,c)=>{if(active&&s===scene&&c===camera&&isMainTarget(r))endRuns();};
 field?.indices.instances.attach(marker.geometry);
 const end=new T.Group();end.renderOrder=2e9;end.name='Desktop finish submissions';end.add(marker,...carriers);end.userData={noCollide:true,renderOnly:true};scene.add(end);
 const after=scene.onAfterRender;scene.onAfterRender=function(r,s,c){if(active&&s===scene&&c===camera&&isMainTarget(r)){endRuns();needBegin=true;}return after.apply(this,arguments);};
 return Object.assign(api,{setBakedWalls(v){coverTest?.setBakedWalls(v);},skipCovered(cam,world,g,m,o,group){if(!active||cam!==camera||world!==scene||!isMainTarget(renderer)||scene.overrideMaterial||renderer.clippingPlanes?.length||!coverTest)return false;
  if(needBegin)prepare(cam);return coverTest.hidden(o,g,m,group);
 },stats,coverStats:coverTest?.stats,enabled:true,around(draw){stats.poseDraws=stats.familyDraws=stats.folded=0;if(lost||!this.enabled||renderer.shadowMap.enabled||renderer.xr.isPresenting)return draw();needBegin=true;active=true;try{return draw();}finally{endRuns();active=false;}}});
}
