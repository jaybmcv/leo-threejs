import assert from 'node:assert/strict';
import {createShipLife,dutyStops} from '../src/walk/ship-life.js';
import * as T from 'three';
import {loadImage,createCanvas} from '@napi-rs/canvas';
import fs from 'node:fs';
import {createDLCat} from '../src/vendor/cosmo/DLCat.js';
import layout from '../src/plan/selected-layout.js';
import {phase6Programme} from '../src/v2/phase6-programme.js';
import {PICKUP} from '../src/walk/atrium-provisions.js';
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

// Preparing the starting duties must leave the actors out of the scene.
// The first visible frame should bind the same maps and versions.
const bodyMaps=()=>life.shaderRoots.map(root=>{
 const maps=new Set();
 root.traverse(o=>{if(o.isSkinnedMesh&&o.material?.name==='body')maps.add(o.material.map);});
 assert.equal(maps.size,1);
 const [map]=maps;return [map.uuid,map.version];
});
const hall=life.stops[0];
eye.set(hall.x,hall.y,hall.z+3);
life.prepare(eye);
for(const root of life.shaderRoots)assert.equal(root.parent,null);
const prepared=bodyMaps();
life.prepare(eye);assert.deepEqual(bodyMaps(),prepared);
visit(hall);assert.deepEqual(bodyMaps(),prepared);
for(const root of life.shaderRoots)assert.equal(root.parent,life.root);

// Measure the posed joints in the prop's own frame. Visit each real deck
// anchor, including the same role handed off to the other performer.
const point=(o,x=0,y=0,z=0)=>o.localToWorld(new T.Vector3(x,y,z));
function checkContact(actor,stop){
 const find=name=>actor.getObjectByName(name);
 const role=stop.role,book=find('Carried book'),tablet=find('Carried tablet');
 const roll=find('Carried roll'),cup=find('Carried coffee'),prop=cup||roll||book||tablet;
 const handles=[],feet=[];
 actor.traverseVisible(o=>{
  if(/^Carried (baton|weight)$/.test(o.name))handles.push(o);
  if(o.isSkinnedMesh&&o.material.name.startsWith('shoes'))feet.push(o);
 });
 assert.equal(feet.length,2);
 for(const shoe of feet){
  const v=new T.Vector3();let low=Infinity;
  for(let i=0;i<shoe.geometry.attributes.position.count;i++){
   shoe.getVertexPosition(i,v).applyMatrix4(shoe.matrixWorld);low=Math.min(low,v.y-stop.y);
  }
  assert(Math.abs(low)<.006,role+' sole offset '+low);
 }
 if(handles.length)assert.equal(handles.length,2);
 if(!prop&&!handles.length)return;
 let min=Infinity,max=-Infinity,withdrawn=false;
 for(let i=0;i<=260;i++){
  update();
  for(const o of handles){
   const side=o.parent.name.at(-1),s=side==='L'?1:-1;
   const axis=o.name==='Carried weight'?'x':'y';
   const hand=find('hand'+side),grip=o.worldToLocal(point(hand,s*.034,.084,0));
   assert(grip.length()<.001,role+' handle slipped');
   const knuckle=o.worldToLocal(point(find('f_middle02'+side)));
   knuckle[axis]=0;
   assert(knuckle.length()<.054,role+' uncurl');
   if(axis==='y'){
    const tip=actor.worldToLocal(point(o,0,.34,0));
    assert(tip.x*s>.259,role+' baton crosses face');
   }
  }
  if(!prop)continue;
  let gap;
  if(cup||roll){
   const palm=roll?point(find('handR'),-.063,.084,.014):point(find('handL'),.063,.084,.016);
   const reach=palm.distanceTo(point(prop));
   if(role!=='service')assert(reach<.002,role+' reach');
   if(role==='service'){
    const base=point(cup,0,-.0625,0),cafe=stalls.find(s=>s.text==='COFFEE');
    gap=base.y-stop.y-PICKUP.y;
    assert(gap>-.002,'cup through counter');
    if(reach>.002){
     assert(base.distanceTo(new T.Vector3(cafe.x+PICKUP.x,cafe.y+PICKUP.y,cafe.z+PICKUP.z))<.001,'released off coaster');
     if(reach>.17)withdrawn=true;
    }
   }else{
    const edge=cup?point(prop,0,.067,-.052):point(prop,0,0,-.059);
    gap=edge.distanceTo(point(find('spine006'),0,.09,.249));
   }
  }else{
   const finger=prop.worldToLocal(point(find('f_index03R'),0,.019,0));
   const support=prop.worldToLocal(point(find('f_middle03L'),0,.019,0));
   assert(Math.abs(support.x)<.15&&support.y<.001&&support.y>-.04,role+' supporting hand');
   if(book){
    const page=find('Turning leaf');
    gap=finger.distanceTo(pointInPage(page,finger.z));
   }else{
    gap=finger.y-.02;
    assert(gap>=0,'finger through screen');
   }
  }
  min=Math.min(min,gap);max=Math.max(max,gap);
 }
 if(role==='service')assert(withdrawn);
 if(prop)assert(min<(book?.017:.007)&&max>.034,role+' contact and release '+min+' / '+max);
}
function pointInPage(page,z){
 return new T.Vector3(-.094,0,z).applyQuaternion(page.quaternion).add(page.position);
}
const counts=new Set();
for(const stop of life.stops){
 visit(stop);
 const actor=scene.getObjectByName('Duty '+stop.role);
 assert(actor,stop.role);checkContact(actor,stop);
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
// Both of these stops reuse slot zero. Leave the lake in mid-sip.
const lakeGuest=life.stops.find(s=>s.role==='listener'&&s.slot===0);
visit(lakeGuest);
const sharedCup=scene.getObjectByName('Carried coffee');
for(let i=0;i<265&&sharedCup.rotation.x>-.3;i++)update();
assert(sharedCup.rotation.x<-.3,'caught mid-sip');
const mist=scene.getObjectByName('Market / espresso steam');
visit(life.stops.find(s=>s.role==='service'));assert(mist.visible);
assert.equal(scene.getObjectByName('Carried coffee').rotation.x,0,'cup upright after changing roles');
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
console.log('PASS',counts.size,'roles on two rigs, sole, grip and muzzle contact, market, foliage, shadows, detail, culling, reduced motion and teardown');
