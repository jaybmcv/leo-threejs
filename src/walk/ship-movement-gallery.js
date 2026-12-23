import * as T from 'three';
import {motionRooms,articulatedStudy,landscapeFrame} from './ship-movement-study.js';
import {artBand,galleryMaterial} from './ship-movement-art.js';

export function fitMovement({objects,bands,roomIndex,mat,stats,canvasFactory}){
 const group=bands.get(4);if(!group)return;
 const inv=group.matrixWorld.clone().invert(),art=galleryMaterial(canvasFactory);if(!art)return;
 const v=new T.Vector3(),p=[],uv=[],ix=[],models=[[],[],[],[]],counts={};
 const shift=(x,y,z)=>new T.Matrix4().makeTranslation(x,y,z);
 function face(m,w,h,x,y,dx,dy){
  const n=p.length/3;
  for(const [u,t] of [[0,0],[1,0],[1,1],[0,1]]){
   v.set((u-.5)*w,(t-.5)*h,0).applyMatrix4(m);p.push(v.x,v.y,v.z);
   uv.push((x+u*dx)/4096,1-(y+dy*(1-t))/2048);
  }
  ix.push(n,n+1,n+2,n,n+2,n+3);
 }
 function add(o,k){
  o.name='Ship_movement_'+k;o.userData={shipFixtureFinish:true,noCollide:true};group.add(o);stats.staticDraws++;
 }
 function place(g,items,k){
  if(!items.length)return;
  const o=new T.InstancedMesh(g,mat,items.length);
  items.forEach((m,j)=>o.setMatrixAt(j,m));o.computeBoundingBox();o.computeBoundingSphere();add(o,k);
 }
 for(const o of objects){
  if(!['P4_desk_top','P4_console_screen'].includes(o.name)||o.material?.map||o.instanceColor)continue;
  o.updateWorldMatrix(true,false);
  for(const run of o.userData.ownerRuns||[]){
   const id=run.room,design=motionRooms[id];if(!design||run.component?.includes('-escape-'))continue;
   const key=id+'/'+o.name;
   for(let i=run.start;i<run.start+run.count;i++){
    const m=new T.Matrix4();o.getMatrixAt(i,m);m.premultiply(o.matrixWorld).premultiply(inv);
    const index=counts[key]||0,j=(index+design.art)%4;counts[key]=index+1;
    if(o.name==='P4_desk_top')models[j].push(m.multiply(shift(.592,.15,.024)));
    else{
     m.multiply(shift(-.429,.049,0)).multiply(new T.Matrix4().makeRotationX(.197))
      .multiply(shift(0,0,-.071)).multiply(new T.Matrix4().makeRotationY(Math.PI));
     face(m,1.046,.595,1024*j+2,1442,1020,584);
    }
   }
  }
 }
 for(const [id,design] of Object.entries(motionRooms)){
  const r=roomIndex.get(id);if(!r||!counts[id+'/P4_desk_top'])continue;
  const {origin:[x,z],yaw,panels,step,h,mid}=design,[y,dy]=artBand(design.art);
  const wall=new T.Matrix4().makeRotationY(yaw).setPosition(x,r.y+mid,z),frames=[];
  for(let j=0;j<panels;j++){
   const m=wall.clone().multiply(shift((j-(panels-1)/2)*step,0,0));frames.push(m);
   const section=4096/panels,pad=section*.077/step;
   face(m.clone().multiply(shift(0,0,.14)),step-.154,h,j*section+pad,y+3,section-pad*2,dy-6);
  }
  place(landscapeFrame(design),frames,'panorama_'+design.art);
 }
 models.forEach((items,j)=>place(articulatedStudy(j),items,'study_'+j));
 if(!ix.length){art.map.dispose();art.dispose();return;}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 add(new T.Mesh(g,art),'studies');stats.movement={models:models.map(b=>b.length),prints:ix.length/6};
}
