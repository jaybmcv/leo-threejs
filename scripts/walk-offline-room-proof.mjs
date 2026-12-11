// Compile once in the native desktop walk, then share its exact BVH across
// local proof workers. Output is staging data until the real walk resolves
// the identities and checks rendered A/B images.
import fs from 'node:fs/promises';
import path from 'node:path';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {createOwnerProof} from '../src/v2/owner-proof.js';
import {ownerCell} from '../src/v2/owner-hiding.js';
import {PVS_GRID as grid} from '../src/v2/atrium-pvs.js';
const BB=r=>new T.Box3(new T.Vector3(...r.slice(0,3)),new T.Vector3(...r.slice(3)));
if(isMainThread){
 const [directory,spotFile,n='4']=process.argv.slice(2),dir=path.resolve(directory),m=JSON.parse(await fs.readFile(path.join(dir,'manifest.json'))),spots=JSON.parse(await fs.readFile(spotFile)),shared={};
 for(const [key,[type,bytes]] of Object.entries(m.arrays)){
  const b=await fs.readFile(path.join(dir,key+'.bin'));if(b.length!==bytes)throw Error('truncated '+key);const buf=new SharedArrayBuffer(bytes);new Uint8Array(buf).set(b);shared[key]=new globalThis[type](buf);
 }
 const files=await fs.readdir(dir),queue=[];
 for(const [index,spot] of spots.entries()){
  const file='region-'+index+'.json';if(files.includes(file)){const old=JSON.parse(await fs.readFile(path.join(dir,file)));if(old.key!==m.info.key||old.spot.n!==spot.n)throw Error('different archive '+file);continue;}
  const at=spot.at.split(',').map(Number),[x,y,z]=ownerCell({x:at[0],y:at[1]+1.85,z:at[2]});queue.push({index,spot,bounds:[x-3,y-1,z-3,x+3,y+1,z+3]});
 }
 const jobs=Math.min(queue.length,Math.max(1,Math.min(12,Number(n)||4)));let done=spots.length-queue.length;
 await Promise.all(Array.from({length:jobs},()=>new Promise((resolve,reject)=>{
  const w=new Worker(new URL(import.meta.url),{workerData:{shared,targets:m.targets,bandConds:m.bandConds,mergeRoot:m.mergeRoot}});
  const send=()=>{const task=queue.shift();if(task)w.postMessage(task);else w.postMessage(null);};
  w.on('message',async msg=>{try{if(msg.ready){send();return;}const file=path.join(dir,'region-'+msg.index+'.json');await fs.writeFile(file+'.tmp',JSON.stringify({...msg,key:m.info.key}));await fs.rename(file+'.tmp',file);console.log(++done+'/'+spots.length,msg.spot.n,msg.entries.length,'entries',Math.round(msg.ms/1000)+'s');send();}catch(e){reject(e);}});
  w.on('error',reject);w.on('exit',c=>c?reject(Error('worker '+c)):resolve());
 })));
}else{
 const {shared:s,targets,bandConds,mergeRoot}=workerData,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(s.positions,3));
 const roots=Object.keys(s).filter(k=>/^root\d+$/.test(k)).sort((a,b)=>+a.slice(4)- +b.slice(4)).map(k=>s[k].buffer);
 const bvh=MeshBVH.deserialize({version:1,roots,index:s.index||null,indirectBuffer:s.indirect||null},g,{setIndex:!!s.index}),proof=createOwnerProof({bvh,sides:s.sides,conds:s.owners});
 const groups=targets.map(rows=>{const parts=rows.map(([index,boxes])=>({index,boxes:boxes.map(BB)})),all=new T.Box3();for(const p of parts)for(const b of p.boxes)all.union(b);return {parts,all};});
 const bandSet=new Set(bandConds),hint=new Map();
 parentPort.on('message',task=>{
  if(!task){parentPort.close();return;}const begin=performance.now(),[i,k,j,I,K,J]=task.bounds,h=grid.step*.5,entries=[];
  const box=BB([grid.x0+i*grid.step-h,grid.y0+k*2,grid.z0+j*grid.step-h,grid.x0+I*grid.step+h,grid.y0+(K+1)*2,grid.z0+J*grid.step+h]),centre=box.getCenter(new T.Vector3());
  function push(index,used){const c=new Set(used);if(mergeRoot!==null&&[...c].some(k=>bandSet.has(k)))c.add(mergeRoot);entries.push([index,[...c].sort((a,b)=>a-b)]);}
  for(const {all,parts} of groups){const whole=parts.length>1&&proof.prove(box,all,hint,'g'+parts[0].index,0);
   for(const p of parts){if(whole){push(p.index,whole);continue;}const used=new Set();let ok=true;
    const sorted=p.boxes.map((b,i)=>[b.distanceToPoint(centre),i,b]).sort((a,b)=>a[0]-b[0]);for(const [,i,b] of sorted){const c=proof.prove(box,b,hint,p.index+'#'+i,0);if(!c){ok=false;break;}for(const k of c)used.add(k);}
    if(ok)push(p.index,used);
   }
  }parentPort.postMessage({...task,entries,ms:performance.now()-begin});
 });parentPort.postMessage({ready:true});
}
