import fs from 'node:fs';import register from '../src/plan/ship-finish-register.json' with {type:'json'};
// The desktop walk sends a room summary and omits survey corners. Ship just the
// two measured mounting planes needed by the finish renderer in millimetres.
const l=JSON.parse(fs.readFileSync('output/leo-interior-v02/layout.json')),ids=['white','liner','flight','observatory'],out=[];
for(const w of l.windows){const look=w.cabinId?'white':register.rooms[w.roomId]||register.decks[w.deck],corners=w.roomWallOpening?.corners,o=w.corners?.[0];if(!corners||!o||w.deck===2||look==='preserve')continue;
 out.push([w.deck,ids.indexOf(look),w.cabinId?1:0,...[w.width,w.height,...corners.flat(),...o].map(v=>Math.round(v*1000))]);}
fs.writeFileSync('src/brand/ship-guide-apertures.json',JSON.stringify(out));console.log(out.length+' measured cabin and public casings');
