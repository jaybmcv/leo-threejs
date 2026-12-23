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

// Preserve the existing 64 seats. Two loose tables bridge places 09
// and 10. Three inset leaves lock them together for sixteen covers.
const pitch=(dinnerX[1]-dinnerX[0])/3;
export const joinPlaces=[1,2].map(i=>[dinnerX[0]+i*pitch,5]);
export const leaves=[.5,1.5,2.5].map(i=>[dinnerX[0]+i*pitch,5]);
// A clear central view through the pass. Guests sit facing one another,
// looking out along the tabletop. The screens stop shy of the glazing.
export const windowPlaces=[-17,-9,9,17].map(x=>[x,19.8]);
export const wing={offset:2.087,width:.17,height:1.374,depth:3.41};
export const leaf={width:pitch-3.4,depth:1.52,height:.123};
export const supperCount=dinnerX.length*dinnerZ.length+joinPlaces.length+windowPlaces.length;

// Coordinates used by both the native room and the prepared walk.
export const communalRow=(dx,dz)=>dz===5&&dx>=dinnerX[0]&&dx<=dinnerX[1];
// In a turned booth, local table X points along the sightline to -Z.
export const across=(u,v,turn)=>turn?[v,-u]:[u,v];
