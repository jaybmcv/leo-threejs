import assert from 'node:assert/strict';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {cabinPrivacy} from '../src/v2/cabin-privacy.js';
import {addressCabins} from '../src/walk/cabin-addresses.js';
import {trimPhoneCabinSlots} from '../src/walk/cabin-slots.js';
import {fitCabinInstruments,cabinInstrumentSteps} from '../src/walk/cabin-instruments.js';

globalThis.document={createElement:()=>createCanvas(1,1)};

function exerciseInstruments(){
 const rows=[];
 for(const hand of [1,-1])for(const size of ['single','twin']){
  const template=size+'-'+hand+'-atrium';
  const obj=new T.InstancedMesh(new T.BoxGeometry(.025,.42,.72),new T.MeshBasicMaterial(),2);
  obj.name='Cabin_v2_fit_Residential_cabin_screen';
  const all=[new T.Matrix4(),new T.Matrix4().makeTranslation(60,0,0)];
  obj.userData={template,cabins:true,near:{all}};
  // A phone visitor can already be in a cabin during the last slice.
  obj.count=1;
  rows.push(obj);
 }
 const art=rows[0].clone(),other=rows[0].clone();
 art.material=new T.MeshBasicMaterial({map:new T.Texture()});
 other.name='Cabin_v2_fit_Residential_oak';
 art.userData=other.userData=rows[0].userData;
 const original=art.geometry;
 for(const phone of [false,true]){
  const staged=rows.map(o=>{const a=o.clone();a.userData=o.userData;return a});
  let turns=0;
  for(const _ of cabinInstrumentSteps(staged,phone)){
   turns++;
   for(const [i,o] of staged.entries())assert.equal(o.geometry,rows[i].geometry,'never show an unfinished group');
  }
  assert(turns>=staged.length+(phone?5:2));
  for(const [i,o] of staged.entries())assert.notEqual(o.geometry,rows[i].geometry);
  const members=rows.map(o=>{const a=o.clone();a.userData=o.userData;return a});
  fitCabinInstruments([...members,art,other],phone);
  const mat=members[0].material;
  assert.equal(mat.map.image.width,phone?512:1536);
  assert.equal(mat.map.image.height,phone?768:1536);
  for(const o of members){
   assert.equal(o.material,mat);
   assert.equal(o.count,1);
   assert(o.boundingBox.max.x>58);
   const g=o.geometry,twin=o.userData.template.startsWith('twin');
   const sign=o.userData.template.includes('--')?-1:1;
   assert(g.index.count/3<320);
   const {position:a,uv,normal}=g.attributes;
   // Test the two different original headboard depths. The back
   // patch must clear the existing shell without floating in space.
   const depth=phone ? .1048/2 : .12*(.145+.67/2);
   const reach=phone?[[0,1,0,-1.32,.819,-2.55]]:[];
   // Fixed plates follow the two opposing walls. The moving door at
   // z=1.48 and the freestanding furniture keep their own geometry.
   if(phone)reach.push([1,0,0,-.812,1.1,2.75],[0,0,-sign,-1.21,1.1,2.104],[-1,0,0,.394,1.225,2.39]);
   for(const [nx,ny,nz,x,y,z] of reach){
    const mid=new T.Vector3(),pt=new T.Vector3();
    let found=0;
    for(let j=0;j+3<a.count;j+=4){
     mid.setScalar(0);
     for(let i=j;i<j+4;i++)mid.add(pt.fromBufferAttribute(a,i));
     if(mid.multiplyScalar(.25).distanceTo(pt.set(x,y,z*sign))>.0001)continue;
     assert(new T.Vector3().fromBufferAttribute(normal,j).distanceTo(pt.set(nx,ny,nz))<.00001);
     found++;
    }
    assert.equal(found,1,'one outward-facing inlay on its support');
   }
   let pockets=0;
   for(let j=0;j+3<a.count;j+=4){
    if(Math.abs(a.getY(j)-.636)>.0001)continue;
    assert.equal(normal.getZ(j),-sign);
    const gap=-sign*a.getZ(j)-1.64-depth;
    assert(gap>.003&&gap<.01,'outside the upholstery on either ship');
    pockets++;
   }
   assert.equal(pockets,twin?2:1);
   if(phone){
    const points=[0,0];
    for(let j=0;j<a.count;j++){
     const x=a.getX(j);
     if(Math.abs(x+.808)<.0001&&Math.abs(a.getZ(j)*sign-2.75)<.16&&normal.getX(j)>.99)points[0]++;
     if(Math.abs(x-.386)<.0001&&Math.abs(a.getZ(j)*sign-2.39)<.07&&normal.getX(j)<-.99)points[1]++;
    }
    assert(points.every(n=>n>10),'the inlays point out into the passage');
   }
   // The clips, intake and four sweeps must leave the floorplan,
   // original light rails and low outboard returns alone.
   let lid=0,shower=0;
   for(let j=0;j+3<a.count;j+=4){
    if(a.getY(j)<3)continue;
    for(let pt=j;pt<j+4;pt++){
     assert.equal(normal.getY(pt),-1);
     assert(Math.abs(a.getY(pt)-3.393)<.0001);
     assert(Math.abs(a.getX(pt))<=1.4111&&Math.abs(a.getZ(pt))<=3.6201);
     for(const t of [uv.getX(pt),uv.getY(pt)])assert(t>0&&t<1);
    }
    lid+=Math.abs((a.getX(j+1)-a.getX(j))*(a.getZ(j+2)-a.getZ(j)));
   }
   assert(Math.abs(lid-(phone?2.822*7.24:0))<1e-5);
   for(let j=0;j<a.count;j++){
    if(a.getY(j)>3)continue;
    if(phone&&Math.abs(a.getY(j)-.643)<.0001&&normal.getY(j)>.99){
     const x=a.getX(j);
     assert(twin||x<0);
     assert(Math.abs(Math.abs(x)-1.055)<.482&&Math.abs(a.getZ(j)*sign+.2)<.669);
     continue;
    }
    const z=sign*a.getZ(j);
    if(z>3.15&&a.getX(j)>.85){
     // Entire back plate fits between the shower pipe and the wall.
     // No change to the tray floor or protrusion past the showerhead.
     assert(a.getX(j)<1.346&&z>3.154&&z<3.221);
     assert(a.getY(j)>.509&&a.getY(j)<2.191);
     if(normal.getZ(j)*sign<-.99){
      assert(Math.abs(z-3.155)<1e-5);
      assert(uv.getX(j)>0&&uv.getX(j)<1&&uv.getY(j)>0&&uv.getY(j)<1);
      shower++;
     }
     continue;
    }
    const inside=z>1.45&&phone;
    assert(Math.abs(a.getX(j))>(inside ? .38 : .5),'inside the existing cases');
    assert(inside||(sign*a.getZ(j)<-1.48||Math.abs(a.getX(j))>1.57),'all plates at their mounts');
    assert(a.getY(j)>(inside?0:.6)&&a.getY(j)<(inside?2.46:2.06));
    assert(inside||!(!twin&&a.getX(j)>0),'no absent bed');
    for(const t of [uv.getX(j),uv.getY(j)])assert(t>0&&t<1);
   }
   assert.equal(shower,4,'one feed panel behind the rail');
   for(let j=0;j+3<a.count;j+=4){
    if(a.getX(j)>0&&a.getX(j)<.39||uv.getX(j)===uv.getX(j+1)||Math.abs(normal.getY(j))>.9)continue;
    // A reader on either hand sees the drawing right way up.
    const right=new T.Vector3().fromBufferAttribute(a,j+1).sub(new T.Vector3().fromBufferAttribute(a,j));
    const towards=new T.Vector3().fromBufferAttribute(normal,j);
    assert(right.cross(new T.Vector3(0,1,0)).dot(towards)>0);
   }
  }
  assert.equal(new Set(members.map(m=>m.geometry)).size,4);
  for(const o of [art,other])assert.equal(o.geometry,original);
 }
}

