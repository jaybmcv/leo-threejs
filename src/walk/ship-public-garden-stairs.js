import * as T from 'three';
import {trackRefit} from '../v2/collision-refit.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {placeServiceCollisions} from './ship-fixture-service.js';
import table from '../plan/public-overlook-collision.json' with {type:'json'};
const depth=.30,rise=1/6,thick=.074,count=24;
export function gardenStairParts(){
 const unit=new T.BoxGeometry(1,1,1).toNonIndexed(),tops=[],edges=[],physical=[];
 const block=(list,w,h,d,x,y,z)=>{const g=unit.clone().scale(w,h,d).translate(x,y,z);list.push(g);return g;};
 for(let i=0;i<count;i++){const y=(i+1)*rise,z=i*depth;
  physical.push(block(tops,3,thick,depth,0,y-thick/2,z).clone());
  block(edges,2.96,.026,.018,0,y-.021,z-depth/2-.002);
 }
 for(const x of [-1.31,1.31]){const len=Math.hypot(count*depth,count*rise),g=unit.clone().scale(.078,.115,len).rotateX(-Math.atan2(rise,depth)).translate(x,count*rise/2-.065,(count-1)*depth/2);
  edges.push(g);physical.push(g.clone());}
 const join=list=>{const o=mergeGeometries(list);list.forEach(g=>g.dispose());o.computeBoundingBox();o.computeBoundingSphere();return o;};
 unit.dispose();return {tops:join(tops),edges:join(edges),physical:join(physical)};
}
function flights(){return table.flights.map(([room,x,y,z,d])=>({room,x,y,z,d,m:new T.Matrix4().makeRotationY(d<0?Math.PI:0).setPosition(x,y,z)}));}
function retireVolumes(col,rows,retireCollision){
 if(!col)return 0;let total=0;
 for(const b of col.bands.values()){const edits=new Set(),nodes=new Set();for(const f of rows){
  const z2=f.z+f.d*(count-1)*depth,box=new T.Box3(new T.Vector3(f.x-1.51,f.y-.005,Math.min(f.z,z2)-.155),new T.Vector3(f.x+1.51,f.y+4.005,Math.max(f.z,z2)+.155));
  if(b.geometry.boundingBox&&!b.geometry.boundingBox.intersectsBox(box))continue;
  b.bvh.shapecast({intersectsBounds:trackRefit(nodes,q=>q.intersectsBox(box)),intersectsTriangle:(t,id)=>{
   const pts=[t.a,t.b,t.c],k=Math.round(f.d*((t.a.z+t.b.z+t.c.z)/3-f.z)/depth);
   for(let j=Math.max(0,k-1);j<=Math.min(count-1,k+1);j++){const z=f.z+f.d*j*depth,top=f.y+(j+1)*rise;
    const corners=pts.every(p=>Math.abs(Math.abs(p.x-f.x)-1.5)<.002&&Math.abs(Math.abs(p.z-z)-.15)<.002&&Math.min(Math.abs(p.y-f.y),Math.abs(p.y-top))<.002);
    if(corners&&!pts.every(p=>Math.abs(p.y-top)<.002)){edits.add(id*3);break;}}
   return false;}});
 }if(edits.size){retireCollision(b,edits,nodes);total+=edits.size;}}
 return total;
}
export function installGardenStairs(scene,roots,col,retire,retireCollision){
 const rows=flights(),seen=new Set(),report={treads:rows.length*count,nativeFaces:0,collisionFaces:0,groundFaces:0,unsupportedArtFaces:0};
 const outlines=table.gardenOutlines.map(([id,p])=>({id,p,x0:Math.min(...p.map(v=>v[0])),x1:Math.max(...p.map(v=>v[0])),z0:Math.min(...p.map(v=>v[1])),z1:Math.max(...p.map(v=>v[1]))}));
 function unsupported(x,z){const room=outlines.find(r=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1);if(!room)return false;
  let inside=false,dist=Infinity;for(let i=0,j=room.p.length-1;i<room.p.length;j=i++){const [a,b]=room.p[j],[c,d]=room.p[i],dx=c-a,dz=d-b;
   if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));dist=Math.min(dist,(x-a-t*dx)**2+(z-b-t*dz)**2);}
  return inside&&dist>.8**2;}
 for(const root of roots)root.traverse(o=>{if(seen.has(o))return;seen.add(o);const rs=o.geometry?.userData?.preparedRanges;if(!rs||o.isInstancedMesh)return;const rm=[];
  for(const r of rs){const id=(r.owner?.room||r.patchOwner||(typeof r.owner==='string'?r.owner:'')).split('|')[0];
   if(r.name==='Gallery_stair'&&/^commons-(?:[2-9]|10)$/.test(id)){for(let i=r.start;i<r.start+r.count;i++)rm.push(i*3);report.nativeFaces+=r.count;}
   if(/^Commons_art_(frame|canvas|print)$/.test(r.name)){const g=o.geometry,pos=g.attributes.position,ix=g.index;for(let i=r.start*3;i<(r.start+r.count)*3;i+=3){
    let x=0,z=0;for(let k=0;k<3;k++){const n=ix?ix.getX(i+k):i+k;x+=pos.getX(n)/3;z+=pos.getZ(n)/3;}
    if(unsupported(x,z)){rm.push(i);report.unsupportedArtFaces++;}}}}
  if(rm.length)retire(o,rm);});
 report.collisionFaces=retireVolumes(col,rows,retireCollision);report.groundFaces=retireVolumes(col?.v2Ground,rows,retireCollision);
 const {tops,edges,physical}=gardenStairParts(),look=new T.MeshStandardMaterial({color:0xffffff,roughness:.74}),metal=new T.MeshStandardMaterial({color:0x5b7078,roughness:.44,metalness:.42});
 const make=(g,m,name)=>{const inst=new T.InstancedMesh(g,m,rows.length);inst.name=name;rows.forEach((f,i)=>inst.setMatrixAt(i,f.m));inst.computeBoundingBox();inst.computeBoundingSphere();scene.add(inst);};
 make(tops,look,'V2_observatory_gallery_tread');make(edges,metal,'Garden stair stringers and nosings');
 placeServiceCollisions(col,'stair',physical.attributes.position.array,rows.map(f=>f.m),table,'public-garden-');physical.dispose();
 return report;
}
