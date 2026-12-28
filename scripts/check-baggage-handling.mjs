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
 assert.equal(pages.length,2,'Enamel and the ticket');
 const [page]=pages,{geometry}=page.o,ix=geometry.index.array;
 assert(page.printed&&page.band===band);
 assert.equal(page.side,compact?DoubleSide:FrontSide);
 const p=geometry.attributes.position;
 for(const n of geometry.attributes.uv.array)assert(n>=0&&n<=1);
 const bits=[],folded=pages[1].o.geometry;
 const bags=[[.489,-1.66,.4,.34],[-.461,-.992,.33,.402],[.326,-.535,.38,.29],
  [-.189,.556,.38,.29],[.378,1.604,.39,.34]];
 for(const positions of [p,folded.attributes.position]){
  const first=positions!==p;
  for(let i=0;i<positions.count;i++){
   const u=positions.getX(i)-origin[0],v=positions.getZ(i)-10.7,h=positions.getY(i)-y;
   const x=Math.abs(u),z=Math.abs(v);
   if(first||x<=.89&&z<2.05&&h>.8115){
    assert(bags.some(([a,b,w,d])=>Math.abs(u-a)<w&&Math.abs(v-b)<d),
     'Bag or contact within envelope at '+[u,v,h]);
    assert(h>.8115&&h<1.224);
    if(!compact)assert(h<.813||h>1.07&&Math.abs(u-.489)<.19&&Math.abs(v+1.81)<.2,
     'Only add paper and contacts to a loaded conveyor');
    if(!first)bits.push(i);
    continue;
   }
   assert(x<1.27&&z<2.52&&h<.88&&h>.024,'Inside original frame and bearing allowance');
   if(!compact)assert(z>2.34&&h>.63,'Keep fitted plates, belt, vents and lamps');
  }
 }
 const mid=compact ? .99:.984;
 const id=new Mesh(folded);
 const fromAbove=new Raycaster(at(.489,1.36,-1.82),new Vector3(0,-1,0));
 const t=fromAbove.intersectObject(id)[0];
 assert(t&&Math.abs(t.distance-(1.36-mid-.172))<.001,'The number lies on the paper');
 assert.equal(folded.index.count,6);
 id.material.dispose();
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
  test(-.916,1.1,i*.172,[0,-1,0],.289);
  test(1.04,1.1,i*.172,[0,-1,0],.286);
 }
 for(const [i,[a,b]] of bags.entries()){
  if(compact){
   const hard=i===0||i===1||i===4,handle=hard?1.221:1.214;
   test(a,1.4,b,[0,-1,0],1.4-(i===0?1.22:handle));
  }else test(a,1.4,b,[0,-1,0],.588);
 }
 if(compact){
  test(.489,mid-.021,-2.12,[0,0,1],.17);
  test(-.94,.962,-.992,[1,0,0],.189);
  test(.378,.962,1.02,[0,0,1],.294);
  test(.326,.976,-.896,[0,0,1],.156);
 }
 // Count the belt and its return independently of the five bags.
 const selected=new Set(bits);
 let belt=0;
 for(let j=0;j<ix.length;j+=3){
  if(!selected.has(ix[j])&&!selected.has(ix[j+1])&&!selected.has(ix[j+2]))belt++;
 }
 assert(belt>=(compact?504:128)&&belt<(compact?540:140));
 mesh.material.dispose();
 assert(ix.length/3-belt<(compact?864:78));
 // Trolley body, axle, load and card all use the same measured
 // stop. Missing or substituted carts leave no floating stubs.
 const packageSizes=[];
 for(const xs of [[2],[-2],[-2,2]]){
  const base=fixtures();
  for(const x of xs)base.boxes.push(new Box3().setFromCenterAndSize(
   at(x,.4,-2.1),new Vector3(1.1,.75,1.6)));
  const supplied=build([room],bands,base);
  const cart=supplied[0].o.geometry;
  assert.equal(supplied.length,2);
  assert.equal(supplied[1].o.geometry.index.count,6+xs.length*(compact?12:0));
  packageSizes.push((cart.index.count-ix.length)/3);
  for(let j=0;j<supplied.length;j++){
   const pt=supplied[j].o.geometry.attributes.position;
   for(let i=pages[j].o.geometry.attributes.position.count;i<pt.count;i++){
    const x=pt.getX(i)-origin[0],h=pt.getY(i)-y,b=pt.getZ(i)-8.6;
    assert(xs.some(a=>Math.abs(x-a)<(compact ? .587:.41))&&Math.abs(b)<.83&&h>.007&&h<(compact ? .797:1.05),
     'Trolley finish outside its stop '+[x,h,b]);
    if(!compact)assert(h>.81&&h<1.05&&b>.68&&b<.695);
   }
  }
  for(const x of xs){
   const m=new Mesh(cart);
   const probe=compact?
    new Raycaster(at(x-x*.03,1.214,-2.25),new Vector3(0,-1,0)):
    new Raycaster(at(x-x*.123,.891,-2),new Vector3(0,0,1));
   const hit=probe.intersectObject(m)[0];
   assert(hit&&(compact?Math.abs(hit.point.y-y-.793)<.004:
    Math.abs(hit.point.z-9.288)<.01),'Tally at the handle or on the lid');
   m.material.dispose();
  }
 }
 assert(packageSizes[0]+packageSizes[1]===packageSizes[2]);
 assert(packageSizes[2]<(compact?1060:50)&&packageSizes[2]>(compact?620:29),JSON.stringify(packageSizes));
 const wrong=fixtures();
 wrong.boxes.push(new Box3().setFromCenterAndSize(at(-2,.4,-2.1),new Vector3(1,.75,1.6)));
 assert.equal(build([room],bands,wrong)[0].o.geometry.index.count,ix.length);
 console.log('Cart faces',packageSizes);
 console.log('Handling line',compact?'compact':'desktop',ix.length/3,'faces');
}
