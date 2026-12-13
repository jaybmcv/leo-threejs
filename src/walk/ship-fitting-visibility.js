import * as T from 'three';
// Keep static finish silhouettes in spatial cells. At distance the matching atlas
// still draws the rib/lighting pattern, and windows keep their native glass and reveal.
export function batchShipFittings(scene,baked,{merged=false}={}){
 const src=[];for(const band of baked.bands.values())for(const o of band.children)if(o.isMesh&&(o.name==='Guide_ceiling_C_ribs'||o.name==='Guide_door_and_window_casing'||o.name==='Guide_fitted_wall_frame'))src.push(o);
 // Source meshes already share materials and are emitted in spatial cells. Sending
 // the same vertices to a second ship-sized batch doubled peak memory at startup.
 // Keep the original buffers and only register nearby cells for drawing.
 // merged: the desktop's startup merge takes the cells with the rest of each deck's finishes (mergePhoneBands, which
 // only takes shown meshes and runs after this), so they are left shown and nothing is shown or hidden here. Measured
 // 2026-12-13 on a GeForce RTX 3080: 34 fewer draws in the arrival hall and 29 in the gaming lounge, for about 0.1 GB
 // more memory at startup (scripts/check-walk-frame-time.mjs has the frame times).
 if(merged){const last=new T.Vector3(Infinity,Infinity,Infinity);
  return {cells:src.length,batches:0,visible:src.length,merged:true,update(p){if(last.distanceToSquared(p)<.36)return;last.copy(p);baked.cabinFrontFrames?.update(p);}};}
 const last=new T.Vector3(Infinity,Infinity,Infinity),cells=src.map(o=>{
  const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();o.visible=false;
  return {o,box:g.boundingBox};
 });
 return {cells:cells.length,batches:0,visible:0,update(p){
  if(last.distanceToSquared(p)<.36)return;last.copy(p);baked.cabinFrontFrames?.update(p);
  let count=0;for(const {o,box} of cells){const dy=box.min.y-p.y;
   o.visible=dy<8&&p.y<box.max.y+8&&box.distanceToPoint(p)<50;
   if(o.visible)count++;
  }this.visible=count;
 }};
}
