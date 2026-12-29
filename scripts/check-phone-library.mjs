import assert from 'node:assert/strict';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {librarySeatMaterial,phoneLibrarySteps} from '../src/walk/phone-library.js';
import {frame} from '../src/plan/rooms.js';
import {bandOf,BODY,Colliders} from '../src/walk/collision.js';
import {readingFields} from '../src/walk/library-blotter.js';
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

// Each page is cut once into four stocks rather than receiving a
// floating image of the beam over a different cast from each book.
for(const compact of [false,true]){
 const pieces=readingFields('felt','lit','shadow','lee',compact);
 let area=0;
 const dyes=new Set();
 for(const [row,tint] of pieces){
  dyes.add(tint);
  let a=0;
  for(let i=0;i<row.length;i++){
   const [x,z]=row[i],[u,v]=row[(i+1)%row.length];
   assert.ok(Math.abs(x)<1.57551&&Math.abs(z)<.64951,'contact stays on the blotter');
   a+=.5*(x*v-z*u);
  }
  assert.ok(a>=-1e-10);
  area+=a;
 }
 assert.equal(dyes.size,4);
 assert.ok(Math.abs(area-3.151*1.299)<1e-8,'one receiver');
}

// The first light seen from below belongs to the desk in question.
// Express the probes in ship space for a displaced and turned room.
globalThis.document={createElement:()=>createCanvas(512,128)};
const id='d16-library-2',plan=frame(id),y=plan.origin[1];
function print(site,bands,solids,framing,merged){
 const run=phoneLibrarySteps([site],bands,solids,framing,merged);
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
let nativeIndex;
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
 assert.equal(pages.length,10,'stock, five heading sheets and four strips of three cards');
 assert.equal(sight.length,1);
 assert.equal(sight[0].length,20);
 const ink=pages[0];
 assert.equal(ink.band,band);
 assert.equal(ink.side,T.DoubleSide);
 assert.ok(ink.printed&&!ink.doors.length);
 const g=ink.o.geometry;
 nativeIndex=g.index.count;
 g.computeBoundingBox();
 const toRoom=new T.Matrix4().makeRotationY(-turn).multiply(
  new T.Matrix4().makeTranslation(...basis.origin.map(a=>-a)));
 const local=g.getAttribute('position');
 const where=i=>new T.Vector3().fromBufferAttribute(local,i).applyMatrix4(toRoom);
 const opals=new T.Box3();
 let lights=0,desks=0;
 for(const i of g.index.array){
  const point=where(i);
  if(point.z>0){
   if(point.y<1.4)desks++;
   else{lights++;opals.expandByPoint(point)}
  }
 }
 assert.ok(lights/3<=1400);
 assert.ok(opals.min.y>2.56);
 assert.ok(desks/3<=8*1380,'three lamps and one receiver per desk');
 assert.ok((g.index.count-lights-desks)/3<=3100,'ten cases share the existing print');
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
 const surface=(x,z)=>new T.Raycaster(
  new T.Vector3(x-plan.origin[0],1.435,z-plan.origin[2]).applyMatrix4(toRoom.clone().invert()),
  new T.Vector3(0,-1,0),.01,1.5).intersectObject(part);
 for(const [a,b] of fittings.reader.centres){
  for(const dx of [-1.69,-1.48,-.75,-.02,.62,1.24,1.69]){
   const hit=surface(a+dx,b-.312);
   assert.ok(hit.length);
   assert.ok(Math.abs(hit[0].point.y-y-fittings.reader.top)<.00001,'writing level');
  }
  for(const s of [-1,1]){
   const page=surface(a+.55+s*.128,b-.15);
   assert.ok(page.length&&Math.abs(page[0].point.y-y-.882)<.0001);
   assert.ok(page[0].face.normal.clone().transformDirection(toRoom).x*s>.049);
   assert.ok(page[0].uv.x>(s<0?.31:.56)&&page[0].uv.x<(s<0?.51:.74));
  }
  const cover=surface(a-.95,b+.15)[0];
  assert.ok(cover&&Math.abs(cover.point.y-y-.992)<.0001);
  assert.ok(cover.uv.x>.75);
  for(const dx of fittings.reader.lamps){
   const crown=surface(a+dx,b);
   assert.ok(Math.abs(crown[0].point.y-y-1.273)<.00001,'rolled shade over its pool');
   const beneath=new T.Raycaster(new T.Vector3(a+dx+.093-plan.origin[0],.977,b+.061-plan.origin[2])
    .applyMatrix4(toRoom.clone().invert()),new T.Vector3(0,1,0),0,.41).intersectObject(part);
   assert.ok(beneath.length&&Math.abs(beneath[0].point.y-y-fittings.reader.height)<.00001,'lamp source');
  }
  for(const side of [-1,1])assert.equal(surface(a+1.74*side,b).length,0,'no lip in the aisle');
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
  if(i<=5)assert.equal(h.index.count/3,8,'two facing pairs of titles');
  texts.push(new T.Mesh(h,part.material));
 }
 assert.equal(texts.slice(5).reduce((a,m)=>a+m.geometry.index.count/3,0),160,'40 sleeves and 40 tickets');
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
   // Read from both aisles, never through the back paper. The two
   // holders fit in the shelf mouth between post and centre plaque.
   const ends=texts.slice(5);
   const along=(elevation,offset)=>new T.Raycaster(
    new T.Vector3(x+3*s,elevation,z+offset).applyMatrix4(toShip),
    new T.Vector3(-s,0,0).transformDirection(toShip),0,1.15);
   assert.equal(along(1.41,0).intersectObjects(ends).length,0,'plaque stays uncovered');
   for(const bank of [-1,1]){
    const subject=s===bank,level=subject?1:(n+(bank<0?1:0))%3;
    const item=subject?n:bank<0?10:11;
    const h=.352+level*.88+(subject?.397:.339)*.5;
    const z0=bank*.379;
    const [card,fold]=along(h,z0+.017).intersectObjects(ends);
    assert.ok(card&&fold&&card.object===ends[Math.floor(item/3)]);
    assert.equal(Math.floor(card.uv.x*3),item%3);
    assert.ok(Math.abs(card.uv.y-(1-56/128))<.001);
    const right=along(h,z0-s*.062).intersectObjects(ends)[0];
    assert.ok(right.uv.x>card.uv.x,'type runs left to right');
    assert.ok(card.distance<fold.distance&&Math.abs(fold.uv.y-.0625)<.001,'paper before cloth');
    const metal=along(h,z0).intersectObject(part)[0];
    assert.ok(metal.distance>fold.distance&&metal.distance<.651);
    // FurnitureClearance expands each span by 120 mm. This
    // projection takes less than 40, leaving 80 mm for the lens.
    assert.ok(sight[0][2*n].distanceToPoint(card.point)<.04);
   }
  }
 }
 for(const t of texts)t.geometry.dispose();
 part.material.dispose();g.dispose();
}

