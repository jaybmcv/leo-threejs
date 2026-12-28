// Reproduce the prepared walk's order: construct the draw rows, then
// install finishing hooks. No browser, images or generated ship required.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createCabinBatches} from '../src/v2/cabin-batches.js';
import {createDrawRuns} from '../src/v2/draw-runs.js';
import {hardwareFamily,installHardwareInk,cabinPrintAreas} from '../src/walk/hardware-ink.js';
import {inkScale} from '../src/album.js';
import {fixtureAtlas,fixtureUV} from '../src/walk/ship-fixture-atlas.js';
import {equipmentNames} from '../src/walk/ship-fixture-swatches.js';
import {pressurePanel} from '../src/walk/ship-print.js';
import {createCanvas} from '@napi-rs/canvas';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {opal,hoistPlate} from '../src/walk/phone-gallery.js';
import {phoneStairReturns} from '../src/walk/stair-return.js';
import {transitMount} from '../src/walk/transit-sign-mounts.js';
import {BODY,bandOf} from '../src/walk/collision.js';
import {printPhoneHall,printPhoneAtrium,printPhoneArcade,printPhoneBands,avenueFronts,printLakeSeats} from '../src/walk/phone-finish.js';

const ext={multiDrawElementsWEBGL(){},multiDrawElementsInstancedWEBGL(){}};
const calls=[];
const renderer={extensions:{has:n=>n==='WEBGL_multi_draw',get:()=>ext},info:{render:{triangles:0}},
 shadowMap:{enabled:false},xr:{isPresenting:false},domElement:new EventTarget(),getRenderTarget:()=>null,
 renderBufferDirect(c,s,g,m,o){calls.push(o.isBatchedMesh?o._multiDrawCount:1);}};
const scene=new T.Scene(),eye=new T.PerspectiveCamera(65,1,.05,200);
const box=new T.BoxGeometry();box.clearGroups();
const towers=[.25,.53,.91].map(roughness=>new T.Mesh(box,new T.MeshStandardMaterial({name:'P6_tower_architecture',roughness})));
scene.add(...towers);
const runs=await createDrawRuns(scene,renderer,[{parts:towers,palette:true}],
 {looks:true,alone:m=>m.name==='P6_tower_architecture',split:hardwareFamily});
const material=name=>new T.MeshStandardMaterial({name});
const deck=material('Residential_warm_floor_polished');
const cabins=[deck,deck,material('Residential_satin_brass'),material('V2_rail_cap_polished'),material('Residential_cabin_screen')].map((m,i)=>{
 const o=new T.InstancedMesh(box,m,1);
 o.userData={cabins:true,cabinWalls:true,cabinIds:['row'+i]};
 o.setMatrixAt(0,new T.Matrix4().makeTranslation(i-2,0,-10));return o;
});
scene.add(...cabins);
// Opaque room proxies are offered to draw-runs later with the same
// material set. The shading hook is already present by then.
for(const m of new Set(cabins.map(o=>o.material))){
 const h=()=>{};h.keepsGeometry=h.cornerShade=true;m.onBeforeCompile=h;
}
const kinds=await createCabinBatches(scene,renderer,cabins,{kinds:true,split:hardwareFamily});
const custom=material('P6_tower_architecture');
custom.onBeforeCompile=s=>{s.local=true;};
scene.add(new T.Mesh(box,custom));
installHardwareInk(scene);
assert.notEqual(custom.onBeforeCompile,towers[0].material.onBeforeCompile);
const compileInput=()=>({...T.ShaderLib.standard,uniforms:{}});
const shader=compileInput();
custom.onBeforeCompile(shader);
assert(shader.local,'private hooks must run');
assert.ok(shader.uniforms.buffetPen,'body hook must bind the shared pen');

// Phone has the original named liner, with neither a corner volume nor
// the batched desktop shader hooks. Keep its sheet and ink the same plate.
const stock=material('Arrival_Liner_bridge_finish'),source=new T.Texture();
stock.map=source;
const phoneCopy=stock.clone(),centre=new T.Vector4(-115,-35.7,-52.5175106,1);
phoneCopy.normalMap=new T.Texture();phoneCopy.roughnessMap=new T.Texture();
printPhoneHall(phoneCopy,centre);
assert.equal(phoneCopy.normalMap,null);
assert.equal(phoneCopy.roughnessMap,null);
installHardwareInk(new T.Scene().add(new T.Mesh(box,stock)));
const phoneInk=compileInput(),deskInk=compileInput();
phoneCopy.onBeforeCompile(phoneInk);
stock.onBeforeCompile(deskInk);
assert.equal(phoneCopy.map,source);
assert.match(phoneInk.fragmentShader,/ink.rgb=hallInlay\(q\)/);
assert.equal(phoneInk.fragmentShader,deskInk.fragmentShader);
for(const name of ['Cosmo_body','Atrium_sign_lettering','Arrival_poster']){
 const untouched=material(name);untouched.map=source;
 const key=untouched.customProgramCacheKey();
 printPhoneHall(untouched,centre);
 assert.equal(untouched.customProgramCacheKey(),key);
 assert.equal(untouched.map,source);
}

