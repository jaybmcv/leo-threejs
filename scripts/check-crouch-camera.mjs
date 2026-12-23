import assert from 'node:assert/strict';
import * as T from 'three';
import {FollowCamera,VIEW} from '../src/walk/camera.js';
import {BODY,Colliders} from '../src/walk/collision.js';
import {Controller} from '../src/walk/controller.js';

const scene=new T.Group();
function box(size,at){const m=new T.Mesh(new T.BoxGeometry(...size),new T.MeshBasicMaterial());m.position.set(...at);scene.add(m);}
box([20,.2,20],[0,-.1,0]);
box([4,.3,4],[0,1.65,4]);
const solids=new Colliders();solids.addStatic(scene);solids.commit();
const player=new Controller(solids);player.place(new T.Vector3(0,0,0));player.toggle('crouch');
const camera=new T.PerspectiveCamera(62,1,.05,100),follow=new FollowCamera(camera,solids);follow.mode='first';
const height=1.75,eye=()=>camera.position.y-player.position.y;
follow.update(0,player.position,height,player.stance);assert.ok(Math.abs(eye()-height*VIEW.eye)<1e-9);
follow.update(VIEW.stanceDuration/2,player.position,height,player.stance);assert.ok(eye()<height*VIEW.eye&&eye()>height*VIEW.crouchEye);
follow.update(VIEW.stanceDuration/2,player.position,height,player.stance);assert.ok(Math.abs(eye()-height*VIEW.crouchEye)<1e-9);
for(let i=0;i<180;i++)player.step(1/60,new T.Vector3(0,0,2));
assert.ok(player.position.z<2-BODY.radius+.02,'full-height capsule must not enter under a low ceiling');
follow.update(0,player.position,height,player.stance);
const point=new T.Line3(camera.position.clone(),camera.position.clone());
assert.equal(solids.overlaps(point,.1),false,'crouched camera should stay clear of solid geometry');
player.toggle('crouch');follow.update(VIEW.stanceDuration/2,player.position,height,player.stance);
assert.ok(eye()>height*VIEW.crouchEye&&eye()<height*VIEW.eye);
follow.update(VIEW.stanceDuration/2,player.position,height,player.stance);assert.ok(Math.abs(eye()-height*VIEW.eye)<1e-9);
assert.equal(solids.overlaps(new T.Line3(camera.position.clone(),camera.position.clone()),.1),false,'standing camera should stay clear of solid geometry');
follow.update(VIEW.stanceDuration,player.position,height,'crouch');follow.update(0,player.position,height,null);assert.ok(Math.abs(eye()-height*VIEW.eye)<1e-9);
follow.mode='third';follow.update(VIEW.stanceDuration,player.position,height,'crouch');const third=camera.position.clone();
follow.update(0,player.position,height,'stand');assert.ok(camera.position.distanceTo(third)<1e-9,'third-person framing must not change with stance');
console.log('Crouch camera transitions, solid clearance, full-height ceiling collision and third-person framing pass.');

// A gap between two shelves is wide enough for a ray, not a third
// person camera. Reproduce the two approaches from the public walk.
const floor=new Colliders(),cam=new T.PerspectiveCamera(62,1,.05,100),back=new FollowCamera(cam,floor);
const shelves=new T.InstancedMesh(new T.BoxGeometry(4.636,2.352,1.52),new T.MeshBasicMaterial(),3);
for(const [i,x] of [-54,-45,-36].entries())shelves.setMatrixAt(i,new T.Matrix4().makeTranslation(x,21.676,i===2?-56.403:-51.403));
back.furniture.instances(shelves);
const stand=(x,z,yaw,pitch=0)=>{
 back.current=VIEW.distance;
 back.yaw=T.MathUtils.degToRad(yaw);back.pitch=T.MathUtils.degToRad(pitch);
 back.update(.016,new T.Vector3(x,20.306,z),height,'stand');
};
stand(-58,-51.43,-90);
assert.ok(back.current>.8&&cam.position.x<-56.53,'Keep the camera outside the bookcase');
stand(-41.1,-54.12,125,-8);
assert.ok(cam.position.z<-52.3,'Keep the light under the shelf behind the viewer');
stand(-57.6,-52.5,-88,-5);
assert.ok(Math.abs(back.current-VIEW.distance)<1e-6,'Allow an orbit through the aisle');
stand(-38.625,-57.806,157.25,-8);
assert.ok(Math.abs(back.current-VIEW.distance)<1e-6,'Clear the projection of the cornice on the way out');
const pass=new T.Box3().setFromCenterAndSize(new T.Vector3(22.37,21.675,40.8),new T.Vector3(1.482,2.749,3.116));
back.furniture.row([pass]);
stand(22,43.58,6,3);
assert.ok(back.current>.75&&cam.position.z>42.358,'Clear the outer post even when its side misses the shoulder ray');
assert.equal(floor.groups.length,0,'The camera must not add walking collision');
back.mode='first';stand(22,43.58,6,3);
assert.ok(Math.abs(cam.position.y-20.306-height*VIEW.eye)<1e-8);
console.log('Camera clearance at both library ends and the serving counter passes.');
