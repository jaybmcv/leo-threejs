// The shaft plan starts at the first tread. The bottom landing extends two metres behind it.
export const inDeckTwoStair=(layout,x,z)=>layout.circulation.stairs.some(s=>s.deck===2&&x>=s.x0-2.18&&x<=s.x1+.18&&z>=s.z0-.16&&z<=s.z1+.16);
// Both freshly planned guards and saved walk-plan rows are rendered by railingMesh.
// Remove only the part in the double-height bow bay, at the former Deck 3 gallery elevation.
// Rows standing along the bay's aft face (the void guard sits 2.5 cm in front of it) stay:
// they guard the end of the Deck 3 floor, 4 m above the bay.
export function withoutBayGallery(rows,layout){const bay=layout.rooms.find(r=>r.id==="d02-hangar-9"),d=layout.decks.find(d=>d.number===3);if(!bay||!d)return rows;const edge=Math.min(...bay.polygon.map(p=>p[0])),cut=edge-.04,face=edge+.04;
 return rows.flatMap(r=>{const [deck,axis,a,b,at,y,z1]=r;if(deck!==3||Math.abs(y-d.y)>.2)return [r];if(axis===1)return at>=face?[]:[r];if(Math.max(a,b)<face)return [r];if(Math.min(a,b)>=cut)return [];
  const z=axis===2?at+(z1-at)*(cut-a)/(b-a):at;return a<cut?[axis===2?[deck,axis,a,cut,at,y,z]:[deck,axis,a,cut,at,y]]:[axis===2?[deck,axis,cut,b,z,y,z1]:[deck,axis,cut,b,at,y]];});}
