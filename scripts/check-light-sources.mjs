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
 if(source==='opaline'||source==='grow'||source==='reader'){
  assert.equal(lamp.centres.length,source==='reader'?8:source==='grow'?20:16);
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
assert.match(source('bridge-fittings'),/const a of canopy/);
console.log('Floor-only pools with registered overhead fittings:',pools.map(p=>p.source).join(', '));

const floor=shipPrint.split('if(role==1.)')[1].split('}else if(role==3.)')[0];
const ceiling=shipPrint.split('if(role==3.)')[1].split('}else if(role==2.)')[0];
for(const [room,ground,roof] of [
 ['registered decks',floor,ceiling],
 ['bridge',bridgePaint.split('vec3 bridgeDeck')[1].split('vec3 bridgeLining')[0],bridgePaint.split('vec3 bridgeLining')[1].split('void bridgePrint')[0]]
]){
 assert.match(ground,/deckPlates[(]/,room+' floor needs registered plate joints');
 assert.match(roof,/ruling[(]/,room+' ceiling needs a drawn structural return');
 assert.doesNotMatch(roof,/cutBeam[(]/,room+' ceiling cannot receive a pool');
}
assert.match(ceiling.split('if(dining)')[1],/score/,'keep the coffer under the dining finish');
assert.match(bridgePaint,/float join=.*border/);

// A material branch may change local colour. It cannot short-circuit the
// final pass over the floor or repaint a ceiling after the coffer pass.
assert.doesNotMatch(floor,/\breturn\b/);
assert.match(floor,/paint=deckPlates\(floorColour,p\.xz,pen\);\s*$/);
for(const name of ['library','dining']){
 const branch=ceiling.split('if('+name+'){')[1]?.split('}')[0];
 assert(branch?.includes('score'),name+' ceiling erased the coffer');
}
for(const file of ['atrium-paving','atrium-light','hardware-ink']){
 assert.match(source(file),/deckPlates\(/,file+' skipped its plate joints');
}
assert.match(source('atrium-light'),/fineLine\(edge/);
assert.match(source('hardware-ink'),/abs\(cut-\.446\)/);
assert.equal(fittings.task.centres.length,10);
assert.match(source('bridge-fittings'),/of fittings.task.centres/);
assert.match(source('library-watch'),/of fittings.reader.centres.entries/);
