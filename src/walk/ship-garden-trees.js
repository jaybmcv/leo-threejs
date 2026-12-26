import * as T from 'three';
import {treeBuilder} from './ship-woody-plants.js';
import {plantBorders,crownInk,lightTrees} from './atrium-borders.js';
import {BLOOMS} from './foliage.js';
import {seed} from './arrival-botany.js';

const V=(x,y,z)=>new T.Vector3(x,y,z);
const pines=[[112.5,24,2.6],[120,12.8,3.1],[135,13,2.8],[112,32,2.3],[151,24,3.2],[135.2,24.8,1.7],[145.5,25,1.9]];
function replace(o,m){o.geometry=m.geometry;o.material=m.material;}
// The enclosing garden builder owns the page turns. Keep the planting
// seed and insertion order intact across complete trees and finished groups.
export function* growDesktopTrees({all,skies,scene,centreTrees,floorY,layout,plant,cell,isolatedIndex,report,inRoom,gardenRooms}){
 const woods=new Map(),leafSites=new Map(),stems=new Map(),ground=new Set(),r=seed(779);
 const add=(x,y,z,h,spread,opts,area)=>{
  const key=[Math.floor(x/35),Math.floor(z/35),Math.floor(y/4),area].join('/');let b=woods.get(key);
  if(!b){b=treeBuilder(Math.floor(x*121+z*77+y*53),area==='Atrium');woods.set(key,b);}
  b.tree(V(x,y,z),h,spread,opts);
 };
 for(const t of centreTrees){
  add(t.x,floorY,t.z,t.h,t.spread,{low:!t.hero},'Atrium');
  yield;
 }
 let hasReflection=false;
 let scanned=0;
 for(const o of all){
  if(++scanned%1024===0)yield;
  if(!o.isMesh)continue;
  if(/^P4_p6_reflection_tree_(branch|crown)$/.test(o.name)||o.name==='P4_p6_tree_trunk'){
   // Collision trees have already been built. Keep instance banks and bounds for
   // room visibility and picking; suppress only this visual geometry.
   const src=o.geometry,g=new T.BufferGeometry();for(const [k,a] of Object.entries(src.attributes))g.setAttribute(k,a);g.setIndex(src.index);g.boundingBox=src.boundingBox;g.boundingSphere=src.boundingSphere;g.setDrawRange(0,0);o.geometry=g;
   if(o.name.startsWith('P4_p6_reflection_tree'))hasReflection=true;
  }
  if(o.name==='Blossom_tree_canopy'){
   const trunk=o.parent.children.find(q=>q.name==='Blossom_tree_trunk');if(!trunk)continue;
   const local=o.parent.isGroup&&o.parent.parent?.isLOD,base=local?V(0,0,0):V(141,25.01,32),b=treeBuilder(local?524+Math.round(o.parent.parent.position.z):1597);
   // Component tests can reparent the two meshes. The baked main mesh's
   // vertices still use the original commons frame in that case.
   b.tree(base,5,3.2,{pink:true,twist:1.08});const [wood,pink]=b.finish('Training cherry');
   replace(trunk,wood);replace(o,pink);report.cherries=(report.cherries||0)+1;
   if(local){const lod=o.parent.parent,far=lod.levels[1].object;far.clear();const low=treeBuilder(171);low.tree(V(0,0,0),5,3.2,{pink:true,low:true,twist:1.08});far.add(...low.finish('Distant cherry'));}
  }
  if(o.name==='Zen_rocks_moss_and_pines'){
   const g=o.geometry,old=g.index,c=g.attributes.color,p=g.attributes.position,n=old?.count??p.count,ix=isolatedIndex(o);
   for(let i=0;i<n;i+=3){const id=old?old.getX(i):i,x=p.getX(id),z=p.getZ(id),y=p.getY(id);
    if(y<24.49||!pines.some(([u,v,h])=>Math.abs(x-u)<1.9&&Math.abs(z-v)<1.45&&y<24.31+h+.5))continue;
    const inTree=c.getY(id)>c.getX(id)*1.4&&c.getY(id)>c.getZ(id)*1.55||Math.abs(c.getX(id)-.1356)<.02&&Math.abs(c.getY(id)-.0802)<.018;
    if(inTree)ix[i+1]=ix[i+2]=ix[i];
   }
   const b=treeBuilder(417);for(const [x,z,h] of pines)b.tree(V(x,24.3,z),h,h*.43,{pine:true,low:true});o.parent.add(...b.finish('Zen / sculpted pine'));report.zenPines=pines.length;
  }
  // Collect complete tree sites across material and band splits. A single
  // prepared source can span several ranges and both neighborhood beds.
  const g=o.geometry,rs=g?.userData.preparedRanges;if(!rs||!rs.some(q=>/^(?:Stylized_tree_(?:trunk|canopy)|Layered_garden_foliage)$/.test(q.name)))continue;
  o.updateWorldMatrix(true,false);const world=o.matrixWorld,p=g.attributes.position,c=g.attributes.color,idx=g.index,vec=V(0,0,0);let ix;
  for(const q of rs){if(!/^(?:Stylized_tree_(?:trunk|canopy)|Layered_garden_foliage)$/.test(q.name))continue;
   const j=q.start*3,read=k=>vec.fromBufferAttribute(p,idx?idx.getX(k):k).applyMatrix4(world);read(j);
   if(!gardenRooms.some(room=>inRoom(vec.x,vec.z,room)))continue;
   const isWood=q.name.endsWith('trunk'),isLeaf=q.name.endsWith('canopy'),map=isWood?stems:leafSites;
   let site=map.get(q.source);
   for(let i=j;i<(q.start+q.count)*3;i+=3){
    const vi=idx?idx.getX(i):i;if(isLeaf&&c&&c.getX(vi)>c.getY(vi)*1.1)continue;
    ix??=isolatedIndex(o);ix[i+1]=ix[i+2]=ix[i];read(i);
    if(isWood||isLeaf){if(!site){map.set(q.source,site=new T.Box3());}for(let k=0;k<3;k++)site.expandByPoint(read(i+k));}
    else if(i%168===0){const gx=Math.round(vec.x/.48),gz=Math.round(vec.z/.48),key=gx+','+gz;if(ground.has(key))continue;ground.add(key);
     const a=cell(vec.x,25.01,vec.z,'Neighborhood underplanting');a.b.bush(vec.x-a.x,25.01-a.y,vec.z-a.z,.39+.45*r(),[0,2,4,5,0,3][Math.floor(r()*6)],5);}
   }
   if(isLeaf)report.replacedCommonsCrownFaces=(report.replacedCommonsCrownFaces||0)+q.count;
  }
 }
 yield;
 const sites=[...stems.values()].filter(b=>!b.isEmpty()),used=new Set();
 for(const box of leafSites.values()){if(box.isEmpty())continue;const p=box.getCenter(V(0,0,0)),near=sites.filter(s=>Math.hypot(s.getCenter(V(0,0,0)).x-p.x,s.getCenter(V(0,0,0)).z-p.z)<2.5);
  const stem=near.sort((a,b)=>a.min.y-b.min.y)[0];const base=stem?stem.getCenter(V(0,0,0)):p.clone();if(used.has(Math.round(base.x)+','+Math.round(base.z)))continue;used.add(Math.round(base.x)+','+Math.round(base.z));
  base.y=stem?.min.y??25.01;add(base.x,base.y,base.z,Math.min(6.8,Math.max(4.2,box.max.y-base.y)),2.67,{},'Neighborhood');
  yield;
 }
 if(hasReflection){add(44,floorY+.625,-26.8,7.05,5.15,{twist:-.7},'Lake island');report.reflectionTree=1;}
 const groups=[];for(const [key,b] of woods){
  yield;
  const group=new T.Group();group.name='Ship garden / '+key.split('/').at(-1)+' trees';group.userData.noCollide=true;group.add(...b.finish(group.name));scene.add(group);groups.push({root:group,box:new T.Box3().setFromObject(group),neighborhood:key.endsWith("Neighborhood")});}
 report.branchingAtriumTrees=centreTrees.length;report.branchingNeighborhoodTrees=used.size;report.treeGroups=woods.size;return groups;
}

