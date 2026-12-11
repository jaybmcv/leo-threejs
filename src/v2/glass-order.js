import * as T from 'three';
import {glassMaterial,glassRecordOK} from './glass-packets.js';
import {indexedDrawBox} from './indexed-draw-box.js';
// Two transparent draws commute only when no screen sample can see both.
// An eye-plane crossing, unknown render callback or depth-writing pane is a barrier.
export function projectBounds(b,m,padX,padY){
 if(!b||b.isEmpty()||!m.elements.every(Number.isFinite))return null;
 let l=Infinity,h=-Infinity,B=Infinity,t=-Infinity;const e=m.elements;
 for(let i=0;i<8;i++){const x=i&1?b.max.x:b.min.x,y=i&2?b.max.y:b.min.y,z=i&4?b.max.z:b.min.z,
 w=e[3]*x+e[7]*y+e[11]*z+e[15];if(w<=.05)return null;
 const u=(e[0]*x+e[4]*y+e[8]*z+e[12])/w,v=(e[1]*x+e[5]*y+e[9]*z+e[13])/w;
 if(!Number.isFinite(u+v))return null;l=Math.min(l,u);h=Math.max(h,u);B=Math.min(B,v);t=Math.max(t,v);}
 return [l-padX,h+padX,B-padY,t+padY];
}
export function orderGlass(rows){
 const n=rows.length,edges=Array.from({length:n},()=>[]),indeg=new Uint16Array(n),done=new Uint8Array(n),order=[],freq=new Map();
 for(let j=0;j<n;j++){const r=rows[j],p=r.rect;freq.set(r.key,(freq.get(r.key)||0)+1);for(let i=0;i<j;i++){const q=rows[i].rect;if(p[0]<=q[1]&&q[0]<=p[1]&&p[2]<=q[3]&&q[2]<=p[3]){edges[i].push(j);indeg[j]++;}}}
 let last=null;for(let i=0;i<n;i++){let pick=-1,best=-1;for(let k=0;k<n;k++){if(indeg[k]||done[k])continue;const r=rows[k],v=r.key===last?2:freq.get(r.key)>1?1:0;if(v>best){best=v;pick=k;}if(v===2)break;}
  const r=rows[pick];order.push(r.ref);last=r.key;freq.set(last,freq.get(last)-1);done[pick]=1;for(const x of edges[pick])indeg[x]--;}
 return order;
}
export function sortGlazing(renderer,scene,camera,records,active){
 const list=renderer.renderLists.get(scene,0),prior=list.sort,proj=new T.Matrix4(),mat=new T.Matrix4(),viewport=new T.Vector4(),cache=new WeakMap();const O=T.Object3D.prototype;
 list.sort=function(){prior.apply(this,arguments);if(!active()||!camera.isPerspectiveCamera||scene.overrideMaterial||renderer.clippingPlanes?.length)return;
  renderer.getCurrentViewport(viewport);if(viewport.z<1||viewport.w<1)return;const padX=.0001+4/viewport.z,padY=.0001+4/viewport.w;
  proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);let rows=[],start=0;const arr=this.transparent;
  function flush(){if(rows.length>2){const sorted=orderGlass(rows);for(let j=0;j<sorted.length;j++)arr[start+j]=sorted[j];}rows=[];}
  for(let k=0;k<arr.length;k++){const ref=arr[k],o=ref.object,g=ref.geometry,m=ref.material,r=records.get(o);
   if(rows.length&&(ref.groupOrder!==rows[0].ref.groupOrder||ref.renderOrder!==rows[0].ref.renderOrder||rows.length>=80))flush();
   if(!r||!glassMaterial(m)||!glassRecordOK(g,r)||o.onBeforeRender!==O.onBeforeRender||o.onAfterRender!==O.onAfterRender){flush();continue;}
   let b=indexedDrawBox(g,ref.group,true);if(!b){let rec=cache.get(r);if(!rec){const p=g.attributes.position;if(!p?.array){flush();continue;}cache.set(r,rec=new T.Box3().setFromBufferAttribute(p));}b=rec;}
   mat.multiplyMatrices(proj,o.matrixWorld);const rect=projectBounds(b,mat,padX,padY);if(!rect){flush();continue;}
   if(!rows.length)start=k;rows.push({ref,key:m.type+'/'+m.customProgramCacheKey()+'/'+m.side+'/'+(o.receiveShadow?1:0),rect});
  }flush();
 };
}
