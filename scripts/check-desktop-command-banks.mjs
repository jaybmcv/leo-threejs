import assert from 'node:assert/strict';
import * as T from 'three';
import {retainedVertexPool,layoutStill} from '../src/v2/retained-vertex-pool.js';
import {buildLocalField,movingTileOK} from '../src/v2/local-optical-cells.js';
import {makeRoomCube} from '../src/v2/room-depth-cube.js';
import {addHullDepth} from '../src/v2/hull-depth-atlas.js';
const world=new T.Scene(),group=new T.Group();group.name='V2_phone_band_merges';world.add(group);
const m=new T.MeshStandardMaterial();m.onBeforeCompile=()=>{};Object.assign(m.onBeforeCompile,{shipPlateOffsets:true,solidPlateWitness:true,orderedMultiDraw:true});
const g=new T.BoxGeometry(1,2,3);g.setAttribute('shipPart',new T.Uint8BufferAttribute(Array.from({length:24},(_,i)=>i+65),1));
g.setAttribute('shipPanelUV',new T.Int16BufferAttribute(Array.from({length:48},(_,i)=>i*100-460),2));
const wall=new T.Mesh(g,[m]);group.add(wall);
const bank=retainedVertexPool(world,4e6,false,true),r=bank.records.get(wall);
assert(r?.slice);assert(layoutStill(r,g,m));
for(const sub of g.groups)for(let i=sub.start;i<sub.start+sub.count;i++){
 const a=g.index.getX(i),b=r.set.packet.index.getX(r.off+i);
 for(const [k,x] of Object.entries(g.attributes)){
  const y=r.set.packet.attributes[k];
  for(const axis of ['getX','getY','getZ','getW'].slice(0,x.itemSize))assert.equal(y[axis](b),x[axis](a),k);
 }
}
g.attributes.shipPart.needsUpdate=true;assert(!layoutStill(r,g,m));
const E=[-.08,-.08,-.08,.08,.08,.08],objects={secondary:true,plates:[[0,2,-4,0,-30,30,-30,30],[1,2,-8,0,-40,40,-40,40]],slopes:[[2,2,-5,-5,-6,5,-5,-6,0,6,-6]]};
const field=buildLocalField(objects,E,makeRoomCube,addHullDepth);
assert(field.rearOwner&&field.rearDepth);
let n=0,slopes=0;
for(let k=0;k<field.depth.length;k++)if(Number.isFinite(field.rearDepth[k])){
 const f=(k/field.size**2)|0,axis=f>>1,s=f%2?1:-1,u=(axis+1)%3,v=(axis+2)%3;
 assert.notEqual(field.owner[k],field.rearOwner[k]);assert(field.rearDepth[k]>=field.depth[k]);
 assert(movingTileOK(field,k,id=>id!==field.owner[k],true));assert(!movingTileOK(field,k,id=>id!==field.owner[k]));
 for(const half of [0,1])for(const x of [0,1])for(const y of [0,1]){
  const d=[0,0,0];d[axis]=s;d[u]=((k%field.size+x)*2/field.size-1)*field.scale;d[v]=((((k/field.size)|0)%field.size+y)*2/field.size-1)*field.scale;
  const X=E.slice(half*3,half*3+3),id=field.rearOwner[k],height=[-4,-8,-6][id],distance=(height-X[2])/d[2];
  assert(distance>.65&&distance<=field.rearDepth[k]+1e-5);const px=X[0]+distance*d[0],py=X[1]+distance*d[1];if(id===2){assert(py>=-5-1e-5&&py<=6.00001&&Math.abs(px)<=(6-py)*5/11+1e-5);slopes++;}else{assert(Math.abs(px)<=40.0001&&Math.abs(py)<=40.0001);}n++;
 }
}
assert(n>1000&&slopes>0);console.log(n,'second-wall rays including',slopes,'against an oblique source. Retained panel attributes, mutable buffer fallback and every original material range passed.');
