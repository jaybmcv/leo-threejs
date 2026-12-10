// Rebuild the optional upper decks for an existing local public bundle, including
// a fast bundle with an empty base bake. The base rows remain untouched.
import fs from 'node:fs/promises';
import path from 'node:path';
import {emptyOwnerBake,ownerBakeFile,ownerBakeProblem} from '../src/v2/owner-hiding.js';
import {openPage,pageScript,walkPage} from './walk-owner-page.mjs';
import {publishUpper,upperSites} from './walk-owner-upper.mjs';
import {OWNER_STORE} from './walk-owner-carry-rows.mjs';
const arg=(name,otherwise)=>process.argv.find(a=>a.startsWith('--'+name+'='))?.slice(name.length+3)??otherwise;
const site=arg('site');if(!site)throw Error('Supply --site=<local built walk directory>');
const walk=await walkPage({site}),out=walk.script&&path.join(walk.dir,ownerBakeFile(walk.script));
if(!out)throw Error('The site does not name a built walk script');
const script=await pageScript(),page=await openPage(0,walk,script.text,{cdp:Number(arg('cdp',9358))});
try{
 const key=await page.ev('__ownerBakeHost.key'),data=JSON.parse(await fs.readFile(out,'utf8'));
 const base=data.blocks?.length?data:{...emptyOwnerBake(walk.script),key};
 const reason=ownerBakeProblem(base,key);if(reason)throw Error(reason);
 const store=path.resolve(arg('store',OWNER_STORE));await fs.mkdir(path.dirname(store),{recursive:true});
 const options={out,store,code:script.code};
 let count=0;
 if(process.argv.includes('--prefer-carry')&&await fs.access(store+'.upper.json').then(()=>true,()=>false))
  count=await publishUpper(page,base,{...options,carryOnly:true});
 if(count!==upperSites.length){
  // The current invocation just validated these rows against this build. Keep
  // them while baking only the remaining regions, including at each checkpoint.
  const verified=count?(JSON.parse(await fs.readFile(out,'utf8')).upperDecks||[]):[];
  const names=new Set(verified.map(r=>r.name)),sites=upperSites.filter(r=>!names.has(r.name));
  const old=names.size?JSON.parse(await fs.readFile(store+'.upper.json','utf8')):[];
  count=await publishUpper(page,base,{...options,verified,sites,cache:old.filter(r=>names.has(r.name))});
 }
 if(count!==upperSites.length)throw Error('Verified '+count+' of '+upperSites.length+' upper-deck regions');
 console.log('Saved '+count+' checked upper-deck regions to '+out);
}finally{page.close();}
process.exit(0);
