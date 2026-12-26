import assert from 'node:assert/strict';
import * as T from 'three';
import {cabinPrivacy} from '../src/v2/cabin-privacy.js';
import {FollowCamera} from '../src/walk/camera.js';

// The five-metre desktop streets compress the cabin along its own axis.
// Exercise both sets of leaves at a cell boundary, on both sides of deck zero.
for(const side of [-1,1])for(const angle of [0,Math.PI/2,-1.24])for(const y of [-19.7,16.3]){
 const matrix=new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(1,1,.8));
 matrix.setPosition(31.94,y,-46.68);
 const c={id:'test',key:'twin',y,matrix,side},template=new T.Group();
 const q=new T.Mesh(new T.BoxGeometry(.6,2.4,.03),new T.MeshStandardMaterial());
 q.userData.role='left';template.add(q);
 const privacy=cabinPrivacy({inside:new T.Group()},new T.Scene(),[c],()=>template);
 const sight=privacy.enableSight(),at=(r,h=0,x=0)=>new T.Vector3(x,h,side*(3.7175+r/.8)).applyMatrix4(matrix);
 const ray=(r,x=0,dy=0)=>new T.Ray(at(r,1.35+dy,x),at(-r,1.35+dy,x).sub(at(r,1.35+dy,x)).normalize());
 const limit=(...p)=>sight.limit(ray(...p),3.4);
 const opening=()=>{
  const m=new T.Matrix4();privacy.root.children[0].getMatrixAt(0,m);
  return Math.abs(new T.Vector3().setFromMatrixPosition(m).applyMatrix4(c.inverse).x);
 };
 // The lens cannot open a door. Only the walker can change privacy.
 privacy.update(at(2),at(-1,1.7));
 assert(opening()<.0001);
 assert(Math.abs(limit(2)-2)<1e-5);
 assert(Math.abs(limit(-2,-1.4)-2)<1e-5);
 assert.equal(limit(2,0,4),3.4);assert.equal(limit(2,1.8),3.4);
 assert.equal(sight.limit(ray(2),1),1);
 const follow=new FollowCamera(new T.PerspectiveCamera(),{raycast(){return null;}});
 follow.cabins=sight;follow.pitch=0;follow.yaw=angle+(side<0?Math.PI:0);
 follow.update(.02,at(2),1.72);
 assert(Math.abs(follow.current-1.78)<.001);
 const eye=follow.camera;
 follow.mode='first';follow.update(.02,at(2),1.72);
 assert(eye.position.distanceTo(at(2.12,1.72*.93))<.0001);

 for(const from of [1,-1]){
  privacy.update(at(0));
  assert(opening()>.61);
  assert.equal(limit(2,.32),3.4);
  assert(Math.abs(limit(2,.82)-2)<1e-5);
  const versions=privacy.root.children.map(m=>m.instanceMatrix.version);
  for(let i=0;i<50;i++)privacy.update(at(-2*from),at(from,2.3,.32));
  assert.deepEqual(privacy.root.children.map(m=>m.instanceMatrix.version),versions);
  assert(opening()>.61);
  for(let i=0;i<30;i++)privacy.update(at(-4*from),at(-from,1.7));
  assert(opening()<.0001);
 }
 assert(privacy.isFrosted(c.id));privacy.toggle(c.id);
 assert.equal(limit(2,1),3.4);assert(Math.abs(limit(2)-2)<1e-5);
 privacy.update(at(0));
 for(let i=0;i<30;i++)privacy.update(at(2)); // no third-person lens
 assert(opening()<.0001);
}
// The same index scopes the desktop bounds cut. A clear-glass choice
// must never change it. A location off the cabin row keeps the old pass.
for(const side of [-1,1])for(const yaw of [0,1.31,Math.PI/2]){
 const matrix=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(1,1,.8));
 matrix.setPosition(4,-11.7,4);
 const loc=(x,z)=>new T.Vector3(x,0,side*z).applyMatrix4(matrix);
 const room={id:'N03-091',key:'twin',y:-11.7,matrix,side};
 const glass=cabinPrivacy({inside:new T.Group()},new T.Scene(),[room],()=>new T.Group());
 assert(glass.inRow(loc(0,0)));
 assert(glass.inRow(loc(-.31,3.4)));
 assert(!glass.inRow(loc(0,0).setY(-7.7)));
 assert(!glass.inRow(loc(2,0)));
 assert(!glass.inRow(loc(.2,9)));
 const lane=loc(0,4.6);
 assert(glass.inRow(lane));
 assert(glass.inRow(loc(0,6.95)),'centre of street across cell boundary');
 glass.toggle(room.id);
 assert(glass.inRow(lane));
}
console.log('PASS cabin crossings, both camera modes, opaque and clear panes, 12 fitted door matrices');
