import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {writeFinishIds} from './ship-zone-ids.mjs';
import {roleOf} from '../src/walk/ship-interior-finish.js';

// An oblique boundary between Preserve and Observatory must never paint a
// White Refit, Ocean Liner or Flight Test cell. A cabin takes precedence.
const rgb={preserve:0,white:50,liner:100,flight:150,observatory:200};
const rooms=[{id:'test',deck:17,polygon:[[0,0],[9.7,0],[0,5.8]]}],cabins=[{deck:17,polygon:[[1,1],[3,1],[3,3],[1,3]]}];
const mock={width:768,height:320,data:new Uint8Array(768*320*4).fill(111)};
writeFinishIds(mock,17,rooms,cabins,{decks:{17:'observatory'},rooms:{test:'preserve'}});
for(let y=0;y<320;y++)for(let x=0;x<768;x++){
 const X=(x+.5)*.75-288,Z=(y+.5)*.75-120,i=4*(y*768+x);
 const expected=X>=1&&X<3&&Z>=1&&Z<3?50:X>=0&&Z>=0&&X/9.7+Z/5.8<1?0:200;
 assert.equal(mock.data[i],expected);assert.equal(mock.data[i+1],111);assert.equal(mock.data[i+2],111);
}
for(const [n,v] of [['Stair_top_ceiling',3],['V2_lounge_shoulder_soffit',5],['V2_lounge_shoulder_reveal',4],['V2_lounge_shoulder_glass',0]])assert.equal(roleOf(n),v);
const image=await loadImage('src/brand/ship-guide-zones.png'),ctx=createCanvas(image.width,image.height).getContext('2d');ctx.drawImage(image,0,0);
const p=ctx.getImageData(0,0,image.width,image.height).data;
const valid=new Set(Object.values(rgb));for(let i=0;i<p.length;i+=4)assert(valid.has(p[i]),'Non-categorical pixel at '+i/4);
// Material IDs survive a partial-coverage furniture mark on a room boundary.
ctx.fillStyle='rgb(50,0,245)';ctx.fillRect(0,0,3,3);ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgb(0,160,0)';ctx.fillRect(.4,.1,1.7,1.6);
for(let i=0,data=ctx.getImageData(0,0,3,3).data;i<data.length;i+=4){assert.equal(data[i],50);assert.equal(data[i+2],245);}
const register=JSON.parse(fs.readFileSync('src/plan/ship-finish-register.json'));assert.equal(register.rooms['d16-voyage-forum-bow'],'liner');assert.equal(register.decks[17],'observatory');
console.log('Finish IDs verified at diagonal room boundaries, cabin overrides, furniture edges and throughout the packed atlas.');
