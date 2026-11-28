// The tiled strip sits between the boulevard planters at z=6 and the timber
// terraces at z=35. The first Common Stage tier starts at x=66.5.
export const RINK={x0:-10,x1:62,z0:10,z1:31,x:26,z:20.5,radius:3,gate:3.2,
 clear:3,treeHeight:23.5,treeRadius:4.95,iceRise:.025};
const reserve={x0:RINK.x0-8,x1:RINK.x1+RINK.clear,z0:RINK.z0-RINK.clear,z1:RINK.z1+RINK.clear};
export const winterPlazaInUse=(x,z,hx,hz)=>x+hx>reserve.x0&&x-hx<reserve.x1&&z+hz>reserve.z0&&z-hz<reserve.z1;
export const winterTable=(x,z)=>winterPlazaInUse(x,z,1.46,1.34);
export const winterStall=(x,z)=>winterPlazaInUse(x,z,2.12,1.9);
export const WINTER_PLAZA_SUFFIX='_Winter_plaza';

// The polygon also sets the visible edge of the ice and the inner line of the boards.
export const rinkOutline=[
 [RINK.x0+RINK.radius,RINK.z0+RINK.radius,Math.PI],
 [RINK.x1-RINK.radius,RINK.z0+RINK.radius,1.5*Math.PI],
 [RINK.x1-RINK.radius,RINK.z1-RINK.radius,0],
 [RINK.x0+RINK.radius,RINK.z1-RINK.radius,.5*Math.PI],
].flatMap(([x,z,a])=>Array.from({length:7},(_,i)=>[x+RINK.radius*Math.cos(a+i*Math.PI/12),z+RINK.radius*Math.sin(a+i*Math.PI/12)]));
