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
 const merged=mergeSkinnedParts(cat.meshes),group=new T.Group();
 group.add(cat.root);
 const skeleton=cat.meshes[0].skeleton;
 const bone=name=>skeleton.getBoneByName(T.PropertyBinding.sanitizeNodeName(name));
 const head=bone('spine.006'),chest=bone('spine.003'),tail=bone('Tail_springBone_1');
 const rest=skeleton.bones.map(b=>b.quaternion.clone());
 const props=new Map(),arms=[],joints=[];
 let duty,display;
 function hold(kind,side,offset,pitch=0){
  const id=kind+side;
  if(!props.has(id)){
   const o=makeProp(kind);o.name='Carried '+kind;props.set(id,o);
   if(kind==='tablet')display=fitDisplay(o);
  }
  const prop=props.get(id),wrist=bone('hand.'+side);
  prop.position.copy(wrist.getWorldPosition(new T.Vector3())).add(new T.Vector3(...offset));
  prop.rotation.set(pitch,0,0);prop.scale.setScalar(1);
  // The book and tablet rest across both palms.
  if(kind==='tablet'||kind==='book'){
   prop.position.x=0;chest.attach(prop);
  }else wrist.attach(prop);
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
  duty=stop;group.name='Duty '+stop.role;
  group.position.set(0,0,0);group.rotation.set(0,0,0);
  skeleton.bones.forEach((b,i)=>b.quaternion.copy(rest[i]));
  group.updateMatrixWorld(true);
  const {role}=stop;
  costume(role);
  changeFur(role==='reader'||role==='engineer'||role==='break'?4:role==='lookout'||role==='service'?2:index?1:3);
  if(role==='reader'||role==='engineer'||role==='flight'){
   const book=role==='reader';
   for(const s of [-1,1])arm(s===1?'L':'R',[s*.34,-1,.38],[-s*.39,.52,1]);
   hold(book?'book':'tablet','L',[0,.046,.055],-.69);
   turn(head,X,24);
  }else if(role==='training'){
   for(const s of [-1,1]){
    const side=s===1?'L':'R';
    arm(side,[s*.41,-1,-.04],[s*.1,-1,.45],[s*.46,-1,.12],[-s*.15,.84,.61]);
    hold('weight',side,[s*.018,-.047,.046]);
   }
  }else if(role==='break'){
   arm('R',[-.37,-1,.57],[.34,.23,1],[-.5,.08,1],[.9,1,.24]);
   hold('roll','R',[.02,.043,.045]);
  }else if(role==='service'){
   arm('L',[.19,-1,.76],[-.52,.61,1],[.37,-.63,1],[.2,.08,1]);
   turn(head,X,14);
  }else if(role==='signal'){
   arm('L',[1,-.52,.4],[.7,.68,.4],[.85,.53,.28],[-.06,1,.12]);
   arm('R',[-1,-.52,.4],[-.7,.68,.4],[-.85,.53,.28],[.06,1,.12]);
   for(const s of [-1,1])hold('baton',s===1?'L':'R',[s*.044,.047,.021],.25);
  }else if(role==='listener'){
   arm('L',[.35,-1,.4],[-.53,.67,1]);
   hold('coffee','L',[-.025,.044,.053]);
  }else if(role==='speaker'){
   arm('R',[-.42,-1,.39],[.26,.07,1],[-.95,-.52,.52],[-.37,.69,1]);
  }else if(role==='lookout')turn(head,X,-14);
  glance=motion(head,Y);nod=motion(head,X);sway=motion(chest,Z);breathe=motion(chest,X);swish=motion(tail,Y);
  group.position.set(stop.x,stop.y,stop.z);group.rotation.y=stop.yaw;
 }
 function update(t){
  const role=duty.role,phase=t%13;
  const speech=beat(phase,2.5,2.4)+beat(phase,8,1.8);
  const reply=beat(phase,5.4,1.2)+beat(phase,11,1.45);
  const work=role==='engineer'||role==='flight';
  const busy=work||role==='reader';
  const wave=t*(index?1.39:1.64)+index*3;
  const action=role==='speaker'?speech:role==='break'?beat(t%10,4,2.2):
   role==='service'?beat(t%6,3,2.4):role==='signal'?beat(t%8,4,3.5):0;
  for(const {bone,home} of joints)bone.quaternion.copy(home);
  sway(.029*Math.sin(wave*.56));
  breathe(.023*Math.sin(wave)+(busy?.055:0));
  glance(.20*Math.sin(wave*.41)+(role==='lookout'?.37*Math.sin(t*.54):0));
  nod(.029*Math.sin(wave)+(role==='listener'?reply*.15*Math.sin(t*6):role==='speaker'?.076*speech:
   role==='break'?.21*action:work?-.37*beat(t%12,10,1.85):0));
  swish(.29*Math.sin(wave*.77)+.085*Math.sin(wave*2.1));
  for(const {a,b,side,ra,rb,qa,qb} of arms){
   const f=role==='training'?.5+.48*Math.cos(t*2.22)*(side==='L'?1:-1):action;
   a.quaternion.copy(ra).slerp(qa,f);b.quaternion.copy(rb).slerp(qb,f);
  }
  if(work)display(t,role==='flight');
 }
 return {group,set,update,dispose(){
  for(const prop of props.values())prop.traverse(o=>{
   if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}
  });
  merged.dispose();cat.dispose();group.removeFromParent();
 }};
}