// The tower carries a second reference to the relief maps. Releasing
// them from just the arrival hall would still upload both textures.
{
 const tower=material('P6_tower_architecture'),other=material('P6_tower_architecture');
 tower.map=new T.Texture();tower.map.name='Arrival bridge map';
 const grain=new T.Texture(),sheen=new T.Texture();
 tower.normalMap=other.normalMap=grain;
 tower.roughnessMap=other.roughnessMap=sheen;
 other.map=new T.Texture();
 printPhoneAtrium(new T.Group().add(new T.Mesh(box,tower),new T.Mesh(box,other)));
 assert.equal(tower.map.name,'Arrival bridge map');
 assert.equal(tower.normalMap,null);
 assert.equal(tower.roughnessMap,null);
 assert.equal(other.normalMap,grain);
 assert.equal(other.roughnessMap,sheen);
}

// Two painted tower returns on the phone use the colour selectors of
// the actual lift landing. The walked tops and mapped boards do not.
{
 const deck=material('P6_tower_architecture'),screen=deck.clone(),car=deck.clone();
 for(const m of [deck,screen,car])m.vertexColors=true;
 screen.map=source;
 car.transparent=true;
 car.depthWrite=false;
 car.opacity=.5;
 car.side=T.DoubleSide;
 printPhoneAtrium(new T.Group().add(...[deck,screen,car].map(m=>new T.Mesh(box,m))));
 for(const m of [deck,screen,car]){
  const s=compileInput();m.onBeforeCompile(s);
  assert.equal(s.fragmentShader.includes('deckGlass'),m===deck);
  assert.equal(s.fragmentShader.includes('shaftLane'),m===deck);
  assert.equal(!!m.defines.LIFT_SHAFT_GLASS,m===car);
  assert.equal(!!m.defines.PHONE_STAIR_PANE,m===car);
  assert(s.fragmentShader.includes('LIFT_SHAFT_GLASS'));
  assert(s.fragmentShader.includes('float resolveCore'));
  assert(s.fragmentShader.includes('printHardware(gl_FragColor'));
 }
 assert.notEqual(deck.customProgramCacheKey(),car.customProgramCacheKey());
 assert.equal(car.side,T.DoubleSide);
 assert(!car.depthWrite&&car.transparent);
 assert.equal(car.opacity,.5);
 const stock=material('P6_tower_architecture');
 stock.transparent=stock.vertexColors=true;
 stock.opacity=.18;
 const wall=new T.Group().add(new T.Mesh(box,stock));
 installHardwareInk(wall);
 assert.equal(stock.defines.LIFT_SHAFT_GLASS,1,'desktop uses the same enclosure glass');
 assert.equal(stock.opacity,.18);
 assert.equal(stock.defines.PHONE_STAIR_PANE,undefined);
 const steel=material('P6_tower_architecture'),pane=steel.clone(),elsewhere=material('V2_smart_glass');
 steel.vertexColors=pane.vertexColors=elsewhere.vertexColors=true;
 elsewhere.transparent=pane.transparent=true;
 pane.opacity=.5;
 pane.side=T.DoubleSide;
 pane.depthWrite=false;
 const wallSet=new T.Group().add(...[steel,pane,elsewhere].map(m=>new T.Mesh(box,m)));
 installHardwareInk(wallSet);
 for(const m of [steel,pane,elsewhere])assert.equal(!!m.defines.LIFT_SHAFT_GLASS,m===pane);
 assert.equal(pane.side,T.DoubleSide);
 assert.equal(pane.opacity,.5);
 assert(!pane.depthWrite&&pane.transparent);
 // Use the existing guide lamp stock. One print hook is
 // shared by the bare steel parts, with no new material or run.
 const guide=compileInput();steel.onBeforeCompile(guide);
 assert.match(guide.fragmentShader,/abs\(p\.x-133\.91\)<\.014/);
 for(const x of [133.90,133.92])for(const drift of [-.0025,.0025])
  assert.ok(Math.abs(x+drift-133.91)<.014,'both lamp faces including the tower offsets');
 assert.match(guide.fragmentShader,/abs\(h-\.6\)<\.157/);
 assert.ok(.15+.0055<.157&&.15+.0025<.154,'include the whole 300 mm guide face');
 assert.ok(133.91-.014>133.878,'the board is behind the lamp');
 // Use the lamp centre for both faces. Keep the guide intact on
 // the landing. The forward face is visible beyond the stairs at 45.77 m.
 assert.match(guide.fragmentShader,/vec3 lamp=vec3\(133\.91,stepY\+\.6,core\.z\);/);
 const falloff=guide.fragmentShader.match(/lit=1\.-reducePrint\(distance\(cameraPosition,lamp\),([.\d]+)\);/);
 assert(falloff);
 const span=Number(falloff[1]);
 assert.ok(300*span>12&&600*span<40,'bright on approach, housing only across the park');
 assert.match(guide.fragmentShader,/mix\(casework,lens,glass\),lit\)/,'the ring resolves with the lens');
 const desktop=compileInput();pane.onBeforeCompile(desktop);
 for(const opacity of [.18,.5,.15,.23,.2]){
  const shaft=material('P6_tower_architecture');
  shaft.opacity=opacity;
  shaft.depthWrite=opacity===.2;
  shaft.transparent=shaft.vertexColors=true;
  printPhoneAtrium(new T.Group().add(new T.Mesh(box,shaft)));
  assert.equal(shaft.defines.LIFT_SHAFT_GLASS,1);
  assert.equal(shaft.defines.PHONE_STAIR_PANE,1);
  assert.equal(shaft.opacity,opacity);
  assert.equal(shaft.depthWrite,opacity===.2);
  assert.equal(shaft.customProgramCacheKey(),car.customProgramCacheKey());
  const s=compileInput();shaft.onBeforeCompile(s);
  const block=shader=>shader.fragmentShader.split('#ifdef LIFT_SHAFT_GLASS')[1].split('#endif')[0];
  const guard=s.fragmentShader.split('#ifdef PHONE_STAIR_PANE');
  assert.equal(guard.length,2);
  const frame=guard[1].split('#endif')[0];
  assert.match(frame,/opacity-\.15/);
  assert.match(frame,/outer&&z>16\.1/);
  assert.match(frame,/endWall&&dx>4\.6/);
  assert.match(frame,/reducePrint\(distance\(cameraPosition,landing\)/);
  const skin=block(s);
  assert.equal(skin,block(desktop));
  assert.match(skin,/opacity-\.5\).*\.118\)/);
  assert.match(skin,/opacity-\.18\).*\.068\)/);
  assert.doesNotMatch(skin,/hardwarePoint\.y|smoothstep|\bmix\(/,'no separate low stripe on the panes');
 }
 const a=material('V2_smart_glass'),outside=a.clone(),leaf=new T.Mesh(box,[a]),plan={value:new T.Texture()};
 a.transparent=true;
 const group=new T.Group().add(leaf,new T.Mesh(box,a),new T.Mesh(box,outside));
 printPhoneBands({bands:new Map()},group,plan);
 const s=compileInput();a.onBeforeCompile(s);
 assert.ok(a.onBeforeCompile.keepsGeometry&&a.onBeforeCompile.keepsPositions);
 assert.equal(s.uniforms.porticoPlan,plan);
 assert.equal(s.fragmentShader.split('uniform sampler2D porticoPlan').length,2);
 assert.ok(s.fragmentShader.includes('reach.g+reach.r'));
 assert.equal(outside.customProgramCacheKey(),T.Material.prototype.onBeforeCompile.toString());
}

