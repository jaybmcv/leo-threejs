import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {installRooms,publishRooms,roomAsset} from './walk-desktop-rooms.mjs';
import {emptyOwnerBake,ownerBakeFile,ownerKey} from '../src/v2/owner-hiding.js';

const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'leo-desktop-rooms-'));
const first='walk.0123456789.js',next='walk.9876543210.js',config='merge200000kcsfmg',source='1'.repeat(64);
const name=b=>'walk-room-proof.'+createHash('sha256').update(b).digest('hex').slice(0,16)+'.json';
try{
 const data=emptyOwnerBake(first,config);
 const body=JSON.stringify({...data,optics:{key:data.key}});
 const file=name(body);
 data.nearbyRooms=Array.from({length:58},(_,i)=>({name:'room '+i,file,key:data.key,bounds:[i,0,0,i,1,1]}));
 data.structuralSurfaces={key:data.key};
 await fs.writeFile(path.join(tmp,file),body);
 await fs.writeFile(path.join(tmp,ownerBakeFile(first)),JSON.stringify(data));
 await installRooms(tmp,first,source,tmp);
 assert.equal(await publishRooms(tmp,next,'2'.repeat(64),tmp),null);
 const index=await publishRooms(tmp,next,source,tmp);
 assert(roomAsset.test(index));
 const result=JSON.parse(await fs.readFile(path.join(tmp,index)));
 assert(result.compressedRooms);
 assert.equal(result.structuralSurfaces.key,ownerKey(next,config));
 for(const r of result.nearbyRooms){
  const binary=r.file.replace('.json','.bin');
  assert(roomAsset.test(binary));
  const raw=gunzipSync(await fs.readFile(path.join(tmp,binary)));
  assert.equal(name(raw),r.file);
  assert.equal(JSON.parse(raw).key,ownerKey(next,config));
  assert.equal(JSON.parse(raw).optics.key,r.key);
 }
 await fs.writeFile(path.join(tmp,source,'index.json'),'{}');
 await assert.rejects(publishRooms(tmp,next,source,tmp),/Damaged/);
 console.log('Passed desktop room cache identity, invalidation, compression and publication checks.');
}finally{await fs.rm(tmp,{recursive:true,force:true});}
