// The walk's three desktop draw-hiding switches are opt-in. Each default-on (2026-12-08 to 2026-12-12) lowered the
// draw calls and triangles and made every frame slower: the arrival hall went from 3.6 ms a frame to 41 ms on a
// GeForce RTX 3080, because finding what to hide each frame cost more than drawing it. Turning one on by default
// again means measuring the frame first: node scripts/check-walk-frame-time.mjs, before and after, then change this.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const page=fs.readFileSync(new URL('../src/walk/main.public.js',import.meta.url),'utf8');
for(const name of ['desktopdraws','finishpackets','roomdraws']){
 const reads=[...page.matchAll(new RegExp(`phoneTest\\.get\\('${name}'\\)\\s*([!=]==)\\s*'([^']*)'`,'g'))];
 assert.equal(reads.length,1,`?${name} is read once, into one constant`);
 assert.deepEqual(reads[0].slice(1),['===','1'],`?${name} is off unless the address asks for it (measure with check-walk-frame-time before changing this)`);
}
// The desktop startup merge takes every merge it is offered: no byte budget (scripts/check-desktop-shared-bands.mjs
// merges one that the old budget dropped).
const bands=fs.readFileSync(new URL('../src/v2/phone-bands.js',import.meta.url),'utf8');
assert(!/1024\s*\*\s*1024/.test(bands),'phone-bands.js has no megabyte budget');
console.log('Walk draw defaults: the three draw-hiding switches are opt-in, and the desktop merge has no byte budget');
