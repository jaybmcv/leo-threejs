import * as T from 'three';
import {botany,seed} from './arrival-botany.js';
import {gardenSkyMaterial,growAtriumTree} from './arrival-garden-sky.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ATRIUM_SIGNATURE_TREES,ATRIUM_GARDEN_POCKETS,ATRIUM_BOULEVARD_TREES} from '../plan/atrium-v2.js';

const TAU=2*Math.PI;
const species={
 P4_plant_foliage:'pot',P4_recovery_planting:'bed',P4_crop_greens:'crop',P4_p6_reflection_planting:'waterPlant',
 Cabin_v2_fit_Residential_window_plant:'cabin',Keel_club_palm_fronds:'palm',
};
const solar=/^(?:V2_distant_)?P6_sky_(ceiling|tip)$/;
const rangeKinds={Leaf_cluster:'hydro',Crown_plant:'crown',Stylized_tree_canopy:'commons'};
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
function isolatedIndex(o){
 const old=o.geometry,g=new T.BufferGeometry();g.name=old.name;
 for(const [key,attr] of Object.entries(old.attributes))g.setAttribute(key,attr);
 if(old.index)g.setIndex(old.index.clone());else g.setIndex(Array.from({length:old.attributes.position.count},(_,i)=>i));
 for(const group of old.groups)g.addGroup(group.start,group.count,group.materialIndex);
 g.drawRange={...old.drawRange};g.userData={...old.userData};g.boundingBox=old.boundingBox;g.boundingSphere=old.boundingSphere;o.geometry=g;return g.index.array;
}

