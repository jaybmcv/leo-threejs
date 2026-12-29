import assert from 'node:assert/strict';
import * as T from 'three';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {phase6Programme} from '../src/v2/phase6-programme.js';
import {avenueProgramme,finishOpenAtrium} from '../src/walk/open-atrium.js';
import {installShipGardenFinish,fitPhoneAvenue,phoneAvenueSites,phoneGardenCut} from '../src/walk/ship-garden-finish.js';
import {compactCascade} from '../src/walk/ship-garden-stones.js';
import {createWinterRink} from '../src/walk/winter-rink.js';
import {illuminateFir} from '../src/walk/phone-fir.js';
import {printPhoneAtrium} from '../src/walk/phone-finish.js';
import {ATRIUM_WATERFALL} from '../src/plan/atrium-v2.js';
import {crossings} from '../src/walk/atrium-crossings.js';
import {stageSeats} from '../src/v2/atrium-stage.js';
import layout from '../src/plan/selected-layout.js';

installWalkCanvas(createCanvas);
// The phone's shorter clearance walk must retain every fitting, yaw,
// signed board and seasonal flag, in order, on the current hull.
assert.deepEqual(avenueProgramme(layout),phase6Programme(layout,{atriumOnly:true}).parts);
// The rink's own bulbs are the only source for the reflected light.
// Both models of the seasonal tree keep every mesh, tint and lamp.
{
 const {tree}=createWinterRink(layout.decks[5].y,true,0,'?winter=1');
 const lod=tree.children.find(o=>o.isLOD);
 const models=lod.levels.map(v=>v.object);
 const foliage=models.map(o=>o.getObjectByName('Winter_tree_foliage'));
 const snapshots=[];
 tree.traverse(o=>{
  if(!o.isMesh)return;
  const attributes=[o.geometry.attributes.position,o.geometry.attributes.color,
   o.instanceMatrix,o.instanceColor].filter(Boolean);
  snapshots.push([o,o.material,o.matrix.clone(),o.material.color.clone(),attributes.map(a=>[a,a.array.slice()])]);
 });
 illuminateFir(tree);
 let count=0;
 tree.traverse(o=>{if(o.isMesh)count++;});
 assert.equal(count,snapshots.length);
 for(const [o,m,matrix,c,rows] of snapshots){
  assert.equal(o.material,m);assert.ok(o.matrix.equals(matrix)&&o.material.color.equals(c));
  for(const [attr,values] of rows)assert.deepEqual(attr.array,values);
 }
 assert.equal(foliage[0].material,foliage[1].material);
 const shader={...T.ShaderLib.standard,uniforms:{}};
 foliage[0].material.onBeforeCompile(shader);
 const {data,width,height}=shader.uniforms.firLamps.value.image;
 assert.equal(data.length,2*width*height);
 assert.ok(data.byteLength<=216*1024);
 const points=models[0].getObjectByName('Winter_tree_lights');
 const a=points.instanceMatrix.array;
 for(let i=0;i<points.count;i++){
  const k=i*16;
  const x=Math.floor(width*(.5+Math.atan2(a[k+14],a[k+12])/(2*Math.PI)))%width;
  const y=Math.floor(height*a[k+13]/24);
  const at=2*(y*width+x);
  assert.ok(data[at]>200,'Every real bulb meets its reflected light');
  const r=6*data[at+1]/data[at];
  const actual=Math.hypot(a[k+12],a[k+14]);
  assert.ok(Math.abs(r-actual)<.15,'The reflected light stays near its bulb');
 }
 assert.equal(data[0],0);
}
const levels=Array.from({length:14},(_,i)=>i+7);
const survey=crossings(layout);
assert.deepEqual(survey.map(s=>s.deck).sort((a,b)=>a-b),levels);
for(const {deck,nose,back,left,right,wings} of survey){
 assert.equal(wings.length,2);
 assert.equal(left,-right);
 assert.ok(back>nose);
 const lifts=layout.circulation.lifts.filter(l=>l.deck===deck&&l.id.startsWith('forward_lift_'));
 assert.ok(lifts.length===2&&lifts.every(l=>l.x0>back));
 for(const {a,b,start,stop} of wings)assert.ok(a<b&&start<stop&&start>=right);
}
const bare=new T.Scene();
assert.equal(finishOpenAtrium(bare,layout),undefined);
assert.equal(bare.children.length,0);

