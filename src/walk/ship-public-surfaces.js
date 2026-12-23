// A whole garden remains protected from general furniture changes. Only its
// architectural faces receive the continuous Observatory finish. Garden 1 is Hydro-Nip.
export function sharedGardenSurface(owner,name){
 if(!/^commons-(?:[2-9]|10)$/.test(owner||''))return 0;
 if(/^(V2_(?:prototype_garden_floor|garden_gallery|room_floor)|Gallery_stair)$/.test(name))return 1;
 if(/^V2_(prototype_garden_(?:side_walls|hull_frame)|outer_room_wall|glass_wall|hull_room_(?:entry_returns|side_walls))$/.test(name))return 2;
 if(/^V2_(prototype_garden_ceiling|room_ceiling|outer_room_ceiling)$/.test(name))return 3;
 if(name==='V2_prototype_garden_window_reveal')return 4;
 return 0;
}
// Ink the open deck from the measured atrium footprint up to each public room threshold.
export function markPublicFloor(canvas,context,layout,createCanvas,deck){
 const w=canvas.width,h=canvas.height,mask=createCanvas(w,h),c=mask.getContext('2d');
 const scale=w/576;c.setTransform(scale,0,0,scale,w/2,h/2);
 c.fillStyle='white';c.fillRect(-288,-120,576,240);c.fillStyle='black';
 const fill=points=>{if(!points?.length)return;c.beginPath();points.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z));c.closePath();c.fill();};
 if(deck===6)c.fillStyle='rgb(112,112,112)';
 for(const r of [...layout.rooms,...layout.fixedRooms,...layout.cabins]){
  const garden=/^commons-(?:[1-9]|10)$/.test(r.id);
  if(deck>=17&&deck<=19&&garden){if(r.id==='commons-1')fill(r.polygon);continue;}
  if(r.deck===deck)fill(r.polygon);
 }
 if(deck===6){c.fillStyle='black';fill(layout.decks[5].atrium.outline);}
 const img=context.getImageData(0,0,w,h),bits=c.getImageData(0,0,w,h).data;
 for(let i=0;i<img.data.length;i+=4)img.data[i+2]=bits[i];context.putImageData(img,0,0);
}
export const CROWN_LOG={width:4.20,height:3.10,bezel:.046,floorGap:.012};
