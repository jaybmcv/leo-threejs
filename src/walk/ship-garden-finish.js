import {dressMeadowFlowers} from './ship-meadow-flowers.js';
import {dressClub} from './ship-club-fittings.js';
import {fitGreenRoomArt} from './ship-green-room-refit.js';
import {fitRecordingGarden} from './ship-recording-garden.js';
import * as T from 'three';
import {botany,seed} from './arrival-botany.js';
import {gardenSkyMaterial,growAtriumTree} from './arrival-garden-sky.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ATRIUM_SIGNATURE_TREES,ATRIUM_GARDEN_POCKETS,ATRIUM_BOULEVARD_TREES} from '../plan/atrium-v2.js';

import {growDesktopTrees} from './ship-garden-trees.js';
import {installGardenBorders} from './ship-garden-borders.js';
import {replaceGardenStones} from './ship-garden-stones.js';
import {inCascade} from './ship-cascade-outcrop.js';
import {replaceLakeLilies} from './ship-lake-lilies.js';
import {dressFloweringBeds} from './ship-flowering-beds.js';
import {ATRIUM_WATERFALL} from '../plan/atrium-v2.js';
import {animateGardenWater} from './ship-garden-water.js';
import {phase6Programme} from '../v2/phase6-programme.js';

const TAU=2*Math.PI;
const species={
 P4_plant_foliage:'pot',P4_recovery_planting:'bed',P4_crop_greens:'crop',P4_p6_reflection_planting:'waterPlant',P4_p6_reflection_understory:'waterPlant',
 Conservatory_broadleaf:'broadleaf',Conservatory_fern:'fern',Conservatory_ground:'ground',Conservatory_cream:'bloom',Conservatory_coral:'bloom',Conservatory_gallery:'fern',Cabin_v2_fit_Residential_window_plant:'cabin',Keel_club_palm_fronds:'palm',
};
const solar=/^(?:V2_distant_)?P6_sky_(ceiling|tip)$/;
const rangeKinds={Leaf_cluster:'hydro',Crown_plant:'crown'};
const temp=new T.Vector3(),center=new T.Vector3(),size=new T.Vector3(),box=new T.Box3();
function boundsOf(g){if(!g.boundingBox)g.computeBoundingBox();return g.boundingBox;}
function vertex(g,i,out){return out.fromBufferAttribute(g.attributes.position,g.index?g.index.getX(i):i);}
function rangeBox(g,start,end){
 box.makeEmpty();
 for(let i=start;i<end;i++)box.expandByPoint(vertex(g,i,temp));
 return box;
}
// Preserve every prepared triangle ordinal and shared vertex pool. Isolate
// only this draw's index before retiring the old coloured canopy faces.
const isolated=new WeakSet();
function isolatedIndex(o){
 if(isolated.has(o.geometry))return o.geometry.index.array;
 const old=o.geometry,g=new T.BufferGeometry();g.name=old.name;
 for(const [key,attr] of Object.entries(old.attributes))g.setAttribute(key,attr);
 if(old.index)g.setIndex(old.index.clone());else g.setIndex(Array.from({length:old.attributes.position.count},(_,i)=>i));
 for(const group of old.groups)g.addGroup(group.start,group.count,group.materialIndex);
 g.drawRange={...old.drawRange};g.userData={...old.userData};g.boundingBox=old.boundingBox;g.boundingSphere=old.boundingSphere;o.geometry=g;isolated.add(g);return g.index.array;
}

