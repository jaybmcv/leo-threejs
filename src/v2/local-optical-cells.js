import {coplanarStrips} from './coplanar-strips.js';
import {cubeEnvelopeHides} from './cube-envelope.js';
import {makeRoomCube,roomCubeHides} from './room-depth-cube.js';
import {addHullDepth} from './hull-depth-atlas.js';
// Rebuild the angular depth field as a walker crosses cell boundaries. Only
// fully covered texels, with a live source wall, may remove a submission.
export function buildLocalField(geometry,eye,make,add,join=coplanarStrips){
 const center=[0,1,2].map(i=>(eye[i]+eye[i+3])*.5);
 const planes=geometry.plates.map(([owner,n,d,sign,l,h,b,t])=>{
  const u=(n+1)%3,v=(n+2)%3,a=Math.abs(d-center[n]),x=Math.max(0,l-center[u],center[u]-h),y=Math.max(0,b-center[v],center[v]-t);
  return {owner,n,d,sign,l,h,b,t,u,v,edges:[l,h],strips:[[b,t]],score:(h-l)*(t-b)*(a+.01)/(1+a*a+x*x+y*y)**1.5};}).sort((a,b)=>b.score-a.score);
 const fine=geometry.fine===true,size=geometry.highDetail===true?384:fine?192:96;const groups=geometry.union?join(planes):null;const ordered=groups?.planes.length?[...planes,...groups.planes].sort((a,b)=>b.score-a.score):planes;const c=make(eye,ordered,null,size,true,geometry.highDetail===true?18000000:fine?7500000:1800000,geometry.secondary===true);if(groups)c.deps=groups.deps;const n=geometry.slopes.length,coords=new Float64Array(n*10),owners=new Int32Array(n);
 for(let j=0;j<n;j++){const r=geometry.slopes[j];owners[j]=r[0];for(let t=0;t<10;t++)coords[j*10+t]=r[t+1];}
 if(n)add(c,coords,eye,geometry.highDetail===true?3800:fine?2600:850,owners);
 return c;
}
export function validLocalField(g,n){
 if(!g||!Array.isArray(g.plates)||g.plates.length>(g.fine===true?6400:3200)||!Array.isArray(g.slopes)||g.slopes.length>(g.fine===true?4800:2400))return false;
 return g.plates.every(a=>Array.isArray(a)&&a.length===8&&a.every(Number.isFinite)&&a[4]<a[5]&&a[6]<a[7]&&Number.isInteger(a[0])&&a[0]>=0&&a[0]<n&&[0,1,2].includes(a[1])&&[-1,0,1].includes(a[3]))&&g.slopes.every(a=>Array.isArray(a)&&a.length===11&&a.every(Number.isFinite)&&Number.isInteger(a[0])&&a[0]>=0&&a[0]<n&&[0,1,2].includes(a[1]));
}
let worker=null,failed=false,seq=0,pending=null,next=null,installed=null;
function start(){
 if(failed||typeof Worker==='undefined')return false;if(worker)return true;
 let url;try{
  const code='const build=('+buildLocalField.toString()+'),make=('+makeRoomCube.toString()+'),add=('+addHullDepth.toString()+'),join=('+coplanarStrips.toString()+');let geometry;onmessage=({data:d})=>{geometry=d.geometry||geometry;const cube=build(geometry,d.eye,make,add,join);postMessage({id:d.id,cube},[cube.depth.buffer,cube.owner.buffer,...(cube.rearDepth?[cube.rearDepth.buffer,cube.rearOwner.buffer]:[])]);};';
  url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));worker=new Worker(url);
  worker.onmessage=({data})=>{const t=pending;pending=null;if(t?.id===data.id)t.save(data.cube);if(next){const n=next;next=null;send(n);}};
  worker.onerror=()=>{failed=true;worker.terminate();worker=null;pending=next=installed=null;};return true;
 }catch{failed=true;return false;}finally{if(url)URL.revokeObjectURL(url);}
}
function send(t){pending=t;const change=installed!==t.geometry;installed=t.geometry;worker.postMessage({id:t.id,eye:t.eye,geometry:change?t.geometry:null});}
// Keep one bounded cache across room changes. Large fields from a room that
// the walker has left should never pin memory for the rest of a session.
const retained=new Map();let total=0;
function forget(c){const r=retained.get(c);if(r){retained.delete(c);total-=r.bytes;} }
function record(c,evict){const old=retained.get(c);
 if(old){retained.delete(c);retained.set(c,old);return;}
 const bytes=c.depth.byteLength+c.owner.byteLength+(c.rearDepth?.byteLength??0)+(c.rearOwner?.byteLength??0);retained.set(c,{bytes,evict});total+=bytes;
 while(total>56*1048576&&retained.size>1){const c=retained.keys().next().value,r=retained.get(c);forget(c);r.evict();}
}
export function movingOptics(g,n,liveSelection=false){
 if(!validLocalField(g,n))return null;
 const secondary=g.fine===true&&typeof location!=='undefined'&&new URLSearchParams(location.search).has('secondwalls');
 const high=g.fine===true&&typeof location!=='undefined'&&new URLSearchParams(location.search).has('optical384'),resolution=high?384:g.fine===true?192:96;
 const cache=new Map();let prev='',active=null,point=[],keyAt='',nextCheck=0,source=high||secondary?{...g,highDetail:high,secondary}:g,signature='';
 const owners=liveSelection?[...new Set([...g.plates,...g.slopes].map(r=>r[0]))].sort((a,b)=>a-b):null;
 return {cellsEnabled:true,begin(e,visible){
  point=e;const step=g.fine===true?.30:.5,H=g.fine===true?.24:.36,x=Math.floor(e[0]/step)*step,y=Math.floor(e[1]/H)*H,z=Math.floor(e[2]/step)*step,cell=[x,y,z].join('/');
  if(owners&&visible&&(keyAt!==cell||performance.now()>nextCheck)){
   keyAt=cell;nextCheck=performance.now()+620;const ids=owners.filter(visible),s=ids.join('/');
   if(!source.filtered||s!==signature){signature=s;const live=new Set(ids);source={filtered:true,highDetail:high,secondary,fine:g.fine===true,union:g.union===true,plates:g.plates.filter(r=>live.has(r[0])),slopes:g.slopes.filter(r=>live.has(r[0]))};for(const c of cache.values())forget(c);cache.clear();}
  }
  const k=cell;

  active=cache.get(k)||null;if(active){record(active,()=>{});return;}if(!start())return;
  // A walker may leave before the worker answers. Retain only the newest
  // pending request. An answer is never applied outside its actual cell.
  if(k===prev&&(pending?.geometry===source&&pending.key===k||next?.geometry===source&&next.key===k))return;
  prev=k;const when=source,ticket={id:++seq,geometry:source,key:k,eye:[x-1e-7,y-1e-7,z-1e-7,x+step+1e-7,y+H+1e-7,z+step+1e-7],save(c){
   const expected=resolution;if(source!==when||c?.size!==expected||c.depth?.length!==6*expected**2||c.owner?.length!==c.depth.length)return;if(cache.size>=(g.fine===true?4:6)){const key=cache.keys().next().value;forget(cache.get(key));cache.delete(key);}c.eyeBounds=ticket.eye;cache.set(k,c);record(c,()=>{if(cache.get(k)===c)cache.delete(k);if(active===c)active=null;});}};
  if(pending)next=ticket;else send(ticket);
 },get field(){return this.cellsEnabled?active:null;},hidden(b,near,far,ok){return this.cellsEnabled&&!!active&&(roomCubeHides(active,point,b,near,far,k=>movingTileOK(active,k,ok),true)||g.envelope===true&&cubeEnvelopeHides(active,point,b,near,far,k=>movingTileOK(active,k,ok)));}};
}

export function movingTileOK(c,k,ok,rear=false){const id=(rear?c.rearOwner:c.owner)[k];if(id>=0)return ok(id);const deps=id<=-2&&c.deps?.[-2-id];return !!deps?.length&&deps.every(ok);}
