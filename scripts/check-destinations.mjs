import assert from 'node:assert/strict';
import * as T from 'three';
import {paint} from '../src/album.js';
import layout from '../src/plan/selected-layout.js';
import {launchEFitout} from '../src/v2/launch-e-fitout.js';
import {liftCourt} from '../src/walk/atrium-lifts.js';
import guide from '../src/brand/ship-guide-apertures.json' with {type:'json'};
import {emitPart} from '../src/v2/liner-kit/kit/modules.mjs';
import {observationSurround,sightReturn,wingWebs} from '../src/walk/ship-kit-casings.js';
import {loungeHeaders,fittings,readingPort,roomKeys} from '../src/walk/light-sources.js';
import {readingTables} from '../src/walk/destination-lights.js';
import {createDestinations} from '../src/walk/destinations.js';

const scene=new T.Scene(),sky=new T.Scene(),mars=new T.Mesh();
mars.name='Mars';mars.material.uniforms={observation:{value:0}};sky.add(mars);
scene.fog=new T.Fog(0xccedff,70,148);scene.environmentIntensity=.58;
const hemi=new T.HemisphereLight(0xfefefe,0x405060,.97),fill=new T.DirectionalLight(0xffedcd,.46);
fill.position.set(.31,1,.2);
const dome={centre:new T.Vector3(-112.5,24.3,-43),r:6.5};
const views=createDestinations({scene,sky,hemi,fill,dome});
const snapshot=()=>[hemi.color,hemi.groundColor,hemi.intensity,fill.position,fill.color,fill.intensity,
 scene.fog.color,scene.environmentIntensity,mars.material.uniforms.observation.value].map(x=>x?.toArray?.()??x);
const normal=snapshot();
for(const [name,x,y,z] of [
 ['Observation',190,28,0],['Reflection',33,-18,-3],['Hydro',-114,26,-32],
 ['Transfer',181,-34,-27],['Blossom',110,26,47],['Keel',50,-50,-34],
 ['',-119,-34,-53],['',120,-22,0],['',28,22,-38]
]){
 for(const enabled of [false,true])for(const night of [0,.5,1]){
  const eye=new T.Vector3(x,y,z);
  views.begin(eye,night,enabled);
  const active=scene.children.filter(o=>o.visible);
  if(name&&enabled){
   assert.equal(active.length,1,name);assert(active[0].name.startsWith(name));
   assert.notDeepEqual(normal,snapshot());
   active[0].traverse(o=>{
    if(!o.isMesh)return;
    assert(o.geometry.attributes.position.array.every(Number.isFinite));
    if(o.isInstancedMesh)assert(o.instanceMatrix.array.every(Number.isFinite));
   });
  }else if(name==='Observation'){
   // Performance keeps the physical lamps at every reading desk.
   // Only the separate night light and environment should be absent.
   assert.equal(active.length,1);
   assert.equal(active[0].name,'Observation / evening');
   assert(active[0].getObjectByName('Observation / shaded brass lamps')?.isInstancedMesh);
   assert.deepEqual(snapshot(),normal);
  }else{assert.equal(active.length,0);assert.deepEqual(snapshot(),normal);}
  assert.equal(mars.material.uniforms.observation.value,+(enabled&&name==='Observation'));
  views.end();assert(!scene.children.some(o=>o.visible));assert.deepEqual(snapshot(),normal,name+' leaked light across rooms');
 }
}
const room=layout.rooms.find(r=>r.id==='observation-lounge');
const {parts}=launchEFitout({...layout,rooms:[room]},{parts:[]});
const tables=parts.filter(p=>p.part==='table_top');
assert.deepEqual(parts.filter(p=>p.part==='sign').map(p=>[p.at,p.size,p.yaw]),
 loungeHeaders.map(([x,z,w])=>[[x,room.y+2.7,z],[w,.6,.04],0]),'shadow must follow the mounted heading');
