import {Box3,Vector3} from 'three';
// Each leaf encloses every vertex of complete indexed triangles. A leaf may cross
// a pane or doorway. In that case the original draw wins. Derived bounds only.
export function indexedBlocks(g){
 const p=g.attributes.position,i=g.index;if(p?.itemSize!==3||!(p.array instanceof Float32Array)||p.normalized||p.isInterleavedBufferAttribute||!i?.array||i.count%3||i.count<48||i.count>400000)return null;
 const a=i.array,v=p.array,r=2**(8*a.BYTES_PER_ELEMENT)-1,boxes=[],stride=3*Math.ceil(i.count/(3*24));
 for(let first=0;first<i.count;first+=stride){let x=Infinity,y=x,z=x,X=-x,Y=X,Z=X;const stop=Math.min(i.count,first+stride);
  for(let k=first;k<stop;k++){const q=a[k],j=q*3;if(q===r||j+2>=v.length)return null;const u=v[j],w=v[j+1],h=v[j+2];
   x=Math.min(x,u);y=Math.min(y,w);z=Math.min(z,h);X=Math.max(X,u);Y=Math.max(Y,w);Z=Math.max(Z,h);}
  if(!Number.isFinite(x+y+z+X+Y+Z))return null;
  boxes.push(new Box3(new Vector3(x,y,z),new Vector3(X,Y,Z)));
 }return boxes;
}
