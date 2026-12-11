// A prepared draw may select one deck or one slice of a building-wide vertex pool.
// Visit only nodes that contain submitted indices. A boundary leaf includes all its
// vertices, so a partial leaf can only keep extra geometry. Work exhaustion draws.
export function rangeCovered(tree,start,end,test,max=96){
 if(!tree||!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>tree.count||end<=start)return false;
 const b=tree.boxes;let remaining=max;
 function visit(n,l,h){
  if(l>=end||h<=start)return true;
  if(--remaining<0)return false;
  if(b[n*6]===Infinity||test(b,n*6))return true;
  if(n>=tree.leaves)return false;
  const mid=(l+h)/2;return visit(n*2,l,mid)&&visit(n*2+1,mid,h);
 }
 return visit(1,0,tree.leaves*tree.stride);
}
