// Pass a generated desktop layout as argv[2] to check a geometry candidate.
// Isolate the ceiling, including both ends of the real foredeck aperture.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from 'three';
import {hydrateHullLayout} from '../src/plan/envelope-data-v2.js';
import {bridgeLightwell} from '../src/plan/bow-glazing-v2.js';
import {polygonGeometry} from '../src/v2/geometry.js';
import {cutPrototypeStructure as author} from '../src/v2/hull-prototypes.authoring.js';
import {cutPrototypeStructure as model} from '../src/v2/hull-prototypes.js';

const layout=JSON.parse(await readFile(process.argv[2]??'output/leo-interior-v02/layout.json','utf8'));
const room=layout.rooms.find(r=>r.id==='d20-bridge-9');
const [well]=bridgeLightwell(layout);
const y=room.y;
assert.ok(well&&well.v0<158&&well.v1>186);
assert.ok([well.v0,well.v1,...well.rect].every(Number.isFinite));
assert.ok(well.rect[0]>-9.2&&well.rect[1]<9.2);
const prototype=layout.hullPrototypes;
const bow=prototype.prototypes.filter(p=>p.id.startsWith(room.id+'--'));
assert.equal(bow.length,3);
hydrateHullLayout({hullPrototypes:{prototypes:bow},rooms:[],cabins:[]});
const foredeck={...layout,rooms:[room],hullPrototypes:{...prototype,prototypes:bow}};

for(const apply of [author,model]){
 const root=new T.Group();
 const add=(name,high,thick)=>{
  const geo=polygonGeometry([[147,-12],[190,-12],[190,12],[147,12]],[],high,thick);
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}));
  mesh.name=name;root.add(mesh);return mesh;
 };
 const cap=add('V2_distribution_ceiling',y+3.72,.08);
 const lower=add('V2_distribution_ceiling',y-.28,.08);
 const proper=add('V2_room_ceiling',y+room.height,.1);
 const deck=add('Deck_slab',y,.24);
 root.updateMatrixWorld();
 function vertical(obj,x,z){
  const p=new T.Vector3(x,y-1,z);
  return new T.Raycaster(p,new T.Vector3(0,1,0),0,12).intersectObject(obj,false).length>0;
 }
 function hits(eye,up){
  return new T.Raycaster(new T.Vector3(eye,y+1.6275,0),new T.Vector3(1,up,0).normalize(),0,32)
   .intersectObject(cap,false).length;
 }
 assert.ok(hits(157.12,.109)&&hits(174.12,.39));
 apply(root,foredeck);
 assert.equal(hits(157.12,.109),0,'top half of Mars');
 assert.equal(hits(174.12,.39),0,'head instrument');
 for(const x of [156.01,158.12,165,178,185.9,186.38])for(const z of [-5.52,-2,0,1,5.52]){
  assert.equal(vertical(cap,x,z),false,'lid fragment at '+[x,z]);
  assert.ok(vertical(proper,x,z),'pressure-room ceiling');
  assert.ok(vertical(lower,x,z),'ceiling below the bridge');
  assert.ok(vertical(deck,x,z),'bridge deck');
 }
 assert.ok(vertical(cap,155.9,.1),'transom intact');
}
console.log('Both builders clear the Mars sightline and the heading instrument. Aft ceiling, upper roof, deck, and lower ceiling retained.');
