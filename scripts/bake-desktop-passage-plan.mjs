import fs from 'node:fs';import {passagePlan} from '../src/plan/desktop-passage-plan.js';
// Derive the desktop geometry and collision refit from the authoritative planning model.
// Compact runtime layouts omit several source flags and cannot reconstruct the same adjacency.
const p=passagePlan(JSON.parse(fs.readFileSync(new URL('../output/leo-interior-v02/layout.json',import.meta.url))));
const plan={rooms:p.rooms.map(({id,d,b,cut,shiftZ})=>({id,d,b,cut:cut.map(n=>Math.round(n*1000)/1000),...(shiftZ?{shiftZ}: {})})),pairs:p.pairs,lines:p.lines};
for(const x of plan.pairs)if(x.after<5.579)throw Error('Insufficient finished corridor allowance at '+x.a+' / '+x.b);
for(const r of plan.rooms)if(Math.min(r.b[1]-r.b[0]-r.cut[0]-r.cut[1],r.b[3]-r.b[2]-r.cut[2]-r.cut[3])<3.99)throw Error('Lost room interior '+r.id);
fs.writeFileSync(new URL('../src/plan/desktop-passage-data.json',import.meta.url),JSON.stringify(plan)+'\n');console.log(plan.rooms.length,plan.pairs.length,plan.lines.length);
