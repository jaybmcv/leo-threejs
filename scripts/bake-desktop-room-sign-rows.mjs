import fs from 'node:fs';
import {phase4Programme} from '../src/v2/phase4-programme.js';
import {communityDisplayParts} from '../src/v2/community-displays.js';
const L=JSON.parse(fs.readFileSync('output/leo-interior-v02/layout.json')),by=new Map(L.rooms.map(r=>[r.id,r]));
const P=[...phase4Programme(L).parts,...communityDisplayParts(L)],sheets={};
for(const [d,rows] of Object.entries(Object.groupBy(P.filter(p=>p.text&&!p.boatSign),p=>p.deck)))for(let n=0;n<rows.length;n+=32){const slice=rows.slice(n,n+32);const cells=slice.map((p,i)=>{const room=by.get(p.room);if(!room||p.part!=='sign'||!p.text.toLowerCase().includes(room.name.toLowerCase()))return null;return {row:i,room:room.id,title:p.text,aspect:+(p.size[0]/p.size[1]).toFixed(3)};}).filter(Boolean);if(cells.length)sheets[d+'_'+n]={rows:slice.length,cells};}
fs.writeFileSync('src/plan/desktop-room-sign-rows.json',JSON.stringify(sheets)+'\n');console.log(Object.values(sheets).reduce((n,v)=>n+v.cells.length,0),'verified source transom texts');
