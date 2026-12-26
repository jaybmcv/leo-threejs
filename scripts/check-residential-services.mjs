// Hardware prints share one set of maps and stay behind the existing
// collision face. The phone layout has no fitted cabinet to stop at.
import * as T from 'three';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {serviceEnamel,serviceSteps} from '../src/walk/residential-services.js';
import {bandOf} from '../src/walk/collision.js';

globalThis.document={createElement:()=>createCanvas(8,8)};
const rooms=[],bands=new Map(),items=[];
for(let i=0;i<10;i++){
 const y=-19.7+i*4,band=bandOf(y+.25),x=-149,z=9.58;
 bands.set(band,{userData:{band}});
 rooms.push({id:'neighborhood-'+(i+1)+'-parcels',y,
  frame:{origin:[x+4,y,6],yaw:0},door:{outward:[1,0]},
  polygon:[[x,z-2],[x,z+2],[x+8,z+2],[x+8,z-2]]});
 items.push({matrix:new T.Matrix4().makeTranslation(x+.55,y,z)});
}
const cabinets=items=>({groups:[{name:'ship-finish-service-parcels',items}]});
for(const phone of [false,true]){
 let pages;
 if(phone){
  const art=serviceSteps(rooms,bands,true);
  let next,count=0;
  do{next=art.next();count++}while(!next.done);
  assert.ok(count>=10);
  pages=next.value;
 }else pages=serviceEnamel(rooms,bands,cabinets(items));
 const layers=new Set(pages.map(p=>p.map));
 assert.ok(layers.size>=2&&layers.size<=6);
 assert.equal(pages.length,10*layers.size);
 let verts=0;
 for(const {o,printed,doors,side,band,map} of pages){
  assert.ok(printed&&o.matrixWorld.equals(new T.Matrix4()));
  assert.equal(doors.length,0);
  assert.equal(side,phone?T.DoubleSide:T.FrontSide);
  const {position,uv}=o.geometry.attributes;
  verts+=position.count;
  assert.equal(map.image.width,512);
  for(let i=0;i<position.count;i++){
   const x=position.getX(i)+149,z=position.getZ(i)-9.58;
   assert.ok(x>(phone ? .05 : 0)&&x<(phone ? .13 : .917)&&Math.abs(z)<=1.04);
   assert.equal(band.userData.band,bandOf(position.getY(i)));
   assert.ok(uv.getX(i)>=0&&uv.getY(i)>=0&&uv.getX(i)<=1&&uv.getY(i)<=1);
  }
 }
 assert.ok(verts<6400,'share the printed detail');
 console.log(phone?'Inset':'Case',layers.size,'layers,',verts,'vertices across ten placements');
}
assert.equal(serviceEnamel(rooms,bands,cabinets([])).length,0);
assert.equal(serviceEnamel(rooms,bands,cabinets(items.slice(4))).length,36);
