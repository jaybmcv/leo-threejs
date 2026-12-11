import {rowProblem} from './feature-batches.js';
import {positionsKept} from './shader-hooks.js';
// Also batch compatible room fixtures which were authored directly in a
// scene or deck group. Keep the existing named features as the first owner of
// each mesh. Budget new copies by geometry and material, never by camera pose.
export function addFixtureRoots(scene,original,{maxIndices=900000,maxRows=6500,direct=false,wide=false}={}){
 const reserved=new Set(),originalRoots=new Set(original),extras=new Set(),seen=new Set(),shapes=new Map(),picks=[];
 for(const root of original)root.traverse(o=>reserved.add(o));
 function consider(root){
  if(!(root.isGroup||direct&&root.isMesh&&/^Guide_(?:ceiling_C_ribs|door_and_window_casing|fitted_wall_frame)$/.test(root.name))||originalRoots.has(root)||root.isLOD||root.userData.renderOnly||/^(Walk_lift_|V2_phone_band_merges|Desktop finish submissions|V2_live_source_draws|V2_distant_architecture)/.test(root.name))return;
  root.traverse(o=>{if(seen.has(o)||reserved.has(o)||!o.isMesh||o.userData.bandMerged||o.userData.renderOnly||rowProblem(o,null,true)||!positionsKept(o.material)||o.material.alphaHash||o.material.alphaToCoverage)return;seen.add(o);
   // Leave unsupported parent visibility, LOD, layers, and group order alone.
   for(let q=o.parent;q&&q!==root.parent;q=q.parent)if(q.isLOD||q.isGroup&&q.renderOrder!==0||q.userData.renderOnly)return;
   const g=o.geometry,m=o.material,n=g.index?.count||g.attributes.position.count;if(n>18000||n<3)return;
   let mats=shapes.get(g);if(!mats)shapes.set(g,mats=new Map());let p=mats.get(m);if(!p){p={n,rows:[]};mats.set(m,p);picks.push(p);}p.rows.push([o,root]);});
 }
 for(const r of scene.children){if(/^Walk_band_/.test(r.name))for(const child of r.children)consider(child);else consider(r);}
 const selected=new WeakSet();let indices=0,rows=0;for(const group of picks.sort((a,b)=>b.rows.length/b.n-a.rows.length/a.n)){if(indices+group.n>maxIndices||rows+group.rows.length>maxRows)continue;
  indices+=group.n;rows+=group.rows.length;for(const [o,root] of group.rows){selected.add(o);extras.add(root);}}
 const large=new WeakSet();
 if(wide){
  const groups=new Map(),pick=(o,root)=>{
   if(!o.isMesh||selected.has(o)||reserved.has(o)||o.userData.renderOnly||o.userData.bandMerged||!positionsKept(o.material)||rowProblem(o,null,true,true))return;
   const g=o.geometry,m=o.material,idx=g.index,n=idx?.count??g.attributes.position.count;
   if(n%3||n<3||n>420000||m.alphaHash||o.userData.occlusionBox||m.isMeshPhysicalMaterial)return;
   let by=groups.get(m);if(!by)groups.set(m,by=new Map());let row=by.get(g);if(!row)by.set(g,row={n,parts:[]});row.parts.push([o,root]);
  };
  const scan=root=>{
   if(root.isLOD||root.userData.renderOnly||/^(Walk_lift_|V2_phone_band_merges|Desktop finish submissions|V2_live_source_draws|V2_distant_architecture)/.test(root.name))return;
   if(root.isMesh){pick(root,root);return;}
   if(!root.isGroup||root.renderOrder!==0)return;
   root.traverse(o=>{for(let q=o.parent;q&&q!==root.parent;q=q.parent)if(q.isLOD||q.isGroup&&q.renderOrder!==0||q.userData.renderOnly)return;pick(o,root);});
  };
  for(const p of scene.children){if(/^Walk_band_/.test(p.name))for(const r of p.children)scan(r);else scan(p);}
  const choices=[];for(const [m,shapes] of groups){const total=[...shapes.values()].reduce((n,r)=>n+r.parts.length,0);if(total<2)continue;
   for(const r of shapes.values())choices.push([Math.min(24,total)*r.parts.length/Math.sqrt(r.n),r]);}
  choices.sort((a,b)=>b[0]-a[0]);let cost=0,people=0;
  for(const [,r] of choices){if(cost+r.n>1800000||people+r.parts.length>6000)continue;cost+=r.n;people+=r.parts.length;for(const [o,root] of r.parts){large.add(o);extras.add(root);}}
 }
 return {roots:[...original,...extras],take:o=>reserved.has(o)||selected.has(o)||large.has(o),large,indices,rows};
}
