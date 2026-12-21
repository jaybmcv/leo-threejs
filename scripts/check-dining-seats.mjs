// Exercise just the room generator and the desktop replacement, including
// the range ownership used by the prepared walk. No renderer or full build.
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import * as T from 'three';
import {SHIP_AREAS,createShipArea} from '../src/areas.js';
import {BODY,Colliders} from '../src/walk/collision.js';
import {findRestSpots,solidSpots,spotIndex} from '../src/walk/rest.js';
import {FollowCamera} from '../src/walk/camera.js';
import {albumKit} from '../src/walk/album-kit.js';
import {fitDiningGallery,servingBowl} from '../src/walk/dining-gallery.js';
import {MeshBVH} from 'three-mesh-bvh';
import {roomKeys,peelRadius,fittings,passLight,servingLight} from '../src/walk/light-sources.js';
import {paint} from '../src/album.js';
import {dinnerX,dinnerZ,joinPlaces,windowPlaces,communalRow} from '../src/plan/dining-places.js';
import {breadBlade} from '../src/walk/dining-light.js';
import {dinnerFittings} from '../src/walk/dinner-fittings.js';
import {grandDining} from '../src/walk/ship-grand-dining.js';

const id='d16-dining-7',room=createShipArea(SHIP_AREAS.find(a=>a.id===id));
const spots=findRestSpots(room.root);
const group=new T.Group();
room.fit.traverse(o=>{
 if(!o.isMesh||!['Seat','Back','Shared_table','Service_counter'].includes(o.name))return;
 const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
 g.userData.preparedRanges=[{owner:{room:id},name:o.name,start:0,count:(g.index?.count??g.attributes.position.count)/3}];
 group.add(new T.Mesh(g,o.material));
});
const stats={},contacts=[],mat=new T.MeshBasicMaterial({side:T.DoubleSide});
grandDining({bands:new Map([[15,group]]),stats,contacts,omit:new Set(),mat,canvasFactory:()=>createCanvas(1,1)});
assert.deepEqual(stats.grandDining,{tables:22,chairs:88,pendants:66});
assert.equal(spots.length,88);
const seatMeshes=['chairs','carry'].map(kind=>group.getObjectByName('Ship_grand_dining_'+kind));
const pose=new T.Matrix4(),dir=new T.Vector3(),eye=new T.Vector3();
const matched=new Set();
for(const mesh of seatMeshes){
 assert.ok(mesh?.isInstancedMesh);
 mesh.geometry.computeBoundingBox();
 for(let j=0;j<mesh.count;j++){
  mesh.getMatrixAt(j,pose);
  dir.set(0,0,-1).transformDirection(pose);
  eye.set(0,.54,0).applyMatrix4(pose);
  const seat=spots.find(s=>s.point.distanceTo(eye)<.002);
  assert.ok(seat&&seat.facing.dot(dir)>.999&&seat.room===id,'Expected a seat under the sitter at '+eye.toArray());
  assert.ok(!matched.has(seat),'Repeated seat');
  matched.add(seat);
  for(const [x,z] of [[20,33.14972],[18,48.14972],[40,48.14972],[40,53.14972]]){
   if(Math.hypot(x-eye.x,z-eye.z)<.002){
    assert.equal(mesh.name,'Ship_grand_dining_chairs','A pocket would come through a coat here');
   }
  }
  // Verify the pad, not just its origin. Allow the few millimetres of
  // loft in the uncompressed cushion above the rest point.
  const ray=new T.Raycaster(eye.clone().add(new T.Vector3(0,.1,0)),new T.Vector3(0,-1,0),0,.13);
  const pad=ray.intersectObject(mesh,false)[0];
  assert.ok(pad?.instanceId===j&&Math.abs(pad.point.y-eye.y)<.028);
 }
}
assert.equal(matched.size,spots.length);
// Sample the occupied section of a moving tail under the two backs.
// Axes are local to each chair, with +Z pointing through its back.
for(const mesh of seatMeshes){
 const back=new T.Mesh(mesh.geometry,mat);
 for(const x of [-.127,-.086,0,.086,.127])for(const y of [.696,.761,.826,.872]){
  const ray=new T.Raycaster(new T.Vector3(x,y,.65),new T.Vector3(0,0,-1),0,.45);
  assert.equal(ray.intersectObject(back,false).length,0,mesh.name+' tail contact at '+x+', '+y);
 }
}
// Positive and negative control for the carry handle.
const grip=new T.Mesh(seatMeshes[1].geometry,mat);
function hit(x,y){
 const ray=new T.Raycaster(new T.Vector3(x,y,.51),new T.Vector3(0,0,-1),0,.35);
 return ray.intersectObject(grip,false).length;
}
for(const x of [-.091,0,.091]){
 assert.equal(hit(x,1.027),0,'The grip should be cut through');
 assert.ok(hit(x,.975)&&hit(x,1.079),'The grip must be bound on both edges');
}
// The binding fills the mortise on both faces and leaves the
// cutout open. One continuous contour closes the crown.
for(const sign of [-1,1])for(const x of [-.056,.062]){
 for(const y of [.965,.972,1.076,1.088]){
  const ray=new T.Raycaster(new T.Vector3(x,y,.308+sign*.159),new T.Vector3(0,0,-sign),0,.159);
  const rim=ray.intersectObject(grip,false)[0];
  assert.ok(rim&&Math.abs(rim.point.z-.308-sign*.037)<.00001,'Unseated grip at '+[sign,x,y]);
 }
}
console.log('Dining seating, back directions, cushions and open grips pass',stats.grandDining);