// addPlantingBeds uses the folded petal from foliage.flower. Use that
// paint and its two edge interpolants, rounded like the phone's byte bank.
const packed=(r,g,b)=>Math.round(255*r)<<16|Math.round(255*g)<<8|Math.round(255*b);
function petals(){
 const ink=new Set(),add=c=>ink.add(packed(c.r,c.g,c.b));
 add(new T.Color(0xf2c94c));
 for(const tone of BLOOMS){
  const base=new T.Color(tone),tip=new T.Color(base.clone().lerp(new T.Color(1,1,1),.45).getHex());
  for(const t of [0,.4,.8,1])add(base.clone().lerp(tip,t));
 }
 return ink;
}

// The phone packing reorders both the triangles and their vertices. Match the
// planting sites instead of contiguous index runs. A leaf and a copper trim
// can be neighbours in the same draw. Never remove a triangle between them.
function* replaceAvenueFaces(o,trees,beds,floorY,isolatedIndex){
 const g=o.geometry,p=g.attributes.position,c=g.attributes.color,ix=g.index.array;
 const n=Math.min(ix.length,g.drawRange.count),retire=new Uint8Array(p.count);
 // A column of the boulevard contains only a few trees and their planters.
 const byX=new Map(),heads=petals();
 function add(a,b,kind,slot){
  for(let x=Math.floor(a/6);x<=Math.floor(b/6);x++){
   if(!byX.has(x))byX.set(x,{trees:[],beds:[]});
   byX.get(x)[kind].push(slot);
  }
 }
 for(const t of trees)add(t.x-t.r,t.x+t.r,'trees',t);
 for(const b of beds){
  const [x,y,z]=b.at,[w,h,d]=b.size,rx=w*.5+.5;
  add(x-rx,x+rx,'beds',{x,top:y+h*.5,z,rx,rz:d*.5+.53});
 }
 for(let j=0;j<p.count;j++){
  if((j&32767)===0)yield;
  const y=p.getY(j),h=y-floorY;if(h<-.03)continue;
  const red=c.getX(j),green=c.getY(j),blue=c.getZ(j);
  const leaf=green>red*1.18&&green>blue*1.30;
  const wood=red>.148&&red<.219&&green>.060&&green<.106&&blue>.026&&blue<.049;
  const meadow=Math.abs(red-.5457)+Math.abs(green-.3278)+Math.abs(blue-.162)<.015;
  const flower=h<1.52&&red>.54&&green>.21&&heads.has(packed(red,green,blue));
  if(!leaf&&!wood&&!meadow&&!flower)continue;
  const x=p.getX(j),col=byX.get(Math.floor(x/6));if(!col)continue;
  const z=p.getZ(j);
  if(leaf||wood||meadow)for(const t of col.trees){
   const d=(x-t.x)**2+(z-t.z)**2;
   if(d>t.r*t.r||y>t.hi+.65)continue;
   if(leaf ? y>=t.lo-.38 : h>=(t.hero ? .2 : 1.93)||t.meadow&&d<.09){
    retire[j]=1;break;
   }
  }
  if(!retire[j]&&h<1.8&&(leaf||flower))for(const b of col.beds){
   // Only the five-petal heads and their gold centres occupy this
   // narrow band above a trough. Keep the stone, soil and brass trim.
   const above=y-b.top;
   if(Math.abs(x-b.x)<b.rx&&Math.abs(z-b.z)<b.rz&&
     (leaf&&above>-.17||flower&&above>.68&&above<1.04)){retire[j]=1;break;}
  }
 }
 const dst=isolatedIndex(o);
 let kept=0;
 for(let i=0;i<n;i+=3){
  if((i&131071)===0)yield;
  const a=ix[i],b=ix[i+1],c=ix[i+2];
  if(retire[a]&&retire[b]&&retire[c])continue;
  dst[kept++]=a;dst[kept++]=b;dst[kept++]=c;
 }
 o.geometry.setDrawRange(0,kept);
 return (n-kept)/3;
}

