import * as T from 'three';
import {ownerPath,printNow} from './owner-hiding.js';
const meshHook=T.Object3D.prototype,materialHook=T.Material.prototype,unchanged=(p,r)=>p===r[0]&&p?.version===r[1];
const mark=p=>[p,p?.version];
const physical=m=>m?.visible&&!m.transparent&&!m.transmission&&!m.wireframe&&!m.polygonOffset&&!m.stencilWrite&&!m.clippingPlanes?.length&&m.opacity===1&&!m.displacementMap&&!m.alphaMap&&!m.alphaTest&&!m.alphaHash&&!m.alphaToCoverage&&m.colorWrite&&m.depthWrite&&m.depthTest&&(m.depthFunc===T.LessEqualDepth||m.depthFunc===T.LessDepth)&&(m.blending===T.NormalBlending||m.blending===T.NoBlending)&&m.onBeforeRender===materialHook.onBeforeRender&&(m.onBeforeCompile===materialHook.onBeforeCompile||m.onBeforeCompile.poseMatrices||m.onBeforeCompile.shipPlateOffsets&&m.onBeforeCompile.solidPlateWitness);
// These rectangles were cut out of unions of actual triangles in the walk.
// Only visible, unchanged mesh owners count. The ship index selects storage
// and never decides whether a wall blocks a ray.
export function bakedWallSurfaces(data,key,scene){
 if(!data||data.key!==key||!Array.isArray(data.conds)||!Array.isArray(data.rects))return null;
 const paths=new Map();scene.traverse(o=>{if(o.isMesh){const p=ownerPath(o,scene);paths.set(p,paths.has(p)?null:o);}});
 const owners=data.conds.map(([path,print])=>{
  const o=paths.get(path);if(!o||o.isInstancedMesh||o.isBatchedMesh||o.isSkinnedMesh||o.userData.bandMerged||o.userData.sources||o.onBeforeRender!==meshHook.onBeforeRender||o.onAfterRender!==meshHook.onAfterRender||printNow(o)!==print)return null;
  const g=o.geometry,mats=[o.material].flat();if(Object.keys(g.morphAttributes).length||!mats.every(physical))return null;
  const a=[];for(let q=o;q;q=q.parent)a.push(q);if(a.at(-1)!==scene)return null;
  return {o,g,a,mats:mats.map(m=>[m,m.side,m.onBeforeCompile]),m:o.material,world:o.matrixWorld.clone(),i:mark(g.index),p:mark(g.attributes.position),t:mark(g.attributes.shipPart),n:mark(g.attributes.normal),first:g.drawRange.start,count:g.drawRange.count,groups:g.groups.map(q=>[q.start,q.count,q.materialIndex])};
 });
 const walls=[];
 for(const r of data.rects){if(!Array.isArray(r)||r.length!==8||!r.every(Number.isFinite)||!owners[r[0]]||![0,1,2].includes(r[1])||![-1,0,1].includes(r[3])||r[5]<=r[4]||r[7]<=r[6])continue;
  const [owner,n,d,sign,l,h,b,t]=r,u=(n+1)%3,v=(n+2)%3;walls.push({owner,n,d,sign,side:sign,u,v,l,h,b,t,area:(h-l)*(t-b)});
 }
 let grid='',list=[],previous='',answer=null,version=0;const seen=new Int32Array(owners.length),yes=new Uint8Array(owners.length);let frame=0;
 function valid(id,camera){if(seen[id]===frame)return yes[id];seen[id]=frame;const s=owners[id],{o,g}=s;
  const ok=o.geometry===g&&o.material===s.m&&o.matrixWorld.equals(s.world)&&camera.layers.test(o.layers)&&o.onBeforeRender===meshHook.onBeforeRender&&o.onAfterRender===meshHook.onAfterRender&&!o.userData.bandMerged&&!o.userData.sources&&Object.keys(g.morphAttributes).length===0&&unchanged(g.index,s.i)&&unchanged(g.attributes.position,s.p)&&unchanged(g.attributes.shipPart,s.t)&&unchanged(g.attributes.normal,s.n)&&s.first===g.drawRange.start&&s.count===g.drawRange.count&&s.groups.length===g.groups.length&&s.groups.every((v,i)=>g.groups[i].start===v[0]&&g.groups[i].count===v[1]&&g.groups[i].materialIndex===v[2])&&s.mats.every(([m,side,hook],i)=>(Array.isArray(o.material)?o.material[i]:o.material)===m&&m.side===side&&m.onBeforeCompile===hook&&physical(m))&&s.a.every((q,i)=>q.visible&&(i===s.a.length-1?q===scene:q.parent===s.a[i+1]));return yes[id]=ok?1:0;
 }
 return {begin(camera,e){
  frame++;const key=e.map(v=>Math.floor(v/5)).join('/');if(key!==grid){grid=key;const rank=[];
   for(const w of walls){const {n,d,sign,u,v,l,h,b,t}=w;if(sign&&sign*(e[n]-d)<-5)continue;const a=Math.abs(e[n]-d),x=Math.max(0,l-e[u],e[u]-h),y=Math.max(0,b-e[v],e[v]-t),ds=a*a+x*x+y*y;if(ds>180*180)continue;rank.push([Math.min(20000,w.area)*(a+1)/(4+ds)**1.5,w]);}
   rank.sort((a,b)=>b[0]-a[0]);list=rank.slice(0,1800).map(x=>x[1]);previous='';
  }
  const picked=[],signature=[];for(let i=0;i<list.length;i++)if(valid(list[i].owner,camera)){picked.push(list[i]);signature.push(i);if(picked.length===650)break;}
  const sig=grid+'#'+signature.join('.');if(sig!==previous){previous=sig;const out=new Float64Array(picked.length*7);for(const [i,r] of picked.entries())out.set([r.n,r.d,r.sign,r.l,r.h,r.b,r.t],i*7);
   answer={version:++version,packed:out,rows:picked};}return answer;
 }};
}
