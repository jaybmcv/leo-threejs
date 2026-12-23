import * as T from 'three';
import {positionsKept} from './shader-hooks.js';
// Preserve Three's transparent ordering. Only rows submitted consecutively
// can share a command. Two-pass glass and custom blending keep their draws.
export function paneRun(m){
 // The near-opaque cabin screen masks depth ink. Its consecutive rows
 // keep both their submission order and depth writes in a multi-draw.
 const privacy=m?.name==='V2_local_frost'&&m.forceSinglePass&&m.opacity>=.9;
 return !!m&&(m.constructor===T.MeshStandardMaterial||m.constructor===T.MeshBasicMaterial)&&m.transparent&&(!m.depthWrite||privacy)&&m.depthTest&&m.colorWrite&&!m.wireframe&&!m.transmission&&!m.alphaHash&&!m.displacementMap&&!m.stencilWrite&&!m.polygonOffset&&!m.clippingPlanes?.length&&m.blending===T.NormalBlending&&(m.side!==T.DoubleSide||m.forceSinglePass)&&m.onBeforeRender===T.Material.prototype.onBeforeRender&&positionsKept(m)&&!Object.values(m).some(a=>a?.isTexture);
}
export function botanicalRun(m){
 return m?.constructor===T.MeshBasicMaterial&&m.name==='Liner / botanical cutouts'&&!!m.map&&m.vertexColors&&m.alphaToCoverage&&!m.transparent&&m.depthWrite&&m.depthTest&&!m.envMap&&!m.lightMap&&!m.aoMap&&!m.wireframe&&positionsKept(m);
}
