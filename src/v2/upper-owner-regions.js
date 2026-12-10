import {createOwnerHiding,ownerCell} from './owner-hiding.js';
// A missing, rejected or differently keyed supplement leaves the original
// desktop rendering path intact. Bounds only select a proof to ask; each
// individual part and supporting wall still has to pass owner-hiding's checks.
export function upperOwnerRegions(supplements,key,scene){
 const stats={regions:0,active:null,hidden:0};const regions=[],children=new WeakMap(),paths=new Map();
 const find=path=>{if(paths.has(path))return paths.get(path);let p=scene;
  for(const [name,ordinal] of JSON.parse(path)){let c=children.get(p);if(!c){children.set(p,c=new Map());for(const o of p.children){const key=o.name||'';let siblings=c.get(key);if(!siblings)c.set(key,siblings=[]);siblings.push(o);}}
   p=c.get(name)?.[ordinal];if(!p)break;
  }paths.set(path,p);return p;
 };
 for(const {name,data} of supplements||[]){
  if(data?.blocks?.length!==1)continue;
  const hiding=createOwnerHiding(data,{key,scene});if(!hiding)continue;
  hiding.resolve(find);regions.push({name,bounds:data.blocks[0],hiding});
 }
 if(!regions.length)return null;
 stats.regions=regions.length;
 return {stats,around(camera,draw){
  const m=camera.matrixWorld.elements,[x,y,z]=ownerCell({x:m[12],y:m[13],z:m[14]});stats.active=null;stats.hidden=0;
  for(const {name,bounds:b,hiding} of regions)if(x>=b[0]&&x<=b[3]&&y>=b[1]&&y<=b[4]&&z>=b[2]&&z<=b[5]){stats.active=name;return hiding.around(camera,()=>{stats.hidden=hiding.stats.hidden;return draw();});}
  return draw();
 }};
}