async function fixture(winter,turn=null){
 const scene=new T.Scene(),facade=new T.Group(),shell=new T.Group();
 facade.name='V2_atrium_facade_gated';scene.add(shell);shell.add(facade);
 const material=new T.MeshStandardMaterial();
 const pane=new T.Mesh(new T.PlaneGeometry(),material);pane.name='P6_atrium_room_pane';pane.userData.atriumRoom=true;
 const room=pane.clone();room.name='Room glass';shell.add(room);
 const {report,update,shadeWindows}=await finishOpenAtrium(scene,layout,winter,turn);
 scene.fog=new T.Fog(0x8a7080,110,250);
 const normal=scene.fog.color.clone();
 update(1,0);assert.ok(scene.fog.color.equals(normal));
 update(0,1);assert.ok(scene.fog.color.equals(normal));
 update(1,1);assert.equal(scene.fog.color.getHex(),0x96aec3);
 update(1,1,layout.decks[18].y);assert.equal(scene.fog.color.getHex(),0x718ead);
 update(1,1,layout.decks[5].y);assert.equal(scene.fog.color.getHex(),0x96aec3);
 assert.deepEqual([scene.fog.near,scene.fog.far],[110,250]);
 const root=facade.getObjectByName('Atrium / Grand Promenade');
 assert.ok(root&&root.userData.noCollide&&root.userData.renderOnly);
 assert.deepEqual(report.levels.map(q=>q.deck),levels);
 assert.equal(report.crossings,14);assert.equal(report.liftBays,30);
 assert.equal(report.theatre.pads,stageSeats().length);
 assert.ok(report.arches>12);
 assert.equal(report.dining.tables,winter?20:28);
 // Twelve more chairs face the gallery in six independent pairs.
 assert.equal(report.dining.seats,4*report.dining.tables+12);
 assert.ok(report.market.stands>=4);
 assert.deepEqual(report.concierge,{boards:5,pairs:8});
 const boards=root.getObjectByName('Atrium / two-sided wayfinding');
 assert.equal(boards.geometry.index.count,5*2*6);
 assert.ok(boards.geometry.attributes.uv.array.every(n=>n>0&&n<1));
 assert.equal(root.getObjectByName('Atrium / lobby • club seating').count,8);
 assert.equal(report.fir,0,'No seasonal scenery without a rink');
 shell.add(pane);shadeWindows();shadeWindows();update(.91);update(0);
 assert.equal(report.glazing.proxies,1);assert.equal(room.material,material);assert.notEqual(pane.material,material);
 let triangles=0;
 root.traverse(o=>{
  if(!o.isMesh)return;
  const g=o.geometry;
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite),o.name);
  if(g.index)assert.ok(g.index.array.every(i=>i<g.attributes.position.count),o.name);
  if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite),o.name);
  triangles+=(g.index?.count??g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
 });
 assert.ok(triangles>0);
 console.log({winter,triangles,edges:report.levels.length,arches:report.arches,chairs:report.dining.seats,stalls:report.market.stands});
 return report;
}
let turns=0;
const regular=await fixture(false),winter=await fixture(true,async()=>{turns++;});
assert(turns>0,'the walk gets a turn between complete atrium fittings');
assert.ok(regular.dining.tables>winter.dining.tables);
assert.ok(regular.market.stands>=winter.market.stands);
// The reduced stream interleaves stone, water and planting. A triangle
// crossing into the spillway from the shore belongs to the shore.
{
 const {x,z}=ATRIUM_WATERFALL,y=layout.decks[5].y;
 const source=new T.BufferGeometry();
 source.setAttribute('position',new T.Float32BufferAttribute([
  x,y+6,z, x+.2,y+6,z, x,y+6,z+.2,
  x,y+6.6,z, x+.1,y+6.6,z, x,y+6.6,z+.1,
  x-8,y,z, x-7,y,z, x-7,y,z+.4
 ],3));
 const ink=new Uint8Array(27);
 for(let i=0;i<9;i++)ink.set(i<3?[177,164,139]:i<6?[235,248,255]:[42,91,18],i*3);
 source.setAttribute('color',new T.BufferAttribute(ink,3,true));
 source.setIndex([3,4,5, 6,7,8, 2,1,0, 6,7,1]);
 const mesh=new T.Mesh(source);
 const isolate=o=>{o.geometry=o.geometry.clone();return o.geometry.index.array;};
 assert.equal(compactCascade(mesh,isolate,y),0);
 mesh.name='P6_atrium_gardens';
 assert.equal(compactCascade(mesh,isolate,y+4),0);
 assert.equal(compactCascade(mesh,isolate,y),2);
 assert.equal(mesh.geometry.drawRange.count,6);
 assert.deepEqual([...mesh.geometry.index.array.slice(0,6)],[6,7,8,6,7,1]);
 assert.equal(source.index.array[0],3);
 assert.equal(mesh.children.length,1);
 assert.equal(mesh.children[0].userData.noCollide,true);
 assert.equal(compactCascade(mesh,isolate,y),0);
}
// G6 reorders the garden and may already have compacted the waterfall.
// No triangle outside a programmed trough or crown may disappear or return.
{
 const scene=new T.Scene(),facade=new T.Group(),root=new T.Group(),deck=new T.Group();
 deck.name='V2_phase4_deck_6';scene.add(deck,facade);facade.add(root);
 const y=layout.decks[5].y,geo=new T.BoxGeometry(.3,2.8,.3),material=new T.MeshBasicMaterial();
 const trunk=new T.InstancedMesh(geo,material,1);trunk.name='P4_p6_tree_trunk';
 trunk.setMatrixAt(0,new T.Matrix4().makeTranslation(14,y+1.4,5.45));deck.add(trunk);
 const positions=trunk.instanceMatrix.array.slice(),index=[0,1,2,3,4,5,6,7,8,1,2,7,9,10,11];
 const old=new T.BufferGeometry(),pos=[],ink=[];
 for(const [x,h,r,g,b] of [[12,.9,10,38,8],[14,4.8,35,97,17],[12,.5,86,41,17],[0,1,10,38,8]])
  for(const dx of [-.08,0,.08]){pos.push(x+dx,y+h,5.45);ink.push(r,g,b);}
 old.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 old.setAttribute('color',new T.Uint8BufferAttribute(ink,3,true));old.setIndex(index);old.setDrawRange(0,12);
 const garden=new T.Mesh(old,material);garden.name='P6_atrium_gardens';facade.add(garden);
 const plan=[{part:'garden_planter',at:[12.8,y+.21,5.45],size:[2.4,.42,1.1]}];
 const it=fitPhoneAvenue(scene,facade,root,plan,{value:.5},y);
 globalThis.document={createElement:()=>createCanvas(1,1)};globalThis.Path2D=Path2D;
 globalThis.__ART_URLS__={'ship-atrium-arbor.webp':'local','ship-atrium-blooms.webp':'local'};
 try{
  let step=it.next();while(!step.done)step=it.next();
  assert.equal(step.value.faces,2);assert.equal(garden.geometry.drawRange.count,6);
  assert.deepEqual([...garden.geometry.index.array.slice(0,6)],[6,7,8,1,2,7]);
  assert.deepEqual([...old.index.array],index);assert.equal(old.drawRange.count,12);
  assert.deepEqual(trunk.instanceMatrix.array,positions);
  assert.equal(trunk.geometry,geo);assert.equal(trunk.material.visible,false);
  assert.equal(material.visible,true);
  let draws=0;
  root.traverse(o=>{if(o.isMesh){
   assert.ok(o.userData.noCollide);assert.ok(o.material.map.image.width<=512);draws++;
  }});
  assert.equal(draws,3);
  // Simulate a jump to Deck 6 before the next garden is ready. The
  // renderer may drop the CPU banks while the private copy is being cut.
  const fresh=new T.Group(),source=old.clone();garden.geometry=source;
  const cut=phoneGardenCut(facade),sites=phoneAvenueSites(scene,y);
  trunk.material=material;trunk.count=0;
  source.computeBoundingBox();source.computeBoundingSphere();
  for(const a of [source.index,...Object.values(source.attributes)])a.array=null;
  const job=fitPhoneAvenue(scene,cut.work,fresh,plan,{value:.5},y,sites);
  let next;
  do{
   assert.equal(garden.geometry,source);
   assert.equal(trunk.material,material);
   next=job.next();
  }while(!next.done);
  cut.commit();
  assert.equal(next.value.faces,2);
  assert.equal(garden.geometry.attributes.position,source.attributes.position);
  assert.equal(garden.geometry.attributes.color,source.attributes.color);
  assert.equal(garden.geometry.boundingBox,source.boundingBox);
  assert.equal(garden.geometry.boundingSphere,source.boundingSphere);
  assert.deepEqual([...garden.geometry.index.array.slice(0,6)],[6,7,8,1,2,7]);
  assert.equal(garden.geometry.drawRange.count,6);
  assert.equal(trunk.count,0);
  assert.equal(trunk.material.visible,false);
  assert.deepEqual(trunk.instanceMatrix.array,positions);
 }finally{
  delete globalThis.document;delete globalThis.Path2D;delete globalThis.__ART_URLS__;
 }
}
// A phone ship has the original named meshes, with no shipPart or
// packed panel UV. It must not need a second copy of the furniture.
{
 const scene=new T.Scene(),facade=new T.Group(),haze=new T.Scene();
 facade.name='V2_atrium_facade_gated';scene.add(facade);
 function face(name,material=name){
  const o=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial({name:material}));
  o.name=name;facade.add(o);return o;
 }
 const floor=face('P6_atrium_floor_actual','P6_atrium_paving');
 const paving=face('P6_atrium_gardens'),dapples=face('P6_atrium_tree_shade');
 const lake=face('P6_lake_water'),pond=face('Blossom_pond_water');
 const near=lake.material,still=pond.material.onBeforeCompile;
 const wet=face('Blossom_pond_water'),mask=face('Zen_pond_water');
 wet.material.transparent=mask.material.transparent=true;wet.material.depthWrite=false;
 const dry=mask.material.onBeforeCompile;
 const sky=face('P6_sky_ceiling'),tip=face('P6_sky_tip'),border=face('P6_sky_tip_border');
 const bed=new T.InstancedMesh(new T.BoxGeometry(),paving.material,2);
 bed.name='P6_hanging_garden_0';facade.add(bed);
 const positions=bed.instanceMatrix.array.slice(),top=border.material;
 const canopy=await installShipGardenFinish(scene,layout,haze,null,{compact:true});
 canopy.update(.05,new T.Vector3(),.8);
 assert.equal(top,border.material);
 assert.equal(sky.material,tip.material);
 assert.equal(sky.material.uniforms.night.value,.8);
 const water={...T.ShaderLib.standard,uniforms:{}};
 assert.equal(lake.material,near);
 assert.equal(pond.material.onBeforeCompile,still);
 assert.equal(mask.material.onBeforeCompile,dry);
 const landing={...T.ShaderLib.standard,uniforms:{}};
 wet.material.onBeforeCompile(landing);
 assert.match(landing.fragmentShader,/float dry=1\.-smoothstep/);
 assert.equal(landing.uniforms.gardenNight.value,.8);
 assert.ok(!landing.uniforms.gardenSlopes);
 near.onBeforeCompile(water);
 assert.match(water.fragmentShader,/shelfEdge/);
 assert.equal(water.uniforms.gardenNight.value,.8);
 assert.ok(!water.uniforms.gardenSlopes);
 assert.deepEqual(bed.instanceMatrix.array,positions);
 assert.ok(bed.geometry.hasAttribute('drape'));
 const {report}=await finishOpenAtrium(scene,layout,true,null,{compact:true});
 printPhoneAtrium(facade);
 assert.equal(report.receivers,2);
 assert.equal(dapples.material.visible,false);
 assert.deepEqual(report.levels.map(l=>l.deck),levels);
 const roof=facade.getObjectByName('Atrium / Grand Promenade');
 let extraDraws=0;
 roof.traverse(o=>{if(o.isMesh)extraDraws++;});
 assert.equal(extraDraws,3);
 const boards=roof.getObjectByName('Atrium / two-sided wayfinding');
 assert.equal(boards.material.map.image.width,1024);
 assert.equal(boards.geometry.index.count,5*6*6);
 assert.ok(boards.geometry.attributes.uv.array.every(n=>n>0&&n<1));
 assert.equal(bed.material.map.image.width,768);
 assert.equal(report.market,undefined);
 for(const o of [floor,paving]){
  const s={...T.ShaderLib.standard,uniforms:{}};
  o.material.onBeforeCompile(s);
  assert.match(s.fragmentShader,/promenadeFloor\(gl_FragColor/);
  assert.doesNotMatch(s.fragmentShader,/kitPart|kitFaceNormal/);
  if(o===paving)assert.match(s.fragmentShader,/define PLATE_PAVING/);
 }
}
console.log('PASS atrium presentation, gallery levels, room glass isolation and seasonal circulation');