// One specimen per native instance template. The transform, owner runs, room
// culling, cabin identity and trunk colliders stay with the original draw.
function specimen(plant,kind,index,width){
 const g=new T.Group(),b=plant(g,kind,index);
 if(kind==='palm'){
  // The unopened central spear and overlapping petiole bases bridge the
  // cutout gutters at the axis, so the crown actually meets its woody stem.
  for(let j=0;j<8;j++){const a=j*TAU/8;b.frond(8,0,-.18,0,a,.11+j*.018,.50+(j%3)*.08,.15,.04,3,.78);}
  for(let j=0;j<15;j++){const a=j*2.4,t=(j+.5)/15;
   b.frond(1,0,0,0,a,.62+1.96*t,1.02-2.10*t,.34+.45*t,.48+.19*t,5,1.06-.13*t,(b.r()-.5)*.45);}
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
 const sky=gardenSkyMaterial(4.5*(Math.max(...xx)-Math.min(...xx))/28,4.5);sky.side=T.DoubleSide;
 const skies=[...all];haze?.traverse(o=>skies.push(o));
 for(const o of skies)if(solar.test(o.name)&&o.isMesh)skyGeometry.add(o.geometry);
 for(const o of skies)if(o.isMesh&&(solar.test(o.name)||skyGeometry.has(o.geometry)&&/^V2_(phone_)?distant/.test(o.parent?.name??''))){
  o.material=sky;report.skyPanels++;}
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
   const h=sig?.height??grove?.canopyHeight??4.4;centreTrees.push({x:p.x,z:p.z,r:sig?sig.spread+2.2:3.25,lo:floorY+h-(sig?5.7:3.0),hi:floorY+h+1.25});}
 }
 const gardenRooms=layout.rooms.filter(q=>/^commons-[2-9]$/.test(q.id));
 const inRoom=(x,z,r)=>{if(!r.polygon)return false;let on=false;
  for(let k=0,j=r.polygon.length-1;k<r.polygon.length;j=k++){const a=r.polygon[k],b=r.polygon[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])on=!on;}return on;};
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
  if(solar.test(o.name))continue;
  if(o.name==='Blossom_tree_canopy'){report.preservedBlossomCrowns++;continue;}
  if(o.name==='Keel_club_palm_trunk'&&o.isInstancedMesh){o.material=palmBark();continue;}
  const kind=species[o.name],g=o.geometry;if(!g?.attributes.position)continue;
  if(kind&&o.isInstancedMesh){
   if(o.userData.roomOwners?.some(id=>/^commons-\d+$/.test(id))){bump(report.instances,'preservedPlanters',o.count);continue;}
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
   o.updateWorldMatrix(true,false);let start=-1;
   for(let i=0;i<=n;i+=3){const j=i<n?(g.index?g.index.getX(i):i):0;
    const shrub=i<n&&c&&keelLeaf.some(k=>Math.abs(c.getX(j)-k.r)+Math.abs(c.getY(j)-k.g)+Math.abs(c.getZ(j)-k.b)<.0003);
    if(shrub&&start<0)start=i;
    if(!shrub&&start>=0){rangeBox(g,start,i).applyMatrix4(o.matrixWorld);start=-1;box.getCenter(center);box.getSize(size);
     if(size.x>.16&&size.z>.16&&size.x<3&&size.z<3){
      const a=cell(center.x,center.y,center.z,'Keel Club borders'),r=Math.min(size.x,size.z)*.50;
      for(let k=0;k<6;k++){const f=k*2.4;a.b.bush(center.x-a.x+Math.cos(f)*r*.62,center.y-a.y,center.z-a.z+Math.sin(f)*r*.62,
       r*.91,[0,5,3][k%3],5,f,3.6);}
     }}
   }
   continue;
  }
  if(o.name==='P6_atrium_gardens'&&o.parent?.name!=='Walk_haze'&&!treeRanges.has('floor')){
   treeRanges.add('floor');
   // The garden mesh also holds paving, stone, and lamp hardware. Only sample
   // green faces in the established crowns above the paved floor and the
   // planting beds below. Nearby sprays follow the original crown silhouette.
   const c=g.attributes.color,py=layout.decks[5].y,R=seed(7804),n=g.index?.count??g.attributes.position.count;
   let ix,retired=0;if(c)for(let i=0;i<n;i+=3){const j=g.index?g.index.getX(i):i,gr=c.getY(j),red=c.getX(j),blue=c.getZ(j);
    if(gr<red*1.28||gr<blue*1.48||gr<.065)continue;
    vertex(g,i,temp).applyMatrix4(o.matrixWorld);const y=temp.y-py;
    const within=y>=.6&&centreTrees.some(t=>temp.y>=t.lo&&temp.y<=t.hi&&(temp.x-t.x)**2+(temp.z-t.z)**2<t.r*t.r);
    if(within){
     ix??=isolatedIndex(o);ix[i+1]=ix[i+2]=ix[i];
     if(retired++%16===0){const a=cell(temp.x,temp.y,temp.z,'Atrium crowns');a.b.crown(temp.x-a.x,temp.y-a.y,temp.z-a.z,.63+.36*R(),8,6);}
     continue;
    }
    if(i%27)continue;
    if(y<.24||y>14.8||y<2.75&&R()>.23||R()>.30)continue;
    const a=cell(temp.x,temp.y,temp.z,'Atrium garden');a.b.crown(temp.x-a.x,temp.y-a.y,temp.z-a.z,y>2.75?.40+R()*.38:.19+R()*.17,y>2.75?5:3,y>2.75?6:2);
   }
   report.replacedAtriumCrownFaces=retired;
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
  const ranges=g.userData.preparedRanges;if(!ranges?.length)continue;let drawIndices;
  o.updateWorldMatrix(true,false);
  for(const r of ranges){const k=rangeKinds[r.name],id=k==='commons'?o.uuid+'/'+r.start:r.source;if(!k||treeRanges.has(id))continue;
   treeRanges.add(id);const start=r.start*3,end=(r.start+r.count)*3;
   if(end>(g.index?.count??g.attributes.position.count))continue;
   {
    rangeBox(g,start,end).applyMatrix4(o.matrixWorld);box.getCenter(center);box.getSize(size);
    if(inArrival(center))continue;
    if(k==='commons'){
     if(!gardenRooms.some(room=>inRoom(center.x,center.z,room)))continue;
     drawIndices??=isolatedIndex(o);let faces=0;
     for(let i=start;i<end;i+=3){const j=g.index?g.index.getX(i):i,col=g.attributes.color;
      if(col&&col.getX(j)>col.getY(j)*1.1)continue; // orange ornamental crown
      drawIndices[i+1]=drawIndices[i+2]=drawIndices[i];if(faces++%17===0){
       vertex(g,i,temp).applyMatrix4(o.matrixWorld);const a=cell(temp.x,temp.y,temp.z,'Neighborhood crowns');
       a.b.crown(temp.x-a.x,temp.y-a.y,temp.z-a.z,.59+.29*a.b.r(),7,6);}}
     bump(report,'replacedCommonsCrownFaces',faces);continue;
    }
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
  const B=boundsOf(m.geometry),crown=a.area.endsWith('crowns'),vertical=crown?95:a.area==='Atrium garden'?29:a.area==='Keel Club borders'?9:3.7;
  cells.push({mesh:a.g,sphere,range:crown?150:a.area==='Atrium garden'?55:29,minY:a.y+B.min.y-vertical,maxY:a.y+B.max.y+vertical});}
 for(const c of cells){const mesh=c.mesh.isInstancedMesh?c.mesh:c.mesh.children[0];
  report.detailTriangles+=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3*(mesh.isInstancedMesh?mesh.count:1);
  c.mesh.visible=false;}
 report.cells=cells.length;
 const last=new T.Vector3(Infinity,Infinity,Infinity);
 const state={report,update(dt,p,night=0){
  sky.uniforms.seconds.value+=Math.min(.12,Math.max(0,dt));sky.uniforms.night.value=T.MathUtils.clamp(night,0,1);
  if(last.distanceToSquared(p)<.9)return;last.copy(p);let n=0;
  for(const c of cells){const d=c.range+c.sphere.radius;c.mesh.visible=p.y>=c.minY&&p.y<=c.maxY&&c.sphere.center.distanceToSquared(p)<d*d;if(c.mesh.visible)n++;}
  let visibleTerraces=0;for(const {inst,list} of terraces){let count=0;
   for(const bed of list)if(bed.at.distanceToSquared(p)<27*27)inst.setMatrixAt(count++,bed.matrix);
   inst.count=count;inst.visible=count>0;inst.instanceMatrix.needsUpdate=true;visibleTerraces+=count;}
  report.nearCells=n;report.visibleTerraces=visibleTerraces;
 }};
 scene.userData.shipGardenFinish=state;return state;
}
