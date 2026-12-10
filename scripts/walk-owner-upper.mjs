import fs from 'node:fs/promises';
import {carryProblem,carryRows} from './walk-owner-carry-rows.mjs';
// Supplement for the desktop owner bake. Prove whole 2-m-cell regions against
// the actual walk after standing on each deck, then verify from random eyes
// throughout the region. No camera direction or benchmark yaw enters a proof.
import {OWNER_BAKE_VERSION,ownerBakeProblem} from '../src/v2/owner-hiding.js';
import {PVS_GRID} from '../src/v2/atrium-pvs.js';
export const upperSites=[
 {name:'Deck 17 telescope',at:[201.7,26.3,0],yaw:90,bounds:[249,33,73,253,34,77],telescope:true},
 {name:'Deck 17 garden interpretation',at:[147.7,24.3,-45.8],yaw:-90,bounds:[222,32,50,226,33,54]},
 {name:'Deck 19 garden overlook',at:[150.5,32.3,12.05],yaw:90,bounds:[223,36,79,227,37,83]}
];
// The production file keeps the base proof before starting optional work.
export async function publishUpper(page,data,{out,store,code,carryOnly=false,verified=[],sites=upperSites,cache=[]}){
 const kept=verified.slice(),ev=(fn,...args)=>page.ev('__ownerBake.'+fn+'('+args.map(x=>JSON.stringify(x)).join(',')+')');
 try{
  // A release time limit may interrupt the next site. Publish each completed proof atomically.
  const write=async(file,value)=>{await fs.writeFile(file+'.upper-part',JSON.stringify(value));await fs.rename(file+'.upper-part',file);};
  const save=async(name,fresh)=>{await write(out,{...data,upperDecks:[...kept,{name,data:fresh}]});kept.push({name,data:fresh});};
  if(carryOnly){
   if(!store)return;
   const old=JSON.parse(await fs.readFile(store+'.upper.json','utf8'));
   for(const {name,proof} of old){
    const site=sites.find(s=>s.name===name);if(!site||kept.some(s=>s.name===name))continue;
    if(carryProblem(proof,{code,key:data.key}))continue;
    await ev('stand',proof.carry.seed);
    const main=await ev('rows',{parts:proof.parts,conds:proof.conds},{telescope:!!site.telescope});
    const {data:carried}=carryRows(proof,{key:data.key,main});
    if(!carried.blocks.length)continue;
    const {data:fresh}=await ev('prune',carried);if(!fresh.blocks.length)continue;
    const check=await ev('check',fresh,16,19241);
    if(accepted(check,16)&&(!site.telescope||check.poses.every(p=>p.big===0)))await save(name,fresh);
   }
  }else{
   await upperProofs(page,data.key,sites,async({name,at,yaw,telescope=false},fresh)=>{
    await save(name,fresh);
    if(!store)return;
    const {parts,conds}=await ev('rows',{parts:fresh.parts,conds:fresh.conds},{telescope});
    cache.push({name,proof:{...fresh,carry:{code,main:{parts,conds},cafe:null,seed:{at,yaw}}}});
    await write(store+'.upper.json',cache);
   });
  }
  return kept.length;
 }catch(error){console.warn('Upper-deck bake stopped after',kept.length,'checked regions. Base bake retained:',error.message);return kept.length;}
}
const accepted=(check,n)=>check.resolved===check.parts&&check.condsResolved===check.conds&&check.poses.length===n&&check.poses.every(p=>p.big<=8)&&check.poses.some(p=>p.hidden>0);
export async function upperProofs(page,key,sites=upperSites,keep=null){
 const evaluate=(fn,...args)=>page.ev('__ownerBake.'+fn+'('+args.map(x=>JSON.stringify(x)).join(',')+')');
 const results=[];
 for(const [i,site] of sites.entries()){
  const {at,yaw,bounds,name,telescope=false}=site,setup=await evaluate('setup',{at,yaw},{telescope});
  if(setup.key!==key)throw Error('Upper-deck proof key changed at '+name);
  console.log('Proving',name);
  const raw=await evaluate('bake',[bounds],{staticWhole:true,splitBlocks:false});
  const entries=[],ids=new Set();
  for(const block of raw.blocks){
   if(!bounds.every((v,j)=>block[j]===v))throw Error('Unexpected bounds at '+name);
   for(const entry of block[6]){const id=JSON.stringify(entry);if(!ids.has(id)){ids.add(id);entries.push(entry);}}
  }
  if(!entries.length)continue;
  const {x0,z0,step,y0}=PVS_GRID;
  const fresh={version:OWNER_BAKE_VERSION,key,grid:{x0,z0,step,y0},nearMargin:setup.nearMargin,parts:setup.tables.parts,conds:setup.tables.conditions,entries,blocks:[[...bounds,entries.map((_,i)=>i)]]};
  console.log('Checking',name,entries.length,'proven entries');
  const {data}=await evaluate('prune',fresh);if(!data.blocks.length)continue;
  const reason=ownerBakeProblem(data,key);if(reason)throw Error(reason);
  const index=upperSites.findIndex(s=>s.name===name);
  const poses=telescope?40:32,check=await evaluate('check',data,poses,telescope?59791:31583+(index===-1?i:index)*907);
  const worst=Math.max(...check.poses.map(p=>p.big));
  if(!accepted(check,poses)||telescope&&worst!==0){console.warn('Upper-deck render check rejected',name,'worst pixels',worst);continue;}
  console.log('Upper-deck native proof:',name,data.entries.length,'parts,',check.poses.length,'test eyes, max changed pixels',worst);
  await keep?.(site,data,check);results.push({name,data});
 }
 return results;
}
