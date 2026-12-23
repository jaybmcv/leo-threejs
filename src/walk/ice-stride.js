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
  const reach=a+b-.001;
  if(norm.lengthSq()>reach*reach){
   const h=Math.sqrt(Math.max(0,reach*reach-norm.x*norm.x-norm.z*norm.z));
   at.y+=-norm.y-h;end.y=start.y-h;norm.y=-h;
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
 let pair=null,beat=0,pace=0,push=0,lean=0,check=0,shuffle=0,step=0;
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
   // A half beat for the push and recovery. A brief two-foot glide
   // before the opposite edge takes over. Quicker steps on rubber.
   beat=(beat+dt*(.4+.048*speed)*moving)%1;
   step=(step+dt*1.65*moving)%1;
   pace=damp(pace,moving,12,dt);
   push=damp(push,(accel< -1.8||!onIce?0:moving)*(.64+.36*smoothstep(speed,1.5,5)),12,dt);
   lean=damp(lean,clamp(turnRate*.36,-1,1)*moving,7,dt);
   check=damp(check,onIce?smoothstep(-accel,1.8,5)*smoothstep(speed,.04,.84):0,13,dt);
   shuffle=damp(shuffle,onIce?0:moving,14,dt);
   return this;
  },
  off(){
   if(!pair||!pair.visible&&pace===0)return;
   pair.visible=false;
   beat=pace=push=lean=check=shuffle=step=0;
  },
  pose(){
   holder.getWorldQuaternion(basis);
   const t=beat*2%1,s=beat<.5?1:-1,pi=Math.PI;
   const sweep=smoothstep(t,.01,.42)*(1-smoothstep(t,.42,.82))*push;
   const recovery=Math.sin(pi*clamp((t-.36)/.47,0,1))**2*push;
   const swing=s*Math.sin(pi*(t+.08))*push;
   const shoulder=s*sweep*.15-lean*.235;
   const leanIn=.02+.191*pace+.047*sweep-.096*check;
   const twist=-.14*swing+.075*lean;
   const height=SOLE-.019-.054*pace-.036*sweep-.054*check;
   figure.asset.root.position.y=figure.restOffset+height;
   rotate(bone('spine.001'),leanIn*.58,twist*.6,shoulder*.7);
   rotate(bone('spine.003'),leanIn*.42,twist*.4,shoulder*.3);
   rotate(bone('spine.006'),-leanIn*.83,-twist,-shoulder*.58);
   for(let i=0;i<2;i++){
    const j=side[i],sign=j.s,free=s===sign;
    const stride=free?sweep:0,carry=free?recovery:0;
    const bootStep=sign*Math.sin(2*pi*step)*shuffle;
    const lift=carry*.086+Math.max(0,-sign*Math.cos(2*pi*step))*.069*shuffle;
    const x=sign*(.143+.168*stride+.062*check);
    const z=-.04-.156*stride+(free?0:.071*sweep)+bootStep*.143+.028*sign*lean;
    leg(j,i,x,z,lift,sign*(.06+.334*stride-.25*check)+.05*lean,.102*carry);
    const swingZ=sign*(swing*.46-Math.sin(2*pi*step)*shuffle*.30);
    const spread=sign*(.25+.16*pace+.37*Math.abs(lean)+.24*check);
    point(j.upper,j.fore,axis.set(spread,-1,-.08+swingZ).applyQuaternion(basis));
    point(j.fore,j.hand,axis.set(spread*.82,-.83,.39+swingZ*1.28).applyQuaternion(basis));
   }
   pair.visible=true;
   if(pair.instanced)pair.instanced.instanceMatrix.needsUpdate=true;
  }
 };
}
