import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {paint} from '../album.js';

// A clip-on runner. Turned-up toe, a steel edge, two mounting
// blocks and the teal heel clip from the rental ticket.
const SOLE=.112;
function runner(){
 const xyz=[],rgb=[],uv=[],tone=new T.Color();
 const quad=(s,a,b,c,d)=>{
  tone.set(paint[s]);
  const band=['ink','ocean','frost','teal'].indexOf(s);
  for(const v of [a,b,c,c,d,a]){xyz.push(...v);rgb.push(tone.r,tone.g,tone.b);uv.push(-4,band);}
 };
 for(const s of [-1,1]){
  const x=.014*s;
  // The tail overhangs the heel. At the toe the edge curls up off the ice.
  quad('frost',[x,.003,-.156],[x,0,.234],[x,.015,.248],[x,.014,-.154]);
  quad('ocean',[x,.014,-.154],[x,.015,.248],[x,.06,.269],[x,.043,-.158]);
  quad('ink',[x,.015,.248],[x,.079,.308],[x,.082,.283],[x,.06,.269]);
 }
 quad('ink',[-.014,.003,-.156],[.014,.003,-.156],[.014,.043,-.158],[-.014,.043,-.158]);
 quad('frost',[-.014,0,.234],[.014,0,.234],[.014,.079,.308],[-.014,.079,.308]);
 quad('ink',[-.014,.043,-.158],[.014,.043,-.158],[.014,.06,.269],[-.014,.06,.269]);
 for(const z of [-.026,.142]){
  for(const s of [-1,1]){
   const x=.029*s;
   quad('ink',[x,.035,z-.032],[x,.035,z+.032],[x,.127,z+.052],[x,.127,z-.052]);
  }
  const sign=Math.sign(z);
  quad('ocean',[-.029,.035,z+.032*sign],[.029,.035,z+.032*sign],[.029,.124,z+.052*sign],[-.029,.124,z+.052*sign]);
 }
 // Fold the cradle under the sole and round the heel. The painted
 // badge on the original upper stays exposed.
 const rim=[[-.081,.213],[-.10,.163],[-.062,-.103],[.062,-.103],[.10,.163],[.081,.213]];
 for(let i=0;i<rim.length;i++){
  const [x,z]=rim[i],[u,w]=rim[(i+1)%rim.length];
  quad('ink',[x,.09,z],[u,.09,w],[u,.12,w],[x,.12,z]);
  if(i>=1&&i<=3){
   const rise=k=>(k===2||k===3) ? .18 : .123;
   quad('teal',[x,.12,z],[u,.12,w],[u,rise(i+1),w],[x,rise(i),z]);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 return geo;
}

// Attach rigidly in each foot's bind space. Hiding the two runners
// returns the original draw range. Reskin builds a new merged copy.
function mount(walker,feet){
 const merged=walker.merged;
 const shoes=merged?.meshes.find(m=>/^Merged_shoes(\.001)?$/.test(m.name));
 if(shoes?.material.onBeforeCompile.figureLight&&shoes.material.map&&
  feet.every(j=>shoes.skeleton.bones.includes(j.foot))){
  const old=shoes.geometry,first=old.index.count;
  const blades=feet.map(j=>{
   const g=runner(),id=shoes.skeleton.bones.indexOf(j.foot);
   g.deleteAttribute('color');
   g.applyMatrix4(shoes.bindMatrix.clone().invert()
    .multiply(shoes.skeleton.boneInverses[id].clone().invert()).multiply(j.local));
   g.computeVertexNormals();
   const n=g.attributes.position.count;
   g.setIndex(Array.from({length:n},(_,i)=>i));
   const joint=new T.Uint16BufferAttribute(new Uint16Array(4*n),4);
   const weight=new T.Float32BufferAttribute(new Float32Array(4*n),4);
   const tangent=new T.Float32BufferAttribute(new Float32Array(4*n),4);
   for(let i=0;i<n;i++){
    joint.setX(i,id);weight.setX(i,1);tangent.setXYZW(i,1,0,0,1);
   }
   g.setAttribute('skinIndex',joint);
   g.setAttribute('skinWeight',weight);
   if(old.attributes.tangent)g.setAttribute('tangent',tangent);
   return g;
  });
  const geo=mergeGeometries([old,...blades]);
  if(geo){
   shoes.geometry=geo;old.dispose();
   geo.userData.ice=first;
   geo.setDrawRange(0,first);
   return {merged,
    get visible(){return geo.drawRange.count>first;},
    set visible(v){geo.setDrawRange(0,v?Infinity:first);}
   };
  }
 }
 // Split skins keep the original shoes, with one accessory draw.
 const instanced=new T.InstancedMesh(runner(),new T.MeshBasicMaterial({
  vertexColors:true,side:T.DoubleSide,toneMapped:false}),2);
 instanced.name='Walk_ice_runners';instanced.frustumCulled=false;
 instanced.instanceMatrix.setUsage(T.DynamicDrawUsage);
 walker.holder.add(instanced);
 return {merged,instanced,
  get visible(){return instanced.visible;},
  set visible(v){instanced.visible=v;},
  dispose(){instanced.removeFromParent();instanced.geometry.dispose();instanced.material.dispose();instanced.dispose();}
 };
}

// Read the feet in the same neutral frame as the wardrobe, before the
// first walk solve. Local X points to the cat's left, Z along the glide.
export function iceStride(walker){
 const {holder,figure}=walker;
 const vec=()=>new T.Vector3(),q=()=>new T.Quaternion(),bone=k=>figure.bones.get(k);
 const side=[1,-1].map(s=>{
  const suffix=s>0?'.L':'.R',pick=n=>bone(n+suffix);
  const thigh=pick('thigh'),knee=pick('shin'),foot=pick('foot');
  const rest=foot.getWorldQuaternion(q()),hip=thigh.getWorldPosition(vec()),shin=knee.getWorldPosition(vec()),ankle=foot.getWorldPosition(vec());
  return {s,thigh,knee,foot,rest,ankle:ankle.y,a:hip.distanceTo(shin),b:shin.distanceTo(ankle),
   local:foot.matrixWorld.clone().invert().multiply(new T.Matrix4().makeTranslation(ankle.x,-SOLE,ankle.z)),
   upper:pick('upper_arm'),fore:pick('forearm'),hand:pick('hand')};
 });
 const basis=q(),delta=q(),parent=q(),turn=q(),euler=new T.Euler(0,0,0,'YXZ');
 const axis=vec(),from=vec(),to=vec(),start=vec(),end=vec(),norm=vec(),bend=vec(),knee=vec();
 const footRot=q(),bladeAt=new T.Matrix4(),scale=new T.Vector3(1,1,1),at=vec();
 function rotate(b,x,y,z){
  b.parent.getWorldQuaternion(parent).invert().multiply(basis);
  delta.setFromEuler(euler.set(x,y,z,'YXZ'));
  b.quaternion.premultiply(turn.copy(parent).multiply(delta).multiply(parent.invert()));
 }
 function point(b,child,v){
  b.getWorldPosition(start);
  child.getWorldPosition(from).sub(start).normalize();
  to.copy(v).normalize();delta.setFromUnitVectors(from,to);
  b.parent.getWorldQuaternion(parent);
  b.quaternion.premultiply(turn.copy(parent).invert().multiply(delta).multiply(parent));
 }
 function leg(j,index,X,Z,lift,yaw,pitch){
  // Solve to the runner, keeping a bent knee above the supporting toe.
  // The free foot turns out as it leaves the surface and comes back level.
  const {s,thigh,knee:shin,foot,rest,ankle,a,b}=j;
  footRot.setFromEuler(euler.set(pitch,yaw,0,'YXZ'));
  at.set(X,lift,Z);
  thigh.getWorldPosition(start);
  end.set(0,SOLE+ankle,0).applyQuaternion(footRot).add(at).applyMatrix4(holder.matrixWorld);
  norm.subVectors(end,start);
  // Press through the end of the push. Ease the last few centimetres
  // of reach along the ice. Lifting the blade to enforce reach instead
  // would release the pushing edge early, then snap the knee straight.
  const reach=a+b-.003;
  if(norm.lengthSq()>(reach-.055)**2){
   if(norm.y< -reach){
    at.y+=-reach-norm.y;
    norm.y=-reach;
   }
   const limit=Math.sqrt(Math.max(0,reach*reach-norm.y*norm.y));
   const span=Math.hypot(norm.x,norm.z),extra=span-limit;
   const margin=Math.min(limit,.052);
   if(extra> -margin&&span>0){
    const trim=extra>=margin?extra:(margin+extra)**2/(4*margin);
    axis.set(norm.x,0,norm.z).multiplyScalar(trim/span);
    norm.sub(axis);
    at.sub(axis.applyQuaternion(parent.copy(basis).invert()));
   }
   end.addVectors(start,norm);
  }
  const d=norm.length();norm.multiplyScalar(1/d);
  bend.set(Math.sin(yaw)*.62+s*.06,0,1).applyQuaternion(basis);
  bend.addScaledVector(norm,-bend.dot(norm)).normalize();
  const along=(a*a-b*b+d*d)/(2*d);
  knee.copy(norm).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
  point(thigh,shin,knee);
  shin.getWorldPosition(axis);
  point(shin,foot,end.sub(axis));
  foot.quaternion.copy(foot.parent.getWorldQuaternion(parent).invert()).multiply(basis).multiply(footRot).multiply(rest);
  pair.instanced?.setMatrixAt(index,bladeAt.compose(at,footRot,scale));
 }
 let pair=null,beat=0,pace=0,push=0,fast=0,lean=0,check=0,shuffle=0,step=0;
 const {damp,smoothstep,clamp}=T.MathUtils;
 const air={
  pose(){
   // Let the ordinary jump tuck the knees. Keep the edges the same
   // distance below the boots at take-off and through the landing.
   figure.asset.root.position.y+=SOLE;
   if(!pair.instanced)return;
   const fromWorld=bladeAt.copy(holder.matrixWorld).invert();
   for(let i=0;i<side.length;i++){
    const j=side[i];
    j.foot.updateWorldMatrix(true,false);
    pair.instanced.setMatrixAt(i,flight.copy(fromWorld).multiply(j.foot.matrixWorld).multiply(j.local));
   }
   pair.instanced.instanceMatrix.needsUpdate=true;
  }
 };
 const flight=new T.Matrix4();
 return {
  jump(){return pair?.visible&&pair.merged===walker.merged ? air : null;},
  step(dt,speed,turnRate,accel,onIce){
   if(!pair||pair.merged!==walker.merged){pair?.dispose?.();pair=mount(walker,side);}
   pair.visible=false;
   const moving=smoothstep(speed,0,1.8);
   // A push takes half a cycle. Coasting keeps the knees low but lets
   // the feet collect. Turn the toes in only for the final short stop.
   const coasting=accel< -1.8;
   beat=(beat+dt*(.4+.048*speed)*moving)%1;
   step=(step+dt*1.65*moving)%1;
   pace=damp(pace,moving,12,dt);
   push=damp(push,coasting||!onIce?0:moving,12,dt);
   fast=damp(fast,onIce?smoothstep(speed,4.85,7.5):0,9,dt);
   lean=damp(lean,clamp(turnRate*.36,-1,1)*moving,7,dt);
   check=damp(check,onIce?smoothstep(-accel,1.8,5)*smoothstep(speed,.04,.84)*(1-smoothstep(speed,.94,2.4)):0,13,dt);
   shuffle=damp(shuffle,onIce?0:moving,14,dt);
   return this;
  },
  off(){
   if(!pair||!pair.visible&&pace===0)return;
   pair.visible=false;
   beat=pace=push=fast=lean=check=shuffle=step=0;
  },
  pose(){
   holder.getWorldQuaternion(basis);
   const t=beat*2%1,s=beat<.5?1:-1,pi=Math.PI;
   // Load the inside edge, push out and back, then unweight it. Both
   // blades run together for a moment before the other side takes over.
   const glide=Math.max(0,pace-shuffle);
   const sweep=smoothstep(t,0,.475)*(1-smoothstep(t,.475,.995))*push;
   const recovery=Math.sin(pi*clamp((t-.465)/.522,0,1))**2*push;
   const swing=s*Math.sin(pi*(t+.025))*push;
   const shoulder=s*sweep*.23-lean*.25;
   // The standing clip arches back from the waist. Hinge low, close the
   // knees beneath the jacket and lift the gaze back down the track.
   // The jump already folds the torso into a landing. Read the actual
   // bend before adding the push so the two poses never double up.
   bone('spine.006').getWorldPosition(axis).sub(bone('spine').getWorldPosition(start));
   axis.applyQuaternion(parent.copy(basis).invert());
   const pitch=Math.atan2(axis.z,axis.y);
   const braced=smoothstep(pitch,.05,.62);
   // Spread the arms to balance the landing before resuming the
   // cross-body sweep. This clears the chin on the way back up.
   const balance=smoothstep(pitch,.035,.37);
   const leanIn=(.02+.19*pace+.407*glide+.127*fast+.055*sweep-.13*check)*(1-braced);
   const twist=-.235*swing+.075*lean;
   const height=SOLE-.019-.054*pace-.096*glide-.036*fast-.008*sweep-.019*check;
   figure.asset.root.position.y=figure.restOffset+height;
   rotate(bone('spine.001'),leanIn*.81,twist*.6,shoulder*.7);
   rotate(bone('spine.003'),leanIn*.19,twist*.4,shoulder*.3);
   rotate(bone('spine.006'),-leanIn*.82,-twist,-shoulder*.58);
   for(let i=0;i<2;i++){
    const j=side[i],sign=j.s,free=s===sign;
    const stride=free?sweep:0,carry=free?recovery:0;
    const bootStep=sign*Math.sin(2*pi*step)*shuffle;
    const lift=carry*.103+Math.max(0,-sign*Math.cos(2*pi*step))*.069*shuffle;
    const x=sign*(.143+(.316+.048*fast)*stride+.062*check);
    const z=-.04+.062*glide-(.259+.042*fast)*stride+(free?0:.052*sweep)+bootStep*.143+.028*sign*lean*(1-stride);
    leg(j,i,x,z,lift,sign*(.06*(1-glide)+.49*stride-.25*check)+.05*lean,.164*carry);
    // The paw on the pushing side swings forward across the jacket.
    // The trailing elbow opens to the side to balance the blade.
    const arc=sign*swing*(.94+.18*fast)*(1-.72*balance),front=Math.max(0,arc),back=Math.max(0,-arc);
    const swingZ=arc-sign*Math.sin(2*pi*step)*shuffle*.30;
    const spread=.34+.07*pace+.34*Math.abs(lean)+.24*check+.25*balance;
    point(j.upper,j.fore,axis.set(sign*(spread+.63*back-.36*front),-1+.23*front,-.08+swingZ).applyQuaternion(basis));
    point(j.fore,j.hand,axis.set(sign*(spread*.82+.52*back-1.22*front),-.83+.69*front,.39+swingZ*1.21).applyQuaternion(basis));
   }
   pair.visible=true;
   if(pair.instanced)pair.instanced.instanceMatrix.needsUpdate=true;
  }
 };
}
