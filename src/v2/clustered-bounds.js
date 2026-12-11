import {Box3,Vector3} from 'three';
import {indexedDrawBox} from './indexed-draw-box.js';
// One hardware query may draw several boxes. A chair beside each wall must not
// turn the empty air between them into a solid bounding box. Partition boxes
// by their centres, retaining their entire extents in each partition.
export function clusteredBounds(boxes,limit=16){
 if(boxes.length<2)return null;
 const center=b=>b.min.clone().add(b.max).multiplyScalar(.5);
 const items=boxes.map(b=>({c:center(b),b})),size=new Vector3();
 function node(a){const box=new Box3(),centres=new Box3();for(const {b,c} of a){box.union(b);centres.expandByPoint(c);}centres.getSize(size);const k=size.x>size.y?(size.x>size.z?'x':'z'):(size.y>size.z?'y':'z');return {a,box,k,score:a.length>1?size[k]*Math.sqrt(a.length):0};}
 const parts=[node(items)];while(parts.length<limit){let j=0;for(let i=1;i<parts.length;i++)if(parts[i].score>parts[j].score)j=i;
  const p=parts[j];if(!(p.score>1))break;p.a.sort((a,b)=>a.c[p.k]-b.c[p.k]);const m=p.a.length>>1;parts.splice(j,1,node(p.a.slice(0,m)),node(p.a.slice(m)));}
 return parts.length>1?parts.map(p=>p.box):null;
}
export function clusterGroups(scene,known,roots,broad=false){
 const reserved=new Set(roots.flatMap(r=>r.isObject3D?[r]:r.parts)),groups=new Map();
 for(const p of scene.children){
  if(!broad&&!/^Walk_band_|^V2_atrium_facade$|^V2_phone_band_merges$|^Ship garden \/|^P6_/.test(p.name))continue;
  p.traverse(o=>{
   if(!o.isMesh||o.isBatchedMesh||o.isSkinnedMesh||o.userData.bandMerged||known.has(o)||!broad&&!o.frustumCulled||o.userData.renderOnly||o.children.length||!o.geometry?.attributes.position)return;
   for(let a=o;a&&a!==scene;a=a.parent)if(reserved.has(a)||broad&&(a.userData.mergedSources||a.userData.keepLive||a.isLOD))return;
   if(broad&&(o.isInstancedMesh||o.isLine||o.userData.occlusionBox||o.geometry.morphAttributes.position))return;
   const g=o.geometry,box=indexedDrawBox(g)||g.boundingBox;if(!box||box.isEmpty())return;
   const c=box.getCenter(new Vector3()).applyMatrix4(o.matrixWorld);
   const key=[p.id,Math.floor(c.x/8),Math.floor(c.y/4),Math.floor(c.z/8)].join('/');
   let group=groups.get(key);if(!group)groups.set(key,group={name:'Desktop fixtures '+key,parts:[]});group.parts.push(o);
  });
 }
 return [...groups.values()];
}
