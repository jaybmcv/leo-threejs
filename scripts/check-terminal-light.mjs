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
