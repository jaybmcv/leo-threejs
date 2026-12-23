import * as T from 'three';
import {ATRIUM_ZONES} from '../plan/atrium-v2.js';
import {GREENS} from './foliage.js';

const bladeRoot=new T.Color(GREENS.dark);
const bladeMid=new T.Color(GREENS.bright);
const bladeEdge=bladeRoot.clone().lerp(new T.Color(GREENS.pale),.4);

// The five-blade tuft in addLawnDetail folds five 30 mm ribbons out of
// a single root. Use the rounded sprays of the neighbouring beds instead,
// still at that root. Match the complete fold before replacing any of it.
// Lake reeds have a different height and are outside this park footprint.
export function parkFans(facade,floor,plants){
 const mesh=facade?.getObjectByName('P6_atrium_gardens');
 const g=mesh?.geometry;
 if(!g?.index||g.groups.length||g.userData.preparedRanges?.length)return 0;
 const {position:p,color:c}=g.attributes,idx=g.index.array;
 if(!p||!c)return 0;
 const [x0,x1,z0,z1]=ATRIUM_ZONES.find(z=>z.id==='atrium6-park').bounds;
 // Each original leaf has two folds of four triangles each. The
 // first two points have different pigments but share a position.
 const same=(k,j)=>p.getX(k)===p.getX(j)&&p.getZ(k)===p.getZ(j)&&p.getY(k)===p.getY(j);
 const starts=(o,j)=>same(idx[o],j)&&same(idx[o+1],j)&&
  Math.abs(c.getX(idx[o])-bladeRoot.r)<.0001&&Math.abs(c.getX(idx[o+1])-bladeMid.r)<.0001&&
  Math.abs(c.getX(idx[o+2])-bladeEdge.r)<.0001;
 let prev=0,w=0,count=0,slim;
 for(let i=0;i+120<=idx.length;i+=3){
  const j=idx[i];if(Math.abs(p.getY(j)-floor)>.0001||Math.abs(c.getX(j)-bladeRoot.r)>.0001)continue;
  const x=p.getX(j),z=p.getZ(j);
  if(x<x0||x>x1||z<z0||z>z1)continue;
  let good=true,h=0;
  for(let k=i;k<i+120;k+=24){
   const height=p.getY(idx[k+14])-floor;
   if(!starts(k,j)||height<=.045||height>.4){good=false;break;}
   h=Math.max(h,height);
  }
  if(!good)continue;
  // Respect shared buffers. Only replace this mesh's own draw index.
  slim??=new idx.constructor(idx.length);
  slim.set(idx.subarray(prev,i),w);w+=i-prev;prev=i+120;i=prev-3;
  // The negative shade encodes a receding lawn tip in the existing
  // colour stream. Keep the original root and a folded silhouette.
  const size=.14+h*.51,a=(x-z)*5.9;
  for(let side=0;side<2;side++)plants.tuft(2,x,floor-.005,z,size*1.55,
   size*(side?.48:.63),a+side*1.53,.34,-1,!!side);
  count++;
 }
 if(slim){
  slim.set(idx.subarray(prev),w);w+=idx.length-prev;
  const g2=new T.BufferGeometry();
  for(const [k,attr] of Object.entries(g.attributes))g2.setAttribute(k,attr);
  g2.setIndex(new T.BufferAttribute(slim.subarray(0,w),1));
  g2.boundingBox=g.boundingBox;g2.boundingSphere=g.boundingSphere;
  mesh.geometry=g2;
 }
 return count;
}