// The old places are a contract, including the way the sitter faces.
for(const x of [8,19,30,41])for(const z of [34,39,49,54])for(const u of [-1,1])for(const v of [-1,1]){
 const p=new T.Vector3(x+u,20.84,z+.39972+v*1.25);
 const s=spots.find(q=>q.point.distanceTo(p)<.002);
 assert(s&&s.facing.z*-v>.999,'Moved an original table setting '+p.toArray());
}
assert.equal(group.getObjectByName('Ship_grand_dining_trestle').count,4);
assert.equal(group.getObjectByName('Ship_grand_dining_table').count,18);
// The narrow trestle end shows between the chair legs. Filtering
// across a full grain tile there picks out single copper pixels.
for(const shape of ['trestle','table']){
 const wood=new T.Mesh(group.getObjectByName('Ship_grand_dining_'+shape).geometry,mat);
 let chip;
 for(const side of [-1,1])for(const leg of [-1,1])for(const y of [.184,.31,.645]){
  const origin=new T.Vector3(leg*1.289,y,side*.61);
  const ray=new T.Raycaster(origin,new T.Vector3(0,0,-side),0,.18);
  const hit=ray.intersectObject(wood,false)[0];
  assert.ok(hit?.uv,'Missing support below '+shape);
  chip??=hit.uv;
  assert.ok(hit.uv.distanceTo(chip)<1e-6,'Broken grain on the '+shape+' end');
 }
}
const stage=new Colliders(),count={};
stage.addStatic(room.fit,o=>{
 if(!/^(Table_leaf|Shared_table|Table_leg|Seat|Back|Bay_screen|Service_counter|Countertop|Meal_service_station)$/.test(o.name))return false;
 count[o.name]=(count[o.name]||0)+1;
 return true;
});
stage.commit();
assert.equal(solidSpots(spots,stage).length,88,'Every place needs a solid seat');
assert.equal(count.Bay_screen,8);
assert.equal(count.Table_leaf,3);
const clear=(x,z)=>{
 const foot=new T.Vector3(x,20.31+BODY.radius,z),head=foot.clone().setY(20.3+BODY.height-BODY.radius);
 return !stage.overlaps(new T.Line3(foot,head),BODY.radius);
};
for(const [x,z,u,v] of [[25,27.5,25,58.34],[4.4,43,4.4,66.86],[45.91,43,45.91,66.86],
 [4.4,44.2,45.91,44.2],[4.4,61.37,45.91,61.37],[4.4,66.86,45.91,66.86]]){
 for(let i=0;i<=500;i++)assert.ok(clear(x+(u-x)*i/500,z+(v-z)*i/500),'Blocked lane '+[x,z,u,v]+' at '+i);
}
const chairs=spotIndex(spots);
let added=0;
for(const {point:p} of spots){
 if(!(p.z>62||p.x>10&&p.x<17&&p.z>47&&p.z<52))continue;
 const side=Math.sign(p.z-(p.z>62?64.19972:49.39972)),a=p.clone().setY(20.31);
 a.z+=side*1.07;
 assert(clear(a.x,a.z),'No access to chair from '+a.toArray());
 const pick=chairs.pick(a,new T.Vector3(0,0,-side));
 assert.ok(pick&&pick.point.distanceTo(p)<.002,'Cannot sit from '+a.toArray());
 added++;
}
assert.equal(added,24);
console.log('64 old places retained, 24 new places reachable, six routes clear.');

