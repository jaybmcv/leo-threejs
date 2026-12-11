// Prepared GLTF meshes often index a small fitting out of a ship-wide POSITION
// accessor. Three's default box encloses that accessor. For visibility use only
// the indices of this draw, also before applying each instance transform.
import {Box3,Vector3,Matrix4} from 'three';
const cache=new WeakMap();
export function indexedDrawBox(g,group,force=false){
 const p=g.attributes.position,i=g.index;if(!p||!i&&!force||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||p.isFloat16BufferAttribute)return null;
 const start=Math.max(0,g.drawRange.start,group?.start??0),end=Math.min(i?.count??p.count,g.drawRange.start+g.drawRange.count,group?group.start+group.count:Infinity);
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<=start||end-start>160000||!force&&p.count<2*(end-start))return null;
 let rec=cache.get(g);if(!rec||rec.i!==i||rec.p!==p||rec.iv!==i?.version||rec.pv!==p.version){rec={p,i,pv:p.version,iv:i?.version,ranges:new Map()};cache.set(g,rec);}
 const key=start+'/'+end;if(rec.ranges.has(key))return rec.ranges.get(key);if(rec.ranges.size>=128||i&&!i.array||!(p.array instanceof Float32Array))return null;
 let x=Infinity,y=x,z=x,X=-x,Y=X,Z=X;const a=p.array,ix=i?.array;
 for(let j=start;j<end;j++){const n=ix?ix[j]:j;if(n>=p.count)return null;const k=n*3,u=a[k],v=a[k+1],w=a[k+2];x=Math.min(x,u);y=Math.min(y,v);z=Math.min(z,w);X=Math.max(X,u);Y=Math.max(Y,v);Z=Math.max(Z,w);}
 if(!Number.isFinite(x+y+z+X+Y+Z))return null;
 const box=new Box3(new Vector3(x,y,z),new Vector3(X,Y,Z));rec.ranges.set(key,box);return box;
}

// Used by the GPU room query as well. An instanced prop's enclosing box must
// track matrix updates even when the source vertices and indices stay fixed.
const instances=new WeakMap(),local=new Box3(),basis=new Matrix4();
export function tightMemberBounds(o,out){
 const g=o.geometry;
 if(!g||o.isBatchedMesh||o.isSkinnedMesh||o.morphTexture||Object.keys(g.morphAttributes||{}).length||Array.isArray(o.material)||g.drawRange.start!==0||g.drawRange.count!==Infinity)return false;
 const box=indexedDrawBox(g);if(!box)return false;
 if(!o.isInstancedMesh){out.copy(box).applyMatrix4(o.matrixWorld);return true;}
 const m=o.instanceMatrix,n=o.count;if(!m||!m.array||!Number.isInteger(n)||n<1||n>1024||n>m.count)return false;
 let r=instances.get(o);if(!r||r.m!==m||r.v!==m.version||r.n!==n||r.box!==box){
  const all=new Box3();for(let k=0;k<n;k++){o.getMatrixAt(k,basis);all.union(local.copy(box).applyMatrix4(basis));}
  instances.set(o,r={m,v:m.version,n,box,all});
 }
 out.copy(r.all).applyMatrix4(o.matrixWorld);return true;
}
