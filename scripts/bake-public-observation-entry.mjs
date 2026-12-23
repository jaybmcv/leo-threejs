import path from 'node:path';import fs from 'node:fs/promises';import {pathToFileURL} from 'node:url';import * as T from 'three';import {MeshBVH} from 'three-mesh-bvh';
import {observationClipFaces} from '../src/walk/ship-observation-entry.js';import {readPreparedWorld} from '../src/v2/prepared-codec.public.js';
const source=process.argv[2],{colliders}=await readPreparedWorld(pathToFileURL(path.resolve(source)+path.sep),{skipImages:true,metadataName:'world.bin',collisionsOnly:true,fetchBytes:n=>fs.readFile(path.join(source,n))});
const unique=new Map();observationClipFaces(colliders,(_b,_e,left)=>{for(let i=0;i<left.length;i+=9){const a=left.slice(i,i+9).map(v=>+v.toFixed(6));unique.set(a.join(','),a);}});
const positions=[...unique.values()].flat(),g=new T.BufferGeometry();if(!positions.length)throw Error('No native observation lounge inner glazing found');
g.setAttribute('position',new T.Float32BufferAttribute(positions,3));const bvh=new MeshBVH(g,{targetLeafSize:8}),r=MeshBVH.serialize(bvh),curtain={version:r.version,vertices:positions.length/3,index:[...r.index],roots:r.roots.map(b=>[...new Uint8Array(b)])};
await fs.writeFile(new URL('../src/plan/public-observation-entry.json',import.meta.url),JSON.stringify({positions,curtain})+'\n');console.log('retained exact inner wall triangles',positions.length/9);
