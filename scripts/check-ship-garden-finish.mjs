import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import * as T from 'three';
import {encloseFold} from '../src/v2/draw-bounds.js';
import {createCanvas} from '@napi-rs/canvas';
import {parkFans} from '../src/walk/atrium-grass.js';
import {clumps} from '../src/walk/atrium-borders.js';
import {drawRushes} from '../src/walk/ship-lake-lilies.js';
import {installShipGardenFinish} from '../src/walk/ship-garden-finish.js';
import {gardenSkyMaterial} from '../src/walk/arrival-garden-sky.js';
import {botany,plantArrival} from '../src/walk/arrival-botany.js';
import {createKeelClub} from '../src/walk/keel-club.public.js';
import {createBlossomGarden} from '../src/walk/blossom.public.js';
import {createChinampa} from '../src/walk/chinampa.js';
import {readPreparedWorld} from '../src/v2/prepared-codec.public.js';

// Pass the exact desktop prepared-walk version directory to exercise its actual
// transforms and prepared ranges. Runtime feature geometry comes from the same
// public factories the desktop walk calls after unpacking those bands.
const source=process.argv[2];assert(source,'Expected a packaged desktop prepared-walk directory');
const {default:layout}=await import('../src/plan/selected-layout.js');
const loaded=await readPreparedWorld(pathToFileURL(path.resolve(source)+path.sep),{skipImages:true,metadataName:'world.bin',fetchBytes:n=>readFile(path.join(source,n))});
const {ship}=loaded, scene=new T.Scene(),haze=new T.Scene();
scene.add(ship.root,ship.v2PreparedFacade,...ship.v2PreparedBake.bands.values());haze.add(ship.v2PreparedHaze);
const keel=createKeelClub(ship),cherry=createBlossomGarden(ship);
globalThis.document={createElement(name){assert.equal(name,'canvas');return createCanvas(32,32);}};
const chinampa=createChinampa(ship);scene.add(keel.group,cherry.group,chinampa.group);
scene.updateMatrixWorld(true);
const crowns=keel.group.getObjectByName('Keel_club_palm_fronds'),palmMatrix=crowns.instanceMatrix.array.slice();
const roof=ship.v2PreparedFacade.getObjectByName('P6_sky_ceiling'),tip=ship.v2PreparedFacade.getObjectByName('P6_sky_tip'),border=ship.v2PreparedFacade.getObjectByName('P6_sky_tip_border');
const topology=[roof.geometry,tip.geometry,border.material],roofBounds=new T.Box3().setFromObject(roof,true);
if(process.argv[3]){
 await mkdir(process.argv[3],{recursive:true});
 // Packed files can pool a whole deck's vertices; retain only drawn vertices.
 const g=roof.geometry,coords=[],uv=[];
 for(let i=0;i<(g.index?.count??g.attributes.position.count);i++){
  const j=g.index?g.index.getX(i):i;coords.push(...new T.Vector3().fromBufferAttribute(g.attributes.position,j).applyMatrix4(roof.matrixWorld).toArray());uv.push(...new T.Vector2().fromBufferAttribute(g.attributes.uv,j).toArray());}
 await writeFile(path.join(process.argv[3],'packed-roof.json'),JSON.stringify({coords,uv,outline:layout.decks[19].atrium.outline}));
 const tree=new T.Group();for(const type of ['Blossom_tree_trunk','Blossom_tree_canopy']){
  const original=cherry.group.getObjectByName(type),copy=original.clone(false);copy.matrixAutoUpdate=false;copy.matrix.copy(original.matrixWorld);tree.add(copy);}
 await writeFile(path.join(process.argv[3],'native-cherry.json'),JSON.stringify(tree.toJSON()));
}
const protectedCrown=cherry.group.getObjectByName('Blossom_tree_canopy'),protectedGeometry=protectedCrown.geometry,protectedMaterial=protectedCrown.material;
const beds=[];
for(const root of [scene,haze])root.traverse(mesh=>{
 if(mesh.isInstancedMesh&&/^P6_hanging_garden_[012]$/.test(mesh.name))
  beds.push({mesh,far:root===haze,locations:mesh.instanceMatrix.array.slice(),count:mesh.count});
});
// The old broad beds put a second set of detached flowers at
// shoulder height where the original clump had been. Check a whole
// stalk through its centre, separately from the living fronds.
const trough=ship.v2PreparedFacade.getObjectByName('P6_atrium_gardens');
const stalkRay=new T.Raycaster(new T.Vector3(16.004,layout.decks[5].y+1.4,5.217),new T.Vector3(0,-1,0),0,.28);
const flowers=()=>stalkRay.intersectObject(trough,false).length;
const beforeBeds=flowers(),sourceIndex=trough.geometry.index;
const started=performance.now(),{update,report}=installShipGardenFinish(scene,layout,haze),ms=performance.now()-started;
console.log(JSON.stringify({ms,...report},null,2));
assert(beforeBeds>0,'fixture missed the old planter blossom');
assert.equal(flowers(),0,'a second flower still hangs over the new leaves');
assert.notEqual(trough.geometry.index,sourceIndex);
assert(scene.getObjectByName('Ship / Atrium underplanting'));
assert.deepEqual(topology,[roof.geometry,tip.geometry,border.material]);assert(new T.Box3().setFromObject(roof,true).equals(roofBounds));
assert.equal(roof.material,tip.material);assert.equal(roof.material.uniforms.weather.value,gardenSkyMaterial().uniforms.weather.value);
assert(report.skyPanels>=4);assert.equal(report.instances.palm,crowns.count);
const trunks=keel.group.getObjectByName('Keel_club_palm_trunk'),mat=new T.Matrix4(),trunk=new T.Matrix4();
for(let i=0;i<crowns.count;i++){crowns.getMatrixAt(i,mat);trunks.getMatrixAt(i,trunk);
 assert(new T.Vector3().setFromMatrixPosition(mat).distanceTo(new T.Vector3(0,.991,0).applyMatrix4(trunk))<1e-5);
 assert.deepEqual(mat.elements.slice(0,12),Array.from(palmMatrix.slice(i*16,i*16+12)));}
