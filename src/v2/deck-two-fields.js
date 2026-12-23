import * as T from 'three';
import {Kit,K,base,section} from './liner-kit/bridge/surface-kit.mjs';
import {gridCeiling,emitCeilingBay} from './liner-kit/kit/ceiling-standard.mjs';
import {guideMaterials} from './arrival-bridge-fields.js';
import {floorEvents} from './floor-boundary.js';
import {ownerFootprint} from '../plan/envelope-ownership-v2.js';
import {worldPoint} from '../plan/hull-skin-v2.js';
import {nativePart} from './arrival-native-panels.js';

import {marsAt,marsChart,gardenAt,catwalkLight} from './deck-two-landmark-plan.js';

// Reserve the ceiling inside each decorative light, including its trim. Test
// the closest point of the standard Liner lens, which can graze the ellipse
// even when the centre of its bay is well clear.
function touchesAccent(x,z,w,h,[cx,cz],[a,b]){
 const u=Math.max(0,Math.abs(x-cx)-w*.25),v=Math.max(0,Math.abs(z-cz)-h*.115);
 return (u/(a+.18))**2+(v/(b+.18))**2<=1;
}

const EPS=1e-6,mod=(n,k)=>(n%k+k)%k;
const range=(x,X,step)=>Array.from({length:Math.ceil((X-x)/step)+1},(_,i)=>x+i*step);
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const area=P=>Math.abs(P.reduce((s,p,i)=>s+cross([0,0],p,P[(i+1)%P.length]),0))/2;
const box=P=>[Math.min(...P.map(p=>p[0])),Math.min(...P.map(p=>p[1])),Math.max(...P.map(p=>p[0])),Math.max(...P.map(p=>p[1]))];
const intersect=(a,b)=>a[0]<b[2]-EPS&&a[2]>b[0]+EPS&&a[1]<b[3]-EPS&&a[3]>b[1]+EPS;
const rect=(l,b,r,t)=>[[l,b],[r,b],[r,t],[l,t]];
// One sheet for the union of includes minus the union of holes. Split where
// boundaries intersect. Neither concave rooms nor overlapping voids depend on
// a tile-centre guess. The same cuts also clip the timber and brass.
// Keep the bridge master's six-bay sequence and transverse centre ribbon
// through the partitions. Only the cut polygons change at a room threshold.
const originX=-141,originZ=-52.5175106;
function floorGrid(){
 const X=[originX],Z=[-3.27,-1.09,1.09,3.27].map(v=>originZ+v);
 for(const sign of [-1,1]){
  let x=originX,z=originZ+sign*3.27;
  for(let k=0;Math.abs(x)<260;k++){
   const [a,b]=nativePart('floor-'+(5+mod(sign>0?k:-k-1,6))+'-19').station;
   x+=sign*(b-a);X.push(x);
  }
  for(let k=0;Math.abs(z)<110;k++){
   const [,,a,b]=nativePart('floor-5-'+(sign>0?20+k%9:17-k%8)).station;
   z+=sign*(b-a);Z.push(z);
  }
 }
 return [X,Z].map(v=>v.sort((a,b)=>a-b));
}
const grid=floorGrid();
function indexOfBay(A,v){let l=0,r=A.length-1;while(r>l+1){const m=(l+r)>>1;if(A[m]<=v)l=m;else r=m}return l}
export function cellPlan(includes,holes,w,h,ox,oz,axes=null){
 const outer=box(includes.flat()),rings=[...includes,...holes.filter(p=>p.length&&intersect(box(p),outer))],edges=rings.flatMap((p,k)=>p.map((a,i)=>({a,b:p[(i+1)%p.length],k})).filter(e=>Math.abs(e.a[0]-e.b[0])>EPS));
 const x0=ox+Math.floor((outer[0]-ox)/w)*w,z0=oz+Math.floor((outer[1]-oz)/h)*h,U=axes?.[0]??range(x0,outer[2],w),V=axes?.[1]??range(z0,outer[3],h);
 const X=[...new Set([...floorEvents(rings),...U].filter(x=>x>=outer[0]-EPS&&x<=outer[2]+EPS))].sort((a,b)=>a-b),cells=new Map();
 for(let n=1;n<X.length;n++){
  const l=X[n-1],r=X[n],m=(l+r)/2;if(r-l<EPS)continue;
  const at=(e,x)=>e.a[1]+(e.b[1]-e.a[1])*(x-e.a[0])/(e.b[0]-e.a[0]);
  const E=edges.filter(e=>Math.min(e.a[0],e.b[0])<m&&Math.max(e.a[0],e.b[0])>m).map(e=>[at(e,m),e]).sort((a,b)=>a[0]-b[0]);
  const active=new Set();let ins=0,out=0,last=null;
  for(const [v,e] of E){
   const opening=!active.has(e.k),was=ins>0&&!out;
   if(opening)active.add(e.k);else active.delete(e.k);
   if(e.k<includes.length)ins+=opening?1:-1;else out+=opening?1:-1;
   const yes=ins>0&&!out;if(yes&&!was){last=e;continue}if(!was||yes||!last)continue;
   if(at(last,m)>=v-EPS)continue;
   const P=[[l,at(last,l)],[r,at(last,r)],[r,at(e,r)],[l,at(e,l)]],bb=box(P),i=indexOfBay(U,m);
   for(let j=indexOfBay(V,bb[1]);j<V.length-1&&V[j]<bb[3]-EPS;j++){
    const Q=section(section(P,q=>q[1]-V[j]),q=>V[j+1]-q[1]);if(Q.length<3||area(Q)<EPS)continue;
    const key=i+','+j;if(!cells.has(key))cells.set(key,{i,j,B:[U[i],V[j],U[i+1],V[j+1]],pieces:[],area:0});
    const c=cells.get(key);c.pieces.push(Q);c.area+=area(Q);
   }
  }
 }
 for(const c of cells.values())if(Math.abs(c.area-(c.B[2]-c.B[0])*(c.B[3]-c.B[1]))<.00002){c.full=true;c.pieces=[rect(...c.B)]}
 return {cells,U,V};
}