function verifyAisle(){
 for(const hand of [1,-1])for(const phone of [false,true]){
  const o=new T.InstancedMesh(new T.BoxGeometry(.85,.014,4.7),new T.MeshStandardMaterial(),1);
  o.name='Cabin_v2_fit_Residential_carpet_polished';
  o.userData={cabins:true,template:'single-'+hand+'-atrium'};
  fitCabinInstruments([o],phone);
  const g=o.geometry,v=g.attributes.position,n=g.attributes.normal;
  const {min,max}=g.boundingBox;
  assert(Math.abs(min.y-.002)<1e-6&&Math.abs(max.y-.016)<1e-6);
  assert(Math.abs(.5*(min.z+max.z)+hand*.1)<1e-6);
  let area=0;
  for(let i=0;i<v.count;i+=4){
   if(n.getY(i)<.99)continue;
   for(let j=i;j<i+4;j++){
    assert(Math.abs(v.getY(j)-.016)<1e-6);
    assert(Math.abs(v.getX(j))<.42501&&Math.abs(v.getZ(j)+hand*.1)<2.35001);
   }
   area+=Math.abs((v.getX(i+1)-v.getX(i))*(v.getZ(i+2)-v.getZ(i)));
  }
  assert(Math.abs(area-.85*4.7)<1e-6);
 }
}
verifyAisle();
function verifyLightCases(){
 const rows=[],custom=[];
 for(const size of ['twin','single'])for(const hand of [1,-1])for(const frame of ['graphite','navy_felt']){
  const base=frame==='graphite',n=size==='twin'?2:1;
  const names=base?['desk_leg','desk_leg','wardrobe',...Array(4).fill('wardrobe_vent')]:['desk_chair_back','desk_chair_seat'];
  for(let i=0;i<n;i++)names.push(...(base?['bed_base','bedside_controls']:['bed_cover','upholstered_headboard']));
  const g=new T.BoxGeometry();
  const o=new T.InstancedMesh(g,new T.MeshStandardMaterial(),1);
  o.name='Cabin_v2_fit_Residential_'+frame+'_polished';
  o.userData={template:size+'-'+hand+'-atrium',cabins:true};
  g.userData.finishParts=names.map((name,i)=>({name:'Cabin_v2_'+name,count:36,start:i*36}));
  if(!base&&n===1){custom.push(o);continue;}
  rows.push({o,g,base,hand,n,names});
  const other=o.clone(),art=o.clone();
  other.geometry=g.clone();
  other.geometry.userData={finishParts:g.userData.finishParts.map(p=>({...p}))};
  other.geometry.userData.finishParts[0].name='Cabin_v2_custom';
  art.material=new T.MeshStandardMaterial({map:new T.Texture()});
  custom.push(other,art);
 }
 const all=rows.map(r=>r.o);
 fitCabinInstruments(all,false);
 for(const {o,g} of rows)assert.equal(o.geometry,g,'the desktop keeps the original finish');
 const saved=custom.map(o=>o.geometry);
 fitCabinInstruments([...all,...custom],true);
 custom.forEach((o,i)=>assert.equal(o.geometry,saved[i]));
 for(const {o,g,hand,base,n,names} of rows){
  const a=o.geometry;
  assert.notEqual(a,g);
  assert.equal(o.material,all[0].material);
  assert.equal(a.index.count,36*names.length);
  const pos=a.attributes.position,points=new T.Vector3();
  const centres=[];
  for(let j=0;j<pos.count;j+=24){
   const box=new T.Box3();
   for(let i=j;i<j+24;i++)box.expandByPoint(points.fromBufferAttribute(pos,i));
   const at=box.getCenter(new T.Vector3());
   at.z*=hand;
   centres.push(at);
  }
  if(base){
   assert(centres.some(p=>p.distanceTo(points.set(-1.21,1.1,2.75))<.0001));
   assert.equal(centres.filter(p=>Math.abs(p.y-.21)<1e-4&&Math.abs(p.z+.55)<1e-4).length,n);
  }else{
   assert(centres.some(p=>p.distanceTo(points.set(-.7,.47,-2.55))<.0001));
   assert.equal(centres.filter(p=>Math.abs(p.y-.62)<1e-4&&Math.abs(p.z+.20)<1e-4).length,n);
  }
  for(const u of a.attributes.uv.array)assert(u>0&&u<1);
 }
}
verifyLightCases();

