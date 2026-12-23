// Exercise the assembled fixture faces, including the elbow and both ends.
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {marineExhibition} from '../src/walk/ship-marine-exhibition.js';
import {roomKeys,exhibition} from '../src/walk/light-sources.js';
import {paint} from '../src/album.js';
const layout=process.argv.find(s=>s.startsWith('--layout='))?.slice(9)||'output/leo-interior-v02/layout.json';
const room=JSON.parse(readFileSync(layout,'utf8')).rooms.find(r=>r.id==='d05-aquarium-gallery');
// No need for the actual panoramic artwork to test a clear aperture.
T.TextureLoader.prototype.load=function(){return new T.Texture()};
globalThis.__ART_URLS__={'ship-marine.webp':'existing'};
const band=new T.Group(),stats={};
marineExhibition({room,bands:new Map([[4,band]]),mat:new T.MeshBasicMaterial(),stats,canvasFactory:()=>createCanvas(1,1)});
assert.equal(stats.marinePrints,6);
band.updateMatrixWorld(true);
for(const o of band.children)assert(o.geometry.attributes.position.array.every(Number.isFinite),o.name);
const lamp=band.getObjectByName('Marine opal lights');
const mods=band.getObjectByName('Marine / doorway and tank returns');
const ray=new T.Raycaster(),[rx,rz]=roomKeys.marine.ray,up=new T.Vector3(-rx,1,-rz).normalize();
const {y,lens,centres}=exhibition,base=room.y,c=new T.Color(),floorTone=new T.Color(paint.warmPool).toArray();
const sheet=mods.getObjectByName('Furniture silhouettes');
// Account for area in the actual lens plane. Angular samples alone
// over-represent the centre of a slide, especially the whale's tail.
const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),up).invert();
function coverage(centre){
 const {index,attributes:{position:p}}=mods.geometry;
 const a=new T.Vector3(),b=a.clone(),c=a.clone();
 const inside=(v,i)=>{
  v.fromBufferAttribute(p,index.getX(i)).sub(centre).applyQuaternion(q);
  return Math.abs(v.y+.004)<.00005&&v.length()<lens*.82;
 };
 let area=0;
 for(let i=0;i<index.count;i+=3){
  if(!inside(a,i)||!inside(b,i+1)||!inside(c,i+2))continue;
  area+=b.sub(a).cross(c.sub(a)).length()/2;
 }
 return area/(Math.PI*lens*lens);
}
let count=0,slips=0;
for(const [x,z,spread,slide] of centres){
 let masked=0,retainers=0;
 // Trace the face from below, then test the floor on either side of the rim.
 const centre=new T.Vector3(x,base+y,z);
 const floor=centre.clone().addScaledVector(up,-y/up.y);
 const right=new T.Vector3(1,0,0).cross(up).normalize(),along=up.clone().cross(right);
 // A circular beam in a plane normal to the lamp. Project onto a
 // horizontal receiver by following the key from each sample point.
 function landing(b,d){
  const v=right.clone().multiplyScalar(spread*b).addScaledVector(along,spread*d);
  return new T.Vector3(floor.x+v.x+v.y*rx,base+.095,floor.z+v.z+v.y*rz);
 }
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16,b=Math.sin(a),d=Math.cos(a);
  for(const r of [0,.28,.5,.73,.955]){
   if(!r&&i)continue; // The centre is common to all spokes.
   const sample=centre.clone().addScaledVector(right,lens*b*r).addScaledVector(along,lens*d*r);
   ray.set(sample.clone().addScaledVector(up,-1),up);
   const hits=ray.intersectObjects(band.children,false);
   const blocked=hits[0]?.object===mods;
   if(blocked){
    const lift=hits[0].distance-1;
    if(Math.abs(lift+.004)<.00005){
     assert(slide&&r<.82,'unexpected slide at '+[x,z,i,r]);
     masked++;
    }else{
     assert(slide&&r>.75&&Math.abs(lift+.024)<.00005,'obstructed opal at '+[x,z,i,r,lift]);
     retainers++;
    }
   }
   const hit=hits[Number(blocked)];
   assert.equal(hit?.object,lamp,[x,z,i,r,hit?.object.name].join(' '));
   ray.set(landing(b*r,d*r),new T.Vector3(0,-1,0));
   assert.equal(ray.intersectObject(sheet).length>0,blocked,'misregistered projection at '+[x,z,i,r]);
   // A sloped lip on the edge of the diffuser, with a flat centre.
   const h=Math.max(0,(r-.82)/.18)*.092;
   assert(hit.point.distanceTo(sample.addScaledVector(up,h))<(h?.002:.00005));
   count++;
  }
  // A clear lens still needs its retaining ring. It must be concentric
  // with the glass, including on a deck well below the scene origin.
  const rim=centre.clone().addScaledVector(right,.512*b).addScaledVector(along,.512*d);
  ray.set(rim.clone().addScaledVector(up,-1),up);
  const rimHits=ray.intersectObjects(band.children,false);
  const bezel=rimHits[Math.abs(rimHits[0]?.distance-.976)<.00005?1:0];
  assert.equal(bezel?.object.name,mods.name);
  assert(bezel.point.distanceTo(rim.addScaledVector(up,.092))<.00005,'missing opal rim at '+[x,z,i]);count++;
  for(const s of [0,.52,.984,1.017]){
   ray.set(landing(b*s,d*s),new T.Vector3(0,-1,0));
   const [h]=ray.intersectObjects(band.children,false);
   const ok=h?.object===mods&&c.fromBufferAttribute(mods.geometry.attributes.color,h.face.a)
    .toArray().every((k,id)=>Math.abs(k-floorTone[id])<.0001);
   assert.equal(ok,s<1,[x,z,i,s,h?.object.name,h?.point?.y-base].join(' '));count++;
  }
 }
 // The two punched eyes and gill covers in this slide are smaller
 // than the radial sample spacing. Check the transparent glass and
 // the opaque cheek either side, then check the same rays on the floor.
 if(slide==='bend'){
  const orient=q.clone().invert();
  for(const [a,b,r,s]of [[-.206,.118,1.759,.922],[.262,-.165,1.64,.581]]){
   for(const [h,k,dark]of [[.377,-.035,false],[.17,.001,false],[.29,0,true],[.07,0,true],[.441,-.035,true]]){
    const uv=new T.Vector3(a+s*(h*Math.cos(r)-k*Math.sin(r)),0,b+s*(h*Math.sin(r)+k*Math.cos(r))).applyQuaternion(orient);
    const start=centre.clone().addScaledVector(uv,lens).sub(up);
    ray.set(start,up);
    assert.equal(ray.intersectObjects(band.children,false)[0]?.object,dark?mods:lamp);
    ray.set(landing(uv.dot(right),uv.dot(along)),new T.Vector3(0,-1,0));
    assert.equal(ray.intersectObject(sheet).length>0,dark,'filled detail in fish projection');
    count++;
   }
  }
 }
 assert.equal(retainers,slide?1:0,'missing or oversized retainer');
 const fill=coverage(centre);
 if(slide){
  assert(masked>0&&fill>.04&&fill<.16,'missing slide or blocked light: '+[slide,fill]);
  slips++;
 }else assert.equal(fill,0);
}
assert(slips>0&&slips<centres.length);
console.log(slips,'projected slides. Clear opals also tested against the shadow sheet.');
// Keep both service diagrams legible. Sample the face, near its top
// corners as well as through the middle, from either side of its bay.
// The dry returns and the upper post must leave the approach open.
for(const [x,z,nx,nz] of [[98,-8.5,-1,0],[124-26/6,-34,0,-1]]){
 const normal=new T.Vector3(nx,0,nz),horiz=new T.Vector3(nz,0,-nx);
 const title=new T.Vector3(x,base+2.639,z).addScaledVector(normal,.053+.51*.046);
 for(const offset of [-1.29,0,1.29]){
  const eye=new T.Vector3(x,base+1.628,z).addScaledVector(normal,2.35).addScaledVector(horiz,offset);
  for(const height of [0,.191])for(const end of [-.81,0,.81]){
   const target=title.clone().add(new T.Vector3(0,height,0)).addScaledVector(horiz,end);
   ray.set(eye,target.clone().sub(eye).normalize());
   const [face]=ray.intersectObjects(band.children,false);
   assert(face?.object===mods&&face.point.distanceTo(target)<.0001,
    'title blocked at '+[x,z,offset,height,end,'by',face?.object.name,face?.point.toArray()]);
  }
 }
}
// Geometry on the dry sides is limited by the facing post. There is
// no room in the passages for an extra board in front of the glass.
const water=band.getObjectByName('Marine water section'),piece=water.geometry;
const {sidePane,position}=piece.attributes;
assert.equal(sidePane.count,position.count);
const seen=new Set();
for(let i=0;i<position.count;i++){
 const side=sidePane.getX(i);
 seen.add(side);
 const d=side?position.getX(i)-97.937:position.getZ(i)+34.063;
 assert(d>-.0001 && d*.021<.088,'water relief exceeds the optical depth');
}
assert.deepEqual([...seen].sort(),[0,1]);
for(const [x,z,dx,dz] of [[98.4,-7,-1,0],[98.4,-19,-1,0],[121,-33.6,0,-1],[104,-33.6,0,-1]]){
 for(const h of [.49,1.41,1.77,2.73,3.04]){
  ray.set(new T.Vector3(x,base+h,z),new T.Vector3(dx,0,dz));
  // The virtual image only shows from the viewing side.
  const [hit]=ray.intersectObjects(band.children.filter(o=>o!==water),false);
  assert(hit&&hit.distance>=.28&&hit.distance<=.39,'missing rear skin or projection in dry passage at '+[x,z,h,hit?.object.name,hit?.distance]);
 }
}
console.log(centres.length,'opal/pool pairs,',count,'aperture and floor rays passed');
