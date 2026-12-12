import {triangleCubeCover} from './triangle-cube-cover.js';
import {planeStripCover} from './plane-strip-cover.js';
import {cubeEnvelopeHides,cubeFallback} from './cube-envelope.js';
import {movingOptics,movingTileOK} from './local-optical-cells.js';
import {roomCubeHides} from './room-depth-cube.js';
// A certificate covers every eye in its bounds. Max depth rounds away from the
// eye. Each pixel can use only its own still-drawn source wall.
// Available only during the render call whose scene, camera and blockers were checked.
export const liveRoomOptics=new WeakMap();
const validBox=b=>Array.isArray(b)&&b.length===6&&b.every(Number.isFinite)&&b.slice(0,3).every((v,k)=>v<b[k+3]);
export function encodeOptics(c,idOf){
 const raw=[];let n=0,d=0,o=0;
 function flush(){if(n)raw.push(n&255,n>>8,d&255,d>>8,o&255,o>>8);}
 for(let i=0;i<c.depth.length;i++){const z=c.depth[i],q=Number.isFinite(z)&&z>0?Math.ceil(z*64):0,owner=q>0&&q<65535?idOf(c.owner[i])+1:0;
  const depth=owner?q:0;if(!Number.isInteger(owner)||owner<0||owner>65535)throw Error('Invalid wall id');if(n===65535||d!==depth||o!==owner){flush();n=0;}d=depth;o=owner;n++;}
 flush();let s='';for(let i=0;i<raw.length;i+=8000)s+=String.fromCharCode(...raw.slice(i,i+8000));return btoa(s);
}
export function openOptics(data){
 if(!data||!Array.isArray(data.owners)||data.owners.length>8000||!data.owners.every(q=>Array.isArray(q)&&q.length===3&&typeof q[0]==='string'&&typeof q[1]==='string'&&typeof q[2]==='boolean')||data.root!==null&&(!Array.isArray(data.root)||data.root.length!==2||!data.root.every(x=>typeof x==='string'))||!Array.isArray(data.fields)||data.fields.length>64)return null;
 const fields=[];for(const f of data.fields){if(!Array.isArray(f)||f.length!==3||!validBox(f[0])||!Number.isInteger(f[1])||f[1]<8||f[1]>96||typeof f[2]!=='string'||f[2].length>6*f[1]*f[1]*8)return null;
  fields.push({box:f[0],size:f[1],raw:f[2],cube:null});}
 const moving=data.localFaces?movingOptics(data.localFaces,data.owners.length,data.localFaces.liveSelection===true):null;
 const envelope=data.localFaces?.envelope===true;let active=null;
 function cube(f){if(f.cube!==null)return f.cube||null;f.cube=false;try{const raw=atob(f.raw),len=6*f.size*f.size;if(raw.length%6)return null;const depth=new Float32Array(len),owner=new Uint16Array(len);
   for(let i=0,k=0;i<raw.length;i+=6){const n=raw.charCodeAt(i)+(raw.charCodeAt(i+1)<<8),d=raw.charCodeAt(i+2)+(raw.charCodeAt(i+3)<<8),o=raw.charCodeAt(i+4)+(raw.charCodeAt(i+5)<<8);
    if(!n||k+n>len||o>data.owners.length||!!o!==!!d||i+6===raw.length&&k+n!==len)return null;depth.fill(o?d/64:Infinity,k,k+n);owner.fill(o,k,k+n);k+=n;}
   if(!raw.length)return null;return f.cube={depth,owner,size:f.size,scale:1.32,eyeBounds:f.box};
  }catch{return null;}}
 const strips=moving&&typeof location!=='undefined'&&new URLSearchParams(location.search).has('stripwalls')?planeStripCover(data.localFaces.plates):null,work={planes:0,rects:0};
 const point=[0,0,0],B={min:{},max:{}};
 const triangleSupport=data.localFaces&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('desktopdraws')!=='0';
 return {point,triangleSupport,
  // Consult existing depth tiles without consuming the plane and envelope
  // tests that whole objects still need later in this frame.
  batchBox(box,near,far,ok){
   const c=moving?.field;
   return roomCubeHides(c,point,box,near,far,i=>movingTileOK(c,i,ok),true)||
    roomCubeHides(active,point,box,near,far,k=>ok(active.owner[k]-1),true);
  },
  coveredTriangle(tri,near,far,ok,work){return triangleCubeCover(moving?.field,point,tri,near,far,i=>movingTileOK(moving.field,i,ok),work)||triangleCubeCover(active,point,tri,near,far,i=>ok(active.owner[i]-1),work);},scope:new Array(6),begin(e,visible){active=null;work.planes=65000;work.rects=45000;strips?.begin(e);for(let k=0;k<3;k++)point[k]=e[k];moving?.begin(point,visible);for(const f of fields)if(f.box.slice(0,3).every((v,k)=>e[k]>=v&&e[k]<=f.box[k+3])){active=cube(f);if(active)break;}
  for(let i=0;i<3;i++){const a=active?.eyeBounds,c=moving?.field?.eyeBounds;
   this.scope[i]=Math.max(e[i]-.045,a?a[i]:-Infinity,c?c[i]:-Infinity);this.scope[i+3]=Math.min(e[i]+.045,a?a[i+3]:Infinity,c?c[i+3]:Infinity);}},hidden(b,near,far,ok){
  if(!active&&!moving)return false;
  B.min.x=b[0];B.min.y=b[1];B.min.z=b[2];B.max.x=b[3];B.max.y=b[4];B.max.z=b[5];
  if(roomCubeHides(active,point,B,near,far,k=>ok(active.owner[k]-1),true)||
     strips&&work.planes>0&&work.rects>0&&strips.hides(b,near,far,ok,work))return true;
  const v=moving?.field;
  if(!envelope||!v)return !!moving?.hidden(B,near,far,ok)||
   envelope&&cubeEnvelopeHides(active,point,B,near,far,k=>ok(active.owner[k]-1));
  // The desktop path used to walk the same cube twice, the second time
  // with a fallback. Check each cell once and enforce both original caps.
  const check=k=>movingTileOK(v,k,ok);
  if(triangleSupport?roomCubeHides(v,point,B,near,far,check,true):moving.hidden(B,near,far,ok))return true;
  return cubeEnvelopeHides(v,point,B,near,far,check,triangleSupport?3600:1800,(f,x,y,z)=>{
   const k=(f*v.size+y)*v.size+x;
   return !!v.rearDepth&&v.rearDepth[k]<z&&movingTileOK(v,k,ok,true)||cubeFallback(v,active,f,x,y,z,i=>ok(active.owner[i]-1));
  },1800);
 }};
}