export class Batches{
 constructor(owner,room){this.owner=owner;this.room=room;this.b=new Map();this.triangles=0;}
 sink(x,z,glow=false){const key=[Math.floor(x/32),Math.floor(z/32),+glow].join('_');
  if(!this.b.has(key))this.b.set(key,new Kit(T));return this.b.get(key);}
 finish(){const m=guideMaterials();this.owner.updateWorldMatrix(true,false);const inv=this.owner.matrixWorld.clone().invert();
  for(const [key,g] of this.b){if(!g.ix.length)continue;const obj=g.obj(key.endsWith('_1')?m.lens:m.metal,'D02_Liner_'+key);
   obj.geometry.applyMatrix4(inv);obj.userData={noCollide:true,v2Deck:2,...this.room&&{room:this.room}};this.owner.add(obj);this.triangles+=g.ix.length/3;}
  return this.triangles;}
}
export function hullCover(p,height){return ownerFootprint(p,height).map(q=>{const a=worldPoint(p.chart,q);return [a[0],a[2]]})}
// Preserve the guide master's physical seam, artwork orientation and linear vertex colour.
const ivory=nativePart('floor-5-11'),parquet=nativePart('floor-5-19');
function floorFace(g,P,y,t,B,col=0xffffff){if(P.length<3||area(P)<EPS)return;
 const [l,b,r,h]=B,master=t===K.walk?parquet:ivory,V=master.meshes[0].V,S=master.station;
 const w=S[1]-S[0],d=S[3]-S[2],F=(q,i)=>i===0?(q[0]-l)/(r-l):(q[1]-b)/(h-b);
 const mapped=col===0xffffff;let Q=P;const a=0,k=11,J=22;
 if(mapped&&t!==K.walk){for(const f of [q=>F(q,0)-(V[a]-S[0])/w,q=>(V[J]-S[0])/w-F(q,0),q=>F(q,1)-(V[a+2]-S[2])/d,q=>(V[k+2]-S[2])/d-F(q,1)])Q=section(Q,f);if(Q.length<3||area(Q)<EPS)return;}
 const uv=(q,i)=>{const o=i?2:0,n=i?k:J,C=i?7:6,lo=V[a+o],hi=V[n+o],local=F(q,i)*(i?d:w)+S[i?2:0];return ((V[a+C]+(V[n+C]-V[a+C])*(local-lo)/(hi-lo))*4-(i?Math.floor(master.face/4):master.face%4)-.012)/.976};
 const reverse=[4,7,10].includes(t)&&mod(Math.floor(l/3)+Math.floor(b/2.65),2);const start=g.c.length;g.poly(Q.map(([x,z])=>[x,y-base,z]),t,col,[0,1,0],Q.map(q=>[0,1].map(i=>reverse?1-uv(q,i):uv(q,i))));if(mapped)for(let k=start;k<g.c.length;k++)g.c[k]=V[8+(k-start)%3];}
