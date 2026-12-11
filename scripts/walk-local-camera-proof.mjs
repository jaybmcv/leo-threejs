import fs from 'node:fs/promises';import path from 'node:path';import {createHash} from 'node:crypto';import {validLocalField} from '../src/v2/local-optical-cells.js';
const [table,directory,facets,out]=process.argv.slice(2);if(!out)throw Error('Provide previous verified table, shards, local-face folder and destination.');
const s=JSON.parse(await fs.readFile(table)),files=await fs.readdir(facets),src=new Map();
for(const f of files){if(!/^region-\d+\.json$/.test(f))continue;const k=Number(f.match(/\d+/)[0]);src.set(k,JSON.parse(await fs.readFile(path.join(facets,f))));}
const spots=JSON.parse(await fs.readFile(path.join(path.dirname(table),'ft-spots.json')));
for(const r of s.nearbyRooms){const index=spots.findIndex(p=>p.n+' room proof'===r.name);
 const a=src.get(index),d=JSON.parse(await fs.readFile(path.join(directory,r.file)));if(!a||a.key!==r.key||a.key!==d.key||!d.optics)throw Error('Missing region or identity '+r.name);
 if(!validLocalField(a,a.owners.length))throw Error('Invalid data '+index);
 const old=d.optics.owners,ids=new Map(old.map((r,i)=>[JSON.stringify(r),i]));const link=a.owners.map(row=>{const k=JSON.stringify(row);if(!ids.has(k)){ids.set(k,old.length);old.push(row);}return ids.get(k);});
 const re=r=>[link[r[0]],...r.slice(1)];d.optics.localFaces={...(process.argv.includes('--live-selection')?{liveSelection:true}:{}),plates:a.plates.map(re),slopes:a.slopes.map(re)};
 const bytes=JSON.stringify(d),name='walk-room-proof.'+createHash('sha256').update(bytes).digest('hex').slice(0,16)+'.json';await fs.writeFile(path.join(directory,name),bytes);r.file=name;}
await fs.writeFile(out,JSON.stringify(s));console.log(s.nearbyRooms.length,'same-build regions linked to local wall faces');
