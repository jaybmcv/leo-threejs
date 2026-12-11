import assert from 'node:assert/strict';
import {Float32BufferAttribute,Uint16BufferAttribute} from 'three';
import {spatialTree,spatialCover} from '../src/v2/spatial-range-cover.js';
let seed=71;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
const xyz=[],norm=[],plane=[],tri=[];
for(let i=0;i<260;i++){const x=20*rnd()-10,y=20*rnd()-10,z=20*rnd()-10,ax=rnd(),ay=rnd(),az=rnd(),bx=rnd(),by=rnd(),bz=rnd();
 xyz.push(x,y,z,x+ax,y+ay,z+az,x+bx,y+by,z+bz);
}
const p=new Float32BufferAttribute(xyz,3),v=p.array,ix=new Uint16BufferAttribute(Array.from({length:p.count},(_,i)=>i),1);
for(let i=0;i<v.length;i+=9){const a=v.slice(i,i+3),A=[0,1,2].map(k=>v[i+3+k]-a[k]),B=[0,1,2].map(k=>v[i+6+k]-a[k]),n=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]],l=Math.hypot(...n);norm.push(n.map(x=>x/l));plane.push(-n.reduce((s,t,k)=>s+t*a[k],0)/l);tri.push([...a,...v.slice(i+3,i+9)]);}
const tree=spatialTree(p,ix,0,p.count);
let yes=0;
for(let i=0;i<7000;i++){const from=Math.floor(rnd()*260),to=Math.min(260,from+1+Math.floor(rnd()*24)),eye=[rnd()*40-20,rnd()*40-20,rnd()*40-20],side=i%3-1,axis=i%3,wall=30*rnd()-12;
 const result=spatialCover(tree,from*3,to*3,(b,s)=>b[s+3+axis]<wall,eye,side,{left:800});
 if(result){yes++;for(let j=from;j<to;j++)assert(Math.max(tri[j][axis],tri[j][3+axis],tri[j][6+axis])<wall||side*(plane[j]+norm[j].reduce((s,t,k)=>s+t*eye[k],0))<-.074);}
}
assert(yes>1200);assert(!spatialCover(tree,0,p.count,()=>true,[0,0,0],0,{left:0}));
ix.array[5]=65535;assert.equal(spatialTree(p,ix,0,p.count),null);
assert.equal(spatialTree(p,null,1,10),null);
console.log('7,000 spatial, facing and partial-range comparisons passed;',yes,'positive proofs.');
