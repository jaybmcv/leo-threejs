// Deck 18 passes through the lower part of the exterior fin. Cut only the
// portion already enclosed by the original pressure hull. The section table
// is sampled from its outward triangles at seven cross-ship positions. The
// 25 mm allowance keeps the external roof-to-fin joint intact.
import * as T from 'three';
import {trackRefit} from '../v2/collision-refit.js';
import roof from '../plan/crown-fin-roof.json' with {type:'json'};
const FLOOR=28.265,X=roof.x,L=X+roof.y.length-1,EPS=1e-7;
const key=tri=>tri.map(p=>p.slice(0,3).map(q=>Math.round(q*300)).join(',')).sort().join(';');
const clip=(p,dist)=>{const out=[];for(let j=0;j<p.length;j++){const a=p[j],b=p[(j+1)%p.length],A=dist(a),B=dist(b);if(A>=0)out.push(a);if((A>=0)!==(B>=0)){const t=A/(A-B);out.push(a.map((v,k)=>v+t*(b[k]-v)));}}return out;};
function area(p){if(p.length<3)return 0;const a=new T.Vector3(...p[0]),b=new T.Vector3(),c=new T.Vector3();let s=0;for(let j=1;j<p.length-1;j++)s+=b.fromArray(p[j]).sub(a).cross(c.fromArray(p[j+1]).sub(a)).length()/2;return s;}
export function cutFinTriangle(tri){
 const x=tri.map(p=>p[0]),y=tri.map(p=>p[1]),lo=Math.min(...x),hi=Math.max(...x);if(hi<X||lo>L||Math.max(...y)<FLOOR||Math.min(...y)>31.97)return null;
 // Cells follow actual native roof sections. Degenerate edge-on cells are skipped.
 let stripped=0;const out=[];const keep=p=>{for(let j=1;j+1<p.length;j++){const a=[p[0],p[j],p[j+1]];if(area(a)>EPS)out.push(a);}};
 if(lo<X)keep(clip(tri,p=>X-p[0]));if(hi>L)keep(clip(tri,p=>p[0]-L));
 for(let x0=Math.max(X,Math.floor(lo));x0<=Math.min(L-1,Math.floor(hi));x0++){
  const p=clip(clip(tri,q=>q[0]-x0),q=>x0+1-q[0]);if(area(p)<EPS)continue;
  const i=x0-X,up=q=>q[1]-(roof.y[i]+(roof.y[i+1]-roof.y[i])*(q[0]-x0)),mid=clip(clip(p,q=>q[1]-FLOOR),q=>-up(q));stripped+=area(mid);
  keep(clip(p,q=>FLOOR-q[1]));keep(clip(p,up));
 }
 return stripped>EPS?out:null;
}
const rangeName=r=>r?.name==='Swept_cat_tail';
export function cutCrownFin(baked,col){
 const seen=new Map(),report={renderSourceTriangles:0,retainedRenderTriangles:0,collisionSlots:0,retainedCollisionTriangles:0},scratch=new T.Vector3(),inv=new T.Matrix4();
 for(const band of baked.bands.values()){band.updateWorldMatrix(true,true);const objects=[...band.children];for(const o of objects){
  const g=o.geometry,rs=g?.userData.preparedRanges;if(!rs?.some(rangeName)||!g.attributes.position||o.isInstancedMesh)continue;
  const p=g.attributes.position,ix=g.index,total=(ix?.count??p.count)/3,attrs=Object.entries(g.attributes).filter(([n,a])=>n!=='position'&&a.itemSize<=4),removed=new Uint8Array(total),values=Object.fromEntries([['position',[]],...attrs.map(([n])=>[n,[]])]);let count=0;inv.copy(o.matrixWorld).invert();
  for(const r of rs.filter(rangeName))for(let f=r.start;f<r.start+r.count;f++){
   const tri=[0,1,2].map(j=>{const i=ix?ix.getX(3*f+j):3*f+j;return [...scratch.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(),...attrs.flatMap(([,a])=>Array.from({length:a.itemSize},(_,k)=>a.getComponent(i,k)))];});
   const kept=cutFinTriangle(tri);if(!kept)continue;seen.set(key(tri),tri.map(p=>p.slice(0,3)));removed[f]=1;count++;report.renderSourceTriangles++;
   for(const pts of kept){report.retainedRenderTriangles++;for(const q of pts){values.position.push(...scratch.fromArray(q).applyMatrix4(inv).toArray());let k=3;for(const[n,a]of attrs){values[n].push(...q.slice(k,k+a.itemSize));k+=a.itemSize;}}}
  }
  if(!count)continue;const sum=new Uint32Array(total+1),newIx=new (ix?.array.constructor??Uint32Array)((total-count)*3);let t=0;for(let f=0;f<total;f++){sum[f+1]=sum[f]+removed[f];if(!removed[f])for(let j=0;j<3;j++)newIx[t++]=ix?ix.getX(f*3+j):f*3+j;}
  const ng=new T.BufferGeometry();for(const [k,a]of Object.entries(g.attributes))ng.setAttribute(k,a);ng.setIndex(new T.BufferAttribute(newIx,1));ng.boundingBox=g.boundingBox;ng.boundingSphere=g.boundingSphere;ng.userData={...g.userData,preparedRanges:rs.map(r=>({...r,start:r.start-sum[r.start],count:r.count-(sum[r.start+r.count]-sum[r.start])})).filter(r=>r.count)};o.geometry=ng;
  if(values.position.length){const cg=new T.BufferGeometry();for(const[n,a]of Object.entries(values))cg.setAttribute(n,new T.Float32BufferAttribute(a,g.attributes[n].itemSize));cg.computeBoundingSphere();const cut=new T.Mesh(cg,o.material);cut.name='Retained external Crown fin';cut.matrixAutoUpdate=false;cut.matrix.copy(o.matrix);cut.userData.noCollide=true;o.parent.add(cut);}
 }}
 if(!col||!seen.size)return report;
 const near=new T.Box3(new T.Vector3(X-1,FLOOR-.02,-5.4),new T.Vector3(L+1,32.01,5.4)),survivors=new Map(),P=new T.Vector3();
 const source=[...seen.values()].map(v=>new T.Triangle(...v.map(p=>new T.Vector3(...p))));
 for(const b of col.bands.values()){const g=b.geometry,ix=g.index;if(!ix)continue;const lost=new Set();let fallback=null;
  const nodes=new Set();
  b.bvh.shapecast({intersectsBounds:trackRefit(nodes,box=>near.intersectsBox(box)),intersectsTriangle:(a,f)=>{
   const tri=[a.a.toArray(),a.b.toArray(),a.c.toArray()],id=key(tri);if(!seen.has(id)){
    // Prepared render and collision triangles may be tessellated differently.
    // Require all three vertices to sit on the source planes.
    if(!source.some(q=>[a.a,a.b,a.c].every(p=>q.closestPointToPoint(p,P).distanceToSquared(p)<.000025))){fallback??=f;return false;}
   }
   const kept=cutFinTriangle(tri);if(!kept){fallback??=f;return false;}lost.add(f);for(const t of kept)survivors.set(key(t),t);return false;
  }});
  if(!lost.size)continue;if(fallback==null){for(let j=0;j<ix.count/3;j++)if(!lost.has(j)){fallback=j;break;}}
  if(fallback==null)throw Error('No retained native collision triangle by Crown fin');
  const ids=ix.array.slice();for(const f of lost)ids.set(ix.array.subarray(fallback*3,fallback*3+3),f*3);const ng=new T.BufferGeometry();ng.setAttribute('position',g.attributes.position);ng.setIndex(new T.BufferAttribute(ids,1));ng.boundingBox=g.boundingBox;ng.boundingSphere=g.boundingSphere;b.geometry=ng;b.bvh.geometry=ng;b.bvh.refit(nodes);report.collisionSlots+=lost.size;
 }
 if(survivors.size)col.addInstances('Retained exterior fin collision',new Float32Array([...survivors.values()].flat(2)),[new T.Matrix4()]);report.retainedCollisionTriangles=survivors.size;return report;
}