// An archive lacking either complete bank must keep its native seats.
// Track the new caps independently from the lamp and stack budgets.
const name='Walk_finish_10|0|0|0';
const fabric=new T.MeshStandardMaterial({name,vertexColors:true});
const row=new T.Group(),src=new T.Mesh(new T.BufferGeometry(),fabric);
const copy=new T.Mesh(new T.BufferGeometry(),[fabric]);
copy.name='V2_low_deck_merged_'+name;copy.userData.sources=[src.uuid];
src.userData.bandMerged=true;row.add(src);
const run=src.geometry.userData.preparedRanges=[];
const patchOwner=id+'|source';
for(let i=0;i<32;i++){
 run.push({patchOwner,name:'Seat'});
 run.push({patchOwner,name:'Back'});
}
const merged={children:[copy]},lens=[];
assert.equal(librarySeatMaterial(row,merged),fabric);
run[0].patchOwner='another room|source';
assert.equal(librarySeatMaterial(row,merged),null);
run[0].patchOwner=patchOwner;
copy.userData.sources=[];
assert.equal(librarySeatMaterial(row,merged),null);
copy.userData.sources=[src.uuid];
const baseKey=fabric.customProgramCacheKey();
const [printRun]=print({id,y,frame:plan},new Map([[bandOf(y+.25),row]]),new Colliders(),
 {row:boxes=>lens.push(boxes)},merged);
assert.equal(fabric.customProgramCacheKey(),baseKey,'native until ready');
printRun[0].onPrint();
assert.notEqual(fabric.customProgramCacheKey(),baseKey);
assert.equal(lens[1].length,32);
const cut={vertexShader:'#include <project_vertex>'};
fabric.onBeforeCompile(cut);
assert.equal(cut.vertexShader.split('#include <project_vertex>').length,2);
assert.ok(cut.vertexShader.includes('vec3(91,116,99)'));
assert.ok(cut.vertexShader.includes('vec3(34,59,47)'));
const seatPart=new T.Mesh(printRun[0].o.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
let chairCount=0;
for(const [a,b] of fittings.reader.centres)for(const u of [-1,1])for(const s of [-1,1]){
 const x=a+u,z=b+1.25*s;
 const hit=(h,dx=0)=>new T.Raycaster(new T.Vector3(x+dx,y+h,z),
  new T.Vector3(0,0,s),.01,.52).intersectObject(seatPart);
 const pad=new T.Raycaster(new T.Vector3(x,y+.955,z),new T.Vector3(0,-1,0),0,.64).intersectObject(seatPart);
 assert.ok(pad.length&&Math.abs(pad[0].point.y-y-.54)<.00001);
 for(const h of [.58,.72,.87])for(const dx of [-.09,0,.09])assert.equal(hit(h,dx).length,0,'clear arch');
 const back=hit(1);
 assert.ok(back.length);
 assert.ok(lens[1][chairCount++].containsPoint(back[0].point),'camera spans the back');
}
assert.equal(chairCount,32);
assert.ok((seatPart.geometry.index.count-nativeIndex)/3<=32*342);
for(const page of printRun)page.o.geometry.dispose();
seatPart.material.dispose();src.geometry.dispose();copy.geometry.dispose();fabric.dispose();
console.log('Phone library: sixteen illustrated pages, eight writing tables, 32 open backs, eight desk lamps, ten double-faced headings, 40 tickets, wool, boards, cuts and overhead hinges.');
