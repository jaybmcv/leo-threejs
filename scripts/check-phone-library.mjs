import assert from 'node:assert/strict';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {phoneLibrarySteps} from '../src/walk/phone-library.js';
import {frame} from '../src/plan/rooms.js';
import {bandOf,BODY,Colliders} from '../src/walk/collision.js';
import {readingLampStops} from '../src/walk/library-watch.js';
import {inkScale,rgb} from '../src/album.js';
import {printStudioLining} from '../src/walk/phone-finish.js';
import {boardPrint,readingLid,shipPrint,studioLid} from '../src/walk/ship-print.js';
import {beamGLSL,deskRug,fittings} from '../src/walk/light-sources.js';

// G6 keeps the ash boards and exercise-room lining in the same draw.
// Neither a second occurrence of that stock nor a neighbouring map
// should get a separate version of the shader.
const stock=new T.MeshStandardMaterial({name:'Walk_finish_8|0|0|0',vertexColors:true});
const other=[stock.clone(),stock.clone(),stock.clone()];
other[0].name='Walk_finish_9|0|0|0';
other[1].map=new T.Texture();
other[2].vertexColors=false;
const before=other.map(m=>m.customProgramCacheKey());
const merge={children:[{material:[stock,...other]},{material:stock}]};
const hook=shader=>{shader.uniforms.earlier={value:1}};
stock.onBeforeCompile=hook;
assert.equal(printStudioLining(merge),1);
assert.deepEqual(other.map(m=>m.customProgramCacheKey()),before);
const s={uniforms:{},fragmentShader:'#include <colorspace_fragment>'};
stock.onBeforeCompile(s);
assert.equal(s.uniforms.earlier.value,1);
assert.equal(s.uniforms.inkScale,inkScale);
const shader=s.fragmentShader;
for(const once of [boardPrint,deskRug,beamGLSL,readingLid,studioLid,'#include <colorspace_fragment>'])
 assert.equal(shader.split(once).length,2,once.slice(0,56));
assert.ok(shader.includes(`gl_FragColor.rgb=boardPrint(p.xz,pen,${rgb('ash')});`));
assert.equal(shader.match(/97,124,119/g)?.length,2);
assert.ok(shader.includes('abs(p.y-20.303)<.004'));
assert.equal(shader.match(/183,192,181/g)?.length,2);
assert.equal(shipPrint.split(readingLid).length,2);
assert.ok(shader.includes('abs(p.y-lidHeight)<.001'));
assert.equal(fittings.reader.centres.length,8);
assert.equal(new Set(fittings.reader.centres.map(pair=>pair.join())).size,8);
for(const [x,z] of fittings.reader.centres){
 assert.ok(Math.abs(x+45)+3.08<26);
 assert.ok(z+2.13< -27.4&&z-2.13> -70.78);
}
other[1].map.dispose();
for(const m of [stock,...other])m.dispose();

