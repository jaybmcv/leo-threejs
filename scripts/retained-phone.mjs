// Hold the last released phone walk as one unit during the desktop rollout.
// The old client imports its own layout, so never give it the new room plan.
// Revert to publishPhoneWalk in public-v2 when both targets move together.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';

export async function retainPhone(out){
 const {revision,client,entry,files}=JSON.parse(await fs.readFile(new URL('./phone-baseline.json',import.meta.url),'utf8'));
 const cache=path.resolve('output/retained-phone',revision);
 const hash=b=>createHash('sha256').update(b).digest('hex');
 const read=async f=>{try{return await fs.readFile(f)}catch(e){if(e.code!=='ENOENT')throw e}};
 const held=client.replace(/^walk\./,'phone.');
 for(const [name,digest] of Object.entries(files)){
  if(!/^[\w.-]+(?:\/[\w.-]+)*$/.test(name)||name.includes('..'))throw Error('Invalid phone asset name');
  const dest=name===client?held:name,file=path.join(cache,dest);
  const found=await read(file);
  if(found&&hash(found)===digest)continue;
  let bytes;
  for(const f of new Set([dest,name])){
   const b=await read(path.join(out,f));if(b&&hash(b)===digest){bytes=b;break}
  }
  // A clean checkout has no prior dist. Only accept the exact published bytes.
  if(!bytes)for(const f of new Set([dest,name])){
   const response=await fetch('https://leo.marscatsvoyage.com/'+f,{signal:AbortSignal.timeout(90000)});
   if(!response.ok)continue;
   const b=Buffer.from(await response.arrayBuffer());if(hash(b)===digest){bytes=b;break}
  }
  if(!bytes)throw Error('Could not verify the retained phone asset '+name);
  await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,bytes);
 }
 return {entry:{...entry,client:held},async publish(){
  for(const [name,digest] of Object.entries(files)){
   const dest=name===client?held:name,target=path.join(out,dest);
   const old=await read(target);
   if(old&&hash(old)===digest)continue;
   if(old)throw Error('Conflicting content at '+dest);
   await fs.mkdir(path.dirname(target),{recursive:true});
   await fs.copyFile(path.join(cache,dest),target);
   if(hash(await fs.readFile(target))!==digest)throw Error('Phone publish mismatch '+dest);
  }
  console.log('Retained phone walk '+revision.slice(0,8)+' with '+Object.keys(files).length+' verified assets');
 }};
}
