import {Box3} from 'three';
import {mergedDrawTree} from './draw-bounds.js';

// A late visibility change need not invalidate all the other draw IDs.
// Copy unclassified ranges verbatim from this version's element buffer.
// Cache offsets only until the next camera, index change or worker result.
export function fillUnresolved(q,starts,counts,n,width){
 if(!q?.raw||!q.g.index.array)return false;
 const src=q.g.index.array,dst=q.packet.index;
 let need=0,kept=false;
 for(let i=0;i<n;i++){
  if(q.ids[i]<0)need+=counts[i];
  else kept=true;
 }
 if(!kept||need>dst.count)return false;
 const first=q.rawEnd;
 for(let i=0;i<n;i++)if(q.ids[i]<0){
  const start=starts[i]/width,len=counts[i];
  let row=q.raw.get(start);
  if(!row||row.length<len){
   if(q.rawEnd+len>dst.count){
    // Revert to spatial ranges if the staging budget is exhausted.
    // Previous copies remain valid for future submissions.
    if(q.rawEnd>first){dst.addUpdateRange(first,q.rawEnd-first);dst.needsUpdate=true;}
    return false;
   }
   row={offset:q.rawEnd,length:len};
   dst.array.set(src.subarray(start,start+len),q.rawEnd);
   q.raw.set(start,row);q.rawEnd+=len;
  }
  q.ids[i]=-row.offset-1;
 }
 if(q.rawEnd>first){dst.addUpdateRange(first,q.rawEnd-first);dst.needsUpdate=true;}
 return true;
}

// Keep ranges in index order. Between worker results a mixed material draw
// can trim the ends of each span, but must retain every gl_DrawID. Only a
// single draw-independent material can split a span across hidden gaps.
export function packetRanges(hidden){
 const trees=new WeakMap(),box=new Box3();
 let offsets=new Int32Array(256),lengths=new Int32Array(256);
 function record(g){
  const p=g.attributes.position,i=g.index;
  let q=trees.get(g);
  if(!q||q.p!==p||q.i!==i||q.iv!==i.version||q.pv!==p.version){
   const tree=mergedDrawTree(g);
   q={p,i,iv:i.version,pv:p.version,tree,rows:new Map()};
   trees.set(g,q);
  }
  return q;
 }
 function ranges(g,epoch){
  if(!g.index?.array||!g.attributes.position.array||g.attributes.position.count<=3000000)return;
  const q=record(g);
  if(!q.tree)return;
  if(q.epoch!==epoch){q.epoch=epoch;q.rows.clear();}
  return q;
 }
 function visible(q,start,count){
  const saved=q.rows.get(start);
  if(saved?.count===count)return saved;
  const {leaves,boxes,stride}=q.tree,end=start+count;
  const pieces=[];
  let total=0;
  function visit(node,l,h){
   if(l>=end||h<=start)return;
   // Intersect the query with the subtree before checking its box.
   if(node<leaves){
    const mid=(l+h)/2;
    if(end<=mid)return visit(node*2,l,mid);
    if(start>=mid)return visit(node*2+1,mid,h);
   }
   const k=6*node;
   box.min.fromArray(boxes,k).addScalar(-.055);box.max.fromArray(boxes,k+3).addScalar(.055);
   if(hidden(box))return;
   if(node<leaves){
    const mid=(l+h)/2;
    visit(node*2,l,mid);visit(node*2+1,mid,h);return;
   }
   const a=Math.max(start,l),b=Math.min(end,h);
   if(pieces.length&&pieces[pieces.length-1]===a)pieces[pieces.length-1]=b;
   else pieces.push(a,b);
   total+=b-a;
  }
  visit(1,0,leaves*stride);
  const row={count,pieces,total};q.rows.set(start,row);
  return row;
 }
 function trim(rows,starts,counts,n,width,split){
  let used=0,sum=0;
  function append(start,length){
   if(used===offsets.length){
    const a=new Int32Array(used*2),b=new Int32Array(used*2);
    a.set(offsets);b.set(lengths);offsets=a;lengths=b;
   }
   offsets[used]=start;lengths[used++]=length;sum+=length;
  }
  for(let i=0;i<n;i++){
   const row=rows[i];
   if(!row){append(starts[i],counts[i]);continue;}
   const a=row.pieces;
   if(!split)append(a.length?a[0]*width:0,a.length?a[a.length-1]-a[0]:0);
   else for(let k=0;k<a.length;k+=2)append(a[k]*width,a[k+1]-a[k]);
  }
  return {starts:offsets,counts:lengths,n:used,sum};
 }
 return {ranges,visible,trim};
}