// One specimen per native instance template. The transform, owner runs, room
// culling, cabin identity and trunk colliders stay with the original draw.
function specimen(plant,kind,index,width){
 const g=new T.Group(),b=plant(g,kind,index);
 if(kind==='palm'){
  // The unopened central spear and overlapping petiole bases bridge the
  // cutout gutters at the axis, so the crown actually meets its woody stem.
  for(let j=0;j<6;j++){const a=j*TAU/6;b.frond(4,0,-.10,0,a,.14+j*.025,.61+(j%3)*.14,.14,.05,4,.83);}
  for(let j=0;j<19;j++){const a=j*2.39996+(b.r()-.5)*.26,t=(j+.6)/19;
   b.frond(1,0,-.09,0,a,.62+2.20*Math.sin(t*1.48),1.40-2.68*t,.42+.52*Math.sin(t*2.15),.28+.34*t,6,.90+.12*(1-t),(b.r()-.5)*.58);}
 }else if(['broadleaf','fern','bloom','ground'].includes(kind)){
  b.bush(0,0,0,1,kind==='fern'?0:kind==='broadleaf'?3:kind==='bloom'?5:2,kind==='bloom'?16:13);b.bush(0,.01,0,.48,kind==='broadleaf'?2:0,8);
 }else if(kind==='crop'){
  const columns=width<.5?1:7,rows=width<.5?1:2;
  for(let k=0;k<columns*rows;k++)b.bush((k%columns-(columns-1)*.5)*.20,0,rows===1?0:(k<columns?-.16:.16),.32,[8,10,11][index%3],5);
 }else if(kind==='waterPlant'){
  b.bush(0,0,0,.7,10,7);b.bush(0,0,0,.45,0,5);
 }else if(kind==='bed'){
  for(let k=0;k<7;k++)b.bush((k-3)*.28,0,(k%2-.5)*.34,.52+b.r()*.31,[0,2,5,4][k%4],7);
 }else{
  b.bush(0,0,0,1,kind==='cabin'?4:[3,2,4][index%3],12);
  b.bush(0,.018,0,.48,kind==='cabin'?2:0,8);
 }
 const mesh=b.finish();mesh.geometry.computeVertexNormals();return mesh;
}
function fitGeometry(g,to){
 const a=boundsOf(g),origin=a.getCenter(new T.Vector3()),extent=a.getSize(new T.Vector3());
 to.getCenter(center);to.getSize(size);
 g.translate(-origin.x,-origin.y,-origin.z).scale(size.x/extent.x,size.y/extent.y,size.z/extent.z).translate(center.x,center.y,center.z);
 g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function palmBark(){
 const cv=document.createElement('canvas');cv.width=192;cv.height=768;
 const c=cv.getContext('2d'),r=seed(4917),w=cv.width,h=cv.height;
 const wash=c.createLinearGradient(0,0,0,h);wash.addColorStop(0,'#737e48');wash.addColorStop(.14,'#9a9860');wash.addColorStop(.23,'#a59770');wash.addColorStop(1,'#837354');
 c.fillStyle=wash;c.fillRect(0,0,w,h);
 for(let i=0;i<12000;i++){const x=r()*w,y=r()*h;c.fillStyle=r()>.44?'rgba(52,43,31,.11)':'rgba(215,199,148,.22)';c.fillRect(x,y,.7+r()*1.8,1+r()*9);}
 // Closed collars trace the shed leaf bases, with fine, broken fibre above.
 for(let y=17;y<h;y+=17+r()*16){const phase=r()*TAU,amp=1.3+r()*2;
  for(let x=0;x<w;x++){const z=y+amp*Math.sin(x/w*TAU+phase)+.65*Math.sin(x/w*TAU*3+phase);
   c.fillStyle='rgba(65,52,35,.53)';c.fillRect(x,z,1,1.6);c.fillStyle='rgba(226,209,158,.60)';c.fillRect(x,z+2,1,1.2);}
 }
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=T.RepeatWrapping;
 return new T.MeshStandardMaterial({name:'Keel / ringed palm bark',map:t,color:0xfff3d8,roughness:.91});
}
const slotProfile=[[6,1.7],[4,1.28],[3,.77]];
const keelLeaf=[0x3f8a3c,0x2f6b33].map(k=>new T.Color(k));
function fringe(b,v){
 const [n,drop]=slotProfile[v],span=v===2?1.65:3.12;
 for(let j=0;j<n;j++){const x=-1.55+span*(j+.5)/n;
  b.bush(x,.28,-.27,.36+(j%3)*.08,j%3===1?0:2,4,-Math.PI/2,2.7);
  b.trail(x,.27,-.43,drop*(.57+.42*b.r()),-Math.PI/2,2);}
}
// Read the already merged, indexed desktop geometry by its prepared source
// ranges. Positions remain correct when a room or a garden template is moved.
// Detail for fixed distant silhouettes is drawn in small spatial cells.
export function installShipGardenFinish(scene,layout,haze){
 const prior=scene.userData.shipGardenFinish;if(prior)return prior;
 const plant=botany(),lists=new Map(),cells=[],terraces=[],treeRanges=new Set(),handled=new Map(),skyGeometry=new Set();
 const report={instances:{},areas:{},plantingByHeight:{},skyPanels:0,preservedBlossomCrowns:0,cells:0,detailTriangles:0,nearCells:0};
 const bump=(obj,k,n=1)=>{obj[k]=(obj[k]??0)+n;};
 const inventory=(y,k)=>{
  const first=layout.decks[0].y,deck=y<first-.65?'Keel':Math.min(layout.decks.length,Math.max(1,Math.floor((y-first+.2)/4)+1));
  bump(report.plantingByHeight[deck]??={},k);
 };
 const all=[];scene.traverse(o=>all.push(o));
 const d20=layout.decks[19],xx=d20.atrium.outline.map(p=>p[0]);
 const sky=gardenSkyMaterial(4.5*(Math.max(...xx)-Math.min(...xx))/28,4.5,true);sky.side=T.DoubleSide;
 const skies=[...all];haze?.traverse(o=>skies.push(o));
 for(const o of skies)if(solar.test(o.name)&&o.isMesh)skyGeometry.add(o.geometry);
 for(const o of skies)if(o.isMesh&&(solar.test(o.name)||skyGeometry.has(o.geometry)&&/^V2_(phone_)?distant/.test(o.parent?.name??''))){
  o.material=sky;report.skyPanels++;}
 report.greenRoom=fitGreenRoomArt(scene);const waterTick=animateGardenWater(skies,report);const fishClock={value:0};fitRecordingGarden(skies,report,isolatedIndex,fishClock);
 const cell=(x,y,z,area)=>{
  const cx=Math.floor(x/32),cy=Math.floor((y+42)/4),cz=Math.floor(z/32),key=[cx,cy,cz,area].join('/');
  let a=lists.get(key);
  if(!a){const g=new T.Group();g.position.set(cx*32,cy*4-42,cz*32);const b=plant(g,'Ship / '+area,Math.round(x*73+y*39+z*53)>>>0);
   lists.set(key,a={g,b,area,x:g.position.x,y:g.position.y,z:g.position.z});}
  bump(report.areas,area);inventory(y,area);return a;
 };
 const arrival=layout.rooms.find(q=>q.id==='d02-arrival-1');
 const inArrival=(p)=>{
  const r=arrival;if(!r)return false;
  return Math.abs(p.x-r.center[0])<26.3&&Math.abs(p.z-r.center[2])<17.3&&p.y>r.y-.2&&p.y<r.y+7.6;
 };
 const crop=(p,s,k)=>{const a=cell(p.x,p.y,p.z,'Hydroponic racks');
  a.b.bush(p.x-a.x,p.y-s.y*.47-a.y,p.z-a.z,Math.max(.19,s.y*1.26),k,5);};
 const centreTrees=[],matrix=new T.Matrix4(),floorY=layout.decks[5].y;
 for(const o of all.filter(q=>q.name==='P4_p6_tree_trunk'&&q.isInstancedMesh)){
  o.updateWorldMatrix(true,false);const base=boundsOf(o.geometry).getCenter(new T.Vector3());
  for(let i=0;i<o.count;i++){o.getMatrixAt(i,matrix);const p=base.clone().applyMatrix4(matrix).applyMatrix4(o.matrixWorld),sig=ATRIUM_SIGNATURE_TREES.find(t=>Math.hypot(t.x-p.x,t.z-p.z)<.12);
   const grove=ATRIUM_BOULEVARD_TREES.find(t=>Math.hypot(t.x-p.x,t.z-p.z)<.12)||ATRIUM_GARDEN_POCKETS.find(t=>Math.abs(t.z-1.1-p.z)<.12&&(Math.abs(t.x-p.x)<.12||Math.abs(t.x-3.5-p.x)<.12));
   const h=sig?.height??grove?.canopyHeight??4.4;centreTrees.push({x:p.x,z:p.z,h,spread:sig?sig.spread*.91:2.10,hero:!!sig,r:sig?sig.spread+2.2:3.25,lo:floorY+h-(sig?5.7:3.0),hi:floorY+h+1.25});}
 }
 // The two park additions in atrium-lobby-park.js are part of the garden mesh.
 // They have no P4 trunk instance. Carry them through the same tree replacement.
 const meadowTrees=centreTrees.length?[{x:-37.5,z:-30.5,h:4},{x:-62.5,z:-31,h:3.8}]:[];
 for(const t of meadowTrees)centreTrees.push({...t,meadow:true,spread:1.85,r:2.94,lo:floorY+1.49,hi:floorY+t.h+1.3});
 report.meadowTrees=meadowTrees.length;
 const gardenRooms=layout.rooms.filter(q=>/^commons-[2-9]$/.test(q.id));
 const inRoom=(x,z,r)=>{if(!r.polygon)return false;let on=false;
  for(let k=0,j=r.polygon.length-1;k<r.polygon.length;j=k++){const a=r.polygon[k],b=r.polygon[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])on=!on;}return on;};
 const treeCells=growDesktopTrees({all,skies,scene,centreTrees,floorY,layout,plant,cell,isolatedIndex,report,inRoom,gardenRooms});
 treeCells.push(...installGardenBorders({scene,all,plant,gardenRooms,inRoom,isolatedIndex,report}));
 dressClub(all,isolatedIndex,cell,report);
 // Take the planted-bed positions from the same programme that produced the
 // mixed garden mesh. Keep paving, stone trim, lilies and flowering details.
 const beds=centreTrees.length?phase6Programme(layout,{atriumOnly:true}).beds.filter(b=>b.at[1]-floorY>=.5):[];
 for(const b of beds){const [x,y,z]=b.at,[w,h,d]=b.size,base=y-h*.49,a=cell(x,base,z,'Atrium underplanting'),N=Math.max(3,Math.ceil(w*2.9));
  for(let j=0;j<N;j++){const ox=(j+.5)/N-.5,oz=Math.sin(j*2.4)*d*.25; a.b.bush(x-a.x+ox*w*.85,base-a.y+.06,z-a.z+oz,.48+.33*a.b.r(),[0,2,3,5,4,0][j%6],6);}}
 const v=new T.Vector3(),oldGarden=new Map();let cascadePlanted=false;
 const originals=new Set(skies.filter(o=>o.name==='P6_atrium_gardens').map(o=>o.geometry));
 for(const o of skies)if(o.isMesh&&(o.name==='P6_atrium_gardens'||originals.has(o.geometry))&&!oldGarden.has(o)){
  oldGarden.set(o,true);const g=o.geometry,c=g.attributes.color,n=g.index?.count??g.attributes.position.count;if(!c)continue;let ix,retired=0;
  o.updateWorldMatrix(true,false);
  for(let i=0;i<n;i+=3){const j=g.index?g.index.getX(i):i,red=c.getX(j),green=c.getY(j),blue=c.getZ(j),isLeaf=green>red*1.27&&green>blue*1.47&&green>.048;
   // The original impact rings and spray here are opaque white discs and
   // icosahedra. Retire just these swatches inside the six waterfall tiers.
   if(red>.84&&green>.925&&blue>.925){
    vertex(g,i,v).applyMatrix4(o.matrixWorld);
    if(v.y>=floorY-.3&&v.y<floorY+7.15&&inCascade(v.x,v.z)){
     ix??=isolatedIndex(o);ix[i+1]=ix[i+2]=ix[i];retired++;continue;
    }
   }
   // Signature wood uses oak brown. Color plus horizontal and height limits
   // keep the stones, furniture, boardwalk, and original tree-bed borders.
   const groveWood=red>green*1.60&&green>blue*1.45&&red<.34&&green<.15,meadowWood=Math.abs(red-.5457)+Math.abs(green-.3278)+Math.abs(blue-.162)<.015;
   const isWood=groveWood||meadowWood;if(!isLeaf&&!isWood&&!(green>red*1.18&&green>blue*1.3))continue;
   vertex(g,i,v).applyMatrix4(o.matrixWorld);const yy=v.y-floorY;
   let cut=yy>.28&&centreTrees.some(t=>Math.abs(v.x-t.x)<t.r&&Math.abs(v.z-t.z)<t.r&&(v.x-t.x)**2+(v.z-t.z)**2<t.r*t.r&&v.y<=t.hi+.65&&((isLeaf&&v.y>=t.lo-.38)||(isWood&&yy>(t.hero?.24:2.0))));
   if(isWood&&yy>=-.02&&yy<2.58&&meadowTrees.some(t=>Math.hypot(v.x-t.x,v.z-t.z)<.28))cut=true;
   if(!cut&&isLeaf&&yy>.32&&yy<7.95&&inCascade(v.x,v.z))cut=true;
   // Include the faceted clumps that overhang each end. Cutting at the
   // planter rim used to leave half a green polyhedron in the new foliage.
   if(!cut&&yy>.16&&yy<1.8&&green>red*1.18&&green>blue*1.3)
    cut=beds.some(b=>Math.abs(v.x-b.at[0])<b.size[0]*.5+.63&&Math.abs(v.z-b.at[2])<b.size[2]*.5+.53);
   if(cut){ix??=isolatedIndex(o);ix[i+1]=ix[i+2]=ix[i];retired++;}
  }
  report.atriumStoneInstances=(report.atriumStoneInstances||0)+replaceGardenStones(o,isolatedIndex,floorY);
  report.waterlilyPads=(report.waterlilyPads||0)+replaceLakeLilies(o,floorY,isolatedIndex);
  report.meadowBlossoms=(report.meadowBlossoms||0)+dressMeadowFlowers(o,isolatedIndex,floorY);
  report.floweryUnderstory=(report.floweryUnderstory||0)+dressFloweringBeds(o,plant,floorY,isolatedIndex);
  const face=o.children.find(c=>c.name==='Atrium cascade / exposed limestone');
  if(face&&!cascadePlanted){
   cascadePlanted=true;face.updateWorldMatrix(true,false);
   const ray=new T.Raycaster(),a=ATRIUM_WATERFALL,up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0);
   for(const [lx,lz,scale] of [[-3.32,.21,.46],[-2.96,.41,.32],[3.25,.16,.36],[2.72,-.78,.44],[-2.04,-1.28,.30],[-1.85,-1.52,.29],[1.58,-1.49,.32],[-.64,-2.72,.36],[1.27,-2.38,.26],[3.57,-1.14,.27]]){
    const loc=new T.Vector3(lx,floorY+9,lz).applyAxisAngle(up,a.yaw);loc.x+=a.x;loc.z+=a.z;ray.set(loc,down);
    const hit=ray.intersectObject(face,false)[0];if(!hit)continue;const{x,y,z}=hit.point,b=cell(x,y,z,'Cascade ferns');b.b.bush(x-b.x,y-b.y-.035,z-b.z,scale,0,8);
    report.cascadeFerns=(report.cascadeFerns||0)+1;
   }
  }
  // This facade draw has no prepared ranges. Compact its private index so the retired triangles never reach the GPU.
  if(o.geometry!==g&&!g.userData.preparedRanges?.length){const a=o.geometry.index.array;let write=0;for(let i=0;i<a.length;i+=3)if(a[i]!==a[i+1]&&a[i]!==a[i+2]){a[write++]=a[i];a[write++]=a[i+1];a[write++]=a[i+2];}o.geometry.setIndex(new T.BufferAttribute(a.subarray(0,write),1));}
  if(retired){report.replacedAtriumCrownFaces=(report.replacedAtriumCrownFaces||0)+retired;report.retiredGardenPasses=(report.retiredGardenPasses||0)+1;}
 }
 // Replace the baked facade leaf silhouettes at their actual draw owners in
 // both distance passes. Each source retains its original transform bank and
 // trough body, with the low angular leaf faces removed from its draw.
 const terraceTemplate=new Map();
 for(const o of skies)if(o.isInstancedMesh&&/^P6_hanging_garden_[012]$/.test(o.name)){
  const v=Number(o.name.at(-1)),far=!all.includes(o),key=v+'-'+far;
  let built=terraceTemplate.get(key);if(!built){
   const trough=new T.BoxGeometry(3.6,.26,.28,4,1,1).translate(0,.15,-.19);
   const c=[],tint=new T.Color(0xe3d5bb);
   for(let j=0;j<trough.attributes.position.count;j++)c.push(tint.r,tint.g,tint.b);
   trough.setAttribute('color',new T.Float32BufferAttribute(c,3));
   const b=plant(new T.Group(),'Atrium / planted terrace',931+v),n=far?3:6-v,span=v===2?1.8:3.28;
   for(let j=0;j<n;j++){
    const x=-1.62+span*(j+.5)/n,dir=-Math.PI/2;
    b.frond(j%3===1?0:3,x,.27,-.22,dir+.58*Math.sin(j*2.4),.39,.30+.12*(j%2),.62,.17,2,.98);
    b.frond(7,x,.30,-.37,dir+.38*Math.cos(j*2),.19,-(.73+.52*Math.cos(j*2.3)**2)*(1-v*.18),.60,.02,2,.95);
    if(!far)b.frond(j%3===1?5:2,x+.24,.27,-.23,dir-.47,.30,.40,.48,.1,2,.95);
   }
   const leaves=b.finish();leaves.geometry.computeVertexNormals();
   const combined=mergeGeometries([trough,leaves.geometry],true);trough.dispose();leaves.geometry.dispose();
   combined.computeBoundingBox();combined.computeBoundingSphere();built={combined,foliage:leaves.material};terraceTemplate.set(key,built);
  }
  o.geometry=built.combined;o.material=[o.material,built.foliage];o.computeBoundingBox();o.computeBoundingSphere();
  bump(report.instances,far?'distantTerraceReplacements':'terraceReplacements',o.count);
 }
 for(const o of all){
  if(!o.isMesh)continue;
  if(solar.test(o.name)||o.userData.desktopCrop)continue;
  if(o.name==='Blossom_tree_canopy')continue;
  if(o.name==='Zen_rocks_moss_and_pines')report.zenStones=replaceGardenStones(o,isolatedIndex);
  if(o.name==='Keel_club_palm_trunk'&&o.isInstancedMesh){o.material=palmBark();continue;}
  const kind=species[o.name],g=o.geometry;if(!g?.attributes.position)continue;
  if(kind&&o.isInstancedMesh){

   const key=kind+'/'+g.uuid;
   let m=handled.get(key);if(!m){
    m=specimen(plant,kind,handled.size+811,boundsOf(g).getSize(size).x);
    // Palm crown origins meet the ends of their trunks. Preserve those origins
    // while expanding into the same horizontal span as the original fronds.
    if(kind==='palm'){const span=boundsOf(g).getSize(new T.Vector3());m.geometry.scale(span.x/5,1,span.z/5);m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();}
    else fitGeometry(m.geometry,boundsOf(g));handled.set(key,m);
   }
   const instance=new T.Matrix4(),localBounds=boundsOf(m.geometry).getCenter(new T.Vector3());o.updateWorldMatrix(true,false);
   const trunk=kind==='palm'&&o.parent?.getObjectByName('Keel_club_palm_trunk'),stem=new T.Matrix4();
   for(let i=0;i<o.count;i++){o.getMatrixAt(i,instance);
    if(trunk){trunk.getMatrixAt(i,stem);temp.set(0,.991,0).applyMatrix4(stem);instance.setPosition(temp);o.setMatrixAt(i,instance);}
    inventory(temp.copy(localBounds).applyMatrix4(instance).applyMatrix4(o.matrixWorld).y,kind);}
   if(trunk)o.instanceMatrix.needsUpdate=true;
   o.geometry=m.geometry;o.material=m.material;o.computeBoundingSphere();o.computeBoundingBox();bump(report.instances,kind,o.count);continue;
  }
  // Corn ears, squash fruit, stalks and tassels are native feature meshes.
  // Keep those and attach distinct, veined companion leaves at their stems.
  if(/^Chinampa_(?:corn(?:_beans)?|squash_(?:green|orange))$/.test(o.name)&&o.isInstancedMesh){
   const m=new T.Matrix4(),maize=o.name.startsWith('Chinampa_corn');o.updateWorldMatrix(true,false);
   for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);temp.setFromMatrixPosition(m);
    const a=cell(temp.x,temp.y,temp.z,'Chinampa'),x=temp.x-a.x,y=temp.y-a.y,z=temp.z-a.z,s=m.getMaxScaleOnAxis(),angle=i*2.4;
    if(maize){for(let j=0;j<4;j++)a.b.frond(4,x,y+(.24+j*.23)*s,z,angle+j*2.6,.37*s,.47*s,.12*s,.09*s,3,.96);}
    else a.b.bush(x,y+.075*s,z,.29*s,2,5);}
   continue;
  }
  if(o.name==='Keel_club_finish'){
   // Keel Club's bush() paints the entire shrub one of two exclusive leaf
   // colours, then interleaves five separately coloured flowers. The court
   // lines, lamps, water and brass containers never enter these ranges.
   const c=g.attributes.color,n=g.index?.count??g.attributes.position.count;
   o.updateWorldMatrix(true,false);let start=-1,ix;
   for(let i=0;i<=n;i+=3){const j=i<n?(g.index?g.index.getX(i):i):0;
    const shrub=i<n&&c&&keelLeaf.some(k=>Math.abs(c.getX(j)-k.r)+Math.abs(c.getY(j)-k.g)+Math.abs(c.getZ(j)-k.b)<.0003);
    if(shrub&&start<0)start=i;
    if(!shrub&&start>=0){const first=start;rangeBox(g,start,i).applyMatrix4(o.matrixWorld);start=-1;box.getCenter(center);box.getSize(size);
     if(size.x>.16&&size.z>.16&&size.x<3&&size.z<3){
      ix??=isolatedIndex(o);for(let j=first;j<i;j+=3)ix[j+1]=ix[j+2]=ix[j];
      const a=cell(center.x,center.y,center.z,'Keel Club borders'),r=Math.min(size.x,size.z)*.50;
      for(let k=0;k<6;k++){const f=k*2.4;a.b.bush(center.x-a.x+Math.cos(f)*r*.62,center.y-a.y,center.z-a.z+Math.sin(f)*r*.62,
       r*.91,[0,5,3][k%3],5,f,3.6);}
     }}
   }
   continue;
  }
  if(/^P6_hanging_garden_[012]$/.test(o.name)&&o.isInstancedMesh&&o.parent?.name!=='Walk_haze'&&!treeRanges.has(o.name)){
   treeRanges.add(o.name);const v=Number(o.name.at(-1)),source=plant(new T.Group(),'Terrace / fern and ivy '+v,834+v);fringe(source,v);
   const part=source.finish(),m=new T.Matrix4(),world=new T.Matrix4(),ctr=new T.Vector3();
   const list=[];o.updateWorldMatrix(true,false);
   for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);world.multiplyMatrices(o.matrixWorld,m);ctr.setFromMatrixPosition(world);
    list.push({at:ctr.clone(),matrix:world.clone()});inventory(ctr.y,'Atrium terraces');}
   const inst=new T.InstancedMesh(part.geometry,part.material,list.length);inst.name='Ship / terrace ferns';
   inst.instanceMatrix.setUsage(T.DynamicDrawUsage);inst.frustumCulled=false;inst.count=0;inst.userData.noCollide=true;scene.add(inst);
   terraces.push({inst,list});report.detailTriangles+=part.geometry.index.count/3*list.length;
   bump(report.areas,'Atrium terraces',o.count);continue;
  }
  // Install only once per source range. The original contour remains useful
  // at a distance, and the prepared owner and collision geometry stays intact.
  const ranges=g.userData.preparedRanges;if(!ranges?.length)continue;
  o.updateWorldMatrix(true,false);
  for(const r of ranges){const k=rangeKinds[r.name],id=r.source;if(!k||treeRanges.has(id))continue;
   const start=r.start*3,end=(r.start+r.count)*3;
   if(end>(g.index?.count??g.attributes.position.count))continue;
   {
    rangeBox(g,start,end).applyMatrix4(o.matrixWorld);box.getCenter(center);box.getSize(size);
    if(inArrival(center))continue;
    if(k==='crown'){const ix=isolatedIndex(o);for(let i=start;i<end;i+=3)ix[i+1]=ix[i+2]=ix[i];}
    treeRanges.add(id);
    if(k==='hydro')crop(center,size,[8,10,11,9][Math.abs(Math.floor(center.x/9+center.z/5))%4]);
    else{const a=cell(center.x,center.y,center.z,'Crown lounge');a.b.bush(center.x-a.x,center.y-size.y*.45-a.y,center.z-a.z,size.y*1.2,3,15);}
   }
  }
 }
 // The packaged Quiet Grove café has four small potted foliage instances but
 // no woody tree. Fit its guide landmark to the existing central window pot.
 const grove=layout.rooms.find(r=>r.id==='nose-commons-10'),sites=[];
 if(grove)for(const pot of all.filter(o=>o.isInstancedMesh&&o.name==='P4_plant_pot'&&o.userData.roomOwners?.includes(grove.id))){
  pot.updateWorldMatrix(true,false);const top=boundsOf(pot.geometry),local=top.getCenter(new T.Vector3());local.y=top.max.y;
  const inst=new T.Matrix4();for(let i=0;i<pot.count;i++){pot.getMatrixAt(i,inst);sites.push(local.clone().applyMatrix4(inst).applyMatrix4(pot.matrixWorld));}}
 if(sites.length){
  const pos=sites.sort((a,b)=>Math.abs(a.z-grove.center[2])-Math.abs(b.z-grove.center[2]))[0],tree=new T.Group();
  growAtriumTree(tree,plant(tree,'Grove / fine fig leaves',386),{climbing:false});
  for(const c of tree.children){c.position.set(0,0,0);c.userData.noCollide=true;}
  tree.name='Ship garden / Quiet Grove fig';tree.scale.set(.27,.41,.29);
  tree.position.copy(pos);tree.position.y-=.80*tree.scale.y;tree.userData.noCollide=true;scene.add(tree);
  const B=new T.Box3().setFromObject(tree,true);cells.push({mesh:tree,sphere:B.getBoundingSphere(new T.Sphere()),range:27,minY:grove.y-1,maxY:grove.y+grove.height+.4});
  report.quietGrove={anchor:pos.toArray(),min:B.min.toArray(),max:B.max.toArray(),roofClearance:grove.y+grove.height-B.max.y};
 }
 for(const a of lists.values()){const m=a.b.finish();if(!m)continue;
  a.g.userData.noCollide=true;a.g.name='Ship garden / '+a.area;scene.add(a.g);m.geometry.computeBoundingSphere();
  const sphere=m.geometry.boundingSphere.clone();sphere.center.add(a.g.position);
  const B=boundsOf(m.geometry),crown=a.area.endsWith('crowns'),vertical=crown?95:a.area==='Atrium garden'?29:a.area==='Atrium underplanting'?65:a.area==='Keel Club borders'?12:3.7;
  cells.push({mesh:a.g,sphere,range:crown?150:a.area==='Keel Club borders'?115:a.area.includes('underplanting')?130:a.area==='Atrium garden'?55:29,minY:a.y+B.min.y-vertical,maxY:a.y+B.max.y+vertical});}
 for(const c of cells){const mesh=c.mesh.isInstancedMesh?c.mesh:c.mesh.children[0];
  report.detailTriangles+=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3*(mesh.isInstancedMesh?mesh.count:1);
  c.mesh.visible=false;}
 report.cells=cells.length;
 const last=new T.Vector3(Infinity,Infinity,Infinity);
 // The cells that hold still once made, for the walk's occlusion (occlusion-groups.js): the tree cells and the planting
 // groups, each a root of its own. Not the terraces, whose instances change as the walker moves, nor a cell that is an
 // instanced mesh of the ship's own.
 const occlusionRoots=[...treeCells.map(c=>c.root),...cells.filter(c=>!c.mesh.isInstancedMesh).map(c=>c.mesh)];
 const state={report,occlusionRoots,update(dt,p,night=0){
  waterTick(Math.min(.12,Math.max(0,dt)),night);fishClock.value=report.waterSeconds;
  sky.uniforms.seconds.value+=Math.min(.12,Math.max(0,dt));sky.uniforms.night.value=T.MathUtils.clamp(night,0,1);
  if(last.distanceToSquared(p)<.9)return;last.copy(p);let n=0;for(const c of treeCells){const margin=c.neighborhood?6:80;c.root.visible=Math.abs(p.y-c.box.min.y)<(c.neighborhood?20:135)&&c.box.distanceToPoint(p)<(c.neighborhood?95:255)+margin;}
  for(const c of cells){const d=c.range+c.sphere.radius;c.mesh.visible=p.y>=c.minY&&p.y<=c.maxY&&c.sphere.center.distanceToSquared(p)<d*d;if(c.mesh.visible)n++;}
  let visibleTerraces=0;for(const {inst,list} of terraces){let count=0;
   for(const bed of list)if(bed.at.distanceToSquared(p)<27*27)inst.setMatrixAt(count++,bed.matrix);
   inst.count=count;inst.visible=count>0;inst.instanceMatrix.needsUpdate=true;visibleTerraces+=count;}
  report.nearCells=n;report.visibleTerraces=visibleTerraces;
 }};
 scene.userData.shipGardenFinish=state;return state;
}
