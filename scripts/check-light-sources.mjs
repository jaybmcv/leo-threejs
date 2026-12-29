import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inspectionStrip,screeningLight} from '../src/walk/screening-light.js';
import {suiteFootprint} from '../src/walk/suite-light.js';
import {paceFootprint,paceHeight,paceLens} from '../src/walk/studio-light.js';
import {inspectionLamp,inspectionLight} from '../src/walk/suit-lamp.js';
import {beltLights} from '../src/walk/reclaim-belt.js';
import {readingDesk} from '../src/walk/library-blotter.js';
import {Color,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {albumKit} from '../src/walk/album-kit.js';
import {castSheet} from '../src/walk/cast-sheet.js';
import {watchSeats} from '../src/walk/rim-seating.js';
import {collector} from '../src/walk/grow-return.js';
import {bearingLamp} from '../src/walk/observation-sight.js';
import {mistTop,mistFoot,mistOptics,sightLamp,shelfBeam,roomKeys,keyAt,portal,gardenWell,exhibition,optic,wingLens,receiverLens,chartLens,canopy,fittings,pools,poolMask,workLamp,loadingSpots} from '../src/walk/light-sources.js';
import {bridgePaint} from '../src/walk/bridge-paint.js';
import {shipPrint} from '../src/walk/ship-print.js';

import {paint,rgb} from '../src/album.js';
import {concourseCasts} from '../src/walk/welcome-rail.js';
import {glazeArrival} from '../src/walk/arrival-materials.js';
import passages from '../src/plan/desktop-passage-data.json' with {type:'json'};
import {passageAxis} from '../src/plan/desktop-passage-plan.js';
import {gardenSkyMaterial,gardenNight,figLeader,figLimbs} from '../src/walk/arrival-garden-sky.js';

// Both the furniture sheet and the moving contacts write with MIN.
// On pale enamel the whole cast colour must replace the ground, even
// its blue channel. Dark lettering and the deep inlays still print through.
const plateChannels=key=>paint[key].slice(1).match(/../g).map(h=>parseInt(h,16));
const luminance=key=>plateChannels(key).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
const castChannels=plateChannels('lavender');
for(const stock of ['limestone','warmPool','flight','vellum','causeway','celadon','sunleaf','seaSalt','ash','fawn','beech','stoneware','flax','chalkBlue','bearing']){
 const actual=plateChannels(stock).map((v,i)=>Math.min(v,castChannels[i]));
 assert.deepEqual(actual,castChannels,stock+' clips a channel of the cast ink');
}
assert(luminance('underside')<luminance('returnFace')&&luminance('returnFace')<luminance('opal'));
// The bridge uses warm stock on either side of the quieter aisle.
// Keep the fittings brighter than the field and the stations distinct
// from their cast when the other factory metal colours change.
assert(bridgePaint.includes("vec3 deck="+rgb('vellum')));
for(const room of ['limestone','vellum']){
 const [r,g,b]=plateChannels(room);
 assert(r>g&&g>b,room+' lost its warm stock');
 assert(luminance(room)>luminance('lavender')&&luminance(room)<luminance('warmPool'));
}
assert(luminance('vapour')>luminance('underside')&&luminance('vapour')<luminance('mist'));
assert(luminance('mist')<luminance('celadon')&&luminance('celadon')<luminance('sunleaf'));
assert(luminance('causeway')<luminance('vellum'));

// Both the grow panel and the long atrium roof meet an opaque ceiling.
// Their depths must be comparable. Only the oval gets the fretwork.
for(const celestial of [false,true]){
 const sky=gardenSkyMaterial(9.9,4.5,celestial);
 for(const [shader,kind] of [[sky.vertexShader,'vertex'],[sky.fragmentShader,'fragment']]){
  assert(shader.includes('#include <logdepthbuf_pars_'+kind+'>'));
  assert(shader.includes('#include <logdepthbuf_'+kind+'>'));
 }
 assert.equal(sky.fragmentShader.includes('growGlass('),!celestial);
 if(!celestial)assert.equal(sky.uniforms.night,gardenNight);
 sky.dispose();
}

assert.throws(()=>poolMask('window'),/Unregistered/);
for(const p of pools){
 const {source,receiver}=p;
 const shader=poolMask(source,receiver);
 assert.throws(()=>poolMask(source,'ceiling'),/Unregistered/);
 const lamp=fittings[source];
 assert(lamp.centres?.length||lamp.spacing?.every(x=>x>0));
 if(source==='panel'){
  assert(shipPrint.split('if(role==1.)')[1].split('}else if(role==3.)')[0].includes(shader));
  assert(!shipPrint.split('if(role==3.)')[1].includes(shader));
 }

}
for(const k of Object.values(roomKeys)){
 const [l,r,a,b]=k.bounds;
 assert(k.source&&k.pieces.length&&k.tone==='lavender');
 assert(Math.abs(Math.hypot(k.sin,k.cos)-1)<1e-5);
 if(k.id==='marine'){
  assert.equal(keyAt(95,k.y,-19),k);
  assert.equal(keyAt(111,k.y,-38),k);
  assert.equal(keyAt(106,k.y,-18),undefined);
  assert.equal(exhibition.centres.length,14);
  for(const [x,z,radius] of exhibition.centres){
   assert(radius>=exhibition.lens&&radius<1.2);
   assert.equal(keyAt(x,k.y,z),k);
   for(const f of [-1,1])for(const g of [-1,1]){
    const u=x+k.ray[0]*exhibition.y+f*radius*Math.hypot(1,k.ray[0]);
    const v=z+k.ray[1]*exhibition.y+g*radius*Math.hypot(1,k.ray[1]);
    assert.equal(keyAt(u,k.y,v),k,'gallery light outside the dry arms');
   }
  }
 }else assert.equal(keyAt((l+r)/2,k.y,(a+b)/2),k);
 assert(k.lift>0&&k.lift<.15);
}
// One connected slot, all six starts, inside the exercise studio.
{
 const k=roomKeys.studio;
 assert(k.pieces.includes('control heads') && k.pieces.includes('belt bases'));
 assert.equal(keyAt(25,k.y,-67.65),k);
 assert.notEqual(keyAt(25,k.y,-67.76),k);
 assert.notEqual(keyAt(25,k.y,-27.39),k);
 const deck=paceFootprint(),source=paceLens(),[dx,dz]=k.ray;
 assert.equal(source.length,6*4-1);
 const cast=paceHeight-.015;
 assert(paceHeight>3.0&&paceHeight<3.25);
 for(const margin of [0,.19])paceLens(margin).forEach((span,i,whole)=>{
  assert(span[1][0]>span[0][0]&&span[2][1]>span[1][1]&&span[3][1]>span[0][1]);
  if(i){
   assert.deepEqual(span[0],whole[i-1][1]);
   assert.deepEqual(span[3],whole[i-1][2]);
  }
 });
 for(const [i,span] of deck.entries())for(const [j,[x,z]] of span.entries()){
  assert.equal(keyAt(x+25,k.y,z-44.39972),k);
  assert(Math.abs(x-source[i][j][0]-dx*cast)<1e-5);
  assert(Math.abs(z-source[i][j][1]-dz*cast)<1e-5);
 }
}
// The near bank has a single connected aperture. Its entire throw
// must stay on the surgical deck, including the two narrow necks.
{
 const k=roomKeys.suite;
 const [l,r,a,b]=k.bounds;
 for(const [x,z] of suiteFootprint().flat()){
  assert.equal(keyAt(x+(l+r)/2,k.y,z+(a+b)/2),k);
 }
}
// Passenger screening, one clipped opal over the inspection posts.
{
 const {outline,y,deck}=inspectionStrip;
 const {ray}=roomKeys.screening;
 assert(y>2.97&&y<3.32&&deck===.025);
 assert(ray[0]>0&&ray[1]<0);
 for(const [i,point] of screeningLight().entries()){
  for(const d of [0,1])assert(Math.abs(point[d]-outline[i][d]-ray[d]*(y-deck))<1e-6);
 }
}
// A pressure-bay key stops at the base of the raised tray. The
// housing itself has no receiver on the ceiling or between bays.
{
 const {rim,x,z,y,tray}=inspectionLamp;
 const {ray}=roomKeys.suit;
 assert(y>2.4&&y<2.9&&tray>.08&&tray<.1);
 assert.equal(rim.length,8);
 for(const [i,[u,v]] of inspectionLight().entries()){
  const h=y-tray;
  assert(u>-3.05&&u<3.05&&v>-4.19&&v<4.19,'light stays inside the prepared tray');
  assert(Math.abs((u-rim[i][0]-x)/h-ray[0])<1e-6);
  assert(Math.abs((v-rim[i][1]-z)/h-ray[1])<1e-6);
 }
}
// Both ends of the reclaim fork, plus the beams over 03 and 04.
// Inspect the actual vertices sent to the room batch. Every floor
// polygon must have a luminous face in the matching ceiling station.
{
 const key=roomKeys.reclaim;
 const [rx,rz]=key.ray,faces=[],tags=[];
 beltLights({
  box(x,y,z,w,h,d){assert(y-h/2>2.86,'reclaim lamp too low')},
  label(sheet,x,y,z,w,h,yaw,roll){
   assert(y-w/2>3.092&&y+w/2<3.30&&roll===Math.PI/2);
   assert(sheet[0]>1940&&sheet[0]+sheet[2]<2048&&sheet[1]+sheet[3]<2032);
   tags.push({x,z,yaw});
  },
  add(g,x,y,z,tone){
   const {position:p,normal:n}=g.attributes;
   assert.equal(keyAt(x-62,-35.7,z+21),key);
   const cut=[];
   for(let j=0;j<p.count;j++){
    assert(Math.abs(p.getY(j))<1e-5);
    cut.push([p.getX(j),p.getZ(j)]);
   }
   if(tone==='opal'){
    assert(n.getY(0)<-.99&&y>2.9&&y<3);
    faces.push({x,y,z,cut,matched:false});
   }else{
    assert(tone==='sunleaf'&&n.getY(0)>.99&&y>.025&&y<key.lift);
    const lamp=faces.at(-1);assert(lamp&&!lamp.matched);
    const fork=lamp.y>2.94;
    const u=-141+18.5*4.285+62;
    assert(Math.abs(x-(fork?u+rx+(lamp.x-u)*2.91:lamp.x+rx))<1e-5);
    assert(Math.abs(z-lamp.z-rz)<1e-5);
    assert.equal(cut.length,lamp.cut.length);
    for(const [a,b] of cut){
     if(fork)assert(Math.abs(x+a)>.9,'light covered the brass aisle');
     assert(lamp.cut.some(([i,j])=>Math.hypot(a-i*(fork?2.91:1.21),b-j*(fork?2.91:3.248))<1e-5));
    }
    lamp.matched=true;
   }
   g.dispose();
  }
 });
 assert(faces.length===12&&faces.every(v=>v.matched));
 assert.equal(tags.length,12,'a service grille on both sides of six ballasts');
 for(let i=0;i<8;i+=2){
  const [throat,lens]=faces.slice(i,i+2);
  assert.equal(throat.z,lens.z);
  assert.equal(throat.cut.filter(([x,z])=>lens.cut.some(([a,b])=>a===x&&b===z)).length,2,
   'each split opal must share both ends of its chord');
 }
}
// A baffle centred on either wing bank is opaque. Both corners
// of the cut must be inside the fast rejection interval in x and z.
for(const centre of wingLens.centres){
 const [dx,dz]=roomKeys.bridge.ray;
 for(const sign of [-1,1]){
  const y=wingLens.y+sign*wingLens.rise;
  const x=wingLens.x+dx*y;
  assert(159<x&&x<169&&Math.abs(centre+dz*y)>12+wingLens.half);
 }
 assert(bridgePaint.includes(String(centre)));
}
assert(bridgePaint.includes('float rise=(p.x-'+wingLens.x+')/'+roomKeys.bridge.ray[0]));
// Neither the receiver wing nor its shutters should clip on a
// print boundary. Invert the intervening step along the room ray.
for(const lens of [receiverLens,chartLens]){
 const {x,y,z,half,rise}=lens;
 assert(x===receiverLens.x&&rise===receiverLens.rise);
 const [u,v]=roomKeys.bridge.ray;
 for(const h of [y-rise,y+rise]){
  assert(x+u*h>152.6&&x+u*h<160);
  assert(Math.abs(z+v*h)-half>18&&Math.abs(z+v*h)+half<32);
 }
 const low='float ray=(p.x-'+x+')/'+u;
 assert(bridgePaint.includes(low));
 assert(bridgePaint.includes('vec4('+[z,y,half,lens.mitre].join(',')+')'));
 assert(!bridgePaint.split('vec3 bridgeLining')[1].includes(low));
}
assert(!bridgePaint.split('vec3 bridgeLining')[1].includes('float rise=(p.x-'));
const edge=optic.ends.map(x=>(x+roomKeys.bridge.ray[0]*optic.height).toFixed(3));
assert.equal(edge.length,canopy.length+1);
assert(bridgePaint.includes('p.x>'+edge[0]+'&&p.x<'+edge.at(-1)));
assert(bridgePaint.includes('p.x<'+edge[1]+'?vec2'));
const source=name=>readFileSync(new URL('../src/walk/'+name+'.js',import.meta.url),'utf8').replace(/\r\n/g,'\n');
for(const module of ['bridge-paint','hardware-ink','ship-print','atrium-paving']){
 const text=source(module);
 assert.doesNotMatch(text,/poolMask\([^)]*ceiling|float (?:cut|lightCut|shadow)=smoothstep/);
}
assert.match(source('ship-interior-finish'),/role==1\.&&N\.y<-\.55\)role=3\./);
assert.match(source('bay-fittings'),/for\(const z of outlets\)/);
// A lengthwise and a transverse row share a lens on the same post.
// The minimum-distance shortcut must not invent another at an
// intersection that doesn't have a fixture.
for(const id of ['apron','azimuth']){
 // Only the full rows use independent nearest-station lookups.
 const pairs=fittings[id].centres.filter(p=>id!=='apron'||!loadingSpots.includes(p));
 const xs=new Set(pairs.map(v=>v[0])),zs=new Set(pairs.map(v=>v[1]));
 assert.equal(xs.size*zs.size,new Set(pairs.map(p=>p.join(','))).size,id+' lamp bank is incomplete');
 assert(shipPrint.includes(poolMask(id)),id+' aperture missing from its room');
}
{
 // Trace a pair of blades and the pointer in the same coordinates
 // used to cut the floor ink. A reversed local Z reverses the long
 // and short edges of the asymmetric opening.
 const {sight:lamp}=fittings;
 const {aim,across,normal,deck,centre,xScale,zScale}=sightLamp();
 const kit=albumKit(0,null);
 bearingLamp(kit,castSheet(roomKeys.lounge,kit));
 const head=kit.finish(),{color,position}=head.geometry.attributes;
 const [[x,z]]=lamp.centres;
 for(const i of head.geometry.index.array){
  assert(position.getY(i)>4.9&&position.getY(i)<7.11,'Bearing lamp clearance');
 }
 const up=new Vector3(...normal);
 for(const [u,v,shade] of [[.41,-.24,'opal'],[-.51,.19,'opal'],[.215,lamp.stop+.19,'ocean'],
                           [.11,-lamp.limit-.11,'ocean'],[.246,.052,'key']]){
  const pt=new Vector3(x,lamp.height,z).addScaledVector(up,-.39);
  pt.addScaledVector(new Vector3(...aim),u).addScaledVector(new Vector3(...across),v);
  const [hit]=new Raycaster(pt,up,0,.49).intersectObject(head,false);
  assert(hit,'Missing bearing lamp surface');
  assert.equal(new Color().fromBufferAttribute(color,hit.face.a).getHex(),
   parseInt(paint[shade].slice(1),16),'Sight shutter at '+[u,v]);
  const [dx,dz]=deck(u,v).map((n,j)=>n-centre[j]);
  for(const [scale,d] of [[xScale,u],[zScale,v]])
   assert(Math.abs(dx*scale[0]+dz*scale[1]-d)<.00001);
 }
 assert(shipPrint.includes(poolMask('sight')));
}
{
 // Only occupied bays contribute. At either end the chair backs
 // turn with the seats while their shadows continue towards the bow.
 const room={id:'observation-lounge',y:26.3};
 const seat={room:room.id,station:'lounge',position:[186,room.y+.022,24]};
 const key=roomKeys.lounge,[dx,dz]=key.ray;
 const triangles=[];
 const sheet=castSheet(key,{add(g){
  const p=g.attributes.position;
  for(let i=0;i<g.index.count;i+=3)triangles.push([0,1,2].map(j=>{
   const v=g.index.getX(i+j);
   return [p.getX(v),p.getZ(v)];
  }));
 }});
 const ink=(x,z)=>triangles.some(t=>{
  const edges=t.map(([a,b],i)=>{
   const [c,d]=t[(i+1)%3];
   return (x-a)*(d-b)-(z-b)*(c-a);
  });
  return edges.every(e=>e>=-.00005)||edges.every(e=>e<=.00005);
 });
 watchSeats(sheet,room,[{...seat,room:'elsewhere'},{...seat,station:'dispatch'}]);
 assert(!triangles.length);
 for(const yaw of [0,Math.PI,Math.PI/2,-Math.PI/2,.78]){
  triangles.length=0;
  watchSeats(sheet,room,[{...seat,yaw}]);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  for(const j of [-1,1]){
   const x=186+.99*j*c,z=24-.99*j*s;
   assert(ink(x,z),'Missing chair contact');
   for(const edge of [-.404,.404])
    assert(ink(x+.31*s+edge*c+dx*1.03,z+.31*c-edge*s+dz*1.03),'Missing swept back');
  }
  assert(ink(186-.08*s,24-.08*c),'Missing table foot');
  assert(!ink(186-2*dx,24-2*dz),'Reversed cast');
 }
}
{
 // The arch is a pair of slotted lamps. Look up at every chord of
 // the housing and check both sides of the spine at its landing.
 const {centres:[[x,z]],span,sections,face,spread,offset,half}=fittings.mist;
 const w=span/sections,key=roomKeys.grow,[dx,dz]=key.ray;
 const kit=albumKit(0,null);
 collector(kit,castSheet(key,kit),null,{x:-115,y:0,z:-52.5175106});
 const head=kit.finish(),up=new Vector3(0,1,0);
 const {lines,ties,rib,halfWeb,post}=mistOptics();
 const spine=z=>Math.max(...lines.map(([m,b])=>m*z+b));
 const check=(t,h,u,stock,shade)=>{
  const from=new Vector3(x+u,2.54,z+t);
  const [hit]=new Raycaster(from,up,0,.86).intersectObject(head,false);
  assert(hit,'Missing collector at '+[t,u]);
  const tone=new Color().fromBufferAttribute(head.geometry.attributes.color,hit.face.a);
  assert.equal(tone.getHex(),parseInt(paint[stock].slice(1),16),'Collector finish at '+[t,u]);
  const landing=new Vector3(x+h*dx+u*spread,.2,z+t+h*dz);
  const local=landing.x-spine(landing.z);
  assert(Math.abs(local)<half*spread,'Collector aperture');
  const masked=Math.abs(local-rib)<halfWeb||ties.some(z=>Math.abs(z-landing.z)<post/2);
  assert.equal(masked,shade,'Collector cast at '+[t,u]);
 };
 const pool=poolMask('mist','floor','arch');
 assert(shipPrint.includes(pool));
 // All six chords support the same edge. Inverting the projection
 // using only the arch feet leaves a gap by each transverse strap.
 const feet=Array.from({length:sections+1},(_,i)=>mistFoot(-span/2+w*i));
 for(const [x,z] of feet){
  assert(Math.abs(spine(z)-x)<1e-6,'Collector chord folds behind the projected lip');
 }
 assert.equal(pools.find(p=>p.source==='mist').half[0],half*spread);
 for(let i=0;i<sections;i++){
  const a=-span/2+i*w,b=a+w,h=(mistTop(a)+mistTop(b))/2-face;
  check((a+b)/2,h,offset,'pine',true);
  for(const u of [-half*.7,half*.7]){
   check((a+b)/2,h,u,'opal',false);
   if(i%2===1&&i+1<sections)check(b,mistTop(b)-face,u,'key',true);
  }
 }
}
assert.equal(fittings.apron.centres.length,32);
// Even the outer corners of the oblique pools must fall in their
// own cell. Otherwise the nearest-station lookup cuts off the beam.
{
 const [u,v]=roomKeys.bay.ray.map(Math.abs),scale=1/(1+Math.hypot(1,u,v));
 const [w,d]=pools.find(k=>k.source==='apron').half;
 assert(workLamp.bar>0&&workLamp.bar<workLamp.half[1]);
 for(const [i,reach] of [w+u*(w*u+d*v)*scale,d+v*(w*u+d*v)*scale].entries()){
  const axis=[...new Set(fittings.apron.centres.map(c=>c[i]))].sort((a,b)=>a-b);
  if(i===0)assert(w+u*(w*u+d*v)*scale<6.5);
  if(i===1)for(const z of axis){
   if(loadingSpots.some(spot=>spot[1]===z))continue;
   const centre=z+workLamp.height*roomKeys.bay.ray[1];
   assert(Math.abs(centre)-reach>8.65,'task light spills inside hazard stripe');
  }
  for(let n=1;n<axis.length;n++)assert(2*reach<axis[n]-axis[n-1],'Overlap at '+axis[n]);
 }
}
assert(loadingSpots[0][1]===-loadingSpots[1][1]);
const [port,starboard]=loadingSpots.map(([x])=>(x-184).toFixed(6));
assert(shipPrint.includes('post.y<0.?'+port+':'+starboard+';'));
assert(shipPrint.includes('if(abs(post.x-station)<6.5)jump.y='+loadingSpots[1][1].toFixed(6)));
for(const [u] of fittings.apron.centres)for(const [x] of loadingSpots){
 if(u!==x)assert(Math.abs(u-x)>=13,'task light reaches next gantry');
}
for(const [x,z] of loadingSpots){
 assert(fittings.apron.centres.some(p=>p[0]===x&&Math.abs(p[1])>14));
 assert(fittings.apron.centres.some(p=>p[0]===x&&p[1]===z));
}
for(const [x,z] of fittings.apron.centres){
 assert.equal(keyAt(x,-35.7,z),roomKeys.bay);
 assert(Math.abs(z)>4.99,'lamp obstructs the rotor hoist');
}
assert.equal(keyAt(195,-35.7,-35.08),roomKeys.bay);
assert.doesNotMatch(source('destination-lights'),/Transfer \/ (nacelle spill|amber lane lights)/);
assert.match(source('bridge-fittings'),/const a of canopy/);
console.log('Floor-only pools with registered overhead fittings:',pools.map(p=>p.source).join(', '));

