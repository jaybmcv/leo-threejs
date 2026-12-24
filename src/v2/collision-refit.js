// Remember paths through a prepared mesh BVH before any cut.
// A retired face can be redirected to a landing outside its old leaf.
// Refitting by its new position would miss the leaf whose index changed.
// The BVH also needs every ancestor on the way down to each such leaf.
export function trackRefit(nodes,intersects){
 return (box,leaf,score,depth,id)=>{
  if(!intersects(box))return false;
  nodes.add(id);
  return true;
 };
}
