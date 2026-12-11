import * as T from 'three';
const plain=T.Material.prototype.onBeforeCompile;
// A stock untextured material never samples the mesh's author's UVs. Its
// optional vertex colour still matters, including alpha. Keep that channel.
export function fixtureMaterialOk(m){return !!m&&(m.constructor===T.MeshStandardMaterial||m.constructor===T.MeshBasicMaterial)&&(m.onBeforeCompile===plain||m.onBeforeCompile?.cornerShade&&m.onBeforeCompile.solidPlateWitness&&!m.onBeforeCompile.shipPlateOffsets)&&!m.flatShading&&!Object.values(m).some(t=>t?.isTexture);}
export function fixtureLayout(g,m){
 if(!fixtureMaterialOk(m)||Object.keys(g.morphAttributes).length)return null;
 const p=g.attributes.position,n=g.attributes.normal,col=m.vertexColors&&g.attributes.color;
 if(!p||p.itemSize!==3||!n||n.itemSize!==3||col&&col.itemSize!==3&&col.itemSize!==4||m.vertexColors&&!col||g.attributes.tangent)return null;
 if([p,n,col].filter(Boolean).some(a=>a.count!==p.count||a.isInterleavedBufferAttribute||a.isFloat16BufferAttribute||a.itemSize<1||!a.array||a.gpuType!==T.FloatType||!(a.array instanceof Float32Array||a.normalized)))return null;
 return 'stock indexed pn'+(col?col.itemSize:0);
}
export function commonFixtureGeometry(g,m){
 if(!fixtureLayout(g,m))return null;const out=new T.BufferGeometry();
 for(const k of ['position','normal',...(m.vertexColors?['color']:[])]){const a=g.attributes[k];if(a.array instanceof Float32Array&&!a.normalized)out.setAttribute(k,a);else{const d=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)d[i*a.itemSize+j]=a.getComponent(i,j);out.setAttribute(k,new T.BufferAttribute(d,a.itemSize));}}
 if(g.index)out.setIndex(g.index);else{const n=g.attributes.position.count,ix=n<=65535?new Uint16Array(n):new Uint32Array(n);for(let i=0;i<n;i++)ix[i]=i;out.setIndex(new T.BufferAttribute(ix,1));}return out;
}
