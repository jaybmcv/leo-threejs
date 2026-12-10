import * as T from 'three';
import {bucket,boundsFor,finishBucket} from './ship-fixture-geometry.js';
import {systemsFurniture} from './ship-systems-furniture.js';
import {face,systemsGraphics} from './ship-systems-graphics.js';

const originals=new Set([
 'Desk_support','Table_leg','Worktop','Leg','Shared_table','Seat','Back',
 'Refined_desk_equipment','Refined_display_graphics','Display','Display_stand',
 'Refined_slim_computers','Polish_instrument_bezel','Systems_wall_display','Polish_tailored_seam'
]);
const place=(x,y,z,a=0)=>new T.Matrix4().makeRotationY(a).setPosition(x,y,z);

// Only swap furniture in the control room if every source anchor is present.
// The wall displays, terminals and their wings all use the same print sheet.
export function fitSystemsBay({bands,mat,canvasFactory,stats,contacts,omit}){
 const targets={Seat:[],Back:[],Worktop:[],Shared_table:[],Systems_wall_display:[]},ranges=[];
 const group=bands.get(3);if(!group)return;
 for(const mesh of group.children){
  const g=mesh.geometry,rs=g?.userData?.preparedRanges;
  if(!rs||mesh.isInstancedMesh||!g.attributes.normal)continue;
  for(const r of rs){
   if(!originals.has(r.name))continue;
   const id=r.owner?.room||(typeof r.owner==='string'?r.owner.split('|')[0]:null)||r.patchOwner?.split('|')[0];
   if(id!=='d04-control-8')continue;
   ranges.push(r);
   if(targets[r.name])targets[r.name].push(boundsFor(g,r.start*3,r.count*3).getCenter(new T.Vector3()));
  }
 }
 const {Seat,Back,Worktop,Shared_table,Systems_wall_display:panels}=targets;
 if(Seat.length!==14||Back.length!==14||Worktop.length!==10||Shared_table.length!==1||panels.length!==5)return;
 const charts=systemsGraphics(canvasFactory);if(!charts)return;
 const dst=bucket(),poses={seat:[],wall:[],consoleDesk:[],reviewTable:[]};
 for(const c of Seat){
  const back=Back.find(b=>Math.abs(b.x-c.x)<.06&&Math.abs(b.z-c.z)<.5);if(!back){charts.dispose();return;}
  poses.seat.push(place(c.x,c.y-.46,c.z,back.z>c.z?0:Math.PI));
 }
 for(const r of ranges)omit.add(r);
 for(const c of Seat)contacts.push([4,c.x,c.z,.54,.94]);
 Worktop.sort((a,b)=>a.x-b.x||a.z-b.z).forEach((c,i)=>{
  const m=place(c.x,c.y-.82,c.z),cell=Math.floor(i/2);
  poses.consoleDesk.push(m);face(dst,cell,m,0,1.371,-.204,1.169);
  for(const s of [-1,1]){
   const yaw=-s*.42;
   face(dst,(cell+(s>0?1:4))%5,m,s*.894+Math.sin(yaw)*.067,1.371,-.156+Math.cos(yaw)*.067,.443,0,yaw);
   contacts.push([4,c.x+s,c.z,.64,.96]);
  }
  contacts.push([4,c.x,c.z,1.25,.58]);
 });
 panels.sort((a,b)=>a.z-b.z).forEach((c,i)=>{
  const m=place(c.x-.014,c.y,c.z,-Math.PI/2);
  poses.wall.push(m);face(dst,i,m,0,0,.134,3.132);
 });
 const c=Shared_table[0];
 poses.reviewTable.push(place(c.x,c.y-.78,c.z));
 for(const x of [-1.35,0,1.35])contacts.push([4,c.x+x,c.z,.96,.83]);
 function add(mesh,kind){
  mesh.name='Ship_systems_'+kind;mesh.userData={noCollide:true,shipFixtureFinish:true};
  group.add(mesh);stats.staticDraws++;
 }
 for(const [kind,ms] of Object.entries(poses)){
  const mesh=new T.InstancedMesh(systemsFurniture(kind),mat,ms.length);
  ms.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingBox();mesh.computeBoundingSphere();add(mesh,kind);
 }
 add(new T.Mesh(finishBucket(dst),charts),'instruments');
 stats.systemsBay={chairs:Seat.length,terminals:Worktop.length,displays:panels.length,tables:Shared_table.length,charts:dst.ix.length/6};
}
