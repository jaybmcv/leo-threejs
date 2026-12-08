import assert from 'node:assert/strict';
import * as T from 'three';
import {createCanvas, ImageData, loadImage} from '@napi-rs/canvas';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {NodeIO} from '@gltf-transform/core';
import {prune} from '@gltf-transform/functions';
import {prepareArrivalCanvasExport, exportCanvas} from './arrival-canvas-export-v2.mjs';
import {modelFingerprint} from './scoped-models-v2.mjs';
const geometry = new T.PlaneGeometry(1, 1);
// The Ocean Liner floor no longer has a retro canvas. Use a small, asymmetric
// canvas to test the remaining retro furniture and vertical orientation.
const pattern = createCanvas(8, 8), paint = pattern.getContext('2d');
paint.fillStyle = '#774425'; paint.fillRect(0, 0, 8, 8);
paint.fillStyle = '#ebd4af'; paint.fillRect(0, 0, 8, 3);
const material = new T.MeshStandardMaterial({name:'Arrival_Retro_walnut', map:new T.CanvasTexture(pattern)});
const root = new T.Group();root.add(new T.Mesh(geometry, material));
const unrelatedImage = createCanvas(2, 2), unrelated = new T.Mesh(new T.PlaneGeometry(), new T.MeshStandardMaterial({name:'Lounge_fixture', map:new T.CanvasTexture(unrelatedImage)}));unrelated.visible=false;root.add(unrelated);
const originalData = unrelatedImage.data;
globalThis.ImageData=ImageData;globalThis.HTMLCanvasElement=createCanvas(1,1).constructor;
globalThis.FileReader=class{readAsArrayBuffer(b){b.arrayBuffer().then(result=>{this.result=result;this.onloadend?.();});}};
globalThis.document={createElement(){return exportCanvas();}};
const io=new NodeIO(),exporter=new GLTFExporter();
const exportDocument=async()=>{const d=await io.readBinary(new Uint8Array(await exporter.parseAsync(root,{binary:true,onlyVisible:true})));await d.transform(prune());return d;};
const before=await exportDocument();assert.deepEqual(before.getRoot().listMaterials()[0].getBaseColorFactor(),[0,0,0,0],'Negative fixture must reproduce the blank Node canvas export');
const fingerprint=modelFingerprint(root,'fixture');
assert.equal(await prepareArrivalCanvasExport(root),1);assert.notEqual(modelFingerprint(root,'fixture'),fingerprint,'Scoped exports must invalidate their prior blank output');
assert.equal(material.map.image.data,undefined);assert.equal(unrelatedImage.data,originalData,'Other rooms remain untouched');
const stable=modelFingerprint(root,'fixture');assert.equal(await prepareArrivalCanvasExport(root),1);assert.equal(modelFingerprint(root,'fixture'),stable,'Adapter must be idempotent');
const after=await exportDocument(),outputMaterial=after.getRoot().listMaterials()[0],texture=outputMaterial.getBaseColorTexture();assert(texture,'prune must preserve the patterned texture');assert.deepEqual(outputMaterial.getBaseColorFactor(),[1,1,1,1]);
const image=await loadImage(Buffer.from(texture.getImage())),canvas=createCanvas(image.width,image.height),ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);const actual=ctx.getImageData(0,0,image.width,image.height).data,source=material.map.image.getContext('2d').getImageData(0,0,image.width,image.height).data;
let mismatch=0;for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++)for(let c=0;c<4;c++)if(actual[(y*image.width+x)*4+c]!==source[((image.height-1-y)*image.width+x)*4+c])mismatch++;assert.equal(mismatch,0,'Export must preserve every RGBA pixel with glTF vertical texture orientation');
console.log('PASS Arrival Node canvas export: reproduced blank negative, opaque pixel-exact PNG survives prune, unrelated room untouched, cache invalidation and idempotence');

const {guideMaterials} = await import('../src/v2/arrival-bridge-fields.js');
const {metal, lens} = guideMaterials();
const bridge = new T.Group();
bridge.add(new T.Mesh(geometry, metal), new T.Mesh(geometry, lens));
await prepareArrivalCanvasExport(bridge);
assert.equal(metal.roughnessMap.image, null, 'prepared walk keeps the original URL source');
assert.equal(bridge.children[0].material.map, bridge.children[1].material.map);
const glb = await exporter.parseAsync(bridge, {binary:true, onlyVisible:true});
const doc = await io.readBinary(new Uint8Array(glb));
await doc.transform(prune());
const finish = doc.getRoot().listMaterials().find(m=>m.getName()===metal.name);
for (const [texture, size] of [[finish.getBaseColorTexture(),4096], [finish.getNormalTexture(),2048], [finish.getMetallicRoughnessTexture(),2048]]) {
  assert.deepEqual(texture.getSize(), [size, size]);
  const decoded = await loadImage(Buffer.from(texture.getImage()));
  const sample = createCanvas(32,32).getContext('2d');
  sample.drawImage(decoded, 0, 0, 32, 32);
  const data = sample.getImageData(0,0,32,32).data;
  assert(new Set(data.filter((v,i)=>i%4===1)).size > 1, 'plate must retain detail after export');
  if (texture === finish.getMetallicRoughnessTexture()) assert(data.every((v,i)=>i%4!==2 || v===255));
}
console.log('PASS Ocean Liner GLB colour, normal and packed roughness plates at source resolution');
