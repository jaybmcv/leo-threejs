import {ARENA} from '../plan/ship-room-relayout.js';
import {lightFigure} from './figure-light.js';
import {MAZE_ROOM} from './maze/layout.js';
import {SHAPES,LIFT} from './floor-shadows.js';

// dressCats baked these poses into the bands before the walk loaded
// its own Cosmo kit. The four parts use four shared materials.
// Read only those ranges, in world metres, before mergePhoneBands
// packs by material and can release the sources.
const part=/^(body|clothes|shoes|shoes\.001)$/;
function shoe(g,r){
 const p=g.attributes.position,ix=g.index;
 let x0=Infinity,y=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
 for(let i=r.start*3,end=i+r.count*3;i<end;i++){
  const k=ix?ix.getX(i):i,x=p.getX(k),z=p.getZ(k);
  x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);
  y=Math.min(y,p.getY(k));
 }
 return {x:(x0+x1)/2,y,z:(z0+z1)/2};
}

export function dressResidents(bands){
 const placed=[];
 for(const [deck,band] of bands){
  const left=[],right=[];
  for(const o of band.children){
   const m=o.material;
   if(!o.isMesh||!part.test(m?.name))continue;
   const g=o.geometry,ranges=g.userData.preparedRanges;
   if(!ranges?.length||!ranges.every(r=>r.name==='Cosmo_'+m.name))continue;
   lightFigure(m,true);
   if(m.name!=='shoes'&&m.name!=='shoes.001')continue;
   const side=m.name==='shoes'?left:right;
   for(const r of ranges){
    // The raised back step in arena-tables already has this pair of
    // soles and its own cast, printed in the same pass as the seats.
    const source=r.patchOwner||r.owner;
    if(source===ARENA+'|source')continue;
    const foot=shoe(g,r);
    foot.plywood=source===MAZE_ROOM+'|source';
    side.push(foot);
   }
  }
  // A material boundary can put the two boots in different chunks.
  // Recover the stance, not the ordering of the source triangles.
  const feet=[];
  for(const a of left){
   const b=right.find(t=>Math.abs(a.y-t.y)<.03&&Math.hypot(a.x-t.x,a.z-t.z)<.38);
   if(!b)continue;
   const yaw=Math.atan2(b.z-a.z,a.x-b.x);
   // The relaxed kit intersects its ground by 10 mm. The neutral
   // boots in floor-shadows sit 41 mm ahead of the figure origin.
   const x=(a.x+b.x)*.5-.041*Math.sin(yaw),z=(a.z+b.z)*.5-.041*Math.cos(yaw);
   // The Deck 2 liner and the walk-through container have a
   // finish above the structural deck. Clear it by 6 mm without
   // moving either shoe. Band numbers start at zero.
   const finish=a.plywood?.03:deck===1?.025:0;
   const y=Math.min(a.y,b.y)+.01+Math.max(0,finish+.006-LIFT);
   feet.push({x,y,z,yaw,plywood:a.plywood});
  }
  if(feet.length)placed.push({band,feet});
 }
 // The same capped, culled instance stream as the walkers. Known
 // floors need no rays, scene lookups or posing on a live frame.
 return shadows=>{
  for(const {band,feet} of placed)if(band.visible){
   for(const p of feet)shadows.cast(p,p.x,p.y,p.z,p.yaw,SHAPES.cat,p.y,p.plywood);
  }
 };
}
