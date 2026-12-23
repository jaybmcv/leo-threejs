import * as T from 'three';
import edges from '../plan/hangar-pressure-edges.json' with {type:'json'};
// Each half-metre cross-section was measured with three outward solid rays
// on both faces of the ship. A gap in the pressure lining is never eligible.
const trim=new Set(['V2_guard_glass','V2_guard_cap']);
function at(d,x){const a=edges[d],u=(x+184)*2,i=Math.floor(u),v=u-i;if(!a||u<0||i>=a.length||a[i]==null||(v>.00001&&a[i+1]==null))return null;return a[i]+v*((a[i+1]??a[i])-a[i]);}
function candidate(vs){const x=vs.map(p=>p.x),y=vs.map(p=>p.y),z=vs.map(p=>p.z),X=Math.min(...x),xx=Math.max(...x),Y=Math.min(...y),yy=Math.max(...y),Z=Math.min(...z),zz=Math.max(...z);if(X< -184||xx> -149||Math.min(xx-X,zz-Z)>.083||Math.max(xx-X,zz-Z)>4)return false;
 const d=1+Math.round((yy+39.7-.57)/4),fy=-39.7+(d-1)*4;if(yy-Y<.002&&Math.abs(yy-fy)<.10)return false; // original deck-level support is kept.
 if(!edges[d]||vs.some(v=>![.01,1.11,1.085,1.135].some(h=>Math.abs(v.y-fy-h)<.013)))return false;
 for(let u=X;u<xx;u+=.49)if(at(d,u)==null)return false;
 return vs.every(p=>{const e=at(d,p.x),delta=Math.abs(p.z)-e;return e!=null&&delta>=-.57&&delta<=2.2;});}
function retire(g,faces){const ix=g.index,ng=new T.BufferGeometry();for(const [k,a] of Object.entries(g.attributes))ng.setAttribute(k,a);const a=ix.array.slice();for(const f of faces)a[f*3+1]=a[f*3+2]=a[f*3];ng.setIndex(new T.BufferAttribute(a,1));ng.boundingBox=g.boundingBox;ng.boundingSphere=g.boundingSphere;ng.userData={...g.userData};ng.groups=g.groups.slice();return ng;}
export function retireHangarRaster(ship,baked){const result={draw:0,solid:0,ground:0},vs=[new T.Vector3(),new T.Vector3(),new T.Vector3()],box=new T.Box3();
 for(const [k,band]of baked.bands){if(+k<3||+k>14)continue;for(const o of band.children){const g=o.geometry,rs=g?.userData.preparedRanges,ix=g?.index,p=g?.attributes.position;if(!rs||!ix||!p||o.isInstancedMesh)continue;const faces=[];for(const r of rs)if(trim.has(r.name))for(let f=r.start;f<r.start+r.count;f++){for(let i=0;i<3;i++)vs[i].fromBufferAttribute(p,ix.getX(3*f+i));if(candidate(vs))faces.push(f);}if(faces.length){o.geometry=retire(g,faces);result.draw+=faces.length;}}}
 // Both sides edit only triangle indices. Accumulate both casts' paths
 // before refitting the changed leaves and ancestors once per band.
 for(const [scope,col]of [['solid',ship.v2PreparedColliders],['ground',ship.v2PreparedColliders?.v2Ground]])for(const [k,b]of col?.bands||[]){if(+k<3||+k>14||!b.geometry.index)continue;
  const faces=[],nodes=new Set();
  for(const s of [-1,1]){box.min.set(-184,-40+(+k)*4,s<0?-75:44);box.max.set(-149,-38.38+(+k)*4,s<0?-44:75);
   b.bvh.shapecast({intersectsBounds:(q,leaf,score,depth,id)=>{
    if(!box.intersectsBox(q))return false;
    nodes.add(id);return true;
   },intersectsTriangle:(t,f)=>{if(candidate([t.a,t.b,t.c]))faces.push(f);return false;}});}
 if(faces.length){b.geometry=b.bvh.geometry=retire(b.geometry,faces);b.bvh.refit(nodes);result[scope]+=faces.length;}}
 return result;
}
