import {templateBounds} from './template-bounds.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Replace only the two mushroom rooms' prepared compact crop template. Leaf crops
// and mixed-material racks keep their original planting, lighting and collision.
export function fruitingTrays(root){
 const ids=['d03-launch-d-03','d03-launch-d-20'];let changed=0;
 root.traverse(o=>{if(!o.isMesh||o.name!=='P4_crop_greens'||!o.userData.roomOwners?.length||!o.userData.roomOwners.every(id=>ids.includes(id)))return;
  const original=o.geometry;const b=templateBounds(original),s=b.getSize(new T.Vector3()),ctr=b.getCenter(new T.Vector3());const parts=[];
  const make=(pts,r,x,z,h,cap,stem)=>{const g=new T.LatheGeometry(pts.map(([rad,y])=>new T.Vector2(rad*r,y*r)),13).toNonIndexed(),pos=g.attributes.position,normal=g.attributes.normal,colors=new Float32Array(pos.count*3);
   for(let i=0;i<pos.count;i++){let y=pos.getY(i)/r,ang=Math.atan2(pos.getZ(i),pos.getX(i)),c=new T.Color(y<.61?stem:cap);if(y>.58&&normal.getY(i)<-.3)c.lerp(new T.Color(0xf2cfab),.56+.25*Math.cos(ang*13));else c.multiplyScalar(.91+.085*Math.cos(ang*3+y*6));c.toArray(colors,3*i)}
   g.setAttribute('color',new T.BufferAttribute(colors,3));g.translate(x,h,z);parts.push(g)};
  const shape=[[.13,0],[.22,.08],[.17,.43],[.12,.68],[.29,.645],[.61,.60],[.68,.68],[.57,.87],[.40,1.01],[.20,1.11],[0,1.14]];
  make(shape,.62,-.16,.015,-.48,0xd4ad83,0xe3d7bd);make(shape,.43,.16,.12,-.48,0xd7bb9a,0xdecfb6);make(shape,.34,.12,-.14,-.48,0xb89777,0xe9dac4);
  const g=mergeGeometries(parts);for(const t of parts)t.dispose();g.computeBoundingBox();const size=g.boundingBox.getSize(new T.Vector3()),gc=g.boundingBox.getCenter(new T.Vector3());g.translate(-gc.x,-gc.y,-gc.z);g.scale(s.x/size.x,s.y*1.65/size.y,s.z/size.z);g.translate(ctr.x,b.min.y+s.y*.825,ctr.z);g.computeBoundingBox();g.computeBoundingSphere();o.geometry=g;o.userData.desktopCrop=true;o.computeBoundingSphere?.();o.computeBoundingBox?.();
  o.material=new T.MeshStandardMaterial({name:'Oyster and chestnut mushrooms',vertexColors:true,roughness:.77});changed+=o.count||1;
 });return changed;
}
