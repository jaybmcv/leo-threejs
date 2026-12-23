import * as T from 'three';

// Third-person follow camera (Voyager's Reach chaseCamera.ts, tuned for rooms and corridors): it orbits a pivot at
// the walker's shoulders, pulls in at once when a wall comes between and eases back out. View 'first' puts it at
// the eyes. Yaw 0 looks along +z. Riding the longboard (glide.js), `ride` (0..1) eases the pivot down to the board
// and the rider's middle, square behind them rather than over a shoulder, and pulls back `rideBack` so both fit.
export const VIEW={distance:3.4,shoulder:.32,pivot:.86,ridePivot:.15,rideBack:1.3,eye:.93,crouchEye:.68,stanceDuration:.35,minPitch:-1.2,maxPitch:1.1,clearance:.22};

const LENS_MARGIN=.12;

// A bookcase has gaps in its walking collision (the books themselves
// aren't solid). Keep the lens out of the finished case, including when
// the shoulder ray grazes a post. Group by row: a far room costs a
// bounds check, never a raycast against another triangle or instance.
class FurnitureClearance{
 constructor(){
  this.rows=[];this.bounds=new T.Box3();this.hit=new T.Vector3();
 }
 instances(mesh){
  const boxes=[],m=new T.Matrix4(),g=mesh.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,m);
   boxes.push(g.boundingBox.clone().applyMatrix4(m));
  }
  this.row(boxes);
 }
 row(boxes){
  // Leave the exposed backs a little space on either side. The
  // standing capsule already keeps its centre 35 cm from a solid.
  const room=new T.Box3();
  const items=boxes.map(b=>b.clone().expandByScalar(LENS_MARGIN));
  for(const box of items)room.union(box);
  this.bounds.union(room);
  this.rows.push({room,items});
 }
 limit(ray,far){
  if(this.bounds.isEmpty()||this.bounds.distanceToPoint(ray.origin)>far)return far;
  for(const {room,items} of this.rows){
   if(!ray.intersectsBox(room)||room.distanceToPoint(ray.origin)>far)continue;
   for(const box of items)if(ray.intersectBox(box,this.hit)&&!box.containsPoint(ray.origin)){
    // The rear standoff already includes clearance perpendicular
    // to the lens. Count this margin only at grazing angles.
    far=Math.min(far,ray.origin.distanceTo(this.hit)+LENS_MARGIN);
   }
  }
  return far;
 }
}

