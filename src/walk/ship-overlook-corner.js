import * as T from 'three';
import data from '../plan/forward-overlook-lining.json' with {type:'json'};
// The original garden glazing can live in a different streamed band from the
// overlook. Use its measured native strip even when that source is not present.
export function buildOverlookCorner(){
 const v=new Float32Array(data.ix.length*3),part=new Uint8Array(data.ix.length);
 for(let i=0;i<data.ix.length;i++){const [x,y,z,t]=data.vertices[data.ix[i]];v[3*i]=129+x*.0001;v[3*i+1]=28+y*.0001;v[3*i+2]=z*.0001;part[i]=t;}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(v,3));g.setAttribute('shipPart',new T.BufferAttribute(part,1));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
