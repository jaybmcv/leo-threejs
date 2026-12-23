import * as T from 'three';
import {trackRefit} from '../v2/collision-refit.js';
// The four old amber tubes crossed a level hall. Move only their inboard cap
// rings to the surveyed edges of the floor. Keep the shelves of wing steps and
// their actual fall protection outside that line.
export function shortenWingAmber(ship,baked){
 const edits=new Map(),refits=new Set(),near=(a,b,e)=>Math.abs(a-b)<e,res={renderFaces:0,solidFaces:0};
 function cut(g,j,scope){const p=g.attributes.position,ix=g.index,ids=[0,1,2].map(n=>ix?ix.getX(3*j+n):3*j+n),pts=ids.map(i=>[p.getX(i),p.getY(i),p.getZ(i)]),X=[-176.8,-171.2].find(x=>pts.every(v=>near(v[0],x,.043)));
 if(!X||!pts.every(v=>near(v[1],-6.6,.044))||![-1,1].some(s=>pts.every(v=>near(v[2],s*4,.012)||near(v[2],s*60,.012))))return false;
 const cap=X===-176.8?54.8:58.8;let any=false;for(let n=0;n<3;n++)if(near(Math.abs(pts[n][2]),4,.012)){
 let a=edits.get(p.array);if(!a){a={p,m:new Map()};edits.set(p.array,a);}a.m.set(ids[n],Math.sign(pts[n][2])*cap);any=true;
 }if(any)res[scope]++;return any;}
 for(const [k,band]of baked.bands){if(+k!==8)continue;for(const m of band.children){const g=m.geometry;if(!g||m.isInstancedMesh)continue;for(const r of g.userData.preparedRanges||[])if(r.name==='Wing_gallery_handrail')for(let f=r.start;f<r.start+r.count;f++)cut(g,f,'renderFaces');}}
 // A moved cap can also belong to faces that did not match cut().
 // Every leaf sharing that vertex intersects its original position,
 // strictly inside this box. Keep all those paths before moving it.
 const box=new T.Box3(new T.Vector3(-176.86,-6.655,-60.03),new T.Vector3(-171.14,-6.545,60.03));
 for(const c of [ship.v2PreparedColliders,ship.v2PreparedColliders?.v2Ground])for(const [k,b]of c?.bands||[]){
  if(+k!==8)continue;
  const nodes=new Set(),before=res.solidFaces;
  b.bvh.shapecast({
   intersectsBounds:trackRefit(nodes,v=>v.intersectsBox(box)),
   intersectsTriangle:(_,f)=>{cut(b.geometry,f,'solidFaces');return false;}
  });
  if(res.solidFaces>before)refits.add({b,nodes});
 }
 for(const {p,m}of edits.values()){for(const [id,z]of m)p.setZ(id,z);p.needsUpdate=true;}
 for(const {b,nodes}of refits)b.bvh.refit(nodes);
 return res;
}
