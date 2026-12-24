import * as T from 'three';
import {trackRefit} from '../v2/collision-refit.js';
// A vertical construction return from the lower envelope climbs through the
// captain's bridge lining. Its independent metal skin and glazing stay in place.
const inside=p=>Math.abs(p.x-186.38)<.012&&p.y>=36.295&&p.y<=45.306&&Math.abs(p.z)<30.31;
const key=(y,z)=>Math.floor(y*2)+':'+Math.floor(z*2);
export function removeBridgeReturns(baked,col){
 const grid=new Map(),point=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),coords=[],report={drawTriangles:0,collisionTriangles:0};
 for(const band of baked.bands.values())for(const o of band.children){const g=o.geometry,rs=g?.userData.preparedRanges;if(o.isInstancedMesh||!rs?.some(r=>r.finish==='V2_hull_room_entry_returns'))continue;
  const p=g.attributes.position,ix=g.index,total=(ix?.count??p.count)/3,lost=new Set();
  for(const r of rs){if(r.finish!=='V2_hull_room_entry_returns')continue;for(let f=r.start,end=f+r.count;f<end;f++){const pts=[a,b,c];for(let j=0;j<3;j++)pts[j].fromBufferAttribute(p,ix?ix.getX(f*3+j):f*3+j).applyMatrix4(o.matrixWorld);if(!pts.every(inside))continue;lost.add(f);
   const t=new T.Triangle(a.clone(),b.clone(),c.clone());coords.push(t);const loY=Math.floor(Math.min(a.y,b.y,c.y)*2),hiY=Math.floor(Math.max(a.y,b.y,c.y)*2),loZ=Math.floor(Math.min(a.z,b.z,c.z)*2),hiZ=Math.floor(Math.max(a.z,b.z,c.z)*2);
   for(let y=loY;y<=hiY;y++)for(let z=loZ;z<=hiZ;z++){const k=y+':'+z;(grid.get(k)||grid.set(k,[]).get(k)).push(t);}
  }}
  if(!lost.size)continue;const next=new (ix?.array.constructor??Uint32Array)((total-lost.size)*3),before=new Uint32Array(total+1);let n=0;for(let f=0;f<total;f++){before[f+1]=before[f]+Number(lost.has(f));if(!lost.has(f))for(let j=0;j<3;j++)next[n++]=ix?ix.getX(f*3+j):f*3+j;}
  const ng=new T.BufferGeometry();for(const [name,v]of Object.entries(g.attributes))ng.setAttribute(name,v);ng.setIndex(new T.BufferAttribute(next,1));ng.boundingBox=g.boundingBox;ng.boundingSphere=g.boundingSphere;ng.userData={...g.userData,preparedRanges:rs.map(r=>({...r,start:r.start-before[r.start],count:r.count-before[r.start+r.count]+before[r.start]})).filter(r=>r.count)};o.geometry=ng;report.drawTriangles+=lost.size;
 }
 if(!coords.length||!col)return report;
 const near=new T.Box3(new T.Vector3(186.365,36.29,-30.31),new T.Vector3(186.395,45.31,30.31));
 const on=p=>(grid.get(key(p.y,p.z))||[]).some(t=>t.closestPointToPoint(p,point).distanceToSquared(p)<.000004);
 for(const band of col.bands.values()){const g=band.geometry,ix=g.index;if(!ix)continue;const lost=new Set();
  const nodes=new Set();
  band.bvh.shapecast({intersectsBounds:trackRefit(nodes,box=>near.intersectsBox(box)),intersectsTriangle:(tri,f)=>{if([tri.a,tri.b,tri.c].every(inside)&&on(tri.getMidpoint(a))&&[tri.a,tri.b,tri.c].every(on))lost.add(f);return false;}});
  if(!lost.size)continue;let fallback=0;while(lost.has(fallback))fallback++;if(fallback>=ix.count/3)throw Error('No retained native bridge triangle');const ids=ix.array.slice();for(const f of lost)ids.set(ix.array.subarray(fallback*3,fallback*3+3),f*3);
  const ng=new T.BufferGeometry();ng.setAttribute('position',g.attributes.position);ng.setIndex(new T.BufferAttribute(ids,1));ng.boundingBox=g.boundingBox;ng.boundingSphere=g.boundingSphere;band.geometry=ng;band.bvh.geometry=ng;band.bvh.refit(nodes);report.collisionTriangles+=lost.size;
 }return report;
}
