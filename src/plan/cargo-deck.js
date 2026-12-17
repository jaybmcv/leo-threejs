// Deck 1 metres. +X is forward, +Z is starboard. Preserve the numbered
// fourth variants and all lettered holds. Only the repeated 2/3 programmes go.
export const retiredCargoRoom=r=>r.deck===1 && / [23]$/.test(r.name);

// Lower left of each relocated footprint. Keep the supplied kit, dimensions
// and door offset together. The workshop, maze and both lift banks stay fixed.
const corners={
 'd01-cargo-7':[-1.75,4],
 'd01-stores-8':[51.75,4],
 'd01-new-5':[-123,4],
 'd01-new-6':[231,13],
 'd01-launch-d-01':[108,-73.9],
 // Clear the continuous passage around the expedition stores to both bow doors.
 'd01-launch-d-02':[161.1,33],
 'd01-launch-d-03':[-55.9,4],
 'd01-launch-d-04':[-67.9,-73.9],
 'd01-launch-d-05':[48.1,42.1],
 'd01-launch-d-07':[64.1,-73.9],
 'd01-launch-d-08':[-78.9,4],
 'd01-launch-d-09':[230.5,-23],
 'd01-launch-d-10':[135.5,11],
 'd01-launch-d-16':[13.1,42.1],
 'd01-launch-d-17':[-145,-54],
 'd01-launch-d-35':[-99,4]
};
const perimeter=new Set([1,2,4,5,6,7,9,16,17,34]);
export function placeCargoRoom(r){
 const corner=corners[r.id];
 if(corner){
  const [x,z]=corner,dx=x-r.x+r.width/2,dz=z-r.z+r.depth/2;
  r.x+=dx;r.z+=dz;r.frame.origin=[r.x,r.y,r.z];r.center=r.frame.origin.slice();
  for(const p of r.polygon){p[0]+=dx;p[1]+=dz;}
  r.door.center[0]+=dx;r.door.center[2]+=dz;
 }
 if(r.id==='d01-launch-d-17'){
  r.door.center[2]=r.z+r.depth/2;r.door.outward=[0,1];
 }
 if(r.id==='d01-new-6'){
  r.door.center[2]=r.z-r.depth/2;r.door.outward=[0,-1];
 }
 if(r.id==='d01-new-6'||(r.launchD&&perimeter.has(Number(r.id.slice(-2))))){
  r.cargoPerimeter=true;r.side=Math.sign(r.z);
 }
}

// Continuous 4 m driving lanes. Bend around the fixed maintenance garage
// on its inboard side, with a spur to the existing charging bay street.
export const cargoRoutes=[
 ['Centre',[[ -145,0],[132,0]]],
 ['Port',[[-145,0],[-145,-40],[125,-40],[125,0]]],
 ['Starboard',[[-145,0],[-145,29],[-84,29],[-84,40],[105.875,40],[105.875,0]]],
 ['Charging bays',[[-84,29],[-84,49.63],[-89,49.63]]],
 ['Port crossing',[[60,0],[60,-40]]]
];
export const cargoStreets=cargoRoutes.map(([name,points],i)=>({
 id:'d1-launch-d-street-'+i,name:name+' · Cargo & Transfer',points,deck:1,kind:'public-street',width:i?4:7.7
}));
