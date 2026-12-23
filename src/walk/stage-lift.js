import * as T from 'three';
import layout from '../plan/selected-layout.js';
import {ATRIUM_STAGE} from '../plan/atrium-v2.js';
import {apertureRadius,discRadius,irisOuter,thickness,createStageLiftModel} from '../v2/stage-lift-model.js';
import {STAGE_LIFT,stageLiftPlacement} from '../v2/stage-lift-opening.js';
import {liftState,callLift,stepLift} from './lift-motion.js';

const triangles=g=>{const flat=g.toNonIndexed(),p=flat.attributes.position.array;flat.dispose();return p;};

// Keep the outer edge in place. Only the inner edge retracts with the blades.
function irisCollision(colliders,matrix){
 const inner=.5,ring=new T.RingGeometry(inner,irisOuter,128).rotateX(-Math.PI/2);
 const template=triangles(ring);ring.dispose();
 const cover=colliders.addMover('stage-lift-iris',template,matrix);
 // Packing pools vertices but keeps triangle order. Restore the local triangle soup before moving it.
 const position=new T.BufferAttribute(template.slice(),3),edge=[];
 cover.bvh.geometry.setIndex(null).setAttribute('position',position);
 for(let i=0;i<position.count;i++)if(Math.hypot(position.getX(i),position.getZ(i))<1)edge.push(i);
 return open=>{
  cover.enabled=open<1;
  if(!cover.enabled)return;
  const scale=apertureRadius*open/inner;
  for(const i of edge)position.setXYZ(i,template[i*3]*scale,0,template[i*3+2]*scale);
  cover.bvh.refit();
 };
}

export function createStageLift(colliders,placement=stageLiftPlacement(layout)){
 const {x,z,lower,top}=placement,stops=[{deck:5,y:lower+STAGE_LIFT.parkedRise},{deck:6,y:top}];
 const travel=top-stops[0].y,{group,car,floor,wall,rim,drawShutter}=createStageLiftModel(placement),solid=new T.Group();
 group.updateMatrix();solid.matrixAutoUpdate=false;solid.matrix.copy(group.matrix);solid.add(wall.clone(),rim.clone());
 const matrix=group.matrix.clone(),inverse=matrix.clone().invert();
 const platform=colliders.addMover('stage-lift-platform',triangles(floor),matrix.setPosition(x,stops[0].y,z));
 const setIrisCollision=irisCollision(colliders,matrix.setPosition(x,top,z));
 setIrisCollision(0);colliders.addStatic(solid);

 // Use the existing lift acceleration and braking. Only the height drives this lid.
 const lift=liftState({parked:5,stops});
 let aperture=0,carried=false;
 const sync=()=>{
  const open=(lift.y-stops[0].y)/travel;
  if(open===aperture)return;
  aperture=open;drawShutter(open);setIrisCollision(open);
  car.position.y=lift.y-lower;platform.place(matrix.setPosition(x,lift.y,z));
 };
 const local=new T.Vector3(),radius=p=>Math.hypot(p.x-x,p.z-z),inside=p=>radius(p)<=discRadius&&Math.abs(p.y-lift.y)<.06;
 function target(p){
  if(lift.phase!=='open')return null;
  const d=radius(p);
  if(inside(p))return {kind:'stage-lift',stop:1-lift.at,label:lift.at?'Ride to the Green Room':'Ride to the '+ATRIUM_STAGE.name};
  if(lift.at===0&&Math.abs(p.y-top)<.2&&d>=apertureRadius&&d<2.75)return {kind:'stage-lift',stop:1,label:'Call the stage lift'};
  local.copy(p).applyMatrix4(inverse);
  if(lift.at===1&&Math.abs(local.y)<.2&&local.x<-.95&&d<2.9&&Math.abs(local.z)<1.1)return {kind:'stage-lift',stop:0,label:'Call the stage lift'};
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
    if(d>.4){const scale=Math.max(.4,d-2.4*dt)/d;p.x=x+(p.x-x)*scale;p.z=z+(p.z-z)*scale;}
    p.y=lift.y;w.top=lift.y;w.velocity.set(0,0,0);w.settle();
   }else if(dy<0&&d<discRadius+w.body.radius&&p.y<before&&p.y+w.body.height>lift.y-thickness){
    // The doorway leads straight to a clear part of the Green Room aisle.
    w.place(local.set(-2.07,STAGE_LIFT.parkedRise,0).applyMatrix4(group.matrix));
   }
   if(lift.phase==='opening'){lift.phase='open';lift.doors=1;}
  },
 };
}
