import * as T from 'three';
import {equipmentSwatches} from './ship-fixture-swatches.js';
import {fixtureUV} from './ship-fixture-atlas.js';
const V=new T.Vector3(),N=new T.Vector3();
export const bucket=()=>({p:[],n:[],uv:[],ix:[],ranges:[]});
export function boundsFor(g,from,count){
 const b=new T.Box3(),p=g.attributes.position,ix=g.index;for(let k=from;k<from+count;k++)b.expandByPoint(V.fromBufferAttribute(p,ix?ix.getX(k):k));return b;
}
const div=(a,b)=>a/Math.max(.000001,b);
function project(P,N,B,kind){
 const {x,y,z}=P,{min:a,max:b}=B,w=b.x-a.x,h=b.y-a.y,d=b.z-a.z;
 const u=div(x-a.x,w),v=div(y-a.y,h),t=div(z-a.z,d),ax=Math.abs(N.x),ay=Math.abs(N.y),az=Math.abs(N.z);
 const top=ay>=ax&&ay>=az,side=ax>=az,front=side?d>=.76*w:w>=.76*d;
 if(kind==='cropOuter'||kind==='cropHeart'||kind==='salonSun')return [kind,u,v];
 if(equipmentSwatches[kind])return [kind,top?u:side?(N.x>0?1-t:t):(N.z<0?1-u:u),top?1-t:v];
 if(['dark','lamp','label','linen'].includes(kind))return [kind,top?u:side?t:u,top?t:v];
 if(kind==='stepUp'||kind==='stepReturn')return top?(N.y>0?['tread',t,kind==='stepUp'?1-u:u]:['stairPan',u,t]):[side?'nosing':'stairEnd',side?t:u,v];
 // A 46 mm bright stile covers a handful of pixels even on approach.
 // Keep the enamel chip on this face. Projecting a complete tile here
 // can draw the adjacent metal / under-pan boundary through its edges.
 if(kind==='railStock')return ['metal',.5,.5];
 if(kind==='stairFace')return top?['stairEnd',u,t]:[side?'nosing':'stairEnd',side?t:u,v];
 if(kind==='landing'){
  if(!top)return ['metal',side?t:u,v];
  if(N.y<0)return ['under',u,t];
  // A flat landing uses the two fasteners and the inset behind the
  // tread's warning lip. Stop at row 52, clear of the bright nosing.
  // The grain of the old worktop crossed the enamel colour cut here.
  return ['tread',w>d?u:t,.74*(w>d?t:u)];
 }
 if(kind==='case')return top?['top',u,t]:[front?'face':'under',side?t:u,v];
 if(kind==='back')return top?['metal',u,t]:[front?'back':'cushion',side?t:u,v];
 if(kind==='bed'||kind==='cushion')return top?[kind,u,h>d?1-t:t]:['cushion',side?t:u,v];
 if(kind==='worktop')return top?['top',u,t]:['metal',side?t:u,v];
 if(kind==='riser')return top?['metal',u,t]:['under',side?t:u,v];
 return ['metal',top?u:side?t:u,top?t:v];
}
export function appendRange(dst,g,from,count,look,kind,box,meta,transform){
 // Keep subpixel returns on their own atlas point. On the wider
 // faces project the full drawing as usual.
 const fixedUV=Array.isArray(kind)?kind:null;
 const start=dst.ix.length/3,indices=g.index,src=g.attributes,seen=new Map(),normalMatrix=transform?new T.Matrix3().getNormalMatrix(transform):null;
 for(let j=from;j<from+count;j++){
  const i=indices?indices.getX(j):j;let k=seen.get(i);
  if(k===undefined){
   V.fromBufferAttribute(src.position,i);N.fromBufferAttribute(src.normal,i).normalize();
   let tex=fixedUV;
   if(!tex){const [tile,u,v]=project(V,N,box,kind);tex=fixtureUV(look,tile,u,v);}
   if(transform){V.applyMatrix4(transform);N.applyMatrix3(normalMatrix).normalize();}
   k=dst.p.length/3;seen.set(i,k);dst.p.push(V.x,V.y,V.z);dst.n.push(N.x,N.y,N.z);dst.uv.push(...tex);
  }dst.ix.push(k);
 }
 if(meta)dst.ranges.push({...meta,start,count:count/3});
}
export function finishBucket(dst){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(dst.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(dst.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(dst.uv,2));g.setIndex(dst.ix);g.computeBoundingBox();g.computeBoundingSphere();g.userData.preparedRanges=dst.ranges;return g;
}
// Six face quads, twelve edge bevels and eight corner triangles. The finished
// cushion occupies the native outer bounds and keeps the original sitting height.
export function bevelBox(w,h,d,r){
 const half=[w/2,h/2,d/2],inset=half.map(a=>a-r),sink={p:[],n:[],ix:[]};
 const point=(corner,axis)=>corner.map((s,i)=>s*(axis===i?half[i]:inset[i]));
 const face=(pts,out)=>{
  const a=new T.Vector3(...pts[0]),b=new T.Vector3(...pts[1]),c=new T.Vector3(...pts[2]),norm=b.sub(a).cross(c.sub(a)).normalize();
  if(norm.dot(new T.Vector3(...out))<0){pts=pts.slice().reverse();norm.negate();}
  const start=sink.p.length/3;for(const p of pts){sink.p.push(...p);sink.n.push(norm.x,norm.y,norm.z);}
  sink.ix.push(start,start+1,start+2);if(pts.length===4)sink.ix.push(start,start+2,start+3);
 };
 for(let i=0;i<3;i++)for(const s of [-1,1]){const j=(i+1)%3,k=(i+2)%3;
  const pts=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>{const q=[0,0,0];q[i]=s;q[j]=a;q[k]=b;return point(q,i);}),q=[0,0,0];q[i]=s;face(pts,q);
 }
 for(let line=0;line<3;line++)for(const j of [-1,1])for(const k of [-1,1]){
  const b=(line+1)%3,c=(line+2)%3,q=[0,0,0];q[b]=j;q[c]=k;const a=[...q],z=[...q];a[line]=-1;z[line]=1;
  face([point(a,b),point(z,b),point(z,c),point(a,c)],q);
 }
 for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){const q=[x,y,z];face([point(q,0),point(q,1),point(q,2)],q);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(sink.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(sink.n,3));g.setIndex(sink.ix);g.computeBoundingBox();return g;
}
export function appendBox(dst,size,centre,look,kind='metal',rotation=null,radius=0){
 const g=radius?bevelBox(...size,radius):new T.BoxGeometry(...size);g.computeBoundingBox();
 const mat=new T.Matrix4().compose(new T.Vector3(...centre),rotation||new T.Quaternion(),new T.Vector3(1,1,1));appendRange(dst,g,0,g.index.count,look,kind,g.boundingBox,null,mat);g.dispose();
}

