// Guard the actual Three shader chunks used by the walk and the instanced rigs.
// A negative deck height next to '-' can turn into a GLSL decrement.
import assert from 'node:assert/strict';
import * as T from 'three';
import {lightFigure,lightEnamel} from '../src/walk/figure-light.js';
import {crowdShader} from '../src/walk/crowd-draw.js';

for(const [kind,Ctor] of [['standard',T.MeshStandardMaterial],['physical',T.MeshPhysicalMaterial],['lambert',T.MeshLambertMaterial]]){
 const map=new T.Texture(),clothes=new Ctor({name:'clothes',map});
 const marker={value:new T.Vector3(1,0,0)};
 clothes.onBeforeCompile=s=>{
  s.uniforms.existingDye=marker;
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n/* existing costume */');
 };
 lightFigure(clothes);
 const hook=clothes.onBeforeCompile;
 lightFigure(clothes);
 assert.equal(clothes.onBeforeCompile,hook);
 assert.equal(clothes.map,map);
 assert.equal(clothes.toneMapped,false);
 const {vertexShader,fragmentShader}=T.ShaderLib[kind];
 const s={vertexShader,fragmentShader,uniforms:{}};
 hook(s);
 assert.equal(s.uniforms.existingDye,marker);
 assert.match(s.fragmentShader,/<map_fragment>[\s\S]*existing costume[\s\S]*outgoingLight=dye/);
 assert.match(s.fragmentShader,/<opaque_fragment>[\s\S]*<colorspace_fragment>/);
 assert.doesNotMatch(s.vertexShader,/\bp\.y\s*--|\b(?:NaN|Infinity)\b/);
 assert.match(s.vertexShader,/figureLamp[\s\S]*<project_vertex>[\s\S]*vFigureLamp=figureLamp/);
 assert.match(crowdShader(s.vertexShader),/crowdSlot[\s\S]*skinned[\s\S]*vFigureLamp=figureLamp/);
 clothes.dispose();map.dispose();
}
// Shape the analytic cheek in the rig's frame before skinning. The
// recorded and live visitor replace that same skinning chunk. The pose
// on a static guide is already baked, so the cheek must stay out of it.
{
 const skin=new T.MeshPhysicalMaterial({name:'body'});
 const guide=skin.clone();
 const eyes=new T.MeshPhysicalMaterial({name:'body.001'});
 lightFigure(skin);
 lightFigure(guide,true);
 lightFigure(eyes);
 const vertex=m=>{
  const s={...T.ShaderLib.physical};
  m.onBeforeCompile(s);
  return s.vertexShader;
 };
 const animated=vertex(skin);
 assert.match(animated,/<morphnormal_vertex>[\s\S]*vec3 cheek=[\s\S]*<skinnormal_vertex>/);
 assert.match(crowdShader(animated),/objectNormal=mix\(cheek[\s\S]*skinMatrix \* vec4\( objectNormal/);
 assert.doesNotMatch(vertex(eyes),/vec3 cheek=/);
 assert.doesNotMatch(vertex(guide),/vec3 cheek=/);
 for(const m of [skin,guide,eyes])m.dispose();
}
// The standing kit's rigid elbow is baked in its existing frame.
// Both moving rigs bend the same sleeve before their normal solve.
{
 const base=new T.MeshStandardMaterial(),keys=new Set();
 for(const name of ['clothes','Wardrobe_bomber','shoes','shoes.001']){
  const m=base.clone();m.name=name;
  lightFigure(m);
  const s={...T.ShaderLib.standard,uniforms:{}};
  m.onBeforeCompile(s);
  const shape=name.startsWith('shoes')?/objectNormal=mix\(vec3\(0\.,-1\.,0\.\)/:/objectNormal=mix\(fold,collar,hood\)/;
  assert.match(s.vertexShader.split('#include <skinnormal_vertex>')[0],shape);
  assert.match(crowdShader(s.vertexShader),shape);
  if(name==='clothes')assert.match(s.fragmentShader,/mix\(\.051,\.082,exposed\)/);
  else assert.doesNotMatch(s.fragmentShader,/float cotton/);
  keys.add(m.customProgramCacheKey());
  m.dispose();
 }
 assert.equal(keys.size,3);
 base.dispose();
}
// Keep opaque atlas edges closed without changing transparent
// material flags, wardrobe hooks, or the highlights on eye glass.
for(const [name,posed,gutter,iris,welt]of [
 ['body',false,true,true,false],['body',true,false,true,false],
 ['clothes',false,true,false,false],['body.001',false,false,true,false],
 ['shoes',false,false,false,true],['shoes',true,false,false,false],
]){
 const map=new T.Texture(),m=new T.MeshPhysicalMaterial({map,name});
 lightFigure(m,posed);
 const s={...T.ShaderLib.physical,uniforms:{}};
 m.onBeforeCompile(s);
 assert.equal(s.fragmentShader.includes('textureLod(map,vMapUv'),gutter);
 assert.equal(s.fragmentShader.includes('vec2 iris='),iris);
 assert.equal(s.fragmentShader.includes('float welt='),welt);
 assert.equal(m.map,map);
 assert.equal(m.transparent,false);
 m.dispose();map.dispose();
}
// One fraction of a display pixel on the original whisker islands.
// An extruded edge may not be treated as a static occluding surface.
{
 const cat=new T.MeshStandardMaterial({name:'body',map:new T.Texture()});
 lightFigure(cat);
 const standard={...T.ShaderLib.standard,uniforms:{}};
 cat.onBeforeCompile(standard);
 assert.ok(standard.uniforms.figurePixel.value>0);
 assert.match(standard.vertexShader,/bool strand=[\s\S]*<skinning_vertex>[\s\S]*gl_Position.xy\+=offset/);
 assert.match(crowdShader(standard.vertexShader),/strand[\s\S]*skinned[\s\S]*gl_Position.xy\+=offset/);
 assert(!cat.onBeforeCompile.keepsGeometry);
 assert(!cat.onBeforeCompile.keepsPositions);
 cat.map.dispose();cat.dispose();
 const still=new T.MeshStandardMaterial({name:'body',map:new T.Texture()});
 lightFigure(still,true);
 const posed={...T.ShaderLib.standard,uniforms:{}};
 still.onBeforeCompile(posed);
 assert(!posed.vertexShader.includes('bool strand'));
 assert(still.onBeforeCompile.keepsPositions);
 assert(still.onBeforeCompile.keepsGeometry);
 assert.match(posed.fragmentShader,/vec2 iris/);
 still.map.dispose();still.dispose();
}
// A fixed figure already has its pose in vertex positions. Its draw
// may have a colour-only costume hook allowing it to be occluded.
{
 const m=new T.MeshPhysicalMaterial({name:'clothes'});
 m.onBeforeCompile=s=>{s.uniforms.coat={value:1};};
 m.onBeforeCompile.recolourOnly=true;
 lightFigure(m,true);
 const s={...T.ShaderLib.physical,uniforms:{}};
 m.onBeforeCompile(s);
 assert.equal(s.uniforms.coat.value,1);
 assert.equal(m.onBeforeCompile.recolourOnly,true);
 assert.doesNotMatch(s.vertexShader,/vBind/);
 assert.doesNotMatch(s.fragmentShader,/vBind/);
 assert.match(s.fragmentShader,/outgoingLight=dye/);
 m.dispose();
}
// Costume highlights stay in the same pass, differentiated in the
// program cache. Geometry can still participate in occlusion.
{
 const keys=new Set();
 for(const name of ['Crown_hostess_octopus','Theatre_crown']){
  const m=new T.MeshStandardMaterial({name,color:0x7a3cc8});
  lightEnamel(m,'float d=vEnamel.x;');
  const program={...T.ShaderLib.standard};
  m.onBeforeCompile(program);
  assert(m.onBeforeCompile.keepsGeometry);
  assert.equal(m.color.getHex(),0x7a3cc8);
  assert.match(program.vertexShader,/vEnamel=position;/);
  assert.match(program.fragmentShader,/vEnamel.x;[\s\S]*glint[\s\S]*outgoingLight=dye/);
  keys.add(m.customProgramCacheKey());
  m.dispose();
 }
 assert.equal(keys.size,2);
}
console.log('Figure light keeps texture, costume and instance skin hooks across three shader families');
