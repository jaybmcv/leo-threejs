import {TextureSource} from 'three';
import {createCanvas, loadImage} from '@napi-rs/canvas';

// GLTFExporter also creates intermediate normal and metal/roughness canvases.
// Keep their native data() method out of the raw pixel-array code path.
export function exportCanvas(width = 1, height = 1) {
  const canvas = createCanvas(width, height);
  Object.defineProperty(canvas, 'data', {value: undefined, configurable: true});
  canvas.toBlob = (callback, type = 'image/png') => callback(new Blob([canvas.toBuffer(type)], {type}));
  return canvas;
}

// Node-only compatibility for the selected Arrival canvas textures. Native
// Canvas.data() is a method; GLTFExporter mistakes it for DataTexture pixels.
// Keep other rooms' images untouched and stamp affected export roots so the
// existing scoped-model fingerprint cannot reuse the earlier blank exports.
export async function prepareArrivalCanvasExport(root) {
  await prepareBridgePlates(root);
  const images = new Set();
  root.traverse(object => {
    for (const material of [].concat(object.material || [])) {
      if (!material.name?.startsWith('Arrival_Retro_')) continue;
      const image = material.map?.image;
      if (!material.map?.isCanvasTexture || typeof image?.getContext !== 'function') continue;
      images.add(image);
      if (typeof image.data === 'function') {
        Object.defineProperty(image, 'data', {value: undefined, configurable: true});
      }
    }
  });
  if (images.size) root.userData.arrivalCanvasExportVersion = 1;
  return images.size;
}

// The browser loads these HD plates asynchronously. In Node the source holds
// the original data URL for the prepared walk, but GLTFExporter needs pixels.
// Only replace materials on the export copy, leaving the walk sources intact.
const exportMaterials = new WeakMap(), exportTextures = new WeakMap();
async function exportPlate(texture) {
  if (exportTextures.has(texture)) return exportTextures.get(texture);
  const {url} = texture.source.toJSON();
  const image = await loadImage(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
  const canvas = exportCanvas(image.width, image.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0);
  const copy = texture.clone();
  copy.source = new TextureSource(canvas);
  copy.source.toJSON = texture.source.toJSON;
  exportTextures.set(texture, copy);
  return copy;
}

async function prepareBridgePlates(root) {
  const nodes = [], materials = new Set();
  root.traverse(node => {
    for (const material of [].concat(node.material || [])) {
      if (material.map?.name !== 'Arrival bridge map' || material.map.image?.width) continue;
      materials.add(material);
      nodes.push(node);
    }
  });
  if (!nodes.length) return;
  for (const material of materials) {
    if (exportMaterials.has(material)) continue;
    const copy = material.clone();
    for (const key of ['map', 'normalMap', 'roughnessMap']) {
      if (material[key]) copy[key] = await exportPlate(material[key]);
    }
    exportMaterials.set(material, copy);
  }
  const replace = material => exportMaterials.get(material) || material;
  for (const node of nodes) {
    node.material = Array.isArray(node.material) ? node.material.map(replace) : replace(node.material);
  }
  root.userData.linerPlateExportVersion = 1;
}