// The two extra lights at the joined table and four at the glass
// each have three pendants. Sample the actual meshes and head stops.
const lens=new FollowCamera(new T.PerspectiveCamera(),stage).furniture;
const kit=albumKit(20.3,new T.Texture());
fitDiningGallery(kit,stage,lens,{center:[25,20.3,44.39972],y:20.3},i=>[i,0,120,120]);
const art=kit.finish(),shapes=lens.rows.flatMap(q=>q.items);
const screens=shapes.filter(s=>s.max.z-s.min.z>3);
{
 // The order hangs on one screen. Check the printed slip is reachable
 // from the queue, with a real stop between the walker and the fold.
 const orders=stage.groups.filter(q=>q.name==='album-Dining_order').flatMap(g=>g.items);
 assert.equal(orders.length,1);
 const {box}=orders[0];
 // The queue-side approach to a seat must stay in range of Sit down.
 // If the order stops you closer than the screen, the whole outer
 // capsule arc still has to reach the same seat, even at the ends.
 const direction=new T.Vector3(1,0,0),point=new T.Vector3(13.478,20.31,63.5);
 const place=chairs.pick(point,direction);
 assert(place&&Math.abs(place.point.x-14.75)<.01);
 for(const z of [box.min.z,box.max.z]){
  const radius=Math.hypot(place.point.x-box.min.x,place.point.z-z);
  const p=new T.Vector3(box.min.x,point.y,z);
  p.x+=BODY.radius*(p.x-place.point.x)/radius;
  p.z+=BODY.radius*(p.z-place.point.z)/radius;
  assert.equal(chairs.pick(p,direction)?.point,place.point,
   'Queue loses Sit down at '+p.toArray());
 }
 assert.equal(shapes.length,9);
 assert(shapes.some(q=>q.containsBox(box)&&q.getCenter(new T.Vector3()).distanceTo(box.getCenter(new T.Vector3()))<.002));
 const {x,y,z}=box.getCenter(new T.Vector3());
 assert(x>13.76&&x<13.79&&z<63.31&&z>63.29);
 assert(clear(x-.545,z)&&!clear(x-.38,z)&&clear(x-.468,z-.83));
 for(const h of [.888,1.047])for(const side of [-.105,0,.105]){
  const ray=new T.Raycaster(new T.Vector3(x-.86,20.3+h,z+.051+side),new T.Vector3(1,0,0),0,.96);
  const p=ray.intersectObject(art,false)[0];
  assert(p&&Math.abs(p.point.x-(13.913-.191))<.001,'Line to the order slip blocked');
 }
}
assert.equal(screens.length,8);
for(const [name,expected] of [['Dining_hood',18],['Dining_yoke',6]]){
 const hits=stage.groups.filter(q=>q.name==='album-'+name).flatMap(q=>q.items);
 assert.equal(hits.length,expected);
 for(const {box} of hits){
  const centre=box.getCenter(new T.Vector3());
  assert(box.min.y>=20.3+BODY.height+.2);
  const cast=new T.Raycaster(centre.setY(22.48),new T.Vector3(0,1,0),0,1.31);
  assert(cast.intersectObject(art,false).some(h=>h.point.y>=box.min.y-.03&&h.point.y<=box.max.y+.03),
   'Hanging stop lacks a fitting at '+centre.toArray());
 }
}
// At a low eye, a table apron can hide half the digits. Probe the
// lettering across the width of each front plate and through the
// next folded interval of the claret strip.
for(const x of [11+2/3,15+1/3])for(const h of [.589,.64,.704])for(const dx of [-.08,.04]){
 const ray=new T.Raycaster(new T.Vector3(x+dx,20.3+h,49.39972-1.1),new T.Vector3(0,0,1),0,.4);
 const first=ray.intersectObjects([art,group.getObjectByName('Ship_grand_dining_trestle')],false)[0];
 assert(first?.object===art&&Math.abs(first.point.z-(49.39972-.9025))<.001,'Number inside the apron');
}
for(const panel of screens){
 const p=panel.getCenter(new T.Vector3());
 assert(!clear(p.x+.26,p.z),'The slot camera guard should have a matching wall');
 const ray=new T.Raycaster(p.clone().add(new T.Vector3(0,0,-2)),new T.Vector3(0,0,1),0,.42);
 assert.ok(ray.intersectObject(art,false).length,'Empty screen at '+p.toArray());
}
console.log('All eight partitions, six yokes and eighteen pendants fit.');