// The original blue is the emission of the aft steps. Keep the
// actual lit sample. The unlit support must still use the shared print.
{
 const steel=material('P6_tower_architecture'),step=steel.clone();
 steel.vertexColors=step.vertexColors=true;
 step.emissive.setHex(0x1478ff);
 const flight=new T.Group().add(...[steel,step].map(m=>{
  const o=new T.Mesh(box,m);o.name='P6_tower_stairs';return o;
 }));
 printPhoneAtrium(flight);
 const s=compileInput();step.onBeforeCompile(s);
 assert.equal(step.emissive.getHex(),0x1478ff);
 assert.equal(steel.emissive.getHex(),0);
 assert.equal(step.defines.PHONE_LIT_STEP,1);
 assert(!steel.defines.PHONE_LIT_STEP);
 assert(s.fragmentShader.includes('distance(stairCentre,cameraPosition)'));
 assert(!step.defines.LIFT_SHAFT_GLASS);
 const light=material('P6_tower_architecture');
 light.emissive.copy(step.emissive);
 light.vertexColors=true;
 printPhoneAtrium(new T.Group().add(new T.Mesh(box,light)));
 assert(!light.defines.PHONE_LIT_STEP,'only the stair batch keeps the lit face');
 for(let d=1;d<19;d++)for(let i=1;i<=24;i++){
  const top=.30+4*(d-11)+i/6;
  for(const y of [top,top-.14]){
   const half=Math.floor((y-.30-.013)*.5);
   assert.equal(half,2*(d-11)+(i>12?1:0),'treads must fade by flight');
  }
 }
}

