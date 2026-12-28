import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {Box3,DoubleSide,FrontSide,Mesh,Raycaster,Vector3} from 'three';
import {bandOf} from '../src/walk/collision.js';
import {handling,handlingSteps} from '../src/walk/baggage-handling.js';

globalThis.document={createElement:()=>createCanvas(8,8)};
const origin=[39.2,-35.7,10.15],y=origin[1];
const office={id:'d02-new-5',deck:2,kind:'new',y,frame:{origin,yaw:0},
 door:{center:[39.2,y,4]}};
const band={},bands=new Map([[bandOf(y+.25),band]]);
const at=(x,h,z)=>new Vector3(origin[0]+x,y+h,10.7+z);

// Box dimensions of the supplied P4 stops. Include a deck below
// the conveyor so a missing lid can't be mistaken for a worktop.
function fixtures(w=2.5,h=.75,d=5){
 const boxes=[new Box3(at(-12,-.12,-6),at(10,.006,6))];
 if(w)boxes.push(new Box3().setFromCenterAndSize(at(0,.4,0),new Vector3(w,h,d)));
 return {boxes,raycast(ray,far){
  let nearest=null;
  for(const b of boxes){
   const p=ray.intersectBox(b,new Vector3());
   if(!p)continue;
   const distance=p.distanceTo(ray.origin);
   if(distance<=far&&(!nearest||distance<nearest.distance))nearest={distance,normal:ray.direction.clone().negate()};
  }
  return nearest;
 }};
}
function mobile(rooms,layers,colliders){
 const job=handlingSteps(rooms,layers,colliders,true);
 for(let next=job.next();;next=job.next())if(next.done)return next.value;
}
for(const build of [mobile,handling]){
 const compact=build===mobile;
 const room=compact?office:{...office,door:{center:[39.2,y,5.1]}};
 for(const props of [[[],bands,fixtures()],[[room],new Map(),fixtures()],
  ...[[0],[2.32],[2.5,.68],[2.5,.75,4.93],[2.54]].map(v=>[[room],bands,fixtures(...v)])]){
  assert.deepEqual(build(...props),[],'Leave other equipment alone');
 }
 const pages=build([room],bands,fixtures());
 assert.equal(pages.length,1,'Use one sign sheet');
 const [page]=pages,{geometry}=page.o,ix=geometry.index.array;
 assert(page.printed&&page.band===band);
 assert.equal(page.side,compact?DoubleSide:FrontSide);
 const p=geometry.attributes.position;
 for(const n of geometry.attributes.uv.array)assert(n>=0&&n<=1);
 for(let i=0;i<p.count;i++){
  const x=Math.abs(p.getX(i)-origin[0]),z=Math.abs(p.getZ(i)-10.7),h=p.getY(i)-y;
  assert(x<1.27&&z<2.52&&h<.88&&h>.024,'Inside original frame and bearing allowance');
  if(!compact)assert(z>2.34&&h>.63,'Keep fitted plates, belt, vents and lamps');
 }
 const mesh=new Mesh(geometry);
 const test=(x,h,z,dir,distance)=>{
  const hit=new Raycaster(at(x,h,z),new Vector3(...dir)).intersectObject(mesh)[0];
  assert(hit&&Math.abs(hit.distance-distance)<.001,'Surface at '+[x,h,z,distance]);
 };
 for(const end of [-1,1]){
  test(0,1,2.439*end,[0,-1,0],.176);
  for(const side of [-1,1])test(1.09*side,.731,2.7*end,[0,0,-end],.182);
  if(compact){
   test(0,.38,2.7*end,[0,0,-end],.19);
   test(1.18*end,1,0,[0,-1,0],.131);
  }
 }
 if(compact)for(let i=-13;i<=13;i++){
  test(-.312,1.1,i*.172,[0,-1,0],.289);
  test(1.04,1.1,i*.172,[0,-1,0],.286);
 }
 mesh.material.dispose();
 assert(ix.length/3<(compact?540:140));
 console.log('Handling line',compact?'compact':'desktop',ix.length/3,'faces');
}