// Check the dining room in generator coordinates. Its prepared room
// translates in Z, keeping the menu and the end wall in the same frame.
globalThis.document={createElement:()=>createCanvas(1,1)};
const [cx,y,cz]=room.root.position.toArray();
const deck={id,x:cx,y,z:cz,width:52,center:[cx,y,cz],polygon:[],
 door:{center:[cx,y,cz-17],width:4,outward:[0,-1]}};
const dining=dinnerFittings({rooms:[deck],windows:[]},null,null,stats.grandDining);
assert(dining.geometry.attributes.position.array.every(Number.isFinite),'Bad dining coordinates');
const counter=group.getObjectByName('Ship_grand_dining_counter');
counter.getMatrixAt(0,pose);
const hits=[dining.geometry,counter.geometry.clone().applyMatrix4(pose)]
 .map(g=>new MeshBVH(g,{indirect:true}));
// The four contiguous rings of a pendant have no hidden caps.
// Test both sides of every join, 1 mm from its change of material.
{
 let count=0;
 for(const x of dinnerX)for(const z of dinnerZ){
  if(z>0&&Math.abs(x)<10)continue;
  for(const offset of [-.77,0,.77]){
   const neck=offset?.228:.249,hem=offset?.326:.373;
   const h=y+(offset||x===16&&z===5?2.823:2.761);
   for(const [v,r] of [[.05,neck],[.0265,neck],[-.1605,hem]])for(const dy of [-.001,.001]){
    const p=new T.Vector3(cx+x+offset+.003,h+v+dy,cz+z+.51);
    const hit=hits[0].raycastFirst(new T.Ray(p,new T.Vector3(0,0,-1)),T.FrontSide,0,.47);
    assert(hit&&Math.abs(hit.point.z-cz-z-r)<.004,'Gap in pendant at '+p.toArray());
    count++;
   }
  }
 }
 assert.equal(count,216);
}
// The main crossings and the letters behind the lamp must stay clear.
// Follow the same cross section through the pressed band, down through
// both apertures, to the break in the light on the boards.
{
 const {height:h,centres:[[a,b]],half:[w,d],strap,spread}=fittings.tureen;
 const {bar,span}=servingLight();
 assert(Math.abs(bar/spread[1]-strap)<1e-6);
 const lens=new FollowCamera(new T.PerspectiveCamera(),stage).furniture;
 const bowl=albumKit(y,new T.Texture());
 servingBowl(bowl,stage,lens,y);
 const body=bowl.finish().geometry;
 assert(body.index.count/3<2800,'Keep one light inside the fixture budget');
 const obstacles=stage.groups.filter(g=>/^album-Dining_(bowl|lugs|ears)$/.test(g.name)).flatMap(g=>g.items);
 assert.equal(obstacles.length,5);
 const shadows=lens.rows.flatMap(q=>q.items);
 for(const {box} of obstacles){
  assert(shadows.some(q=>q.containsBox(box)));
  const p=box.getCenter(new T.Vector3());
  assert(clear(p.x,p.z),'Walk under the lamp');
  const low=new T.Vector3(p.x,y+.96+BODY.radius,p.z);
  assert(stage.overlaps(new T.Line3(low,low.clone().setY(y+.96+BODY.height-BODY.radius)),BODY.radius),'Jump through a handle');
  const ray=new T.Ray(low,new T.Vector3(0,1,0));
  const part=hits[0].raycastFirst(ray,T.DoubleSide,0,2.3);
  assert(part&&part.point.y>=box.min.y-.024&&part.point.y<=box.max.y+.017,'Phantom bowl at '+p.toArray());
 }
 let seen=0;
 for(const dx of [-.67,-.31,.26,.65])for(const dz of [-.61,-.32,-1.2*bar/span[1],0,1.2*bar/span[1],.31,.64]){
  const ray=new T.Ray(new T.Vector3(a+w*dx,y+2.115,b+d*dz),new T.Vector3(0,1,0));
  const face=hits[0].raycastFirst(ray,T.FrontSide,0,.79);
  assert(face&&face.point.y>=y+h-.05&&face.point.y<=y+h+.201,'Missing the milk glass');
  const c=new T.Color().fromBufferAttribute(dining.geometry.attributes.color,face.face.a);
  assert.equal('#'+c.getHexString().toUpperCase(),dz?paint.opal:paint.oak,'Mask at '+dx+'/'+dz);
  seen++;
 }
 console.log('Bowl and retaining band',seen,'rays,',body.index.count/3,'triangles');
}