const floor=shipPrint.split('if(role==1.)')[1].split('}else if(role==3.)')[0];
const ceiling=shipPrint.split('if(role==3.)')[1].split('}else if(role==2.)')[0];
for(const [room,ground,roof] of [
 ['registered decks',floor,ceiling],
 ['bridge',bridgePaint.split('vec3 bridgeDeck')[1].split('vec3 bridgeLining')[0],bridgePaint.split('vec3 bridgeLining')[1].split('bool bridgePrint')[0]]
]){
 assert.match(ground,/deckPlates[(]/,room+' floor needs registered plate joints');
 assert.match(roof,/ruling[(]/,room+' ceiling needs a drawn structural return');
 assert.doesNotMatch(roof,/cutBeam[(]/,room+' ceiling cannot receive a pool');
}
const mess=ceiling.split('if(dining){')[1].split('if(garden){')[0];
assert.match(mess,/mix\(roof,dark,max\(nib,score\)\)/,'both edges of the serving press');
assert.match(mess,/ruling\(yoke/,'table joints stop at the coffer rim');
assert(luminance('custard')>luminance('pewter')&&luminance('custard')<luminance('opal'));
assert.match(ceiling.split('if(library){')[1],/mix\(canopy,dark,rule\)/,'reading vaults');
assert.match(bridgePaint,/float longitudinal=.*border[.]x.*distance[(]end,eye/);
assert.match(bridgePaint,/float across=.*border[.]y.*distance[(]crossPoint,eye/);

// A material branch may change local colour. It cannot short-circuit the
// final pass over the floor or repaint a ceiling after the coffer pass.
const timber=floor.split('if(library||dining){')[1].split('}else{')[0];
assert.equal(timber.replace(/\/\/[^\n]*/g,'').trim(),
 `paint=boardPrint(p.xz,pen,library?${rgb('ash')}:${rgb('beech')});`);
assert.equal(floor.split('boardPrint(').length,2,'one timber pass per guide');
const command=bridgePaint.split('bool bridgePrint(')[1];
assert.equal(command.split('bridgeLining(').length,2,'one lining pass for both ceiling heights');
assert.match(command,/if\(lobby\)\{[\s\S]*?p\.y=4\.;/);
assert.match(command,/lobby\?\.85:inkScale/);
assert.doesNotMatch(floor,/\breturn\b/);
assert.match(floor,/paint=deckPlates\(floorColour,p\.xz,1\.36\*inkScale,cameraPosition\.xz,!serviceDeck,!boundFloor\);\s*}\s*$/);
assert.match(floor,/bool boundFloor=abs\(p\.y\+11\.7\)<\.035&&p\.x>=229\.5&&p\.x<=247\.5&&abs\(p\.z\)<17\.5;/);
assert.match(floor,/if\(boundFloor\)[\s\S]*?\(y\+11\.694\).*cameraPosition\.y-y/);
assert.match(source('sign-array'),/e\.platePrint==='bonded'\)return \.9375;/);
assert.match(source('sign-array'),/vSignLayer\.y<\.8125,vSignLayer\.y<\.90625/);
assert.match(source('bridge-paint'),/max\(max\(edge,lid\),showHeads\?screw:0\.\)/);
// The extra layer code must keep both signs of the page index intact.
for(const layer of [-256,-1,0,255]){
 for(const [tag,access,heads] of [[.75,true,true],[.875,false,true],[.9375,false,false]]){
  const k=Math.fround(layer+tag),fraction=k-Math.floor(k);
  assert.equal(Math.floor(k),layer);
  assert.equal(fraction<.8125,access);
  assert.equal(fraction<.90625,heads);
 }
}
const reading=ceiling.split('if(library){')[1].split('}')[0];
assert.match(mess,/p.x-8.\)\/11./,'dining ties over the original table centres');
assert.match(mess,/abs\(uvRoom.y\)-7.5\)-2.5/,'return at each of four rows');
assert.match(mess,/x<13\.\?9\.:17\..*19\.8/,'covers orient to the four booth lamps');
assert.match(mess,/centre\.x=-11\.5/,'middle cover bridges 09 and 10');
assert.match(reading,/stacks\?2\.405:2\.4024/,'stack posts and reading shoes at 52% of 4.62 m');
assert.match(reading,/stacks\?9\.\*floor.*:12\.\*floor/,'stack and table spacings');
assert.match(reading,/stacks\?-9\.5:\(local\.y<10\.5\?8\.:13\.\)/,'one stack foot line and both reading rails');
assert.match(reading,/ruling\(joint-\.187/,'one continuous transverse return between both pitches');
assert.match(reading,/abs\(pier-2\.\)<=12\./,'no chopped clasp at the outboard wall');
assert.match(reading,/ruling\(end,ew,pen\)/,'registered shoes have an outer contour');
assert(reading.includes('mix(cloth,'+rgb('mist')),'library field must stay below the ash deck');
assert(luminance('vapour')<luminance('mist')&&luminance('mist')<luminance('ash'));
assert(shipPrint.includes('p.z> -70.78;'),'cover the reading aisle all the way to the raked sill');
assert.match(shipPrint,/stagger\*\(stacks\?6.6:11.\)/,'library stagger is a fraction of one board');
assert.match(mess,/mix\(steel,/,'the pressed rim surrounds each lamp');
for(const file of ['atrium-paving','atrium-light','hardware-ink']){
 assert.match(source(file),/deckPlates\(/,file+' skipped its plate joints');
}
assert.match(source('atrium-light'),/fineLine\(edge/);
assert.match(source('hardware-ink'),/abs\(cut-\.446\)/);
assert.equal(fittings.task.centres.length,10);
assert.match(source('bridge-fittings'),/of fittings.task.centres/);
assert.match(source('library-watch'),/of fittings.reader.centres.entries/);

assert.equal(fittings.grow.centres.length,20);
assert.equal(fittings.reader.centres.length,8);
// The three beams and their shadows lie on a single cut surface.
// Verify the assembled triangles rather than a screenshot or a lamp count.
{
 const {lamps,top,height}=fittings.reader;
 assert(lamps.length===3&&height>top);
 const samples=new Map(),ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,1);
 const mat=new MeshBasicMaterial();
 let area=0;
 readingDesk({swatch:(...a)=>a.join('/'),solid:(g,k)=>{
  const p=g.attributes.position,v=g.index.array;
  const a=new Vector3(),b=new Vector3(),c=new Vector3();
  for(let i=0;i<v.length;i+=3){
   a.fromBufferAttribute(p,v[i]);b.fromBufferAttribute(p,v[i+1]);c.fromBufferAttribute(p,v[i+2]);
   assert(Math.abs(a.y-top)<.00001);
   const normal=b.sub(a).cross(c.sub(a));
   assert(normal.y>0,'inverted desk panel');
   area+=normal.y/2;
  }
  if(!samples.has(k))samples.set(k,[]);
  samples.get(k).push(new Mesh(g,mat));
 }});
 assert(Math.abs(area-3.151*1.299)<.00001,'missing or doubled desk light');
 const check=(x,z,tone)=>{
  ray.ray.origin.set(x,top+.2,z);
  const found=[...samples].filter(([,faces])=>ray.intersectObjects(faces,false).length);
  assert.deepEqual(found.map(([k])=>k),[tone],x+','+z);
 };
 // The rail grazes the outer edge of the first desk lamp. Step
 // across that edge and back, without relying on a raster sample.
 const {slot,bar}=fittings.reader;
 const {centre,half}=shelfBeam(top);
 const deck=shelfBeam(0);
 assert(slot.height>bar&&bar>height);
 // The housing is on the aisle side of the arch pivot at z - .50.
 assert(-slot.shift[1]-.351/2>.5,'reading rail against arch pin');
 assert(source(slot.owner).includes('fittings.reader.slot'));
 assert(deck.centre[0]-deck.half[0]<-3.08&&deck.centre[1]+deck.half[1]>2.13,
  'a reader must see this beam cross both bindings');
 // With the card and three lamps clear, the same light clips the
 // desk corner. Never break the reading field into the next desk.
 const cut=centre[0]+half[0];
 assert(cut> -1.48&&cut< -1.);
 check(cut-.05,.63,'damask/0.75/0.25');
 check(cut+.05,.63,'blotter/0.27');
 const bulb=pools.find(p=>p.source==='reader');
 for(const [i,ray] of roomKeys.library.ray.entries()){
  const cap=i?2.5:6;
  assert(Math.abs(deck.centre[i])+deck.half[i]+.05<cap);
  assert(Math.abs(bar*ray)+bulb.half[i]+.05<cap);
  assert(Math.abs(deck.centre[i]-centre[i]-ray*top)<.000001);
 }
 for(const x of lamps){
  check(x,-.35,'damask/0.75/0.25');
  check(x+.2,.067,'damask/0.375/0.5');
  check(x,.63,x<cut?'damask/0.75/0.25':'blotter/0.27');
 }
 check(-.65,.19,'damask/0.5/0.5');
 check(.906,-.13,'damask/0.375/0.5');
 for(const list of samples.values())for(const m of list)m.geometry.dispose();
 mat.dispose();
}
assert.match(source('library-wheel'),/of fittings.exhibit.centres/);
assert.equal(fittings.exhibit.centres.length,2);
assert.equal(fittings.longTable.centres.length,2);
assert.deepEqual(fittings.windowBay.centres.map(p=>p[0]),[8,16,34,42]);
assert(fittings.windowBay.turned&&!fittings.longTable.turned);
for(const id of ['longTable','windowBay']){
 assert(shipPrint.split('#ifdef DINING_GALLERY')[1].split('#endif')[0].includes(poolMask(id,'floor','lamp')));
}
assert.deepEqual(fittings.supper.centres,[8,19,30,41].flatMap(x=>[-10,-5,5,10].map(z=>[x,44.39972+z])));
const rooms={dining:'dining-light',bridge:'bridge-fittings',bay:'bay-fittings',
 library:'library-watch',grow:'grow-fittings',lounge:'rim-seating',arrival:'hardware-ink',marine:'ship-marine-exhibition',
 promenade:'atrium-inlays',reclaim:'reclaim-belt',suit:'suit-lamp',screening:'screening-light'};
for(const [key,module] of Object.entries(rooms)){
 assert.ok(roomKeys[key],key+' needs a key');
 assert.ok(source(module).includes('roomKeys.'+key),module+' is missing its room key');
}
assert.equal(keyAt(-115,-35.7,-52.52),roomKeys.arrival);
assert.equal(keyAt(-100,-35.7,-75),roomKeys.arrival);
// The fig spans two decks. The lower return must not clip away the
// branch across the boarding aisle or separate it from its trunk.
{
 const {centre:[cx,cz],lip,sky}=gardenWell;
 const [dx,dz]=roomKeys.arrival.ray;
 for(const [u,h,v] of [[0,3.17,0],...figLeader.slice(4),...figLimbs[1]]){
  const x=-117.5+u+h*dx,z=-50.31751+v+h*dz;
  for(const [y,rx,rz] of [lip,sky])
   assert(Math.hypot((x-cx-dx*y)/rx,(z-cz-dz*y)/rz)<1,'Growing fork outside the light well');
 }
 // Inspect the clipped triangles. The final spray enters the
 // middle opening. None projects beyond either screen.
 let joined=false;
 concourseCasts({add(g){
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i);
   for(const [y,rx,rz] of [lip,sky])
    assert(Math.hypot((x-cx-dx*y)/rx,(z-cz-dz*y)/rz)<1.003,'Cast crosses the 48-sided return');
   const u=x-portal.x-dx*portal.y,v=z-portal.z-dz*portal.y;
   if(Math.abs(v)<portal.split&&Math.hypot(u/portal.halfX,v/portal.halfZ)<1)joined=true;
  }
  g.dispose();
 }});
 assert(joined,'The projected canopy has retreated from the boarding pool');
}
assert.equal(keyAt(-115,-31.7,-52.52),roomKeys.grow);
assert.equal(keyAt(0,-19.7,0),roomKeys.promenade);
const liner=source('hardware-ink');
// Both opals seen in the transfer glass sit on the same ceiling rail.
// Test the assembled fragment, including the cheap detail path. The hull
// glass must never receive the horizontal safety stripe.
{
 function glass(finish){
  const s={uniforms:{},fragmentShader:'#include <opaque_fragment>\n#include <colorspace_fragment>'};
  glazeArrival(s,finish,{w:0});
  return s.fragmentShader;
 }
 const passage=glass('partition'),hull=glass('window');
 assert(!hull.includes('float tape='));
 assert(passage.includes('float tape='));
 assert(passage.indexOf('float tape=')<passage.indexOf('if(uLounge.w>.5&&toEye.z'));
 const row=fittings.opal.centres.slice(4,6);
 assert.deepEqual(fittings.opal.glazing,row);
 assert.equal(row[0][1],row[1][1]);
 const {aperture:[radius],web,rib,spread}=fittings.opal;
 assert(rib+web/2<radius && row[0][0]+2*radius*spread<row[1][0]);
 assert(portal.chord>2*Math.sqrt(1-(portal.split/portal.halfZ)**2)*portal.halfX);
 const shift=Number(/rib=p.xy\+slope\*([\d.]+)/.exec(passage)[1]);
 assert(Math.abs(row[0][1]+shift-(-52.5175106+17))<.001);
 // Check liner ink against both sides of the intervening wall after the
 // walk widens the passage. A misregistration here only shows at a slant.
 const {b,cut}=passages.rooms.find(r=>r.id==='d02-launch-d-02');
 for(const z of [-29.817,-29.623]){
  const mapped=passageAxis(z,b[2],b[3],cut[2],cut[3]);
  assert(liner.includes(mapped.toFixed(5)),'Passenger assistance print is off the panel');
 }
}
const inlayStart=liner.indexOf('vec3 hallInlay(');
const inlayEnd=liner.indexOf('#endif\nvarying highp vec3 hardwarePoint',inlayStart);
assert(inlayStart>=0&&inlayEnd>inlayStart,'could not isolate the hall inlay shader');
const hall=liner.slice(inlayStart,inlayEnd);
const landing=liner.slice(liner.indexOf('if(height>-.04&&height<.078)'),liner.indexOf('}else if(height>3.04'));
assert(landing.includes('roomKeys.arrival.bounds[2]'));
assert.match(landing,/ink\.rgb=hallInlay\(q\);/);
assert.match(hall,/throughOculus\(q,stock\)/);
assert.match(hall,/inlayRose\(deck/);
assert.doesNotMatch(hall,/tile==|local\.r/,'do not sample the backing through the gaps in the inlay');
assert.doesNotMatch(source('hardware-ink'),/poolMask\('opal'/);
assert.doesNotMatch(shipPrint,/poolMask\('(grow|reader)'/);
for(const [id,point] of [['exhibit','deskLamp'],['reader','desk'],['supper','lamp'],['galley','lamp'],['galleyEnd','lamp'],['pastry','lamp'],['tureen','lamp'],['grow','rack']]){
 const mask=poolMask(id,'floor',point);
 assert(shipPrint.includes(mask));
 assert(!ceiling.includes(mask));
}
console.log(Object.keys(rooms).length,'room keys with distinct receivers and assigned casters pass');
