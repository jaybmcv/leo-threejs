import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {behindPressureWall} from '../src/walk/suit-benches.js';
import {screening} from '../src/walk/screening.js';
import {pressureBays} from '../src/walk/pressure-bays.js';
import {activity,gangwayFaces} from '../src/walk/gangway.js';
import {keyAt,roomKeys} from '../src/walk/light-sources.js';
import {inspectionLamp} from '../src/walk/suit-lamp.js';
import {bandOf} from '../src/walk/collision.js';
import {ROOM_ENTRY_HEIGHT} from '../src/v2/room-entries.js';
import passage from '../src/plan/desktop-passage-data.json' with {type:'json'};
import {doorFront} from '../src/walk/transit-sign-mounts.js';
import * as T from 'three';
import {mergeWayfindingSigns} from '../src/walk/sign-array.js';

globalThis.document={createElement:()=>createCanvas(512,128)};
const L=JSON.parse(readFileSync(process.argv[2]||'output/leo-interior-v02/layout.json','utf8'));
// The desktop cut is applied to the public layout before the sign pass.
for(const s of passage.rooms){
 const r=L.rooms.find(r=>r.id===s.id),d=r?.door;
 if(d?.width>0&&d.outward)Object.assign(d,doorFront(s,d));
}
const bands=new Map(L.decks.map(d=>[bandOf(d.y+.25),{deck:d.number}]));
let count=0;const doors=new Set(),bad=[],maps=new Set();
for(const {band,o,map,doors:ids,first} of gangwayFaces(L.rooms,bands)){
 maps.add(map);
 const {position:p,uv}=o.geometry.attributes;
 for(const n of uv.array)assert(n>0&&n<1);
 const ix=o.geometry.index;let ixAt=0;
 for(const [index,id] of ids.entries()){
  const r=L.rooms.find(r=>r.id===id);
  assert(!r.closed&&!r.openPlan);
  assert.equal(band.deck,r.deck);assert(!doors.has(id));doors.add(id);
  const {center:[x,y,z],outward:[nx,nz],width}=r.door;
  // Every triangle lies wholly outside the real clear volume.
  const end=first[index+1]??p.count;
  for(let i=first[index];i<end;i++){
   const dx=p.getX(i)-x,dz=p.getZ(i)-z;
   const shift=dx*nx+dz*nz;
   assert(shift>.043&&shift<.121,id+' wrong face');
  }
  let n=ixAt,stamped=0;
  for(;n<ix.count&&ix.getX(n)<end;n+=3){
   const u=[],v=[];
   for(let q=n;q<n+3;q++){
    const i=ix.getX(q);
    assert(i>=first[index]&&i<end);
    u.push((p.getX(i)-x)*nz-(p.getZ(i)-z)*nx);
    v.push(p.getY(i)-y);
   }
   const signed=(u[1]-u[0])*(v[2]-v[0])-(u[2]-u[0])*(v[1]-v[0]);
   // A reversed die disappears with backface culling enabled.
   if(Math.min(...v)>1.31&&Math.max(...v)<1.59){
    assert(signed>0,id+' reversed symbol');
    stamped+=signed/2;
   }
   if(Math.min(...u)<width/2&&Math.max(...u)>-width/2&&Math.min(...v)<ROOM_ENTRY_HEIGHT)bad.push(id);
  }
  assert(stamped>.01&&stamped<.04,id+' missing symbol or wrong scale');
  ixAt=n;
  count++;
 }
 assert.equal(ixAt,ix.count);
}
assert.deepEqual(bad,[]);
for(const [name,die] of [['Recovery garden & café',2],['Materials recovery',7],['Garden reading room',6],['Medical ward',0],['Canteen',2],['Farm-to-table restaurant',2],['Mission control',5]]){
 assert.equal(activity({kind:'new',name}),die,name);
}
for(const [id,die] of [['d16-childcare-6',7],['d16-dining-7',2],['d03-farm-1',1],['d16-library-2',6],['d20-navigation-1',5]])assert.equal(activity(L.rooms.find(r=>r.id===id)),die,id);
assert.equal(maps.size,1);
for(const id of ['d04-water-2','d20-navigation-1','neighborhood-4-dining'])assert(doors.has(id));
for(const id of ['d20-bridge-9','d16-arena-1','d02-hangar-9','d02-security-2','d05-aquarium-gallery','commons-1'])assert(!doors.has(id));
console.log(count+' corridor openings clear, one shared layer');
const deckRoots=new Map();
for(const [band,d] of bands){
 const g=new T.Group();g.userData.band=band;deckRoots.set(band,g);
 for(let i=0;i<14;i++){
  const map=new T.CanvasTexture(createCanvas(32,8));
  const ink=map.image.getContext('2d');
  ink.fillStyle='#162d3b';ink.fillRect(0,0,32,8);
  ink.fillStyle='#f7d39c';ink.fillRect(2,2,12,4);
  const m=new T.Mesh(new T.PlaneGeometry(3,.75),new T.MeshBasicMaterial({map,side:i%2?T.FrontSide:T.DoubleSide}));
  m.position.y=L.decks[d.deck-1].y+2.88;
  if(i===0||i===2){
   m.rotation.y=Math.PI/2;
   m.userData.desktopTransitMount=(i===0?'forward':'aft')+'_stairs_-1';
  }
  m.name='V2_wayfinding';g.add(m);
 }
}
const cases=gangwayFaces(L.rooms,deckRoots);
const array=mergeWayfindingSigns(deckRoots.values(),{cases,maxLayers:256});
assert.equal(array.proof.signs,280);
assert.equal(array.proof.thresholds,count);
assert.equal(array.proof.layers,281);
assert.equal(array.proof.arrays,2);
// Each forward plate, including the one at layer zero, sorts above
// the two mullions. The remaining layers and portal cases stay plain.
const tagged=[];
for(const m of array.root.children){
 const {position,signLayer}=m.geometry.attributes;
 for(const material of m.material)assert.equal(material.onBeforeCompile.keepsGeometry,true);
 for(let i=0;i<position.count;i++){
  assert.ok(signLayer.getX(i)>=0);
  if(Math.abs(position.getX(i)-.025)<1e-5)tagged.push(signLayer.getX(i));
 }
}
assert.equal(tagged.length,deckRoots.size*4);
assert.deepEqual(tagged.slice(0,4),[0,0,0,0]);
assert.equal(new Set(tagged).size,deckRoots.size);
const drawn=()=>array.root.children.reduce((n,m)=>n+m.geometry.groups.reduce((n,q)=>n+q.count,0),0);
assert.equal(drawn(),280*6+cases.reduce((n,c)=>n+c.o.geometry.index.count,0));
for(const g of deckRoots.values())g.visible=false;array.update();assert.equal(drawn(),0);
for(const g of deckRoots.values())g.visible=true;array.update();
assert.equal(drawn(),280*6+cases.reduce((n,c)=>n+c.o.geometry.index.count,0));
console.log('Combined signs fit the same draw runs. Hidden decks draw nothing.');

