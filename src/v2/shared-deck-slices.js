// Compact separate immutable deck index pools into a common buffer without
// changing the source objects, material order or selected draw ranges.
import * as T from 'three';
const endMark=a=>2**(8*a.BYTES_PER_ELEMENT)-1;
export function shareDeckSlices(rows,records,carriers,limit){
 const types=new Map(),ids=new WeakMap();let next=0,used=0,sources=0;
 const id=v=>{if(!ids.has(v))ids.set(v,++next);return ids.get(v);};
 for(const o of rows){const r=records.get(o);if(!r?.slice)continue;const g=r.g,attrs=Object.entries(g.attributes).sort(([a],[b])=>a.localeCompare(b)),n=g.attributes.position.count,i=g.index;
  if(!i?.array||i.usage!==T.StaticDrawUsage||!(i.array instanceof Uint8Array||i.array instanceof Uint16Array||i.array instanceof Uint32Array)||!n||n>96000||i.count>350000||attrs.some(([,a])=>!a.array||a.itemSize<1||a.count!==n||a.usage!==T.StaticDrawUsage||a.isInterleavedBufferAttribute||a.isFloat16BufferAttribute||a.isInstancedBufferAttribute))continue;
  const sentinel=endMark(i.array);if(i.array.some(v=>v!==sentinel&&v>=n))continue;
  const tag=attrs.map(([k,a])=>[k,a.itemSize,a.normalized,a.gpuType,a.array.constructor.name].join('/')).join('|'),bytes=attrs.reduce((s,[,a])=>s+a.array.byteLength,0)+4*i.count;let by=types.get(tag);if(!by)types.set(tag,by=new Map());
  const sig=attrs.map(([,a])=>id(a)).join('.')+':'+id(i);let pack=by.get(sig);if(!pack)by.set(sig,pack={attrs,i,n,bytes,rows:[]});pack.rows.push(r);
 }
 for(const by of [...types.values()].sort((a,b)=>b.size-a.size)){const sets=[...by.values()].sort((a,b)=>b.rows.length/b.bytes-a.rows.length/a.bytes);
  const chosen=[];let total=0,verts=0,indices=0;for(const s of sets){if(used+total+s.bytes>limit||total+s.bytes>32*1048576)continue;chosen.push(s);total+=s.bytes;verts+=s.n;indices+=s.i.count;}
  if(chosen.length<2)continue;const g=new T.InstancedBufferGeometry();g.instanceCount=0;const ix=new Uint32Array(indices);g.setIndex(new T.BufferAttribute(ix,1));
  for(const [k,a] of chosen[0].attrs){const p=new T.BufferAttribute(new a.array.constructor(verts*a.itemSize),a.itemSize,a.normalized);p.gpuType=a.gpuType;g.setAttribute(k,p);}
  const set={width:4,packet:g};let io=0,vo=0;
  for(const s of chosen){for(const [k,a] of s.attrs)g.attributes[k].array.set(a.array,vo*a.itemSize);const orig=s.i.array,fr=endMark(orig);for(let j=0;j<orig.length;j++)g.index.array[io+j]=orig[j]===fr?0xffffffff:orig[j]+vo;
   for(const r of s.rows){r.set=set;r.off=io;r.attrs=s.attrs.map(([k,a])=>[k,a,a.version]);sources++;}
   io+=s.i.count;vo+=s.n;
  }const carrier=new T.Mesh(g,[]);carrier.name='Desktop shared panel data';carrier.frustumCulled=false;carrier.userData={noCollide:true,renderOnly:true};carriers.push(carrier);used+=total;
 }return {bytes:used,sources};
}
