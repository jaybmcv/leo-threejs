// Deck 16. Coordinates in the dining room's frame. The original tables
// are numbered along the rows from the door, regardless of bake order.
export const dinnerX=[-17,-6,5,16],dinnerZ=[-10,-5,5,10];

// Corner of the chair carrying a folded coat, always on the door side.
// A coat is cut to the fan profile. Keep its chair when a row is changed.
export function coatPlace(i){
 return i===1?1:i===9||i===11||i===15?-1:0;
}
export function carryPlace(dx,dz,end,side){
 const i=dinnerZ.indexOf(dz)*dinnerX.length+dinnerX.indexOf(dx);
 if(side<0&&coatPlace(i)===end)return false;
 return dx===5||dx===16&&dz<0||dx<0&&dz===5;
}
