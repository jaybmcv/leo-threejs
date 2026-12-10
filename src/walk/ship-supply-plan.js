import {passageAxis} from '../plan/desktop-passage-plan.js';

// The two boxes on each skid and the paired textile sets are separate native
// instances. Anchor them to the centre of their rack when the aisle narrows.
export const stores={
 'd01-launch-d-08':{kind:'mail',xs:[-75.7,-63.3],zs:[11.1,16.9,22.7,28.5,34.3]},
 'd01-launch-d-10':{kind:'cargo',xs:[-107.7,-101.5,-95.3],zs:[11.1,16.9,22.7]},
 'd01-launch-d-31':{kind:'mail',xs:[-5.3],zs:[-11.1]},
 'd02-launch-d-10':{kind:'liner',xs:[75.3,81.5,93.9,100.1],zs:[11.1]},
 'd02-launch-d-22':{kind:'liner',xs:[126.1,131.9,137.7],zs:[-11.1],east:true},
 'd05-launch-d-07':{kind:'linen',xs:[-50.7,-44.5,-38.3,-32.1,-19.7,-13.5,-7.3],zs:[47.1,52.9]},
 'd05-launch-d-18':{kind:'linen',xs:[51.3,57.5],zs:[61.1,66.9,72.7]},
 'd05-launch-d-30':{kind:'linen',xs:[63.1],zs:[11.1,16.9,22.7,28.5,34.3]}
};
export function storePoint(r,x,z){
 const spec=stores[r.id];if(!spec)return;
 const {xs,zs,east,kind}=spec,soft=kind==='linen';
 const X=xs.find(n=>Math.abs(x-n)<(east?1.46:.72));
 const Z=zs.find(n=>Math.abs(z-n)<(east?.72:soft?.54:1.46));
 if(X==null||Z==null){
  // The end of the three narrow rows also compresses the chair backs.
  // Match the translation of the pan while keeping the original seat position.
  const [a,b,c,d]=r.b,[l,h,m,n]=r.cut;
  if(east&&Math.abs(x-122.2)<.01)return [passageAxis(122.5,a,b,l,h)-.3,passageAxis(z,c,d,m,n)];
  if(soft&&Math.abs(z-c-2.1)<.01)return [passageAxis(x,a,b,l,h),passageAxis(c+2.4,c,d,m,n)-.3];
  return;
 }
 const [a,b,c,d]=r.b,[l,h,m,n]=r.cut,dx=east?1.54:1.62,dz=east?1.62:soft?.84:1.54;
 return [x-X+Math.max(a+l+dx,Math.min(b-h-dx,X)),z-Z+Math.max(c+m+dz,Math.min(d-n-dz,Z))];
}
