import assert from 'node:assert/strict';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {fixtureLightMap,practicalMaps} from '../src/walk/ship-practical-lighting.js';
import {installCornerShade} from '../src/walk/corner-shade.js';
import {lightRows} from '../src/walk/terminal-light.js';
import {gardenAt,catwalkHalfSpan} from '../src/v2/deck-two-landmark-plan.js';

const center=[-115,-35.7,-52.5175106],rooms=new Map([['d02-arrival-1',{center}]]);
const controls=[[5,12,27,1,.93],[16,42,18,2,.65,1]];
const plain=fixtureLightMap([],rooms,controls).map;
assert.equal(plain.userData.lounge,undefined);
globalThis.document={createElement(tag){assert.equal(tag,'canvas');return createCanvas(1,1);}};
const map=fixtureLightMap([],rooms,controls).map;
assert.deepEqual(map.image.data.subarray(0,plain.image.data.length),plain.image.data);
assert.equal(map.image.height,plain.image.height+lightRows);
assert.equal(map.image.width,plain.image.width);
assert.equal(fixtureLightMap([],new Map(),controls).map.image.height,plain.image.height);
const sample=(x,z,channel=0)=>{
 const ix=Math.floor((x+160)*16)+(channel>>1)*1280;
 const iy=Math.floor((z+80)*16)+plain.image.height;
 return map.image.data[(iy*map.image.width+ix)*2+(channel&1)];
};
for(const s of [-1,1]){
 assert.ok(sample(gardenAt[0]+s*catwalkHalfSpan,gardenAt[1])>204);
 assert.ok(sample(gardenAt[0],gardenAt[1]+s*catwalkHalfSpan)<4);
}
assert.ok(sample(-117.5,center[2]+2.2)>204);
assert.ok(sample(-130,center[2])<4);
assert.ok(sample(-134.57,center[2]-1.9,3)>200);
// The asymmetric daylight reaches the approach but stops well before
// the windows, the entrance and the aisle on the opposite side.
const at=(x,z,channel)=>sample(center[0]+x,center[2]+z,channel);
// Measure the whole compass, since some points sit in leaf shadow.
let compassLit=0;
for(let x=-16;x<-13;x+=.125)for(let z=-1.5;z<1.5;z+=.125)if(at(x,z,1)>200)compassLit++;
assert.ok(compassLit>50,'open light beside the compass');
for(const [x,z] of [[-20,0],[-9,-6],[-9,8],[3,0]])assert.equal(at(x,z,1),0);
// Both shadow and a bright opening must remain under the canopy. Allow
// for rasterizer differences at the edges of the individual leaves.
let lit=0,shadow=0;
for(let x=-12;x<-5;x+=.125)for(let z=0;z<4;z+=.125){
 const beam=at(x,z,1);
 if(beam<45)shadow++;
 if(beam>200)lit++;
}
assert.ok(shadow>100&&lit>100,'dappled light over the main walk');
for(const [x,z,r] of [[-13,-9.5,1.2],[-2.5,2.2,2]]){
 const spill=d=>at(x-r-d,z,2);
 assert.ok(spill(.78)>150&&spill(.78)>spill(1.3)&&spill(1.3)>spill(2.2),'plinth falloff');
}
assert.deepEqual(fixtureLightMap([],rooms,controls).map.image.data,map.image.data,'stable light on re-entry');
const scene=new T.Scene(),m=new T.MeshStandardMaterial(),g=new T.BoxGeometry();
scene.add(new T.Mesh(g,m));
practicalMaps.set(scene,map);
const shade=installCornerShade(scene);
const s={...T.ShaderLib.standard,uniforms:{}};
m.onBeforeCompile(s);
assert.equal(s.uniforms.uLounge.value,map.userData.lounge);
assert.equal(s.uniforms.uPractical.value,map);
assert.ok(s.fragmentShader.includes('leoInterior(outgoingLight'));
shade.setOn(false);assert.equal(map.userData.lounge.w,0);
shade.setOn(true);assert.equal(map.userData.lounge.w,1);
assert.equal(scene.children.length,1);assert.equal(scene.children[0].geometry,g);
console.log('PASS terminal atlas, original pages, contacts, detail switch and geometry identity');

// Use the same names and material types as the desktop deck merge. A
// different coat on the same Three shader needs a distinct program key.
const finishes=[
 ['Arrival_Liner_bridge_finish','vec2 board='],
 ['Arrival_Retro_burnt_orange_corduroy','vec3 stock=mix(leather,under,covered)'],
 ['Arrival_Liner_clear_glass','float fresnel='],
 ['Arrival_Liner_hull_lite','float fresnel=']
];
const fitted=new T.Scene(),keys=new Set(),surface=new T.Texture();
const fixture=(name,transparent=false)=>{
 const material=new T.MeshStandardMaterial({name,transparent,map:transparent?null:surface});
 const obj=new T.Mesh(g,material);obj.name='Walk_merged_'+name;fitted.add(obj);
 return material;
};
const mats=finishes.map(([name],i)=>fixture(name,i>=2));
const other=fixture('Atrium_floor'),otherGlass=fixture('V2_glass_wall',true);
const untouched=otherGlass.onBeforeCompile;
practicalMaps.set(fitted,map);
const installed=installCornerShade(fitted);
assert.equal(installed.stats.materials,5);
assert.equal(otherGlass.onBeforeCompile,untouched);
for(const [i,mat] of [...mats,other].entries()){
 const program={...T.ShaderLib.standard,uniforms:{}};
 const transparent=mat.transparent;
 mat.onBeforeCompile(program);
 const {vertexShader,fragmentShader,uniforms}=program;
 assert.ok(mat.onBeforeCompile.keepsGeometry);
 assert.equal(uniforms.uLounge.value,map.userData.lounge);
 assert.equal(!!uniforms.uCorner,!transparent);
 assert.equal(fragmentShader.split('#include <opaque_fragment>').length,2);
 assert.equal(fragmentShader.includes('reflectedFinish=warm'),i===0);
 if(i===1){
  // The seat receives the projected roll and pillow, with a
  // separate joint on the curved face, before colour conversion.
  assert.ok(fragmentShader.includes('vec2 outwards=nearestPillow(point.xz,r,tree)'));
  assert.match(fragmentShader,/if\(top\)covered=max\(covered,[^;]*gap/);
  assert.ok(fragmentShader.includes('float ink=max(edge,crease'));
  assert.match(fragmentShader,/gl_FragColor\.rgb=mix\(stock,[^;]*,ink\);\s*}\s*#include <colorspace_fragment>/);
 }
 assert.equal(fragmentShader.includes('float fresnel='),transparent);
 if(transparent)assert.equal(vertexShader,T.ShaderLib.standard.vertexShader);
 if(i<finishes.length)assert.ok(fragmentShader.includes(finishes[i][1]));
 assert.equal(mat.map,transparent?null:surface);
 keys.add(mat.customProgramCacheKey());
}
assert.equal(keys.size,5);
installed.setOn(false);assert.equal(map.userData.lounge.w,0);
installed.setOn(true);assert.equal(map.userData.lounge.w,1);
assert.equal(installCornerShade(fitted).stats.materials,0,'no duplicate hooks');
console.log('PASS separate seat, liner and optical programs, shared switch and untouched glass');