// Read the bakery plate from both approaches. The pocket on the
// near guard used to cover this end of the menu. A ray across each
// corner must reach the printed face before the housing or bracket.
{
 const map=dining.material.map;
 assert.equal(group.getObjectByName('Ship_grand_dining_menus'),undefined);
 assert(map.image.width*map.image.height<=2048*2048+1152*864);
 map.updateMatrix();

 const {dx,y:h,dz,w,depth}=breadBlade;
 const x=cx+dx,z=cz+15+dz;
 for(const [i,j] of [[-15.88,17.1],[-9.33,16.42],[-13.6,17.24],[-13.7,16.23]]){
  const pt=new T.Vector3(cx+i,y+1.6335,cz+j),side=Math.sign(pt.x-x);
  for(let k=-10;k<=10;k++)for(const t of [-.153,0,.128]){
   const across=.048*k;
   const here=new T.Vector3(x+side*(depth/2+.001),y+h+t,z+across*(w-.057));
   const towards=here.clone().sub(pt),len=towards.length();
   const q=new T.Raycaster(pt,towards.normalize(),0,len+.003);
   const face=hits[0].raycastFirst(q.ray,T.FrontSide,0,len+.004);
   assert(face?.uv&&Math.abs(face.distance-len)<.001,'Unprinted blade on approach '+i);
   const uv=face.uv.clone().applyMatrix3(map.matrix);
   assert(Math.abs((uv.x*2048-1334)/600+side*across)<.001,'Mirrored board');
   assert(uv.y>0&&uv.y<236/2528,'Incorrect course on the blade');
   for(const bvh of hits){
    const stop=bvh.raycastFirst(q.ray,T.DoubleSide,0,len-.0004);
    assert(!stop,'Obscured menu from '+pt.toArray()+' to '+here.toArray()+' at '+stop?.point.toArray());
   }
  }
 }
}
// The tray and chair can both cover the card. Read both digits on
// each free corner, from both aisles. Check the printed cell, the
// normal facing the reader and the stand-off from the real fabric.
const clothed=group.getObjectByName('Ship_grand_dining_table');
let tabs=0;
for(const [row,v] of dinnerZ.entries())for(const [col,u] of dinnerX.entries()){
 if(communalRow(u,v))continue;
 const id=row*dinnerX.length+col;
 for(const s of [-1,1]){
  const x=cx+u+s*(v<0?1.54:-1.54);
  for(const a of [-.064,.064])for(const h of [.712,.798]){
   const origin=new T.Vector3(x+a,y+h,cz+v-s);
   const ray=new T.Ray(origin,new T.Vector3(0,0,s));
   const tile=hits[0].raycastFirst(ray,T.FrontSide,0,.27);
   const fabric=new T.Raycaster(origin,ray.direction,0,.27).intersectObject(clothed,false)[0];
   assert.ok(tile?.uv&&fabric,'Missing service tab at '+origin.toArray());
   const tx=Math.floor(tile.uv.x*2048/172),ty=Math.floor(((1-tile.uv.y)*2048-1330)/265);
   assert.equal(11*ty+tx,id,'Wrong place indicated at '+origin.toArray());
   const gap=fabric.distance-tile.distance;
   assert(gap>.003&&gap<.009,'Service tab cuts or floats over the fold at '+origin.toArray());
  }
  tabs++;
 }
}
assert.equal(tabs,28);
console.log(tabs+' service numbers face their aisle and match their place.');
// Look up from each place. The receiving bar must leave all 66
// lights visible, including the twelve opals set into the counterside track.
let lenses=0;
function opals(x,z,across=false){
 const arm=new T.Vector3(0,1,0);
 const light=new T.Color();
 for(const s of [-.77,0,.77]){
  const at=new T.Vector3(cx+x+(across?0:s),y+2.17,cz+z+(across?s:0));
  const hit=hits[0].raycastFirst(new T.Ray(at,arm),T.DoubleSide,0,1.3);
  assert(hit?.face&&hit.point.y-y>2.49,'Missing lamp over '+at.toArray());
  light.fromBufferAttribute(dining.geometry.attributes.color,hit.face.a);
  assert([paint.chalk,paint.opal].includes('#'+light.getHexString().toUpperCase()),
   'Covered opal at '+at.toArray()+' / '+light.getHexString());
  lenses++;
 }
}
for(const u of dinnerX)for(const v of dinnerZ)opals(u,v);
for(const [u,v] of joinPlaces)opals(u,v);
for(const [u,v] of windowPlaces)opals(u,v,true);
assert.equal(lenses,66);
// Look up through both rows at each end of the strip. A hidden
// opal inside a solid bearing still leaves its stamp on the deck.
assert.equal(fittings.pastry.centres.length,2);
for(const [x,z] of fittings.pastry.centres){
 for(const u of [-.73,0,.73])for(const v of [-.208,.208]){
  const ray=new T.Ray(new T.Vector3(x+u,y+2.49,z+v),new T.Vector3(0,1,0));
  const first=hits[0].raycastFirst(ray,T.FrontSide,0,.42);
  assert(!hits[1].raycastFirst(ray,T.DoubleSide,0,.42),'Capped light at '+ray.origin.toArray());
  assert(first?.face&&Math.abs(first.point.y-y-fittings.pastry.height)<.0001,
   'Light covered above the pass at '+ray.origin.toArray());
  const c=new T.Color().fromBufferAttribute(dining.geometry.attributes.color,first.face.a);
  assert.equal('#'+c.getHexString().toUpperCase(),paint.opal);
 }
}

