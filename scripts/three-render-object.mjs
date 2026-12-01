// The walk page's three with one change (esbuild plugin, walk-page.mjs): WebGLRenderer's private renderObject first
// asks the renderer's `renderObjectFirst(object, scene, camera, geometry, material, group)`, when one is set, and does
// nothing more with a draw it answers true for. It is null unless src/v2/draw-dispatch.js sets it, and then three is
// as it was. The renderer also keeps its own renderBufferDirect as `renderBufferDirectOwn`, recorded before it tells
// any devtools observer it exists: draw-dispatch.js decides early only over that function, not over a wrapper put in
// before the walk's (a tool that only records the draws three makes may vouch for its own by putting it there).
// node_modules is left as it is (another checkout's builds share it); the build fails unless each place
// below is in three's source exactly once, so a three update looks at this again.
// node scripts/three-render-object.mjs: checks the installed three takes the change.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const FILE = /[\\/]three[\\/]build[\\/]three\.module\.js$/;
const EDITS = [
 ['\t\tthis.renderBufferDirect = function ( camera, scene, geometry, material, object, group ) {',
  '\t\tthis.renderObjectFirst = null;\n\n\t\tthis.renderBufferDirect = function ( camera, scene, geometry, material, object, group ) {'],
 ['\t\t/**\n\t\t * Compiles all materials in the scene with the camera.',
  '\t\tthis.renderBufferDirectOwn = this.renderBufferDirect;\n\n\t\t/**\n\t\t * Compiles all materials in the scene with the camera.'],
 ['\t\tfunction renderObject( object, scene, camera, geometry, material, group ) {\n',
  '\t\tfunction renderObject( object, scene, camera, geometry, material, group ) {\n\n\t\t\tif ( _this.renderObjectFirst !== null && _this.renderObjectFirst( object, scene, camera, geometry, material, group ) === true ) return;\n'],
];
export function patchThreeRenderObject(source) {
 source = source.replace(/\r\n/g, '\n');
 if (source.includes('renderObjectFirst')) throw Error('three-render-object: three has renderObjectFirst already, not one place to add it');
 for (const [from, to] of EDITS) {
  const n = source.split(from).length - 1;
  if (n !== 1) throw Error(`three-render-object: three's build has ${n} of ${JSON.stringify(from.trim().slice(0, 60))}, not one`);
  source = source.replace(from, () => to);
 }
 return source;
}
/** The plugin for a build that loads three from its file (the plain `file` namespace). */
export const threeRenderObject = {name: 'three-render-object', setup(b) {
 b.onLoad({filter: FILE, namespace: 'file'}, async a => ({contents: patchThreeRenderObject(await fs.readFile(a.path, 'utf8')), loader: 'js', resolveDir: path.dirname(a.path)}));
}};
/** `plugin` (v2-plugin.mjs's, which loads every source itself, through its sourceAdapters) with three's module build
 * patched as that plugin loads it: what the plugin gives is patched, so its own changes to three stay. */
export function withThreeRenderObject(plugin) {
 return {name: plugin.name, setup(b) {
  const onLoad = (options, load) => b.onLoad(options, async a => {
   const out = await load(a);
   return out && !out.errors?.length && out.contents != null && FILE.test(a.path) ? {...out, contents: patchThreeRenderObject(typeof out.contents === 'string' ? out.contents : Buffer.from(out.contents).toString('utf8'))} : out;
  });
  return plugin.setup(new Proxy(b, {get: (target, key) => key === 'onLoad' ? onLoad : typeof target[key] === 'function' ? target[key].bind(target) : target[key]}));
 }};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
 const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '../node_modules/three/build/three.module.js');
 const out = patchThreeRenderObject(await fs.readFile(file, 'utf8'));
 console.log('three-render-object: ok,', out.split('renderObjectFirst').length - 1, 'uses');
}
