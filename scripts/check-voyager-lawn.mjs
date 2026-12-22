import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import * as T from 'three';
import layout from '../src/plan/selected-layout.js';
import {atriumFloorGeometry,atriumFloorMaterial} from '../src/v2/atrium-surfaces.js';
import {addPhase6Architecture} from '../src/v2/atrium-architecture.js';
import {separateAtriumPaving} from '../src/v2/facade.js';
import {phase6ParkPath} from '../src/plan/atrium-v2.js';
import {contains} from '../src/plan/geometry-v2.js';
import {phase6Programme} from '../src/v2/phase6-programme.js';
import {geometryKept} from '../src/v2/shader-hooks.js';
import {createVoyagerLawn,lawnSampler,lawnBlocker,shadeLawn} from '../src/v2/voyager-lawn.js';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {lawnCoverage} from '../src/walk/atrium-paving.js';
import {installCornerShade} from '../src/walk/corner-shade.js';

const d=layout.decks[5],y=d.y+.006;
const root=new T.Group(),deck=new T.Group(),facade=new T.Group(),scene=new T.Scene(),far=new T.Group();
const slab=new T.Mesh(atriumFloorGeometry(d.slab.outline,d.slab.holes.map(h=>h.polygon),d.y,d.atrium.outline),atriumFloorMaterial.clone());
slab.name='Deck_slab';deck.userData.number=6;root.add(deck);deck.add(slab);
installWalkCanvas(createCanvas);
addPhase6Architecture({root},facade,layout);
const floor=facade.getObjectByName('P6_atrium_floor_actual'),geometry=floor.geometry,original=geometry.attributes.position.array.slice();
const ship={facade,v2DistantArchitecture:far};scene.add(facade);
assert.equal(floor.matrixAutoUpdate,false,'the facade keeps a fixed local matrix like the prepared walk');
separateAtriumPaving(ship);
assert(Math.abs(floor.matrixWorld.elements[13]-.006)<1e-6,'lawn setup sees the separated floor before the first render');
const distant=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true}));distant.matrix.copy(floor.matrixWorld);distant.matrixAutoUpdate=false;far.add(distant);
const planting=facade.getObjectByName('P6_atrium_gardens').userData.lawnPlanting;
assert(planting.length>100,'garden mesh carries individual shrub and small tree clearances');
// Match the public layout, which intentionally carries no authoring skin charts.
const runtime=structuredClone(layout);runtime.hullPrototypes.prototypes=runtime.hullPrototypes.prototypes.map(({id,ownerId,kind,deck,polygon,chart,rect,floorHoles})=>({id,ownerId,kind,deck,polygon,chart:{origin:chart.origin},rect,floorHoles}));
const full=phase6Programme(layout),local=phase6Programme(runtime,{atriumOnly:true});
for(const name of ['parts','beds'])assert.deepEqual(local[name],full[name].filter(p=>p.deck===6&&p.room.startsWith('atrium6-')),'runtime clearances match the full atrium programme');
const {bins,sample}=lawnSampler(floor,y),blocked=lawnBlocker(runtime,planting);
// The released layout strips deck.corridors. The circulation lines survive.
// Probe both sides of both cabin aisles where the grass lies under a door.
const wings=runtime.circulation.corridors.filter(o=>o.deck===6&&o.kind==='wing');
assert(wings.length);
for(const {id,width,points:[[x,z],[endX,endZ]]} of wings){
 assert.equal(x,endX);
 for(let i=0;i<=20;i++)for(const dx of [0,width/2,-width/2]){
  assert(blocked(x+dx,z+(endZ-z)*i/20),id+' has grass inside the walking lane');
 }
}
for(const c of runtime.cabins.filter(o=>o.deck===6&&o.row==='wing')){
 assert(blocked(c.x,c.z)&&c.polygon.every(([x,z])=>blocked(x,z)),c.id+' cabin or threshold has blades');
}
for(const [x,z] of [[-57.94,-41],[-12,-42]]){
 assert(sample(x,z),'expected the underlying park turf');
 assert(blocked(x,z),'covered turf must not spawn blades');
}
for(const [x,z] of [[-67,-37],[-48,-40]]){
 assert(sample(x,z)&&!blocked(x,z),'free grass at the shoulder of the wing');
}
assert(sample(-88.33,-8.57)&&!blocked(-88.33,-8.57),'grass reaches the lawn by the sign');
for(const [x,z] of [[-24.95,-20.99],[-24.78,-18.5],[-34,-29.5]])assert(sample(x,z)&&!blocked(x,z),'open lawn reaches the path shoulders and the grove');
for(const [x,z] of [[-84,0],[-84,-5],[-96,-8.57],[0,0]])assert.equal(sample(x,z),0,'paving and border stay clear');
const path=phase6ParkPath();for(const [x,z] of path.slice(1,path.length/2-1))assert.equal(sample(x,z+1.2),0,'the winding path stays clear');
assert(blocked(-86,-8.8)&&blocked(-82,-8.8),'both sign posts stay clear');
assert(blocked(-50,-27)&&blocked(-37.5,-30.5),'tree and flower beds stay clear');
assert(planting.every(([x,z])=>blocked(x,z)),'decorative shrub bases stay clear');
let level='high';const lawn=createVoyagerLawn(ship,scene,runtime,{getQuality:()=>level}),camera=new T.PerspectiveCamera(),m=new T.Matrix4();
let inspected=0;
for(const [x,z] of [[-24.95,-20.99],[-88.33,-8.57],[-65,-10],[-40,-35],[-80,44],[12,44],[15,-7]]){
 camera.position.set(x,y+1.7,z);lawn.update(camera,1000+inspected);let nearest=Infinity;
 assert(lawn.mesh.count>0&&lawn.mesh.count<=lawn.stats.capacity);assert(lawn.mesh.userData.noCollide);
 for(let i=0;i<lawn.mesh.count;i++){
  lawn.mesh.getMatrixAt(i,m);const e=m.elements,px=e[12],pz=e[14];
  assert(Math.abs(e[13]-y)<.00001);assert(sample(px,pz)&&!blocked(px,pz),'every tuft stays on lawn and outside planted beds/fittings');
  assert(!contains(path,[px,pz]),'the winding path contains no blade roots');
  assert(Math.hypot(px-x,pz-z)<=20.01,'only nearby grass is submitted');inspected++;
  nearest=Math.min(nearest,Math.hypot(px-x,pz-z));
 }
 if(x===-24.95)assert(nearest<.35,'blades reach the reported spot on the separated facade');
}

