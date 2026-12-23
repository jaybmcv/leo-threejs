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
// A warm cut across the aisle is still light in the shade of a
// distant screen. Split those projections around the local beam at
// build time, leaving the real surface (and moving shadows) intact.
// Each cut is a convex patch, positive winding in deck coordinates.
function relief(points){
 const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
 const l=Math.min(...xs),r=Math.max(...xs),a=Math.min(...zs),b=Math.max(...zs);
 const edges=points.map(([x,z],i)=>{
  const [u,v]=points[(i+1)%points.length];
  return t=>(u-x)*(t[1]-z)-(v-z)*(t[0]-x);
 });
 return (p,keep)=>{
  if(p.every(t=>t[0]<=l)||p.every(t=>t[0]>=r)||p.every(t=>t[1]<=a)||p.every(t=>t[1]>=b))return keep(p);
  for(const f of edges){
   if(p.every(t=>f(t)<=0))return keep(p);
   if(p.every(t=>f(t)>=0))continue;
   const rim=crop(p,t=>-f(t));
   if(rim.length>=3)keep(rim);
   p=crop(p,f);
   if(p.length<3)return;
  }
 };
}
// Clip in deck space, then submit one union of silhouettes per room.
export function castSheet(key,{add},receiver=key){
 if(!key||roomKeys[key.id]!==key)throw Error('Unregistered cast receiver');
 const {bounds:[l,r,a,b],lift}=receiver;
 const {ray:[dx,dz],tone}=key;
 // A continuous deck at the bounds can still have a well in it.
 // Subtract its ellipse with tangent half planes at build time. The
 // support left over on each pass is convex, like each input caster.
 const hole=receiver.opening;
 const clips=hole&&Array.from({length:48},(_,i)=>{
  const [cx,cz,rx,rz]=hole,t=(i*17%48)*Math.PI/24;
  const u=Math.cos(t)/rx,v=Math.sin(t)/rz;
  return ([x,z])=>1-(x-cx)*u-(z-cz)*v;
 });
 function land(p,c,y){
  if(clips){
   const [cx,cz,rx,rz]=hole;
   if(!p.every(t=>t[0]<=cx-rx)&&!p.every(t=>t[0]>=cx+rx)&&
      !p.every(t=>t[1]<=cz-rz)&&!p.every(t=>t[1]>=cz+rz)){
    for(const f of clips){
     if(p.every(t=>f(t)<=0))return stamp(p,c,y);
     if(p.every(t=>f(t)>=0))continue;
     const dry=crop(p,t=>-f(t));
     if(dry.length>=3)stamp(dry,c,y);
     p=crop(p,f);
     if(p.length<3)break;
    }
    return;
   }
  }
  stamp(p,c,y);
 }
 const clear=receiver.spill?.reduceRight((emit,patch)=>{
  const cut=relief(patch);
  return p=>cut(p,emit);
 },p=>land(p,tone,lift));
 function print(p,c=tone,y=lift){
  for(const [k,bound,s] of [[0,l,1],[0,r,-1],[1,a,1],[1,b,-1]])
   p=crop(p,v=>s*(v[k]-bound));
  if(p.length<3)return;
  if(clear&&c===tone&&y===lift)return clear(p);
  if(!key.strips)return land(p,c,y);
  for(const [lo,hi] of key.strips){
   const cut=crop(crop(p,t=>t[1]-lo),t=>hi-t[1]);
   if(cut.length>=3)land(cut,c,y);
  }
 }
 // The cutouts in a projection must land intact. Use for slides
 // well inside a single unbroken receiver, never across its edge.
 function perforated(p,holes){
  if(clips||key.strips||p.some(([x,z])=>x<l||x>r||z<a||z>b))
   throw Error('Perforated cast outside receiver: '+key.id);
  stamp(p,tone,lift,holes);
 }
 const deckPoint=([x,z])=>new T.Vector2(x,-z);
 function stamp(p,c,y,holes){
  const shape=new T.Shape(p.map(deckPoint));
  if(holes)for(const ring of holes)shape.holes.push(new T.Path(ring.map(deckPoint)));
  add(new T.ShapeGeometry(shape).rotateX(-Math.PI/2),0,y,0,c,'cast');
 }
 function block(x,z,w,d,h,start=0,yaw=0){
  // Choose the extremal corners in the caster's own axes. Rotate
  // only the plate. Its throw stays parallel with the room key.
  const c=yaw?Math.cos(yaw):1,s=yaw?Math.sin(yaw):0;
  const u=Math.sign(c*dx-s*dz||1)*w/2,v=Math.sign(s*dx+c*dz||1)*d/2;
  print([[-u,-v,start],[u,-v,start],[u,-v,h],[u,v,h],[-u,v,h],[-u,v,start]]
   .map(([i,j,k])=>[x+i*c+j*s+dx*k,z+j*c-i*s+dz*k]));
 }
 function top(x,z,w,d,h){
  const u=x+dx*h,v=z+dz*h;
  print([[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]]);
 }
 function oval(x,z,w,d,h){
  print(Array.from({length:20},(_,i)=>[x+dx*h+w*Math.cos(i*Math.PI/10),z+dz*h+d*Math.sin(i*Math.PI/10)]));
 }
 return {print,perforated,top,block,oval};
}
