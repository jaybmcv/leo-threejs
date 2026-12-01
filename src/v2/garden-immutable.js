import {BufferAttribute,BufferGeometry,Frustum,Matrix4,Vector3} from 'three';
import {describeInstances,describeMesh} from './garden-clip-geometry.js';

const BLOCK=64, PAD=.025;
const frustum=new Frustum(),clip=new Matrix4(),inverse=new Matrix4(),eye=new Vector3();

// Eight prepared boxes. A camera outside the entire validated spatial envelope draws its original streams.
export function eyeRegion(x,y,z){
 if(!(x>=-512&&x<512&&y>=-128&&y<128&&z>=-512&&z<512))return -1;
 return Number(x>=0)+2*Number(y>=0)+4*Number(z>=0);
}
export function localRegion(o,camera){
 eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse.copy(o.matrixWorld).invert());
 return eyeRegion(eye.x,eye.y,eye.z);
}

function boundsTree(boxes){
 const n=boxes.length/6,leaves=2**Math.ceil(Math.log2(n)),tree=new Float64Array(12*leaves);
 for(let k=6;k<tree.length;k+=6){tree[k]=tree[k+1]=tree[k+2]=Infinity;tree[k+3]=tree[k+4]=tree[k+5]=-Infinity;}
 tree.set(boxes,6*leaves);
 for(let i=leaves-1;i>0;i--){
  const k=i*6;
  for(let a=0;a<3;a++){
   tree[k+a]=Math.min(tree[2*k+a],tree[2*k+a+6]);
   tree[k+a+3]=Math.max(tree[2*k+a+3],tree[2*k+a+9]);
  }
 }
 return {tree,leaves,n};
}

function facingPairs(d){
 const masks=new Uint8Array(d.planes.length/4),p=d.planes;
 for(let k=4;k<p.length;k+=4){
  const x=p[k],y=p[k+1],z=p[k+2],support=256*(Math.abs(x)+Math.abs(z))+64*Math.abs(y);
  for(let r=0;r<8;r++){
   const distance=x*(r&1?256:-256)+y*(r&2?64:-64)+z*(r&4?256:-256)+p[k+3]+support;
   if(distance<-.25)masks[k/4]|=1<<r;
  }
 }
 const pairs=new Uint8Array(Math.ceil(d.ids.length/2));
 for(let i=0;i<d.ids.length;i+=2)pairs[i/2]=masks[d.ids[i]]&masks[d.ids[Math.min(i+1,d.ids.length-1)]];
 return pairs;
}

function duplicatePositions(g,count){
 const p=g.attributes.position.array,ix=g.index?.array,bits=new Uint8Array(count/3);
 const same=(a,b)=>p[a]===p[b]&&p[a+1]===p[b+1]&&p[a+2]===p[b+2];
 for(let t=0;t<bits.length;t++){
  const i=3*t,a=3*(ix?ix[i]:i),b=3*(ix?ix[i+1]:i+1),c=3*(ix?ix[i+2]:i+2);
  bits[t]=Number(same(a,b)||same(a,c)||same(b,c));
 }
 return bits;
}

function omitted(d,variant,t){
 return d.duplicates?d.duplicates[t]:d.pairs[t>>1]&variant.bit;
}
function variant(d,bit){
 const prefix=new Uint32Array(d.n+1),v={bit,prefix,count:0};
 for(let b=0;b<d.n;b++){
  let kept=0;
  for(let t=b*BLOCK,end=Math.min(d.count/3,(b+1)*BLOCK);t<end;t++)if(!omitted(d,v,t))kept+=3;
  prefix[b+1]=prefix[b]+kept;
 }
 v.count=prefix[d.n];return v;
}

