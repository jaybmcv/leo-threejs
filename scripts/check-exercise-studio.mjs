import assert from 'node:assert/strict';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {frame} from '../src/plan/rooms.js';
import {GYM_TREADMILL as belts,treadmillNear} from '../src/v2/activity-layout.js';
import {bandOf} from '../src/walk/collision.js';
import {studioTextiles} from '../src/walk/ship-studio-textiles.js';
import {studioLid,shipPrint} from '../src/walk/ship-print.js';
import {printStudioLining} from '../src/walk/phone-finish.js';
import {mergeWayfindingSigns} from '../src/walk/sign-array.js';
import {studioCases} from '../src/walk/studio-light.js';
import {exerciseSteps,exerciseFinish} from '../src/walk/studio-kit.js';

globalThis.document={createElement:()=>createCanvas(512,128)};
const id='d16-gym-3',studio=frame(id);
const [x,y,z]=studio.origin,deck={deck:16},bands=new Map([[bandOf(y+.25),deck]]);
assert.deepEqual(exerciseFinish([],bands,false),[]);
// One old mat receives a skip rope. The alignment marks and binding
// survive, while the cloth under the tally no longer alternates rows.
{
 const band=new T.Group(),mat=new T.Mesh(new T.BoxGeometry(5.2,.05,3));
 band.add(mat);
 mat.geometry.userData.preparedRanges=[{owner:{room:id},name:'Stretching_mat',start:0,count:12}];
 const stats={};
 studioTextiles({bands:new Map([[15,band]]),canvasFactory:()=>createCanvas(8,8),stats,omit:new Set()});
 assert.equal(stats.exerciseMats,1);
 const g=band.children[1].material.map.image.getContext('2d');
 const pixels=(x,y,n)=>new Set(new Uint32Array(g.getImageData(x,y,1,n).data.buffer));
 assert.equal(pixels(451,95,90).size,1);
 assert.ok(pixels(512,4,44).size>=3,'two binding colours');
 assert.ok(pixels(512,180,125).size>=3,'fan and alignment rings');
}
// No extra draw, atlas layer or ink across the belt controls. Only
// vertices at deck height carry the matching plate coordinates.
function plateProof(pages,phone){
 const group=new T.Group();
 group.userData.band=15;
 for(let i=0;i<2;i++){
  const map=new T.CanvasTexture(createCanvas(phone?256:512,phone?64:128));
  const mesh=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,side:pages[0].side}));
  mesh.name='V2_wayfinding_'+i;
  group.add(mesh);
 }
 const pieces=pages.map(e=>({...e,band:group}));
 const signs=mergeWayfindingSigns([group],{cases:phone?[]:pieces,latePrint:phone});
 assert.equal(signs.root.children.length,1);
 const mesh=signs.root.children[0];
 if(phone){
  const early={uniforms:{},vertexShader:'#include <uv_vertex>',fragmentShader:'#include <colorspace_fragment>'};
  mesh.material[0].onBeforeCompile(early);
  assert.ok(!early.fragmentShader.includes('deckPlates('));
  const it=signs.addPrint(pieces);
  while(!it.next().done)assert.equal(signs.proof.layers,2);
 }
 assert.equal(signs.proof.layers,6);
 assert.equal(mesh.geometry.groups.length,1);
 const tag=mesh.geometry.attributes.signLayer,pos=mesh.geometry.attributes.position;
 let n=0;
 for(let i=0;i<tag.count;i++){
  const fx=tag.getX(i)-Math.floor(tag.getX(i));
  const marked=fx===.75;
  assert.equal(marked,Math.abs(pos.getY(i)-y-.0185)<.005);
  if(marked)n++;
 }
 const shader={uniforms:{},vertexShader:'#include <uv_vertex>',fragmentShader:'#include <map_fragment>\n#include <colorspace_fragment>'};
 mesh.material[0].onBeforeCompile(shader);
 assert.equal(shader.fragmentShader.includes('deckPlates('),n>0);
 assert.ok(n>100);
 for(const a of signs.atlases)a.dispose();
 mesh.geometry.dispose();
 mesh.material[0].dispose();
}
{
 const stock=new T.MeshStandardMaterial({name:'Walk_finish_8|0|0|0',vertexColors:true});
 const neighbour=stock.clone();
 neighbour.name='Walk_finish_9|0|0|0';
 const before=neighbour.customProgramCacheKey();
 const root={children:[{material:[stock]},{material:stock},{material:neighbour}]};
 assert.equal(printStudioLining(root),1);
 assert.equal(neighbour.customProgramCacheKey(),before);
 const test={uniforms:{},fragmentShader:'#include <colorspace_fragment>'};
 stock.onBeforeCompile(test);
 assert.ok(test.fragmentShader.includes('deckPlates(floorColour'));
 assert.ok(test.fragmentShader.includes('23.7'));
 assert.ok(test.fragmentShader.includes(studioLid));
 assert.ok(shipPrint.split('if(role==3.)')[1].includes(studioLid));
 assert.ok(!shipPrint.split('}else if(role==3.)')[0].includes(studioLid));
 stock.dispose();neighbour.dispose();
}
for(const phone of [false,true])for(const turn of [0,Math.PI/2]){
 const yaw=studio.yaw+turn,c=Math.cos(yaw),s=Math.sin(yaw);
 const site={id,y,frame:{...studio,yaw},deck:16};
 assert.deepEqual(exerciseFinish([site],new Map(),phone),[]);
 const task=exerciseSteps([site],bands,phone);
 let piece=task.next(),pauses=0;
 while(!piece.done){pauses++;piece=task.next()}
 assert.ok(pauses>=1,'yield between phone pieces');
 const pages=piece.value;
 assert.equal(pages.length,5);
 assert.equal(new Set(pages.map(e=>e.map)).size,4);
 const plated=pages.find(e=>e.platePrint);
 assert.equal(plated.map,pages[0].map);
 // Check the actual print, in both room orientations. A single white
 // material erases the zone boundary either side of the third belt.
 const {position,uv}=plated.o.geometry.attributes;
 const pts=new Set(),ctx=plated.map.image.getContext('2d');
 for(let i=0;i<position.count;i+=4){
  if(Math.abs(position.getY(i)-y-.015)>.0001)break;
  const local=j=>(position.getX(j)-x)*c-(position.getZ(j)-z)*s;
  const l=local(i),r=local(i+1);
  const m=(l+r)/2;
  assert.ok(l<r);
  for(const edge of [-2.5,2])assert.ok(l>=edge-.0001||r<=edge+.0001);
  const [red,green,blue]=ctx.getImageData(512*uv.getX(i),128*(1-uv.getY(i)),1,1).data;
  assert.ok(red>230&&red<252&&green>204&&green<231);
  if(m>-2.5&&m<2)assert.ok(red-blue>55,'lit sand');
  else assert.ok(red-blue<34&&blue>202,'lit flax');
  pts.add(Math.round(l*100));
 }
 assert.ok(pts.has(-250)&&pts.has(200));
 if(!turn)plateProof(pages,phone);
 let lamps=0,ground=0,coil=0,printedPads=new Set();
 let hems=0,lids=0,faces=0;
 const marked=new Set(),cases=new Set();
 for(const page of pages){
  assert.equal(page.printed,true);
  assert.equal(page.band,deck);
  assert.equal(page.side,phone?T.DoubleSide:T.FrontSide);
  const geo=page.o.geometry,attr=geo.attributes.position,ix=geo.index.array;
  faces+=ix.length/3;
  assert.ok(ix.every(j=>j<attr.count));
  for(let i=0;i<attr.count;i++){
   const dx=attr.getX(i)-x,dz=attr.getZ(i)-z,h=attr.getY(i)-y;
   const local=dx*c-dz*s,v=dz*c+dx*s-belts.z+1;
   const line=v+belts.z-1+15;
   if(h>.023&&h<2.62&&Math.abs(line)<1){
    const j=studioCases.findIndex(u=>Math.abs(local-u)<1.108);
    assert.ok(j>=0,'inside one of the eight original storage units');
    assert.ok(line>=-.55&&line<.619&&h<2.6,'above the sole and no further than the screen lip');
    if(line>.6165&&h>1.78)cases.add(j);
    continue;
   }
   if(h>.066&&h<.14){
    const matZ=v+belts.z-1;
    if(h<.0685){
     assert.ok(phone && (Math.abs(matZ-8)<1.3||Math.abs(matZ-12)<1.3));
     printedPads.add(Math.round((local+17)/10)+4*(matZ>10));
    }else{
     assert.ok(local>3.06&&local<5.92&&Math.abs(matZ-8)<1.21,'rope in the overlap of the woven and bare mat');
     coil++;
    }
    continue;
   }
   if(h>3&&v>4){
    const z=v+belts.z-1;
    assert.ok(Math.abs(local)<=21.57&&[-6,0,6,12].some(t=>Math.abs(t-z)<.201));
    assert.ok(h>3.23&&h<3.32&&page===pages[0]);
    continue;
   }
   if(h>3||h<.026){
    assert.equal(page===plated,h<.026);
    assert(local>-25&&local<25&&v>-5&&v<4,'inside the belt bank');
    if(h>3){lamps++;assert.ok(h<3.33)}else{ground++;assert.ok(h>.01)}
    continue;
   }
   const j=belts.xs.findIndex(b=>Math.abs(local-b)<belts.size[0]/2);
   assert.ok(j>=0,'within an original belt footprint');
   const u=local-belts.xs[j];
   if(page!==pages[0])marked.add(j);
   if(h<1.18||h>1.64)assert.equal(j,2,'another station took the towel or bottle');
   assert.ok(Math.abs(u)<belts.size[0]/2 && Math.abs(v)<.22,'within the end of a treadmill');
   assert.ok(h>.8 && h<1.72,'above the belt and clear of the camera on it');
   if(u<-.26 && h<1)hems++;
   if(u>.45 && h>1.685)lids++;
  }
  if(page!==pages[0]){geo.dispose();continue}
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({side:page.side}));
  const groundMesh=new T.Mesh(plated.o.geometry,mesh.material);
  // An inverted face can pass on the two-sided phone material.
  // Check the luminous face from below and its projection from above.
  function firstFace(u,v,up=false){
   const eye=new T.Vector3(x+c*u+s*v,y+1.85,z-s*u+c*v);
   const ray=new T.Raycaster(eye,new T.Vector3(0,up?1:-1,0),0,2);
   return ray.intersectObjects([mesh,groundMesh])[0]?.point.y-y;
  }
  for(const u of belts.xs){
   const lamp=firstFace(u-2.04,belts.z-.65,true);
   assert.ok(Math.abs(lamp-3.106)<.001,'lens must face down');
   assert.ok(Math.abs(firstFace(u,belts.z+1.61)-.015)<.001,'light must clear the base');
   assert.ok(Math.abs(firstFace(u,belts.z)-.022)<.001,'belt must cast in front of the light');
  }
  for(const u of studioCases){
   const w=-14,a=new T.Vector3(x+c*u+s*w,y+2,z-s*u+c*w);
   const view=new T.Raycaster(a,new T.Vector3(-s,0,-c),0,1);
   const cover=view.intersectObject(mesh)[0]?.distance;
   assert.ok(cover>.38 && cover<.39,'rim covers the old status strokes at 604 mm');
  }
  for(const z of [-6,0,6,12]){
   for(const u of [-19,4,11,20]){
    assert.ok(Math.abs(firstFace(u,z,true)-3.237)<.001,'opal faces down over an original strip');
   }
  }
  // Both grips protrude above their own contact shadows, on both pads.
  for(const [u,v] of [[3.915,8.34],[4.637,8.483]])assert.ok(firstFace(u,v)>.12,'missing wrap');
  assert.ok(Math.abs(firstFace(4.886,8.434)-.075)<.001,'slip edge');
  // Look below the shorter tail from behind, then back at the raised lid.
  for(const [u,h] of [[-.485,1.032],[.543,1.692]])for(const dir of [-1,1]){
   const a=belts.xs[2]+u,b=belts.z-1+.65*dir;
   const eye=new T.Vector3(x+c*a+s*b,y+h,z-s*a+c*b);
   const cast=new T.Raycaster(eye,new T.Vector3(-s*dir,0,-c*dir),0,1.3);
   assert.ok(cast.intersectObject(mesh).length,'both faces at '+h);
  }
  mesh.material.dispose();
  geo.dispose();
 }
 assert.ok(coil>450);
 assert.equal(printedPads.size,phone?8:0);
 assert.ok(lamps>100 && ground>40);
 assert.ok(hems>=12 && lids>=4 && faces<(phone?6110:5060));
 assert.equal(cases.size,8);
 assert.deepEqual([...marked].sort(),[0,1,2,3,4,5],'pace plates and numbers');
 const centre=[x+belts.xs[2]*c+belts.z*s,y+.15,z+belts.z*c-belts.xs[2]*s];
 const front=[-s,0,-c];
 const mill={centre,top:y+.26,width:belts.size[0],length:belts.size[2],front};
 assert.ok(treadmillNear([centre[0]+2*s,y,centre[2]+2*c],mill));
}
console.log('Deck 16, both finishes: belt 03 keeps its open bottle, and the light and deck faces agree in either orientation.');
