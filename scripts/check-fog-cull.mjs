import assert from 'node:assert/strict';
import * as T from 'three';
import {createFogCull,FOG_CULL_LAYER} from '../src/walk/fog-cull.js';

// The fog cull (src/walk/fog-cull.js): a part wholly beyond the fog moves to FOG_CULL_LAYER and back once nearer. Each case
// compares which parts are left out with a brute-force classification of every part.
let checks=0;const pass=name=>{checks++;console.log('PASS '+name);};
const scene=new T.Scene();scene.fog=new T.Fog(0x000000,1,50);
const camera=new T.PerspectiveCamera(60,1.5,.1,500);camera.position.set(0,1.6,0);camera.updateMatrixWorld();
const geo=new T.BoxGeometry(1,1,1),mat=new T.MeshStandardMaterial();
const parts=[];for(let i=0;i<40;i++){const o=new T.Mesh(geo,mat);o.position.set((i%8)*9-30,0,-Math.floor(i/8)*25);scene.add(o);parts.push(o);}
const glow=new T.Mesh(geo,new T.MeshBasicMaterial({fog:false}));glow.position.set(0,0,-200);scene.add(glow);
scene.updateMatrixWorld(true);
const cull=createFogCull(scene,camera,{every:0,step:.5,margin:1});
const tan=Math.tan(T.MathUtils.degToRad(camera.fov)/2),tanD=Math.hypot(tan,tan*camera.aspect),cos=1/Math.sqrt(1+tanD*tanD);
const eye=new T.Vector3(),c=new T.Vector3();
const expected=o=>{camera.getWorldPosition(eye);const s=o.geometry.boundingSphere;c.copy(s.center).applyMatrix4(o.matrixWorld);return eye.distanceTo(c)*cos-s.radius*o.matrixWorld.getMaxScaleOnAxis()>scene.fog.far+1;};
const out=o=>o.layers.mask===1<<FOG_CULL_LAYER;
const agree=label=>{for(const o of parts)assert.equal(out(o),expected(o),label+': part at '+o.position.toArray().join(','));assert(!out(glow),'a part that ignores fog always draws');assert.equal(cull.stats.culled,parts.filter(out).length);};
let measured=0;
for(const o of parts){
 const m=o.matrixWorld,scale=m.getMaxScaleOnAxis;
 m.getMaxScaleOnAxis=function(){measured++;return scale.call(this);};
}
let now=1;cull.update(now++);
assert.equal(measured,parts.length,'one classification per part at startup');
for(const o of parts)delete o.matrixWorld.getMaxScaleOnAxis;
agree('first classification');assert(cull.stats.culled>0&&cull.stats.culled<parts.length);pass('beyond the fog left out, the rest and fog-free parts drawn');
// A left-out part brought near (no camera movement) is checked again at once; one near moved away waits for the camera.
const far=parts.find(out),near=parts.find(o=>!out(o));far.position.set(2,0,-5);scene.updateMatrixWorld(true);cull.update(now++);assert(!out(far),'a left-out part brought near draws at once');
pass('a left-out part that moved is checked again the next frame');
// The camera moves: everything reclassified.
camera.position.set(0,1.6,-60);camera.updateMatrixWorld();cull.update(now++);agree('after the camera moved');assert(out(near)===expected(near));
pass('a camera move reclassifies every part');
// The fog clears (or reaches past the far plane): everything back.
scene.fog.far=1000;cull.update(now++);assert(parts.every(o=>!out(o)));assert.equal(cull.stats.culled,0);
scene.fog.far=50;cull.update(now++);agree('fog back');
pass('fog past the far plane puts every part back, and they leave again with it');
// A removed part is dropped (and drawn if left out); a new one is classified.
camera.position.set(0,1.6,0);camera.updateMatrixWorld();cull.update(now++);const gone=parts.find(out);assert(gone,'a part left out to remove');scene.remove(gone);scene.updateMatrixWorld(true);cull.update(now++);assert(!out(gone));parts.splice(parts.indexOf(gone),1);
const added=new T.Mesh(geo,mat);added.position.set(0,0,-400);scene.add(added);parts.push(added);scene.updateMatrixWorld(true);cull.update(now++);agree('after adding and removing');
pass('removed parts drawn again and dropped, new parts classified');
// Remove adjacent, first, middle and last entries in a single stationary frame.
// A swapped-in slot must still work when it moves or leaves the scene later.
camera.position.set(2,1.6,0);camera.updateMatrixWorld();
for(let i=0;i<parts.length;i++)parts[i].position.set(i,0,-300-i);
scene.updateMatrixWorld(true);cull.update(now++);agree('fully fogged');
for(const group of [[0,1,2,18,19,39],[37,38,3,9,11,20],[4,5,6,7,8,24]]){
 for(const i of group)parts[i].position.set(i,0,-5);
 scene.updateMatrixWorld(true);cull.update(now++);agree('several moving parts');
}
for(const i of [36,35,32,34,16]){
 const removed=parts.splice(i,1)[0];scene.remove(removed);
 cull.update(now++);assert(!out(removed));agree('removed from fog list');
}
camera.position.x=30;camera.updateMatrixWorld();cull.guard();
assert.equal(cull.stats.culled,0);assert(parts.every(o=>!out(o)));
cull.update(now++);agree('after teleport');
pass('several parts leaving at once, swap removal, teleport guard and repopulation');
console.log(`fog cull: ${checks} checks passed`);
