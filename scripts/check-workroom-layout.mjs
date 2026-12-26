import assert from 'node:assert/strict';
import * as T from 'three';
import plan from '../src/plan/desktop-passage-data.json' with {type:'json'};
import {workroomFrames,workrooms} from '../src/walk/ship-workroom-plan.js';
import {hangings,mountedAt,mountWorkroomTitle} from '../src/walk/ship-workroom-hang.js';

export function checkWorkroomModels(equipment){
 const byRoom=new Set(),rest=new Map(),counts={},loads=new Set();
 for(const [id,room] of Object.entries(equipment)){
  for(const [k,n] of Object.entries(room)){
   if(!k.startsWith('workroom/'))continue;
   assert(workrooms.has(id),id+' is outside the desktop workroom set');
   byRoom.add(id);
   const [,family,model]=k.split('/');
   counts[family]=(counts[family]||0)+n;
   if(family==='load')loads.add(model);
   if(family==='rest'){
    if(!rest.has(id))rest.set(id,new Set());
    assert.equal(n,1);
    rest.get(id).add(model.split(':').slice(1).join(':'));
   }
  }
 }
 assert.deepEqual(byRoom,new Set(workrooms.keys()));
 assert.equal(rest.size,27);
 for(const [id,pieces] of rest)for(const side of ['left','right'])for(const part of ['pedestal','cushion','back'])
  assert(pieces.has(side+':seat_'+part),id+' lacks '+part);
 assert.equal(counts.skid,255);assert.equal(counts.load,510);assert.equal(counts.pick,396);
 assert.equal(counts.turbine+counts.shuttleWheel+counts.parts,114);
 for(const item of ['gaskets','lensKit','thread','rescueRolls','mailbags','openBox'])assert(loads.has(item));
 for(const suffix of ['01','02']){
  const linen=equipment['d04-launch-d-'+suffix],k=suffix==='01'?'laundry':'folding';
  for(const prop of ['kit','towels','folds','case','basket'])assert(linen['workroom/'+k+'/'+prop]>0);
 }
 assert.equal(counts.duty,108);assert.equal(counts.crew,54);assert.equal(counts.sterile,39);
 assert.equal(counts.water,41);assert.equal(counts.air,41);
 assert.equal(Object.keys(hangings).length,46);
 let titles=0;
 for(const [id,[x,z,nx,nz,w,header]] of Object.entries(hangings)){
  assert(workrooms.has(id));
  const end=s=>[x+s*nz*(w*.5+.35),z-s*nx*(w*.5+.35)];
  const wall={a:end(-1),b:end(1),depth:.1,lo:0,hi:3.5,name:'V2_glass_wall'};
  const fit=mountedAt(id,[wall]);
  assert.equal(fit.w,w);
  // Two triangles with shared corners. An existing title should remain
  // centred above the art and keep its aspect after all vertices move.
  const corners=[[-3.7,2.26],[3.7,2.26],[3.7,2.74],[-3.7,2.74]];
  const p=new T.Float32BufferAttribute(corners.flatMap(([u,v])=>[nz*u,v,-nx*u]),3);
  const ix=new T.Uint16BufferAttribute([0,1,2,0,2,3],1),bits=new Uint8Array(1);
  const moved=mountWorkroomTitle({id,d:+id.slice(1,3)},p,ix,0,6,bits);
  assert.equal(moved,!!header);
  if(moved){
   titles++;assert.equal(bits[0],15);
   assert(p.getY(0)>fit.y+fit.height*.5+.04&&p.getY(2)<3.1,id);
   const width=Math.hypot(p.getX(0)-p.getX(1),p.getZ(0)-p.getZ(1));
   assert(Math.abs(width/(p.getY(2)-p.getY(0))-7.4/.48)<.001);
  }
  assert.equal(mountedAt(id,[{...wall,glass:true}]),undefined);
  assert.equal(mountedAt(id,[{...wall,b:[x,z]}]),undefined);
 }
 assert.equal(titles,19);
}
const attachments={
 rack_shelf:'rack_back',rack_post:'rack_back',crop_greens:'rack_back',crop_tray:'rack_back',
 desk_cabinet:'desk_top',console_screen:'desk_top',tool:'workbench',tool_panel:'workbench',workbench_top:'workbench',
 folded_towel:'cold_cabinet',sofa_arm:'sofa_plinth'
};
export function checkWorkroomLayout(meshes){
 const objects=[...meshes],rooms=new Map(plan.rooms.map(r=>[r.id,r]));
 const {byRoom,move}=workroomFrames(objects,rooms);
 assert.equal(byRoom.size,51);assert.equal(workrooms.size,byRoom.size);
 const totals={},counts={};
 for(const [id,anchors] of byRoom){
  const {b,cut}=rooms.get(id);
  for(const [i,q] of anchors.entries()){
   totals[q.name]=(totals[q.name]||0)+1;
   const x=q.x+q.dx,z=q.z+q.dz;
   assert(Math.min(x-b[0]-cut[0]-q.halfX,b[1]-cut[1]-x-q.halfX,
    z-b[2]-cut[2]-q.halfZ,b[3]-cut[3]-z-q.halfZ)>.225,id+' meets wall '+q.name);
   for(const a of anchors.slice(i+1)){
    // The chair is part of the desk even when the clearance between
    // table tops would be sufficient on its own.
    for(const [desk,obj] of [[a,q],[q,a]])if(desk.front){
     const sx=desk.x+desk.dx-1.05*desk.c,sz=desk.z+desk.dz-1.05*desk.s;
     assert(Math.abs(sx-obj.x-obj.dx)>obj.halfX+.34||Math.abs(sz-obj.z-obj.dz)>obj.halfZ+.34,
      id+' chair intersects '+obj.name);
    }
    const w=Math.abs(x-a.x-a.dx)-q.halfX-a.halfX,d=Math.abs(z-a.z-a.dz)-q.halfZ-a.halfZ;
    assert(Math.max(w,d)>-.001,id+' '+q.name+' intersects '+a.name);
   }
  }
 }
 assert.deepEqual(totals,{P4_rack_back:164,P4_desk_top:133,P4_pallet:255,P4_cold_cabinet:106,
  P4_workbench:19,P4_crew_locker:2,P4_sofa_plinth:4,P4_baggage_belt:1,P4_baggage_trolley:2,
  P4_service_tank:4,P4_wash_bench:1,P4_steriliser:1,P4_low_table:4,P4_seat_cushion:2});
 const m=new T.Matrix4();
 for(const o of objects){
  if(!o.isInstancedMesh||o.instanceColor||o.material?.map)continue;
  const k=o.name.slice(3);
  for(const r of o.userData.ownerRuns||[]){
   if(!byRoom.has(r.room)||r.component?.includes('-escape-'))continue;
   const anchors=byRoom.get(r.room);
   const host=k==='supply_crate'?(anchors.some(a=>a.name==='P4_pallet')?'pallet':'rack_back'):
    (k==='cabinet_screen'||k==='cabinet_handle')?(r.room==='d02-new-4'?'crew_locker':'cold_cabinet'):attachments[k];
   if(!host)continue;
   o.updateWorldMatrix(true,false);
   for(let i=r.start;i<r.start+r.count;i++){
    o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);
    const x=m.elements[12],z=m.elements[14],moved=move(r.room,x,z);
    const q=anchors.find(a=>a.name==='P4_'+host&&Math.abs(a.x-x)<a.halfX+.01&&Math.abs(a.z-z)<a.halfZ+.01);
    assert(q&&moved,r.room+' missing '+k+' mount');
    assert(Math.hypot(moved[0]-x-q.dx,moved[1]-z-q.dz)<.0001,r.room+' detached '+k);
    counts[k]=(counts[k]||0)+1;
   }
  }
 }
 assert.deepEqual(counts,{rack_shelf:492,rack_post:328,crop_greens:1398,crop_tray:294,desk_cabinet:133,console_screen:133,
  tool:57,tool_panel:19,workbench_top:19,folded_towel:188,sofa_arm:8,supply_crate:906,cabinet_screen:202,cabinet_handle:28});
}
