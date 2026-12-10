import {fixtures} from './ship-workroom-prints.js';
import {botany} from './ship-plant-cases.js';
import {calm} from './ship-consultation-rooms.js';

// Sample the existing two-channel practical map at the base of the fitted
// furniture, before the original owner runs are split into their materials.
// A soft area under the body and a tighter patch at the runners read as
// weight without translucent planes, duplicate floors or live scene lights.
const feet=new Set(['P4_pallet','P4_workbench','P4_service_tank','P4_cold_cabinet','P4_sofa_plinth',
 'P4_desk_top','P4_rack_back','P4_crew_locker','P4_baggage_trolley','P4_baggage_belt',
 'P4_steriliser','P4_wash_bench']);
export function workroomLight(ctx,contacts){
 const rows=fixtures(ctx,feet,()=>true);
 for(const {m,part,deck,key} of rows){
  const e=m.elements;
  function stamp(x,z,r,v,channel=0){
   contacts.push([deck,e[12]+e[0]*x+e[8]*z,e[14]+e[2]*x+e[10]*z,r,v,channel]);
  }
  if(part==='pallet'){
   for(const x of [-1.02,0,1.02])for(const z of [-.644,-.214,.214,.644])stamp(x,z,.584,.91);
   for(const x of [-.64,.64])stamp(x,0,1.43,.54);
  }else if(part==='desk_top'||part==='workbench'){
   for(const x of [-1.03,1.03])for(const z of [-.29,0,.29])stamp(x,z,.4,.72);
   stamp(0,.02,1.54,.24);
   if(calm(key))stamp(-.92,.06,1.31,.64,1);
  }else if(part==='service_tank'){
   stamp(0,0,1.18,.83);
   for(let i=0;i<8;i++)stamp(.455*Math.cos(i*Math.PI/4),.455*Math.sin(i*Math.PI/4),.411,.74);
  }else{
   const belt=part==='baggage_belt',cart=part==='baggage_trolley';
   const rx=cart?.42:1.047,rz=belt?2.315:cart?.677:part==='rack_back'?.295:.379;
   const dx=cart?2:5,dz=belt?9:cart?3:2;
   for(let i=0;i<=dx;i++)for(let j=0;j<=dz;j++){
    stamp(rx*(2*i/dx-1),rz*(2*j/dz-1)-(part==='rack_back'?.297:0),.58,.78);
   }
   if(part==='rack_back'&&botany[key])for(const x of [-.562,.562])stamp(x,-.712,1.44,.339,1);
  }
 }
 ctx.stats.workroomBases=rows.length;
}
