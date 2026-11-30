import {Matrix4} from 'three';
import {retainedDrawTree} from './draw-bounds.js';
import {geometryKept} from './shader-hooks.js';
import {HELD} from './floor-occlusion.js';

// Clip only index ranges already accepted for the main camera. Each leaf contains 64 complete
// deck triangles. Keeping a margin also allows small camera movements to reuse a conservative cut.
const padding=.025, reuseMargin=.5, identity=new Matrix4();
// Spending another command on smaller gaps saved under 0.01% in the deck census.
const minGap=1024*3;

export function createDeckClip(renderer,scene,camera,bands,enabled){
 const controller={enabled,skipped:0}, pieces=new WeakMap(), kinds=new WeakMap(), trees=new WeakMap();
 const extent=[0,0,0], planes=new Float64Array(16), next=new Float64Array(16);
 const projection=new Matrix4(), previous=new Matrix4();
 let epoch=0,ready=false;
 function register(g,objects,key){
  const tree=retainedDrawTree(g);
  if(!tree || !g.index || g.morphAttributes.position)return;
  let cache=trees.get(tree);
  if(!cache){cache=new Map();trees.set(tree,cache);}
  const position=g.attributes.position, index=g.index;
  objects.set(key,{g,index,iv:index.version,position,pv:position.version,tree,cache,groups:new Map()});
  for(let i=0;i<3;i++)extent[i]=Math.max(extent[i],Math.abs(tree.boxes[6+i]),Math.abs(tree.boxes[9+i]));
 }
 for(const o of bands.root.children)register(o.geometry,pieces,o);
 for(const k of bands.kinds)register(k.geometry,kinds,k.geometry);

 const before=scene.onBeforeRender;
 scene.onBeforeRender=function(r,world,view,target){
  before.apply(this,arguments);
  if(r!==renderer||view!==camera||target||scene.overrideMaterial)return;
  controller.skipped=0;
  if(!controller.enabled)return;
  projection.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
  if(ready&&previous.equals(projection))return;
  previous.copy(projection);
  const e=projection.elements;
  let keep=ready;
  for(let i=0;i<4;i++){
   const axis=i>>1,s=i%2?-1:1,j=i*4;
   const x=e[3]+s*e[axis],y=e[7]+s*e[4+axis],z=e[11]+s*e[8+axis],w=e[15]+s*e[12+axis],n=Math.hypot(x,y,z);
   if(!(n>0)||!Number.isFinite(n+w)){ready=false;return;}
   next[j]=x/n;next[j+1]=y/n;next[j+2]=z/n;next[j+3]=w/n;
   // Largest possible plane-distance change anywhere in these world-space deck meshes.
   if(Math.abs(next[j]-planes[j])*extent[0]+Math.abs(next[j+1]-planes[j+1])*extent[1]+
      Math.abs(next[j+2]-planes[j+2])*extent[2]+Math.abs(next[j+3]-planes[j+3])>reuseMargin)keep=false;
  }
  if(!keep){planes.set(next);epoch++;}
  ready=true;
 };

 // -1 rejects this node, zero accepts all of it; otherwise descendants need the remaining planes.
 function planeMask(tree,node,mask){
  const b=tree.boxes,j=node*6;
  if(b[j]===Infinity)return -1;
  for(let i=0;i<4;i++)if(mask&(1<<i)){
   const p=i*4,x=planes[p],y=planes[p+1],z=planes[p+2],d=planes[p+3]+padding+reuseMargin;
   const a=x>0?3:0,c=y>0?4:1,f=z>0?5:2;
   if(x*b[j+a]+y*b[j+c]+z*b[j+f]+d<0)return -1;
   if(x*b[j+3-a]+y*b[j+5-c]+z*b[j+7-f]+d>=0)mask&=~(1<<i);
  }
  return mask;
 }
 // Ordinary groups and every folded sub-draw first trim just their two ends.
 function edge(tree,node,lo,span,start,end,mask,last){
  if(lo>=end||lo+span<=start)return -1;
  mask=planeMask(tree,node,mask);
  if(mask<0)return -1;
  if(!mask||node>=tree.leaves)return last?Math.min(lo+span,end):Math.max(lo,start);
  const half=span/2;
  const found=last?edge(tree,node*2+1,lo+half,half,start,end,mask,last):edge(tree,node*2,lo,half,start,end,mask,last);
  if(found>=0)return found;
  return last?edge(tree,node*2,lo,half,start,end,mask,last):edge(tree,node*2+1,lo+half,half,start,end,mask,last);
 }
 function cut(row,start,end){
  let item=row.cache.get(start);
  if(!item){item={start:0,count:0,materialIndex:0};row.cache.set(start,item);}
  if(item.epoch===epoch&&item.end===end)return item;
  item.epoch=epoch;item.end=end;
  const tree=row.tree,limit=tree.leaves*tree.stride;
  item.start=edge(tree,1,0,limit,start,end,15,false);
  item.count=item.start<0?0:edge(tree,1,0,limit,item.start,end,15,true)-item.start;
  return item;
 }
 function matches(row,g){
  return row.g===g&&row.index===g.index&&row.iv===g.index.version&&
   row.position===g.attributes.position&&row.pv===row.position.version&&!g.morphAttributes.position;
 }
 const valid=(start,end,count)=>Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&end<=count&&start<end&&start%3===0&&end%3===0;
 // Visit rejected chunks in original primitive order. Adjacent chunks can prove one large
 // hole although their shared bounding box crosses the image.
 function gaps(tree,node,lo,span,start,end,mask,visit){
  if(lo>=end||lo+span<=start)return;
  mask=planeMask(tree,node,mask);
  if(mask<0){visit(Math.max(start,lo),Math.min(end,lo+span));return;}
  if(!mask||node>=tree.leaves)return;
  const half=span/2;
  gaps(tree,node*2,lo,half,start,end,mask,visit);
  gaps(tree,node*2+1,lo+half,half,start,end,mask,visit);
 }
 function useSpareCommands(tree,item,size,limit){
  if(!size||size===limit)return size;
  const holes=[];
  for(let group=0;group<size;group++){
   const start=item.starts[group]/4,end=start+item.counts[group];
   if(end-start<=minGap)continue;
   let a=0,b=0;
   const finish=()=>{if(b-a>=minGap)holes.push({group,a,b,length:b-a});};
   gaps(tree,1,0,tree.leaves*tree.stride,start,end,15,(from,to)=>{
    if(from!==b){finish();a=from;}
    b=to;
   });
   finish();
  }
  if(!holes.length)return size;
  // Each omitted interior hole costs exactly one additional command. Equal-length holes
  // prefer the earlier source range. Keep the output within the original row's command count.
  holes.sort((a,b)=>b.length-a.length||a.group-b.group||a.a-b.a);
  holes.length=Math.min(holes.length,limit-size);
  holes.sort((a,b)=>a.group-b.group||a.a-b.a);
  // Expand each original range backwards in the same typed arrays so unread ranges stay intact.
  const total=size+holes.length;
  let next=total,cursor=holes.length-1;
  for(let group=size-1;group>=0;group--){
   const start=item.starts[group]/4;
   let end=start+item.counts[group];
   while(cursor>=0&&holes[cursor].group===group){
    const h=holes[cursor--];
    next--;item.starts[next]=4*h.b;item.counts[next]=end-h.b;end=h.a;
   }
   next--;item.starts[next]=4*start;item.counts[next]=end-start;
  }
  return total;
 }
 function folded(row,o){
  const starts=o._multiDrawStarts,counts=o._multiDrawCounts,n=o._multiDrawCount;
  if(!n)return null;
  let item=row.groups.get(starts[0]);
  if(!item){item={epoch:-1,input:[],starts:new Int32Array(16),counts:new Int32Array(16)};row.groups.set(starts[0],item);}
  if(item.epoch===epoch&&item.input.length===2*n){
   let i=0;
   while(i<n&&item.input[2*i]===starts[i]&&item.input[2*i+1]===counts[i])i++;
   if(i===n)return item;
  }
  item.epoch=-1;item.input.length=0;let size=0;
  if(n>item.starts.length){item.starts=new Int32Array(n);item.counts=new Int32Array(n);}
  for(let i=0;i<n;i++){
   // draw-runs draws its kinds from a shared Uint32 index, sorted in original index order.
   const start=starts[i]/4,end=start+counts[i];
   if(!valid(start,end,row.index.count))return null;
   item.input.push(starts[i],counts[i]);
   const range=cut(row,start,end);
   if(!range.count)continue;
   const first=4*range.start;
   // Deck-kind coordinates are in world space. Their plain batching shader never reads
   // gl_DrawID, so contiguous ranges in the existing submission order are a single range.
   if(size&&item.starts[size-1]+4*item.counts[size-1]===first)item.counts[size-1]+=range.count;
   else{item.starts[size]=first;item.counts[size]=range.count;size++;}
  }
  item.size=useSpareCommands(row.tree,item,size,n);item.epoch=epoch;return item;
 }
 function skipped(){
  // Preserve the logical count used by quad-facing's dense gate and its original blocker
  // ranges. A completely clipped group has no samples inside the main camera's viewport.
  controller.skipped++;return HELD;
 }

 // Installed inside draw-runs, so the folded arrays here belong to the actual current
 // submission. Leave original groups, floor blockers and geometry intact for other consumers.
 const inner=renderer.renderBufferDirect;
 renderer.renderBufferDirect=function(view,world,g,m,o,group){
  if(!controller.enabled||!ready||view!==camera||world!==scene)return inner.apply(this,arguments);
  const isKind=o.isBatchedMesh&&o.userData.drawRun,row=isKind?kinds.get(g):pieces.get(o);
  if(!row||renderer.getRenderTarget()||scene.overrideMaterial||renderer.xr?.isPresenting||renderer.shadowMap.enabled||
   !o.matrixWorld.equals(identity)||m.wireframe||!geometryKept(m)||!matches(row,g))return inner.apply(this,arguments);
  if(!isKind){
   if(!group||m!==o.material[group.materialIndex])return inner.apply(this,arguments);
   const start=Math.max(group.start,g.drawRange.start),end=Math.min(group.start+group.count,g.drawRange.start+g.drawRange.count,row.index.count);
   if(!valid(start,end,row.index.count))return inner.apply(this,arguments);
   const trimmed=cut(row,start,end);
   if(!trimmed.count)return skipped();
   trimmed.materialIndex=group.materialIndex;
   return inner.call(this,view,world,g,m,o,trimmed);
  }
  const clipped=folded(row,o);
  if(!clipped)return inner.apply(this,arguments);
  if(!clipped.size)return skipped();
  const starts=o._multiDrawStarts,counts=o._multiDrawCounts,n=o._multiDrawCount;
  o._multiDrawStarts=clipped.starts;o._multiDrawCounts=clipped.counts;o._multiDrawCount=clipped.size;
  try{return inner.apply(this,arguments);}
  finally{o._multiDrawStarts=starts;o._multiDrawCounts=counts;o._multiDrawCount=n;}
 };
 return controller;
}
