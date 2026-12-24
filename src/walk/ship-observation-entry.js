import * as T from 'three';
import {trackRefit} from '../v2/collision-refit.js';
import {placeServiceCollisions} from './ship-fixture-service.js';
import entry from '../plan/public-observation-entry.json' with {type:'json'};
const window=new T.Box3(new T.Vector3(169.943,26.296,-9.005),new T.Vector3(170.057,28.302,9.005));
// The low inner glazing returns end at the 4 m lounge door. Beyond the first
// 7 m on each side the genuine glazed room enclosure and its artwork stay.
function measured(t){const ps=[t.a,t.b,t.c],ys=ps.map(p=>p.y),zs=ps.map(p=>Math.abs(p.z)),s=Math.sign(t.a.z);
 return ps.every(p=>p.x>169.943&&p.x<170.057&&Math.sign(p.z)===s&&p.y>=26.296&&p.y<=28.302)&&
 Math.max(...ys)-Math.min(...ys)<.26&&Math.abs(Math.min(...zs)-2)<.012;}
export function observationClipFaces(col,onBand){let total=0;
 for(const b of col?.bands.values()||[]){if(b.geometry.boundingBox&&!b.geometry.boundingBox.intersectsBox(window))continue;const edits=[],left=[],nodes=new Set();
 b.bvh.shapecast({intersectsBounds:trackRefit(nodes,q=>q.intersectsBox(window)),intersectsTriangle:(t,id)=>{if(!measured(t))return false;edits.push(id*3);
  const pts=[t.a,t.b,t.c],sign=Math.sign(t.a.z),poly=[];for(let j=0;j<3;j++){const a=pts[j],b=pts[(j+1)%3],ina=sign*a.z>=9,inb=sign*b.z>=9;if(ina)poly.push(a);if(ina!==inb)poly.push(a.clone().lerp(b,(sign*9-a.z)/(b.z-a.z)));}
  for(let j=1;j+1<poly.length;j++)for(const q of [poly[0],poly[j],poly[j+1]])left.push(q.x,q.y,q.z);return false;}});
 if(edits.length)onBand(b,edits,left,nodes);total+=edits.length;}return total;
}
// Cut the native visual triangles using the same physical limits. Keeping
// the remainder of their original draw preserves every unrelated glass bay.
export function installObservationEntry(roots,col,retireCollision){
 const cache=new Map(),seen=new Set();let draws=0;
 for(const root of roots)root.traverse(o=>{if(seen.has(o)||!o.isMesh||o.isInstancedMesh)return;seen.add(o);
  if(!o.geometry?.userData?.preparedRanges?.some(r=>r.name==='V2_glass_wall'&&(r.owner?.room||r.patchOwner||(typeof r.owner==='string'?r.owner:'')).split('|')[0]==='observation-lounge'))return;
  const m=o.material;if(!m||Array.isArray(m))return;if(!cache.has(m)){const clone=m.clone(),old=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();
   clone.onBeforeCompile=(s,renderer)=>{old(s,renderer);s.vertexShader='varying highp vec3 publicEntryWorld;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\npublicEntryWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying highp vec3 publicEntryWorld;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(abs(publicEntryWorld.x-170.)<.057 && publicEntryWorld.y>=26.296 && publicEntryWorld.y<28.30 && abs(publicEntryWorld.z)<9.0)discard;');};
   clone.customProgramCacheKey=()=>key+'/public-observation-lounge-entrance';cache.set(m,clone);}
  o.material=cache.get(m);draws++;});
 const retire=(band,edits,left,nodes)=>retireCollision(band,edits,nodes);
 const physical=observationClipFaces(col,retire),ground=observationClipFaces(col?.v2Ground,retire);
 if(physical&&entry.positions?.length)placeServiceCollisions(col,'curtain',new Float32Array(entry.positions),[new T.Matrix4()],entry,'public-overlook-');
 return {draws,physical,ground,retainedFaces:(entry.positions?.length||0)/9};
}
