import {Box3, BufferGeometry, CullFaceNone, Frustum, LessEqualDepth, Material, Matrix4, NoBlending, Object3D, Vector3} from 'three';
import {memberPieces,piecesUnchanged} from './member-pieces.js';
import {clusteredBounds} from './clustered-bounds.js';
import {tightMemberBounds} from './indexed-draw-box.js';
import {geometryKept} from './shader-hooks.js';
import {isMainTarget} from './main-target.js';

// A local box under an affine matrix. For each output coordinate only
// two corners can be extrema. Select them by coefficient sign, preserving
// the multiply/add order in Vector3.applyMatrix4 (including reflections).
// Empty boxes and projective matrices keep Three's general path.
export function toWorldBounds(out,local,matrix){
 const a=local.min,b=local.max,e=matrix.elements;
 if(local.isEmpty()||e[3]!==0||e[7]!==0||e[11]!==0||e[15]!==1)return out.copy(local).applyMatrix4(matrix);
 const ax=a.x,ay=a.y,az=a.z,bx=b.x,by=b.y,bz=b.z;
 out.min.set(
  e[0]*(e[0]<0?bx:ax)+e[4]*(e[4]<0?by:ay)+e[8]*(e[8]<0?bz:az)+e[12],
  e[1]*(e[1]<0?bx:ax)+e[5]*(e[5]<0?by:ay)+e[9]*(e[9]<0?bz:az)+e[13],
  e[2]*(e[2]<0?bx:ax)+e[6]*(e[6]<0?by:ay)+e[10]*(e[10]<0?bz:az)+e[14]);
 out.max.set(
  e[0]*(e[0]<0?ax:bx)+e[4]*(e[4]<0?ay:by)+e[8]*(e[8]<0?az:bz)+e[12],
  e[1]*(e[1]<0?ax:bx)+e[5]*(e[5]<0?ay:by)+e[9]*(e[9]<0?az:bz)+e[13],
  e[2]*(e[2]<0?ax:bx)+e[6]*(e[6]<0?ay:by)+e[10]*(e[10]<0?az:bz)+e[14]);
 return out;
}

// Room features and lift shafts the rest of the frame hides are left out of the main pass, as the GPU measures it.
// Seen from the arrival hall looking down the ship, about a third of the drawn meshes changed no pixel: the dressing,
// vehicles and fittings of rooms behind walls (a cargo bay, a cold room, a container maze, other decks' rooms), and the
// lift cars in their shafts. The hall's walls are glass, so neither the floor occlusion (src/v2/floor-occlusion.js, one
// covering floor or wall triangle) nor room culling's probe rays (phase4-culling.js, which see through glass) can tell.
// Here each group (a feature root: a room's dressing or a vehicle; a lift) has a world box, and after the main pass's
// opaque draws (before the glass and anything transparent, so glass hides nothing) the box is drawn with no colour and
// no depth write inside a WebGL2 occlusion query against the depth those draws left. A group whose box shows no sample
// is hidden: its draws, and its rows in the feature batches, are left out of the next main passes, and its box is
// queried again each frame; a group in view is queried every `recheck` frames. An answer is only used while the eye is
// within `reach` metres of where it was asked (a turn of the third-person camera moves the eye), within `stale` frames,
// and while the group's box is unchanged; otherwise the group draws. So whatever goes wrong only draws more: a box the
// eye is in, an unanswered query, a teleport, a group added later, a missing WebGL2 query.
// Guards (from a read of this code by Fable 5.2): each frame's queries start with a canary box just in front of the eye
// that must show, or the frame's answers are dropped (a failed draw reads as hidden); an answer about a box partly off
// the view counts only while the view has not turned (the part off the view was never tested); a group with a skinned,
// point, never-culled or vertex-moving member is never hidden (its box cannot be trusted); and a member found outside
// its group's box when about to be left out draws, and the group is measured again.
// Main camera only; other cameras (the photo booth, portable views) draw all. On by default where it was measured
// (Chrome and Edge on Windows: Chromium's ANGLE on Direct3D 11, occlusionByDefault); ?occlusion=1 turns it on elsewhere, and
// ?occlusion=0 off, to compare.
// Drawn where its geometry says, or recoloured only by its own hook (see measure()): the material says so and its hook is
// the one marked so, or corner shading's wrapping it. A copy given another hook of its own loses the mark.
const recolours = h => h?.recolourOnly === true || h?.cornerShade === true;
const kept = m => geometryKept(m) || m.userData?.recolourOnly === true && recolours(m.onBeforeCompile) && !m.isShaderMaterial && !m.isRawShaderMaterial && !m.displacementMap;
const corners = new Uint8Array([0,0,0, 1,0,0, 1,1,0, 0,1,0, 0,0,1, 1,0,1, 1,1,1, 0,1,1]);
const faces = new Uint8Array([0,2,1, 0,3,2, 4,5,6, 4,6,7, 0,1,5, 0,5,4, 3,7,6, 3,6,2, 0,4,7, 0,7,3, 1,2,6, 1,6,5]);

function program(gl, log, clustered=false,capacity=16) {
 const vs = `#version 300 es
in vec3 corner;
uniform mat4 viewProjection;
${clustered ? 'uniform vec3 boxesLo['+capacity+'],boxesHi['+capacity+'];' : 'uniform vec3 lo,hi;'}
${log ? 'out float vFragDepth;' : ''}
void main() {
 gl_Position = viewProjection * vec4(mix(${clustered?"boxesLo[gl_InstanceID],boxesHi[gl_InstanceID]":"lo, hi"}, corner), 1.0);
 ${log ? 'vFragDepth = 1.0 + gl_Position.w;' : ''}
}`;
 // three's logdepthbuf_fragment for a perspective camera, so the box's depth is the walk's own.
 const fs = `#version 300 es
precision highp float;
${log ? 'uniform float logDepthBufFC;\nin float vFragDepth;' : ''}
out vec4 colour;
void main() {
 colour = vec4(0.0);
 ${log ? 'gl_FragDepth = log2(vFragDepth) * logDepthBufFC * 0.5;' : ''}
}`;
 const p = gl.createProgram();
 for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
  const s = gl.createShader(type);
  gl.shaderSource(s, text);
  gl.compileShader(s);
  gl.attachShader(p, s);
  gl.deleteShader(s);
 }
 gl.bindAttribLocation(p, 0, 'corner');
 gl.linkProgram(p);
 if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl.deleteProgram(p); return null; }
 return p;
}

