import * as T from 'three';
import {Colliders} from './collision.js';
import {TRANSIT_CORES} from '../plan/v1.js';

const holes=TRANSIT_CORES.map(c=>[c.stairX-2.5,c.stairX+4.5,-c.stairZ-2.5,-c.stairZ+2.5]);
const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
function half(poly,i,v,side){const q=[];for(let j=0;j<poly.length;j++){const a=poly[j],b=poly[(j+1)%poly.length],A=(a[i]-v)*side,B=(b[i]-v)*side;if(A>=0)q.push(a);if((A>0&&B<0)||(B>0&&A<0))q.push(blend(a,b,A/(A-B)));}return q;}
function outside(tr,h){let p=tr;const keep=[];for(const [i,v,k]of [[0,h[0],1],[0,h[1],-1],[2,h[2],1],[2,h[3],-1]]){const q=half(p,i,v,-k);if(q.length>2)keep.push(q);p=half(p,i,v,k);if(!p.length)break;}return keep;}
function insideTri(tr){const xs=tr.map(a=>a[0]),ys=tr.map(a=>a[1]),zs=tr.map(a=>a[2]);if(Math.min(...ys)<-40.205||Math.max(...ys)>-39.585||(Math.max(...ys)-Math.min(...ys)>.03&&!(Math.abs(Math.max(...ys)+39.7)<.003&&Math.abs(Math.min(...ys)+39.94)<.003)))return;return holes.find(h=>Math.min(...xs)<h[1]-.001&&Math.max(...xs)>h[0]+.001&&Math.min(...zs)<h[3]-.001&&Math.max(...zs)>h[2]+.001&&half(half(half(half(tr,0,h[0],1),0,h[1],-1),2,h[2],1),2,h[3],-1).length>=3);}
const xyz=(p,i)=>[p.getX(i),p.getY(i),p.getZ(i)];
function faces(poly,fn){for(let i=1;i<poly.length-1;i++){const a=poly[0],b=poly[i],c=poly[i+1];const u=[0,1,2].map(k=>b[k]-a[k]),v=[0,1,2].map(k=>c[k]-a[k]);if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-7)fn(a,b,c);}}
function addGroup(col,positions,name){if(positions.length)Colliders.prototype.addInstances.call(col,name,new Float32Array(positions),[new T.Matrix4()]);}
export function openKeelApertures(ship){
 const sums={render:0,collider:0,ground:0};const visited=new Set();
 for(const [k,root]of ship.v2PreparedBake?.bands||[]){if(+k>0||+k< -1)continue;
  for(const o of [...root.children]){const g=o.geometry;if(!g?.attributes.position||o.isInstancedMesh||visited.has(g))continue;visited.add(g);const ix=g.index;if(!ix)continue;const p=g.attributes.position;if(g.boundingBox&&(g.boundingBox.min.y> -39.585||g.boundingBox.max.y< -40.205))continue;
   const ranges=g.userData.preparedRanges||[],potential=ranges.filter(r=>/floor|deck_slab|ceiling|paving|transit_lobby|public_finish|plate/i.test(r.name));if(!potential.length)continue;
   const attrs=Object.entries(g.attributes).filter(([k])=>k!=='position'),parts={position:[]};for(const [k]of attrs)parts[k]=[];const patchRanges=[];let index=null;
   for(const r of potential){const start=parts.position.length/9;for(let j=r.start*3,end=j+r.count*3;j<end;j+=3){const ids=[ix.getX(j),ix.getX(j+1),ix.getX(j+2)],tr=ids.map(i=>xyz(p,i)),h=insideTri(tr);if(!h)continue;
     // Interpolate from original vertex attributes at each cut. Original outer
     // faces and their texture orientation remain exactly where they were.
     const verts=tr.map((v,i)=>[...v,...attrs.flatMap(([,a])=>Array.from({length:a.itemSize},(_,n)=>a.getComponent(ids[i],n)))]);for(const q of outside(verts,h))faces(q,(...corners)=>{for(const v of corners){parts.position.push(...v.slice(0,3));let t=3;for(const [k,a]of attrs){for(let n=0;n<a.itemSize;n++)parts[k].push(v[t++]);}}});
     index??=ix.array.slice();index[j+1]=index[j+2]=index[j];sums.render++;}
    if(parts.position.length/9>start)patchRanges.push({...r,start,count:parts.position.length/9-start});}
   if(!index)continue;const ng=new T.BufferGeometry();for(const [k,a]of Object.entries(g.attributes))ng.setAttribute(k,a);ng.setIndex(new T.BufferAttribute(index,1));ng.userData={...g.userData};ng.boundingBox=g.boundingBox;ng.boundingSphere=g.boundingSphere;ng.groups=g.groups.slice();o.geometry=ng;
   if(!parts.position.length)continue;const patch=new T.BufferGeometry();patch.setAttribute('position',new T.Float32BufferAttribute(parts.position,3));for(const [k,a]of attrs)patch.setAttribute(k,new T.Float32BufferAttribute(parts[k],a.itemSize));patch.userData.preparedRanges=patchRanges;patch.computeBoundingBox();patch.computeBoundingSphere();const mesh=new T.Mesh(patch,o.material);mesh.name='Keel stair / existing deck rim';mesh.userData={...o.userData};root.add(mesh);
  }
 }
 const v=T.Vector3;function physical(col,kind){if(!col)return;const added=[];for(const [k,b]of col.bands){if(+k>0||+k< -3)continue;const ix=b.geometry.index;if(!ix)continue;let idx=null;const done=new Set();for(const h of holes){const box=new T.Box3(new v(h[0],-40.21,h[2]),new v(h[1],-39.58,h[3]));
  b.bvh.shapecast({intersectsBounds:q=>q.intersectsBox(box),intersectsTriangle:(t,f)=>{if(done.has(f))return false;const tri=[t.a,t.b,t.c].map(q=>q.toArray()),hole=insideTri(tri);if(!hole)return false;done.add(f);idx??=ix.array.slice();idx[f*3+1]=idx[f*3+2]=idx[f*3];for(const q of outside(tri,hole))faces(q,(...vs)=>added.push(...vs.flat()));sums[kind]++;return false;}});}
  for(const c of TRANSIT_CORES){const x=c.stairX,z=c.stairZ,box=new T.Box3(new v(x-4.66,-51.52,z-2.67),new v(x+4.66,-39.98,z+2.67));
   b.bvh.shapecast({intersectsBounds:q=>q.intersectsBox(box),intersectsTriangle:(t,f)=>{const ps=[t.a,t.b,t.c],xx=ps.map(v=>v.x-x),zz=ps.map(v=>v.z-z),yy=ps.map(v=>v.y),lo=Math.min(...yy),hi=Math.max(...yy);
    if(lo<-51.512||hi>-39.985||xx.some(n=>Math.abs(n)>4.651)||zz.some(n=>Math.abs(n)>2.651))return false;
    // Retire only the four tall enclosure boxes and the wall between flights.
    // On an edge-on floor face all points must belong to one of those boxes.
    const slab=xx.every(n=>Math.abs(n)<=2.506)&&zz.every(n=>Math.abs(n)<=.304),
     edge=[-1,1].some(k=>xx.every(n=>k*n>=4.49&&k*n<=4.65)||zz.every(n=>k*n>=2.49&&k*n<=2.65));
    const level=n=>Math.abs(n+51.5)<.013||Math.abs(n+40.2)<.013||Math.abs(n+40)<.013||Math.abs(n+48.75)<.013;
    if(!(slab||edge)||!level(lo)||!level(hi))return false;
    idx??=ix.array.slice();idx[3*f+1]=idx[3*f+2]=idx[3*f];sums['formerEnclosure'+kind]=(sums['formerEnclosure'+kind]||0)+1;return false;}});}
  if(idx){const ng=new T.BufferGeometry();ng.setAttribute('position',b.geometry.attributes.position);ng.setIndex(new T.BufferAttribute(idx,1));ng.boundingBox=b.geometry.boundingBox;b.geometry=ng;b.bvh.geometry=ng;b.bvh.refit();}
 }addGroup(col,added,'Keel stair deck opening '+kind);if(kind==='collider')physical(col.v2Ground,'ground');}
 physical(ship.v2PreparedColliders,'collider');ship.root.userData.keelApertures=sums;return sums;
}
