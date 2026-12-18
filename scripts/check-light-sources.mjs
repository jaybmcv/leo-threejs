import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fittings,pools,poolMask} from '../src/walk/light-sources.js';
import {bridgePaint} from '../src/walk/bridge-paint.js';
import {shipPrint} from '../src/walk/ship-print.js';

assert.throws(()=>poolMask('window'),/Unregistered/);
for(const p of pools){
 const {source,receiver}=p;
 const shader=poolMask(source,receiver);
 assert.throws(()=>poolMask(source,'ceiling'),/Unregistered/);
 const lamp=fittings[source];
 assert(lamp.centres?.length||lamp.spacing?.every(x=>x>0));
 if(source==='opaline'||source==='grow'){
  assert.equal(lamp.centres.length,source==='grow'?20:16);
  assert(shipPrint.split('if(role==1.)')[1].split('}else')[0].includes(shader));
  assert(!shipPrint.split('if(role==3.)')[1].includes(shader));
 }
 if(source==='panel'){
  assert(shipPrint.split('if(role==1.)')[1].split('}else')[0].includes(shader));
  assert(!shipPrint.split('if(role==3.)')[1].includes(shader));
 }
 if(source==='canopy')assert(bridgePaint.split('vec3 bridgeLining')[0].includes(shader.replaceAll('p.xz','p')));
}
const source=name=>readFileSync(new URL('../src/walk/'+name+'.js',import.meta.url),'utf8');
for(const module of ['bridge-paint','hardware-ink','ship-print','atrium-paving']){
 const text=source(module);
 assert.doesNotMatch(text,/poolMask\([^)]*ceiling|float (?:cut|lightCut|shadow)=smoothstep/);
}
assert.match(source('ship-interior-finish'),/role==1\.&&N\.y<-\.55\)role=3\./);
assert.match(source('bay-fittings'),/for\(const z of outlets\)/);
assert.match(source('bridge-fittings'),/canopy\.map/);
console.log('Floor-only pools with registered overhead fittings:',pools.map(p=>p.source).join(', '));