// Two draws for the tree line and a third for the low planting. Use the
// reduced forks and the half-size drawn leaves, including in the foreground.
export function* growPhoneTrees({all,facade,root,plan,night,floorY,centreTrees,isolatedIndex}){
 const garden=facade.getObjectByName('P6_atrium_gardens'),g=garden?.geometry;
 if(!garden?.isMesh||garden.isInstancedMesh||!g?.attributes.color||!g.index||g.groups.length||g.drawRange.start)return;
 const beds=plan.filter(p=>p.part==='garden_planter'),leaves=crownInk(night,true);
 if(!leaves||!beds.length)return;
 const planting=new T.Group(),clumps=plantBorders(planting,beds,night,facade,floorY,true);
 if(!clumps)return;
 const faces=yield* replaceAvenueFaces(garden,centreTrees,beds,floorY,isolatedIndex);
 if(!faces)return;
 root.add(...planting.children);
 yield;
 const b=treeBuilder(307,true),island=all.some(o=>o.name==='P4_p6_reflection_tree_crown');
 for(const t of centreTrees){
  b.tree(V(t.x,floorY,t.z),t.h,t.spread,{low:true});
  yield;
 }
 if(island)b.tree(V(44,floorY+.625,-26.8),7.05,5.15,{twist:-.7});
 const group=new T.Group();group.name='Ship garden / Atrium trees';group.userData.noCollide=true;
 group.add(...b.finish(group.name,leaves));root.add(group);
 lightTrees(root,night,leaves);
 // A zero-length instanced draw still submits once per visible run.
 // Gate just these draws, without changing any shared P4 stock or the
 // bounds, instance transforms and geometry used by collision and picking.
 const retired=new T.MeshBasicMaterial({name:'Atrium / replaced tree stock',visible:false});
 for(const o of all)o.material=retired;
 return {trees:centreTrees.length+Number(island),faces,clumps};
}
