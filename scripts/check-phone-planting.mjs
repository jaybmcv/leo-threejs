// The reduced phone garden gets a private draw index before its first
// upload. Exercise that handover without loading the prepared ship.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from 'three';
import {createFogCull} from '../src/walk/fog-cull.js';
import {mergePhoneBands} from '../src/v2/phone-bands.js';

const facade=new T.Group(),scene=new T.Scene(),bed=new T.Mesh(new T.BoxGeometry());
scene.add(facade);facade.add(bed);
const moving=new T.BoxGeometry(),template=new T.BoxGeometry();
globalThis.phoneFixture={
 geometryTemplates:new Map([['cutting',template]]),
 ship:{
  v2PreparedFacade:facade,v2PreparedBake:{bands:new Map()},
  v2PreparedColliders:{bands:new Map(),groups:[{bvh:{geometry:moving}}]}
 }
};
const target=new URL('../src/v2/phone-memory.js',import.meta.url);
const stub=registerHooks({resolve(spec,ctx,next){
 if(ctx.parentURL===target.href&&spec==='./prepared-resource.public.js')
  return {url:'data:text/javascript,export const preparedResource=globalThis.phoneFixture',shortCircuit:true};
 return next(spec,ctx);
}});
const {rememberPreparedGeometries,rememberPhonePlanting,releaseBatchedSources,releasePhoneGeometry}=await import(target);
stub.deregister();
delete globalThis.phoneFixture;

rememberPreparedGeometries();
const source=bed.geometry,cut=new T.BufferGeometry();
for(const [name,a] of Object.entries(source.attributes))cut.setAttribute(name,a);
cut.setIndex(source.index.clone());cut.setDrawRange(0,18);bed.geometry=cut;
const shoot=new T.Mesh(new T.PlaneGeometry()),copy=new T.Mesh(shoot.geometry);
const dynamic=new T.Mesh(new T.PlaneGeometry());
dynamic.geometry.attributes.position.setUsage(T.DynamicDrawUsage);
const unrelated=new T.Mesh(new T.PlaneGeometry());
bed.add(dynamic,new T.Mesh(moving),new T.Mesh(template));
const band=new T.Group(),plants=new T.Group();
band.name='Walk_band_2';band.userData.band=2;
plants.userData.bandMergeParts=true;
copy.material=shoot.material;
plants.add(shoot,copy);band.add(plants);scene.add(unrelated,band);
rememberPhonePlanting(bed);
rememberPhonePlanting(plants);
const copied=releaseBatchedSources(scene);
const merged=await mergePhoneBands({bands:new Map([[2,band]])},scene,{
 hidden(o){
  copied(o);
  if(copied.proof.sources===1)assert.ok(shoot.geometry.index.array,'still used by the second shoot');
 }
});
assert.equal(copied.proof.sources,2);
assert.equal(shoot.geometry.index.array,null);
assert.ok(shoot.geometry.boundingBox&&shoot.geometry.boundingSphere,'visibility still needs both bounds');
assert.ok(shoot.geometry.boundingSphere.radius>0);
assert.equal(merged.root.children[0].geometry.index.count,12);

releasePhoneGeometry(scene);
assert.ok(cut.boundingBox&&cut.boundingSphere);
assert.ok(cut.index.array&&cut.attributes.position.array,'nothing cleared before upload');
for(const g of [cut,template,moving,unrelated.geometry,dynamic.geometry])
 for(const a of [g.index,...Object.values(g.attributes)])a.onUploadCallback();
assert.equal(cut.index.array,null);
assert.equal(cut.attributes.position.array,null);
assert.equal(cut.drawRange.count,18);
assert.ok(source.index.array,'private indices only');
for(const g of [template,moving,unrelated.geometry])assert.ok(g.index.array&&g.attributes.position.array);
assert.ok(dynamic.geometry.attributes.position.array);
scene.fog=new T.Fog(0xffffff,4,60);
const fog=createFogCull(scene,new T.PerspectiveCamera(64,1,.1,300));
fog.update(0);fog.update(12000);
assert.ok(fog.stats.parts>=2,'fog sweep includes the original source meshes');
console.log('Phone garden • released once copied or uploaded, preserved template, dynamic and collision data');
