import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {polygonGeometry} from './geometry.js';
import {STAGE_LIFT,stageLiftOpening} from './stage-lift-opening.js';

export const apertureRadius=1.495,discRadius=1.485,irisOuter=apertureRadius+.018,thickness=.12;
const inner=1.515,outer=1.59,door=.74,header=2.48,tau=2*Math.PI;
const point=(r,a,y)=>[-r*Math.cos(a),y,r*Math.sin(a)];
const paint=(name,color,roughness,metalness,emissive=color)=>new T.MeshStandardMaterial({name,color,roughness,metalness,emissive,emissiveIntensity:.16});
const glow=(name,color)=>new T.MeshBasicMaterial({name,color,toneMapped:false,side:T.DoubleSide});
function add(group,name,g,m){const mesh=new T.Mesh(g,m);mesh.name=name;group.add(mesh);return mesh;}
function batch(group,name,geometries,material){
 const g=mergeGeometries(geometries);geometries.forEach(g=>g.dispose());return add(group,name,g,material);
}
function arc(r,w,y,a=0,span=tau){return new T.RingGeometry(r-w/2,r+w/2,Math.max(3,Math.ceil(64*span/tau)),1,a,span).rotateX(-Math.PI/2).translate(0,y,0);}
function cylinder(r,lo,hi,a=0,span=tau){return new T.CylinderGeometry(r,r,hi-lo,Math.ceil(64*span/tau),1,true,a,span).rotateY(-Math.PI/2).translate(0,(lo+hi)/2,0);}
function floorDisc(radius){return new T.CylinderGeometry(radius,radius,thickness,64).translate(0,-thickness/2,0);}

// Etched light strokes follow the curvature of the inside wall.
function glyphs(height){
 const r=inner-.009,positions=[];
 const stroke=(a,y,u,v,s,t,w=.015)=>{
  const dx=s-u,dy=t-v,k=w/(2*Math.hypot(dx,dy)),p=[[-dy*k,dx*k],[dy*k,-dx*k]];
  const q=[...p.map(([i,j])=>point(r,a+(u+i)/r,y+v+j)),...p.map(([i,j])=>point(r,a+(s+i)/r,y+t+j))];
  for(const i of [0,1,2,2,1,3])positions.push(...q[i]);
 };
 const marks=[[[0,.08],[.072,0],[0,-.08],[-.072,0],[0,.08]],[[.074,.073],[-.07,.073],[0,0],[-.07,-.073],[.074,-.073]],
  [[-.075,-.075],[.075,-.075],[.075,.075],[-.015,.075],[-.015,-.015],[.036,-.015]],[[.07,-.07],[-.07,0],[0,.07],[.07,0],[-.07,-.07]]];
 for(let j=0;j<8;j++)for(let i=0;i<28;i++){
  const a=(i+(j%2)*.5)*tau/28,y=.42+j*.48+.05*Math.sin(i*.55+j);
  if(y<header+.12&&(a<door+.12||a>tau-door-.12))continue;
  const path=marks[(i*7+j*3+i*j)%marks.length];
  for(let k=1;k<path.length;k++)stroke(a,y,...path[k-1],...path[k]);
  stroke(a,y,.102,-.046,.102,.046,.009);
 }
 for(const y of [.18,2.59,height-.18])for(let i=0;i<64;i++){
  const a=i*tau/64;if(y<header&&(a<door+.14||a>tau-door-.14))continue;
  stroke(a,y,-.044,0,.044,0,.010);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();return g;
}

function shutter(group,height){
 const rows=5,cols=16,g=new T.BufferGeometry(),positions=[],colors=[],indices=[];
 for(let i=0;i<6;i++){
  const start=positions.length/3;
  for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
   positions.push(0,0,0);
   const c=new T.Color(k===0?0x15191e:k===1?0x4f5659:i%2?0x353c40:0x303539).multiplyScalar(.78+.22*j/rows);
   colors.push(c.r,c.g,c.b);
   if(j<rows&&k<cols){const a=start+j*(cols+1)+k,b=a+cols+1;indices.push(a,b,a+1,a+1,b,b+1);}
  }
 }
 const p=new T.Float32BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
 g.setAttribute('position',p);g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);
 g.setAttribute('normal',new T.Float32BufferAttribute(positions.map((_,i)=>i%3===1?1:0),3));
 g.boundingSphere=new T.Sphere(new T.Vector3(),apertureRadius+.03);
 const material=paint('Stage_lift_iris_blades',0xffffff,.61,.6,0x202020);
 material.vertexColors=true;material.side=T.DoubleSide;
 const blades=add(group,'Stage_lift_six_blade_iris',g,material);blades.position.y=height;
 return open=>{
  blades.visible=open<1;
  if(!blades.visible)return;
  let n=0;
  for(let i=0;i<6;i++)for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
   const u=j/rows,r=T.MathUtils.lerp(apertureRadius*open,irisOuter,u),a=tau*(i+k/cols)/6+.06*(k/cols-.5)+.86*(1-u)*(1-open);
   p.setXYZ(n++, ...point(r,a,-.005-.002*(i%3)));
  }
  p.needsUpdate=true;
 };
}

