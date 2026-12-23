import {buildInTurns} from '../v2/yield-to-page.js';
import * as T from 'three';

// The prepared collision meshes have no room owner on the outer cabin front
// glass and adjacent trim. Locate their native triangles using each original
// door plane, then give them the same movement as the visible cabin envelope.
export function fitOuterCabinCollision(col, cabins, transforms) {
 const commit=buildInTurns(outerCabinSteps(col, cabins, transforms));
 return ()=>buildInTurns(commit());
}
export function* outerCabinSteps(col, cabins, transforms){
  const staged = new Map(), affected = new Set();
  const near = new T.Box3(), q = new T.Vector3();
  function* gather(c) {
    if (!c) return;
    for (const room of cabins) {
      if (room.row !== 'outer') continue;
      yield;
      const m = transforms.get(room.id);
      if (!m) continue;
      const [x, y, z] = room.door.center, [ox, oz] = room.door.outward;
      const half = room.width / 2 + .075, band = room.deck - 1;
      const rx = Math.abs(ox) * .45 + Math.abs(oz) * half;
      const rz = Math.abs(oz) * .45 + Math.abs(ox) * half;
      near.min.set(x - rx, y - .07, z - rz);
      near.max.set(x + rx, y + 3.57, z + rz);
      const reach = Math.min(room.coreDepth || 7.4, 7.4);
      for (const b of [c.bands.get(band - 1), c.bands.get(band)]) {
        if (!b) continue;
        const g = b.geometry, p = g.attributes.position, ix = g.index;
        let edits = staged.get(p.array);
        if (!edits) staged.set(p.array, edits = {p, vertices: new Map()});
        b.bvh.shapecast({
          intersectsBounds: box => box.intersectsBox(near),
          intersectsTriangle: (tri, face) => {
            const vs = [tri.a, tri.b, tri.c];
            const depth = vs.map(v => (v.x - x) * ox + (v.z - z) * oz);
            const along = vs.map(v => (v.x - x) * oz - (v.z - z) * ox);
            // Entire triangles must fit the cabin frontage. Leave the shared
            // floor slab, other cabins, and the opposite pressure hull alone.
            if (!depth.some(d => d >= -.45 && d <= .14) ||
                depth.some(d => d > .15) || along.some(d => Math.abs(d) > half) ||
                vs.some(v => v.y < y - .07 || v.y > y + 3.58)) return false;
            for (let j = 0; j < 3; j++) {
              if (depth[j] < -.45) continue;
              const i = ix ? ix.getX(face * 3 + j) : face * 3 + j, v = vs[j];
              if (!edits.vertices.has(i)) {
                q.copy(v).applyMatrix4(m);
                const t = Math.min(1, (depth[j] + reach) / (reach - .35));
                edits.vertices.set(i, [v.x + t * (q.x - v.x), v.z + t * (q.z - v.z)]);
              }
              affected.add(b);
            }
            return false;
          },
        });
      }
    }
    yield* gather(c.v2Ground);
  }
  yield* gather(col);

  // General ownership and native face fits run first. Some ranges share a
  // buffer, so commit only the recorded, once-transformed source vertices.
  return function* commit() {
    let vertices = 0;
    for (const {p, vertices: edits} of staged.values()) {
      for (const [i, [x, z]] of edits) {
        p.setX(i, x);
        p.setZ(i, z);
        vertices++;
      }
      if (edits.size) p.needsUpdate = true;
      yield;
    }
    for (const b of affected) {
      yield;
      b.bvh.refit();
      b.geometry.boundingBox?.expandByScalar(1.55);
    }
    return {vertices, bands: affected.size};
  };
}
