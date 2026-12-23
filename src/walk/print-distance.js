// The printer draws fine detail only while the smallest readable piece
// can stand apart from its neighbours. Measure one angle for a whole
// subject (a bed, a shelf, a tray) so its strokes resolve together.
// The transition spans about 3 to 1.5 pixels at 1080p, 62 degrees.
export const reducePrint=`
float reducePrint(float distanceToGroup,float featureMetres){
 return smoothstep(300.*featureMetres,600.*featureMetres,distanceToGroup);
}
`;
// A texture with a known texel pitch can bake the same transition
// at its successive mip levels. A 1080p view spans about 900 focal
// pixels. At three pixels keep the whole stroke. By 1.5 let it go.
export function reduceAtMip(texels,level){
 const t=Math.min(1,Math.max(0,3*2**level/texels-1));
 return t*t*(3-2*t);
}
