import {BufferAttribute} from 'three';
import {compactRenderGeometry} from '../v2/facade.js';

// The bedroom ceiling has its own chart. Using the public corridor's metre
// grid put half a trough over a pillow and even covered the two real lamps.
// The same template faces opposite ways along each side of the avenue. The
// outer cabins instead have individual ceilings fitted to the pressure skin.
const parts=new Map([
 ['Cabin_v2_ceiling',32],
 ['Cabin_v2_ceiling_cove_housing',96],
 ['Cabin_v2_ceiling_cove_diffuser',160]
]);
export function cabinLining(layout){
 const cabins=new Map((layout.cabins||[]).map(c=>[c.id,c]));
 const scratch={};
 return function fit(source,template,charts){
  const runs=source.userData.finishParts;
  if(!runs?.some(q=>parts.has(q.name)))return source;
  let g=source;
  // G5's outer envelope sits in a 4.7 million vertex pool. Copy only
  // this draw's vertices before allocating either finish attribute. Keep
  // the index order, surveyed bounds and owner ranges (in index units).
  if(g.index&&g.attributes.position.count>g.index.count*4){
   g=compactRenderGeometry(source,{bounds:false,scratch});
   g.userData=source.userData;
   g.boundingBox=source.boundingBox;
   g.boundingSphere=source.boundingSphere;
   g.drawRange=source.drawRange;
   g.groups=source.groups;
  }
  const P=g.attributes.position,ix=g.index?.array;
  const chart=new BufferAttribute(new Uint16Array(P.count*2),2);
  const sign=template?.includes('--')?-1:1;
  for(const run of runs){
   const band=parts.get(run.name);
   if(!band)continue;
   const door=run.room?cabins.get(run.room)?.door:null;
   if(run.room&&!door)continue;
   // +v runs from door to view. The retracted door, the bed and
   // overhead shift together. The actual window end can be much longer.
   const [x,,z]=door?.center||[0,0,3.7*sign];
   const [nx,nz]=door?.outward||[0,sign];
   for(let k=run.start,end=k+run.count;k<end;k++){
    const i=ix?ix[k]:k,dx=P.getX(i)-x,dz=P.getZ(i)-z;
    const u=dx*nz-dz*nx,v=-dx*nx-dz*nz;
    // Existing 1/256 metre attribute. Its lower half is the public
    // wall chart. The three upper bands distinguish stock on this lid.
    chart.setXY(i,Math.round((band+u)*256),Math.round((128+v)*256));
   }
  }
  charts.uv.set(g,chart);charts.bytes+=chart.array.byteLength;
  return g;
 };
}
