import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import layout from '../plan/selected-layout.js';
import {ATRIUM_STAGE} from '../plan/atrium-v2.js';
import {polygonGeometry} from '../v2/geometry.js';
import {STAGE_LIFT,stageLiftOpening} from '../v2/stage-lift-opening.js';
import {liftState,callLift,stepLift} from './lift-motion.js';

const {x,z,stageRise,room}=STAGE_LIFT;
const lower=layout.rooms.find(r=>r.id===room).y,stops=[{deck:5,y:lower+.016},{deck:6,y:layout.decks[5].y+stageRise}];
const top=stops[1].y,height=top-lower,travel=top-stops[0].y;
const apertureRadius=1.495,discRadius=1.485,inner=1.515,outer=1.59,thickness=.12,door=.74,header=2.48,tau=2*Math.PI;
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
function glyphs(){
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

function shutter(group){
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
   const u=j/rows,r=T.MathUtils.lerp(apertureRadius*open,apertureRadius+.018,u),a=tau*(i+k/cols)/6+.06*(k/cols-.5)+.86*(1-u)*(1-open);
   p.setXYZ(n++, ...point(r,a,-.005-.002*(i%3)));
  }
  p.needsUpdate=true;
 };
}

export function createStageLift(colliders){
 const group=new T.Group(),solid=new T.Group(),car=new T.Group();
 group.name='Common_stage_lift';group.position.set(x,lower,z);solid.position.copy(group.position);group.add(car);
 const black=paint('Stage_lift_blackened_steel',0x20282a,.54,.62),ring=paint('Stage_lift_ring_steel',0x323a3c,.46,.66);
 const orange=glow('Stage_lift_orange_trace',0xff852a),green=glow('Stage_lift_green_trace',0x43f681),dim=glow('Stage_lift_green_etch',0x36a979);
 black.side=T.DoubleSide;
 const shell=[cylinder(inner,0,header,door,tau-2*door),cylinder(inner,header,height-.022),
  cylinder(outer,0,header,door,tau-2*door),cylinder(outer,header,3.41)];
 const wall=batch(group,'Stage_lift_shaft_wall',shell,black);solid.add(wall.clone());
 const collar=polygonGeometry(stageLiftOpening(0,0),[stageLiftOpening(0,0).map(([a,b])=>[a*apertureRadius/STAGE_LIFT.cutRadius,b*apertureRadius/STAGE_LIFT.cutRadius])],height,.066);
 const rim=add(group,'Stage_lift_iris_ring_floor',collar,ring);solid.add(rim.clone());
 add(group,'Stage_lift_iris_orange_rim',arc(1.568,.021,height+.002),orange);
 add(group,'Stage_lift_shaft_glyphs',glyphs(),dim);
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
 const floor=floorDisc(discRadius);add(car,'Stage_lift_platform',floor,finish);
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
 const drawShutter=shutter(group),iris=floorDisc(apertureRadius+.009),matrix=new T.Matrix4();
 const triangles=g=>{const flat=g.toNonIndexed(),p=flat.attributes.position.array;flat.dispose();return p;};
 const platform=colliders.addMover('stage-lift-platform',triangles(floor));
 const cover=colliders.addMover('stage-lift-iris',triangles(iris),matrix.makeTranslation(x,top,z));iris.dispose();
 colliders.addStatic(solid);

 // Use the existing lift acceleration and braking. Only the height drives this lid.
 const lift=liftState({parked:5,stops});
 let aperture=-1,carried=false;
 const sync=()=>{
  const open=(lift.y-stops[0].y)/travel;
  if(open===aperture)return;
  aperture=open;drawShutter(open);cover.enabled=open===0;
  car.position.y=lift.y-lower;platform.place(matrix.makeTranslation(x,lift.y,z));
 };
 sync();
 const radius=p=>Math.hypot(p.x-x,p.z-z),inside=p=>radius(p)<=discRadius&&Math.abs(p.y-lift.y)<.06;
 function target(p){
  if(lift.phase!=='open')return null;
  const d=radius(p);
  if(inside(p))return {kind:'stage-lift',stop:1-lift.at,label:lift.at?'Ride to the Green Room':'Ride to the '+ATRIUM_STAGE.name};
  if(lift.at===0&&Math.abs(p.y-top)<.2&&d>=apertureRadius&&d<2.75)return {kind:'stage-lift',stop:1,label:'Call the stage lift'};
  if(lift.at===1&&Math.abs(p.y-lower)<.2&&p.x<x-.95&&d<2.9&&Math.abs(p.z-z)<1.1)return {kind:'stage-lift',stop:0,label:'Call the stage lift'};
  return null;
 }
 return {group,lift,inside,target,get aperture(){return aperture;},get riding(){return lift.phase==='moving'&&carried;},
  use(stop){if(lift.phase==='open'&&stop===1-lift.at){callLift(lift,stop,{now:true});lift.phase='closed';lift.doors=0;}},
  update(dt,w){
   if(lift.phase!=='moving'&&!lift.calls.size)return;
   const p=w.position,before=lift.y,d=radius(p);
   carried=inside(p)&&w.velocity.y<=.05&&(w.grounded||p.y>=before-.025);
   const dy=stepLift(lift,stops,dt*.82);
   sync();
   // Catch a falling walker before the rising platform can cross their feet between frames.
   if(dy>0&&d<=discRadius&&w.velocity.y<=0&&p.y>=before-.025&&p.y<=lift.y+.025)carried=true;
   if(carried){
    // Centre a rider near the rim so their head also clears the opening.
    if(d>.55){const scale=Math.max(.55,d-2.4*dt)/d;p.x=x+(p.x-x)*scale;p.z=z+(p.z-z)*scale;}
    p.y=lift.y;w.top=lift.y;w.velocity.set(0,0,0);w.settle();
   }else if(dy<0&&d<discRadius+w.body.radius&&p.y<before&&p.y+w.body.height>lift.y-thickness){
    // The doorway leads straight to a clear part of the Green Room aisle.
    w.place(new T.Vector3(x-2.07,stops[0].y,z));
   }
   if(lift.phase==='opening'){lift.phase='open';lift.doors=1;}
  },
 };
}
