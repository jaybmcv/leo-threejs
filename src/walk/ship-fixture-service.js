import collisionTable from './ship-fixture-collisions.json' with {type:'json'};
import {MeshBVH} from 'three-mesh-bvh';
import * as T from 'three';
import {bucket,appendBox,appendRange,finishBucket} from './ship-fixture-geometry.js';
const look='White Refit',I=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0);
export function serviceFixtureTemplate(role){
 const b=bucket(),blocks=[],put=(s,p,skin,r=0,solid=false)=>{appendBox(b,s,p,look,skin,null,r);if(solid)blocks.push([s,p]);};
 const ring=(x,y,z,r,depth,skin,hole=false)=>{
  const g=hole?new T.TorusGeometry(r,depth,5,18):new T.CylinderGeometry(r,r,depth,18).rotateX(Math.PI/2);
  g.computeBoundingBox();appendRange(b,g,0,g.index.count,look,skin,g.boundingBox,null,new T.Matrix4().makeTranslation(x,y,z));g.dispose();};
 const w=2.14,d=.72;
 put([w-.10,.08,d-.06],[0,.07,0],'dark');
 if(role==='parcels'){
  const dy=.38,dx=.69;for(let row=0;row<4;row++)for(let col=0;col<3;col++){
   const x=(col-1)*dx,y=.30+row*dy;put([dx-.014,dy-.014,.64],[x,y,.02],'landing',.016);
   put([dx-.035,dy-.035,.028],[x,y,-.318],'linen',.013);put([.14,.044,.025],[x+.17,y+.1,-.344],'label');
   put([.16,.021,.048],[x,y+.045,-.348],'metal');
  }
  blocks.push([[w,1.67,d],[0,.835,0]]);
 }else if(role==='laundry'){
  for(const x of [-.53,.53]){
   put([1.03,.98,.69],[x,.59,0],'landing',.04,true);
   ring(x,.56,-.36,.329,.052,'dark');ring(x,.56,-.393,.342,.025,'metal',true);
   ring(x,.56,-.395,.234,.014,'under');ring(x,.56,-.408,.203,.012,'dark',true);
   put([.46,.11,.036],[x-.1,.965,-.357],'label',.014);ring(x+.306,.963,-.365,.047,.036,'metal');
  }
  put([2.16,.075,.75],[0,1.12,0],'worktop',.02);
 }else{
  const h=role==='linen'?.58:.72;
  put([w,h,.70],[0,.10+h/2,0],'case',.025,true);
  put([w+.04,.057,.735],[0,.13+h,0],'worktop',.012);
  for(const x of [-.99,.99]){put([.048,.68,.05],[x,.51+h,.27],'metal');put([.048,.68,.05],[x,.51+h,-.20],'metal');}
  for(const y of [.47+h,.78+h])put([2.08,.035,.54],[0,y,.038],'worktop');
  if(role==='linen'){
   for(const x of [-.70,0,.70])for(const height of [.16+h,.49+h])for(let j=0;j<3;j++){
    put([.48,.053,.35],[x+(j===1?.014:0),height+.03+j*.057,.04],'linen',.018);
   }
  }else{
   for(const x of [-.69,-.12])for(let j=0;j<2;j++)put([.43,.066,.33],[x,.54+h+j*.068,.044],'linen',.021);
   for(const x of [.43,.64,.84]){
    put([.102,.18,.102],[x,.57+h,.03],x>.65?'dark':'linen',.016);
    put([.047,.04,.047],[x,.68+h,.03],'metal');
   }
  }
  // Slender shelf uprights and shelf edges are collidable behind the walking aisle.
  blocks.push([[w,.68,.54],[0,.49+h,.039]]);
 }
 const collision=[];for(const [size,point] of blocks){const g=new T.BoxGeometry(...size).translate(...point).toNonIndexed();collision.push(...g.attributes.position.array);g.dispose();}
 return {geometry:finishBucket(b),collision:new Float32Array(collision),w,d,top:role==='parcels'?1.68:role==='laundry'?1.16:1.54};
}
// Each placement is checked against the prepared collision BVHs. Existing unmapped
// legacy items win over this infill. A shared shape is registered once per room type.
export function addServiceFurnishings({layout,colliders,mat,bands,stats}){
 if(!colliders?.near||!Array.isArray(colliders.groups))return;
 const groups=new Map(),worldBox=new T.Box3(),overlap=new T.Box3(),inverse=new T.Matrix4(),unit=new T.Vector3(1,1,1);
 for(const r of layout.rooms||[]){const match=r.id.match(/^neighborhood-\d+-(linen|parcels|laundry)$/),role=r.id.includes('-housekeeping-')?'housekeeping':match?.[1];
  if(!role||!r.door?.outward||!r.polygon?.length)continue;
  let g=groups.get(role);if(!g){g={...serviceFixtureTemplate(role),decks:new Map(),matrices:[]};groups.set(role,g);}
  const [ux,uz]=r.door.outward,vx=-uz,vz=ux,Y=r.y,xy=r.polygon.map(([x,z])=>[x*ux+z*uz,x*vx+z*vz]);
  const far=Math.min(...xy.map(p=>p[0])),left=Math.min(...xy.map(p=>p[1])),right=Math.max(...xy.map(p=>p[1])),across=(left+right)/2;
  const yaw=Math.atan2(-ux,-uz);let matrix=null;
  // Leave the back glazing visible above the worktop. Probe the centre then
  // two lateral bays. Every candidate stays against the back of the room.
  for(const off of [0,-1,1]){
   const t=across+off*Math.max(0,(right-left-g.w-.65)/2),s=far+g.d/2+.19;
   const a=new T.Vector3(ux*s+vx*t,Y,uz*s+vz*t),m=new T.Matrix4().compose(a,q.setFromAxisAngle(up,yaw),unit);
   worldBox.set(new T.Vector3(-g.w/2-.035,.035,-g.d/2-.045),new T.Vector3(g.w/2+.035,g.top+.06,g.d/2+.035)).applyMatrix4(m);
   // Existing deck finishes rise a few centimetres above the structural floor.
   overlap.copy(worldBox);overlap.min.y=Y+.145;let busy=false;
   for(const [bvh,inv] of colliders.near(overlap)){if(bvh.intersectsBox(overlap,inv?inverse.copy(inv):I)){busy=true;break;}}
   if(!busy){matrix=m;break;}
  }
  if(!matrix){stats.serviceOccupied.push(r.id);continue;}g.matrices.push(matrix);const by=g.decks.get(r.deck)||[];by.push({id:r.id,matrix});g.decks.set(r.deck,by);stats.serviceRooms.push(r.id);stats.rooms.add(r.id);
 }
 for(const [role,g] of groups){
  if(!g.matrices.length)continue;placeServiceCollisions(colliders,role,g.collision,g.matrices);
  for(const [deck,placements] of g.decks){const y=layout.decks[deck-1].y,band=Math.floor((y+40.7)/4),parent=bands.get(band)||bands.get(String(band));if(!parent)continue;
   const mesh=new T.InstancedMesh(g.geometry,mat,placements.length);mesh.name='Ship_fitted_'+role;mesh.userData={shipFixtureFinish:true,rooms:placements.map(p=>p.id)};
   placements.forEach((p,i)=>mesh.setMatrixAt(i,p.matrix));mesh.computeBoundingSphere();mesh.computeBoundingBox();parent.add(mesh);stats.staticDraws++;
  }
 }
}


export function placeServiceCollisions(colliders,id,positions,matrices,table=collisionTable,prefix="ship-finish-service-"){
 const record=table[id];if(record.vertices!==positions.length/3)throw Error('Service collision recipe mismatch for '+id);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3));
 const index=new Uint16Array(record.index);g.setIndex(new T.BufferAttribute(index,1));g.computeBoundingBox();
 const bvh=MeshBVH.deserialize({version:record.version,index,indirectBuffer:null,roots:record.roots.map(b=>new Uint8Array(b).buffer)},g,{setIndex:false}),cells=new Map();
 const items=matrices.map((matrix,i)=>{const box=g.boundingBox.clone().applyMatrix4(matrix),item={i,matrix,inverse:matrix.clone().invert(),box};
  for(let x=Math.floor(box.min.x/8);x<=Math.floor(box.max.x/8);x++)for(let y=Math.floor(box.min.y/8);y<=Math.floor(box.max.y/8);y++)for(let z=Math.floor(box.min.z/8);z<=Math.floor(box.max.z/8);z++){
   const key=[x,y,z].join(',');if(!cells.has(key))cells.set(key,[]);cells.get(key).push(item);
  }return item;
 });colliders.groups.push({name:prefix+id,bvh,items,cells});
}
