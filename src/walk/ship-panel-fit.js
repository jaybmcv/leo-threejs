// The source compiler splits one bulkhead between multiple material batches.
// Measure complete planar faces first, so a material or cell boundary cannot
// restart the wall motif. A doorway separates the measured runs on either side.
import * as T from 'three';
const eligible=/^(?:V2_glass_wall|V2_hull_room_(?:side_walls|entry_returns)|Refined_corridor_lining|(?:Room_end|Outboard|Side|Entry|Closed_end|End)_wall|(?:Consultation|Procedure|Privacy)_partition|(?:Machinery|Tank|Pod)_(?:side|aft)_(?:enclosure|panel)|(?:Pod_forward|Machinery_forward|Machinery_aft|Reservoir)_bulkhead|Pressure_chamber_side|V2_forum_upper_wall|Briefing_wall|Crew_gallery_wall_panel|Stair_(?:lobby_partition|outer_wall|end_wall|gallery_wall))$/;
export function measureWallPanels(scene){
 const groups=new Map(),uv=new WeakMap(),pools=new WeakMap(),seen=new Set();let faces=0,runs=0,bytes=0;
 scene.traverse(o=>{const g=o.geometry,P=g?.attributes.position,I=g?.index;if(!P||!o.isMesh||o.isInstancedMesh||o.material?.transparent||o.userData.collisionOnly||seen.has(g))return;seen.add(g);
 for(const r of g.userData.preparedRanges||[]){if(!eligible.test(r.finish)&&!eligible.test(r.name))continue;
  const id=r.owner?.room||r.patchOwner||r.source||r.name;
  for(let j=r.start*3;j<(r.start+r.count)*3;j+=3){const a=I?I.getX(j):j,b=I?I.getX(j+1):j+1,c=I?I.getX(j+2):j+2;
   const ax=P.getX(a),ay=P.getY(a),az=P.getZ(a),bx=P.getX(b),by=P.getY(b),bz=P.getZ(b),cx=P.getX(c),cy=P.getY(c),cz=P.getZ(c);
   const nx=(by-ay)*(cz-az)-(bz-az)*(cy-ay),ny=(bz-az)*(cx-ax)-(bx-ax)*(cz-az),nz=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax),nn=Math.hypot(nx,nz);
   if(nn<.01||Math.abs(ny)>nn*.018)continue;
   const sign=(Math.abs(nx)>Math.abs(nz)?nx:nz)<0?-1:1,angle=Math.round(Math.atan2(sign*nz,sign*nx)*1000);
   const X=Math.cos(angle/1000),Z=Math.sin(angle/1000),at=(x,z)=>-Z*x+X*z,lo=Math.min(ay,by,cy),hi=Math.max(ay,by,cy);
   if(hi-lo<.25||lo< -39.82)continue;
   // Snap the plane, not its endpoints. All vertices on the same face share axes.
   const k=[id,angle,Math.round((X*ax+Z*az)*24),Math.round(lo*5),Math.round(hi*5)].join('|');
   let s=groups.get(k);if(!s)groups.set(k,s={rows:[],X,Z});const u=[at(ax,az),at(bx,bz),at(cx,cz)];s.rows.push({g,a,b,c,flip:sign>0,min:Math.min(...u),max:Math.max(...u),lo,hi});
  }
 }});
 for(const {rows,X,Z}of groups.values()){rows.sort((a,b)=>a.min-b.min);for(let j=0;j<rows.length;){
  const i=j++,l=rows[i].min;let r=rows[i].max,b=rows[i].lo,t=rows[i].hi;
  while(j<rows.length&&rows[j].min<r+.035){r=Math.max(r,rows[j].max);b=Math.min(b,rows[j].lo);t=Math.max(t,rows[j++].hi);}
  if(r-l<.25||t-b<1.55)continue;
  const across=Math.max(1,Math.round((r-l)/3.12)),up=Math.max(1,Math.round((t-b)/3.62));runs++;
  for(let h=i;h<j;h++){const tri=rows[h],g=tri.g,P=g.attributes.position;
   // Hundreds of band meshes index the same native vertex arrays. The fitted
   // coordinates must share that storage too, including its one GPU upload.
   // The draw merger repacks vertex attributes as ordinary BufferAttributes.
   // Store fixed-point coordinates so a repacked ushort retains its meaning.
   let A=pools.get(P.array);if(!A){A=new T.BufferAttribute(new Uint16Array(P.count*2),2);pools.set(P.array,A);bytes+=A.array.byteLength;}uv.set(g,A);
   for(const idx of [tri.a,tri.b,tri.c]){const u=Math.max(0,Math.min(1,(-Z*P.getX(idx)+X*P.getZ(idx)-l)/(r-l)));A.setXY(idx,Math.round((tri.flip?1-u:u)*across*256),Math.round((2+(P.getY(idx)-b)/(t-b)*up)*256));}faces++;
  }
 }}
 return {uv,faces,runs,bytes};
}