// The existing animation uses these matrices directly. Check its two
// positions, the original handle draw and the two outside and two
// inside faces at actual operating height, including the phone page.
function verifyWashDoors(){
 for(const phone of [false,true]){
  const pairs=[];
  for(const side of [-1,1]){
   const g=new T.BoxGeometry(1.07,2.2,.05).translate(1.015,1.1,side*1.48);
   g.userData.finishParts=[{name:'Cabin_v2_ensuite_door',start:0,count:36}];
   const o=new T.InstancedMesh(g,new T.MeshStandardMaterial(),2);
   o.name='Cabin_v2_ensuite-door';
   o.userData={template:'single-'+side+'-space',cabins:true};
   const hinge=new T.Vector3(.48,0,side*1.48);
   const swing=new T.Matrix4().makeTranslation(...hinge.toArray())
    .multiply(new T.Matrix4().makeRotationY(-side*Math.PI/2))
    .multiply(new T.Matrix4().makeTranslation(...hinge.clone().negate().toArray()));
   o.setMatrixAt(1,swing);
   const handle=o.clone();
   handle.geometry=new T.BoxGeometry();
   handle.geometry.userData.finishParts=[{name:'Cabin_v2_ensuite_door_handle',start:0,count:36}];
   const art=o.clone();
   art.material=new T.MeshBasicMaterial({map:new T.Texture()});
   pairs.push({o,handle,art,brass:handle.geometry,g,side,saved:o.instanceMatrix.array.slice()});
  }
  fitCabinInstruments(pairs.flatMap(({o,art,handle})=>[o,art,handle]),phone);
  for(const {o,handle,art,brass,g,side,saved} of pairs){
   assert.equal(art.geometry,g);
   assert.equal(handle.geometry,brass);
   assert.deepEqual(o.instanceMatrix.array,saved);
   assert.equal(o.geometry.index.count,36);
   const next=o.geometry;
   g.computeBoundingBox();
   for(const k of ['min','max'])assert(next.boundingBox[k].distanceTo(g.boundingBox[k])<1e-5);
   const {position:a,normal:n,uv}=next.attributes;
   let planes=0;
   for(let j=0;j<a.count;j+=4){
    if(Math.abs(n.getZ(j))<.99)continue;
    planes++;
    assert.equal(Math.sign(a.getZ(j)-side*1.48),n.getZ(j));
    for(let i=j;i<j+4;i++){
     const u=Number(a.getX(i)>1),v=Number(a.getY(i)>1);
     assert(Math.abs(uv.getX(i)*1024-(phone?496+211*u:6+290*(1-v)))<.001);
     assert(Math.abs((1-uv.getY(i))*(phone?1536:1024)-(phone?1034+428*(1-v):685+123*(1-u)))<.001);
    }
   }
   assert.equal(planes,2);
  }
 }
}
verifyWashDoors();
exerciseInstruments();
console.log('The desk and both berths face the reader in each cabin hand');

