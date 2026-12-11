import {Box3,Matrix4} from 'three';
// A single instanced garden mesh may span 15 decks. Test its actual occupied
// volumes in a hierarchy, without changing any GPU instance or its index.
export function instanceCoverTree(){
 const cache=new WeakMap(),matrix=new Matrix4(),one=new Box3();let held=0;
 function build(o,shape){
  const leaves=[],center=b=>[b.min.x+b.max.x,b.min.y+b.max.y,b.min.z+b.max.z];
  for(let i=0;i<o.count;i++){o.getMatrixAt(i,matrix);const e=matrix.elements;
   if(!e.every(Number.isFinite)||e[3]||e[7]||e[11]||e[15]!==1)return null;
   const b=one.copy(shape).applyMatrix4(matrix).clone();if(b.isEmpty())return null;
   leaves.push({b,center:center(b)});
  }
  function split(rows){const b=new Box3();for(const r of rows)b.union(r.b);
   if(rows.length<=4)return {b,rows:rows.map(r=>r.b),hint:0};const d=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z],axis=d.indexOf(Math.max(...d));rows.sort((a,c)=>a.center[axis]-c.center[axis]);const n=rows.length>>1;return {b,children:[split(rows.slice(0,n)),split(rows.slice(n))],hint:0};}
  return split(leaves);
 }
 return function(o,g,shape,blocked,budget){
  const a=o.instanceMatrix;if(!a?.array||o.morphTexture||!Number.isSafeInteger(o.count)||o.count<2||o.count>10000||o.count>a.count||shape.isEmpty())return null;
  const p=g.attributes.position,i=g.index;let q=cache.get(o);
  if(!q||q.a!==a||q.v!==a.version||q.count!==o.count||q.p!==p||q.pv!==p.version||q.i!==i||q.iv!==i?.version||!q.shape.equals(shape)){
   if(o.count>budget.instances||(!q&&held+o.count>135000))return null;budget.instances-=o.count;
   const node=build(o,shape);held+=o.count-(q?.count??0);q={a,v:a.version,count:o.count,p,pv:p.version,i,iv:i?.version,shape:shape.clone(),node};cache.set(o,q);
  }if(!q.node)return null;
  function hidden(q){
   if(--budget.tests<0)return false;if(blocked(q.b))return true;
   const rows=q.rows??q.children;for(let j=0,i=q.hint;j<rows.length;j++,i=(i+1)%rows.length){const ok=q.rows?(--budget.tests>=0&&blocked(rows[i])):hidden(rows[i]);if(!ok){q.hint=i;return false;}}return true;
  }return hidden(q.node);
 };
}
