import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {publishUpper} from './walk-owner-upper.mjs';
import {emptyOwnerBake} from '../src/v2/owner-hiding.js';
// Storage only. Camera correctness is covered by real browser checks on the baked geometry.
const base=emptyOwnerBake('walk.35eb67a81e.js','merge200000kcsfmg'),temp=await fs.mkdtemp(path.join(os.tmpdir(),'leo-upper-proof-'));
const target=path.join(temp,'walk.json'),cache=path.join(temp,'last.json');
const tables={parts:[['[]','sample']],conditions:[['[]','wall']]};let seed=0;
const browser={ev(expression){const [,name,args]=/^__ownerBake\.(\w+)\((.*)\)$/.exec(expression),a=JSON.parse('['+args+']');
 switch(name){
 case 'setup':seed++;return {key:base.key,nearMargin:1,tables};
 case 'bake':if(seed===2)throw Error('simulated interruption');return {blocks:[[...a[0][0],[[0,[0]]]]]};
 case 'prune':return {data:a[0]};
 case 'check':return {parts:1,resolved:1,conds:1,condsResolved:1,poses:Array.from({length:a[1]},()=>({hidden:1,big:0}))};
 case 'rows':return {parts:['verified'],conds:['verified']};
 default:throw Error(name);
 }}};
try{
 await fs.writeFile(target,JSON.stringify(base));const count=await publishUpper(browser,base,{out:target,store:cache,code:'fixture'});
 assert.equal(count,1);const result=JSON.parse(await fs.readFile(target)),stored=JSON.parse(await fs.readFile(cache+'.upper.json'));
 assert.equal(result.upperDecks.length,1);assert.deepEqual(result.blocks,base.blocks);assert.deepEqual(result.upperDecks[0].data.entries,[[0,[0]]]);assert.equal(stored.length,1);
 console.log('A later interrupted region leaves the checked upper region and the original base bake intact.');
 const {upperSites}=await import('./walk-owner-upper.mjs');
 const resumed=await publishUpper(browser,base,{out:target,store:cache,code:'fixture',verified:result.upperDecks,cache:stored.slice(),sites:upperSites.slice(1)});
 assert.equal(resumed,3);
 assert.deepEqual(JSON.parse(await fs.readFile(target)).upperDecks.map(r=>r.name),upperSites.map(r=>r.name));
 assert.equal(JSON.parse(await fs.readFile(cache+'.upper.json')).length,3);
 assert.equal(seed,4,'only the two missing regions are baked on resume');
 console.log('A partial carry keeps its checked region and finishes both missing regions.');
}finally{await fs.rm(temp,{recursive:true,force:true});}
