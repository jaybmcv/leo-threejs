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
 // Cabinet fronts face local -Z. All trim stays inside the original
 // cabinet/handle depth. Keep the simple solids for the walking aisle.
 put([w-.10,.08,d-.06],[0,.07,0],'graphite');
 if(role==='parcels'){
  const dy=.38,dx=.69;for(let row=0;row<4;row++)for(let col=0;col<3;col++){
   const x=(col-1)*dx,y=.30+row*dy;
   put([dx-.006,dy-.006,.64],[x,y,.02],'graphite',.012);
   put([dx-.025,dy-.023,.033],[x,y,-.315],col===1?'petrol':'enamel',.01);
   put([.17,.082,.008],[x+.194,y+.085,-.335],'manifest');
   put([.18,.054,.009],[x,y-.035,-.335],'graphite');
   put([.152,.017,.032],[x,y-.022,-.35],'stainless');
   put([.038,.018,.01],[x-.257,y+.103,-.336],row===2?'amber':'opal');
  }
  blocks.push([[w,1.67,d],[0,.835,0]]);
 }else if(role==='laundry'){
  for(const x of [-.53,.53]){
   put([1.03,.98,.69],[x,.59,0],'enamel',.04,true);
   ring(x,.56,-.36,.334,.052,'petrol');ring(x,.56,-.393,.342,.025,'stainless',true);
   ring(x,.56,-.395,.269,.014,'blackglass');ring(x,.56,-.408,.254,.012,'nickel',true);
   put([.08,.139,.036],[x-.287,.56,-.40],'aluminium',.014);
   put([.934,.128,.026],[x,.99,-.355],'graphite',.011);
   put([.208,.105,.011],[x-.092,.99,-.372],'spectrum');
   for(const i of [-1,0,1])put([.039,.018,.016],[x+.126+.05*i,.991,-.375],i?'stainless':'opal');
   ring(x+.323,.99,-.371,.05,.036,'stainless');
   put([.207,.034,.02],[x-.338,.99,-.373],'aluminium');
   put([.48,.054,.014],[x,.16,-.349],'vents');
  }
  put([2.16,.075,.75],[0,1.12,0],'worktop',.02);
 }else{
  const h=role==='linen'?.58:.72;
  put([w,h,.70],[0,.10+h/2,0],'graphite',.025,true);
  put([w,.057,.70],[0,.13+h,0],'enamel',.012);
  for(const x of [-.70,0,.70])for(let row=0;row<2;row++){
   const y=.10+h*(row+.5)*.5;
   put([.688,h*.5-.015,.025],[x,y,-.35],!row&&x===0?'petrol':'enamel',.008);
   put([.24,.048,.008],[x,y+.054,-.365],'graphite');
   put([.218,.016,.029],[x,y+.066,-.377],'stainless');
   if(!row)put([.136,.043,.006],[x+.233,y-.068,-.365],'label');
  }
  for(const x of [-.99,.99])for(const z of [.27,-.20]){
   put([.042,.647,.044],[x,.474+h,z],'aluminium');
   put([.061,.047,.062],[x,.18+h,z],'petrol');
  }
  for(const y of [.47+h,.78+h]){
   put([2.08,.035,.54],[0,y,.038],'petrol');
   put([2.04,.011,.014],[0,y,-.234],'stainless');
  }
  if(role==='linen'){
   for(const x of [-.70,0,.70])for(const height of [.16+h,.49+h])for(let j=0;j<3;j++){
    const centre=x+(j===1?.014:0),y=height+.03+j*.057;
    put([.48,.055,.35],[centre,y,.04],j===1?'sage':'linen',.019);
    put([.427,.009,.012],[centre,y-.005,-.135],j===1?'linen':'sage');
   }
  }else{
   for(const x of [-.69,-.12])for(let j=0;j<2;j++){
    const y=.522+h+j*.069;
    put([.43,.068,.33],[x,y,.044],j?'linen':'sage',.021);
    put([.378,.01,.012],[x,y,-.119],j?'sage':'linen');
   }
   for(const x of [.43,.64,.84]){
    put([.123,.191,.108],[x,.583+h,.03],x>.65?'petrol':x>.5?'enamel':'ochre',.021);
    put([.073,.078,.006],[x,.58+h,-.025],'manifest');
    put([.055,.04,.055],[x,.698+h,.03],'nickel',.005);
   }
   for(const x of [-.61,0,.61]){
    put([.536,.21,.37],[x,.264+h,.04],'coalCloth',.026);
    put([.542,.024,.376],[x,.353+h,.04],'sage',.009);
    put([.158,.05,.008],[x,.282+h,-.147],'graphite');
    put([.116,.012,.009],[x,.285+h,-.156],'aluminium');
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
 });
 const group={name:prefix+id,bvh,items,cells};
 colliders.groups.push(group);return group;
}
