import assert from 'node:assert/strict';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {finishOpenAtrium} from '../src/walk/open-atrium.js';
import {crossings} from '../src/walk/atrium-crossings.js';
import {stageSeats} from '../src/v2/atrium-stage.js';
import layout from '../src/plan/selected-layout.js';

installWalkCanvas(createCanvas);
const levels=Array.from({length:14},(_,i)=>i+7);
const survey=crossings(layout);
assert.deepEqual(survey.map(s=>s.deck).sort((a,b)=>a-b),levels);
for(const {deck,nose,back,left,right,wings} of survey){
 assert.equal(wings.length,2);
 assert.equal(left,-right);
 assert.ok(back>nose);
 const lifts=layout.circulation.lifts.filter(l=>l.deck===deck&&l.id.startsWith('forward_lift_'));
 assert.ok(lifts.length===2&&lifts.every(l=>l.x0>back));
 for(const {a,b,start,stop} of wings)assert.ok(a<b&&start<stop&&start>=right);
}
const bare=new T.Scene();
assert.equal(finishOpenAtrium(bare,layout),undefined);
assert.equal(bare.children.length,0);

async function fixture(winter,turn=null){
 const scene=new T.Scene(),facade=new T.Group(),shell=new T.Group();
 facade.name='V2_atrium_facade_gated';scene.add(shell);shell.add(facade);
 const material=new T.MeshStandardMaterial();
 const pane=new T.Mesh(new T.PlaneGeometry(),material);pane.name='P6_atrium_room_pane';pane.userData.atriumRoom=true;
 const room=pane.clone();room.name='Room glass';shell.add(room);
 const {report,update,shadeWindows}=await finishOpenAtrium(scene,layout,winter,turn);
 scene.fog=new T.Fog(0x8a7080,110,250);
 const normal=scene.fog.color.clone();
 update(1,0);assert.ok(scene.fog.color.equals(normal));
 update(0,1);assert.ok(scene.fog.color.equals(normal));
 update(1,1);assert.equal(scene.fog.color.getHex(),0x96aec3);
 update(1,1,layout.decks[18].y);assert.equal(scene.fog.color.getHex(),0x718ead);
 update(1,1,layout.decks[5].y);assert.equal(scene.fog.color.getHex(),0x96aec3);
 assert.deepEqual([scene.fog.near,scene.fog.far],[110,250]);
 const root=facade.getObjectByName('Atrium / Grand Promenade');
 assert.ok(root&&root.userData.noCollide&&root.userData.renderOnly);
 assert.deepEqual(report.levels.map(q=>q.deck),levels);
 assert.equal(report.crossings,14);assert.equal(report.liftBays,30);
 assert.equal(report.theatre.pads,stageSeats().length);
 assert.ok(report.arches>12);
 assert.equal(report.dining.tables,winter?20:28);
 // Twelve more chairs face the gallery in six independent pairs.
 assert.equal(report.dining.seats,4*report.dining.tables+12);
 assert.ok(report.market.stands>=4);
 assert.deepEqual(report.concierge,{boards:5,pairs:8});
 const boards=root.getObjectByName('Atrium / two-sided wayfinding');
 assert.equal(boards.geometry.index.count,5*2*6);
 assert.ok(boards.geometry.attributes.uv.array.every(n=>n>0&&n<1));
 assert.equal(root.getObjectByName('Atrium / lobby • club seating').count,8);
 assert.equal(report.fir,0,'No seasonal scenery without a rink');
 shell.add(pane);shadeWindows();shadeWindows();update(.91);update(0);
 assert.equal(report.glazing.proxies,1);assert.equal(room.material,material);assert.notEqual(pane.material,material);
 let triangles=0;
 root.traverse(o=>{
  if(!o.isMesh)return;
  const g=o.geometry;
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite),o.name);
  if(g.index)assert.ok(g.index.array.every(i=>i<g.attributes.position.count),o.name);
  if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite),o.name);
  triangles+=(g.index?.count??g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
 });
 assert.ok(triangles>0);
 console.log({winter,triangles,edges:report.levels.length,arches:report.arches,chairs:report.dining.seats,stalls:report.market.stands});
 return report;
}
let turns=0;
const regular=await fixture(false),winter=await fixture(true,async()=>{turns++;});
assert(turns>0,'the walk gets a turn between complete atrium fittings');
assert.ok(regular.dining.tables>winter.dining.tables);
assert.ok(regular.market.stands>=winter.market.stands);
console.log('PASS atrium presentation, gallery levels, room glass isolation and seasonal circulation');
