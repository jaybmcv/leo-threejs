import {Box3,Vector3,StaticDrawUsage} from 'three';
// Bound complete triangles in actual world space. The centroid selects a bin,
// never its extent. The source's triangle order and submitted buffers stay intact.
export function meshFragments(g,matrix,start,end,cellSize=3){
 const p=g.attributes.position,ix=g.index;if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end<=start||start%3||(end-start)%3||end>(ix?.count??p?.count)||end-start>220000||!(p?.array instanceof Float32Array)||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||p.isFloat16BufferAttribute||p.usage!==StaticDrawUsage||ix&&(!ix.array||ix.usage!==StaticDrawUsage))return null;
 const e=matrix.elements,A=p.array,I=ix?.array,R=I&&2**(8*I.BYTES_PER_ELEMENT)-1;if(!e.every(Number.isFinite)||e[3]||e[7]||e[11]||e[15]!==1)return null;
 const lo=[0,0,0],hi=[0,0,0];let bins=new Map(),size=cellSize;
 function bin(l,h){const x=Math.floor((l[0]+h[0])/(2*size)),y=Math.floor((l[1]+h[1])/(2*size)),z=Math.floor((l[2]+h[2])/(2*size)),k=x+','+y+','+z;
  let b=bins.get(k);if(!b)bins.set(k,b=[...l,...h]);else for(let i=0;i<3;i++){if(l[i]<b[i])b[i]=l[i];if(h[i]>b[i+3])b[i+3]=h[i];}}
 for(let i=start;i<end;i+=3){
  for(let j=0;j<3;j++){let q=I?I[i+j]:i+j;if(q>=p.count||q===R)return null;q*=3;const x=A[q],y=A[q+1],z=A[q+2];if(!Number.isFinite(x+y+z))return null;
   for(let a=0;a<3;a++){const n=e[a]*x+e[4+a]*y+e[8+a]*z+e[12+a];if(!j||n<lo[a])lo[a]=n;if(!j||n>hi[a])hi[a]=n;}}
  bin(lo,hi);if(bins.size>600){const old=bins;bins=new Map();size*=2;for(const v of old.values())bin(v.slice(0,3),v.slice(3));}
 }
 const result=new Float64Array(bins.size*6);let k=0;for(const b of bins.values()){for(let j=0;j<6;j++)result[k++]=b[j]+(j<3?-.06:.06);}return result;
}
export function pieceVisibility(){
 const objects=new WeakMap(),box=new Box3(new Vector3(),new Vector3());let space=0;
 return (o,g,group,field,frustum,budget)=>{
  const p=g.attributes.position,ix=g.index,lo=Math.max(0,g.drawRange.start,group?.start??0),hi=Math.min(ix?.count??p?.count,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);
  if(!p?.array||hi<=lo||hi-lo>220000)return false;
  let row=objects.get(o);if(!row||row.g!==g||row.p!==p||row.ix!==ix||row.pv!==p.version||row.iv!==ix?.version||!row.world.equals(o.matrixWorld)){
   objects.set(o,row={g,p,ix,iv:ix?.version,pv:p.version,world:o.matrixWorld.clone(),ranges:new Map()});
  }
  const key=lo+','+hi;let rec=row.ranges.get(key);
  if(rec===undefined){if(budget.build<hi-lo||budget.jobs<1||space>40*1048576||row.ranges.size>=80)return false;
   budget.jobs--;budget.build-=hi-lo;const bounds=meshFragments(g,o.matrixWorld,lo,hi);
   rec=bounds?{bounds}:null;row.ranges.set(key,rec);if(bounds)space+=bounds.byteLength;}
  if(!rec)return false;
  const rest=field.pieces(rec);if(!rest)return false;
  for(let i=0;i<rest.length;i+=6){box.min.fromArray(rest,i);box.max.fromArray(rest,i+3);if(frustum.intersectsBox(box))return false;}
  return true;
 };
}
