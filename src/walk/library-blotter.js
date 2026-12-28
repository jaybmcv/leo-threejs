import * as T from 'three';
import {crop} from './cast-sheet.js';
import {fittings,roomKeys,shelfBeam} from './light-sources.js';

// Partition the writing surface along a convex cut. Keep each piece
// on the same plane, even where one of the books straddles two pools.
function split(sheet,mask,dye){
 const lines=mask.map(([a,b],i)=>{
  const [c,d]=mask[(i+1)%mask.length];
  return ([x,z])=>(c-a)*(z-b)-(d-b)*(x-a);
 });
 const next=[];
 for(let [p,ink] of sheet){
  if(dye(ink)===ink||lines.some(side=>p.every(q=>side(q)<=0))){
   next.push([p,ink]);continue;
  }
  for(const side of lines){
   if(p.every(q=>side(q)>=0))continue;
   const rest=crop(p,q=>-side(q));
   if(rest.length>=3)next.push([rest,ink]);
   p=crop(p,side);
   if(p.length<3)break;
  }
  if(p.length>=3)next.push([p,dye(ink)]);
 }
 return next;
}

// Both clients light the same writing area. Change only the contact
// print for the different sizes of the prepared books on the phone.
export function readingFields(felt,cream,lavender,pine,compact=false){
 const {lamps,top,height}=fittings.reader;
 const [dx,dz]=roomKeys.library.ray;
 const w=1.5755,d=.6495;
 let sheet=[[[[-w,-d],[w,-d],[w,d],[-w,d]],felt]];
 // The long slit on the book rail crosses the left end of the
 // desk before the same beam reaches the binding and floorboards.
 const {centre:[u,v],half:[a,b]}=shelfBeam(top),m=.27;
 sheet=split(sheet,[[-a+m,-b],[a-m,-b],[a,-b+m],[a,b-m],[a-m,b],
  [-a+m,b],[-a,b-m],[-a,-b+m]].map(([x,z])=>[u+x,v+z]),()=>cream);
 const cone=height-top;
 for(const x of lamps){
  // A narrow diffuser in an arched hood. Project the two rounded
  // ends until the outer pair meet the table binding.
  const steps=compact?20:36;
  const ring=Array.from({length:steps},(_,i)=>{
   const a=(i+.5)*Math.PI/(steps/2),c=Math.cos(a),s=Math.sin(a);
   return [x+c*cone*1.76+Math.sign(c)*.12,s*cone*2.22];
  });
  sheet=split(sheet,ring,()=>cream);
 }
 const cast=poly=>{
  sheet=split(sheet,poly,t=>t===cream?lavender:t===felt?pine:t);
 };
 const stamp=(x,z,u,v,h)=>cast([
  [x-u,z-v],[x+u,z-v],[x+u+dx*h,z-v+dz*h],
  [x+u+dx*h,z+v+dz*h],[x-u+dx*h,z+v+dz*h],[x-u,z+v]]);
 if(compact){
  stamp(-.95,.15,.19,.155,.146);
  stamp(.55,-.15,.27,.18,.044);
 }else{
  stamp(-.88,.118,.188,.122,.165); // three closed books
  stamp(.574,-.16,.283,.1875,.052); // open folio
 }
 for(const x of lamps){
  stamp(x,0,.018,.022,cone);
  cast(Array.from({length:20},(_,k)=>{
   const a=k*Math.PI/10;
   return [x+dx*.022+.13*Math.cos(a),dz*.022+.13*Math.sin(a)];
  }));
 }
 return sheet;
}

export function readingDesk({solid,swatch}){
 const {top}=fittings.reader;
 const felt=swatch('blotter',.27),cream=swatch('damask',.75,.25);
 const lavender=swatch('damask',.375,.5),pine=swatch('damask',.5,.5);
 const sheet=readingFields(felt,cream,lavender,pine);
 // Convex strips, batched by chip and instanced with all eight tables.
 for(const ink of [felt,cream,lavender,pine]){
  const p=[],ix=[];
  for(const [row,t] of sheet)if(t===ink){
   const n=p.length/3;
   for(const [x,z] of row)p.push(x,top,z);
   for(let j=2;j<row.length;j++)ix.push(n,n+j,n+j-1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setIndex(ix);g.computeVertexNormals();solid(g,ink);
 }
}