// A second, always visible copy owns the aft core steps. In the prepared
// facade their names are gone but each pressed part is still a box of
// twelve triangles, in ship coordinates (see transit.js). Match the pans
// and risers dimensionally. Leave whole mixed or unknown ranges alone.
// Never edit the original vertex store, shared by the tower and the hull.
export function printTowerFlight(mesh,mat){
 if(mesh.name!=='P6_tower_stairs'||!mat?.map||mesh.material.transparent)return 0;
 const g=mesh.geometry,n=g.index?.count??g.attributes.position.count;
 if(n%36)return 0;
 const parts=[];
 let treads=0;
 for(let i=0;i<n;i+=36){
  const b=boundsFor(g,i,36);
  const {x,y,z}=b.getSize(new T.Vector3());
  const middle=b.getCenter(new T.Vector3()).z;
  const near=(a,b)=>Math.abs(a-b)<.001;
  let kind;
  if(near(z,2.2)&&near(x,5/12)&&near(y,.14)){
   const up=middle<Math.sign(middle)*13.5;
   kind=up?'stepUp':'stepReturn';
  }else if(near(z,2.2)&&near(x,.05)&&near(y,1/6-.008))kind='stairFace';
  else if(near(z,5)&&near(x,2)&&near(y,.18))kind='landing';
  else return 0;
  parts.push({i,b,kind});
  if(kind!=='landing')treads++;
 }
 if(!treads)return 0;
 const dst=bucket();
 for(const {i,b,kind} of parts)appendRange(dst,g,i,36,'White Refit',kind,b);
 mesh.geometry=finishBucket(dst);
 mesh.material=mat;
 return treads;
}
