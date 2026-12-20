// Offline checks for the render-only fittings. Follow with the actual
// bridge walk and the named frame views for legibility and clearance.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createCanvas} from '@napi-rs/canvas';
import {Color,Raycaster,Vector3} from 'three';
import {bridgeFittings} from '../src/walk/bridge-fittings.js';
import {flightPane,bridgeCasings} from '../src/walk/bridge-casings.js';
import {bayFittings} from '../src/walk/bay-fittings.js';
import {plates} from '../src/walk/bridge-plates.js';

const match=process.argv.find(v=>v.startsWith('--layout='));
const layout=JSON.parse(await readFile(match?.slice(9)||'output/leo-interior-v02/layout.json','utf8'));
const room=layout.rooms.find(r=>r.id==='d20-bridge-9');
const before=JSON.stringify(room);
for(const [name,[x,y,w,h]] of Object.entries(plates)){
 assert(x>=0&&y>=0&&x+w<=2048&&y+h<=2560,name+' outside flight sheet');
 for(const [other,[a,b,c,d]] of Object.entries(plates)){
  if(name===other)continue;
  assert(x+w<=a||a+c<=x||y+h<=b||b+d<=y,name+' overlaps '+other);
 }
}
globalThis.document={createElement(tag){assert.equal(tag,'canvas');return createCanvas(1,1);}};
for(const lite of [false,true]){
 globalThis.LEO_WALK_PHONE=lite;
 const mesh=bridgeFittings(layout),g=mesh.geometry,p=g.attributes.position;
 assert.equal(mesh.userData.noCollide,true);
 assert.equal(mesh.userData.renderOnly,true);
 assert(!Array.isArray(mesh.material)&&!g.groups.length);
 assert.equal(mesh.material.toneMapped,false);
 assert.equal(mesh.material.map.image.width,lite?1024:3072);
 for(const attr of Object.values(g.attributes)){
  assert.equal(attr.count,p.count);
  assert(attr.array.every(Number.isFinite));
 }
 const a=new Vector3(),b=new Vector3(),c=new Vector3();
 for(let i=0;i<g.index.count;i+=3){
  a.fromBufferAttribute(p,g.index.getX(i));
  b.fromBufferAttribute(p,g.index.getX(i+1));
  c.fromBufferAttribute(p,g.index.getX(i+2));
  assert(b.sub(a).cross(c.sub(a)).lengthSq()>1e-17,'degenerate face '+i/3);
 }
 // Sample both exposed mitres from inside the bridge. A strip on the
 // back of the wall passes bounds checks but leaves every join visible.
 for(const e of room.envelope){
  if(e.rise<.5||e.rise>8.5)continue;
  const [x,z]=e.polygon[2];
  for(const side of [-1,1]){
   const point=new Vector3(x+1,room.y+e.rise,side*(Math.abs(z)-.12));
   const ray=new Raycaster(point,new Vector3(-1,0,0),0,.99);
   assert(ray.intersectObject(mesh,false).length,'exposed rear return at '+point.toArray());
  }
 }
 if(room.hullFacadeContract?.reveal){
  // Keep the flight tape and both lamp housings clear of the true bearing.
  // The aperture in the skin is checked by the window and envelope gates.
  const towardMars=new Vector3(1800,90,0).normalize();
  const views=JSON.parse(await readFile('scripts/walk-frame-views.json','utf8'));
  for(const {name,at,yaw} of views.filter(v=>/^bridge-(door|axis|q1|mid|window)$/.test(v.name))){
   const angle=yaw*Math.PI/180;
   const point=new Vector3(at[0]+.12*Math.sin(angle),at[1]+1.75*.93,at[2]+.12*Math.cos(angle));
   const ray=new Raycaster(point,towardMars,.06,60);
   assert.equal(ray.intersectObject(mesh,false).length,0,name+' blocked at the Mars bearing');
  }
 }
 g.computeBoundingBox();
 assert(g.boundingBox.min.y>=room.y-.001&&g.boundingBox.max.y<room.y+room.height);
 assert.equal(JSON.stringify(room),before);
 console.log('Bridge sheet',mesh.material.map.image.width,'px,',g.index.count/3,'triangles, one render-only mesh');
}

const bay=layout.rooms.find(r=>r.id==='d02-hangar-9');
for(const lite of [false,true]){
 globalThis.LEO_WALK_PHONE=lite;
 const m=bayFittings(layout),g=m.geometry,p=g.attributes.position;
 assert(m.userData.noCollide&&m.userData.renderOnly);
 assert(!Array.isArray(m.material)&&!g.groups.length);
 assert.equal(m.material.map.image.width,lite?1024:2048);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=Math.abs(p.getZ(i)),height=p.getY(i)-bay.y;
  assert(height>0&&height<bay.height&&x>148&&x<220&&z<36);
  if(z<15&&Math.abs(height-.046)<.0001){
   assert(z>=2.089&&Math.abs(z-8.06)>.57,'Cast crosses lane or hazard paint');
   const c=g.attributes.color;assert(Math.abs(c.getX(i)-new Color(0xaaa3c6).r)<.001);
  }else if(z<15)assert(height>2.64,'A suspended fitting enters the handling lane');
 }
 console.log('Transfer bay',g.index.count/3,'triangles. Handling lane clear');
}

{

 // Check both generations of the aperture table. The two shorter
 // flank panels and every cabin still get their normal casings.
 const old=JSON.parse(await readFile('src/brand/ship-guide-apertures.json','utf8'));
 assert.equal(old.filter(flightPane).length,3);
 const fresh=layout.windows.filter(w=>w.roomId===room.id).map(w=>[
  20,2,0,...[w.width,w.height,...w.roomWallOpening.corners.flat()].map(v=>Math.round(v*1000))]);
 assert.equal(fresh.filter(flightPane).length,3);

 // Sensor normals of the visible profile should face the player.
 // A flipped shoulder looks right only from the outside of the ship.
 let faces=0;
 bridgeCasings((g,x,y,z,colour)=>{
  if(colour!=='ocean')return;
  const {position:p,normal:n}=g.attributes;
  for(let i=0;i<p.count;i++){
   const inside=Math.abs(p.getZ(i))<10?-n.getX(i):-n.getZ(i)*Math.sign(p.getZ(i));
   assert.ok(inside>.2,'inside-out flight window');
  }
  faces++;
 });
 assert.equal(faces,3);
}
