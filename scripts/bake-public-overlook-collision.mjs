import fs from 'node:fs';
import {MeshBVH} from 'three-mesh-bvh';
import {publicOverlookParts} from '../src/walk/ship-public-overlook.js';
import {gardenStairParts} from '../src/walk/ship-public-garden-stairs.js';
const p=publicOverlookParts(),out={};
for(const [id,g]of Object.entries({guards:p.staticGuard,span:p.glass,ground:p.ground,stair:gardenStairParts().physical})){
 const bvh=new MeshBVH(g,{targetLeafSize:8}),r=MeshBVH.serialize(bvh);
 out[id]={version:r.version,vertices:g.attributes.position.count,index:[...r.index],roots:r.roots.map(b=>[...new Uint8Array(b)])};
}
const layout=JSON.parse(fs.readFileSync(new URL('../output/leo-interior-v02/layout.json',import.meta.url)));
out.flights=layout.rooms.filter(r=>/^commons-(?:[2-9]|10)$/.test(r.id)).flatMap(r=>[0,24].map(i=>{const s=r.components.stairs[i],q=r.components.stairs[i+1];return [r.id,s.center[0],+(s.center[1]-s.size[1]).toFixed(4),s.center[2],Math.sign(q.center[2]-s.center[2])];}));
out.gardenOutlines=layout.rooms.filter(r=>/^commons-(?:[2-9]|10)$/.test(r.id)).map(r=>[r.id,r.polygon.map(p=>p.map(v=>+v.toFixed(3)))]);
fs.writeFileSync(new URL('../src/plan/public-overlook-collision.json',import.meta.url),JSON.stringify(out)+'\n');
