import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {createCatTree,createNosePark} from '../src/walk/cat-tree.public.js';
import {dressToybox} from '../src/walk/toybox-stitch.js';
import {keyAt} from '../src/walk/light-sources.js';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {ShaderLib} from 'three';

installWalkCanvas(createCanvas);
const tree=createCatTree(null),park=createNosePark(null);
const key=keyAt(163.4,-19.7,0);
assert(key.id==='toybox'&&key.tone==='lavender');
assert.equal(keyAt(192,-19.7,-25),key);
assert.equal(keyAt(192,-15.7,-25),undefined);
assert.equal(keyAt(0,-19.7,0).id,'promenade');
const before=[];
for(const {group,solid,seats} of [tree,park])for(const root of [group,solid,seats]){
 root.traverse(o=>{
  if(o.isMesh)before.push([o,o.geometry,o.material,o.parent,o.matrix.clone(),o.geometry.attributes.position.count]);
 });
}
const pond=park.group.getObjectByName('Toybox_park_pond').material;
const hook=pond.onBeforeCompile,water=pond.color.clone();
dressToybox(tree.group,park.group);
assert(pond.onBeforeCompile===hook&&pond.emissive.equals(water)&&pond.transparent);
for(const [o,g,m,parent,x,n] of before){
 assert(o.geometry===g&&o.material===m&&o.parent===parent&&o.matrix.equals(x)&&n===o.geometry.attributes.position.count,o.name);
}
function ink(g,name){
 const m=g.group.getObjectByName(name)?.material;
 const sh={...ShaderLib.standard,uniforms:{}};
 m.onBeforeCompile(sh);
 assert(m.onBeforeCompile.desktopRigid);
 for(const source of [sh.vertexShader,sh.fragmentShader]){
  assert.doesNotMatch(source,/\S[^\n]*#(?:define|include) /,name+' preprocessor must start on a fresh line');
 }
 return sh;
}
const a=ink(park,'Toybox_park_body'),b=ink(tree,'Cat_tree_body');
ink(tree,'Cat_tree_dens');
assert(!a.fragmentShader.includes('feltNoise')&&!b.fragmentShader.includes('feltNoise'));
const plate=a.uniforms.parkPlate.value;
assert.equal(b.uniforms.parkPlate.value,plate);
assert.equal(ink(park,'Toybox_park_lawn').uniforms.parkPlate.value,plate);
const {data,width,height}=plate.image;
const mark=(x,z)=>data[Math.floor((z+64)*height/128)*width+Math.floor((x-144)*width/96)];
assert.equal(mark(163.45,3.1),255,'ink foot of arch');
assert.equal(mark(163.45,-3.1),255,'ink foot of arch');
assert.equal(mark(165.1,-1.06),172,'projected park name');
assert.equal(mark(160,0),0,'clear approach');
assert.equal(data.byteLength,1536*2048,'the shadow edge needs no extra texture');
assert.deepEqual(Array.from(new Set(data)).sort((a,b)=>a-b),
 [0,25,49,74,98,123,147,172,255],'area coverage plus the solid foot');
assert(b.vertexShader.includes('trunkPanel(parkPoint)'));
assert(!a.vertexShader.includes('trunkPanel(parkPoint)'));
assert.equal(mark(161,10),172,'pavilion roof');
assert.equal(mark(180,-25),255,'red yarn rests on lawn');
assert(mark(192,-25.7),'tea basket');
for(const name of ['Toybox_park_balloon','Toybox_park_koi']){
 const m=park.group.getObjectByName(name),old=m.instanceMatrix.array.slice();
 park.update(.1);
 assert(old.some((x,i)=>x!==m.instanceMatrix.array[i]),name+' stopped');
}
console.log('Park and Great Cat Tree keep '+before.length+' mesh bindings including seats and solids. One shared shade mask. Gate, pavilion, yarn, tea and motion pass.');