// A second source of enamel must not create an extra sign run or mistake
// the freight gate and the emergency passage for suit-up chambers.
globalThis.Path2D=Path2D;
const lockRoom=L.rooms.find(r=>r.id==='d02-airlock-3');
assert(lockRoom?.frame?.origin);
// Six rooms, two partitions each, seven places along each bench. The
// original picker must still have its full reach everywhere inside.
function testPressureSide(frame){
 const {origin:[cx,,cz],yaw}=frame;
 const a=Math.sin(yaw),b=Math.cos(yaw);
 const point=(u,w)=>({x:cx+a*u-b*w,z:cz+b*u+a*w});
 let count=0;
 for(const centre of [-10,10])for(const row of [12,-2,-16]){
  for(const hand of [-1,1])for(let i=-3;i<=3;i++){
   const z=row+i*.65;
   const seat={kind:'sit',room:lockRoom.id,point:point(centre+3.35*hand,z)};
   const stand=u=>point(centre+u*hand,z);
   for(const u of [1.85,2.86,3.35,3.75])assert(!behindPressureWall(seat,stand(u),frame));
   for(const u of [4.35,4.84])assert(behindPressureWall(seat,stand(u),frame));
   assert(!behindPressureWall({...seat,room:'d02-other'},stand(4.35),frame));
   assert(!behindPressureWall({...seat,kind:'lie'},stand(4.35),frame));
   assert(!behindPressureWall({...seat,point:point(centre+3.35*hand,z+44)},stand(4.35),frame));
   count++;
  }
 }
 assert.equal(count,84);
}
testPressureSide(lockRoom.frame);
testPressureSide({origin:[-12,0,46],yaw:.45});
assert.deepEqual(pressureBays(L.rooms.filter(r=>r!==lockRoom),deckRoots),[]);
const lockBand=deckRoots.get(bandOf(lockRoom.y+.25));
const [cx,y,cz]=lockRoom.frame.origin;
// Every raised tray belongs to exactly one inspection lens. Compare the
// actual two sets of submitted vertices in each bay on each client.
function checkInspectionLens(caps,grounds){
 const {x,z,y,tray,rim}=inspectionLamp,key=roomKeys.suit;
 assert.equal(caps.size,6);
 assert.equal(grounds.size,6);
 const normalise=values=>values.map(([u,v])=>u.toFixed(3)+':'+v.toFixed(3)).sort();
 for(const [id,points] of caps){
  const [bay,row]=id.split('/').map(Number);
  const ox=bay*10,oz=12-14*row;
  const top=points.slice(0,8),low=grounds.get(id).slice(0,8);
  assert.equal(points.length,8);assert.equal(grounds.get(id).length,8);
  assert.deepEqual(normalise(top),normalise(rim.map(([u,v])=>[x+u,z+v])));
  const expected=top.map(([u,v])=>[u+key.ray[0]*(y-tray),v+key.ray[1]*(y-tray)]);
  assert.deepEqual(normalise(low),normalise(expected));
  assert.equal(keyAt(cx+ox,key.y,cz+oz),key);
  assert.equal(keyAt(cx+ox,key.y-.08,cz+oz),undefined);
  for(const [u,v] of low)assert(Math.abs(u)<3.04&&Math.abs(v)<4.2);
 }
}
for(const compact of [false,true]){
 const equipment=pressureBays(L.rooms,deckRoots,compact);
 const trunks=new Set(),services=new Set();
 const spans=new Set(),pockets=new Set();
 const caps=new Map(),grounds=new Map();
 const pads=new Set(),cards=new Set();
 const fronts=new Set(),ends=new Set(),visors=new Set();let pair=0;
 const masters=new Set(),doors=new Set(),profiles=new Set(),shoes=new Set(),meters=new Set();
 for(const {band,map,side,o} of equipment){
  assert.equal(band,lockBand);
  assert.equal(side,compact?T.DoubleSide:T.FrontSide);
  assert.equal(map.image.width,512);assert.equal(map.image.height,128);
  masters.add(map);
  for(const v of o.geometry.attributes.uv.array)assert(v>0&&v<1);
  const g=o.geometry,{position:p}=g.attributes;
  // Vertices are shared by all triangles of a lens, in rim order.
  for(let i=0;i<p.count;i++){
   const h=p.getY(i)-y;
   const table=Math.abs(h-inspectionLamp.y)<1e-4?caps:
    Math.abs(h-inspectionLamp.tray-.003)<1e-4?grounds:null;
   if(!table)continue;
   const x=p.getX(i)-cx,z=p.getZ(i)-cz,bank=Math.sign(x),row=Math.round((12-z)/14),id=bank+'/'+row;
   if(!table.has(id))table.set(id,[]);
   table.get(id).push([x-10*bank,z-(12-14*row)]);
  }
  for(let i=0;i<g.index.count;i+=3){
   const vs=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,g.index.getX(i+j)).sub(new T.Vector3(cx,y,cz)));
   const [a,b,c]=vs,normal=b.clone().sub(a).cross(c.clone().sub(a));
   assert(normal.lengthSq()>1e-14,'collapsed pressure plate');
   const x=(a.x+b.x+c.x)/3,z=(a.z+b.z+c.z)/3;
   assert(vs.every(v=>Math.abs(v.x)>5.8),'keep the centre aisle clear');
   // Air lines stay on the header side of the pressure walls.
   // Only the lines bridge the gaps. At standing height the locks
   // keep the clearance of the existing sign cases.
   const dist=Math.abs(x);
   if(dist<6&&dist>5.81&&a.y>=2.98){
    if(Math.abs(a.y-3.128)<1e-4){
     assert(normal.x*x<0&&vs.every(v=>v.y>3.12&&v.y<3.16));
     trunks.add(Math.sign(x));
    }
   }
   if(Math.abs(a.y-2.207)<1e-4&&dist>5.96&&dist<5.97){
    const rank=Math.round((12-z-2.92)/14);
    assert(rank>=0&&rank<3&&normal.x*x<0);
    assert(vs.every(v=>Math.abs(v.z-(12-rank*14-2.92))<.88));
    services.add(Math.sign(x)+'/'+rank);
   }
   if(dist<6&&a.y<2.6){
    assert(vs.every(v=>Math.abs(v.x)>5.92));
   }
   if(Math.abs(Math.abs(x)-6)<.08&&a.y>1.35)profiles.add(Math.sign(x)+':'+Math.round((12-z)/14));
   if(normal.z&&Math.abs(a.y-2.431)<.0001)doors.add(Math.sign(x)+':'+Math.round(z));
   // The open span is on the lintel, the two plate faces on
   // the back of the pockets. The number on the street stays lit.
   if((Math.abs(a.y-2.444)<1e-4||Math.abs(a.y-2.046)<1e-4)&&normal.z){
    const row=Math.round((12-z)/14),dz=z-(12-14*row),bank=Math.sign(x);
    assert([0,1,2].includes(row));
    const id=[bank,row,Math.sign(dz)].join('/');
    if(a.y>2.4){
     assert(normal.z*dz<0&&Math.abs(Math.abs(dz)-4.28)<1e-4);
     spans.add(id);
    }else{
     assert(normal.z<0&&Math.abs(dz-4.4*Math.sign(dz)+.13)<1e-4);
     assert(vs.every(v=>v.x-bank*10< -2.2&&v.x-bank*10> -3.42));
     pockets.add(id);
    }
   }
   if(normal.z&&Math.abs(a.y-1.406)<1e-4){
    assert(normal.z>0&&vs.every(p=>Math.abs(p.x-(Math.sign(x)*10-1.72))<.141),'dial on existing panel');
    const dz=z-(12-14*Math.round((12-z)/14));
    assert(Math.abs(dz-4.4*Math.sign(dz)-.302)<1e-4,'panel positive face');
    meters.add(Math.sign(x)+':'+Math.round(z));
   }
   if(Math.abs(x)>14.24&&Math.sign(x)*15-x>.36){
    const bank=Math.sign(x),axis=15*bank;
    const slot=Math.round((20-z)/4),mid=20-4*slot;
    assert(vs.every(p=>Math.abs(p.z-mid)<.748&&p.y>=.145&&p.y<=2.45));
    assert.equal(Math.sign(normal.x),-1);
    const depth=axis-x;
    if(depth>.45){
     // Only the existing helmet protrudes into the visitor's reach.
     assert(vs.every(v=>Math.abs(Math.hypot(axis-.5-v.x,v.y-2,v.z-mid)-.232)<.00001));
     visors.add(bank+':'+slot);
    }else assert(depth>.403&&depth<.44);
   }else if(Math.abs(x)>14.39){
    const bank=Math.sign(x),axis=15*bank;
    const slot=Math.round((20-z)/4),dz=z-(20-4*slot);
    // There is no fitting in the 2.4 m gaps between lockers. Keep
    // the gloves, lever and address within the existing hardware.
    assert(slot>=0&&slot<11);
    assert(vs.every(p=>Math.abs(p.z-(20-4*slot))<.811&&p.y>.1&&p.y<2.445));
    if(normal.x){
     assert(normal.x>0&&x-axis>.403&&x-axis<.443);
     fronts.add(bank+':'+slot);
     if(x-axis>.427){
      assert(bank===-1&&slot===4&&a.y>1.16&&a.y<1.82);
      pair++;
     }
    }else{
     assert(normal.z*dz>0&&Math.abs(dz)>.8);
     ends.add([bank,slot,Math.sign(dz)].join('/'));
    }
   }
   // All twelve usable seats retain their original 5 m x 600 mm
   // edge, its wall and the open space between the two sockets.
   const row=Math.round((12-z)/14),u=x-Math.sign(x)*10;
   if(Math.abs(z-(12-14*row))<2.55&&Math.abs(u)>3.01&&Math.abs(u)<3.801&&a.y>=.14&&a.y<1.6){
    const side=Math.sign(u),id=[Math.sign(x),row,side].join('/');
    assert(row>=0&&row<3);
    for(const v of vs){
     const depth=side*(v.x-10*Math.sign(x));
     assert(Math.abs(v.z-(12-14*row))<2.501);
     if(v.y<.56)assert(depth>3.037&&depth<3.65);
     else assert(v.y>1&&depth>=3.629&&depth<3.801);
    }
    if(Math.abs(a.y-.547)<1e-4){
     assert(normal.y>0);
     pads.add(id+'/'+Math.round((z-(12-14*row))/1.64));
    }
    if(Math.abs(a.y-1.48)<1e-4){
     assert(normal.x*side<0);
     // Level seated view. The 844 x 390 stick ends at 145 and
     // Stand up starts at 612. A 62 degree field and 330 mm setback.
     for(const p of vs){
      const lateral=side*(p.z-(12-14*row));
      const px=422+195*lateral/((.33-.016)*Math.tan(31*Math.PI/180));
      assert(px>150&&px<602,'diagram clears both phone controls');
     }
     cards.add(id);
    }
   }
   if(normal.y)assert(vs.every(v=>v.y>.025),'a plate is under the finished liner');
   if(Math.abs(a.y-.032)<1e-4){
    const centre=12-14*Math.round((12-z)/14),u=x-Math.sign(x)*10;
    assert(normal.y>0&&Math.abs(u)>1.2&&Math.abs(u)<1.46);
    assert(Math.abs(z-centre)>4.58&&Math.abs(z-centre)<5.5,'approach faces out');
    shoes.add([Math.sign(x),centre,Math.sign(z-centre),Math.sign(u)].join('/'));
   }
   if(vs.some(v=>Math.abs(Math.abs(v.x)-10)<1.48))
    assert(vs.every(v=>v.y>=2.39)||vs.every(v=>v.y<.13),'keep the 3 m passage open');
  }
 }
 assert.equal(trunks.size,2);assert.equal(services.size,6);
 assert.equal(spans.size,12);assert.equal(pockets.size,12);
 assert.equal(profiles.size,6);
 assert.equal(doors.size,12);
 assert.equal(shoes.size,24);
 assert.equal(meters.size,12);
 checkInspectionLens(caps,grounds);
 assert.equal(visors.size,22);
 assert.equal(pads.size,36);assert.equal(cards.size,12);
 assert.equal(fronts.size,22);assert.equal(ends.size,44);
 assert(pair>8,'both pressure gloves and their clip');
 assert.equal(equipment.length,masters.size);
 // The previous merge hid the source planes. Replay the same 280 placements.
 for(const g of deckRoots.values())for(const o of g.children)o.visible=true;
 const desks=screening(L.rooms,deckRoots,compact);
 const marks=mergeWayfindingSigns(deckRoots.values(),{cases:[...cases,...equipment,...desks],maxLayers:256});
 if(compact)phonePlates([...equipment,...desks]);
 assert.equal(marks.proof.signs,280);
 assert.equal(marks.proof.meshes,array.proof.meshes);
 assert.equal(marks.proof.layers,array.proof.layers+masters.size+desks.length);
 assert.equal(marks.proof.thresholds,count);
 assert.equal(marks.root.children.reduce((n,m)=>n+m.geometry.groups.length,0),array.root.children.reduce((n,m)=>n+m.geometry.groups.length,0));
}
console.log('Six bay sides and twelve pressure headers on the existing desktop and phone sign runs.');

