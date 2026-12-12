import assert from 'node:assert/strict';import {encodeOptics,openOptics} from '../src/v2/room-optics.js';import {makeRoomCube} from '../src/v2/room-depth-cube.js';
const E=[-1,-1,-1,1,1,1],p={n:2,u:0,v:1,d:-5,sign:1,l:-20,h:20,b:-20,t:20,edges:[-20,20],strips:[[-20,20]],owner:51},c=makeRoomCube(E,[p],null,32,true),raw=encodeOptics(c,k=>k===51?0:-1),d={owners:[['wall','signature',false]],root:null,fields:[[E,32,raw]]},test=openOptics(d),b=[-.25,-.25,-10,.25,.25,-9];
for(let i=0;i<201;i++){const x=Math.sin(i),y=Math.cos(i*3),z=Math.sin(i*7);test.begin([x,y,z]);assert(test.hidden(b,.2,100,k=>k===0));assert(!test.hidden(b,.2,100,()=>false));assert(!test.hidden([-.2,-.2,-4,.2,.2,-3],.2,100,()=>true));}
const target={min:{x:-.25,y:-.25,z:-10},max:{x:.25,y:.25,z:-9}};
test.begin([0,0,0]);
assert(test.batchBox(target,.2,100,k=>k===0));
assert(!test.batchBox(target,.2,100,()=>false));
assert(!test.batchBox({min:{x:0,y:0,z:-4},max:{x:1,y:1,z:-3}},.2,100,()=>true));
test.begin([1.001,0,0]);assert(!test.hidden(b,.2,100,()=>true));assert(!openOptics({...d,root:[2]}));const bad=openOptics({...d,fields:[[E,32,'////']]});bad.begin([0,0,0]);assert(!bad.hidden(b,.2,100,()=>true));console.log('Room optics occlusion, front surfaces, empty depth, owner changes, cell exits and 201 continuous camera poses passed');
assert(!test.batchBox(target,.2,100,()=>true));
assert(!bad.batchBox(target,.2,100,()=>true));
