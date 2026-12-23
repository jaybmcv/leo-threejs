// What the Detail menu sets on the desktop's merged drawing (main.public.js; ?deskbatch=low keeps the atrium geometry
// pack's own levels). In the open atrium the haze (atrium-visibility.js) is clear to the 450 m far plane: Balanced closes
// it in, and Performance brings it to the corridors' 148 m, where the fog cull (fog-cull.js) leaves out what is beyond.
// Performance also drops corner shading (corner-shade.js) and, from the next load, multisampled edges and the
// logarithmic depth buffer, whose depth writes stop the GPU skipping hidden surfaces (about a quarter of its time in
// the atrium). Linear depth cannot part the ship's 6 mm layers much past 140 m, so it waits for the haze to end there.
// shadows: the soft shadows under cats and loose objects (floor-shadows.js), the nearest `most` within `reach` metres, with
// at most `rays` new rays a frame for the floor under those in the air.
export const DETAIL=Object.freeze({
 high:Object.freeze({near:Infinity,far:Infinity,antialias:true,corner:true,linearDepth:false,shadows:Object.freeze({reach:40,most:200,rays:12})}),
 balanced:Object.freeze({near:110,far:250,antialias:true,corner:true,linearDepth:false,shadows:Object.freeze({reach:24,most:96,rays:8})}),
 performance:Object.freeze({near:70,far:148,antialias:false,corner:false,linearDepth:true,shadows:Object.freeze({reach:12,most:24,rays:4})}),
});
// A linear depth buffer limits even High to the corridor distance.
// The ink colour follows the effective range, including a failed target.
export function shortAtriumHaze(level,limited){return limited||DETAIL[level].far<Infinity;}
// Each frame after the atrium has set the fog, before drawing: brings the haze in to the level, never out.
export function closeHaze(fog,level){const d=DETAIL[level];fog.near=Math.min(fog.near,d.near);fog.far=Math.min(fog.far,d.far);}
