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
const {y,lens,spread,centres}=exhibition,base=room.y,c=new T.Color(),floorTone=new T.Color(paint.warmPool).toArray();
let count=0;
for(const [x,z] of centres){
 // Trace the face from below, then test the floor on either side of the rim.
 const centre=new T.Vector3(x,base+y,z);
 const floor=centre.clone().addScaledVector(up,-y/up.y);
 const right=new T.Vector3(1,0,0).cross(up).normalize(),along=up.clone().cross(right);
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16,b=Math.sin(a),d=Math.cos(a);
  for(const r of [0,.5,.955]){
   const sample=centre.clone().addScaledVector(right,lens*b*r).addScaledVector(along,lens*d*r);
   ray.set(sample.clone().addScaledVector(up,-1),up);
   const [hit]=ray.intersectObjects(band.children,false);
   assert.equal(hit?.object.name,lamp.name,[x,z,i,r,hit?.object.name].join(' '));
   // A sloped lip on the edge of the diffuser, with a flat centre.
   const h=Math.max(0,(r-.82)/.18)*.092;
   assert(hit.point.distanceTo(sample.addScaledVector(up,h))<(h?.002:.00005));
   count++;
  }
  // A clear lens still needs its retaining ring. It must be concentric
  // with the glass, including on a deck well below the scene origin.
  const rim=centre.clone().addScaledVector(right,.512*b).addScaledVector(along,.512*d);
  ray.set(rim.clone().addScaledVector(up,-1),up);
  const [bezel]=ray.intersectObjects(band.children,false);
  assert.equal(bezel?.object.name,mods.name);
  assert(bezel.point.distanceTo(rim.addScaledVector(up,.092))<.00005,'missing opal rim at '+[x,z,i]);count++;
  for(const s of [0,.52,.984,1.017]){
   ray.set(new T.Vector3(floor.x+spread*b*s,base+.095,floor.z+spread*d*s),new T.Vector3(0,-1,0));
   const [h]=ray.intersectObjects(band.children,false);
   const ok=h?.object===mods&&c.fromBufferAttribute(mods.geometry.attributes.color,h.face.a)
    .toArray().every((k,id)=>Math.abs(k-floorTone[id])<.0001);
   assert.equal(ok,s<1,[x,z,i,s,h?.object.name,h?.point?.y-base].join(' '));count++;
  }
 }
}
console.log(centres.length,'opal/pool pairs,',count,'aperture and floor rays passed');
