import {markPublicFloor} from '../src/walk/ship-public-surfaces.js';
import {writeFinishIds} from './ship-zone-ids.mjs';
import fs from 'node:fs';import {createCanvas} from '@napi-rs/canvas';
const layout=JSON.parse(fs.readFileSync('output/leo-interior-v02/layout.json')),reg=JSON.parse(fs.readFileSync('src/plan/ship-finish-register.json'));
const code={preserve:0,white:1,liner:2,flight:3,observatory:4},W=768,H=320,cols=4,atlas=createCanvas(W*cols,H*6),dest=atlas.getContext('2d'),rooms=new Map([...layout.fixedRooms,...layout.rooms].map(r=>[r.id,r]));
const rgb=(v,g=0,b=0)=>'rgb('+v*50+','+g+','+b+')';
for(let d=0;d<=20;d++){const c=createCanvas(W,H),g=c.getContext('2d');const originX=288,originZ=120,scale=W/(2*originX);g.setTransform(scale,0,0,scale,originX*scale,originZ*scale);
 const defaultLook=d===2?0:code[reg.decks[d]];g.fillStyle=rgb(defaultLook);g.fillRect(-288,-120,576,240);
 // Wide public streets carry the primary accent, with two continuous borders at the edge.
 if(d!==2){g.fillStyle=rgb(defaultLook,160);g.fillRect(-200,-1.45,400,2.9)}
 function shape(poly){g.beginPath();poly.forEach(([x,z],i)=>i?g.lineTo(x,z):g.moveTo(x,z));g.closePath()}
 for(const r of rooms.values()){if(r.deck!==d||!r.polygon?.length)continue;let key=reg.rooms[r.id]??reg.decks[d],v=d===2&&key==='liner'?0:code[key];g.save();shape(r.polygon);g.clip();g.fillStyle=rgb(v);g.fillRect(-288,-120,576,240);
 if(v&&r.door&&r.width>=7&&r.depth>=4){const axis=Math.abs(r.door.outward?.[0]??0)>.5,x=r.door.center[0],z=r.door.center[2],span=Math.min(4.6,Math.max(1.5,Math.min(r.width,r.depth)*.16));g.fillStyle=rgb(v,160);if(axis)g.fillRect(-288,z-span/2,576,span);else g.fillRect(x-span/2,-120,span,240)}
 if(v)for(const b of r.fittingReservations||[]){if(!b.center||b.width<=0||b.depth<=0)continue;const [x,y,z]=b.center;g.fillStyle=rgb(v,160);g.fillRect(x-b.width/2-.25,z-b.depth/2-.25,b.width+.5,b.depth+.5);}
 g.restore()}
 // Full cabin footprints keep the residential envelopes white even where the surrounding terrace is timber.
 for(const r of layout.cabins){if(r.deck!==d)continue;g.fillStyle=rgb(1);shape(r.polygon);g.fill()}
 if(d===6||(d>=17&&d<=19))markPublicFloor(c,g,layout,createCanvas,d);
 const image=g.getImageData(0,0,W,H);writeFinishIds(image,d,rooms.values(),layout.cabins,reg);g.putImageData(image,0,0);
 dest.drawImage(c,(d%cols)*W,Math.floor(d/cols)*H);}
fs.writeFileSync('src/brand/ship-guide-zones.png',atlas.toBuffer('image/png'));console.log(rooms.size+' native program spaces, '+layout.cabins.length+' cabin footprints');
