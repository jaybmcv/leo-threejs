import {clubhouseDockMatrix} from '../src/v2/vault-lift-fit.js';
import {VAULT_LIFT} from '../src/walk/vault.js';
import{createHash}from'node:crypto';
import {requirePreparedFresh} from './prepared-identity-v2.mjs';
import {readPreparedWorld,addPreparedMover} from '../src/v2/prepared-codec.js';
import fs from 'node:fs/promises';
import layout from 'v2-layout';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createShip} from '../src/model.js';
import {deferRoomFrames,restoreRoomAnchors} from '../src/plan/rooms.js';
import {buildSteps} from '../src/v2/world.js';
import {buildLaps} from './build-laps-v2.mjs';
import {prepareWalkWorld} from '../src/walk/prepare.js';
// The grid sampler's skin patches must not change after their grids are built (src/v2/patch-sampler.js).
import {verifyPatchGrids} from '../src/v2/patch-sampler.js';
import {STATIC_LIFT_PARTS} from '../src/walk/lifts.js';
import {rasterDecks} from '../src/walk/partitions.js';
import {planRails,railingMesh} from '../src/v2/railings.js';
import {railProbeList} from '../src/v2/rail-probes.js';
import {planMap,MAP} from '../src/walk/deck-map.js';
installWalkCanvas(createCanvas);
globalThis.FileReader??=class{readAsArrayBuffer(b){b.arrayBuffer().then(result=>{this.result=result;this.onloadend?.();});}};
export async function loadV2(){
 const lap=buildLaps('world');await MeshoptDecoder.ready;const data=await fs.readFile(process.env.LEO_V2_EXTERIOR||'output/leo-interior-v02/leo-exterior-web.glb');const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
 gltf.scene.traverse(o=>{const a=gltf.parser.associations.get(o);if(a?.nodes!==undefined)o.name=gltf.parser.json.nodes[a.nodes].name||o.name;else if(o.isMesh&&a?.meshes!==undefined)o.name=o.parent.name;});
 const exterior=gltf.scene.getObjectByName('01_EXTERIOR_REFINED_V31');deferRoomFrames();const ship=createShip({deferExterior:true,lazyInterior:true});ship.v2SourceExteriorSha256=createHash("sha256").update(data).digest("hex");ship.root.remove(ship.exterior);ship.root.add(exterior);ship.exterior=exterior;lap('exterior load');for(const step of buildSteps(ship))lap(step);lap('after the last step');
 ship.root.traverse(o=>{if(STATIC_LIFT_PARTS.test(o.name))o.visible=false;});return ship;
}
export async function preparedV2({map=false,artifact=false}={}){
 if(artifact)return loadPreparedV2ForChecking();
 const ship=await loadV2();console.log('v2 geometry built');const lap=buildLaps('world');const prepared=prepareWalkWorld(ship);console.log('v2 prepared',prepared.colliders.triangles);lap('prepare walk world');let plan={walls:[],rails:[],windows:[]},image;
 if(!map){plan=JSON.parse(await fs.readFile('output/leo-interior-v02/walk-plan.json','utf8'));const rails=railingMesh(plan.rails);ship.inside.add(rails);prepared.colliders.addStatic(rails);prepared.colliders.commit();}
 if(map){const decks=rasterDecks(ship);for(const d of decks)for(let k=0;k<d.plate.length;k++)if(d.plate[k]&&!d.designed[k]){d.designed[k]=1;d.height[k]=d.y;}const rails=planRails(decks,prepared.colliders,ship);console.log('v2 rails',rails.length);const railings=railingMesh(rails);ship.inside.add(railings);prepared.colliders.addStatic(railings);prepared.colliders.commit();plan.rails=rails;plan.railProbes=railProbeList(ship.v2RailProbes);plan.guardSupport=ship.v2GuardSupport;console.log('v2 raster guard support',JSON.stringify({inputRows:ship.v2GuardSupport.inputRows,removedRows:ship.v2GuardSupport.removed.length,removedMetres:ship.v2GuardSupport.removedMetres}));
 const maps=planMap(ship,decks,rails),c=createCanvas(MAP.nx,MAP.nz*maps.length),ctx=c.getContext('2d'),pixels=ctx.createImageData(c.width,c.height);let i=0;for(const d of maps)for(const v of d.data){pixels.data[i++]=v*50;pixels.data[i++]=v*50;pixels.data[i++]=v*50;pixels.data[i++]=255;}ctx.putImageData(pixels,0,0);image=c.toBuffer('image/png');
 }lap(map?'rails and walk map':'walk plan rails');verifyPatchGrids();return {ship,prepared,plan,image};
}

export async function loadPreparedV2ForChecking(){
 const base='output/leo-interior-v02/prepared-walk',integrity=await requirePreparedFresh(base),metadataName=integrity.files.includes('world.bin')?'world.bin':'world.json.gz',loaded=await readPreparedWorld(new URL('../'+base+'/',import.meta.url),{skipImages:true,metadataName,fetchBytes:n=>fs.readFile(base+'/'+n)}),ship=loaded.ship,col=ship.v2PreparedColliders;
 restoreRoomAnchors(ship.root,ship.v2RoomAnchors);ship.layout=layout;col.addStatic=()=>{throw Error('Full walk flood must use the prepared static collision geometry');};col.commit=()=>{};col.addMover=(name,ignored,matrix)=>{const source=col.v2PreparedMovers.get(name+'_car')?.[0];if(!source)throw Error('Missing actual walk lift car collision template: '+name);return addPreparedMover(col,name,source.bvh,matrix);};
 const privateCar=col.v2PreparedMovers.get('clubhouse-lift-car')?.[0];if(!privateCar)throw Error('Missing actual prepared clubhouse car');if(col.v2PreparedMovers.get('freight-airlock')?.length!==4)throw Error('Missing actual prepared leaves for the two freight airlocks');const privateLift={id:'clubhouse-tube-lift',centre:new T.Vector3().setFromMatrixPosition(privateCar.matrix).toArray(),radius:1.1,stops:VAULT_LIFT.stops.map((stop,i)=>{const matrix=clubhouseDockMatrix(VAULT_LIFT,i);addPreparedMover(col,'clubhouse-check-'+stop.deck,privateCar.bvh,matrix);return{...stop,centre:new T.Vector3().setFromMatrixPosition(matrix).toArray(),landing:new T.Vector3(0,0,2.2).applyMatrix4(matrix).toArray()}})};
 const plan=JSON.parse(await fs.readFile('output/leo-interior-v02/walk-plan.json','utf8'));console.log('Loaded the public walk prepared geometry and versioned collision BVHs; no hull fitting or BVH construction');return {ship,prepared:{colliders:col,dropped:0,restSpots:ship.v2PreparedRest,seats:ship.v2PreparedSeats.map(i=>ship.v2PreparedRest[i]),lounge:null,privateLifts:[privateLift]},plan,artifact:integrity.sha256};
}
