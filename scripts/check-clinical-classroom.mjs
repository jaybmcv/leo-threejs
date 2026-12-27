import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import * as T from 'three';
import {bandOf,BODY} from '../src/walk/collision.js';
import {phoneClassroomSteps} from '../src/walk/clinical-classroom.js';
import {EAR_CLASSROOM,workrooms} from '../src/walk/ship-workroom-plan.js';
import {panorama} from '../src/walk/ship-workroom-panels.js';

globalThis.Path2D=Path2D;
globalThis.document={createElement:()=>createCanvas(8,8)};
const room={id:EAR_CLASSROOM,deck:5,y:-23.7,height:3.5,frame:{origin:[98,-23.7,-49.5],yaw:0},
 polygon:[[89.1,-55.9],[106.9,-55.9],[106.9,-43.1],[89.1,-43.1]]};
const band={},bands=new Map([[bandOf(room.y+.25),band]]);
function collect(rooms,levels=bands){
 const steps=phoneClassroomSteps(rooms,levels);
 let a=steps.next();
 while(!a.done)a=steps.next();
 return a.value;
}
assert.deepEqual(collect([]),[]);
assert.deepEqual(collect([room],new Map()),[]);
const pieces=collect([room]);
for(const p of pieces){
 assert.equal(p.band,band);assert.equal(p.side,T.DoubleSide);assert.ok(p.printed);
 assert.deepEqual(p.doors,[]);
 const g=p.o.geometry;
 g.computeBoundingBox();
 assert.ok(g.boundingBox.min.toArray().every(Number.isFinite)&&g.boundingBox.max.toArray().every(Number.isFinite));
 assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
}

// The mount has a different depth to the desktop's. No light leaks
// around the art and no cut through the rim at the wall stop.
const [frame,...tiles]=pieces.slice(0,7).map(e=>e.o.geometry.boundingBox);
assert.equal(tiles.length,6);
const pitch=4*Math.PI/180;
const near=.2*(Math.cos(pitch)+Math.sin(pitch)*Math.tan(Math.PI*35/180));
assert.ok(55.9+frame.max.z<BODY.radius+.05-.12-near-.001);
assert.ok(Math.abs(frame.min.x-96.485)<.0001&&Math.abs(frame.max.x-100.965)<.0001);
const proof=createCanvas(768,240);
panorama(proof.getContext('2d'),workrooms.get(room.id),768,240);
for(let i=0;i<6;i++){
 const e=pieces[1+i],box=tiles[i],c=i%2,r=Math.floor(i/2);
 const onSheet=e.map.image.getContext('2d');
 assert.ok(Math.abs(box.max.z+55.843)<.0001);
 if(c)assert.equal(box.min.x,tiles[i-1].max.x);
 if(r)assert.equal(box.max.y,tiles[i-2].min.y);
 // Reconstruct the page centre from the vertices actually uploaded.
 const uv=e.o.geometry.attributes.uv;
 const x=Math.round(256*(uv.getX(0)+uv.getX(2))),y=Math.round(128-64*(uv.getY(0)+uv.getY(2)));
 const sample=onSheet.getImageData(x,y,1,1).data;
 const ref=proof.getContext('2d').getImageData(2+(c+.5)*382,2+(r+.5)*236/3,1,1).data;
 assert.ok(sample[3]===255&&sample.every((v,j)=>Math.abs(v-ref[j])<9),'forest crop '+i);
}
console.log('PASS: Clinical skills 3, phone wall stop, original forest orientation, colour and six continuous samples.');