// Check every open square metre of both lawn tones, using a nearby camera for each group.
const groups=new Map(),coverage=new Map(),open=(x,z)=>sample(x,z)&&!blocked(x,z);
for(const k of bins.keys()){
 const [bx,bz]=k.split(',').map(Number);
 for(let x=bx*4+.5;x<(bx+1)*4;x++)for(let z=bz*4+.5;z<(bz+1)*4;z++){
  if(![-.3,0,.3].every(dx=>[-.3,0,.3].every(dz=>open(x+dx,z+dz))))continue;
  const gx=Math.floor(x/12)*12,gz=Math.floor(z/12)*12,key=gx+','+gz;
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push([x,z]);
 }
}
let sweepTime=150000;
for(const [key,sites] of groups){
 const [x,z]=key.split(',').map(Number);camera.position.set(x+6,y+1.7,z+6);lawn.update(camera,sweepTime);sweepTime+=100;
 const roots=new Map();
 for(let i=0;i<lawn.mesh.count;i++){
  lawn.mesh.getMatrixAt(i,m);const px=m.elements[12],pz=m.elements[14],cell=Math.floor(px)+','+Math.floor(pz);
  if(!roots.has(cell))roots.set(cell,[]);roots.get(cell).push([px,pz]);
 }
 for(const [px,pz] of sites){
  const rootsHere=roots.get(Math.floor(px)+','+Math.floor(pz))||[];
  assert(rootsHere.some(([x,z])=>Math.hypot(x-px,z-pz)<.25),`open lawn at ${px},${pz} has nearby tufts`);
  const tone=sample(px,pz);coverage.set(tone,(coverage.get(tone)||0)+1);
 }
}
assert.equal(coverage.size,2,'the park and other Deck 6 lawns are both covered');
assert([...coverage.values()].every(n=>n>100),'coverage spans each lawn tone');
assert.equal(lawn.mesh.geometry.attributes.position.count/3,3,'three simple blades per tuft');
assert.equal(scene.children.length,2,'one instanced draw in addition to the facade');