export class FollowCamera{
 constructor(camera,colliders){
  this.camera=camera;this.colliders=colliders;this.yaw=0;this.pitch=-.18;this.mode='third';this.distance=VIEW.distance;
  this.current=VIEW.distance;this.crouch=0;this.ride=0;this.ray=new T.Ray();this.pivot=new T.Vector3();
  this.smooth=false;this.travel=0;this.offset=VIEW.shoulder;this.baseY=null;this.zoom=null;
  this.cabins=null;this.furniture=new FurnitureClearance();this.occluders=[];this.sight=new T.Raycaster();
 }
 // Decorative surfaces can stop the camera without becoming solid to the walker.
 raycast(ray,far){
  const solid=this.colliders.raycast(ray,far);if(!this.occluders.length)return solid;
  this.sight.set(ray.origin,ray.direction);this.sight.far=solid?solid.distance:far;
  return this.sight.intersectObjects(this.occluders,false)[0]||solid;
 }
 limit(ray,far){
  const dist=this.furniture.limit(ray,far);
  return this.cabins?this.cabins.limit(ray,dist):dist;
 }
 look(dx,dy){this.yaw-=dx;this.pitch=T.MathUtils.clamp(this.pitch-dy,VIEW.minPitch,VIEW.maxPitch);}
 // The direction the camera faces on the ground plane, for camera-relative movement.
 forward(out=new T.Vector3()){return out.set(Math.sin(this.yaw),0,Math.cos(this.yaw));}
 // `feet` is the walker's origin, `height` its standing height.
 update(dt,feet,height,stance=null,speed=0){
  // Match the crouch pose's transition; other activities keep their own camera height.
  this.crouch=stance===null?0:T.MathUtils.clamp(this.crouch+(stance==='crouch'?1:-1)*dt/VIEW.stanceDuration,0,1);
  const cam=this.camera,dir=new T.Vector3(Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),Math.cos(this.yaw)*Math.cos(this.pitch));
  const ease=this.smooth&&this.mode==='third'&&stance!==null&&!this.ride;
  if(!ease){this.baseY=null;this.zoom=null;this.travel=0;this.offset=VIEW.shoulder;}
  if(this.mode==='first'){
   const eye=T.MathUtils.lerp(VIEW.eye,VIEW.crouchEye,T.MathUtils.smoothstep(this.crouch,0,1));
   cam.position.set(feet.x,feet.y+height*eye,feet.z).addScaledVector(new T.Vector3(dir.x,0,dir.z).normalize(),.12);
   cam.lookAt(cam.position.clone().add(dir));return;
  }
  const right=new T.Vector3(-Math.cos(this.yaw),0,Math.sin(this.yaw));
  // Keep aim immediate. Absorb stair risers at the pivot, before casting
  // either clearance ray. A lift, fall or location jump must never drag
  // the camera up through a floor.
  let y=feet.y;
  if(ease){
   if(this.baseY!==null&&Math.abs(y-this.baseY)<.38){
    y=T.MathUtils.damp(this.baseY,y,14,dt);
    y=T.MathUtils.clamp(y,feet.y-.14,feet.y+.14);
   }
   this.baseY=y;
   this.travel=T.MathUtils.damp(this.travel,T.MathUtils.smoothstep(speed,1.3,5.4),5,dt);
   this.zoom=T.MathUtils.damp(this.zoom??this.distance,this.distance,12,dt);
  }
  const ride=T.MathUtils.smoothstep(this.ride,0,1),shoulder=VIEW.shoulder*(1-ride),reach=(this.zoom??this.distance)+.29*this.travel+VIEW.rideBack*ride;
  this.pivot.set(feet.x,y+height*T.MathUtils.lerp(VIEW.pivot,VIEW.ridePivot,ride),feet.z);
  // Keep the shoulder offset itself clear of a wall beside the walker.
  this.ray.origin.set(feet.x,this.pivot.y,feet.z);this.ray.direction.copy(right);
  const side=shoulder>0&&this.raycast(this.ray,shoulder+VIEW.clearance);
  // Pull in immediately but ease the shoulder back out past door jambs.
  const lateral=this.limit(this.ray,side?side.distance:shoulder+VIEW.clearance);
  // An unobstructed shoulder keeps the exact requested offset. The
  // clearance round trip can otherwise add one rounding step.
  const allowed=lateral>=shoulder+VIEW.clearance?shoulder:Math.max(0,lateral-VIEW.clearance);
  this.offset=ease&&allowed>this.offset?T.MathUtils.damp(this.offset,allowed,9,dt):allowed;
  this.pivot.copy(this.ray.origin).addScaledVector(right,this.offset);
  this.ray.origin.copy(this.pivot);this.ray.direction.copy(dir).negate();
  const hit=this.raycast(this.ray,reach+VIEW.clearance);
  const rear=this.limit(this.ray,hit?hit.distance:reach+VIEW.clearance);
  const clear=Math.max(.3,rear-VIEW.clearance);
  this.current=clear<this.current?clear:T.MathUtils.damp(this.current,clear,4,dt);
  cam.position.copy(this.pivot).addScaledVector(dir,-this.current);
  cam.lookAt(this.pivot);
 }
 // How visible the walker should be: fade the body when the camera is pressed into it.
 get bodyOpacity(){return this.mode==='first'?0:T.MathUtils.smoothstep(this.current,.45,1.1);}
}
