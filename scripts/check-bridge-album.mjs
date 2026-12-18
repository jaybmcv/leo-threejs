// Offline checks for the render-only fittings. Follow with the actual
// bridge walk and the named frame views for legibility and clearance.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createCanvas} from '@napi-rs/canvas';
import {Vector3} from 'three';
import {bridgeFittings} from '../src/walk/bridge-fittings.js';
import {plates} from '../src/walk/bridge-plates.js';

const layout=JSON.parse(await readFile('output/leo-interior-v02/layout.json','utf8'));
const room=layout.rooms.find(r=>r.id==='d20-bridge-9');
const before=JSON.stringify(room);
for(const [name,[x,y,w,h]] of Object.entries(plates)){
 assert(x>=0&&y>=0&&x+w<=2048&&y+h<=2048,name+' outside flight sheet');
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
 assert.equal(mesh.material.map.image.width,lite?1024:2048);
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
 g.computeBoundingBox();
 assert(g.boundingBox.min.y>=room.y-.001&&g.boundingBox.max.y<room.y+room.height);
 assert.equal(JSON.stringify(room),before);
 console.log('Bridge sheet',mesh.material.map.image.width,'px,',g.index.count/3,'triangles, one render-only mesh');
}
