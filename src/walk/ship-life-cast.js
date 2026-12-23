import {lightFigure} from './figure-light.js';
import {makeGrip} from './ship-life-grip.js';
import {PICKUP} from './atrium-provisions.js';
import * as T from 'three';
import {aim,relaxPose,turn} from '../cosmo-pose.js';
import {createFurColour} from './fur.js';
import {mergeSkinnedParts} from './merged-skin.js';
import {fitDisplay,makeProp} from './ship-life-props.js';

const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1);
const {smoothstep}=T.MathUtils;
const beat=(t,center,radius)=>1-smoothstep(Math.abs(t-center),radius*.23,radius);

// Tint only the dark cloth above the waistband. Use bind coordinates so
// the reflective bands stay on sleeves as the marshaller raises both paws.
function dress(cat,index){
 const coat=new T.Color(),crew={value:0};
 const cloth=cat.meshes.find(m=>m.material.name==='clothes').material;
 cloth.customProgramCacheKey=()=>'ship-life-jacket-v1';
 cloth.onBeforeCompile=s=>{
  s.uniforms.dutyCoat={value:coat};s.uniforms.dutyBand=crew;
  s.vertexShader='varying vec3 coatAt;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n coatAt=position;');
  s.fragmentShader='varying vec3 coatAt; uniform vec3 dutyCoat; uniform float dutyBand;\n'+
   s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float darkCloth=1.-smoothstep(.045,.20,diffuseColor.r);
    float coatMask=smoothstep(.54,.61,coatAt.y)*darkCloth;
    float cuff=abs(coatAt.x);
    float stripe=max(1.-smoothstep(.011,.016,abs(cuff-.36)),1.-smoothstep(.007,.011,abs(cuff-.41)));
    float hem=(1.-smoothstep(.017,.022,abs(coatAt.y-.675)))*(1.-smoothstep(.21,.26,cuff));
    vec3 fabric=dutyCoat*(.56+min(.61,diffuseColor.g*21.));
    diffuseColor.rgb+=coatMask*fabric;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.79,.49),max(hem,stripe)*dutyBand*coatMask);
   `);
 };
 return role=>{
  const work=role==='signal'||role==='flight'||role==='engineer';
  crew.value=Number(work);
  coat.setHex(work?(role==='signal'?0xff6124:0x136278):
   role==='reader'?0x883749:role==='training'?0x1c7976:role==='service'?0x205247:
   role==='break'?0xb95131:index?0x264270:0x653450);
 };
}

// Two local performers share all the stops. Build key poses in the rig's
// own frame once on entering a scene. Only the moving joints interpolate.
export async function makePerformer(createCat,index){
 const cat=await createCat({height:1.75,castShadow:false,receiveShadow:true});
 relaxPose(cat);
 cat.root.position.y=-new T.Box3().setFromObject(cat.root,true).min.y;
 cat.root.updateMatrixWorld(true);
 const changeFur=createFurColour(cat),costume=dress(cat,index);
 for(const part of cat.meshes)lightFigure(part.material);
 const merged=mergeSkinnedParts(cat.meshes),group=new T.Group();
 group.add(cat.root);
 const skeleton=cat.meshes[0].skeleton;
 const bone=name=>skeleton.getBoneByName(T.PropertyBinding.sanitizeNodeName(name));
 const head=bone('spine.006'),chest=bone('spine.003'),tail=bone('Tail_springBone_1');
 const rest=skeleton.bones.map(b=>b.quaternion.clone());
 const props=new Map(),arms=[],joints=[];
 let duty,display,interact,glanceAt=0;
 const target=new T.Vector3(),touch=new T.Vector3(),resting=new T.Vector3();
 const grip=(side,kind)=>makeGrip(group,bone,side,kind);
 function carry(kind,side){
  const id=kind+side;
  if(!props.has(id)){
   const o=makeProp(kind);o.name='Carried '+kind;props.set(id,o);
   if(kind==='tablet')display=fitDisplay(o);
  }
  const prop=props.get(id);
  group.add(prop);
  return prop;
 }
 function drinkOrEat(kind,side,serve=false){
  const paw=grip(side,kind),prop=carry(kind,side),sip=kind==='coffee';
  prop.rotation.x=0; // The server may inherit a cup mid-sip from the lakeside guest.
  const sign=side==='L'?1:-1;
  // Centre of the muzzle on the skinned face, below the nose. Place the
  // near edge of the cup or bun here, never its centre.
  const edge=sip?new T.Vector3(0,.067,-.052):new T.Vector3(0,0,-.059);
  return (t,lift,tip)=>{
   const bob=Math.sin(t*1.58)*.009;
   if(serve){
    prop.position.set(.105,1.06+bob,.252);
    prop.position.lerp(target.set(PICKUP.across,PICKUP.y+.0625,PICKUP.reach),lift);
    prop.position.y+=.065*Math.sin(lift*Math.PI);
    // Unhook the fingers sideways before drawing the arm away. Reverse
    // this path to take the cup back only after the hand closes again.
    const release=smoothstep(t%9,2.68,3.64)*(1-smoothstep(t%9,5.3,6.25));
    const away=smoothstep(release,.42,1);
    target.copy(prop.position);
    target.x+=.133*smoothstep(release,0,.64);
    target.z-=.182*away;
    target.y+=.04*release;
    paw.place(target,-.45+.77*release);
    return;
   }
   prop.rotation.x=sip?-.43*tip:0;
   resting.set(sign*(.177-.026*lift),.944+bob,.284);
   touch.set(0,.09,.249);
   group.worldToLocal(head.localToWorld(touch));
   touch.sub(target.copy(edge).applyQuaternion(prop.quaternion));
   prop.position.lerpVectors(resting,touch,lift);
   prop.position.z+=.066*Math.sin(lift*Math.PI);
   paw.place(prop.position,-sign*(.45+.19*lift),-.24*lift);
  };
 }
 function study(book){
  const support=grip('L','support'),finger=grip('R','point');
  const prop=carry(book?'book':'tablet','L'),leaf=prop.getObjectByName('Turning leaf');
  return (t)=>{
   const phase=t%12,scan=beat(phase,3.9,1.36),tap=beat(phase,6,.61);
   const flip=smoothstep(phase,3.44,4.39);
   prop.position.set(.012,.882+Math.sin(t*1.48)*.007,.365);
   prop.rotation.x=book?-.34:-.52;
   if(leaf)leaf.rotation.z=-.24-flip*(Math.PI-.48);
   // The left palm carries the underside while the right index travels
   // over the page or touches the tablet. Both follow the same prop frame.
   const onProp=(x,y,z)=>target.set(x,y,z).applyQuaternion(prop.quaternion).add(prop.position);
   support.place(onProp(.11,book?-.01:-.019,.004),-.29,book?.23:.05,-1.10);
   if(book){
    const u=phase<4.4?flip:smoothstep(5.6-phase,0,1.2);
    const angle=.24+u*(Math.PI-.48);
    const lifting=phase<4.4;
    onProp(-.094*Math.cos(angle),.044+.094*Math.sin(angle)+(lifting?0:.033*beat(phase,5,.64)),-.016+.026*Math.cos(t*1.7));
   }else onProp(-.08+.072*scan,.025+.048*(1-Math.max(scan,tap)),-.025+.062*tap);
   finger.place(target,.73+.18*scan,book?.95:1.11,-.65);
  };
 }
 function arm(side,upper,lower,endUpper=upper,endLower=lower){
  const a=bone('upper_arm.'+side),b=bone('forearm.'+side),c=bone('hand.'+side);
  const point=(u,v)=>{aim(a,b,new T.Vector3(...u));aim(b,c,new T.Vector3(...v));};
  point(endUpper,endLower);
  const qa=a.quaternion.clone(),qb=b.quaternion.clone();
  point(upper,lower);
  arms.push({side,a,b,qa,qb,ra:a.quaternion.clone(),rb:b.quaternion.clone()});
 }
 function motion(bone,axis){
  const local=axis.clone().applyQuaternion(bone.parent.getWorldQuaternion(new T.Quaternion()).invert());
  const q=new T.Quaternion(),home=bone.quaternion.clone();
  joints.push({bone,home});
  return angle=>bone.quaternion.premultiply(q.setFromAxisAngle(local,angle));
 }
 let glance,nod,sway,breathe,swish;
 function set(stop){
  for(const prop of props.values())prop.removeFromParent();
  arms.length=0;joints.length=0;
  duty=stop;glanceAt=0;group.name='Duty '+stop.role;
  group.position.set(0,0,0);group.rotation.set(0,0,0);
  skeleton.bones.forEach((b,i)=>b.quaternion.copy(rest[i]));
  group.updateMatrixWorld(true);
  const {role}=stop;
  costume(role);
  changeFur(role==='reader'||role==='engineer'||role==='break'?4:role==='lookout'||role==='service'?2:index?1:3);
  interact=null;
  if(role==='reader'||role==='engineer'||role==='flight'){
   interact=study(role==='reader');
   turn(head,X,16);
  }else if(role==='training'||role==='signal'){
   const train=role==='training',kind=train?'weight':'baton',hands=[];
   for(const s of [-1,1]){
    const side=s===1?'L':'R';
    if(train)arm(side,[s*.41,-1,-.04],[s*.1,-1,.45],[s*.46,-1,.12],[-s*.15,.84,.61]);
    else arm(side,[s,-.52,.4],[s*.7,.68,.4],[s*.85,.53,.28],[s*.08,1,.12]);
    hands.push(grip(side,kind).handle(carry(kind,side)));
   }
   interact=()=>{for(const pose of hands)pose();};
  }else if(role==='break'){
   interact=drinkOrEat('roll','R');
  }else if(role==='service'||role==='listener'){
   interact=drinkOrEat('coffee','L',role==='service');
  }else if(role==='speaker'){
   arm('R',[-.28,-1,.16],[.12,-.88,.58],[-.88,-.76,.52],[-.23,.64,1]);
   arm('L',[.26,-1,.09],[.04,-1,.42],[.55,-1,.17],[-.28,.14,1]);
  }else if(role==='lookout')turn(head,X,-14);
  glance=motion(head,Y);nod=motion(head,X);sway=motion(chest,Z);breathe=motion(chest,X);swish=motion(tail,Y);
  group.position.set(stop.x,stop.y,stop.z);group.rotation.y=stop.yaw;
 }
 function update(t,visitor,dt=0){
  const role=duty.role,phase=t%13;
  const speech=beat(phase,2.5,2.4)+beat(phase,8,1.8);
  const reply=beat(phase,5.4,1.2)+beat(phase,11,1.45);
  const work=role==='engineer'||role==='flight';
  const busy=work||role==='reader',sip=role==='listener',bite=role==='break';
  const wave=t*(index?1.39:1.64)+index*3;
  // Sip while the other guest speaks. Anticipate the lift with the gaze,
  // pause at the muzzle, then lower the paw before looking up again.
  const cycle=sip?phase:t%10;
  const lift=sip?beat(phase,8.2,1.94):bite?beat(cycle,4,1.5):role==='service'?smoothstep(t%9,1,2.54)*(1-smoothstep(t%9,6.4,8)):0;
  const tip=sip?beat(phase,8.31,.59):0;
  const look=sip?beat(phase,7.49,1.73):bite?beat(cycle,3.39,1.62):0;
  const action=role==='speaker'?speech:role==='signal'?beat(t%8,4,3.5):0;
  for(const {bone,home} of joints)bone.quaternion.copy(home);
  sway(.026*Math.sin(wave*.56)+.024*speech*(role==='speaker'));
  breathe(.018*Math.sin(wave)+(busy?.036:0));
  const partner=role==='speaker'||sip;
  const gaze=busy?.14+.121*Math.sin(1.39*t):partner?.13+.07*Math.sin(wave*.64):.15*Math.sin(wave*.41);
  // A passing visitor earns a glance between gestures. A guest outside
  // the view cone can't make a cat wrench its head around backwards.
  if(visitor&&(role==='service'||role==='speaker'||role==='lookout')){
   const x=visitor.x-duty.x,z=visitor.z-duty.z;
   const bearing=Math.atan2(x,z)-duty.yaw;
   const visible=Math.cos(bearing)>.04&&Math.abs(visitor.y-duty.y)<1.2;
   const attention=visible?(1-smoothstep(x*x+z*z,3,18)):0;
   const pause=role==='service'?1-lift:role==='speaker'?beat(phase,11.1,1.68):beat(t%15,7,2.55);
   glanceAt=T.MathUtils.damp(glanceAt,.49*Math.sin(bearing)*attention*pause,5,dt);
  }
  glance(gaze+glanceAt+(role==='lookout'?.37*Math.sin(t*.54):0)+(sip?.16:-.18)*look);
  nod(.026*Math.sin(wave)+.17*look-.092*tip+(sip?reply*.115*Math.sin(t*6):role==='speaker'?.076*speech:
   bite?.045*beat(cycle,5.4,1.0)*Math.cos(t*10):work?-.315*beat(t%12,10,1.85):0));
  swish(.29*Math.sin(wave*.77)+.085*Math.sin(wave*2.1));
  for(const {a,b,side,ra,rb,qa,qb} of arms){
   const f=role==='speaker'?(side==='L'?beat(phase,8.45,1.38):action*(.9+.1*Math.sin(5*t))):role==='training'?.5+.48*Math.cos(t*2.22)*(side==='L'?1:-1):action;
   a.quaternion.copy(ra).slerp(qa,f);b.quaternion.copy(rb).slerp(qb,f);
  }
  interact?.(t,lift,tip);
  if(work)display(t,role==='flight');
 }
 return {group,set,update,dispose(){
  for(const prop of props.values())prop.traverse(o=>{
   if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}
  });
  merged.dispose();cat.dispose();group.removeFromParent();
 }};
}