// Follow the visible room band through a stair landing. Never change
// the separate span of the transparent glass or its paired leaves.
const doors=cabinPrivacy({inside:new T.Group()},new T.Scene(),[],()=>new T.Group());
const glass=new T.Mesh();
glass.userData.y=4;
doors.root.add(glass);
addressCabins(doors.root,[0,4,8].map((y,i)=>({
 id:'N02-10'+i,side:1,y,matrix:new T.Matrix4().makeTranslation(0,y,0).toArray()
})));
const tracks=doors.root.children.filter(t=>t.userData.fixedTrack);
assert.equal(tracks.length,1);
const [track]=tracks;
let lastRows='',version=-1;
for(const [y,visible,addresses] of [
 [0,[0],[0,4]],[2,[0,4],[0,4]],[4,[4],[0,4,8]],[5.7,[4,8],[0,4,8]],
 [6,[4,8],[4,8]],[8,[8],[4,8]],[12,[],[]],[4,[4],[0,4,8]],[-4,[],[]],[0,[0],[0,4]]
]){
 const seen=[],rooms=[];
 doors.update(new T.Vector3(0,y,0),null,(lo,hi,p)=>{
  seen.push(hi-3.5);
  assert(Math.abs(hi-lo-3.64)<1e-6);
  const open=lo<p+3.49&&hi>p-.49;
  if(open)rooms.push(hi-3.5);
  return open;
 });
 assert.deepEqual(seen,[0,4,8]);
 assert.deepEqual(rooms,visible);
 assert.equal(glass.visible,Math.abs(4-y)<6);
 assert.equal(track.visible,!!addresses.length);
 if(!track.visible)continue;
 assert.equal(track.count,addresses.length);
 const {instanceMatrix:m}=track,{unitA,unitB}=track.geometry.attributes;
 assert.deepEqual(Array.from({length:track.count},(_,i)=>m.array[i*16+13]),addresses);
 assert.deepEqual(addresses.map((_,i)=>unitB.getZ(i)),addresses.map(z=>z/4),'same addresses on descent');
 assert.equal(m.version,unitA.version);
 assert.equal(m.version,unitB.version);
 if(lastRows===addresses.join())assert.equal(m.version,version,'no upload within a run');
 lastRows=addresses.join();version=m.version;
}

