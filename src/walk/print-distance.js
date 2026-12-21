// The printer draws fine detail only while the smallest readable piece
// can stand apart from its neighbours. Measure one angle for a whole
// subject (a bed, a shelf, a tray) so its strokes resolve together.
// The transition spans about 3 to 1.5 pixels at 1080p, 62 degrees.
export const reducePrint=`
float reducePrint(float distanceToGroup,float featureMetres){
 return smoothstep(300.*featureMetres,600.*featureMetres,distanceToGroup);
}
`;