// Also test the receivers. Check the change of stock on both sides
// of a light edge with a 1 cm probe below the dishes. A cast should
// cut this surface, never replace it, even on the last folded lip.
for(const [x,z] of fittings.pastry.centres){
 const [half]=passLight(.9785);
 for(const dx of [-half-.01,-half+.01,0,Math.min(.95,half)])for(const dz of [-.36,.048,.44]){
  const origin=new T.Vector3(x+dx,y+.979,z+dz);
  const ray=new T.Ray(origin,new T.Vector3(0,-1,0));
  const skin=hits[0].raycastFirst(ray,T.FrontSide,0,.001);
  assert(skin?.face&&Math.abs(skin.point.y-y-.9785)<.00001,'Missing worktop at '+origin.toArray());
  const c=new T.Color().fromBufferAttribute(dining.geometry.attributes.color,skin.face.a);
  assert.equal('#'+c.getHexString().toUpperCase(),Math.abs(dx)<half?paint.warmPool:paint.paper);
  assert(!hits[1].raycastFirst(ray,T.DoubleSide,0,.001),'Overlapping pass at '+origin.toArray());
 }
}
let n=0;
function readPlate(from,to,name){
 const ray=new T.Ray(from,to.clone().sub(from).normalize());
 for(const bvh of hits){
  const first=bvh.raycastFirst(ray,T.DoubleSide,0,from.distanceTo(to)-.003);
  assert(!first,name+' behind a fitting at '+first?.point.toArray());
 }
 n++;
}
// Sample the letter height across the pass from both ends of the
// machine aisle, the cloth tables, the booths and the central approach.
for(const [x,z] of [[-23,-14.32],[23,-14.29],[1,-2.3],[-16.88,.6],[-10,5.49],[-22.88,.6],[4.89,.659]]){
 for(let i=0;i<=32;i++)for(const dy of [2.886,3.086,3.286]){
  readPlate(new T.Vector3(cx+x,y+1.628,cz+z),new T.Vector3(cx+(i-16)*3.545/16,y+dy,cz+13.955),'COMMUNAL DINING');
 }
}
// The glass and the counter stand in the same place before and
// after the passage fit. The fitted partition comes in 2.24 m.
// Shoot through the actual stainless post spacing in both layouts.
for(const inset of [0,2.24]){
 const face=cx+deck.width/2-inset-.167-.174;
 const start=new T.Vector3(cx-15.88,y+1.633,cz+17.1);
 for(let i=0;i<=32;i++)for(const dy of [2.395,2.56,2.724]){
  const letter=new T.Vector3(face,y+dy,cz-1.448+i*3.126/32);
  readPlate(start,letter,'WINDOW SEATS');
  readPlate(new T.Vector3(cx-19.88,y+1.633,cz+19.1),letter,'WINDOW SEATS');
  // Guard in area-finish.js. Allow 30 mm either side of its centre
  // (twice the post radius), including the oblique view through it.
  const k=(cz+15-.575-start.z)/(letter.z-start.z);
  const through=start.x+(face-start.x)*k;
  for(let j=0;j<=17;j++)assert(Math.abs(through-(cx-19.45+j*38.9/17))>.03,
   'Steel guard cuts the word on the return');
 }
}
console.log(n+' sightlines to the room name and window-seat letters clear.');

