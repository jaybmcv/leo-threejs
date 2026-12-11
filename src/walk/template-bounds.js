import {Box3,Vector3} from 'three';
// Prepared meshes share a ship-wide vertex array. Only this draw's indices
// describe the template that is multiplied by its instance matrices.
export function templateBounds(g){
 const box=new Box3(),v=new Vector3(),p=g.attributes.position,ix=g.index;
 const n=ix?.count??p.count,lo=Math.max(0,g.drawRange?.start||0),hi=Math.min(n,lo+(g.drawRange?.count??Infinity));
 for(let i=lo;i<hi;i++)box.expandByPoint(v.fromBufferAttribute(p,ix?ix.getX(i):i));
 return box;
}
