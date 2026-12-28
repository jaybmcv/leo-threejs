import assert from 'node:assert/strict';
import * as T from 'three';
import {inkScale,rgb} from '../src/album.js';
import {printStudioLining} from '../src/walk/phone-finish.js';
import {boardPrint,readingLid,shipPrint,studioLid} from '../src/walk/ship-print.js';
import {beamGLSL,deskRug,fittings} from '../src/walk/light-sources.js';

// G6 keeps the ash boards and exercise-room lining in the same draw.
// Neither a second occurrence of that stock nor a neighbouring map
// should get a separate version of the shader.
const stock=new T.MeshStandardMaterial({name:'Walk_finish_8|0|0|0',vertexColors:true});
const other=[stock.clone(),stock.clone(),stock.clone()];
other[0].name='Walk_finish_9|0|0|0';
other[1].map=new T.Texture();
other[2].vertexColors=false;
const before=other.map(m=>m.customProgramCacheKey());
const merge={children:[{material:[stock,...other]},{material:stock}]};
const hook=shader=>{shader.uniforms.earlier={value:1}};
stock.onBeforeCompile=hook;
assert.equal(printStudioLining(merge),1);
assert.deepEqual(other.map(m=>m.customProgramCacheKey()),before);
const s={uniforms:{},fragmentShader:'#include <colorspace_fragment>'};
stock.onBeforeCompile(s);
assert.equal(s.uniforms.earlier.value,1);
assert.equal(s.uniforms.inkScale,inkScale);
const shader=s.fragmentShader;
for(const once of [boardPrint,deskRug,beamGLSL,readingLid,studioLid,'#include <colorspace_fragment>'])
 assert.equal(shader.split(once).length,2,once.slice(0,56));
assert.ok(shader.includes(`gl_FragColor.rgb=boardPrint(p.xz,pen,${rgb('ash')});`));
assert.equal(shader.match(/97,124,119/g)?.length,2);
assert.ok(shader.includes('abs(p.y-20.303)<.004'));
assert.equal(shader.match(/183,192,181/g)?.length,2);
assert.equal(shipPrint.split(readingLid).length,2);
assert.ok(shader.includes('abs(p.y-lidHeight)<.001'));
assert.equal(fittings.reader.centres.length,8);
assert.equal(new Set(fittings.reader.centres.map(pair=>pair.join())).size,8);
for(const [x,z] of fittings.reader.centres){
 assert.ok(Math.abs(x+45)+3.08<26);
 assert.ok(z+2.13< -27.4&&z-2.13> -70.78);
}
other[1].map.dispose();
for(const m of [stock,...other])m.dispose();
console.log('Phone library: eight reading islands and two floor plates in the existing Deck 16 draw.');