function cut(P,f,a,b){return section(section(P,q=>f(q)-a),q=>b-f(q))}
export function installFields(batch,inc,holes,y,kind,{axis=0,center=0,wood=true,corridor=false,lanes=null,pads=[]}={}){
 const roof=kind==='ceiling',w=roof?4.285:3.12,h=roof?4.65:2.65,plan=cellPlan(inc,holes,w,h,originX,originZ-6.55-3.5*4.65,roof?null:grid);
 const {cells,U,V}=plan;const G=roof&&gridCeiling(U,V,{look:'liner',shallow:corridor,eligible:(B,i,j)=>cells.get(i+','+j)?.full});let fixtures=0,covers=0,ribs=0,timber=0;
 for(const c of cells.values()){
  const {B,i,j}=c,[l,b,r,t]=B,mx=(l+r)/2,mz=(b+t)/2,gg=batch.sink(mx,mz),gi=roof?Math.round((l-originX)/w):i,gj=roof?Math.round((b-originZ+6.55+3.5*h)/h):j;
  if(!roof){
   const rank=mod(gi*7+gj*11+Math.floor(gi/3),17),tile=[0,0,1,0,4,0,7,0,0,10,0,4,0,1,0,7,0][rank];
   const lane=lanes?.(mx,mz)??{axis,center,width:wood?(corridor?1.48:1.8):0},width=lane.width/2,F=q=>q[1-lane.axis]-lane.center;
   const inks=[0x4d3929,0xc5a167,0x55412e];function band(P,D){let a=-D;for(const [k,v] of [.027,.073,.103].entries()){const b=-D+v;floorFace(gg,cut(P,F,a,b),y,K.plain,B,inks[k]);floorFace(gg,cut(P,F,-b,-a),y,K.plain,B,inks[k]);a=b;}floorFace(gg,cut(P,F,a,-a),y,K.walk,B);timber++}
   function finish(P){if(!width){floorFace(gg,P,y,tile,B);return}floorFace(gg,section(P,q=>-width-F(q)),y,tile,B);floorFace(gg,section(P,q=>F(q)-width),y,tile,B);band(P,width)}
   for(const P of c.pieces){let rest=[P];for(const pad of pads){if(!intersect(pad,B))continue;let parts=[];
    for(const R of rest){let inside=R;const clip=[p=>p[0]-pad[0],p=>pad[2]-p[0],p=>p[1]-pad[1],p=>pad[3]-p[1]];
     for(const f of clip){if(!inside.length)break;const outer=section(inside,p=>-f(p));if(outer.length>=3)parts.push(outer);inside=section(inside,f)}
     for(const [dist,tint] of [[.034,0x503b2a],[.073,0xc6a56a],[.031,0x58412b]]){const insetFns=[p=>p[0]-pad[0],p=>pad[2]-p[0],p=>p[1]-pad[1],p=>pad[3]-p[1]];const prev=dist===.034?0:dist===.073?.034:.107;for(const f of insetFns){floorFace(gg,section(inside,p=>prev+dist-f(p)),y,K.plain,B,tint);inside=section(inside,p=>f(p)-prev-dist)}}
     floorFace(gg,inside,y,K.walk,B);}
    rest=parts;}for(const Q of rest)finish(Q);}
   continue;
  }
  // Recesses and ribs own their bay faces. A partial bay terminates cleanly at the actual void.
  const m=mod(gi*3+gj,9),field=[K.coffer,K.quiet,K.plain,K.air,K.coffer,K.quiet,K.plain,K.wall,K.quiet][m];
  if(!c.full){for(const Q of c.pieces){floorRoof(Q,gg,B,y,field)}continue}
  const opts=G.bay(i,j);if(opts.lower&&!cells.get((i-1)+','+j)?.full)opts.lower=null;if(opts.upper&&!cells.get((i+1)+','+j)?.full)opts.upper=null;
  const lit=(corridor?mod(gi+2*gj,4):mod(gi+3*gj,7))===0
   && !(corridor&&(touchesAccent(mx,mz,w,h,marsAt,marsChart)||touchesAccent(mx,mz,w,h,gardenAt,catwalkLight)));
  emitCeilingBay((P,col,tile,glow)=>{
   const g=glow?batch.sink(mx,mz,true):gg;g.poly(P.map(([x,z,d])=>[x,y-d-base,z]),tile===K.quiet?field:tile,col,[0,-1,0],P.map(([x,z])=>[(x-l)/w,1-(z-b)/h]));
  },B,{...opts,lit});fixtures+=+lit;covers+=+opts.cover;ribs+=+!!opts.lower;
 }
 return {bays:cells.size,fixtures,covers,ribs,timber,area:[...cells.values()].reduce((s,c)=>s+c.area,0)};
}
function floorRoof(P,g,B,y,field){if(area(P)>EPS)g.poly(P.map(([x,z])=>[x,y-base,z]),field,0xffffff,[0,-1,0],P.map(([x,z])=>[(x-B[0])/(B[2]-B[0]),1-(z-B[1])/(B[3]-B[1])]));}