export function describeImmutable(o,front,removeCoincident){
 const raw=o.isInstancedMesh?describeInstances(o):describeMesh(o.geometry,front);
 if(!raw)return null;
 const d={...boundsTree(raw.boxes),count:raw.count,instanced:!!raw.instanced,matrices:raw.matrices,version:raw.version,
  ranges:[],view:-1,variants:[]};
 if(front&&!d.instanced)d.pairs=facingPairs(raw);
 else if(removeCoincident&&!d.instanced)d.duplicates=duplicatePositions(o.geometry,d.count);
 if(d.pairs)for(let r=0;r<8;r++)d.variants.push(variant(d,1<<r));
 if(d.duplicates)d.variants=Array(8).fill(variant(d,255));
 return d;
}

// A direct source and a packed draw-run have different numeric vertex indices. Both retain
// the original survivor order. Their private immutable atlases never rewrite the source array.
// Only a folded atlas needs an original prefix for unchanged/untracked members in the same call.
export function buildAtlas(g,entries,folded){
 const source=g.index?.array,count=g.index?.count??g.attributes.position.count;
 if(g.index&&!source)return null;
 const recipes=new Map(),original=folded?count:0;
 let total=original;
 for(const {shape} of entries)for(const v of shape.variants){
  if(recipes.has(v)||v.count===shape.count)continue;
  recipes.set(v,total);total+=v.count;
 }
 if(!recipes.size)return null;
 const ArrayType=source?.constructor??(g.attributes.position.count>=65535?Uint32Array:Uint16Array);
 const data=new ArrayType(total);
 if(original){if(source)data.set(source);else for(let i=0;i<original;i++)data[i]=i;}
 for(const {shape,offset} of entries){
  for(const v of new Set(shape.variants)){
   if(!recipes.has(v))continue;
   let dst=recipes.get(v);
   for(let t=0;t<shape.count/3;t++){
    if(omitted(shape,v,t))continue;
    const at=offset+t*3;
    for(let i=at;i<at+3;i++)data[dst++]=source?source[i]:i;
   }
  }
 }
 const geometry=new BufferGeometry();
 for(const [name,a] of Object.entries(g.attributes))geometry.setAttribute(name,a);
 geometry.setIndex(new BufferAttribute(data,1));
 return {geometry,offsets:recipes,bytes:data.BYTES_PER_ELEMENT};
}

export function treeRanges(d,o,vp,view,v){
 const limit=d.instanced?o.count:d.n;
 if(d.view===view&&d.variant===v&&d.limit===limit&&d.world?.equals(o.matrixWorld))return d.ranges;
 d.view=view;d.variant=v;d.limit=limit;(d.world??=new Matrix4()).copy(o.matrixWorld);
 const b=d.tree,out=d.ranges;out.length=0;
 frustum.setFromProjectionMatrix(clip.multiplyMatrices(vp,o.matrixWorld));
 const planes=frustum.planes;
 function append(first,end){
  end=Math.min(end,limit);
  const start=d.instanced?first:v?v.prefix[first]:first*3*BLOCK;
  const stop=d.instanced?end:v?v.prefix[end]:Math.min(d.count,end*3*BLOCK);
  if(start===stop)return;
  if(out.length&&out.at(-1)===start)out[out.length-1]=stop;else out.push(start,stop);
 }
 function visit(index,first,span,mask){
  const k=6*index;if(first>=limit||b[k]===Infinity)return;
  for(let j=0;j<4;j++){
   const bit=1<<j;if(!(mask&bit))continue;
   const {normal:{x,y,z},constant}=planes[j];
   if(x*b[k+(x>0?3:0)]+y*b[k+(y>0?4:1)]+z*b[k+(z>0?5:2)]+constant< -PAD)return;
   if(x*b[k+(x>0?0:3)]+y*b[k+(y>0?1:4)]+z*b[k+(z>0?2:5)]+constant>= -PAD)mask^=bit;
  }
  if(!mask||span===1){append(first,first+span);return;}
  const half=span/2;visit(index*2,first,half,mask);visit(index*2+1,first+half,half,mask);
 }
 visit(1,0,d.leaves,15);return out;
}