// Keep both versions of the promenade intact. Near the walker these
// are standard shell materials. Farther off the phone draws hollow boxes
// with a separate screen-door fade applied by the visibility system.
{
 const proxy=new T.MeshBasicMaterial(),room=material('V2_lining_polished');
 const glass=material('V2_cabin_view_glass'),picture=room.clone(),mixed=material('Walk_finish_8|0|0|0');
 const by=(name,material)=>({name,material});
 const plan={value:new T.Texture()};
 picture.map=source;glass.transparent=true;mixed.vertexColors=true;
 proxy.onBeforeCompile=s=>{s.fragmentShader='// keep fade\n'+s.fragmentShader;};
 proxy.onBeforeCompile.keepsPositions=true;
 const old=picture.onBeforeCompile;
 avenueFronts([by('Cabin_v2_shell_V2_lining_polished',room),by('Cabin_v2_shell_V2_cabin_view_glass',glass),
  by('Cabin_v2_shell_V2_lining_polished',picture)],[by('P6_atrium_room_returns',proxy)],plan);
 const b={...T.ShaderLib.basic,uniforms:{}};
 proxy.onBeforeCompile(b);
 assert(b.fragmentShader.includes('// keep fade')&&b.vertexShader.includes('galleryReturn'));
 assert.equal(proxy.onBeforeCompile.keepsPositions,true);
 assert.equal(proxy.onBeforeCompile.keepsGeometry,false);
 assert.equal(picture.onBeforeCompile,old);
 printPhoneBands({bands:new Map()},new T.Group().add(new T.Mesh(box,mixed)),plan);
 for(const m of [room,glass,mixed]){
  const s=compileInput();m.onBeforeCompile(s);
  assert.equal(s.uniforms.porticoPlan,plan);
  assert.equal(s.fragmentShader.split('uniform sampler2D porticoPlan').length,2);
  if(m===mixed){
   assert(s.vertexShader.includes('transformed.x+=.05'));
   assert(s.fragmentShader.includes('n.y<-.95'));
  }else assert(s.fragmentShader.includes('rimData(cameraPosition)'));
 }
}

// The four compact hall stocks retain their UVs and the moving roof
// borrows the already resident weather, time and day/night uniforms.
{
 const group=new T.Group(),clouds=new T.Texture();
 const sky={weather:{value:clouds},seconds:{value:42},night:{value:1}};
 const names=['6|0|0|0','10|0|0|0','4|7|2|0','8|0|0|0','4|0|0|0','6|0|0|0'];
 const faces=names.map((key,i)=>{
  const m=material('Walk_finish_'+key);m.vertexColors=true;
  if(i===5)m.map=source; // art never gets the print
  group.add(new T.Mesh(box,[m]));
  return m;
 });
 const old=faces.map(m=>m.onBeforeCompile);
 printPhoneBands({bands:new Map()},group,null,sky);
 assert.equal(group.children.length,6);
 for(const [i,m] of faces.entries()){
  assert.equal(group.children[i].material[0],m);
  const s=compileInput();m.onBeforeCompile(s);
  if(i<2)assert.match(s.fragmentShader,/drumSeat\(gl_FragColor.rgb,pos\)/);
  if(i===2)assert.ok(s.fragmentShader.includes('abs(dot(cut,cut)-1.)'));
  if(i===3){
   assert.match(s.fragmentShader,/printWell\(gl_FragColor.rgb,pos\)/);
   for(const key of Object.keys(sky))assert.equal(s.uniforms[key],sky[key]);
  }
  if(i>=4)assert.equal(m.onBeforeCompile,old[i]);
 }
 assert.equal(faces[5].map,source);
}

