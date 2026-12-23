import fs from 'node:fs';
import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {serviceFixtureTemplate} from '../src/walk/ship-fixture-service.js';
const table={};for(const id of ['housekeeping','laundry','linen','parcels']){
 const {collision}=serviceFixtureTemplate(id),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(collision,3));
 const bytes=MeshBVH.serialize(new MeshBVH(geo,{targetLeafSize:8}));table[id]={version:bytes.version,vertices:collision.length/3,roots:bytes.roots.map(r=>[...new Uint8Array(r)]),index:[...bytes.index]};
}fs.writeFileSync(new URL('../src/walk/ship-fixture-collisions.json',import.meta.url),JSON.stringify(table)+'\n');
