import * as T from 'three';
import {viewIndices} from './desktop-view-indices.js';
import {fillUnresolved,packetRanges} from './desktop-packet-ranges.js';
import {upperDepthCells} from './upper-depth-cells.js';
import {mergedDrawTree,retainedDrawTree} from './draw-bounds.js';
import {slabRects} from './desktop-slab-rects.js';
import {positionsKept} from './shader-hooks.js';
import {motionClip} from './desktop-motion-clip.js';

const exact=m=>positionsKept(m)||m.onBeforeCompile?.desktopRigid===true||m.onBeforeCompile?.deckSlab===true;
const I=new T.Matrix4(),plain=T.Material.prototype;
const depthOK=m=>m.depthTest&&!m.stencilWrite&&!m.polygonOffset&&!m.wireframe&&!m.clippingPlanes?.length&&!m.displacementMap&&
 (m.depthFunc===T.LessEqualDepth||m.depthFunc===T.LessDepth);
function deckPlates(scene){
 const sources=[];
 for(const name of ['V2_facade_terraces_and_atrium_roof','P6_atrium_soffits']){
  const o=scene.getObjectByName(name),m=o?.material,g=o?.geometry;
  if(!o||!m?.onBeforeCompile?.deckSlab||!g?.index||!g.attributes.shipPart||o.isInstancedMesh||o.isBatchedMesh||o.isSkinnedMesh)continue;
  const ix=g.index,p=g.attributes.position,t=g.attributes.shipPart;
  const tag=name==='P6_atrium_soffits'?3:5;
  if(!ix.array||!t.array||ix.array.some(j=>t.getX(j)!==tag))continue;
  sources.push({o,m,g,ix,p,t,iv:ix.version,pv:p.version,tv:t.version,hook:m.onBeforeCompile,rects:slabRects(g)});
 }
 function valid(c,s){
  const {o,m,g,ix,p,t}=s;
  if(o.geometry!==g||o.material!==m||m.onBeforeCompile!==s.hook||!m.visible||!depthOK(m)||!m.depthWrite||!m.colorWrite||m.transparent||m.transmission||m.alphaTest||m.alphaMap||m.alphaHash||m.alphaToCoverage||m.opacity!==1||m.side!==T.FrontSide||m.onBeforeRender!==plain.onBeforeRender||
    !c.layers.test(o.layers)||!o.matrixWorld.equals(I)||g.drawRange.start!==0||g.drawRange.count<ix.count||
    g.index!==ix||ix.version!==s.iv||g.attributes.position!==p||p.version!==s.pv||g.attributes.shipPart!==t||s.tv!==t.version||g.morphAttributes.position)return false;
  for(let q=o;q;q=q.parent){if(!q.visible)return false;if(q===scene)return true;}
  return false;
 }
 return {valid,sources};
}