/** Whether occlusion is on without ?occlusion: where it was measured, Chromium's ANGLE on Direct3D 11 (Chrome and Edge on
 * Windows). Firefox on Windows names ANGLE on Direct3D 11 too, but was not measured. */
export function occlusionByDefault(gl) {
 const debug = gl.getExtension('WEBGL_debug_renderer_info'), name = debug ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : '';
 const agent = typeof navigator === 'undefined' ? '' : navigator.userAgent;
 // Not inside another page (the Otherside embed) until it has been tried there.
 const framed = typeof window !== 'undefined' && window.top !== window;
 return !framed && /ANGLE/.test(name) && /Direct3D11|D3D11/i.test(name) && /Chrome\//.test(agent) && !/Firefox\//.test(agent);
}

/** roots: the groups, or a function giving them, asked again whenever the members are refreshed (for groups made later).
 * A group is an object (its root: it may gain children later) or {name, parts: [objects]}, several roots that make one
 * group (pieces of one place that share no parent of their own). No object may be in two groups. Returns {stats,
 * hiddenRoot(root), dispose()} or null. */
export function createGroupOcclusion(renderer, scene, camera, roots, {recheck = 16, reach = .5, stale = 45, most = 128, pad = .05, tightBounds = false, meshPieces = false, wideBounds = false, budgetQueries = false, trust = true, gate = false, fastCheck = true, fastBegin = true} = {}) {
 const boundedGuide=m=>tightBounds&&trust&&m?.onBeforeCompile?.shipPlateOffsets===true&&m.onBeforeCompile.solidPlateWitness===true&&!m.displacementMap&&!m.isShaderMaterial&&!m.isRawShaderMaterial;
 const gl = renderer.getContext();
 // With reversed depth (main-target.js) the boxes' program is the plain one: three reverses the depth test it sets, and the
 // camera's projection is the reversed one.
 if (typeof WebGL2RenderingContext === 'undefined' || !(gl instanceof WebGL2RenderingContext) || gl.isContextLost()) return null;
 const log = !!renderer.capabilities.logarithmicDepthBuffer, prog = program(gl, log, tightBounds,16);
 if (!prog) return null;
 const at = {viewProjection: gl.getUniformLocation(prog, 'viewProjection'), lo: gl.getUniformLocation(prog, tightBounds?'boxesLo[0]':'lo'), hi: gl.getUniformLocation(prog, tightBounds?'boxesHi[0]':'hi'),
  fc: log ? gl.getUniformLocation(prog, 'logDepthBufFC') : null};
 const vao = gl.createVertexArray(), vbo = gl.createBuffer(), ibo = gl.createBuffer();
 {
  const array = gl.getParameter(gl.ARRAY_BUFFER_BINDING), was = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.UNSIGNED_BYTE, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
  gl.bindVertexArray(was);
  gl.bindBuffer(gl.ARRAY_BUFFER, array);
 }
 const stats = {groups: 0, inView: 0, hidden: 0, skipped: 0, queries: 0, answers: 0, canaryFailed: 0, strays: 0, overlaps: 0, pendingPeak: 0, ms: 0, gated: 0, gatedParts: 0, couldGate: 0, couldGateParts: 0, gateMs: 0, compared: 0};
 const groups = [], movers = [], byRoot = new Map(), member = new WeakMap(), pool = [], pending = [];
 const loArray=new Float32Array(3*16),hiArray=new Float32Array(3*16);
 let depth = 0;
 const baseHook = Object3D.prototype.onBeforeRender, baseAfter = Object3D.prototype.onAfterRender, baseMaterialHook = Material.prototype.onBeforeRender, gatedRoots = [], candidates = [];
 const eye = new Vector3(), previous = new Vector3(), ahead = new Vector3(), viewProjection = new Matrix4(), frustum = new Frustum(), box = new Box3(), part = new Box3();
 const instanced = new WeakMap(), checked = new WeakMap(), remeasure = new Set(), untrusted = new WeakSet();
 // Initial enrolment is one synchronous inventory. Many indexed fittings
 // use a single prepared POSITION pool. Three scans the whole pool to
 // bound the base geometry, irrespective of which indices this mesh
 // draws. Scan once here, retaining *independent* boxes for the meshes.
 let firstBoxes=new WeakMap();
 function shapeBounds(geo){
  const pos=geo.attributes.position;
  if(!firstBoxes||!pos?.isBufferAttribute||pos.count<1024||
     geo.morphAttributes.position||geo.computeBoundingBox!==BufferGeometry.prototype.computeBoundingBox){
   geo.computeBoundingBox();return;
  }
  const saved=firstBoxes.get(pos);
  if(saved&&saved.version===pos.version&&saved.array===pos.array){
   (geo.boundingBox??=new Box3()).copy(saved.box);return;
  }
  geo.computeBoundingBox();
  firstBoxes.set(pos,{version:pos.version,array:pos.array,box:geo.boundingBox.clone()});
 }
 // An instanced member's own bounds, again whenever its instances change.
 function instanceBounds(o) {
  const pos = o.geometry.attributes.position, key = o.count + ':' + o.instanceMatrix.version + ':' + o.geometry.id + ':' + (pos?.isInterleavedBufferAttribute ? pos.data.version : pos?.version);let c = instanced.get(o);
  // (the geometry's own bounds again only when its positions changed: instances moving alone reuse them)
  const shape = o.geometry.id + ':' + (pos?.isInterleavedBufferAttribute ? pos.data.version : pos?.version);
  if (!c || c.key !== key || c.pos !== pos || c.matrix !== o.instanceMatrix) {
   if ((!c || c.shape !== shape || c.pos !== pos) && (pos?.array || pos?.data?.array)) shapeBounds(o.geometry);
   o.computeBoundingBox(); c = {key, pos, shape, matrix: o.instanceMatrix}; instanced.set(o, c);
  }
  return o;
 }
 const vp = new Float32Array(16);
 let step = 0, frame = 0, built = -Infinity, boxTurn = 0, issued = true, main = false, disposed = false, enabled = true;

 // Members: every object under a root belongs to its group (refreshed now and then for children added later).
 function enrol() {
  stats.overlaps = 0;
  const now = typeof roots === 'function' ? roots() : roots, current = new Set(now);
  // A group whose root is no longer given (a removed visitor's thing) is dropped, and draws.
  for (let i = groups.length - 1; i >= 0; i--) {
   const g = groups[i];
   if (current.has(g.root)) continue;
   g.hidden = false; g.last = null; g.dropped = true; byRoot.delete(g.root); groups.splice(i, 1);
   const m = movers.indexOf(g);if (m >= 0) movers.splice(m, 1);
  }
  for (const root of now) {
   let g = byRoot.get(root);
   if (!g) {
    const parts = root.isObject3D ? [root] : [...root.parts];
    // (every field a group ever gets, from the start: one shape for all, so the loops over every group each frame read
    // their fields from one shape rather than several)
    g = {id: groups.length, root, parts, box: new Box3(), raw: new Box3(), matrices: parts.map(o => o.matrixWorld.clone()), version: 0, moved: false, hidden: false, last: null, misses: 0,
     inView: false, gate: false, drawables: 0, record: null, pieces: null, stamp: null, dropped: false, tooLarge: false, askView: -1, askVersion: -1, askNear: -1, asked: null};
    groups.push(g); byRoot.set(root, g); measure(g);
   } else if (!root.isObject3D && root.parts.length !== g.parts.length) {
    g.parts = [...root.parts]; g.matrices = g.parts.map(o => o.matrixWorld.clone()); measure(g);
   }
    // An object already in another group stays there (and is counted): one answer per object. One new to the group is
   // measured before the group can be left out again, so a skinned or vertex-moving newcomer is known as such.
   for (const piece of g.parts) piece.traverse(o => {
    const was = member.get(o);
    if (was && was !== g && !was.dropped) { stats.overlaps++; return; }
    if (was !== g) { member.set(o, g); remeasure.add(g); }
   });
  }
  stats.groups = groups.length;
 }
 // What a node must still be for its group to be gated: where it is, how many children it has, and what it draws (its
 // geometry and buffers with their versions, draw range, instances, materials). Anything else (a node added, moved,
 // re-parented, a geometry swapped, a buffer rewritten) leaves the group to three until it is measured again.
 const version = a => a ? (a.isInterleavedBufferAttribute ? a.data.version : a.version) : undefined;
 function signature(o) {
  const g = o.geometry, p = g?.attributes?.position, ix = g?.index, im = o.instanceMatrix, box = o.userData?.occlusionBox;
  return {o, n: o.children.length, parent: o.parent, m: o.matrixWorld.clone(), g, p, pv: version(p), ix, iv: version(ix), s: g?.drawRange.start, c: g?.drawRange.count,
   im, imv: im?.version, count: o.count, mat: o.material, mats: [o.material].flat(), hooks: hooksOf(o), box, boxAt: box?.isBox3 ? box.clone() : null};
 }
 const hooksOf = o => [o.onBeforeRender, o.onAfterRender, o.frustumCulled, ...[o.material].flat().filter(Boolean).flatMap(m => [m.onBeforeRender, m.onBeforeCompile, m.displacementMap])];
 // same() runs over every node of every group about to be gated, every frame: `fastCheck` makes the comparison by
 // arrays without its arrays. It reads the very properties sameByArrays reads, in its order (every hook hooksOf() reads,
 // before any is compared), and compares them with the same recorded values; only a material array (a few
 // multi-material meshes) still goes through the arrays. So both ways answer alike, whatever a node's properties do when
 // read. ?gatecheck=0 (fastCheck false) compares every node by arrays, to compare.
 const same = g => fastCheck ? sameInPlace(g) : sameByArrays(g);
 function sameInPlace(g) {
  for (const r of g.record) {
   const o = r.o, geo = o.geometry;
   if (o.children.length !== r.n || o.parent !== r.parent || o.material !== r.mat || geo !== r.g || o.instanceMatrix !== r.im || o.count !== r.count) return false;
   if (geo && (geo.attributes.position !== r.p || version(r.p) !== r.pv || geo.index !== r.ix || version(r.ix) !== r.iv || geo.drawRange.start !== r.s || geo.drawRange.count !== r.c)) return false;
   if (r.im && r.im.version !== r.imv || g.stamp?.get(o)?.sub && !piecesUnchanged(o,g.stamp.get(o).sub)) return false;
   const box = o.userData?.occlusionBox;if (box !== r.box || r.boxAt && !r.boxAt.equals(box)) return false;
   // The materials, as `[o.material].flat()` against r.mats.
   const mat = o.material;
   if (Array.isArray(mat)) {
    const mats = [mat].flat();if (mats.length !== r.mats.length || mats.some((m, i) => m !== r.mats[i])) return false;
   } else if (r.mats.length !== 1 || mat !== r.mats[0]) return false;
   // The hooks, as hooksOf(o) against r.hooks: the node's three and its material read first, then the material's three.
   const before = o.onBeforeRender, after = o.onAfterRender, culled = o.frustumCulled, m = o.material, hooks = r.hooks;
   if (Array.isArray(m)) {
    const list = [before, after, culled, ...[m].flat().filter(Boolean).flatMap(x => [x.onBeforeRender, x.onBeforeCompile, x.displacementMap])];
    if (list.length !== hooks.length || list.some((h, i) => h !== hooks[i])) return false;
   } else if (m) {
    const a = m.onBeforeRender, b = m.onBeforeCompile, c = m.displacementMap;
    if (hooks.length !== 6 || before !== hooks[0] || after !== hooks[1] || culled !== hooks[2] || a !== hooks[3] || b !== hooks[4] || c !== hooks[5]) return false;
   } else if (hooks.length !== 3 || before !== hooks[0] || after !== hooks[1] || culled !== hooks[2]) return false;
   if (!o.matrixWorld.equals(r.m)) return false;
  }
  return true;
 }
 function sameByArrays(g) {
  for (const r of g.record) {
   const o = r.o, geo = o.geometry;
   if (o.children.length !== r.n || o.parent !== r.parent || o.material !== r.mat || geo !== r.g || o.instanceMatrix !== r.im || o.count !== r.count) return false;
   if (geo && (geo.attributes.position !== r.p || version(r.p) !== r.pv || geo.index !== r.ix || version(r.ix) !== r.iv || geo.drawRange.start !== r.s || geo.drawRange.count !== r.c)) return false;
   if (r.im && r.im.version !== r.imv || g.stamp?.get(o)?.sub && !piecesUnchanged(o,g.stamp.get(o).sub)) return false;
   const box = o.userData?.occlusionBox;if (box !== r.box || r.boxAt && !r.boxAt.equals(box)) return false;
   const mats = [o.material].flat();if (mats.length !== r.mats.length || mats.some((m, i) => m !== r.mats[i])) return false;
   const hooks = hooksOf(o);if (hooks.length !== r.hooks.length || hooks.some((h, i) => h !== r.hooks[i])) return false;
   if (!o.matrixWorld.equals(r.m)) return false;
  }
  return true;
 }
 // A group's world box: its drawables' bounds (an instanced mesh's own, over its instances).
 function measure(g) {
  // (`fastBegin`: the parts' matrices this measure goes by, whoever asked for it, so the check of a group shown again
  // compares with the place its box was measured at: one moved away while its band was hidden, measured in turn there
  // and moved back is measured again)
  if (fastBegin) for (let i = 0; i < g.parts.length; i++) g.matrices[i].copy(g.parts[i].matrixWorld);
  // Hidden members too (each with the world matrix it has: the walk leaves a hidden branch's alone), so one shown later
  // is already inside.
  box.makeEmpty();const subset=tightBounds?[]:null,stamp=tightBounds?new Map():null;
  // Gating (`gate`): a group with every member trusted, no light (hiding one changes every shader) and no hook of its own
  // on any node or material (a hidden-by-the-frame member still ran them), may be left out before three walks it, while
  // every node is as it was measured (see same()).
  let gateable = g.root.isObject3D === true, drawables = 0;
  for (const root of g.parts) root.traverse(o => {
   if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.geometry) return;
   // Bones, point sizes, a sprite turning to the eye, a batch's own instances, a shader that moves vertices, a part never
   // culled or bounds that cannot be read: such a member says
   // nothing of where it draws, so it always draws and stays out of the box; the rest of its group can still be left out.
   // Two ways back in: a material whose own hook only recolours (userData.recolourOnly: the kittens' and the actors'
   // looks, which corner shading may wrap, shading only), and a member that declares where
   // it can draw (userData.occlusionBox, a Box3 in its own space that holds every place its shader or its code can move
   // its vertices to: the lounge's doors and hammocks, the aquarium's fish).
   // (`trust` false: neither, to compare.)
   drawables += Array.isArray(o.material) ? Math.max(1, o.geometry.groups.length) : 1;
   const declared = trust && o.userData.occlusionBox?.isBox3 === true;
   if (o.isSkinnedMesh || o.isPoints || o.isSprite || o.isBatchedMesh || !declared && ((!o.frustumCulled&&!(meshPieces&&o.isMesh&&o.geometry.attributes.position?.array&&o.onBeforeRender===baseHook&&o.onAfterRender===baseAfter)) || [o.material].flat().some(m => m && !(trust ? kept(m)||boundedGuide(m) : geometryKept(m)))) || !memberBox(o, part)) { untrusted.add(o); gateable = false; return; }
   untrusted.delete(o);
   if (!part.isEmpty()) {box.union(part);if(subset){const sub=meshPieces&&!g.moved&&!declared?memberPieces(o,wideBounds):null;
     if(sub){subset.push(...sub.boxes);stamp.set(o,{box:part.clone(),sub});}
     else {subset.push(part.clone());stamp.set(o,{box:part.clone()});}}}
  });
  if(subset){
   const pieces=clusteredBounds(subset,16);let changed=!!pieces!==!!g.pieces||pieces&&(!g.pieces||g.pieces.length!==pieces.length||pieces.some((b,i)=>!b.equals(g.pieces[i])));
   g.pieces=pieces;g.stamp=stamp;if(changed){g.version++;g.last=null;g.hidden=false;}}
  const record = [];
  if (gateable && gate && !g.moved) for (const root of g.parts) root.traverse(o => {
   const materials = [o.material].flat().filter(Boolean);
   // (and every node already a member of this group: one added since enrolment still draws on its own)
   if (o.isLight || o.isLOD || member.get(o) !== g || o.onBeforeRender !== baseHook || o.onAfterRender !== baseAfter || materials.some(m => m.onBeforeRender !== baseMaterialHook)) gateable = false;
   record.push(signature(o));
  });
  // (drawables: the draws its members would have been skipped as, counted whole: a member off the view counts too, so the
  // density count quad-facing keeps can run a few draws high while a group is gated; it decides at 850-900 draws)
  g.gate = gateable && g.misses < 3; g.drawables = drawables; g.record = gate && gateable && !g.moved ? record : null;
  if (!box.equals(g.raw)) {
   // A box that changed after it was first measured belongs to something that moves: it gets room to move until measured again.
   if (g.version && !g.raw.isEmpty() && !g.moved) { g.moved = true; movers.push(g); }
   g.raw.copy(box);g.box.copy(box);
   if (g.moved) g.box.expandByScalar(.5);
   g.version++;
  }
 }
 // A group draws nothing while it or a parent is hidden (a deck band out of the view's heights; a root the deck merges
 // copied, kept hidden): it is neither asked about nor counted.
 const parentsSeen=new WeakMap();
 function visibleThisFrame(o){if(!o)return false;if(o===scene)return true;
  const mark=parentsSeen.get(o);if(mark===frame)return true;if(mark===-frame)return false;
  const yes=o.visible&&visibleThisFrame(o.parent);parentsSeen.set(o,yes?frame:-frame);return yes;}
 const shown = o => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; };
 // Whether any part of a group has a world matrix other than the one it was measured with (Matrix4.equals, written out:
 // no closure a group).
 function movedSince(g) {
  const parts = g.parts, matrices = g.matrices;stats.compared += parts.length;
  for (let i = 0; i < parts.length; i++) {
   const a = matrices[i].elements, b = parts[i].matrixWorld.elements;
   for (let k = 0; k < 16; k++) if (a[k] !== b[k]) return true;
  }
  return false;
 }
 const release = q => pool.push(q);
 function poll() {
  // Canaries first: a frame's answers count only once its canary has shown.
  for (const pass of [true, false])
   for (let i = 0; i < pending.length;) {
    const p = pending[i];
    if (p.canary !== pass || !pass && p.batch.ok === null || !gl.getQueryParameter(p.q, gl.QUERY_RESULT_AVAILABLE)) { i++; continue; }
    const shown = !!gl.getQueryParameter(p.q, gl.QUERY_RESULT);
    release(p.q); pending[i] = pending[pending.length - 1]; pending.pop();
    if (p.canary) { p.batch.ok = shown; if (!shown) stats.canaryFailed++; continue; }
    const g = p.g;
    // Only the newest answer counts, and none from a frame whose canary failed.
    if (!p.batch.ok || g.last && g.last.frame > p.frame) continue;
    g.last = {shown, frame: p.frame, eye: p.eye, ahead: p.ahead, whole: p.whole, vp:p.vp, version: p.version};
    stats.answers++;
   }
 }
 // Before the main pass: answers in, then which groups it leaves out.
 function begin() {
  frame++;
  if (frame - built > 600) { built = frame; enrol(); }
  // Boxes measured again: a group whose root has moved, at once; one seen moving before, every fourth frame; the rest
  // in turn, two a frame (for parts that move inside a root that stays).
  // Synthetic groups can have thousands of static pieces. A stale enclosing
  // box never authorizes a skip by itself: inside() still checks each member
  // against the queried footprint. Fully gated roots also revalidate same().
  // (`fastBegin`: in the loop over the groups below, for the groups shown this frame alone. The pass over every group
  // was about half of this module's time a frame in the arrival hall, 0.33 ms of 0.8 for 733 groups, and most of them
  // are on decks the frame does not show; ?occlusionbegin=0 compares every group here, as before, to compare.)
  stats.compared = 0;
  if (!fastBegin) for (const g of groups) if ((!budgetQueries||g.root.isObject3D||g.moved||(g.id+frame)%12===0)&&g.parts.some((o, i) => !g.matrices[i].equals(o.matrixWorld))) { g.parts.forEach((o, i) => g.matrices[i].copy(o.matrixWorld)); measure(g); }
  for (const g of movers) if ((frame + g.id) % 4 === 0) measure(g);
  for (let n = 0; n < 2 && groups.length; n++, boxTurn++) measure(groups[boxTurn % groups.length]);
  for (const g of remeasure) measure(g);
  remeasure.clear();
  poll();
  camera.updateMatrixWorld();
  previous.copy(eye);
  eye.setFromMatrixPosition(camera.matrixWorld);
  // How far the eye moved since the last frame: a moving eye asks about hidden groups every frame, with boxes grown by a
  // few frames of that movement, so what comes out from behind a wall's edge is asked about before it shows.
  step = Math.min(eye.distanceTo(previous), reach);
  ahead.setFromMatrixColumn(camera.matrixWorld, 2).normalize().negate();
  viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(viewProjection, camera.coordinateSystem, camera.reversedDepth);
  stats.hidden = 0; stats.inView = 0;
  ungate();candidates.length = 0;const outerReady = !gate || outermost();stats.gated = 0; stats.gateMs = 0; stats.gatedParts = 0; stats.couldGate = 0; stats.couldGateParts = 0;
  for (const g of groups) {
   let on;
   if (fastBegin) {
    // A group not shown this frame is used nowhere in it (neither in view, hidden, gated nor asked about): its parts are
    // compared with where it was measured the first frame it is shown again, before anything here reads its box.
    const seen = g.parts.some(budgetQueries?visibleThisFrame:shown);
    if (seen && (!budgetQueries||g.root.isObject3D||g.moved||(g.id+frame)%12===0) && movedSince(g)) measure(g);
    on = seen && !g.box.isEmpty();
   } else on = !g.box.isEmpty() && g.parts.some(budgetQueries?visibleThisFrame:shown);
   const a = g.last;
   g.inView = on && frustum.intersectsBox(g.box);
   if (g.inView) stats.inView++;
   // A box partly off the view was tested only where it was on it: its answer holds only while the view has not turned.
   g.hidden = enabled && !!a && !a.shown && g.inView && a.version === g.version && frame - a.frame <= stale &&
    a.eye.distanceTo(eye) <= reach && (a.whole || (a.vp ? a.vp.equals(viewProjection) : a.ahead.dot(ahead) > STILL));
   if (g.hidden) stats.hidden++;
   // Gated: left out before three walks it (its root hidden until the frame is drawn), while hidden by the frame, never
   // seen moving, and every node as it was measured; a group found changed is measured again first. Only hidden groups:
   // three would set up each of their members for a draw the wrapper below then skips, while an out-of-view member costs
   // it only a frustum test, about what checking the member costs here.
   if (on && (g.hidden || !g.inView)) { stats.couldGate++; stats.couldGateParts += g.drawables; }
   if (gate && g.gate && g.record && g.hidden && !g.moved && outerReady) candidates.push(g);
  }
  issued = false;
 }
 // The gated roots shown again once the frame is drawn (and before the next one, whatever happened in between).
 // The candidates checked and hidden after every other module's scene hook has run (one could move a member).
 function gateNow() {
  const t0 = performance.now();
  for (const g of candidates) {
   if (!g.root.visible || !enabled || !gate || disposed || !g.hidden) continue;
   if (same(g)) { g.root.visible = false; gatedRoots.push(g.root); stats.gated++; stats.gatedParts += g.drawables; g.misses = 0; }
   // Found changed three times running (something in it animates without moving its box): left to three for good.
   else if (++g.misses >= 3) g.gate = false;
   else remeasure.add(g);
  }
  candidates.length = 0;stats.gateMs = performance.now() - t0;
 }
 function ungate() { for (const root of gatedRoots) root.visible = true; gatedRoots.length = 0; }
 // A box over a quarter of the view or more is in view all but always, and drawing it costs the GPU a large fill (its
 // depth is written per fragment): it is not asked about, so it draws.
 const corner = new Vector3();
 function large(b) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < 8; i++) {
   corner.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(camera.matrixWorldInverse);
   if (corner.z > -camera.near) return true;
   corner.applyMatrix4(camera.projectionMatrix);
   x0 = Math.min(x0, corner.x); x1 = Math.max(x1, corner.x); y0 = Math.min(y0, corner.y); y1 = Math.max(y1, corner.y);
  }
  return (Math.min(x1, 1) - Math.max(x0, -1)) * (Math.min(y1, 1) - Math.max(y0, -1)) > 1;
 }
 let viewId=0;
 const lastView=new Matrix4(),lastProjection=new Matrix4(),lastEye=new Vector3();
 let lastNear,lastSystem,lastReverse;
 // Cache only the projected size classification. Queries, their padding,
 // expiry and movement checks still run at their normal cadence. Compare
 // view and projection separately: large() clips in camera space first.
 function updateViewKey(){
  if(viewId&&camera.near===lastNear&&camera.coordinateSystem===lastSystem&&camera.reversedDepth===lastReverse&&
     lastEye.equals(eye)&&lastProjection.equals(camera.projectionMatrix)&&lastView.equals(camera.matrixWorldInverse))return;
  lastNear=camera.near;lastSystem=camera.coordinateSystem;lastReverse=camera.reversedDepth;
  lastEye.copy(eye);lastProjection.copy(camera.projectionMatrix);lastView.copy(camera.matrixWorldInverse);viewId++;
 }
 const STILL = Math.cos(.5 * Math.PI / 180);
 const whole = b => frustum.planes.every(p => p.distanceToPoint(corner.set(p.normal.x > 0 ? b.min.x : b.max.x, p.normal.y > 0 ? b.min.y : b.max.y, p.normal.z > 0 ? b.min.z : b.max.z)) >= 0);
 // After the opaque draws: ask about the groups in view, the hidden ones each frame, the others every `recheck` frames.
 function ask() {
  if (issued) return;
  issued = true;
  // Answers that stop coming (a driver that never makes them available) stop the asking, not the frame.
  if (!enabled || pending.length > 1024) return;
  const t = performance.now(), near = camera.near + .3, list = [];
  updateViewKey();
  for (const g of groups) {
   if (!g.inView) continue;
   if(budgetQueries&&!g.hidden&&(frame+g.id)%recheck!==0&&g.last?.version===g.version)continue;
   if(g.askView!==viewId||g.askVersion!==g.version||g.askNear!==near){
    // A component entirely behind the eye cannot consume samples. Still submit
    // ALL boxes to the query and expire clipped results at a changed view.
    g.tooLarge=g.pieces?g.pieces.some(b=>(!budgetQueries||frustum.intersectsBox(b))&&(b.distanceToPoint(eye)<=near||large(b))):g.box.distanceToPoint(eye)<=near||large(g.box);
    g.askView=viewId;g.askVersion=g.version;g.askNear=near;
   }
   if(g.tooLarge){g.last=null;continue;}
   // A hidden group every other frame (its answer then stays within `reach` of a running walker), one in view every `recheck`.
   if (g.hidden ? step < .01 && (frame + g.id) % (budgetQueries&&g.last?.whole?Math.min(recheck,8):2) !== 0 : (frame + g.id) % recheck !== 0 && g.last?.version === g.version) continue;
   list.push(g);
  }
  if (!list.length) return;
  if(budgetQueries){
   // A draw whose proof has expired stays visible. Refresh in turn so nearby
   // queries cannot monopolize the GPU when a view looks the length of a deck.
   list.sort((a,b)=>(a.asked??-1)-(b.asked??-1)||(b.hidden-a.hidden)||b.drawables-a.drawables||a.id-b.id);
  }else list.sort((a, b) => (b.hidden - a.hidden) || a.box.distanceToPoint(eye) - b.box.distanceToPoint(eye));
  // Hidden groups come first and are never cut: an unasked one would stay hidden on an old answer.
  if (list.length > most) list.length = budgetQueries?most:Math.max(most, list.filter(g => g.hidden).length);
  const state = renderer.state, program = gl.getParameter(gl.CURRENT_PROGRAM), was = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
  // three's own state calls, so its cache knows what is set; the program and vertex array go back as they were.
  state.setBlending(NoBlending);
  state.setCullFace(CullFaceNone);
  state.setPolygonOffset(false);
  state.buffers.color.setMask(false);
  state.buffers.depth.setTest(true);
  state.buffers.depth.setFunc(LessEqualDepth);
  state.buffers.depth.setMask(false);
  state.useProgram(prog);
  gl.bindVertexArray(vao);
  vp.set(viewProjection.elements);
  gl.uniformMatrix4fv(at.viewProjection, false, vp);
  if (log) gl.uniform1f(at.fc, 2.0 / (Math.log(camera.far + 1.0) / Math.LN2));
  const from = eye.clone(), facing = ahead.clone(), qp=budgetQueries?viewProjection.clone():null, batch = {ok: null};
  // The canary: a tiny box just past the near plane, straight ahead, in front of everything the frame drew.
  {
   const q = pool.pop() || gl.createQuery(), c = corner.copy(ahead).multiplyScalar(camera.near + .05).add(eye);
   gl.uniform3f(at.lo, c.x - .005, c.y - .005, c.z - .005);
   gl.uniform3f(at.hi, c.x + .005, c.y + .005, c.z + .005);
   gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, q);
   gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_BYTE, 0);
   gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);
   pending.push({q, canary: true, batch});
  }
  const grow = pad + 4 * step;
  for (const g of list) {
   g.asked=frame;const q = pool.pop() || gl.createQuery(), {min, max} = g.box;
   if(g.pieces){for(let i=0;i<g.pieces.length;i++){const b=g.pieces[i],j=3*i;loArray[j]=b.min.x-grow;loArray[j+1]=b.min.y-grow;loArray[j+2]=b.min.z-grow;hiArray[j]=b.max.x+grow;hiArray[j+1]=b.max.y+grow;hiArray[j+2]=b.max.z+grow;}gl.uniform3fv(at.lo,loArray,0,g.pieces.length*3);gl.uniform3fv(at.hi,hiArray,0,g.pieces.length*3);}
   else{gl.uniform3f(at.lo, min.x - grow, min.y - grow, min.z - grow);
   gl.uniform3f(at.hi, max.x + grow, max.y + grow, max.z + grow);}
   gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, q);
   if(g.pieces)gl.drawElementsInstanced(gl.TRIANGLES,36,gl.UNSIGNED_BYTE,0,g.pieces.length);else gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_BYTE, 0);
   gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);
   pending.push({q, g, frame, eye: from, ahead: facing, whole: whole(g.box), vp:qp, version: g.version, batch, canary: false});
  }
  gl.bindVertexArray(was);
  state.useProgram(program);
  state.buffers.color.setMask(true);
  stats.queries = list.length;
  stats.pendingPeak = Math.max(stats.pendingPeak, pending.length);
  stats.ms = performance.now() - t;
 }
 // A member's world box, as measure() takes it (null when its bounds cannot be read).
 function memberBox(o,out){
  const b=baseMemberBox(o,out);if(b&&tightBounds&&[o.material].flat().some(boundedGuide))b.expandByScalar(.025);return b;
 }
 function baseMemberBox(o, out) {
  const geo = o.geometry;
  if (trust && o.userData.occlusionBox?.isBox3) return toWorldBounds(out,o.userData.occlusionBox,o.matrixWorld);
  if (tightBounds && tightMemberBounds(o,out)) return out;
  if (o.isInstancedMesh) return toWorldBounds(out,instanceBounds(o).boundingBox,o.matrixWorld);
  if (!geo.boundingBox && !geo.attributes.position?.array) {
   const s = geo.boundingSphere;if (!s) return null;
   const r = s.radius * o.matrixWorld.getMaxScaleOnAxis();
   out.min.copy(s.center).applyMatrix4(o.matrixWorld).subScalar(r);out.max.copy(s.center).applyMatrix4(o.matrixWorld).addScalar(r);
   return out;
  }
  if (!geo.boundingBox) shapeBounds(geo);
  return toWorldBounds(out,geo.boundingBox,o.matrixWorld);
 }
 // Whether a member about to be left out lies inside its group's box (once a frame for each member).
 const own = new Box3();
 function inside(o, g) {
  const c = checked.get(o);
  if (c && c.frame === frame) return c.ok;
  const record=g.pieces?g.stamp.get(o):null;
  if(record?.sub&&!piecesUnchanged(o,record.sub))return false;
  const m = memberBox(o, own), b = g.pieces ? record?.box : g.box, t = .01;
  const ok = !!m && !!b && m.min.x >= b.min.x - t && m.min.y >= b.min.y - t && m.min.z >= b.min.z - t && m.max.x <= b.max.x + t && m.max.y <= b.max.y + t && m.max.z <= b.max.z + t;
  // (fastCheck: the member's entry kept and written again, not a new one a frame)
  if (fastCheck && c) { c.frame = frame; c.ok = ok; } else checked.set(o, {frame, ok});
  return ok;
 }
 const isMain = (view, world) => view === camera && world === scene && isMainTarget(renderer) && !scene.overrideMaterial &&
  !renderer.shadowMap.enabled && !renderer.xr?.isPresenting;
 const submit = renderer.renderBufferDirect;
 renderer.renderBufferDirect = function(view, world, geometry, material, object, group) {
  if (main && view === camera) {
   if (!issued && (material.transparent || material.transmission > 0) && isMainTarget(renderer)) ask();
   const g = member.get(object);
   if (g?.hidden && !untrusted.has(object) && (!tightBounds||object.userData.occlusionBox?.isBox3||kept(material)||boundedGuide(material))) {
    if (inside(object, g)) { stats.skipped++; return; }
    // A member outside its group's box (moved, re-parented, instances changed): it draws, and the group is measured again.
    g.hidden = false; g.last = null; remeasure.add(g); stats.strays++;
   }
  }
  return submit.apply(this, arguments);
 };
 const before = scene.onBeforeRender, after = scene.onAfterRender;
 scene.onBeforeRender = function(r, world, view, target) {
  // A lost context loses the program and every query with it: from then on everything draws.
  if (!disposed && gl.isContextLost()) api.dispose();
  main = !disposed && depth <= 1 && isMain(view, world);
  if (main) { stats.skipped = 0; begin(); }
  return before.apply(this, arguments);
 };
 // Gating happens last of all the scene's hooks: in a wrapper kept outermost (wrapped again, and no gating that frame,
 // whenever another module wraps the scene's hook after it), after every other module's hook has run.
 let outer = null;
 function outermost() {
  if (scene.onBeforeRender === outer) return true;
  const inner = scene.onBeforeRender;
  const me = function() { const result = inner.apply(this, arguments); if (scene.onBeforeRender === me && main && candidates.length) gateNow(); return result; };
  outer = me;
  scene.onBeforeRender = outer;
  return false;
 }
 scene.onAfterRender = function(r, world, view) {
  const result = after.apply(this, arguments);
  if (main) { ask(); main = false; }
  ungate();
  return result;
 };
 // Whatever happens inside a render (an error, a camera rendered within it), the gated roots are shown again after it.
 // A render inside another (a camera drawn from a hook, of the scene or any root) starts with every gated root shown again,
 // before its own matrix update, and leaves the outer render's main-pass state as it was; whatever happens, the gated
 // roots are shown again after the outermost render.
 const render = renderer.render;
 renderer.render = function() {
  const outerMain = main;if (depth > 0) { if (gatedRoots.length) ungate(); main = false; }depth++;
  try { return render.apply(this, arguments); }
  finally { depth--; if (depth > 0) main = outerMain; else if (gatedRoots.length) ungate(); }
 };
 enrol();
 firstBoxes=null;
 const api = {
  stats,
  /** For the feature batches: whether this frame leaves the root's rows out. */
  hiddenRoot: (root, o) => {
   const g = byRoot.get(root)??(tightBounds&&o?member.get(o):null);
   if (!g?.hidden || g.dropped || o && (untrusted.has(o)||tightBounds&&!o.userData.occlusionBox?.isBox3&&[o.material].flat().some(m=>!m||!kept(m)&&!boundedGuide(m)))) return false;
   if (!o || inside(o, g)) return true;
   g.hidden = false; g.last = null; remeasure.add(g); stats.strays++;
   return false;
  },
  /** For the Stats readout (frame-readout.js). */
  line: () => enabled && !disposed ? `hidden by the frame: ${stats.hidden} of ${stats.inView} room parts and lifts in view` : 'hidden by the frame: off',
  /** Gating on or off (for an A/B on one frame). */
  get gate() { return gate; },
  set gate(on) { const was = gate; gate = !!on; ungate(); if (gate && !was) for (const g of groups) remeasure.add(g); },
  get enabled() { return enabled; },
  set enabled(on) { enabled = !!on; if (!enabled) { for (const g of groups) g.hidden = false; ungate(); } },
  /** The in-place checks on or off (an A/B in one page; ?gatecheck=0 starts off). */
  get fastCheck() { return fastCheck; },
  // (switched, every group starts again: misses one way counted against the other would leave a group out of the A/B)
  set fastCheck(on) { if (fastCheck === !!on) return; fastCheck = !!on; for (const g of groups) { g.misses = 0; remeasure.add(g); } },
  /** The shown groups' matrix check alone, or every group's (an A/B in one page; ?occlusionbegin=0 starts off). */
  get fastBegin() { return fastBegin; },
  set fastBegin(on) { fastBegin = !!on; },
  /** Both comparisons of a gateable group's nodes with what was recorded, [by arrays, in place] (the checks: they must
   * agree), or null for a group with no record; `way` 'arrays' or 'place': that one alone (for nodes whose reads change
   * things, each way on a scene of its own). Without a root, over every group with one: {groups, nodes, unchanged,
   * differ} (differ: groups the two read differently). */
  compare(root, way) {
   if (root !== undefined) { const g = byRoot.get(root); return !g?.record ? null : way === 'arrays' ? sameByArrays(g) : way === 'place' ? sameInPlace(g) : [sameByArrays(g), sameInPlace(g)]; }
   const out = {groups: 0, nodes: 0, unchanged: 0, differ: 0};
   for (const g of groups) if (g.record) { const a = sameByArrays(g), b = sameInPlace(g); out.groups++; out.nodes += g.record.length; if (a) out.unchanged++; if (a !== b) out.differ++; }
   return out;
  },
  dispose() {
   disposed = true; main = false; ungate();
   for (const g of groups) g.hidden = false;
   if (!gl.isContextLost()) { for (const p of pending) gl.deleteQuery(p.q); for (const q of pool) gl.deleteQuery(q); }
   pending.length = pool.length = 0;
  },
 };
 return api;
}
