import * as T from 'three';

// The prop is the target for both arms. Work in the performer's metre frame
// (including the rig's scale), then express the solved rotations in bone space.
const V=T.Vector3,Q=T.Quaternion;
const forward=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(
 new V(-1,0,0),new V(0,0,1),new V(0,1,0)));

export function makeGrip(group,bone,side,kind){
 const sign=side==='L'?1:-1;
 const upper=bone('upper_arm.'+side),lower=bone('forearm.'+side),hand=bone('hand.'+side);
 const index=bone('f_index.03.'+side);
 // Local X bends a phalanx on both paws. Shorter fingers need less curl.
 const handle=kind==='weight'||kind==='baton',point=kind==='point';
 const curl=handle?1:point?0.52:kind==='support'?.12:.31;
 for(const finger of ['index','middle','ring','pinky']){
  const amount=point&&finger==='index'?-.55:curl*(finger==='pinky'?.64:finger==='ring'?.81:1);
  for(const [j,angle] of [[1,.27],[2,.56],[3,.79]])bone('f_'+finger+'.0'+j+'.'+side).rotateX(angle*amount);
 }
 if(kind==='coffee'){
  bone('thumb.01.'+side).rotateZ(1.46);
  bone('thumb.02.'+side).rotateX(-.15);
 }
 if(handle)bone('thumb.02.'+side).rotateX(.64);
 group.updateMatrixWorld(true);
 const scale=hand.getWorldScale(new V()).x;
 const a=lower.position.length()*scale,b=hand.position.length()*scale;
 const normal=new V(0,1,0);
 const startUpper=upper.quaternion.clone(),startLower=lower.quaternion.clone();
 const axis=new V(),elbow=new V(),wrist=new V(),shoulder=new V(),pole=new V();
 const rotation=new Q(),parent=new Q(),frame=new Q(),aim=new Q(),offset=new V();
 const target=new V(),q=new Q(),euler=new T.Euler();
 if(point){
  // Last knuckle to the pad of the index finger.
  offset.set(0,.019,0);hand.worldToLocal(index.localToWorld(offset)).multiplyScalar(scale);
 }else if(handle)offset.set(sign*.034,.084,0).multiplyScalar(scale);
 else if(kind==='support')offset.set(sign*.022,.087,.002).multiplyScalar(scale);
 else offset.set(sign*.063,.084,kind==='coffee'?.016:.014).multiplyScalar(scale);

 function align(bone,home,dir){
  // Start from the same twist on every solve, even after a teleport.
  bone.quaternion.copy(home);
  axis.copy(normal).applyQuaternion(home);
  dir.applyQuaternion(parent).normalize();
  bone.quaternion.premultiply(aim.setFromUnitVectors(axis,dir));
  parent.premultiply(aim.copy(bone.quaternion).invert());
 }
 function reach(){
  upper.getWorldPosition(shoulder);
  parent.copy(upper.parent.getWorldQuaternion(rotation)).invert();
  group.getWorldQuaternion(frame);
  wrist.copy(target).sub(axis.copy(offset).applyQuaternion(q));
  group.localToWorld(wrist);
  wrist.sub(shoulder);
  const distance=T.MathUtils.clamp(wrist.length(),Math.abs(a-b)+.001,a+b-.0001);
  wrist.normalize();
  const along=(a*a-b*b+distance*distance)/(2*distance);
  pole.set(sign*.68,-1,-.44).applyQuaternion(frame);
  pole.addScaledVector(wrist,-pole.dot(wrist)).normalize();
  elbow.copy(wrist).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
  wrist.multiplyScalar(distance).sub(elbow);
  align(upper,startUpper,elbow);
  align(lower,startLower,wrist);
  hand.quaternion.copy(parent).multiply(frame).multiply(q);
 }
 return {
  hand,
  place(position,yaw=0,pitch=0,roll=0){
   target.copy(position);
   q.setFromEuler(euler.set(pitch,yaw,roll,'YXZ')).multiply(forward);reach();
  },
  // Handles stay across the palm (local Z), independent of the elbow flex.
  handle(prop){
   const weight=kind==='weight';
   const orientation=new Q(),x=new V(),y=new V(),z=new V(),basis=new T.Matrix4();
   prop.position.copy(offset).divideScalar(scale);
   prop.scale.setScalar(1/scale);
   prop.rotation.set(weight?0:Math.PI/2,weight?-Math.PI/2:0,0);
   hand.add(prop);
   return ()=>{
    lower.getWorldQuaternion(parent);
    group.getWorldQuaternion(frame);
    if(weight){
     y.copy(normal).applyQuaternion(parent);
     z.set(sign,0,0).applyQuaternion(frame);
     x.crossVectors(y,z).normalize();z.crossVectors(x,y);
    }else{
     // Keep the luminous ends outside the head on the upstroke.
     z.set(sign*.16,1,.16).normalize().applyQuaternion(frame);
     y.set(sign*.63,.25,.78).applyQuaternion(frame);
     x.crossVectors(y,z).normalize();y.crossVectors(z,x);
    }
    orientation.setFromRotationMatrix(basis.makeBasis(x,y,z));
    hand.quaternion.copy(parent.invert()).multiply(orientation);
   };
  }
 };
}
