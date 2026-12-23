import * as T from 'three';
import plan from '../src/plan/desktop-passage-data.json' with {type:'json'};
// The forward garden's end wall was set back to widen the passage. Inside the
// lookouts, its former footprint exposes a narrow strip of the garden glass.
// Follow that exact glazing curve, draw the lining only from inside the ship,
// and leave the weather face, the rest of the glazing and collision intact.
const front=plan.rooms.find(r=>r.id==='commons-9'),old=front.b[1],now=old-front.cut[1];
export function deriveOverlookCorner(scene){
 const out=[],parts=[],edge=[],glass=[],seen=new Set(),v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),normal=new T.Vector3();
 const clip=(poly,axis,k,sign)=>{const next=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],P=sign*(p[axis]-k),Q=sign*(q[axis]-k);if(P>=0)next.push(p);if((P<0)!==(Q<0)){const t=P/(P-Q);next.push(p.map((n,j)=>n+t*(q[j]-n)));}}return next;};
 scene.traverse(o=>{const g=o.geometry,ranges=g?.userData.preparedRanges;if(!o.isMesh||o.isInstancedMesh||!ranges)return;const p=g.attributes.position,ix=g.index;
  for(const r of ranges){const endWall=r.finish==='V2_prototype_garden_side_walls';if(!endWall&&r.name!=='V2_hull_batch_d17_V2_prototype_hull_glass')continue;
   for(let j=r.start*3,end=(r.start+r.count)*3;j<end;j+=3){let tri=[0,1,2].map(k=>v.fromBufferAttribute(p,ix?ix.getX(j+k):j+k).applyMatrix4(o.matrixWorld).toArray());
    if(tri.every(q=>q[0]<now-.025)||tri.every(q=>q[0]>old+.025)||tri.every(q=>q[1]<28.29)||tri.every(q=>q[1]>35.52)||(!endWall&&tri.some(q=>Math.abs(q[2])<47)))continue;
    if(endWall){if(tri.every(q=>Math.abs(q[0]-now)<.02))edge.push(tri);continue;}
    const cut=[];for(let i=0;i<3;i++){const q=tri[i],r=tri[(i+1)%3];if((q[0]<now)!==(r[0]<now)){const t=(now-q[0])/(r[0]-q[0]);cut.push([now,q[1]+t*(r[1]-q[1]),q[2]+t*(r[2]-q[2])]);}}
    if(cut.length===2)glass.push(cut);
    // Overlap the end plates 25 mm. The liner sits 25 mm inboard of the
    // actual glazing instead of sharing its depth buffer.
    for(const [i,k,s] of [[0,now-.025,1],[0,old+.025,-1],[1,28.29,1],[1,35.52,-1]])tri=clip(tri,i,k,s);
    for(let k=1;k+1<tri.length;k++){const t=[tri[0],tri[k],tri[k+1]].map(q=>[q[0],q[1],q[2]-Math.sign(q[2])*.025]);const id=t.map(q=>q.map(n=>Math.round(n*10000)).join(',')).sort().join('/');if(seen.has(id))continue;
     a.fromArray(t[1]).sub(v.fromArray(t[0]));b.fromArray(t[2]).sub(v.fromArray(t[0]));normal.crossVectors(a,b);if(normal.lengthSq()<1e-14)continue;seen.add(id);
     if(normal.z*Math.sign(t[0][2])>0)[t[1],t[2]]=[t[2],t[1]];for(const q of t){out.push(...q);parts.push(226);}
    }
   }
  }
 });
 // Moving the room axially also changes the local hull radius. Join the real
 // end-wall perimeter to the inner liner at each native section height.
 const levels=[...new Set([28.30,35.50,...edge.flat().map(q=>q[1]),...glass.flat().map(q=>q[1])].filter(y=>y>=28.30&&y<=35.50))].sort((a,b)=>a-b);
 const radius=(polys,y,sign)=>{let z=-Infinity;for(const poly of polys){for(let i=0;i<(poly.length===2?1:poly.length);i++){const a=poly[i],b=poly[(i+1)%poly.length];if(sign*a[2]<=0||y<Math.min(a[1],b[1])-.00001||y>Math.max(a[1],b[1])+.00001)continue;
   const v=Math.abs(b[1]-a[1])<.00001?Math.max(sign*a[2],sign*b[2]):sign*(a[2]+(y-a[1])/(b[1]-a[1])*(b[2]-a[2]));z=Math.max(z,v);
  }}return z;};
 for(const sign of [-1,1])for(let i=1;i<levels.length;i++){const lo=levels[i-1],hi=levels[i];if(hi-lo<.0001)continue;
  const x=now+.016,z=(y)=>[radius(edge,y,sign)-.016,radius(glass,y,sign)-.019],L=z(lo+.00001),H=z(hi-.00001);
  if(![...L,...H].every(Number.isFinite)||Math.max(L[1]-L[0],H[1]-H[0])<.001)continue;
  const pts=[[x,lo,sign*L[0]],[x,lo,sign*Math.max(...L)],[x,hi,sign*Math.max(...H)],[x,hi,sign*H[0]]];
  for(const idx of (sign<0?[0,1,2,0,2,3]:[2,1,0,3,2,0])){out.push(...pts[idx]);parts.push(34);}
 }
 if(!out.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(out,3));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();g.setAttribute('shipPart',new T.BufferAttribute(new Uint8Array(parts),1));return g;
}