// The promenade opal has two stocks (edge and lens). The same
// fragment is printed through the seam on the existing two draws.
{
 const top=material('Walk_finish_8|0|0|0'),slot=material('V2_public_recessed_light');
 const tile=material('V2_public_hex_floor'),turn=material('V2_prototype_hull_glass');
 const room=new T.Group(),plan={value:new T.Texture()},card=turn.clone();
 top.vertexColors=true;tile.map=source;turn.transparent=card.transparent=true;card.map=source;
 const old=card.onBeforeCompile;
 for(const m of [top,slot,tile,turn,card])room.add(new T.Mesh(box,m));
 printPhoneBands({bands:new Map()},room,plan);
 const shade=m=>{const s=compileInput();m.onBeforeCompile(s);return s.fragmentShader;};
 const lamp=shade(slot),flange=shade(top);
 assert.ok(opal.includes('clampLine')&&lamp.includes(opal)&&flange.includes(opal));
 assert.match(flange,/if\(edging&&n.y<-.95/);
 assert.match(shade(turn),/abs\(abs\(street.z\)-25.\)/);
 assert.match(shade(tile),/rimData\(street\)/);
 for(const m of [turn,top,tile]){
  const f=shade(m);
  assert.equal(f.split('float throughGarden').length,2);
  assert.ok(f.includes('24.-sign(pos.z)*cameraPosition.z'));
 }
 assert.equal(card.onBeforeCompile,old);
 const window=material('Atrium / clerestory glazing'),origin=window.clone();
 window.transparent=origin.transparent=true;
 const pane=new T.Mesh(box,window);pane.name='V2_upper_atrium_fronts';
 const test=new T.Group().add(pane,new T.Mesh(box,origin));
 printPhoneAtrium(test);
 assert.ok(shade(window).includes('throughGarden(street)'));
 assert.ok(!shade(origin).includes('throughGarden(street)'));
 assert.equal(shade(window).split('float throughGarden').length,2);
}

// The original arc and frame are the only draws the phone needs.
{
 const deck=new T.Group(),variants=['ivory','clay','walnut','light','brass','leaf','leaf_light','soil'];
 const frame=material('P4_reflection_ivory'),card=frame.clone(),lamp=material('poster');
 card.map=source;
 const add=(name,m)=>{
  const o=new T.InstancedMesh(box,m,4);o.name='P4_p6_reflection_'+name;deck.add(o);return o;
 };
 add('flowing_rib',frame);add('floor',frame);add('poster',card);add('poster',lamp);
 const leaves=variants.map(t=>add(t,material('P4_reflection_'+t)));
 const before=deck.children.map(o=>[o.geometry,o.material,o.instanceMatrix]);
 const old=card.onBeforeCompile;
 printLakeSeats(deck,-19.7);
 assert.equal(deck.children.length,before.length);
 for(const [i,o] of deck.children.entries()){
  const [g,m,instances]=before[i];
  assert.equal(o.geometry,g);assert.equal(o.material,m);assert.equal(o.instanceMatrix,instances);
 }
 assert.equal(card.onBeforeCompile,old);
 assert.equal(lamp.onBeforeCompile,old);
 for(const o of leaves){
  const s=compileInput(),m=o.material;
  m.onBeforeCompile(s);
  const inherited=Number(m.name!=='P4_reflection_soil');
  assert.equal(s.fragmentShader.split('vec3 craftW=').length,1+inherited);
  if(m.name==='P4_reflection_ivory')assert.ok(s.fragmentShader.includes('vec2 sill=p+vec2'));
  if(m.name==='P4_reflection_clay')assert.ok(s.fragmentShader.includes('float stitch='));
  if(m.name.includes('leaf'))assert.ok(s.fragmentShader.includes('abs(p.x)>4.'));
 }
 const s=compileInput();frame.onBeforeCompile(s);
 assert.equal(s.fragmentShader.split('vec3 craftW=').length,2);
}

// The phone retains the arcade material names. On desktop the same
// solids take their finish from the leading shuttle-door material.
{
 const lead=material('V2_shuttle_door_leaf'),desktop=compileInput();
 installHardwareInk(new T.Scene().add(new T.Mesh(box,lead)));lead.onBeforeCompile(desktop);
 const cabinet=new T.Group(),vault=new T.Group(),inks=[];
 for(const name of ['Arcade_body','Arcade_trim','Vault_wall','Vault_black_metal','Vault_dark_steel','Vault_gold']){
  const m=material(name);inks.push(m);
  (name.startsWith('Vault')?vault:cabinet).add(new T.Mesh(box,m));
 }
 const pictured=['Arcade_invasion-marquee','Arcade_body','Vault_keypad_screen'].map(material);
 for(const m of pictured){m.map=source;cabinet.add(new T.Mesh(box,m));}
 const trim=material('Arcade_neon');
 cabinet.add(new T.Mesh(box,trim),new T.Mesh(box,inks[0]));
 printPhoneArcade(cabinet,vault);
 for(const m of inks){
  const page=compileInput();m.onBeforeCompile(page);
  assert.equal(page.fragmentShader,desktop.fragmentShader);
  assert.equal(page.vertexShader,desktop.vertexShader);
  assert.equal(m.version,1);
 }
 assert.equal(trim.version,0);
 for(const m of pictured){assert.equal(m.version,0);assert.equal(m.map,source);}
}

// Each bank has two cars with a shared back and its own orientation.
// Keep the inside faces, glass and non-passenger cars out of the print.
{
 const shell=new T.MeshStandardMaterial({name:'Lift_panel',map:new T.Texture()});
 shell.emissiveMap=shell.map;
 const glass=new T.MeshStandardMaterial({name:'Lift_glass'});
 const warm=new T.MeshStandardMaterial({name:'Lift_panel_warm'});
 const make=(id,m)=>{
  const car=new T.Group();
  for(const material of [glass,m]){
   const o=new T.Mesh(new T.BoxGeometry(.08,2.8,3.3),material);
   o.name='Car_wall';car.add(o);
  }
  return {spec:{id,car:{x:id.startsWith('forward-')?132:-132,width:3.3,depth:3.3,height:2.8}},car};
 };
 const service=make('aft-service',shell),fore=make('forward-port',warm);
 const clean=shell.customProgramCacheKey();
 hoistPlate({lifts:[service]});
 assert.equal(shell.customProgramCacheKey(),clean);
 assert.equal(warm.customProgramCacheKey(),clean);
 const port=make('aft-port',shell),other=make('aft-starboard',shell);
 const companion=make('forward-starboard',warm);
 const rides={lifts:[service,fore,companion,port,other]},art=shell.map;
 hoistPlate(rides);hoistPlate(rides);
 assert.equal(shell.customProgramCacheKey(),clean+'-aft-lift-back');
 assert.equal(glass.customProgramCacheKey(),clean);
 assert.equal(warm.customProgramCacheKey(),clean+'-forward-lift-back');
 assert.equal(warm.map,null);
 assert.equal(warm.emissiveMap,null);
 assert.equal(art,shell.map);assert.equal(art,shell.emissiveMap);
 assert.ok(shell.onBeforeCompile.keepsGeometry&&shell.onBeforeCompile.keepsPositions);
 const s=compileInput();shell.onBeforeCompile(s);
 assert(s.vertexShader.includes('dot(east,transformedNormal)<-.9'));
 assert(s.vertexShader.includes('-133.6500'));
 assert(s.fragmentShader.includes('if(vSaddle.x>=0.)'));
 assert.equal(s.fragmentShader.split('#include <colorspace_fragment>').length,2);
 const front=compileInput();warm.onBeforeCompile(front);
 assert(front.vertexShader.includes('dot(east,transformedNormal)>.9'));
 assert(front.vertexShader.includes('(133.6500)'));
 assert.equal(front.fragmentShader,s.fragmentShader);
 const clearance=front.vertexShader.match(/vSaddle=cover\?vec4\(uv,([.0-9]+),([.0-9]+)\)/);
 assert.match(s.vertexShader,/vec4\(uv,0\.,1\.\)/);
 assert.ok(clearance);
 const middle=1.4+Number(clearance[1]),radius=.525*Number(clearance[2]);
 assert.ok(middle-radius>1.03+.07,'chevron ring crosses the transom');
 assert.ok(middle+radius<2.17-2.03/8-.025,'chevron ring touches the deck board');
 assert.match(front.fragmentShader,/length\(arrows\)/);
 // Project the tip from the stairs across the nearest corner of a
 // 60 x 200 mm post at z = 600 mm, both sides of the centre.
 const squeeze=front.fragmentShader.match(/arrows\.x\*=vSaddle\.w<\.86\?([.0-9]+):1\.;/);
 const tip=.205*Number(clearance[2])/Number(squeeze[1]);
 for(const [x,z] of [[3.89,3.94],[3.93,3.98]]){
  const u=tip+(z-tip)*(1.90-1.65)/(x-1.65);
  assert.ok(u+.015<.6-.03,'mullion interrupts lift chevron');
 }
 assert(warm.onBeforeCompile.keepsGeometry&&warm.onBeforeCompile.keepsPositions);
 for(const [car,sign] of [[port,-1],[other,-1],[fore,1],[companion,1]]){
  const face=car.car.children[1].geometry;
  const {normal,position}=face.attributes;
  let hits=0;
  for(let i=0;i<position.count;i++){
   const x=car.spec.car.x+1.61*sign+position.getX(i);
   const shellFace=Math.abs(x-sign*133.65)<.012&&sign*normal.getX(i)>.9;
   if(shellFace)hits++;
   assert.equal(shellFace,sign*normal.getX(i)>0);
  }
  assert.equal(hits,4);
 }
}

// A lift is the first thing seen through a stair landing sign.
// Preserve the deck 1 directions. On the side faces, the arrow to
// the aft stair is relative to a viewer looking forward (+X).
{
 const plan={decks:Array.from({length:20},(_,i)=>({y:4*i-39.7}))};
 for(const bank of ['forward','aft'])for(const side of [-1,1]){
  const forward=bank==='forward',x=forward?141.3:-133,z=side*(forward?5.3:13.5);
  const polygon=[[x-3,z-2],[x+3,z-2],[x+3,z+2],[x-3,z+2]];
  const stair={id:bank+'_stairs_'+side,kind:'stairs',polygon};
  for(let deck=1;deck<=(forward?20:19);deck++){
   const sign=transitMount(plan,{...stair,deck});
   assert.equal(sign.yaw,forward?Math.PI/2:-Math.PI/2);
   assert.equal(sign.at[2],side*6);
   const y=sign.at[1]-plan.decks[deck-1].y;
   if(deck===1){
    assert.match(sign.label,/KEEL CLUB ↓/);
    assert.equal(sign.face,undefined);
    continue;
   }
   assert.equal(sign.face,'LIFT');
   assert.equal(sign.turnBack,forward);
   if(forward){
    assert.match(sign.label,/STAIRS BEHIND YOU$/);
    assert.ok(x>sign.at[0]);
    if(deck>=6)assert.ok(y+sign.width/8<2.45-.02);
   }else assert.equal(sign.label.includes(z<sign.at[2]?'←':'→'),true);
   assert.ok(y-sign.width/8>1.9);
  }
 }
}

// Only the phone retains the closed end at the foot of the forward
// flights. Prove both turn directions, storey addresses and the closest
// head-on approach. The two sides of the lobby share the numeral set.
{
 const stairs=[],bands=new Map(),decks=[];
 for(let deck=1;deck<=20;deck++){
  const y=-39.7+(deck-1)*4;
  decks.push({number:deck,y});
  bands.set(bandOf(y+.25),{deck});
  for(const side of [1,-1])for(const core of ['aft','forward']){
   stairs.push({id:core+'_stairs_'+side,x0:138.8,z0:side*5.3-2.5,z1:side*5.3+2.5,deck});
  }
 }
 const old=globalThis.document;
 let step;
 try{
  globalThis.document={createElement:()=>createCanvas(2,2)};
  const work=phoneStairReturns({decks,circulation:{stairs}},bands);
  do step=work.next();while(!step.done);
 }finally{if(old)globalThis.document=old;else delete globalThis.document;}
 const pages=step.value;
 assert.equal(pages.length,18*2*4);
 assert.equal(new Set(pages.map(p=>p.map)).size,4);
 assert.equal(new Set(pages.map(p=>p.o.geometry)).size,14);
 const codes=new Map();
 for(let i=0;i<pages.length;i+=4){
  const [frame,word,left,right]=pages.slice(i,i+4);
  const [x,y,z]=frame.printOrigin,level=frame.band.deck;
  assert.ok(level>=3);
  assert.equal(x,136.8);
  assert.equal(Math.abs(z),5.3);
  assert.equal(y,decks[level-1].y);
  const pts=frame.o.geometry.attributes.position;
  const onExit=Array.from({length:pts.count},(_,k)=>-pts.getZ(k))
   .filter(u=>Math.abs(Math.abs(u)-2.163)<1e-5);
  assert.equal(onExit.length,1);
  assert.equal(Math.sign(onExit[0]),Math.sign(z),'arrow turns to the open end');
  const towardStairs=Array.from({length:pts.count},(_,k)=>pts.getZ(k))
   .filter(u=>Math.abs(Math.abs(u)-1.224)<1e-5);
  assert.equal(towardStairs.length,1);
  assert.equal(Math.sign(towardStairs[0]),-Math.sign(z),'same opening seen from the other side');
  const letters=word.o.geometry.attributes;
  assert.ok(letters.position.getZ(0)<letters.position.getZ(1)&&letters.uv.getX(0)<letters.uv.getX(1));
  assert.ok(left.printOrigin[2]>z&&right.printOrigin[2]<z);
  for(const [j,page] of [left,right].entries()){
   const num=+String(level).padStart(2,'0')[j],g=page.o.geometry;
   if(!codes.has(num))codes.set(num,g);
   assert.equal(codes.get(num),g);
   assert.ok(Math.abs(g.attributes.uv.getX(0)-num%5/5-1/512)<1e-6);
  }
  for(const page of [frame,word,left,right]){
   assert.equal(page.band,frame.band);
   assert.equal(page.side,T.DoubleSide);
   assert.ok(page.printed&&!page.doors.length);
   const p=page.o.geometry.attributes.position;
   for(let j=0;j<p.count;j++){
    const lift=p.getX(j)<0;
    if(page===word)assert(lift);
    if(page===left||page===right)assert(!lift);
    const projection=lift?-.14-p.getX(j):p.getX(j);
    assert.ok(projection>(lift ? .008 : .010)&&BODY.radius-.12-projection>.211);
    assert.ok(p.getY(j)>0&&p.getY(j)<3.375);
    assert.ok(Math.abs(page.printOrigin[2]+p.getZ(j)-z)<2.57);
   }
  }
 }
 assert.equal(codes.size,10);
}

// Same service sheet on the mixed case and the readout. Neither the
// atmospheric glow elsewhere nor unrelated pictures get the counter print.
{
 installWalkCanvas(createCanvas);
 const panel=material('Walk_finish_3|6|0|0'),screen=material('Lounge_neon_glow');
 const deck=material('Walk_finish_8|0|0|0');
 const skin=material('Walk_finish_9|0|0|0'),slot=material('V2_public_recessed_light');
 const glass=material('Aquarium_glass'),wall=material('Walk_finish_8|0|2|0');
 const pigment=material('Lounge_mural_back');pigment.map=source;
 const merged=new T.Group(),band=new T.Group();band.name='Walk_band_16-18';
 merged.add(new T.Mesh(box,[panel]),new T.Mesh(box,[screen]),new T.Mesh(box,pigment));
 merged.add(new T.Mesh(box,[wall]),new T.Mesh(box,wall),new T.Mesh(box,[deck]),new T.Mesh(box,[skin]),new T.Mesh(box,[slot]));
 band.add(new T.Mesh(box,glass));
 const pos=new T.Float32BufferAttribute([0,1,0,.9,1,0,.2,1,.1],3);
 const glow=new T.BufferGeometry();glow.setAttribute('position',pos);
 glow.setAttribute('color',new T.Float32BufferAttribute(Array(9).fill(1),3));
 glow.setIndex([0,1,2]);
 const beam=new T.Mesh(glow,material('Lounge_additive_glow'));
 beam.position.set(-97.5,25,-34.7);band.add(beam);
 printPhoneBands({bands:new Map([['converger',band]])},merged);
 const c=compileInput(),s=compileInput();panel.onBeforeCompile(c);screen.onBeforeCompile(s);
 assert.match(c.fragmentShader,/counterPigment\(xy\)/);
 assert.match(s.fragmentShader,/972\.,1718\./);
 const soffit=compileInput(),lamp=compileInput();
 skin.onBeforeCompile(soffit);slot.onBeforeCompile(lamp);
 const beams=compileInput();deck.onBeforeCompile(beams);
 for(const v of [beams,soffit]){
  assert.ok(v.vertexShader.includes('position.y-28.04'));
  assert.ok(v.vertexShader.includes('position.y-32.04'));
 }
 assert.ok(soffit.fragmentShader.includes(pressurePanel));
 assert.equal(soffit.uniforms.inkScale,inkScale);
 assert.ok(soffit.fragmentShader.includes('abs(p.y-27.84)'));
 assert.doesNotMatch(soffit.fragmentShader,/float lens=/);
 assert.ok(lamp.fragmentShader.includes('abs(p.y-27.766)'));
 assert.match(lamp.fragmentShader,/float lens=/);
 assert.ok(!lamp.fragmentShader.includes(pressurePanel));
 const reef=compileInput(),face=compileInput();
 glass.onBeforeCompile(reef);wall.onBeforeCompile(face);
 assert.match(reef.fragmentShader,/#define PLATE_TANK/);
 assert.equal(face.fragmentShader.split('cameraPosition.x<-88.').length,2);
 assert.equal(face.vertexShader.split('transformed.x-=.009;').length,2);
 assert.equal(c.uniforms.serviceSheet.value,s.uniforms.serviceSheet.value);
 assert.equal(c.uniforms.serviceSheet.value.image.width,1024);
 assert.equal(pigment.version,0);
 assert.ok(Math.abs(glow.attributes.color.getX(0)-.1)<1e-5);
 assert.equal(glow.attributes.color.getX(1),1);
}

// The far outboard cabin faces lose enough precision in ship coordinates
// to cross the shade cut. Exercise the mapped family too, in the actual
// injection order used by the standard shader.
const fitted=material('Ship_fitted_furniture_and_stairs');
fitted.map=new T.Texture();
installHardwareInk(new T.Scene().add(new T.Mesh(box,fitted)));
const out=compileInput();
fitted.onBeforeCompile(out);
assert.match(out.fragmentShader,/^#define PLATE_NATIVE\b/);
assert.match(out.fragmentShader,/#if .*defined\(PLATE_NATIVE\)[^#]*?dFdx\(vViewPosition\),dFdy\(vViewPosition\)/);
assert.equal(out.uniforms.buffetPen,undefined);
// A single neutral stock for the flat web and bevel in White Refit.
// Exercise every texel between the UV limits, including the far corners.
{
 const tile=createCanvas(8,8);
 fixtureAtlas(tile).dispose();
 const [u,v]=fixtureUV('White Refit','metal',0,1),[r,b]=fixtureUV('White Refit','metal',1,0);
 const {data}=tile.getContext('2d').getImageData(Math.round(u*tile.width),Math.round((1-v)*tile.height),
  Math.round((r-u)*tile.width),Math.round((v-b)*tile.height));
 assert.ok(data.length>0);
 const chip=new T.Color().setRGB(data[0]/255,data[1]/255,data[2]/255,T.SRGBColorSpace);
 assert.ok(chip.g<1.1*Math.max(chip.r,chip.b),'keep clear of the green threshold');
 assert.ok(.25*chip.r+.6*chip.g+.15*chip.b>.32,'the shaded side is lavender');
 for(let i=4;i<data.length;i++)assert.equal(data[i],data[i%4],'no grain on a metal return');
}
// The two framed pictures share an atlas and a draw with enamel.
// Probe every fitted tile at its corners and centre. A palette key
// or a whole-row exemption would let adjacent textiles through too.
assert.equal(cabinPrintAreas.length,2);
for(const {centre} of cabinPrintAreas)assert.ok(out.fragmentShader.includes(`vMapUv-vec2(${centre})`));
for(const tile of equipmentNames)for(const s of [0,.5,1])for(const t of [0,.5,1]){
 const uv=fixtureUV('White Refit',tile,s,t);
 const original=cabinPrintAreas.some(({centre,reach})=>uv.every((v,i)=>Math.abs(v-centre[i])<reach[i]));
 assert.equal(original,tile==='garnet'||tile==='nocturne',tile);
}
scene.updateMatrixWorld(true);eye.updateMatrixWorld();
runs.around(eye,()=>{
 for(const o of towers)renderer.renderBufferDirect(eye,scene,o.geometry,o.material,o,null);
});
assert.deepEqual(calls,[3],'the tower palette must stay in one command after printing');
kinds.around(eye,()=>{
 scene.onBeforeRender(renderer,scene,eye,null);
 assert(!cabins.some(o=>o.visible),'the printed floor must not force handles and caps out of their batch');
 assert.deepEqual(scene.children.filter(o=>o.visible&&o.userData.cabinBatch).map(o=>o._multiDrawCount).sort(),[2,3]);
});
assert(cabins.every(o=>o.visible));
const proxies=cabins.map(o=>new T.Mesh(box,o.material));
scene.add(...proxies);scene.updateMatrixWorld(true);
await runs.offer([{parts:proxies}]);
calls.length=0;
runs.around(eye,()=>{
 for(const o of proxies)renderer.renderBufferDirect(eye,scene,o.geometry,o.material,o,null);
});
assert.deepEqual(calls,[2,3],'the atrium room views use the same two families');
console.log('OK • 3 tower rows in one palette, 5 cabin rows in two shaders, private hooks retained');
