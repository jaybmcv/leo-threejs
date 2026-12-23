import * as T from 'three';
import {buildInTurns} from '../v2/yield-to-page.js';
import {trackRefit} from '../v2/collision-refit.js';
import edges from '../plan/hangar-pressure-edges.json' with {type:'json'};
// Each half-metre cross-section was measured with three outward solid rays
// on both faces of the ship. A gap in the pressure lining is never eligible.
const trim=new Set(['V2_guard_glass','V2_guard_cap']);
function at(d,x){const a=edges[d],u=(x+184)*2,i=Math.floor(u),v=u-i;if(!a||u<0||i>=a.length||a[i]==null||(v>.00001&&a[i+1]==null))return null;return a[i]+v*((a[i+1]??a[i])-a[i]);}
function railHeight(y){
 return Math.abs(y-.01)<.013||Math.abs(y-1.11)<.013||Math.abs(y-1.085)<.013||Math.abs(y-1.135)<.013;
}
function onEdge(d,p){
 const e=at(d,p.x);
 if(e==null)return false;
 const delta=Math.abs(p.z)-e;
 return delta>=-.57&&delta<=2.2;
}
// The same surveyed interval for visible and solid guards. Reject an
// out-of-range X before reading heights, without allocating three arrays
// and three map callbacks per triangle.
function candidate(a,b,c){
 const X=Math.min(a.x,b.x,c.x),xx=Math.max(a.x,b.x,c.x);
 if(X< -184||xx> -149)return false;
 const dx=xx-X,dz=Math.max(a.z,b.z,c.z)-Math.min(a.z,b.z,c.z);
 if(Math.min(dx,dz)>.083||Math.max(dx,dz)>4)return false;
 const Y=Math.min(a.y,b.y,c.y),yy=Math.max(a.y,b.y,c.y),d=1+Math.round((yy+39.7-.57)/4),fy=-39.7+(d-1)*4;
 if(yy-Y<.002&&Math.abs(yy-fy)<.10)return false; // keep deck supports
 if(!edges[d]||!railHeight(a.y-fy)||!railHeight(b.y-fy)||!railHeight(c.y-fy))return false;
 for(let u=X;u<xx;u+=.49)if(at(d,u)==null)return false;
 return onEdge(d,a)&&onEdge(d,b)&&onEdge(d,c);
}
function retire(g,faces){const ix=g.index,ng=new T.BufferGeometry();for(const [k,a] of Object.entries(g.attributes))ng.setAttribute(k,a);const a=ix.array.slice();for(const f of faces)a[f*3+1]=a[f*3+2]=a[f*3];ng.setIndex(new T.BufferAttribute(a,1));ng.boundingBox=g.boundingBox;ng.boundingSphere=g.boundingSphere;ng.userData={...g.userData};ng.groups=g.groups.slice();return ng;}
export function retireHangarRaster(ship,baked){
 return buildInTurns(hangarCuts(ship,baked));
}
export function* hangarCuts(ship,baked){
 const result={draw:0,solid:0,ground:0},a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),box=new T.Box3();
 for(const [k,band]of baked.bands){
  if(+k<3||+k>14)continue;
  for(const o of band.children){
   const g=o.geometry,rs=g?.userData.preparedRanges,ix=g?.index,p=g?.attributes.position;
   if(!rs||!ix||!p||o.isInstancedMesh)continue;
   const faces=[];
   for(const r of rs)if(trim.has(r.name))for(let f=r.start;f<r.start+r.count;f++){
    a.fromBufferAttribute(p,ix.getX(3*f));
    b.fromBufferAttribute(p,ix.getX(3*f+1));
    c.fromBufferAttribute(p,ix.getX(3*f+2));
    if(candidate(a,b,c))faces.push(f);
   }
   if(faces.length){o.geometry=retire(g,faces);result.draw+=faces.length;}
  }
  yield;
 }
 // Both sides edit only triangle indices. Do both casts and their
 // shared refit before giving control back to the boarding screen.
 for(const [scope,col]of [['solid',ship.v2PreparedColliders],['ground',ship.v2PreparedColliders?.v2Ground]])for(const [k,band]of col?.bands||[]){
  if(+k<3||+k>14||!band.geometry.index)continue;
  const faces=[],nodes=new Set();
  for(const s of [-1,1]){
   box.min.set(-184,-40+(+k)*4,s<0?-75:44);
   box.max.set(-149,-38.38+(+k)*4,s<0?-44:75);
   band.bvh.shapecast({
    intersectsBounds:trackRefit(nodes,q=>box.intersectsBox(q)),
    intersectsTriangle:(t,f)=>{if(candidate(t.a,t.b,t.c))faces.push(f);return false;}
   });
  }
  if(faces.length){
   band.geometry=band.bvh.geometry=retire(band.geometry,faces);
   band.bvh.refit(nodes);
   result[scope]+=faces.length;
  }
  yield;
 }
 return result;
}
