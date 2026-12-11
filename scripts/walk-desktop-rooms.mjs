import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {ownerBakeFile,ownerBakeProblem,ownerKey} from '../src/v2/owner-hiding.js';
import {readRoomData} from '../src/v2/room-data-codec.js';

const digest=data=>createHash('sha256').update(data).digest('hex');
const config='merge200000kcsfmg';
export const roomCache='output/leo-interior-v02/owner-bake/desktop-rooms';
export const roomAsset=/^walk-room-(?:index\.[0-9a-f]{16}\.json|proof\.[0-9a-f]{16}\.bin)$/;
const proofName=raw=>'walk-room-proof.'+digest(raw).slice(0,16)+'.json';

// The public script changes with the ship log, media and server addresses.
// Carry only across those deployments. Bind the cache to prepared bytes,
// every scene source, the plan, layout, bundling recipe and dependency versions.
export async function roomSource(prepared,plan,layout){
 if(!/^[0-9a-f]{64}$/.test(prepared))return null;
 const h=createHash('sha256').update('rooms-v1\0'+prepared+'\0'+digest(plan)+'\0'+digest(layout));
 const sources=(await fs.readdir('src',{recursive:true})).filter(n=>/\.(?:[mc]?js|json|glsl)$/.test(n)).map(n=>'src/'+n.replaceAll('\\','/'));
 for(const file of [...sources,'scripts/walk-page.mjs','scripts/v2-plugin.mjs','scripts/native-bundle.mjs','package-lock.json'].sort()){
  const text=await fs.readFile(file,'utf8');
  h.update('\0'+file+'\0'+digest(text.replaceAll('\r\n','\n')));
 }
 return h.digest('hex');
}

// Install an already checked native camera archive. The cache is local build
// input, like the full owner bake. Only the index and the current room travel
// to a desktop browser. A missing or stale cache leaves ordinary rendering on.
export async function installRooms(dir,script,source,cache=roomCache){
 if(!/^[a-f0-9]{64}$/.test(source)||!/^walk\.[a-f0-9]{10}\.js$/.test(script))throw Error('Invalid room identity');
 const index=await fs.readFile(path.join(dir,ownerBakeFile(script))),data=JSON.parse(index);
 const key=ownerKey(script,config);
 if(ownerBakeProblem(data,key)||data.blocks.length||data.nearbyRooms?.length!==58||data.structuralSurfaces?.key!==key)throw Error('Unverified room index');
 const root=path.join(cache,source);
 await fs.mkdir(root,{recursive:true});
 for(const r of data.nearbyRooms){
  if(r.key!==key||!/^walk-room-proof\.[a-f0-9]{16}\.json$/.test(r.file))throw Error('Bad room reference');
  const raw=await fs.readFile(path.join(dir,r.file));
  if(r.file!==proofName(raw)||ownerBakeProblem(readRoomData(JSON.parse(raw)),key))throw Error('Invalid room proof '+r.file);
  await fs.writeFile(path.join(root,r.file+'.gz'),gzipSync(raw));
 }
 const stamp={script,source,index:digest(index)};
 await fs.writeFile(path.join(root,'index.json'),index);
 await fs.writeFile(path.join(root,'stamp.json'),JSON.stringify(stamp));
 return stamp;
}

export async function publishRooms(out,script,source,cache=roomCache){
 if(!source)return null;
 const root=path.join(cache,source);
 const stamp=await fs.readFile(path.join(root,'stamp.json'),'utf8').then(JSON.parse,e=>{if(e.code!=='ENOENT')throw e;return null;});
 if(!stamp||stamp.source!==source)return null;
 if(cache===roomCache){
  const pin=JSON.parse(await fs.readFile(new URL('./walk-room-release.json',import.meta.url),'utf8'));
  if(pin.source!==source||pin.script!==stamp.script||pin.index!==stamp.index)throw Error('Desktop room receipt differs from reviewed release');
 }
 const index=await fs.readFile(path.join(root,'index.json'));
 if(digest(index)!==stamp.index)throw Error('Damaged desktop room index');
 const data=JSON.parse(index),original=ownerKey(stamp.script,config),key=ownerKey(script,config);
 if(ownerBakeProblem(data,original)||data.structuralSurfaces.key!==original)throw Error('Desktop room source changed');
 data.key=key;
 data.structuralSurfaces.key=key;
 data.compressedRooms=true;
 for(const r of data.nearbyRooms){
  if(r.key!==original||!/^walk-room-proof\.[a-f0-9]{16}\.json$/.test(r.file))throw Error('Unexpected room identity');
  const zipped=await fs.readFile(path.join(root,r.file+'.gz')),raw=gunzipSync(zipped);
  if(r.file!==proofName(raw))throw Error('Damaged desktop room '+r.file);
  let payload=zipped;
  if(original!==key){
   const room=JSON.parse(raw);
   if(room.key!==original||room.optics&&room.optics.key!==original)throw Error('Room source changed');
   room.key=key;
   if(room.optics)room.optics.key=key;
   const bytes=JSON.stringify(room);
   payload=gzipSync(bytes);
   r.key=key;
   r.file=proofName(bytes);
  }
  await fs.writeFile(path.join(out,r.file.replace('.json','.bin')),payload);
 }
 const text=JSON.stringify(data),file='walk-room-index.'+digest(text).slice(0,16)+'.json';
 await fs.writeFile(path.join(out,file),text);
 console.log('Desktop room visibility:',data.nearbyRooms.length,'regions for',script);
 return file;
}
