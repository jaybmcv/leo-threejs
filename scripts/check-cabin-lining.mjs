// Verify the pressings on both handed shells and on a tapered hull bay.
// These are render coordinates. No position or owner range may change.
import assert from 'node:assert/strict';
import * as T from 'three';
import {cabinLining} from '../src/walk/ship-cabin-lining.js';
import {deckInk} from '../src/walk/ship-print.js';
import {FLOOR,ROOF} from '../src/walk/guide-coverage.js';

const rows=[
 ['Cabin_v2_ceiling',32, [[-1.59,3.4,0],[1.59,3.4,0],[1.59,3.4,7.4]]],
 ['Cabin_v2_ceiling_cove_diffuser',160, [[1.44,3.25,.175],[1.44,3.25,7.225],[1.52,3.25,7.225]]],
 ['Cabin_v2_ceiling_cove_housing',96, [[1.42,3.27,.1],[1.42,3.27,7.3],[1.54,3.27,7.3]]],
 ['Cabin_v2_door_control_panel',0, [[-.8,1.14,.02],[-.68,1.14,.02],[-.8,1.39,.02]]]
];
function check(name,side,door=null){
 const at=door?.center||[0,0,3.7*side],out=door?.outward||[0,side];
 const g=new T.BufferGeometry(),flat=rows.flatMap(q=>q[2]);
 const positions=new T.BufferAttribute(new Float32Array(3*(door?180:flat.length)),3);
 const shift=door?88:0;
 for(const [i,[u,y,v]] of flat.entries())positions.setXYZ(shift+i,
  at[0]+out[1]*u-out[0]*v,at[1]+y,at[2]-out[0]*u-out[1]*v);
 g.setAttribute('position',positions);
 if(door)g.setIndex(flat.map((_,i)=>i+shift));
 g.userData.finishParts=rows.map(([name],i)=>({room:door?'example':null,start:i*3,count:3,name}));
 g.computeBoundingBox();g.computeBoundingSphere();
 const charts={uv:new WeakMap(),bytes:0},fit=cabinLining({cabins:door?[{id:'example',door}]:[]});
 const a=fit(g,name,charts),chart=charts.uv.get(a);
 assert.deepEqual(a.boundingBox,g.boundingBox);
 assert.deepEqual(a.boundingSphere,g.boundingSphere);
 assert.deepEqual(a.userData.finishParts,g.userData.finishParts);
 assert.equal(chart.count,flat.length);
 assert.equal(charts.bytes,4*chart.count);
 for(let j=0;j<flat.length;j++){
  const i=a.index?.getX(j)??j;
  assert.deepEqual(new T.Vector3().fromBufferAttribute(a.attributes.position,i),
    new T.Vector3().fromBufferAttribute(positions,j+shift));
  const band=rows[Math.floor(j/3)][1],u=chart.getX(i)/256,v=chart.getY(i)/256;
  if(!band){assert.equal(u,0);assert.equal(v,0);continue;}
  assert(Math.abs(u-band-flat[j][0])<.002);
  assert(Math.abs(v-128-flat[j][2])<.002);
 }
 assert(!g.attributes.shipPanelUV);
}
check('twin--1-atrium',-1);
check('single-1-atrium',1);
check('hull',1,{center:[157.53,16.3,-54.99],outward:[-.26,Math.sqrt(1-.26*.26)]});
const untouched=new T.BoxGeometry();
assert.equal(cabinLining({})(untouched,'unrelated',{}),untouched);
assert(!deckInk(ROOF,false).includes('lightBox'));
assert(!deckInk(FLOOR,true).includes('lightBox'));
assert(deckInk(ROOF,true).includes('lightBox'));
console.log('Cabin cove coordinates, door, both hands and pooled outer lining pass.');
