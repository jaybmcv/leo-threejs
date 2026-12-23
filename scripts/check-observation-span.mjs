// Survey the original four hull frames, the bake-time opening and the
// finished glass together, without depending on a particular review camera.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import layout from '../src/plan/selected-layout.js';
import {loungeHeadJoints,glazeLoungeHead} from '../src/v2/lounge-shoulders.js';
import {cutChartMany} from '../src/v2/chart-cut.js';

const data=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):layout;
const row=data.windows.filter(w=>w.roomId==='observation-lounge');
const old=JSON.stringify(row),joints=loungeHeadJoints(data),panes=joints.map(glazeLoungeHead);
assert.equal(row.length,24);
assert.deepEqual(joints.map(p=>p.side),[-1,0,1]);
assert.equal(JSON.stringify(row),old);
assert.equal(loungeHeadJoints({...data,windows:[]}).length,0);
for(let i=1;i<panes.length;i++){
 const a=panes[i-1].glass,b=panes[i].glass;
 for(const [l,r] of [[1,0],[2,5]])assert(a[l].equals(b[r]),'gap between glass chords');
}
const glass=panes.flatMap(p=>p.glass);
let tests=0;
for(let j=0;j<30;j++)for(let k=0;k<151;k++){
 const ray=new T.Ray(new T.Vector3(192,26.78+6.57*j/29,-6.438+12.876*k/150),new T.Vector3(1,0,0));
 const x=new Set();
 for(let i=0;i<glass.length;i+=3){
  const h=ray.intersectTriangle(glass[i],glass[i+1],glass[i+2],false,new T.Vector3());
  if(h)x.add(h.x.toFixed(5));
 }
 assert.equal(x.size,1,`expected one skin from ${ray.origin.toArray()}`);
 tests++;
}
// Make a two-triangle pressure web behind each frame. All three webs
// disappear, with the original edge of the head outside the cuts.
for(const p of joints){
 const [a,b,c,d]=p.pier,grid=[a,c,d,a,d,b],mock=new T.Mesh(new T.BufferGeometry().setFromPoints(grid));
 assert(cutChartMany(mock,[p.cut,p.head])>0);
 assert.equal(mock.geometry.attributes.position.count,0);
 for(const com of [joints[0].G[0],joints.at(-1).G[1]])assert(!p.box.containsPoint(com));
}
console.log('PASS 24 measured windows unchanged, 3 pier cuts, 2 exact joins,',tests,'pane rays');