// Sight through the handholes on the backs on the near side of the
// long table and compare with the projected light. These backs throw
// across the open aisle, with no table or curtain across the path.
const shape=dining.getObjectByName('Furniture silhouettes');
const shade=new MeshBVH(shape.geometry,{indirect:true});
// Walk along the pass. The warm strip reaches the apron and turns
// around the last folded corner. Trace each sample back to its lamp,
// then confirm the old long shade from the screen misses the same ray.
const deckShade=(x,z)=>shade.raycastFirst(new T.Ray(new T.Vector3(x,y,z),
 new T.Vector3(0,1,0)),T.DoubleSide,0,.05);
for(const [x,z] of fittings.pastry.centres){
 const height=fittings.pastry.height;
 const points=[[-1.42,1.76,-.68],[.48,1.43,.31],[1.53,2.04,.82]];
 if(x>cx)points.push([2.16,.14,.88],[2.12,-.31,.87]);
 for(const [u,v,lens] of points){
  const foot=new T.Vector3(x+u,y,z+v);
  const aim=new T.Vector3(x+lens,y+height,z).sub(foot),length=aim.length();
  const ray=new T.Ray(foot,aim.normalize());
  assert(!deckShade(foot.x,foot.z),'Long shadow across the pass at '+foot.toArray());
  for(const bvh of hits)assert(!bvh.raycastFirst(ray,T.DoubleSide,0,length-.002),
    'Blocked service lamp at '+foot.toArray());
  assert(hits[0].raycastFirst(ray,T.FrontSide,length-.001,length+.001),'No emitter above apron');
 }
}
const [u,v]=fittings.pastry.centres[1];
const [a,b]=passLight(0);
assert(deckShade(u+.24,v+b+.024),'Booth lost its shadow past the apron');
assert(deckShade(u+a+.024,v+.94),'Missing shade outside the folded lip');
const [rayX,rayZ]=roomKeys.dining.ray;
const aim=new T.Vector3(-rayX,1,-rayZ).normalize();
let probes=0;
for(const [station] of [...dinnerX.map(x=>[x]),...joinPlaces]){
 for(const side of [-1,1]){
  const u=cx+station+side,v=cz+5-1.25;
  // Through the grip, top rail, lower rail and the two edges of the arch.
  // On the fan chairs the rail is solid. A folded sleeve hangs over two.
  for(const h of [1.027,1.096,.971,.884,.785]){
   const foot=new T.Vector3(u+h*rayX,y,v-.31+h*rayZ);
   const under=shade.raycastFirst(new T.Ray(foot,new T.Vector3(0,1,0)),T.DoubleSide,0,.05);
   const caster=new T.Raycaster(foot,aim,0,4.2).intersectObjects([...seatMeshes,dining],false);
   assert.equal(!!under,caster.length>0,'Dining back projection at '+[u,h,v]);
   probes++;
  }
 }
}
assert.equal(probes,60);
console.log('All',probes,'chair and sleeve shadows agree with the actual sightline.');
// Area finish supplies a 14 by 8 sphere for each piece of fruit.
// The visible radius must clear the innermost facet from all angles,
// and the small fruit must still meet the plate 50 mm below.
{
 const shell=new T.SphereGeometry(1,14,8),p=shell.attributes.position;
 const v=new T.Triangle(),n=new T.Vector3();
 for(let i=0;i<shell.index.count;i+=3){
  v.setFromAttributeAndIndices(p,...shell.index.array.subarray(i,i+3));
  assert(v.getNormal(n).dot(v.a)>peelRadius+.001,'flat at edge of fruit');
 }
 assert(.055*peelRadius>.05,'fruit floats above plate');
 shell.dispose();
}
// A cast can sit on a platter, the stainless worktop, or the floor.
// Check the lip on the original counter and the 14-sided fruit plates.
let rings=0,lip=0;
const vertices=shape.geometry.attributes.position;
for(const id of new Set(shape.geometry.index.array)){
 const h=vertices.getY(id)-y;
 if(h<.97||h>1.015)continue;
 const u=vertices.getX(id)-cx,v=vertices.getZ(id)-cz-15;
 if(Math.abs(h-.981)<.0001){
  assert(Math.abs(u)<19.53&&Math.abs(v)<.604,'A shadow runs off the serving bar');
  lip++;
 }else if(Math.abs(h-1.011)<.0001){
  const slot=Math.round((u+19.1)*61/38.2);
  assert(slot>=27&&slot<=40&&Math.hypot(u+19.1-slot*38.2/61,v+.15)<.2401,'A fruit shadow runs off its plate');
  rings++;
 }
}
assert(rings>300&&lip>300,'Missing buffet contacts');
console.log('Casts on worktop and fruit plates pass',{lip,rings});