// Leave all 280 native signs intact until the final mobile slice.
// The late merge may allocate an atlas, never another mesh or draw.
function phonePlates(parts){
 const groups=[...deckRoots.values()];
 const restore=()=>{for(const g of groups)for(const o of g.children)o.visible=true;};
 restore();
 const late=mergeWayfindingSigns(groups,{latePrint:true,maxLayers:256});
 const m=late.root.children.find(m=>m.material[0].side===T.DoubleSide);
 const geom=m.geometry,material=m.material[0];
 const shader={uniforms:{},vertexShader:'#include <uv_vertex>',fragmentShader:'#include <map_fragment>'};
 material.onBeforeCompile(shader);
 const {signArray,roomPages}=shader.uniforms;
 assert.equal(roomPages.value,signArray.value);
 // Core boards read both ways. Wing stairs have two independent
 // front faces. Room fronts joining the array below must not inherit
 // the back print, even when they use layer zero.
 for(const mesh of late.root.children){
  const mat=mesh.material[0],core=mat.side===T.DoubleSide;
  const sh={uniforms:{},vertexShader:'#include <uv_vertex>',fragmentShader:'#include <map_fragment>'};
  mat.onBeforeCompile(sh);
  assert.equal(sh.fragmentShader.includes('!gl_FrontFacing'),core);
  assert.equal(sh.fragmentShader.includes('8.*vSignLayer.y-vMapUv.x'),core);
  for(const layer of mesh.geometry.attributes.signLayer.array){
   if(!core){assert.equal(layer%1,0);continue;}
   const back=u=>(layer%1)*8-u;
   assert.equal(back(14/32),2/32);
   assert.equal(back(2/32),14/32);
   assert(back(.9)<0,'empty end clamps to the unlettered border');
  }
 }
 const draws=()=>late.root.children.reduce((n,m)=>n+m.geometry.groups.length,0),was=draws();
 const generator=late.addPrint(parts),other=groups.find(g=>g!==parts[0].band);
 let slices=0;
 while(!generator.next().done){
  assert.equal(m.geometry,geom);
  assert.equal(roomPages.value,signArray.value);
  other.visible=!!(slices++%2);
  late.update();
 }
 assert(slices>2);
 assert.notEqual(m.geometry,geom);
 assert.equal(m.material[0],material);
 assert.notEqual(roomPages.value,signArray.value);
 assert.equal(roomPages.value.image.depth,parts.length);
 assert.equal(late.proof.meshes,array.proof.meshes);
 other.visible=true;late.update();
 assert.equal(draws(),was);
 const g=m.geometry,ids=g.index.array;
 const indices=parts.reduce((n,e)=>n+e.o.geometry.index.count,geom.index.count);
 assert.equal(ids.length,indices);
 assert.equal(g.groups.reduce((n,r)=>n+r.count,0),indices);
 for(const key of ['position','uv','signLayer']){
  const v=g.attributes[key].array,base=geom.attributes[key].array;
  assert.deepEqual(v.subarray(0,base.length),base);
 }
 const words=g.attributes.signLayer.array;
 let j=geom.attributes.position.count,n=0;
 for(const [i,e] of parts.entries()){
  const v=e.o.geometry.attributes.position;
  assert.deepEqual(g.attributes.position.array.subarray(3*j,3*(j+v.count)),v.array);
  assert.deepEqual(g.attributes.uv.array.subarray(2*j,2*(j+v.count)),e.o.geometry.attributes.uv.array);
  assert(words.subarray(j,j+v.count).every(a=>Math.floor(a)===-1-i&&a-Math.floor(a)===(e.printed ? .5 : 0)));
  j+=v.count;
  n+=e.o.geometry.index.count;
 }
 assert.equal(j,words.length);
 assert(ids.every(a=>a<j));
 parts[0].band.visible=false;
 late.update();
 const hidden=g.groups.map(a=>({...a}));
 for(const {start,count} of g.groups)assert(ids.subarray(start,start+count).every(i=>words[i]>=0));
 parts[0].band.visible=true;
 late.update();
 assert.equal(draws(),was);
 assert.equal(n,Array.from(ids).filter(k=>words[k]<0).length);
 assert(late.addPrint(parts).next().done);
 assert.equal(m.geometry,g);
 // The original sign array can still supply its first upload. Only
 // the finished copy stops owning CPU buffers, one upload at a time.
 assert(g.boundingBox&&g.boundingSphere);
 const xyz=g.attributes.position,p=new T.Vector3();
 for(let i=0;i<xyz.count;i++){
  p.fromBufferAttribute(xyz,i);
  assert(g.boundingBox.containsPoint(p)&&g.boundingSphere.containsPoint(p));
 }
 const before=g.groups.map(a=>({...a}));
 for(const a of [...Object.values(g.attributes),g.index]){
  const count=a.count;
  assert(a.array);a.onUploadCallback();
  assert.equal(a.array,null);
  assert.equal(a.count,count);
 }
 assert(geom.index.array&&geom.attributes.position.array);
 for(const e of parts)assert(e.o.geometry.index.array&&e.o.geometry.attributes.position.array);
 parts[0].band.visible=false;late.update();
 assert.deepEqual(g.groups,hidden);
 parts[0].band.visible=true;late.update();
 assert.deepEqual(g.groups,before);
 assert.equal(draws(),was);
}
