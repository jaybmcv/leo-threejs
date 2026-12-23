import {parts} from './liner-kit/arrival-masters.js';
const cache=new Map();
const unpack=(s,A)=>{const u=Uint8Array.from(atob(s),c=>c.charCodeAt(0));return new A(u.buffer)};
export function nativePart(id){if(!parts[id])return null;if(!cache.has(id)){const p=parts[id];cache.set(id,{...p,meshes:p.meshes.map(m=>({batch:m.batch,V:unpack(m.v,Float32Array),I:unpack(m.i,Uint16Array)}))})}return cache.get(id)}
// The guide GLB and prepared mesh use the same atlas orientation. Copy indexed faces, original
// winding, UV, linear vertex colour and normals; only translate from the guide survey.
export function stamp(p,sinks,dx,dy,dz){for(const {batch,V,I}of p.meshes){const g=sinks[batch],first=g.p.length/3;for(let n=0;n<V.length;n+=11){g.p.push(V[n]+dx,V[n+1]+dy,V[n+2]+dz);g.n.push(V[n+3],V[n+4],V[n+5]);g.uv.push(V[n+6],V[n+7]);g.c.push(V[n+8],V[n+9],V[n+10])}for(const i of I)g.ix.push(first+i)}}

