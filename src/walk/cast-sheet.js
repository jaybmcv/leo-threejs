import {roomKeys} from './light-sources.js';
import * as T from 'three';
export function crop(poly,dist){
 const cut=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],u=dist(a),v=dist(b);
  if(u>=0)cut.push(a);
  if((u<0)!==(v<0))cut.push(a.map((q,j)=>q+(b[j]-q)*u/(u-v)));
 }
 return cut;
}
// Merge into the room's existing atlas geometry. No per-piece draw,
// transparent overprint, or depth sample. Clip before triangulation.
export function castSheet(key,{add},receiver=key){
 if(!key||roomKeys[key.id]!==key)throw Error('Unregistered cast receiver');
 const {bounds:[l,r,a,b],lift}=receiver;
 const {ray:[dx,dz],tone}=key;
 function print(p,c=tone,y=lift){
  for(const [k,bound,s] of [[0,l,1],[0,r,-1],[1,a,1],[1,b,-1]])
   p=crop(p,v=>s*(v[k]-bound));
  if(p.length<3)return;
  if(!key.strips)return stamp(p,c,y);
  for(const [lo,hi] of key.strips){
   const cut=crop(crop(p,t=>t[1]-lo),t=>hi-t[1]);
   if(cut.length>=3)stamp(cut,c,y);
  }
 }
 function stamp(p,c,y){
  const shape=new T.Shape(p.map(([x,z])=>new T.Vector2(x,-z)));
  add(new T.ShapeGeometry(shape).rotateX(-Math.PI/2),0,y,0,c,(key.id==='dining'||key.id==='library')?'boards':false);
 }
 function block(x,z,w,d,h,start=0){
  // Six extremal corners of a swept rectangle, including mirrored keys.
  const u=Math.sign(dx||1)*w/2,v=Math.sign(dz||1)*d/2;
  print([[-u,-v,start],[u,-v,start],[u,-v,h],[u,v,h],[-u,v,h],[-u,v,start]]
   .map(([i,j,k])=>[x+i+dx*k,z+j+dz*k]));
 }
 function top(x,z,w,d,h){
  const u=x+dx*h,v=z+dz*h;
  print([[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]]);
 }
 function oval(x,z,w,d,h){
  print(Array.from({length:20},(_,i)=>[x+dx*h+w*Math.cos(i*Math.PI/10),z+dz*h+d*Math.sin(i*Math.PI/10)]));
 }
 return {print,top,block,oval};
}
