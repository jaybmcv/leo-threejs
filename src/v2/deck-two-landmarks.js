import * as T from 'three';
import {marsAt,gardenAt,cabinetAt,catwalkHalfSpan} from './deck-two-landmark-plan.js';

export const accentPads=[
 [marsAt[0]-2.63,marsAt[1]-2.35,marsAt[0]+2.63,marsAt[1]+2.35],
 ...[-1,1].map(side=>{
  const x=gardenAt[0]+side*catwalkHalfSpan;
  return [x-1.04,gardenAt[1]-1.03,x+1.04,gardenAt[1]+1.03];
 })
];

// The close-range artwork lives together in the desktop walk. Keep the physical
// envelopes in the prepared world so visibility can never change a walking route.
export function installDeckTwoAccents(parent,layout,ship){
 const Y=layout.decks.find(d=>d.number===2).y,G=new T.Group();
 G.name='D02_Liner_arrival_landmarks';G.userData.v2Deck=2;parent.add(G);
 const mat=new T.MeshBasicMaterial({name:'D02_Liner_landmark_body'});
 function solid(x,y,z,g){
  const o=new T.Mesh(g,mat);o.position.set(x,Y+y,z);o.name='D02_Liner_landmark_body';
  o.visible=false;o.userData={collisionOnly:true,baked:true,v2Deck:2};G.add(o);
 }
 solid(marsAt[0],.26,marsAt[1],new T.CylinderGeometry(2.13,2.13,.52,40));
 for(const side of [-1,1])solid(gardenAt[0]+side*catwalkHalfSpan,1.45,gardenAt[1],new T.CylinderGeometry(.43,.80,2.9,16));
 solid(gardenAt[0]+catwalkHalfSpan,.38,gardenAt[1]+2.18,new T.BoxGeometry(.86,.76,2.64));
 solid(cabinetAt[0],1.42,cabinetAt[1]-.31,new T.BoxGeometry(4.55,1.51,.58));
 // Opposite the case, leave the passenger assistance door and its approach open.
 solid(-69.78,.83,-4.35,new T.BoxGeometry(.92,1.66,.69));
 solid(-68.87,.60,-4.23,new T.CylinderGeometry(.25,.30,1.20,12));
 solid(-71.52,.41,-4.46,new T.BoxGeometry(2.37,.82,.69));
 const replaced={};
 for(const id of ['d02-arrival-1','d03-farm-1']){
  const room=ship.inside.getObjectByName('Area_'+id),retire=[];
  room?.traverse(o=>{
   // The original trunk remains the climbing collider. The desktop garden owns
   // its visible bark, pad brackets, open crown and animated skylight together.
   if(o.name==='Cat_tree_trunk'){o.visible=false;Object.assign(o.userData,{baked:true,collisionOnly:true});return}
   if(!o.isMesh||!/^(Cat_tree_branch|Atrium_skylight_glow)$|^Atrium_foliage_(hall|garden)$|^Hydro_crop_(butterhead|redleaf|kale|basil|chives|tomato|pepper|strawberry)$/.test(o.name))return;
   const n=o.isInstancedMesh?o.count:1;
   replaced[o.name]={count:n,triangles:n*(o.geometry.index?.count??o.geometry.attributes.position.count)/3};
   retire.push(o);
  });
  for(const mesh of retire)mesh.removeFromParent();
 }
 console.log('Arrival planting inventory',JSON.stringify(replaced));
 return {meetingPoint:marsAt,display:cabinetAt,catwalkUnderside:2.76,replaced};
}

