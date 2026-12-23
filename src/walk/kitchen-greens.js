import troughBVH from './ship-trough-bvh.json' with {type:'json'};
import {placeServiceCollisions} from './ship-fixture-service.js';
import {templateBounds} from './template-bounds.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
function lettuce(){
 const v=[],col=[],ids=[],c=new T.Color();for(let j=0;j<13;j++){const ang=j*2.39996,short=j/13,base=v.length/3;
 for(let r=0;r<=4;r++){const t=r/4,rad=(.13+.48*t)*(1-short*.64),h=.03+t*(.50+short*.32)-.24*t*t*(1-short);
 for(let i=-1;i<=1;i++){const w=i*.26*Math.sin(Math.PI*Math.min(.97,t*.94))*(1-short*.4),a=ang+.17*t,frill=Math.sin(j+t*7.1)*.034*Math.abs(i)*t;v.push(Math.cos(a)*rad-Math.sin(a)*w,h+frill+(1-Math.abs(i))*.08*t,Math.sin(a)*rad+Math.cos(a)*w);
 c.set(i===0?0xacc86e:j%3===0?0x396936:0x548544).multiplyScalar(.76+.26*t);col.push(c.r,c.g,c.b);}
 if(r>0){const k=base+(r-1)*3;for(let i=0;i<2;i++)ids.push(k+i,k+3+i,k+1+i,k+1+i,k+3+i,k+4+i);}
 }}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ids);g.computeVertexNormals();return g;
}
const inPoly=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
export function kitchenGreens(ship,baked,layout,colliders){
 const leaves=lettuce(),leafMat=new T.MeshStandardMaterial({name:'Kitchen garden / ruffled leaves',vertexColors:true,side:T.DoubleSide,roughness:.78}),m=new T.Matrix4(),q=new T.Quaternion(),vv=new T.Vector3(),s=new T.Vector3(),yAxis=new T.Vector3(0,1,0);let replacements=0;
 ship.root.traverse(o=>{if(!o.isMesh||o.name!=='P4_crop_greens'||!o.userData.roomOwners?.length||o.userData.roomOwners.some(id=>id==='d03-launch-d-03'||id==='d03-launch-d-20'))return;const g=o.geometry;const b=templateBounds(g),size=b.getSize(s),ctr=b.getCenter(vv),ng=leaves.clone();ng.scale(size.x*.87,size.y*1.8,size.z*.87);ng.translate(ctr.x,b.min.y,ctr.z);ng.computeBoundingSphere();o.geometry=ng;o.userData.desktopCrop=true;o.material=leafMat;o.computeBoundingSphere?.();o.computeBoundingBox?.();replacements+=o.count||1;});
 const r=layout.rooms.find(r=>r.id==='d04-cultivation-bow');if(!r?.polygon)return {replacements,beds:0};const y=r.center[1],bin=[],plants=[];const cube=new T.BoxGeometry(1,1,1).toNonIndexed();function box(x,z,h,w,depth,height,color){const g=cube.clone();g.scale(w,height,depth);g.translate(x,y+h,z);const c=new T.Color(color),val=new Float32Array(g.attributes.position.count*3);for(let i=0;i<val.length;i+=3)c.toArray(val,i);g.setAttribute('color',new T.BufferAttribute(val,3));bin.push(g)}
 const lo=Math.min(...r.polygon.map(p=>p[1])),hi=Math.max(...r.polygon.map(p=>p[1]));let beds=0;const solidBeds=[];
 for(const side of [-1,1])for(let x=r.center[0]-19;x<r.center[0]+22;x+=7.6){let z=side>0?hi:lo;for(let t=0;t<18;t+=.35){if([-3.2,3.2].every(dx=>[-.98,.98].every(dz=>inPoly(r.polygon,x+dx,z+dz))))break;z-=side*.35}
 if(![-3.2,3.2].every(dx=>[-.98,.98].every(dz=>inPoly(r.polygon,x+dx,z+dz)))||Math.hypot((r.door?.center?.[0]??0)-x,(r.door?.center?.[2]??0)-z)<4.5)continue;
 box(x,z,.255,6.1,1.03,.48,0x79847b);box(x,z,.507,6.18,1.1,.06,0xc7ccba);box(x,z,.548,5.96,.91,.05,0x523e2f);box(x,z-side*.558,.37,5.82,.019,.05,0xb79c61);
 solidBeds.push(new T.Matrix4().makeTranslation(x,y+.285,z));
 for(const row of [-1,1])for(let i=0;i<11;i++){const phase=(x+i*13+row*5),sz=.52+.075*Math.cos(phase*2.32);m.compose(vv.set(x+(i-5)*.50+.05*Math.sin(phase),y+.57,z+row*.205),q.setFromAxisAngle(yAxis,phase),s.set(sz,sz*.88,sz));plants.push(m.clone());}beds++;}
 const band=baked.bands.get(3)||baked.bands.get('3');if(plants.length&&band){let im=new T.InstancedMesh(leaves,leafMat,plants.length);plants.forEach((t,i)=>im.setMatrixAt(i,t));im.name='Perimeter kitchen garden lettuces';im.computeBoundingSphere();band.add(im);
 const g=mergeGeometries(bin),o=new T.Mesh(g,new T.MeshStandardMaterial({name:'Kitchen garden / raised beds',vertexColors:true,roughness:.7}));o.name='Perimeter food cultivation troughs';band.add(o)}
 if(colliders&&solidBeds.length){const body=cube.clone();body.scale(6.18,.57,1.10);placeServiceCollisions(colliders,'trough',body.attributes.position.array,solidBeds,troughBVH,'garden-');body.dispose();}for(const t of bin)t.dispose();cube.dispose();return {replacements,beds,plants:plants.length};
}
