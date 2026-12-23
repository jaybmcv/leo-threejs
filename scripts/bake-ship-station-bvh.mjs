import fs from 'node:fs';
import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {stationModel} from '../src/walk/ship-fixture-stations.js';
const table={};for(const role of ['lounge','consult','cycle','weights','mobility','instruments','clinical','dispatch','hydroRow','forumChair']){const f=stationModel(role),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(f.collision,3));const r=MeshBVH.serialize(new MeshBVH(g,{targetLeafSize:8}));table[role]={version:r.version,vertices:f.collision.length/3,roots:r.roots.map(b=>[...new Uint8Array(b)]),index:[...r.index]};}fs.writeFileSync(new URL('../src/walk/ship-fixture-station-bvh.json',import.meta.url),JSON.stringify(table)+'\n');
