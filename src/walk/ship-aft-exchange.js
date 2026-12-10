import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {boundsFor,finishBucket} from './ship-fixture-geometry.js';
import {laundryStack,folding,linenShelf,waitingSeat,hamper} from './ship-linen-exchange.js';
import {collectionBoard,returns,lockerBank,packing,parcelShelf,serviceDesk} from './ship-parcel-exchange.js';
import {garmentRail} from './ship-exchange-rail.js';
import {createExchangeArt} from './ship-exchange-art.js';

const laundry='d14-laundry-aft',parcels='d14-parcels-aft';
const original=new Set([
 'Laundry_round_door','Laundry_drum_face','Machine_control_panel','Passenger_bench','Seat_cushion',
 'Refined_desk_equipment','Refined_inventory_labels','Status_display','Systems_wall_display',
 'Supply_crate','Return_container','Refined_display_graphics','Parcel_locker_door','Locker_handle',
 'Laundry_machine_stack','Bench_support','Hanging_rail','Hanging_rail_post','Polish_instrument_bezel',
 'Parcel_locker_bank','Rack_post','Shelf','Worktop','Service_counter','Folded_linen','Polish_tailored_seam','Countertop'
]);
const anchors=new Set(['Laundry_machine_stack','Hanging_rail','Worktop','Passenger_bench','Shelf','Supply_crate','Return_container','Parcel_locker_bank','Service_counter','Systems_wall_display']);
const makers={
 washer:laundryStack,fold:folding,press:folding,linen:p=>linenShelf(p),seat:waitingSeat,basket:hamper,
 bank:lockerBank,wrap:packing,pack:packing,returns,parcels:parcelShelf,counter:serviceDesk,board:collectionBoard,
 jackets:garmentRail,towels:garmentRail
};
const byXZ=(a,b)=>a.x-b.x||a.z-b.z;
export function fitAftExchange({bands,mat,stats,contacts,omit,canvasFactory}){
 const group=bands.get(13);if(!group)return;
 const source=[],items={},labels=[];
 for(const mesh of group.children){
  const g=mesh.geometry,rs=g?.userData?.preparedRanges;
  if(!rs||mesh.isInstancedMesh||!g.attributes.normal)continue;
  for(const r of rs){
   const id=r.owner?.room||(typeof r.owner==='string'?r.owner.split('|')[0]:null)||r.patchOwner?.split('|')[0];
   if(id!==laundry&&id!==parcels)continue;
   // Keep the two native room signs. Only individual locker numerals are reset.
   if(r.name==='Service_wayfinding'&&id===parcels){
    const b=boundsFor(g,r.start*3,r.count*3);
    if(b.max.x-b.min.x<.46)labels.push([r,b.getCenter(new T.Vector3())]);
   }
   if(!original.has(r.name))continue;
   source.push(r);
   if(!anchors.has(r.name))continue;
   const c=boundsFor(g,r.start*3,r.count*3).getCenter(new T.Vector3());
   if(r.name==='Supply_crate'&&id!==laundry||r.name==='Shelf'&&c.y>12.6)continue;
   (items[r.name]??=[]).push(c);
  }
 }
 const expected={Laundry_machine_stack:16,Worktop:10,Shelf:3,Supply_crate:2,Hanging_rail:2,Passenger_bench:1,
  Parcel_locker_bank:12,Return_container:3,Service_counter:1,Systems_wall_display:1};
 if(labels.length!==216||Object.entries(expected).some(([k,n])=>items[k]?.length!==n))return;
 // Match the native numerals one-to-one before hiding any geometry. Banks on
 // the opposite wall face the other way but still count up in world X.
 const sorted=items.Parcel_locker_bank.sort(byXZ),assigned=new Set(),floor=12.30;
 for(const c of sorted)for(let j=0;j<3;j++)for(let col=0;col<6;col++){
  const x=c.x-2.3+col*.92,y=floor+.48+j*.85,z=c.z+(c.z>15?-.59:.59);
  const match=labels.find(([,v])=>Math.abs(v.x-x)<.1&&Math.abs(v.y-y)<.12&&Math.abs(v.z-z)<.03);
  if(!match||assigned.has(match))return;
  assigned.add(match);
 }
 const art=createExchangeArt(canvasFactory);if(!art)return;
 const transforms={},counts={},numbers=new Set();
 function site(k,c,a=0,y=floor){
  const pose=new T.Matrix4().makeRotationY(a).setPosition(c.x,y,c.z);
  (transforms[k]??=[]).push(pose);return pose;
 }
 const feet=(c,xs,r)=>{for(const dx of xs)contacts.push([14,c.x+dx,c.z,r,.81]);};
 const facing=c=>c.z>Math.sign(c.z)*15?Math.PI:0;
 for(const [i,c] of items.Laundry_machine_stack.sort(byXZ).entries()){
  const m=site('washer',c,facing(c));feet(c,[0],1.19);
  for(let j=0;j<2;j++){
   art.face('drum'+((i+2*j)%4),m,0,.574+1.182*j,.693,.611,.611,true);
   art.face('timer'+j,m,0,1.116+1.182*j,.727,.577,.129);
  }
 }
 for(const c of items.Hanging_rail){
  site(c.z>-15?'towels':'jackets',c,facing(c));
  feet(c,[-2.8,-1.4,0,1.4,2.8],.91);
 }
 for(const c of items.Shelf){
  site(c.z<0?'linen':'parcels',c,facing(c));
  feet(c,[-1.9,-.65,.65,1.9],1.233);
 }
 for(const c of items.Passenger_bench){site('seat',c,facing(c));feet(c,[-1.92,-.96,0,.96,1.92],.82);}
 for(const c of items.Supply_crate){site('basket',c,facing(c));feet(c,[0],1);}
 for(const [i,c] of items.Worktop.sort(byXZ).entries()){
  const left=c.z<Math.sign(c.z)*15;
  const k=c.z<0?(left!==((i>>1)%2===1)?'fold':'press'):left?'wrap':'pack';
  const m=site(k,c,facing(c));feet(c,[-1.77,0,1.77],1.376);
  const id=c.z>0?'sign3':k==='fold'?'sign7':'sign8';
  for(const a of [0,Math.PI])art.face(id,m.clone().multiply(new T.Matrix4().makeRotationY(a)),0,.75,.797,1.105,.221);
 }

 for(const [i,c] of sorted.entries()){
  const m=site('bank',c,facing(c));feet(c,[-2.17,-.73,.73,2.17],1.169);
  art.face('bank'+i,m,0,2.655,.633,1.083,.233);
  for(let j=0;j<3;j++)for(let column=0;column<6;column++){
   const number=i*18+6*j+column+1;
   // Inventory numbering is in ship coordinates, not viewer left-to-right.
   const local=(c.z>15?5-column:column)-2.5;
   art.face('door'+number,m,local*.897-.036,.549+j*.793,.558,.333,.149);numbers.add(number);
  }
 }
 for(const [i,c] of items.Return_container.sort(byXZ).entries()){
  const m=site('returns',c);feet(c,[-.54,.54],1.16);art.face('sign'+(4+i),m,0,.41,.927,1.034,.252);
 }
 const counter=items.Service_counter[0],board=items.Systems_wall_display[0];
 const desk=site('counter',counter,Math.PI);feet(counter,[-2.46,-1.23,0,1.23,2.46],1.22);
 art.face('sign2',desk,0,.484,.639,2.038,.446);
 art.face('sign1',site('board',board,Math.PI,board.y),0,0,.098,5.029,1.082);
 for(const r of source)omit.add(r);
 for(const [r] of labels)omit.add(r);
 function add(o,key){
  o.name='Ship_aft_exchange_'+key;o.userData={noCollide:true,shipFixtureFinish:true};group.add(o);stats.staticDraws++;
 }
 for(const [k,rows] of Object.entries(transforms)){
  const p=kit('Ocean Liner');makers[k](p,k);
  const mesh=new T.InstancedMesh(finishBucket(p.d),mat,rows.length);
  rows.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();mesh.computeBoundingBox();
  add(mesh,k);counts[k]=rows.length;
 }
 add(art.mesh(),'lettering');
 stats.aftExchange={...counts,numbers:numbers.size,replacedNumerals:assigned.size};
}
