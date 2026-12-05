import {Material} from 'three';

// Shader hooks (material.onBeforeCompile) that only change shading mark themselves keepsGeometry (corner-shade.js),
// when whatever they wrap keeps it too, and so does a hook marked recolourOnly (the kittens' and the theatre cast's
// looks: kittens.public.js, theatre.public.js), which only changes the colour its texture gives: corner shading's wrap
// of it keeps geometry too, so the room features' batches (feature-batches.js) take those materials. Anything else may move vertices (the aquarium's fish, the lounge's
// swings) or discard fragments, so the owner bake (scripts/walk-owner-bake.scene.js) neither hides it nor counts it as a
// wall.
// `empty`: three's own empty hook, from the copy of three that made the material. A page that bundles its own three (the
// owner bake's) passes the walk's: its materials inherit that copy's, which no other copy's equals.
export const keepsGeometry=(hook,empty=Material.prototype.onBeforeCompile)=>!hook||hook===empty||hook.keepsGeometry===true||hook.recolourOnly===true;
// A material drawn where its geometry says: three's empty hook or one marked as keeping geometry, no shader of its own, no
// displacement.
export const geometryKept=(m,empty)=>!!m&&!m.isShaderMaterial&&!m.isRawShaderMaterial&&!m.displacementMap&&keepsGeometry(m.onBeforeCompile,empty);
// A hook marked keepsPositions leaves every vertex where its geometry says but may discard fragments (the atrium's room
// cards and the proxy fade's stand-ins dither themselves away near the camera): not a wall for the owner bake, but a
// triangle of it outside the view still reaches no pixel, which is all view-clip.js needs. Corner shading's wrap keeps it.
export const keepsPositions=(hook,empty)=>keepsGeometry(hook,empty)||hook.keepsPositions===true;
export const positionsKept=(m,empty)=>!!m&&!m.isShaderMaterial&&!m.isRawShaderMaterial&&!m.displacementMap&&keepsPositions(m.onBeforeCompile,empty);