// A hidden row has never been ranked. A visible row may already have
// been reordered and uploaded when the phone runs this slice.
function phoneSlots(){
 const all=Array.from({length:151},(_,i)=>new T.Matrix4().makeRotationY(.3).setPosition(i*5,0,1));
 const geometry=new T.BoxGeometry(),paint=new T.MeshBasicMaterial();
 function row(visible){
  const o=new T.InstancedMesh(geometry,paint,all.length);
  o.name='Cabin_v2_fit_Residential_navy_felt';
  o.userData={cabins:true,near:{all}};
  o.visible=visible;
  all.forEach((m,i)=>o.setMatrixAt(i,m));
  return o;
 }
 const live=row(true),hidden=row(false),big=row(true),door=row(false),custom=row(false),shell=row(false);
 live.count=40;
 for(let i=0;i<40;i++)live.setMatrixAt(i,all[99-i]);
 const order=live.userData.currentCabinIds=Array.from({length:40},(_,i)=>'N02-'+(199-i));
 door.name='Cabin_v2_ensuite-door';
 custom.setColorAt(0,new T.Color());
 shell.userData.cabinWalls=true;
 const keep=[big,door,custom,shell];
 const active=[live,hidden,...keep];
 const old=live.instanceMatrix;
 old.needsUpdate=true;
 let disposed=0;
 live.addEventListener('dispose',()=>{assert.equal(live.instanceMatrix,old);disposed++});
 assert.equal(Array.from(trimPhoneCabinSlots(active,40)).length,2);
 assert.equal(disposed,1);
 assert.equal(Array.from(trimPhoneCabinSlots(active,40)).length,0);
 assert.equal(live.userData.currentCabinIds,order);
 assert.notEqual(live.instanceMatrix.array.buffer,old.array.buffer);
 assert.deepEqual(live.instanceMatrix.array,old.array.subarray(0,40*16));
 for(const o of keep)assert.equal(o.instanceMatrix.count,151);
 for(const o of [live,hidden]){
  assert.equal(o.geometry,geometry);
  assert.equal(o.material,paint);
  assert.equal(o.userData.near.all,all);
  assert.equal(o.instanceMatrix.count,40);
  assert.equal(o.count,40);
  // A jump selects the very last cabin on the row.
  o.visible=true;
  for(let i=0;i<40;i++)o.setMatrixAt(i,o.userData.near.all[150-i]);
  o.computeBoundingSphere();
  assert(o.boundingSphere.containsPoint(new T.Vector3(750,0,1)));
 }
}
phoneSlots();
console.log('Only the near furniture draw bank shrinks. All placements still rank.');

// The hull offers three window depths and a shallow fallback. Only
// the furniture changes finish. Original plants, art and pads stay.
function verifyWindowSets(){
 const material=new T.MeshStandardMaterial();
 const original=new T.BoxGeometry();
 const planted=[];
 const lamps=[],mats=[],table=[],chairs=[],stands=[];
 for(const depth of [3.8,4.35,6.35,8.35]){
  for(const size of ['twin','single']){
   for(const [part,batch] of [['navy_felt_polished',chairs],['carpet_polished',mats],
    ['warm_diffuser',lamps],['graphite_polished',stands],['oak_polished',table],['window_plant',planted]]){
    const o=new T.InstancedMesh(original,material,1);
    o.name='Cabin_v2_fit_Residential_'+part;
    o.userData={cabins:true,template:size+'-1-space|'+depth+'|source'};
    batch.push(o);
   }
  }
 }
 const rows=[...chairs,...lamps,...mats,...stands,...table];
 const custom=chairs[0].clone();
 custom.material=new T.MeshStandardMaterial({map:new T.Texture()});
 fitCabinInstruments([...rows,custom,...planted],true);
 for(const o of [custom,...planted])assert.equal(o.geometry,original);
 for(const o of rows){
  assert.equal(o.material,chairs[0].material);
  const g=o.geometry;
  const v=+o.userData.template.split('|')[1];
  assert(g.boundingBox.min.z<-v+.57&&g.boundingBox.max.z<=-v+.841&&g.boundingBox.max.y<1.82);
  assert(g.boundingBox.max.x<=1.56&&g.boundingBox.min.x>=-1.56);
  for(const x of g.attributes.uv.array)assert(x>0&&x<1);
 }
 for(const group of [chairs,mats,lamps,stands,table])assert.equal(new Set(group.map(o=>o.geometry)).size,4);
 for(const o of chairs){
  const v=+o.userData.template.split('|')[1],a=o.geometry.attributes.position;
  const tops=[0,0];
  for(let i=0;i<a.count;i++){
   assert(Math.abs(a.getX(i))>.6);
   if(Math.abs(a.getY(i)-.56)<1e-5&&Math.abs(a.getZ(i)+v)<.37)tops[Number(a.getX(i)>0)]++;
  }
  assert(tops.every(n=>n>=4),'two seats at the original sitting plane');
 }
}
verifyWindowSets();
console.log('Four hull depths keep the sit planes and the original planting.');
