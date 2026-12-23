// Collision edits made on a desktop visitor's way through the boarding
// pass. A local update must give the very same bounds as a full refit,
// including underneath a moved cap and across both sides of a passage.
import assert from 'node:assert/strict';
import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {installPublicOverlookRails} from '../src/walk/ship-public-overlook.js';
import {openDesktopStairs} from '../src/walk/ship-open-stairs.js';
import {shortenWingAmber} from '../src/walk/ship-wing-amber.js';
import {cutCrownFin} from '../src/walk/ship-crown-fin-cut.js';
import {removeBridgeReturns} from '../src/walk/ship-bridge-returns.js';

function collider(indirect,coords,shared=[]){
 const v=coords.slice();
 // A large unrelated subtree, including the centre of the ship.
 for(let x=-95;x<95;x++)v.push(x,0,1,x+.5,0,1,x,0,2);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(v,3));
 geometry.setIndex([...Array.from({length:v.length/3},(_,i)=>i),...shared]);
 const bvh=new MeshBVH(geometry,{indirect,targetLeafSize:1});
 bvh.refit();
 const band={geometry,bvh},refit=bvh.refit.bind(bvh);
 let refits=0;
 bvh.refit=nodes=>{
  assert.ok(nodes instanceof Set&&nodes.size>0&&nodes.size<190);
  refit(nodes);
  const local=bvh._roots.map(root=>root.slice(0));
  refit();
  assert.deepEqual(local,bvh._roots,'a changed face was missed');
  refits++;
 };
 return {band,check:n=>{
  assert.equal(refits,n);
  assert.equal(band.geometry,bvh.geometry);
 }};
}
function drawing(coords,range){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 geometry.userData.preparedRanges=[{...range,start:0,count:1}];
 const group=new T.Group();
 group.add(new T.Mesh(geometry));
 return {bands:new Map([[1,group]])};
}
const empty={bands:new Map()};
for(const indirect of [false,true]){
 const y=-27.7,stairs=[140,y,7.85,142,y,7.85,142,y+3,7.85,140,y,5.3,141,y,5.3,141,y,6.3];
 for(const s of [-1,1])stairs.push(-184,y+.01,s*52.5,-184,y+1.11,s*52.5,-183.5,y+1.11,s*52.5);
 const solid=collider(indirect,stairs),ground=collider(indirect,stairs);
 const ship={root:new T.Group(),v2PreparedColliders:{
  bands:new Map([[3,solid.band]]),v2Ground:{bands:new Map([[3,ground.band]])}
 }};
 const report=await openDesktopStairs(ship,empty,null,async()=>{});
 assert.equal(report.collisionTriangles,1);
 assert.deepEqual(report.hangarRaster,{draw:0,solid:2,ground:2});
 solid.check(2);ground.check(1);

 // Face 1 and the last, extra face are outside the tube. The last
 // face uses its cap vertex and its old leaf also needs new bounds.
 const wing=collider(indirect,[
  -176.8,-6.6,4,-176.8,-6.62,60,-176.8,-6.58,60,
  -160,0,80,-161,1,80,-161,0,81
 ],[0,3,4]);
 const result=shortenWingAmber({v2PreparedColliders:{bands:new Map([[8,wing.band]])}},empty);
 assert.equal(result.solidFaces,1);
 assert.equal(wing.band.geometry.attributes.position.getZ(0),Math.fround(54.8));
 wing.check(1);

 const door=[186.38,36.5,5,186.38,38,6,186.38,38,5],bridge=collider(indirect,door);
 const returns=removeBridgeReturns(drawing(door,{finish:'V2_hull_room_entry_returns'}),{bands:new Map([[19,bridge.band]])});
 assert.equal(returns.collisionTriangles,1);
 bridge.check(1);
 const skin=[-259,28.5,0,-258,28.5,0,-258,28.8,0],crown=collider(indirect,skin);
 const cut=cutCrownFin(drawing(skin,{name:'Swept_cat_tail'}),{bands:new Map([[17,crown.band]])});
 assert.equal(cut.collisionSlots,1);
 crown.check(1);

 // A rail, step riser and observation return in different subtrees.
 const row=[
  150,28.3,2,151,28.3,2,151,29.3,2,
  -93.5,24.3,46.85,-90.5,24.3,46.85,-90.5,24.3+1/6,46.85,
  170,27,2,170,27.15,2,170,27,12
 ];
 const rails=collider(indirect,row),treads=collider(indirect,row);
 const bandsFor=piece=>({bands:new Map([[17,piece.band]]),groups:[]});
 const pass=await installPublicOverlookRails(new T.Scene(),{},{
  ...bandsFor(rails),v2Ground:bandsFor(treads)
 },indirect?async()=>{}:null);
 assert.deepEqual([pass.collisionTriangles,pass.gardenStairs.collisionFaces,pass.loungeEntry.physical],[1,1,1]);
 rails.check(3);treads.check(3);
}
console.log('Boarding cuts: direct and indirect stair, hangar, wing, fin, bridge and overlook refits match full bounds.');
