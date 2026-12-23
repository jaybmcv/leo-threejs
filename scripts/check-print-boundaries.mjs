// A prepared corner can belong to two rooms, or to a native floor
// touching the structural slab. All three finish ids on one triangle
// must agree, including when another band wrote to the pool last.
import assert from 'node:assert/strict';
import * as T from 'three';
import {guideCoverage,sizeGuides,FLOOR,WALL,ROOF,TIMBER,COMMAND,FULL} from '../src/walk/guide-coverage.js';
import {deckInk} from '../src/walk/ship-print.js';
import {separatePrintFaces,PUBLIC_ROOF} from '../src/walk/ship-interior-finish.js';

const coords=new T.Float32BufferAttribute([
 51,20.3,61, 66,20.3,61, 51,20.3,64, 69,20.3,64, 51,21.3,61,
],3);
const albedo=new T.Uint8BufferAttribute([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],3,true);
const roles=new T.Uint8BufferAttribute([17,253,253,253,0],1);
const scratch={},stats={localVertices:0,localBytes:0,splitRuns:0};

function band(indices,faces){
 const g=new T.BufferGeometry();
 g.setAttribute('position',coords);g.setAttribute('color',albedo);g.setAttribute('shipPart',roles);
 g.setIndex(indices);
 g.userData.preparedRanges=faces.map((_,start)=>({start,count:1}));
 const original=g.index;
 separatePrintFaces(g,faces,stats,scratch);
 assert.equal(g.index.count,indices.length);
 for(let j=0;j<indices.length;j++){
  const v=g.index.getX(j);
  assert.equal(g.attributes.shipPart.getX(v),faces[Math.floor(j/3)],'mixed material on one face');
  assert.equal(g.attributes.color.normalized,true);
  for(const field of ['position','color']){
   const from=field==='position'?coords:albedo,now=g.attributes[field];
   const src=indices[j]*from.itemSize,dst=v*now.itemSize;
   assert.deepEqual(now.array.slice(dst,dst+now.itemSize),from.array.slice(src,src+from.itemSize));
  }
 }
 assert.deepEqual([...original.array],indices);
 return g;
}

band([0,1,2, 1,3,2, 1,2,4, 0,1,2],[17,253,0,17]);
band([2,1,3],[17]);
const preserved=band([1,3,2],[253]);
assert.equal(preserved.attributes.position,coords);
assert.equal(preserved.attributes.shipPart,roles);
assert.deepEqual([...roles.array],[17,253,253,253,0]);
assert.equal(stats.splitRuns,2);
console.log('Shared slab, room, unpainted return, adjacent bands and original arrays pass.');

// Cover the actual submitted faces even when a geometry shares a huge
// position pool, its current range is empty or its instances move.
const inspect=guideCoverage();
function mask(tag,x=0,y=0,instanced=false){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,0,1,0,0,2],3));
 const v=Array.isArray(tag)?tag:[tag,tag,tag];
 g.setAttribute('shipPart',new T.Uint8BufferAttribute([...v,1],1));
 g.setIndex([1,0,2]);g.computeBoundingBox();g.setDrawRange(0,0);
 const o=new T.Mesh(g);o.position.set(x,y,0);o.updateMatrixWorld();
 if(instanced)o.isInstancedMesh=true;
 return inspect(o);
}
for(const t of [2,10,34,130,226,234,235,242])assert.equal(mask(t),WALL);
for(const t of [1,17,238,244,253])assert.equal(mask(t),FLOOR|ROOF);
for(const t of [0,4,6,7,15,39,237,250,251,252])assert.equal(mask(t),0);
assert.equal(mask(236),ROOF);
assert.equal(mask(PUBLIC_ROOF),ROOF);
assert.equal(mask(37),FLOOR|ROOF|WALL);
assert.equal(mask(10,143,38),WALL|COMMAND);
assert.equal(mask(253,39,20.3),FLOOR|ROOF|TIMBER);
assert.equal(mask(5,0,0,true),FULL);
assert.equal(mask([1,10,11]),FULL);
assert.equal(mask(5,202.2,39),FLOOR|ROOF|WALL);
// Reordered cabin slots still use the complete placement envelope.
const wall=new T.BoxGeometry(1,1,1);
wall.setAttribute('shipPart',new T.Uint8BufferAttribute(new Uint8Array(24).fill(2),1));
const cabins=new T.InstancedMesh(wall,new T.MeshStandardMaterial(),2);
cabins.name='Cabin_v2_shell_lining';
assert.equal(inspect(cabins),WALL);
cabins.setMatrixAt(1,new T.Matrix4().makeTranslation(143,38,12));
assert.equal(inspect(cabins),WALL|COMMAND);
cabins.count=1; // a partially installed list cannot establish a bound
assert.equal(inspect(cabins),WALL|COMMAND);

// An unlit room on a different band can be the same eventual program.
const root=new T.Group(),donors=[];
for(const [i,t] of [1,2,3].entries()){
 const g=wall.clone();
 g.attributes.shipPart.array.fill(t);
 const m=new T.MeshStandardMaterial();
 m.onBeforeCompile=()=>{};
 const need=m.onBeforeCompile.guideParts={mask:FULL};
 donors.push(need);
 const o=new T.Mesh(g,m);
 o.position.set(i?0:12,i===0?20.3:12,0);
 if(i===2)o.visible=false;
 root.add(o);
}
root.updateMatrixWorld(true);sizeGuides(root);
for(const p of donors)assert.equal(p.mask,FLOOR|WALL|ROOF|TIMBER);
for(let k=0;k<=FULL;k++){
 const source=deckInk(k);
 assert.equal(source.includes('vec3 boardPrint('),!!(k&FLOOR&&k&TIMBER));
 assert.equal(source.includes('void loadingLane('),!!(k&FLOOR));
 assert.equal(source.includes('if(fittedPanel.y'),!!(k&WALL));
 assert.equal(source.includes('float rim=max((uv.x'),!!(k&ROOF));
 assert(source.includes('paint=abs(n.y)>.8?'));
}
console.log('Guide stock includes undersides, mixed labels, moving panels, upper decks and aperture returns.');
