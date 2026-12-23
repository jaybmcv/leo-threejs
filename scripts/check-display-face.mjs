// The desktop passage refit must not occlude a community painting.
// Run with node scripts/check-display-face.mjs. No prepared renderer needed.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import plan from '../src/plan/desktop-passage-data.json' with {type:'json'};
import {passageAxis} from '../src/plan/desktop-passage-plan.js';
import {communityArtMounts,communityDisplayParts} from '../src/v2/community-displays.js';
import {recessDisplayFace} from '../src/walk/ship-passage-refit.js';

const layout=JSON.parse(await readFile('output/leo-interior-v02/layout.json','utf8'));
const mount=communityArtMounts(layout).find(o=>o.name==='Orange_Haze_2');
const wall=communityDisplayParts(layout).find(p=>p.display===mount.name);
const room=plan.rooms.find(r=>r.id===wall.room);
const [x,y,z]=wall.at;
const shift=passageAxis(z,room.b[2],room.b[3],room.cut[2],room.cut[3])-z;
const g=new T.BoxGeometry(...wall.size);
g.computeBoundingBox();
const m=new T.InstancedMesh(g,new T.MeshBasicMaterial(),1);
m.name='P4_community_display_wall';
m.setMatrixAt(0,new T.Matrix4().makeTranslation(x,y,z+shift));
const positions=g.attributes.position.array.slice(),matrix=m.instanceMatrix.array.slice();
const hit=(dx,dy)=>{
 const ray=new T.Raycaster(new T.Vector3(mount.at[0]+dx,mount.at[1]+dy,mount.at[2]+1),new T.Vector3(0,0,-1),0,2);
 return ray.intersectObject(m,false)[0]?.distance;
};
const original=hit(0,0);
recessDisplayFace(m,shift);
assert.deepEqual(m.instanceMatrix.array,matrix);
assert.deepEqual(g.attributes.position.array,positions);
assert.deepEqual(m.geometry.boundingBox,g.boundingBox);
for(const dx of [-.5,-.25,0,.25,.5])for(const dy of [-.5,0,.5])
 assert(hit(mount.width*dx,mount.height*dy)>1.018,'obstruction at '+[dx,dy]);
assert.equal(hit(wall.size[0]/2-.035,0),original,'one end of the stand moved');
console.log('Deck 17 display clear at 15 points. Front gap (mm)',Math.round((original-1)*1000),'to',Math.round((hit(0,0)-1)*1000));
