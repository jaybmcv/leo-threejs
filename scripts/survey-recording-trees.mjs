import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {installShipGardenFinish} from '../src/walk/ship-garden-finish.js';
import {gardenSkyMaterial} from '../src/walk/arrival-garden-sky.js';
import {botany} from '../src/walk/arrival-botany.js';
import {createKeelClub} from '../src/walk/keel-club.public.js';
import {createBlossomGarden} from '../src/walk/blossom.public.js';
import {createChinampa} from '../src/walk/chinampa.js';
import {readPreparedWorld} from '../src/v2/prepared-codec.public.js';

// Pass the exact desktop prepared-walk version directory to exercise its actual
// transforms and prepared ranges. Runtime feature geometry comes from the same
// public factories the desktop walk calls after unpacking those bands.
const source=process.argv[2];assert(source,'Expected a packaged desktop prepared-walk directory');
const {default:layout}=await import('../src/plan/selected-layout.js');
const loaded=await readPreparedWorld(pathToFileURL(path.resolve(source)+path.sep),{skipImages:true,metadataName:'world.bin',fetchBytes:n=>readFile(path.join(source,n))});
const {ship}=loaded, scene=new T.Scene(),haze=new T.Scene();
scene.add(ship.root,ship.v2PreparedFacade,...ship.v2PreparedBake.bands.values());haze.add(ship.v2PreparedHaze);
const keel=createKeelClub(ship),cherry=createBlossomGarden(ship);
globalThis.document={createElement(name){assert.equal(name,'canvas');return createCanvas(32,32);}};
const chinampa=createChinampa(ship);scene.add(keel.group,cherry.group,chinampa.group);
scene.updateMatrixWorld(true);
const crowns=keel.group.getObjectByName('Keel_club_palm_fronds'),palmMatrix=crowns.instanceMatrix.array.slice();
const roof=ship.v2PreparedFacade.getObjectByName('P6_sky_ceiling'),tip=ship.v2PreparedFacade.getObjectByName('P6_sky_tip'),border=ship.v2PreparedFacade.getObjectByName('P6_sky_tip_border');
const topology=[roof.geometry,tip.geometry,border.material],roofBounds=new T.Box3().setFromObject(roof,true);
if(process.argv[3]){
 await mkdir(process.argv[3],{recursive:true});
 // Packed files can pool a whole deck's vertices; retain only drawn vertices.
 const g=roof.geometry,coords=[],uv=[];
 for(let i=0;i<(g.index?.count??g.attributes.position.count);i++){
  const j=g.index?g.index.getX(i):i;coords.push(...new T.Vector3().fromBufferAttribute(g.attributes.position,j).applyMatrix4(roof.matrixWorld).toArray());uv.push(...new T.Vector2().fromBufferAttribute(g.attributes.uv,j).toArray());}
 await writeFile(path.join(process.argv[3],'packed-roof.json'),JSON.stringify({coords,uv,outline:layout.decks[19].atrium.outline}));
 const tree=new T.Group();for(const type of ['Blossom_tree_trunk','Blossom_tree_canopy']){
  const original=cherry.group.getObjectByName(type),copy=original.clone(false);copy.matrixAutoUpdate=false;copy.matrix.copy(original.matrixWorld);tree.add(copy);}
 await writeFile(path.join(process.argv[3],'native-cherry.json'),JSON.stringify(tree.toJSON()));
}
const {report}=installShipGardenFinish(scene,layout);
const summary=[],fy=layout.decks[5].y,v=new T.Vector3();
scene.traverse(o=>{if(!o.isMesh)return;const name=o.name||o.material?.name||'',g=o.geometry;if(!g)return;const p=g.attributes.position,c=g.attributes.color,idx=g.index,N=idx?.count??p?.count??0;if(!p||!c||o.isInstancedMesh||o.material?.alphaTest>0)return;
 if(name!=='P6_atrium_gardens'&&!/tree|foliag|plant|flower|lawn|grove|garden/i.test(name))return;let found=0,zones={};const step=Math.max(3,3*Math.floor(N/300000));
 for(let j=0;j<N;j+=step){const i=idx?idx.getX(j):j;if(idx&&(idx.getX(j+1)===i||idx.getX(j+2)===i))continue;v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.y<fy+2.5||v.y>fy+8||Math.abs(v.x)>100||Math.abs(v.z)>54||c.getY(i)<c.getX(i)*1.18||c.getY(i)<c.getZ(i)*1.38)continue;const k=[Math.round(v.x/6)*6,Math.round(v.z/6)*6].join('/');zones[k]=(zones[k]||0)+1;found++;}
 if(found)summary.push([name,found,Object.entries(zones).sort((a,b)=>b[1]-a[1]).slice(0,20)]);});
console.log(JSON.stringify({koi:report.koi,crown:report.crownStone,water:report.water,trees:report.branchingAtriumTrees,meadowTrees:report.meadowTrees,meadowBlossoms:report.meadowBlossoms,remaining:summary}));
