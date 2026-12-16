import assert from 'node:assert/strict';
import {createShipLife,dutyStops} from '../src/walk/ship-life.js';
import * as T from 'three';
import {loadImage,createCanvas} from '@napi-rs/canvas';
import fs from 'node:fs';
import {createDLCat} from '../src/vendor/cosmo/DLCat.js';
import layout from '../src/plan/selected-layout.js';
import {phase6Programme} from '../src/v2/phase6-programme.js';
import {furnishArcade} from '../src/walk/atrium-market.js';
import {installWalkCanvas} from '../src/walk/canvas.js';

const source=fs.readFileSync('src/vendor/cosmo/DLCat.js','utf8');
T.Cache.enabled=true;
for(const image of JSON.parse(source.match(/var images = (.*);/)[1]))T.Cache.add('image:'+image.dataUri,await loadImage(image.dataUri));

globalThis.document={createElement:()=>createCanvas(1,1)};
installWalkCanvas(createCanvas);
const stalls=[];
const parts=phase6Programme(layout,{atriumOnly:true}).parts.filter(p=>p.room==='atrium6-food');
furnishArcade(new T.Group(),new T.Group(),parts,{value:0},stalls);
assert.deepEqual(stalls.map(s=>s.text).sort(),['BAKERY','BREAD','COFFEE','TEA']);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,16/9,.05,180);
const canopy=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial());
canopy.name='Garden / shade canopy';scene.add(canopy);
const original=canopy.material;
let created=0;
const factory=async opts=>{created++;return createDLCat(opts);};
const life=await createShipLife(scene,layout,stalls,factory);
assert.notEqual(canopy.material,original);
assert(!dutyStops(layout,[]).some(s=>s.role==='service'));
const eye=new T.Vector3(),target=new T.Vector3();
const update=(dt=.05,enabled=true)=>{
 life.update(dt,eye,camera,enabled);scene.updateMatrixWorld(true);
};
const visit=s=>{
 target.set(s.x,s.y,s.z);eye.copy(target);eye.z+=3;
 camera.position.copy(eye);camera.position.y+=1.5;
 target.y+=1;camera.lookAt(target);update();
};
const counts=new Set();
for(const stop of life.stops){
 visit(stop);
 const actor=scene.getObjectByName('Duty '+stop.role);
 assert(actor,stop.role);
 const head=actor.getObjectByName('spine006'),start=head.quaternion.clone();
 for(let i=0;i<22;i++)update();
 assert(start.angleTo(head.quaternion)>1e-4,stop.role+' gaze');
 let skinned=0;
 actor.traverseVisible(o=>{
  assert(o.matrixWorld.elements.every(Number.isFinite),o.name);
  if(o.isSkinnedMesh)skinned++;
  if(o.name.startsWith('Carried ')){
   const v=o.getWorldPosition(new T.Vector3());
   assert(v.y>stop.y+.35&&v.y<stop.y+1.7,stop.role+' grip');
   assert(Math.hypot(v.x-stop.x,v.z-stop.z)<.75,stop.role+' reach');
  }
 });
 assert.equal(skinned,4);
 const active=life.root.children.filter(o=>o.name.startsWith('Duty '));
 assert(active.length<=2);
 let n=0;life.shadows({cast(){n++;}});assert.equal(n,active.length);
 counts.add(stop.role);
}
assert.equal(created,2);
assert.equal(counts.size,10);
visit(life.stops[0]);assert(scene.getObjectByName('Carried coffee'));
assert(!scene.getObjectByName('Carried weight'),'props do not travel between roles');
eye.set(life.stops[0].x,life.stops[0].y,life.stops[0].z);update();
assert(!scene.getObjectByName('Duty speaker'),'clear space for the passing walker');
const mist=scene.getObjectByName('Market / espresso steam');
visit(life.stops.find(s=>s.role==='service'));assert(mist.visible);
const board=scene.getObjectByName('Shuttle dispatch / systems board');
visit({x:184,y:-35.7,z:-50});assert(board.visible);
const display=board.children[0].material.map,version=display.version;
for(let i=0;i<6;i++)update();assert(display.version>version);
update(.05,false);assert(!life.root.visible);
life.shadows({cast(){assert.fail('disabled shadow');}});
eye.set(0,0,0);update();assert(!mist.visible);assert.equal(life.root.children.filter(o=>o.visible).length,0);
visit(life.stops[0]);camera.lookAt(camera.position.clone().add(new T.Vector3(0,0,1)));update();
assert.equal(life.root.children.filter(o=>o.visible).length,0,'behind camera');
life.dispose();assert.equal(canopy.material,original);assert(!life.root.parent);
const still=await createShipLife(scene,layout,stalls,factory,{still:true});
assert.equal(canopy.material,original);
assert(!still.root.getObjectByName('Market / espresso steam'));
camera.lookAt(target);still.update(.04,eye,camera,true);
const head=scene.getObjectByName('Duty speaker').getObjectByName('spine006');
const fixed=head.quaternion.clone();still.update(.05,eye,camera,true);
assert(fixed.equals(head.quaternion));still.dispose();
console.log('PASS',counts.size,'roles on two rigs, poses, props, market, foliage, shadows, detail, culling, reduced motion and teardown');