// Depth and clipping are camera-specific. The original projected floor polygons
// stay in the scene, with every structural cutout still present.
export function desktopField(renderer,scene,cover){
 const plates=deckPlates(scene),depth=upperDepthCells(false,480,270);
 const vp=new T.Matrix4(),frustum=new T.Frustum(),box=new T.Box3(),eye=new T.Vector3();
 let last=null,mask=-1,near,far,serial=0,enabled=false;
 const trees=new WeakMap();
 const stableTags=new WeakMap();
 // The guide only offsets tags 64–191 and 253. A material is shared
 // between different meshes, so check the actual referenced vertices.
 function rigidGuide(g,m){
  const hook=m.onBeforeCompile,t=g.attributes.shipPart,i=g.index;
  if(!hook.shipPlateOffsets||!hook.solidPlateWitness||!t||t.normalized||
   t.itemSize!==1||t.isInterleavedBufferAttribute)return false;
  const prev=stableTags.get(g);
  if(prev&&prev.t===t&&prev.tv===t.version&&prev.i===i&&prev.iv===i?.version)return prev.ok;
  if(!(t.array instanceof Uint8Array)||i&&!i.array)return false;
  const tags=t.array,ix=i?.array;
  let ok=true;
  for(let j=0,n=ix?.length??tags.length;j<n;j++){
   const v=tags[ix?ix[j]:j];
   if(v==null||v===253||v>=64&&v<192){ok=false;break;}
  }
  stableTags.set(g,{t,tv:t.version,i,iv:i?.version,ok});return ok;
 }
 const screen=b=>!frustum.intersectsBox(b)||depth.hides(b);
 const spans=packetRanges(screen),rows=[],clip=motionClip(depth);
 const field={
  indices:viewIndices(renderer),
  begin(c,on){
   const src=cover.fieldSource;
   enabled=!!(src&&on);
   if(!enabled)return;
   const bits=plates.sources.reduce((bits,row,i)=>bits|(plates.valid(c,row)?1<<i:0),0);
   const proj=vp.clone().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
   c.getWorldPosition(eye);field.indices.begin(c,src,bits,plates,proj,eye,true);
   if(bits===mask&&last===src&&proj.equals(vp)&&near===c.near&&far===c.far)return;
   near=c.near;far=c.far;vp.copy(proj);mask=bits;last=src;serial++;
   frustum.setFromProjectionMatrix(proj,c.coordinateSystem,c.reversedDepth);
   c.getWorldPosition(eye);depth.begin(vp,near,far);
   for(let i=0;i<Math.min(src.length,3200);i++)depth.add(src[i][1]);
   for(let i=0;i<plates.sources.length;i++)if(bits&(1<<i)){
    for(const r of plates.sources[i].rects){
     const dy=(eye.y-r.d)*r.sign;
     if(dy<.05)continue;
     box.min.set(r.b,r.d,r.l);box.max.set(r.t,r.d,r.h);
     if(frustum.intersectsBox(box))depth.add(r);
    }
   }
  },
  get active(){return enabled;},
  trim(q,k,off,n){
   if(q.pages){
    const page=q.pages[k];page.packet=q.packet;
    return page.boxes?clip(page,k-page.first,off-page.base,n,vp):n;
   }
   return q.boxes&&k>=0?clip(q,k,off,n,vp):n;
  },
  batch(b,entry){
   if(entry.fieldEpoch!==serial||entry.fieldBox!==entry.transform||entry.proof===-1){
    entry.fieldEpoch=serial;entry.fieldBox=entry.transform;entry.fieldHidden=screen(b);
   }
   return entry.fieldHidden;
  },
  combine(set,starts,counts,n,m,total,fixed,split){
   const g=set.packet,large=g.attributes.position.count>3000000;
   if(!large)for(let j=0;j<n;j++)if(!fixed[j])return;
   const query=field.indices.prepare(g,g,{side:T.DoubleSide},Math.min(24000,Math.max(64,n)),total);
   const ranges=large&&spans.ranges(g,serial);
   if(!query&&!ranges)return;
   if(query&&(!query.ids||query.ids.length<n))query.ids=new Int32Array(n);
   let ready=!!query;
   for(let i=0;i<n;i++){
    const start=starts[i]/set.width;
    if(start%3||counts[i]%3||start+counts[i]>g.index.count)return;
    rows[i]=ranges&&fixed[i]&&!query?.motion?spans.visible(ranges,start,counts[i]):null;
    if(query){
     // Use the actual packet material. The mixed shader may be double
     // sided even when the first source material culls its back faces.
     const side=large&&fixed[i]?m.side:T.DoubleSide;
     const k=field.indices.select(query,fixed[i]?start:-start-1,start,counts[i],I,rows[i],side);
     query.ids[i]=k;if(k<0)ready=false;
    }
   }
   if(!ready&&!fillUnresolved(query,starts,counts,n,set.width)){
    if(!ranges)return;
    if(query?.motion)for(let j=0;j<n;j++)if(fixed[j])rows[j]=spans.visible(ranges,starts[j]/set.width,counts[j]);
    const clip=spans.trim(rows,starts,counts,n,set.width,split);
    if(clip.sum<total)return {...clip,packet:g,width:set.width};
    return;
   }
   let sum=0;
   for(let i=0;i<n;i++){
    const k=query.ids[i];
    if(k<0){starts[i]=(-k-1)*4;sum+=counts[i];continue;}
    const off=k?query.cuts[k-1]:0;
    starts[i]=off*4;counts[i]=field.trim(query,k,off,query.cuts[k]-off);sum+=counts[i];
   }
   return {sum,packet:query.packet,width:4,starts,counts,n};
  },
  submit(inner,cam,world,g,m,o,group){
   const full=()=>inner.call(renderer,cam,world,g,m,o,group);
   if(!enabled||!o.isMesh||o.isBatchedMesh||o.isSkinnedMesh||g!==o.geometry||
    !depthOK(m)||m.isShaderMaterial||m.isRawShaderMaterial||g.morphAttributes.position||g.isInstancedBufferGeometry||
    !(exact(m)||m.onBeforeCompile.shipPlateOffsets))return full();
   const rigid=exact(m)||rigidGuide(g,m);
   if(o.isInstancedMesh&&o.count!==1)return positionsKept(m)||rigid&&m.onBeforeCompile.orderedMultiDraw?
    field.indices.instances.draw(field.indices,full,o,g,m):full();
   const start=Math.max(g.drawRange.start,group?.start??0),end=Math.min(g.index?.count??g.attributes.position.count,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);
   if(end-start<3000||start%3||end%3)return full();
   if(o.isInstancedMesh){o.getMatrixAt(0,transform);if(!transform.equals(I))return full();}
   if(rigid){
    const query=field.indices.prepare(o,g,m,1,end-start);
    if(query&&field.indices.select(query,start,start,end-start,o.matrixWorld)===0&&query.cuts[0]<end-start){
     const count=field.trim(query,0,0,query.cuts[0]);
     if(!count)return;
     query.packet.setDrawRange(0,count);
     return inner.call(renderer,cam,world,query.packet,m,o,null);
    }
   }
   if(!g.index||end-start<9000||!o.matrixWorld.equals(I))return full();
   let entry=trees.get(g);
   if(!entry||entry.i!==g.index||entry.iv!==g.index.version||entry.p!==g.attributes.position||entry.pv!==entry.p.version){
    const tree=retainedDrawTree(g)||mergedDrawTree(g);
    const packet=new T.InstancedBufferGeometry();packet.attributes={...g.attributes};packet.setIndex(g.index);packet.instanceCount=0;
    g.addEventListener('dispose',()=>{packet.setIndex(null);packet.attributes={};packet.dispose();});
    entry={packet,i:g.index,iv:g.index.version,p:g.attributes.position,pv:g.attributes.position.version,tree,ranges:new Map()};trees.set(g,entry);
   }
   const bytes=g.index.array?.BYTES_PER_ELEMENT||entry.tree?.width;
   if(!entry.tree||!bytes)return full();
   const key=start+':'+end;
   let range=entry.ranges.get(key);
   if(!range){range={starts:new Int32Array(64),counts:new Int32Array(64)};if(entry.ranges.size>=128)entry.ranges.clear();entry.ranges.set(key,range);}
   if(range.version!==serial){
    range.version=serial;
    select(entry.tree,start,end,range,bytes);
   }
   if(range.sum===end-start)return full();
   if(!range.n)return;
   // WebGLRenderer already submits BatchedMesh through the native multi-draw
   // extension. A zero-count proxy bind plus one ordered multi-draw keeps
   // normal shader defines and the original VAO, including released arrays.
   const gl=renderer.getContext(),type=bytes===4?gl.UNSIGNED_INT:bytes===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_BYTE;
   if(o.isInstancedMesh){
    if(!ext.multiDrawElementsInstancedWEBGL)return full();
    if(!range.ones||range.ones.length<range.n)range.ones=new Int32Array(range.n).fill(1);
    o.count=0;
    try{full();}finally{o.count=1;}
    ext.multiDrawElementsInstancedWEBGL(gl.TRIANGLES,range.counts,0,type,range.starts,0,range.ones,0,range.n);
   }else{
    inner.call(renderer,cam,world,entry.packet,m,o,null);
    ext.multiDrawElementsWEBGL(gl.TRIANGLES,range.counts,0,type,range.starts,0,range.n);
   }
   renderer.info.update(range.sum,gl.TRIANGLES,1);
  }
 };
 // The band meshes release CPU arrays on upload. Save only a bounded
 // selection of large shared ranges and verify their tags before release.
 let retained=0;
 for(const o of scene.getObjectByName('V2_phone_band_merges')?.children||[]){
  const g=o.geometry,m=o.material?.[0];
  if(/^V2_low_deck_merged_V2_(smart_glass|prototype_hull_glass)$/.test(o.name))field.indices.retain(g);
  else if(m&&g?.index?.array&&g.index.count>=120000&&g.attributes.position?.array){
   const bytes=g.index.array.byteLength+g.attributes.position.array.byteLength;
   if(retained+bytes<=24*1048576&&(exact(m)||rigidGuide(g,m))){
    retained+=bytes;field.indices.retain(g);
   }
  }
 }
 const transform=new T.Matrix4(),ext=renderer.extensions.get('WEBGL_multi_draw');
 function select(tree,start,end,r,bytes){
  const {boxes,leaves,stride}=tree;
  let n=0,prev=-1,sum=0;
  function visit(node,a,b){
   if(a>=end||b<=start)return;
   const k=node*6;
   box.min.fromArray(boxes,k).addScalar(-.055);box.max.fromArray(boxes,k+3).addScalar(.055);
   if(screen(box))return;
   if(node<leaves){let q=(a+b)/2;visit(2*node,a,q);visit(2*node+1,q,b);return;}
   const l=Math.max(a,start),h=Math.min(end,b);
   if(prev===l)r.counts[n-1]+=h-l;
   else{
    if(n===r.starts.length){let x=new Int32Array(n*2),y=new Int32Array(n*2);x.set(r.starts);y.set(r.counts);r.starts=x;r.counts=y;}
    r.starts[n]=l*bytes;r.counts[n++]=h-l;
   }
   prev=h;sum+=h-l;
  }
  visit(1,0,leaves*stride);r.n=n;r.sum=sum;
 }
 return field;
}