// The boulevard edge has both shaded and sunlit grass in the two views over the lawn.
const shadeAlpha=lawn.mesh.geometry.attributes.lawnShadeAlpha,ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
const decal=facade.getObjectByName('P6_atrium_tree_shade');
for(const [x,z] of [[-23.82,-4.8],[-47,-4]]){
 camera.position.set(x,y+1.7,z);lawn.update(camera,200000);let shaded=0,sunlit=0;
 for(let i=0;i<lawn.mesh.count;i++){
  lawn.mesh.getMatrixAt(i,m);const px=m.elements[12],pz=m.elements[14],alpha=shadeAlpha.getX(i);
  if(Math.abs(px-x)>6||pz< -10||pz> -5)continue;
  ray.ray.origin.set(px,y+1,pz);const hits=ray.intersectObject(decal,false);
  if(!hits.length){assert.equal(alpha,0,'grass outside the decals keeps its sunlit colour');sunlit++;}
  if(alpha>.2){assert(hits.length,'shaded tufts sit under the same decals as the ground');shaded++;}
 }
 assert(shaded>20&&sunlit>20,'tufts pick up shade near the boulevard planters and stay clear beyond it');
}
camera.position.set(15,y+1.7,-7);
level='performance';for(let n=0;n<100;n++)lawn.update(camera,200000+n*100);assert.equal(lawn.mesh.visible,false,'Performance drops blades');
level='balanced';for(let n=0;n<100;n++)lawn.update(camera,220000+n*100);assert(lawn.mesh.visible);assert(lawn.mesh.count<13000,'Balanced reduces grass range');
const phoneScene=new T.Scene();createVoyagerLawn(ship,phoneScene,layout,{phone:true});assert.equal(phoneScene.children.length,0,'phones allocate no blades');
assert(floor.material.userData.voyagerLawn&&distant.material.userData.voyagerLawn,'near and far floor get procedural grass');
assert(geometryKept(floor.material)&&!geometryKept(lawn.mesh.material),'floor shading retains its occlusion contract; shrinking blades stay dynamic');
const cornerScene=new T.Scene(),blades=lawn.mesh.material,plain=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:blades.roughness});
for(const material of [blades,plain])cornerScene.add(new T.InstancedMesh(lawn.mesh.geometry,material,1));
installCornerShade(cornerScene);
assert(blades.onBeforeCompile.cornerShade&&plain.onBeforeCompile.cornerShade,'the public corner shading wraps both materials');
assert.notEqual(blades.customProgramCacheKey(),plain.customProgramCacheKey(),'blades keep their own program after corner shading');
const {vertexShader,fragmentShader}=T.ShaderLib.standard,bladeShader={vertexShader,fragmentShader,uniforms:{}};
blades.onBeforeCompile(bladeShader);
assert(bladeShader.vertexShader.includes('smoothstep(lawnRadius')&&bladeShader.fragmentShader.includes('normal *= faceDirection'),'the blade program keeps the distance fade and upward lighting');
assert(Math.abs(bladeShader.uniforms.lawnShadeY.value-d.y-.016)<1e-5,'the projected shade starts at the decal plane');
assert(bladeShader.fragmentShader.includes('gl_FragColor.rgb=mix(gl_FragColor.rgb,shade,vLawnShade.x)'),'blade shading blends the decal over the lit grass');
const bladeColours=lawn.mesh.geometry.attributes.color;
assert(bladeColours.getX(0)<.8&&bladeColours.getX(2)>1,'the blades have visible root-to-tip shading');
assert(/vColor\.rgb=instanceColor\*mix\(vec3\([.\d]+\),color,growth\)/.test(bladeShader.vertexShader),'the root-to-tip colour contrast recedes with blade height');
lawnCoverage(lawn.mesh);
const tuft={vertexShader,fragmentShader,uniforms:{}};
blades.onBeforeCompile(tuft);
assert(blades.transparent&&blades.forceSinglePass&&!blades.depthWrite,'a single colour draw with no broken tips in the contour');
assert(tuft.vertexShader===bladeShader.vertexShader&&tuft.fragmentShader.includes('vLawnShade.x')&&tuft.fragmentShader.includes('widthM'),'only coverage changes, leaving the growth, lighting and shading in place');
for(const mat of [floor.material,distant.material]){
 const source=mat.isMeshBasicMaterial?T.ShaderLib.basic:T.ShaderLib.standard,shader={vertexShader:source.vertexShader,fragmentShader:source.fragmentShader,uniforms:{}};
 mat.onBeforeCompile(shader);assert(shader.vertexShader.includes('vLawnMask'));assert(shader.fragmentShader.includes('grainFade'));
 assert(!shader.vertexShader.includes('y--'),'negative deck height produces valid subtraction');
 for(const copy of [mat.clone(),new T.MaterialLoader().parse(mat.toJSON())]){
  assert(copy.userData.voyagerLawn,'the saved diagnostic marker survives cloning and prepared loading');
  const before={vertexShader:source.vertexShader,fragmentShader:source.fragmentShader,uniforms:{}};copy.onBeforeCompile(before);
  assert(!before.fragmentShader.includes('grainFade'),'material serialization does not preserve shader functions');
  shadeLawn(copy,y);const hook=copy.onBeforeCompile;shadeLawn(copy,y);assert.equal(copy.onBeforeCompile,hook,'runtime installation is idempotent');
  const after={vertexShader:source.vertexShader,fragmentShader:source.fragmentShader,uniforms:{}};copy.onBeforeCompile(after);
  assert(after.vertexShader.includes('vLawnMask')&&after.fragmentShader.includes('grainFade'),'restored materials reinstall lawn grain and patches');
  assert(geometryKept(copy),'restored floor shading still keeps its geometry');
 }
}
assert.deepEqual(geometry.attributes.position.array,original,'render dressing never changes floor geometry');
console.log(`Voyager lawn: ${inspected} instances and ${[...coverage.values()].reduce((a,b)=>a+b,0)} open plots checked across Deck 6; shared tree shade, clear paths, beds and fittings; one draw, phone/low settings and unchanged floor.`);
