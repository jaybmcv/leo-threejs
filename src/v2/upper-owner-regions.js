import {readRoomData} from './room-data-codec.js';
import {createOwnerHiding,ownerCell} from './owner-hiding.js';
// A missing, rejected or differently keyed supplement leaves the original
// desktop rendering path intact. Bounds only select a proof to ask; each
// individual part and supporting wall still has to pass owner-hiding's checks.
export function upperOwnerRegions(supplements,key,scene,nearby=[],load=null){
 const stats={regions:0,active:null,hidden:0,loaded:0,rejected:0};const regions=[],children=new WeakMap(),paths=new Map();
 const find=path=>{if(paths.has(path))return paths.get(path);let p=scene;
  for(const [name,ordinal] of JSON.parse(path)){let c=children.get(p);if(!c){children.set(p,c=new Map());for(const o of p.children){const key=o.name||'';let siblings=c.get(key);if(!siblings)c.set(key,siblings=[]);siblings.push(o);}}
   p=c.get(name)?.[ordinal];if(!p)break;
  }paths.set(path,p);return p;
 };
 for(const {name,data,additive=false} of supplements||[]){
  if(data?.blocks?.length!==1)continue;
  const hiding=createOwnerHiding(data,{key,scene,sharedAncestors:true});if(!hiding)continue;
  regions.push({name,bounds:data.blocks[0],hiding,additive,ready:false});
 }
 if(load)for(const r of nearby||[]){if(r?.key===key&&Array.isArray(r.bounds)&&r.bounds.length===6&&r.bounds.every(Number.isInteger)&&/^walk-room-proof\.[a-f0-9]{16}\.json$/.test(r.file))
  regions.push({name:r.name,bounds:r.bounds.slice(),additive:true,ready:false,file:r.file,hiding:null,pending:false});}
 if(!regions.length)return null;
 stats.regions=regions.length;
 return {stats,around(camera,draw){
  const m=camera.matrixWorld.elements,[x,y,z]=ownerCell({x:m[12],y:m[13],z:m[14]});stats.active=null;stats.hidden=0;
  let base=null,extra=null;
  for(const region of regions){const b=region.bounds;if(x<b[0]||x>b[3]||y<b[1]||y>b[4]||z<b[2]||z>b[5])continue;
   if(region.file&&!region.hiding){if(!region.pending&&(!region.retry||performance.now()>region.retry)){region.pending=true;load(region.file).then(d=>{
     d=readRoomData(d);const b=region.bounds;
     if(!d?.blocks?.length||d.blocks.length>64||d.blocks.some(q=>!Array.isArray(q)||q.length!==7||q.slice(0,6).some((n,i)=>!Number.isInteger(n)||(i<3?n<b[i]||n>q[i+3]:n>b[i]))))throw Error('Region extent mismatch');
     const h=createOwnerHiding(d,{key,scene,sharedAncestors:true});if(!h)throw Error('Region identity mismatch');region.hiding=h;region.used=performance.now();stats.loaded++;
     const held=regions.filter(v=>v.file&&v.hiding).sort((a,b)=>b.used-a.used);for(const old of held.slice(4)){old.hiding=null;old.ready=false;}
    }).catch(()=>{stats.rejected++;region.retry=performance.now()+30000;}).finally(()=>{region.pending=false;});}continue;}
   if(region.additive){if(!extra)extra=region;}else if(!base)base=region;if(base&&extra)break;
  }
  const apply=(r,next)=>{if(!r)return next();if(r.file)r.used=performance.now();if(!r.ready){r.hiding.resolve(find);r.ready=true;}stats.active=r.name;return r.hiding.around(camera,()=>{stats.hidden+=r.hiding.stats.hidden;return next();});};
  return apply(base,()=>apply(extra,draw));
 }};
}