assert.deepEqual(tables.map(({at:[x,,z]})=>[x,z]).sort(),readingTables.slice().sort());
const lamps=scene.getObjectByName('Observation / shaded brass lamps'),matrix=new T.Matrix4();
assert.equal(lamps.count,tables.length);
assert.equal(scene.getObjectByName('Observation / reading light'),undefined);
const {color}=lamps.geometry.attributes;
const tray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
const top=(u,v)=>{
 tray.set(new T.Vector3(u,.12,v),down);
 const [hit]=tray.intersectObject(new T.Mesh(lamps.geometry,lamps.material),false);
 assert(hit&&hit.point.y>0&&hit.point.y<.004,'Light not on the reading surface');
 return new T.Color().fromBufferAttribute(color,hit.face.a).getHexString();
};
assert.equal(top(-.297,.124),paint.warmPool.slice(1).toLowerCase());
assert.equal(top(.504,-.376),paint.warmPool.slice(1).toLowerCase());
assert.equal(top(.504,.376),paint.flight.slice(1).toLowerCase());
assert.equal(top(-.429,.376),top(.504,.376));
// The top window is above the tabletop, shoots past the chair back
// and lands on the deck. Inspect the actual instanced vertices so a
// reversed angle, a missing window or a floating patch fails here.
{
 const {owner,receiver,table,bulb,lip}=fittings.logLights;
 assert.equal(owner,'destination-lights');
 assert.equal(receiver,'floor');
 const {from,to,outer,zoom}=readingPort();
 const shell=new T.Mesh(lamps.geometry,lamps.material);
 const inLight=(a,r)=>{
  tray.set(new T.Vector3(r*Math.cos(a),-.1,r*Math.sin(a)),down);
  const [hit]=tray.intersectObject(shell,false);
  if(!hit)return false;
  const key=new T.Color().fromBufferAttribute(color,hit.face.a);
  assert.equal(key.getHex(),parseInt(paint.warmPool.slice(1),16));
  assert(hit.point.y+table>0&&hit.point.y+table<roomKeys.lounge.lift);
  return true;
 };
 const heading=(from+to)/2,edge=Math.min(.621/Math.cos(heading),-.496/Math.sin(heading))*zoom;
 const mid=(edge+outer)/2;
 assert(inLight(heading,mid));
 assert(!inLight(to+.01,mid)&&!inLight(from-.01,mid));
 assert(!inLight(heading,edge-.01)&&!inLight(heading,outer+.01));
 const [r,h]=lip;
 assert(Math.abs(r/(bulb-h)-outer/(table+bulb))<1e-7);
 assert(Math.abs((table+bulb)/zoom-(bulb-.002))<1e-7);
 assert(Math.tan(-to)*(1.45-.185/2)>=.735/2-1e-8,'reading ray through the backrest');
}
for(let i=0;i<lamps.count;i++){
 lamps.getMatrixAt(i,matrix);
 const [x,y,z]=new T.Vector3().setFromMatrixPosition(matrix).toArray();
 const table=tables.find(t=>t.at[0]===x&&t.at[2]===z);
 assert(Math.abs(y-table.at[1]-table.size[1]/2)<.001);
}
views.dispose();assert.equal(scene.children.length,0);
const lobby=new T.Group();liftCourt(lobby,layout,{value:0});
const bounds=new T.Box3().setFromObject(lobby.getObjectByName('Atrium / lift lobby light wells'));
assert(bounds.min.x>126&&bounds.max.x<146,'lift lights outside their landing');
const windows=layout.windows.filter(w=>w.prototype==='observation-lounge--head');
const rows=windows.map(w=>[w.deck,3,0,3000,6650,...w.corners.flat().map(x=>Math.round(x*1000))]);
const orig=structuredClone(rows),out=observationSurround(rows);
assert.deepEqual(rows,orig);assert.equal(out.length,1);
const [span]=out;
assert.equal(span[3],12900);
assert.deepEqual([span[7],span[10],span[13],span[16]],[-6450,6450,6450,-6450]);
for(const r of orig)for(let k=0;k<4;k++){
 const x=r[5+3*k]*.001,u=(r[7+3*k]+6450)/12900,v=k>=2?1:0;
 const chord=(span[v?14:5]*(1-u)+span[v?11:8]*u)*.001;
 assert.ok(Math.abs(x-chord-sightReturn(span,u,v))<.00001,'edge missed the curved lining');
}
assert.deepEqual(observationSurround(rows.slice(2)),rows.slice(2));

// Count the long profiles in panel coordinates before fitting them to
// the hull. Each wing keeps just its two outer jambs and nine webs.
const webs=wingWebs(guide);
assert.equal(webs.size,20);
for(const side of [-1,1]){
 const bank=[...webs.keys()].filter(r=>Math.sign(r[7])===side).sort((a,b)=>a[5]-b[5]);
 assert.equal(bank.length,10);
 for(const [i,r] of bank.entries()){
  const web=webs.get(r);
  assert.equal(!!web.left,i>0);
  assert.equal(!!web.right,i<9);
  if(web.right){
   const b=bank[i+1];
   for(const [j,[p,k]] of [[r,8],[b,5],[b,14],[r,11]].entries()){
    const [x,y,z]=web.right[j];
    assert.equal(x,p[k]*.001);
    assert.equal(y,p[k+1]*.001);
    assert.ok(Math.abs((p[k+2]*.001-z)*side-.07)<1e-6);
   }
  }
  const uprights=new Set();
  const solid={poly(q){
   const heights=q.map(v=>v[1]);
   if(Math.max(...heights)-Math.min(...heights)>6)uprights.add(q[0][0]<1.5?'left':'right');
  }};
  emitPart({solid},{kind:'window',pass:2,look:'observatory',W:3,H:6.65,map:(...v)=>v,provision:{margin:.106,web}});
  assert.deepEqual([...uprights],i===0?['left']:i===9?['right']:[]);
 }
}
assert.equal(wingWebs([webs.keys().next().value]).size,0);
console.log('PASS lighting isolation, day/night, detail, lamp contact, lift clearance and telescope surround');
