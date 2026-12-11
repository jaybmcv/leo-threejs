import {addHullDepth} from '../src/v2/hull-depth-atlas.js';
import {encodeOptics} from '../src/v2/room-optics.js';
import {makeRoomCube} from '../src/v2/room-depth-cube.js';
import {proveBoxInCube} from '../src/v2/cube-box-proof.js';
// Offline conservative room proof. Use the native walk's actual opaque
// triangles, each with its own visibility condition. Exact shared edges
// cancel, while windows and openings remain in the winding test.
import fs from 'node:fs/promises';
import path from 'node:path';
import {compileContours,contourCovers} from '../src/v2/plane-contours.js';
import {ownerCell} from '../src/v2/owner-hiding.js';
import {PVS_GRID as G} from '../src/v2/atrium-pvs.js';
const [directory,spotsFile]=process.argv.slice(2),dir=path.resolve(directory),m=JSON.parse(await fs.readFile(path.join(dir,'manifest.json'))),spots=JSON.parse(await fs.readFile(spotsFile)),arr={};
for(const k of ['positions','sides','owners']){const a=await fs.readFile(path.join(dir,k+'.bin'));if(a.byteLength!==m.arrays[k][1])throw Error(k+' length');arr[k]=new globalThis[m.arrays[k][0]](a.buffer,a.byteOffset,a.byteLength/globalThis[m.arrays[k][0]].BYTES_PER_ELEMENT);}
const slope=process.argv.includes('--sloped'),bandEligible=new Set(m.bandConds),skew=[];const suitable=k=>{const c=m.info.tables.conditions[k];return c?.length===2&&(c[1][0]==='m'||m.mergeRoot!==null&&bandEligible.has(k));};
const {positions:P,sides,owners}=arr,rows=new Map(),regionMode=process.argv.includes('--subdivide'),volume=process.argv.includes('--volume'),heights=process.argv.includes('--heights'),groups=process.argv.includes('--groups'),eyeBand=process.argv.includes('--eye-band'),regions=path.join(dir,eyeBand?'contours-eye':groups?'contours-groups':heights?'contours-heights':volume?'contours-volume':regionMode?'contours-small':'contours');await fs.mkdir(regions,{recursive:true});
for(let i=0,j=0;i<P.length;i+=9,j++){
 const n=P[i]===P[i+3]&&P[i]===P[i+6]?0:P[i+1]===P[i+4]&&P[i+1]===P[i+7]?1:P[i+2]===P[i+5]&&P[i+2]===P[i+8]?2:-1;if(n<0){if(!slope||!suitable(owners[j]))continue;
 const x=P[i+3]-P[i],y=P[i+4]-P[i+1],z=P[i+5]-P[i+2],X=P[i+6]-P[i],Y=P[i+7]-P[i+1],Z=P[i+8]-P[i+2],nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X,area=Math.hypot(nx,ny,nz);
 if(area>2.4)skew.push([j,area,(P[i]+P[i+3]+P[i+6])/3,(P[i+1]+P[i+4]+P[i+7])/3,(P[i+2]+P[i+5]+P[i+8])/3,nx,ny,nz]);continue;}
 const u=(n+1)%3,v=(n+2)%3,x=P[i+u],y=P[i+v],X=P[i+3+u],Y=P[i+3+v],a=P[i+6+u],b=P[i+6+v],cross=(X-x)*(b-y)-(Y-y)*(a-x);
 if(Math.abs(cross)<.30)continue;const owner=owners[j],sign=(sides[j]===2?0:sides[j]===0?1:-1)*Math.sign(cross);
 let list=rows.get(owner);if(!list)rows.set(owner,list=[]);list.push(n,P[i+n],sign,6,x,y,X,Y,a,b);
}
let planes=[];for(const [owner,row] of rows){const ps=compileContours(row);for(const p of ps)if(p.area>1&&p.h-p.l>.25&&p.t-p.b>.25){p.owner=owner;planes.push(p);}rows.delete(owner);}
console.log('Indexed',planes.length,'conditional wall and deck surfaces');
// Store real opaque faces for a current camera cell, including sloped walls.
if(process.argv.includes('--local-faces')){
 const dirOut=path.join(dir,'local-faces');await fs.mkdir(dirOut,{recursive:true});
 const safe=new Map();
 function areas(p){let result=safe.get(p);if(result)return result;result=[];
  function visit(l,h,b,t,k){if(h-l<.40||t-b<.40)return;
   const L=l+.012,H=h-.012,B=b+.012,T=t-.012;
   if(contourCovers(p,L,H,B,T)){result.push([L,H,B,T]);return;}
   if(k===0)return;if(h-l>t-b){const x=(l+h)*.5;visit(l,x,b,t,k-1);visit(x,h,b,t,k-1);}else{const z=(b+t)*.5;visit(l,h,b,z,k-1);visit(l,h,z,t,k-1);}}
  visit(p.l,p.h,p.b,p.t,8);safe.set(p,result);return result;}
 for(let i=0;i<spots.length;i++){const E=spots[i].at.split(',').map(Number);E[1]+=1.9;const weigh=(area,n,d,l,h,b,t,u,v)=>{const a=Math.abs(E[n]-d),x=Math.max(0,l-E[u],E[u]-h),y=Math.max(0,b-E[v],E[v]-t);return area*(a+.45)/(1+x*x+y*y+a*a)**1.5;};
  const candidates=[];for(const p of planes){if(suitable(p.owner))candidates.push([weigh(Math.min(p.area,(p.h-p.l)*(p.t-p.b)),p.n,p.d,p.l,p.h,p.b,p.t,p.u,p.v),p]);}
  candidates.sort((a,b)=>b[0]-a[0]);const ranked=[];
  for(const [,p] of candidates.slice(0,2300))for(const [l,h,b,t] of areas(p)){const w=weigh((h-l)*(t-b),p.n,p.d,l,h,b,t,p.u,p.v);ranked.push([w,[p.owner,p.n,p.d,p.sign,l,h,b,t]]);}
  const sl=[];for(const q of skew){const dx=q[2]-E[0],dy=q[3]-E[1],dz=q[4]-E[2],D=1+dx*dx+dy*dy+dz*dz;sl.push([(Math.abs(dx*q[5]+dy*q[6]+dz*q[7])+q[1]*2)/(D*Math.sqrt(D)),q[0]]);}
  sl.sort((a,b)=>b[0]-a[0]);ranked.sort((a,b)=>b[0]-a[0]);
  const conds=[],map=new Map();function id(k){let i=map.get(k);if(i===undefined){i=conds.length;map.set(k,i);conds.push([...m.info.tables.conditions[k],bandEligible.has(k)]);}return i;}
  const plates=ranked.slice(0,2600).map(([,r])=>[id(r[0]),...r.slice(1)]),slopes=sl.slice(0,1800).map(([,j])=>[id(owners[j]),sides[j],...P.subarray(j*9,j*9+9)]);
  await fs.writeFile(path.join(dirOut,'region-'+i+'.json'),JSON.stringify({key:m.info.key,owners:conds,plates,slopes}));}
 console.log('Retained shrink-safe plates and actual opaque triangles for',spots.length,'regions');process.exit(0);
}
if(process.argv.includes('--walls')){
 const conds=[],indices=new Map(),rects=[];let nodes=0;
 function safeRect(p,l,h,b,t,depth){
  nodes++;const w=h-l,H=t-b;if(w<.65||H<.65)return;
  const L=l+.008,R=h-.008,B=b+.008,T=t-.008;
  if(contourCovers(p,L,R,B,T)){
   let i=indices.get(p.owner);if(i===undefined){i=conds.length;indices.set(p.owner,i);conds.push(m.info.tables.conditions[p.owner]);}
   rects.push([i,p.n,p.d,p.sign,L,R,B,T]);return;
  }if(!depth||w*H<2.6)return;
  if(w>H){let q=(l+h)*.5;safeRect(p,l,q,b,t,depth-1);safeRect(p,q,h,b,t,depth-1);}else{let q=(b+t)*.5;safeRect(p,l,h,b,q,depth-1);safeRect(p,l,h,q,t,depth-1);}
 }
 for(const p of planes){if(m.info.tables.conditions[p.owner][1][0]!=='m'||p.area<2)continue;safeRect(p,p.l,p.h,p.b,p.t,6);}
 const output={key:m.info.key,conds,rects};await fs.writeFile(path.join(dir,'walls.json'),JSON.stringify(output));console.log('Verified rectangular subareas',rects.length,'from',conds.length,'mesh conditions and',nodes,'tests');process.exit(0);
}
if(process.argv.includes('--with-instances')){const e=JSON.parse(await fs.readFile(path.join(dir,'extra-instances.json')));if(e.key!==m.info.key)throw Error('different instance build');const off=m.info.tables.parts.length;m.targets.push(...e.targets.map(g=>g.map(([id,b])=>[off+id,b])));m.info.tables.parts.push(...e.parts);}
const opticsOnly=process.argv.includes('--optics'),opticalLive=process.argv.includes('--optical-live'),opticDir=slope?'optics-sloped':opticalLive?'optics-live':'optics';if(opticsOnly)await fs.mkdir(path.join(dir,opticDir),{recursive:true});
const bandSet=new Set(m.bandConds);
for(const [index,spot] of spots.entries()){
 const only=process.argv.find(a=>a.startsWith('--only='));if(only&&!only.slice(7).split(',').includes(String(index)))continue;
 const at=spot.at.split(',').map(Number),[i,k,j]=ownerCell({x:at[0],y:at[1]+1.85,z:at[2]}),envelope=[i-3,k-1,j-3,i+3,k+1,j+3],h=G.step*.5;
 const chunks=[],split=(i)=>[[i-3,i-2],[i-1,i+1],[i+2,i+3]];
 if(eyeBand){for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++)chunks.push([a,k-1,b,a,k+1,b]);}else if(regionMode){for(const level of (heights?[k,k+1]:[k]))for(const [a,A] of split(i))for(const [b,B] of split(j))chunks.push([a,level,b,A,level,B]);if(heights)chunks.push([i-3,k-1,j-3,i+3,k-1,j+3]);}else chunks.push(envelope);
 let skewFaces,skewOwners;if(slope){const loc=[at[0],at[1]+2,at[2]],nearby=[];
 for(const t of skew){const dx=t[2]-loc[0],dy=t[3]-loc[1],dz=t[4]-loc[2],distance=1+dx*dx+dy*dy+dz*dz,weight=(Math.abs(dx*t[5]+dy*t[6]+dz*t[7])+t[1]*6)/(distance*Math.sqrt(distance));if(weight>.00006)nearby.push([weight,t[0]]);}
 nearby.sort((a,b)=>b[0]-a[0]);const best=nearby.slice(0,3500);skewFaces=new Float64Array(best.length*10);skewOwners=new Int32Array(best.length);for(const [i,[,j]] of best.entries()){skewFaces[i*10]=sides[j];skewFaces.set(P.subarray(j*9,j*9+9),i*10+1);skewOwners[i]=owners[j];}}
 const opticalIds=new Map(),opticalOwners=[],fields=[];
 const all=[],ids=new Map(),blocks=[],clips=[];
 for(const bounds of chunks){
 const E=[G.x0+bounds[0]*G.step-h,G.y0+bounds[1]*2,G.z0+bounds[2]*G.step-h,G.x0+bounds[3]*G.step+h,G.y0+(bounds[4]+1)*2,G.z0+bounds[5]*G.step+h];
 if(eyeBand){E[1]=at[1]+1.25;E[4]=at[1]+2.65;clips.push(E.slice());}
 const center=E.slice(0,3).map((u,k)=>(u+E[k+3])*.5),ranked=[];
 for(const p of planes){const {n,d,u,v}=p,side=d>E[n+3]+.51?-1:d<E[n]-.51?1:0;if(!side||p.sign&&p.sign!==side)continue;
  const a=Math.abs(center[n]-d),x=Math.max(0,p.l-center[u],center[u]-p.h),y=Math.max(0,p.b-center[v],center[v]-p.t);
  ranked.push([Math.min(p.area,(p.h-p.l)*(p.t-p.b))*a/(1+x*x+y*y+a*a)**1.5,p]);
 }ranked.sort((a,b)=>b[0]-a[0]);const ps=ranked.slice(0,350).map(r=>r[1]);let prev=null;
 function hits(p,B){const {n,d,u,v}=p;
  if(!(E[n+3]+.51<d&&B[n]>d+.16||E[n]-.51>d&&B[n+3]<d-.16))return false;
  const q1=(d-E[n])/(B[n]-E[n]),q2=(d-E[n])/(B[n+3]-E[n]),q3=(d-E[n+3])/(B[n]-E[n+3]),q4=(d-E[n+3])/(B[n+3]-E[n+3]),L=Math.min(q1,q2,q3,q4),H=Math.max(q1,q2,q3,q4);
  if(!(L>0&&H<1))return false;
  const min=k=>E[k]+Math.min(L*(B[k]-E[k]),H*(B[k]-E[k]))-.035,max=k=>E[k+3]+Math.max(L*(B[k+3]-E[k+3]),H*(B[k+3]-E[k+3]))+.035;
  return contourCovers(p,min(u),max(u),min(v),max(v));
 }
 const proof=B=>{if(prev&&hits(prev,B))return prev.owner;for(const p of ps)if(p!==prev&&hits(p,B)){prev=p;return p.owner;}return null;};
 const eligible=slope?ranked.filter(r=>suitable(r[1].owner)):ranked;
 const cube=volume?makeRoomCube(E,eligible.slice(0,slope?2200:1400).map(r=>r[1]),contourCovers,slope?80:64,true,slope?3100000:2400000):null;
 if(slope&&cube)addHullDepth(cube,skewFaces,E,900,skewOwners);
  if(opticsOnly){if(!cube||!eyeBand)throw Error('Optics needs eye-band and volume');const raw=encodeOptics(cube,k=>{const c=m.info.tables.conditions[k];if(!c||c.length!==2||c[1][0]!=='m'&&!(opticalLive&&m.mergeRoot!==null&&bandSet.has(k)))return -1;let ix=opticalIds.get(k);if(ix===undefined){ix=opticalOwners.length;opticalIds.set(k,ix);opticalOwners.push([...c,bandSet.has(k)]);}return ix;});fields.push([E,cube.size,raw]);continue;}
  function reduceBounds(res,limit=32){if(res.length<=limit)return res;const pending=[res.slice()];const boundsOf=a=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const r of a)for(let k=0;k<3;k++){b[k]=Math.min(b[k],r[k]);b[k+3]=Math.max(b[k+3],r[k+3]);}return b;};
   while(pending.length<limit){let pick=-1,v=1;for(let q=0;q<pending.length;q++)if(pending[q].length>v){pick=q;v=pending[q].length;}if(pick<0)break;
    const cluster=pending[pick],bb=boundsOf(cluster);let d=0;for(let q=1;q<3;q++)if(bb[q+3]-bb[q]>bb[d+3]-bb[d])d=q;
    cluster.sort((a,b)=>a[d]+a[d+3]-b[d]-b[d+3]);const mid=cluster.length>>>1;pending[pick]=cluster.slice(0,mid);pending.push(cluster.slice(mid));}
   return pending.map(boundsOf);
  }
 const entries=[];let partial=0;
 for(const group of m.targets)for(const [id,boxes] of group){let conds=new Set(),res=[];const gates=new Map();let hidden=0;
  const test=b=>{const got=proof(b);return got===null?(cube&&proveBoxInCube(cube,E,b)):new Set([got]);};
  function add(b,ids){const ordered=[...ids].sort((a,b)=>a-b);for(const i of ordered)conds.add(i);hidden++;
   if(groups){const key=ordered.join(',');let r=gates.get(key);if(!r)gates.set(key,r={ids:ordered,boxes:[]});r.boxes.push(b);}}
  for(const b of boxes){const ids=test(b);if(ids){add(b,ids);continue;}
   if(groups){let axis=0;for(let j=1;j<3;j++)if(b[j+3]-b[j]>b[axis+3]-b[axis])axis=j;
    if(b[axis+3]-b[axis]>1.25){const l=b.slice(),r=b.slice(),mid=(b[axis]+b[axis+3])*.5;l[axis+3]=r[axis]=mid;
     const left=test(l),right=test(r);if(left||right){if(left)add(l,left);else res.push(l);if(right)add(r,right);else res.push(r);continue;}}}
   res.push(b);}
  if(!hidden&&(!volume||res.length<4))continue;
  // Pack unproven pieces only into boxes that contain every source box. A
  // group crossing the camera frustum always falls back to normal rendering.
  let grouped=null;if(groups&&gates.size&&hidden){
   const sorted=[...gates.values()].sort((a,b)=>b.boxes.length-a.boxes.length);
   const mandatory=new Set();grouped=[];
   for(const g of sorted){if(grouped.length<8){const required=new Set(g.ids);if(m.mergeRoot!==null&&g.ids.some(id=>bandSet.has(id)))required.add(m.mergeRoot);
     grouped.push([[...required].sort((a,b)=>a-b),reduceBounds(g.boxes,4)]);
    }else for(const id of g.ids)mandatory.add(id);}
   conds=mandatory;
  }
  res=reduceBounds(res);if(m.mergeRoot!==null&&[...conds].some(c=>bandSet.has(c)))conds.add(m.mergeRoot);
  entries.push([id,[...conds].sort((a,b)=>a-b),...(grouped?[null,res,grouped]:res.length?[null,res]:[])]);if(res.length)partial++;
 }
 const rowIds=[];for(const e of entries){const serial=JSON.stringify(e);let q=ids.get(serial);if(q===undefined){q=all.length;all.push(e);ids.set(serial,q);}rowIds.push(q);}blocks.push([...bounds,rowIds]);}
 if(opticsOnly){const out=path.join(dir,opticDir,'region-'+index+'.json');await fs.writeFile(out+'.tmp',JSON.stringify({key:m.info.key,live:opticalLive,owners:opticalOwners,root:m.mergeRoot===null?null:m.info.tables.conditions[m.mergeRoot],fields}));await fs.rename(out+'.tmp',out);console.log(spot.n,fields.length,'optical fields');continue;}
 const dest=path.join(regions,'region-'+index+'.json');await fs.writeFile(dest+'.tmp',JSON.stringify({index,spot,bounds:envelope,entries:all,blocks,...(eyeBand?{clips}:{}),key:m.info.key}));await fs.rename(dest+'.tmp',dest);
 console.log(index+1,spot.n,blocks.length,'room cells',all.length,'entries');
}