// The first light seen from below belongs to the desk in question.
// Express the probes in ship space for a displaced and turned room.
globalThis.document={createElement:()=>createCanvas(512,128)};
const id='d16-library-2',plan=frame(id),y=plan.origin[1];
function print(site,bands,solids,framing){
 const run=phoneLibrarySteps([site],bands,solids,framing);
 let step=run.next(),pauses=0;
 while(!step.done){pauses++;step=run.next()}
 return [step.value,pauses];
}
const band={deck:16},bands=new Map([[bandOf(y+.25),band]]);
assert.deepEqual(print({id,y},new Map()),[[],0]);
assert.deepEqual(print({id:'another room',y},bands),[[],0]);
// The same 32 sitting positions are clear. The overhead glass catches
// only a standing body climbing onto the narrow strip below the lamp.
const colliders=new Colliders(),ground=new Colliders();
colliders.v2Ground=ground;
const stop=readingLampStops(colliders);
assert.equal(stop,ground.groups[0]);
assert.equal(stop.items.length,8);
function reaches(c,x,h,z){
 const r=BODY.radius;
 return c.overlaps(new T.Line3(new T.Vector3(x,h+r,z),new T.Vector3(x,h+BODY.height-r,z)),r);
}
for(const [x,z] of fittings.reader.centres){
 for(const side of [-1,1]){
  assert.ok(reaches(colliders,x+side*1.19,y+.84,z),'glass at the end of a desk');
  assert.ok(!reaches(colliders,x+side*1.61,y+.84,z),'do not fill the end gap');
  for(const row of [-1,1]){
   assert.ok(!reaches(colliders,x+side,y+.54,z+row*1.25),'leave the seat clear');
   assert.ok(!reaches(colliders,x+side,y+.84,z+row*.68),'leave the desk edge clear');
  }
 }
 assert.ok(!reaches(colliders,x,y,z),'walk below the light');
 assert.ok(!reaches(colliders,x,y+.55,z),'keep the last 2 cm clear');
 assert.ok(reaches(colliders,x,y+.59,z),'catch a rise into the light');
}
for(const turn of [0,Math.PI*.5]){
 const basis={...plan,yaw:turn,origin:[plan.origin[0]+15*turn,y,plan.origin[2]-turn]};
 const compact=new Colliders(),sight=[];
 const [pages,pauses]=print({id,y,frame:basis},bands,compact,{row:boxes=>sight.push(boxes)});
 assert.equal(sight.length,0,'no camera change before the returns are visible');
 assert.equal(compact.groups.length,0,'no phantom stop before the page is visible');
 pages[0].onPrint();
 assert.equal(compact.groups.length,1);
 assert.equal(compact.groups[0].items.length,8);
 assert.ok(pauses>=8+10);
 assert.equal(pages.length,6);
 assert.equal(sight.length,1);
 assert.equal(sight[0].length,20);
 const ink=pages[0];
 assert.equal(ink.band,band);
 assert.equal(ink.side,T.DoubleSide);
 assert.ok(ink.printed&&!ink.doors.length);
 const g=ink.o.geometry;
 g.computeBoundingBox();
 const toRoom=new T.Matrix4().makeRotationY(-turn).multiply(
  new T.Matrix4().makeTranslation(...basis.origin.map(a=>-a)));
 const local=g.getAttribute('position');
 const where=i=>new T.Vector3().fromBufferAttribute(local,i).applyMatrix4(toRoom);
 const opals=new T.Box3();
 let lights=0;
 for(const i of g.index.array){
  const point=where(i);
  if(point.z>0){lights++;opals.expandByPoint(point)}
 }
 assert.ok(lights/3<=1400);
 assert.ok(opals.min.y>2.56);
 assert.ok((g.index.count-lights)/3<=3100,'ten cases share the existing print');
 assert.ok(g.boundingBox.min.y>y&&g.boundingBox.min.y<y+.02);
 assert.ok(g.boundingBox.max.y<y+3.32);
 const part=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));
 const ray=(x,z)=>{
  const a=x-plan.origin[0],b=z-plan.origin[2];
  return new T.Raycaster(new T.Vector3(
   basis.origin[0]+Math.cos(turn)*a+Math.sin(turn)*b,y+1.48,
   basis.origin[2]-Math.sin(turn)*a+Math.cos(turn)*b),
   new T.Vector3(0,1,0),.01,2).intersectObject(part);
 };
 for(const [x,z] of fittings.reader.centres){
  for(const dx of [-.97,0,.97]){
   const hits=ray(x+dx,z);
   assert.ok(hits.length,'opal above each desk');
   const point=hits[0].point;
   assert.ok(reaches(compact,point.x,y+.84,point.z),'same centre and turn for the stop');
   assert.ok(Math.abs(hits[0].point.y-y-fittings.reader.bar+.09)<.006,'diffuser height');
  }
  assert.equal(ray(x+1.5,z).length,0,'lamp stops before the end of the table');
 }
 // Each end carries an existing plaque. The backing must land
 // between the banks of books, not on the projecting inventory tags.
 const toShip=toRoom.clone().invert(),texts=[];
 for(let i=1;i<pages.length;i++){
  const title=pages[i];
  assert.equal(title.band,band);
  assert.equal(title.side,T.DoubleSide);
  assert.ok(title.printed&&!title.doors.length);
  const h=title.o.geometry;
  assert.equal(h.index.count/3,8,'two facing pairs of titles');
  texts.push(new T.Mesh(h,part.material));
 }
 const look=(x,v,z,direction)=>{
  const origin=new T.Vector3(x,v,z).applyMatrix4(toShip);
  const dir=new T.Vector3(0,0,direction).transformDirection(toShip);
  return new T.Raycaster(origin,dir,0,1.7);
 };
 for(let n=0;n<10;n++){
  const x=n%5*9-18,z=n<5?-7:-12;
  for(const s of [-1,1]){
   const a=look(x,2.78,z+1.35*s,-s).intersectObjects(texts)[0];
   assert.ok(a&&a.object===texts[Math.floor(n/2)],'same sequence from either side');
   assert.ok(Math.abs(a.uv.y-(n%2?.25:.75))<.03);
   assert.ok(sight[0][2*n+1].containsPoint(a.point),'camera respects the cornice');
   const b=look(x+.6,1.453,z+.76*s,-s).intersectObject(part)[0];
   assert.ok(b&&Math.abs(b.distance-.722)<.001,'binding gap');
   assert.ok(sight[0][2*n].containsPoint(b.point),'camera keeps out of the opening');
  }
 }
 for(const t of texts)t.geometry.dispose();
 part.material.dispose();g.dispose();
}
console.log('Phone library: eight desk lamps, ten double-faced headings, wool, boards, cuts and overhead hinges.');