assert(protectedCrown.geometry!==protectedGeometry&&protectedCrown.material!==protectedMaterial);assert(protectedCrown.material.alphaTest>0&&protectedCrown.material.map);assert.equal(report.cherries,3);assert.equal(report.zenPines,7);assert(report.branchingAtriumTrees>=40&&report.branchingNeighborhoodTrees===16);assert(report.water>=3&&report.atriumStoneInstances>30&&report.zenStones>30);assert(report.quietGrove.roofClearance>.2);assert(report.instances.terraceReplacements===report.areas['Atrium terraces']);assert(report.instances.distantTerraceReplacements>0);assert(report.instances.cabin>1000);assert(report.instances.pot>70);assert(report.instances.crop>10);
// Only retire the long five-blade details on Voyager park's lawn.
// Preserve every other triangle in order, including the lake shallows.
{
 const garden=ship.v2PreparedFacade.getObjectByName('P6_atrium_gardens');
 const before=garden.geometry,seq=before.index.array.slice(),p=before.attributes.position;
 const holder=new T.Mesh(before);holder.name=garden.name;
 const fans=clumps(),n=parkFans(holder,layout.decks[5].y,fans);
 const out=holder.geometry.index.array;
 assert(n>0,'expected the folded lawn tufts');
 assert.deepEqual(before.index.array,seq,'no shared index writes');
 assert.equal(out.length,seq.length-120*n);
 let a=0,b=0;
 const roots=[];
 while(a<seq.length){
  if(seq[a]===out[b]){a++;b++;continue;}
  const x=p.getX(seq[a]),z=p.getZ(seq[a]);
  roots.push([x,z]);
  for(let i=a;i<a+120;i++){
   const j=seq[i];
   assert(Math.hypot(p.getX(j)-x,p.getZ(j)-z)<.5);
   assert(p.getX(j)<-3&&p.getZ(j)<-5,'no work in lake or park at nose');
  }
  a+=120;
 }
 assert.equal(b,out.length);
 const plot=new T.Group(),newTris=fans.mesh(plot,new T.MeshBasicMaterial(),'test');
 assert.equal(roots.length,n);
 assert.equal(newTris,16*n);
 const planted=plot.children[0].geometry.attributes.position;
 for(let i=0;i<planted.count;i++){
  const [x,z]=roots[Math.floor(i/18)];
  assert(Math.hypot(planted.getX(i)-x,planted.getZ(i)-z)<.5);
  assert(planted.getY(i)<layout.decks[5].y+.26);
 }
 console.log('Park roots retained',n,'net triangles',newTris-40*n);
}
const canopies=new Set();
for(const {mesh,far,locations,count} of beds){
 assert.deepEqual(mesh.instanceMatrix.array,locations,'the planting occupies the original slots');
 assert.equal(mesh.count,count);
 const channel=mesh.geometry,leaf=channel.attributes.position;
 assert.equal(channel.groups.length,0,'trough and jasmine share a draw');
 assert(channel.index.count/3<=(far?60:84));
 for(let i=0;i<leaf.count;i++)assert(leaf.getZ(i)<0,'hanging leaves stay outside the guard');
 assert(mesh.material.map&&mesh.material.alphaTest>0);
 const profile=channel.getAttribute('drape');
 assert.equal(profile?.count,leaf.count);
 assert.equal(profile.itemSize,3);
 for(let i=0;i<leaf.count;i++){
  for(let c=0;c<3;c++){
   const edge=profile.getComponent(i,c);
   assert(Number.isFinite(edge));
   if(channel.attributes.uv.getY(i)<.10)assert(edge>0,'channel stays at distance');
   if(leaf.getY(i)<-1.3)assert(edge<0,'drape ends before the cut');
   if(channel.attributes.uv.getY(i)>.10&&channel.attributes.uv.getY(i)<.23)assert(edge<0,'new shoots retire with the veins');
  }
 }
 canopies.add(mesh.material);
}
assert.equal(canopies.size,1,'one print for all planting densities and both passes');
// The front, lip and drape must not jump on the switch to a distant
// deck. Only the short shoots hiding behind the silhouette can retire.
for(const {mesh} of beds.filter(b=>!b.far)){
 const near=mesh.geometry,far=beds.find(b=>b.far&&b.mesh.name===mesh.name).mesh.geometry;
 for(const key of ['position','uv','drape']){
  const src=near.attributes[key].array,dst=far.attributes[key].array;
  assert.deepEqual(src.subarray(0,dst.length),dst,'matching folds in the two distance passes');
 }
 assert.deepEqual(near.index.array.subarray(0,far.index.count),far.index.array);
}
{
 const image=beds[0].mesh.material.map.image,ctx=image.getContext('2d');
 for(let i=0;i<9;i++){
  const tile=ctx.getImageData(512*Math.floor(i/3)+170*(i%3),984,170,168).data;
  let fill=0;
  for(let j=3;j<tile.length;j+=4)if(tile[j]>100)fill++;
  assert(fill>5000&&fill<22000,'a shoot with clear sky around it');
 }
}
assert(report.replacedAtriumCrownFaces>0,'native atrium park crowns were replaced');assert(report.replacedCommonsCrownFaces>0,'native neighborhood crowns were replaced');
// Every bank, including the far lip. Each measured stand gives a
// three-faced head above three to five folded blades, with the same
// original water level and no new packed draw.
const standCount=147;
// Retire both the near and haze copies. Draw the bank once.
assert.equal(report.rushStands,2*standCount);
// The twenty shallow beds have eight five-blade tufts apiece.
// Each becomes three broad leaves, with no seed head.
const fanCount=20*8;
assert.equal(report.reedFans,2*fanCount);
let heads=0,blades=0,fans=0;
drawRushes(trough,{quad(a,b,c,d,stock,u,v,h){
 assert.equal(stock[1],11);
 if(stock[0]===0xb07245)heads++;
 if(h===.68)blades++;
 if(h===0&&Math.abs(a[1]-layout.decks[5].y+.018)<.001)fans++;
 for(const point of [a,b,c,d])assert(point.every(Number.isFinite));
}});
assert.equal(heads,3*standCount);
assert.equal(fans,3*fanCount);
blades-=fans;
assert(blades>=3*standCount&&blades<=5*standCount);
assert(report.waterlilyPads>0,'native waterlily fans were replaced in the garden draws');
assert(report.floweryUnderstory>0,'the legacy faceted leaf clusters were replaced');
assert(report.cascadeFerns>=6,'ferns have a measured supporting surface on the cascade');
const exposed=scene.getObjectByName('Atrium cascade / exposed limestone');assert(exposed&&exposed.userData.noCollide);
assert((exposed.geometry.index?.count??exposed.geometry.getAttribute('position').count)/3<=16000,'keep the six-lip limestone feature within its desktop triangle budget');
for(let n=1;n<=20;n++)assert(Object.keys(report.plantingByHeight[n]||{}).length,'Deck '+n);
for(const area of ['Atrium terraces','Atrium underplanting','Crown lounge','Hydroponic racks','Keel Club borders','Chinampa'])assert(report.areas[area]>0,area);
assert.equal(report.clubCherries,5);
assert.equal(report.clubBorders,18);
assert.equal(report.sunbeds,60);
assert.equal(report.parasols,24);
// The climbing route reaches the garden through the moving sky. No
// cutout tip should disappear into that plate, even at the edge of
// the atlas quad. The animated displacement is horizontal only.
{
 const garden=new T.Group();
 plantArrival(garden,botany(),layout);
 // The bottom quarter of the sheet is reserved for the food rows.
 // Even the transparent corners of each fold must stay inside its
 // tray and below the next shelf or lamp. The climb is independent.
 const plantingLines=[];
 for(const bed of garden.children){
  if(bed.material?.name!=='Liner / botanical cutouts')continue;
  const {position,uv}=bed.geometry.attributes;
  const food=bed.name.startsWith('Hydroponics / row ');
  const line=Number(bed.name.split(' ').at(-1));
  const profile=bed.geometry.getAttribute('cropFold');
  if(food){
   plantingLines.push(line);
   assert.equal(profile.count,position.count,'one distance position per leaf vertex');
   assert.equal(profile.count%16,0,'each shoot has three folds');
   // A controller may walk through the transition in either direction.
   // Check both endpoints of every triangle in each worker box. A box
   // is convex, so this also covers every point at intermediate ranges.
   const g=bed.geometry,hook=()=>{};
   const tree=encloseFold(g,hook,'cropFold');
   const envelope=hook.targetEnvelopes.get(g);
   assert(envelope.valid(g,hook)&&!envelope.valid(g,()=>{}));
   assert.equal(tree.count,g.index.count);
   for(let k=0;k<tree.count;k++){
    const slot=g.index.getX(k);
    const b=6*(tree.leaves+Math.floor(k/tree.stride));
    for(const attribute of [profile,position]){
     const v=new T.Vector3().fromBufferAttribute(attribute,slot);
     assert(v.distanceTo(g.boundingSphere.center)<g.boundingSphere.radius+1e-6);
     for(let j=0;j<3;j++)
      assert(v.getComponent(j)>=tree.boxes[b+j]&&v.getComponent(j)<=tree.boxes[b+j+3]);
    }
   }
   profile.needsUpdate=true;
   assert(!envelope.valid(g,hook),'a changed endpoint invalidates visibility');
   const point=i=>new T.Vector3().fromBufferAttribute(profile,i);
   for(let j=0;j<profile.count;j+=16){
    assert(point(j+4).equals(point(j+11))&&point(j+5).equals(point(j+10)),'no split between the folds of a leaf');
   }
  }else assert(!profile,'only the crop trays need a second profile');
  for(let i=0;i<position.count;i++){
   assert.equal(uv.getY(i)<.25,food,bed.name);
   if(!food)continue;
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
   assert(Math.abs(x-9*Math.round(x/9))<=2.37 && Math.abs(z-line)<=.73,'Crop outside grow tray');
   const shelf=Math.floor((y-4.4)/.88);
   assert(shelf>=0&&shelf<3 && (y-4.4)-shelf*.88<.63,'Crop through shelf or lamp');
   // Both forms stay in the original bed and under the same grow
   // light, as does any linear interpolation between them.
   const u=profile.getX(i),v=profile.getY(i),d=profile.getZ(i);
   // The shader reads the integer part as the face and the fraction
   // as the inclination. Interpolation must never round to a neighbour.
   const face=Math.abs(profile.getW(i));
   assert.equal(Math.floor(face),1+Math.floor((i%16)/6));
   assert(Math.abs(face-Math.round(face))>.1,'ambiguous planting face');
   assert(Math.round(u/9)===Math.round(x/9),'different bed');
   assert.equal(Math.sign(d)*(Math.abs(d)>9.5?12:7),line,'wrong row');
   assert(Math.abs(u-9*Math.round(x/9))<=2.37&&Math.abs(d-line)<=.73,'distant crest outside the trough');
   assert.equal(Math.floor((v-4.4)/.88),shelf,'crest on wrong shelf');
   assert((v-4.4)-shelf*.88<.63,'crest through light');
  }
 }
 assert.deepEqual(plantingLines,[-12,-7,7,12]);
 // All stems start at an actual pot or an intersection of a timber
 // slat with a runner. Match the suspension points in arrival-atrium.
 const trellis=garden.getObjectByName('Garden / trellis and pendant baskets');
 const {position,uv}=trellis.geometry.attributes;
 const expected=[],pots=new Set(),crossings=new Set();
 for(let i=0;i<16;i++){
  const a=i/16*Math.PI*2+.1,c=Math.cos(a),s=Math.sin(a),m=Math.hypot(c/9.5,s/4.1);
  const x=-4+c*(9.5+.9/(9.5*m)),z=s*(4.1+.9/(4.1*m));
  if(!(z>0&&Math.abs(x+2.5)<.8))expected.push([x,z]);
 }
 // Only the elevated baskets and slats share the finish. In the same
 // merged material there are signs, climbing pads and the handrail.
 const room=layout.rooms.find(r=>r.id==='d03-farm-1'),centres=new Set();
 scene.traverse(o=>{
  if(o.material?.name!=='Arrival_Retro_walnut')return;
  const g=o.geometry;
  for(const {start,count,name} of g.userData.preparedRanges){
   for(let i=3*start;i<3*(start+count);i++){
    const j=g.index.getX(i);
    const p=new T.Vector3().fromBufferAttribute(g.attributes.position,j).applyMatrix4(o.matrixWorld);
    const h=p.y-room.y;
    assert.equal(h>2.23&&h<2.47,name==='Atrium_basket',name);
    assert.equal(h>3.18&&h<3.26,name==='Atrium_trellis',name);
    if(name!=='Atrium_basket')continue;
    const u=g.attributes.uv.getX(j),v=g.attributes.uv.getY(j);
    if(Math.abs(u-.5)+Math.abs(v-.5)>.001)continue; // centre of each cap
    const k=expected.findIndex(([x,z])=>Math.hypot(x+room.x-p.x,z+room.z-p.z)<.001);
    assert(k>=0,'centre a ceiling plate over the actual suspension');centres.add(k);
   }
  }
 });
 assert.equal(centres.size,expected.length);
 for(let i=0;i<position.count;i+=2){
  for(const v of [i,i+1])assert(position.getY(v)>6,'keep the walk clear below the baskets');
  if(uv.getY(i)*4%1>.02)continue;
  const average=k=>(position.getComponent(i,k)+position.getComponent(i+1,k))*.5;
  const x=average(0),z=average(2);
  if(average(1)<7){
   const j=expected.findIndex(([u,v])=>Math.hypot(x-u,z-v)<.21);
   assert(j>=0,'trail from a basket');pots.add(j);
  }else{
   let hit;
   for(const f of [0,.5,1])for(let j=0;j<64;j++){
    const a=j/64*Math.PI*2;
    if(Math.hypot(x+4-(10.15+2.55*f)*Math.cos(a),z-(4.75+1.05*f)*Math.sin(a))<.001)hit=j;
   }
   assert.notEqual(hit,undefined,'stem at a timber joint');crossings.add(hit);
  }
 }
 assert.equal(pots.size,expected.length);
 assert(crossings.size>0&&crossings.size<32,'set aside open panels between the trained vines');
 const leaf=garden.getObjectByName('Garden / shade canopy');
 const face=leaf.material.map;
 assert.equal(face.image.width,2048);
 assert.equal(face.image.height,2048);
 for(const o of garden.children){
  if(o.name==='Garden / climbing fig')continue;
  assert.equal(o.material.map,face,o.name);
  const g=o.geometry;
  g.computeBoundingBox();
  assert(g.boundingBox.max.y<7.27,o.name+' breaks the sky');
  if(o.name.includes('citrus beds'))assert(g.boundingBox.max.y<6.717,o.name+' touches the growing lamp');
  // The two new crops share a tile. Nothing intended for the
  // original rack positions should take either half of this image.
  if(!o.name.startsWith('Hydroponics / row'))continue;
  const {uv}=g.attributes;
  for(let i=0;i<uv.count;i++)
   assert.notEqual(Math.floor(uv.getX(i)*4)+4*Math.floor((1-uv.getY(i))*4),10,o.name);
 }
}
// Each oblong planter still shares the garden atlas. Only the Keel
// Club palms use their own solid folds.
const baseline=botany()(new T.Group(),'Control',11);baseline.bush(0,0,0,1);
const nursery=baseline.finish().material.map;
assert.equal(scene.getObjectByName('Ship / Atrium underplanting').material.map,nursery);
// This is the actual G5 draw after the finish. Weld the points
// duplicated for colour before looking for holes in a leaf.
assert.equal(crowns.material.map,null);
assert.equal(crowns.material.alphaTest,0);
assert.equal(crowns.material.transparent,false);
assert(crowns.material.vertexColors);
{
 const {index,attributes:{position:p,color}}=crowns.geometry;
 assert.equal(p.count,color.count);
 assert(index.count<=3*276,'original crown triangle budget');
 const v=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i));
 const edges=new Map(),fans=new Map();
 for(let i=0;i<index.count;i+=3){
  const face=[0,1,2].map(j=>v[index.getX(i+j)]);
  assert(new T.Triangle(...face).getArea()>.00001,'palm triangle has area');
  for(let j=0;j<3;j++){
   const edge=[face[j],face[(j+1)%3]].map(q=>q.toArray().join('/')).sort();
   const key=edge.join('|');
   edges.set(key,1+(edges.get(key)||0));
  }
 }
 for(const [key,uses] of edges){
  assert(uses<=2,'fold meets its other half just once');
  if(uses===1){
   const [a,b]=key.split('|');
   for(const [u,w] of [[a,b],[b,a]]){
    if(!fans.has(u))fans.set(u,[]);
    fans.get(u).push(w);
   }
  }
 }
 const root=Array.from(fans).find(([,ends])=>ends.length>2)?.[0];
 assert(root,'one crown socket');
 assert(Math.hypot(...root.split('/').map(Number))<.11);
 assert(fans.get(root).length>=9*2,'at least the nine casting blades');
 const covered=new Set([root]);
 for(const start of fans.get(root)){
  let a=root,b=start;
  if(covered.has(b))continue;
  while(b!==root){
   assert(!covered.has(b),'each rim returns to its socket');
   covered.add(b);
   const ends=fans.get(b);
   assert.equal(ends.length,2,'no loose or split tips');
   [a,b]=[b,ends[0]===a?ends[1]:ends[0]];
  }
 }
 assert.equal(covered.size,fans.size,'no disconnected edges or cutouts');
}
const p=layout.decks[5].y;update(.05,new T.Vector3(-34,p+2,-44),.8);assert.equal(roof.material.uniforms.seconds.value,.05);assert.equal(roof.material.uniforms.night.value,.8);assert(report.nearCells>0);
const near=report.nearCells;update(.05,new T.Vector3(9999,9999,9999));assert.equal(report.nearCells,0);
scene.traverse(o=>{if(o.name.startsWith('Ship /')&&o.isMesh){const g=o.geometry;assert(g.attributes.uv&&(g.attributes.color||o.instanceColor)&&g.index);assert(g.getAttribute('position').array.every(Number.isFinite));}});
console.log('Pack geometry, panel continuity, night and motion, leaf atlas reuse, cherry branches, instance transforms and near visibility passed. Atrium cells in range',near);