export function createStageLiftModel({x,z,lower,top,yaw},{shaft=true,iris=true}={}){
 const height=top-lower,group=new T.Group(),car=new T.Group();
 group.name='Common_stage_lift';group.position.set(x,lower,z);group.rotation.y=yaw;
 let floor,wall,rim,drawShutter;
 const black=paint('Stage_lift_blackened_steel',0x20282a,.54,.62),ring=paint('Stage_lift_ring_steel',0x323a3c,.46,.66);
 const orange=glow('Stage_lift_orange_trace',0xff852a),green=glow('Stage_lift_green_trace',0x43f681),dim=glow('Stage_lift_green_etch',0x36a979);
 black.side=T.DoubleSide;
 if(shaft){
  group.add(car);car.position.y=STAGE_LIFT.parkedRise;
  const shell=[cylinder(inner,0,header,door,tau-2*door),cylinder(inner,header,height-.022),
   cylinder(outer,0,header,door,tau-2*door),cylinder(outer,header,3.41)];
  wall=batch(group,'Stage_lift_shaft_wall',shell,black);
  add(group,'Stage_lift_shaft_glyphs',glyphs(height),dim);
  const doorFrame=[],doorLight=[];
  for(const a of [-door,door]){
   const [px,,pz]=point((outer+inner)/2,a,0);
   doorFrame.push(new T.BoxGeometry(outer-inner+.04,header,.046).rotateY(a).translate(px,header/2,pz));
   const [lx,,lz]=point(outer+.008,a,0);
   doorLight.push(new T.BoxGeometry(.018,header-.16,.020).rotateY(a).translate(lx,header/2,lz));
  }
  doorFrame.push(cylinder(outer+.015,header-.045,header+.055,-door,2*door));
  doorLight.push(cylinder(outer+.017,header+.048,header+.065,-door,2*door));
  batch(group,'Stage_lift_door_frame',doorFrame,ring);
  batch(group,'Stage_lift_door_lights',doorLight,green);
  const finish=paint('Stage_lift_worn_platform',0x303837,.72,.58);
  floor=floorDisc(discRadius);add(car,'Stage_lift_platform',floor,finish);
  const marks=[];
  for(const r of [.30,.68,1.16,1.35])for(let i=0;i<8;i++){
   const a=i*tau/8;
   marks.push(arc(r,.024,.002,a+.11,.57));
  }
  for(let i=0;i<8;i++)marks.push(new T.BoxGeometry(.52,.002,.023).translate(.98,.002,0).rotateY(i*tau/8));
  batch(car,'Stage_lift_platform_circuit',marks,green);
  add(car,'Stage_lift_platform_orange_rim',arc(discRadius-.017,.019,.002),orange);
  const scuffs=[];
  for(let i=0;i<52;i++){
   const angle=i*2.39996,r=.44+(i*13%97)/100;
   scuffs.push(arc(r,.003,.001,angle,.015+(i%5)*.02));
  }
  batch(car,'Stage_lift_platform_scuffs',scuffs,paint('Stage_lift_brushed_edges',0x48504e,.86,.48));
 }
 if(iris){
  const opening=stageLiftOpening(),scale=apertureRadius/STAGE_LIFT.cutRadius;
  const collar=polygonGeometry(opening,[opening.map(([a,b])=>[a*scale,b*scale])],height,.066);
  rim=add(group,'Stage_lift_iris_ring_floor',collar,ring);
  add(group,'Stage_lift_iris_orange_rim',arc(1.568,.021,height+.002),orange);
  drawShutter=shutter(group,height);drawShutter(0);
 }
 return {group,car,floor,wall,rim,drawShutter};
}
