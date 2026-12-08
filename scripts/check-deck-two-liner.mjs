import assert from 'node:assert/strict';
import * as T from 'three';
process.env.LEO_LAYOUT='2';
const {default:layout}=await import('../src/plan/selected-layout.js');
const {buildRoomShell}=await import('../src/v2/room-shell.js');
const {installDeckTwoLiner}=await import('../src/v2/deck-two-liner.js');
const {cellPlan}=await import('../src/v2/deck-two-fields.js');
const rectangle=(l,b,r,t)=>[[l,b],[r,b],[r,t],[l,t]];
const footprint=cellPlan([rectangle(0,0,15,10),rectangle(10,0,20,10)],[rectangle(5,1,8,5),rectangle(6,2,9,4)],3.12,2.65,0,0);
assert(Math.abs([...footprint.cells.values()].reduce((a,c)=>a+c.area,0)-186)<1e-4,'Finish should cover union of rooms minus union of holes');
const ship={root:new T.Group(),inside:new T.Group(),cutaway:new Set()},parent=new T.Group();
parent.name='V2_structure';ship.root.add(ship.inside);ship.inside.add(parent);
const rooms=layout.rooms.filter(r=>r.deck===2&&r.polygon.length>=3);
for(const room of rooms)buildRoomShell(ship,room,parent);
const hall=parent.getObjectByName('V2_shell_d02-arrival-1'),priorChildren=[...hall.children],original=new Set();
parent.traverse(o=>original.add(o));
const receipt=installDeckTwoLiner(ship,layout);
assert.equal(receipt.rooms.length,rooms.length-1);assert(!receipt.rooms.some(r=>r.id==='d02-arrival-1'));
assert.equal(hall.children.length,priorChildren.length);assert(hall.children.every((o,i)=>o===priorChildren[i]));
const partitions=new Set();
let triangles=0,meshes=0,blockers=0,glazed=0;
parent.traverse(o=>{if(!o.isMesh||original.has(o))return;if(o.userData.collisionOnly){assert.equal(o.visible,false);blockers++;return}
 if(o.material.name==='Terminal_pressure_glass'){
  const craft=layout.shuttles.find(s=>o.name==='Berth_'+s.id+'_partition');
  assert(craft&&!partitions.has(craft.id),'Exactly one pressure partition per pod');
  assert(!o.userData.noCollide&&o.visible&&o.material.transparent);
  partitions.add(craft.id);
 }else assert(o.userData.noCollide,'A finish mesh must not add a second wall collider');
 if(o.visible){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
for(const r of receipt.rooms){
 assert(r.floor.area>0&&r.ceiling.area>0&&r.portalCount>0,r.id);
 if(r.glazing){glazed++;const panes=parent.getObjectByName('V2_shell_'+r.id).children.filter(o=>o.name==='Arrival_Liner_single_glazing');assert.equal(panes.length,1,r.id);assert.equal(panes[0].userData.room,r.id);assert.equal(panes[0].geometry.attributes.position.count/3,r.glazing);}
}
const h=receipt.rooms.find(r=>r.id==='d02-hangar-9'),b=receipt.rooms.find(r=>r.id==='d02-baggage-5');
assert(h.ceiling.area>14000&&h.ceiling.fixtures>25&&h.ceiling.ribs>50,'The intermediate deck void must not cut the hangar roof');
assert.equal(b.accentPads,4);assert(receipt.rooms.some(r=>r.id.startsWith('d02-launch-d')&&r.accentPads>0));assert(glazed>0);
const bodies=parent.getObjectByName('D02_Liner_arrival_landmarks').children.filter(o=>o.userData.collisionOnly);
assert.equal(blockers,8,'Orrery, two trees, display, banquette, cart, porter and waiting seat');
assert.equal(bodies.length,blockers);
for (const [x,z] of [[-148.7,-42.1],[-150.25,-27.2],[-137.75,-27.2],[-67.5,3.63],[-137.75,-25.02],[-69.78,-4.35],[-68.87,-4.23],[-71.52,-4.46]]) {
 const matches=bodies.filter(o=>Math.hypot(o.position.x-x,o.position.z-z)<.001);
 assert.equal(matches.length,1,'Missing or duplicate fixture '+[x,z]);
 const bounds=new T.Box3().setFromObject(matches[0]);
 for(const [x0,z0,x1,z1] of [[-145,-49,-143,-22],[-64,-2,-60,6],[-68.1,-6,-64.9,-3],[-162,-37,-160,-32]]){
  assert(bounds.max.x<x0||bounds.min.x>x1||bounds.max.z<z0||bounds.min.z>z1,'Blocked approach '+[x,z]);
 }
}
assert.equal(partitions.size,layout.shuttles.length);
assert.equal(receipt.triangles,triangles);assert.equal(receipt.staticMeshes,meshes);
assert.equal(installDeckTwoLiner(ship,layout),receipt,'Fitting twice must not duplicate the kit');
console.log('PASS Deck 2 native room shells and finish geometry',JSON.stringify({rooms:receipt.rooms.length,meshes,triangles,glazed,landmarkBlockers:blockers,hangarFixtures:h.ceiling.fixtures}));

