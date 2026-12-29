import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {MeshBasicMaterial,ShaderLib} from 'three';
import {paint} from '../src/album.js';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {readFileSync} from 'node:fs';
import {keyAt} from '../src/walk/light-sources.js';
import {auditorium,aisleEnds,houseSky,seatingPrint,houseCloth,marquees} from '../src/walk/theatre-print.js';

// The public geometry replay imports a browser. Check the actual dimensions
// at its boundary and run the print against an independent seat plan.
const SEATING={width:.7,pitch:1.5,front:14.5,rows:14,blocks:[[-4.9,14],[6.7,10],[-13.7,10]]};
const source=readFileSync(new URL('../src/walk/theatre.public.js',import.meta.url),'utf8');
assert(source.includes('export const SEATING={width:.7,pitch:1.5,front:14.5,rows:14,blocks:[[-4.9,14],[6.7,10],[-13.7,10]]}'));
assert(source.includes('seatingPrint(cloth,SEATING,BACKREST,frame)'));
installWalkCanvas(createCanvas);
const key=keyAt(-113,20.3,33);
assert.equal(key.id,'theater');
assert.equal(keyAt(-133.5,20.3,24.1),key);
assert.notEqual(keyAt(-133.5,20.3,20),key);
assert.notEqual(keyAt(-113,24.3,33),key);

const back=new MeshBasicMaterial();
seatingPrint(back,SEATING,{at:[-.25,.81]});
assert(back.onBeforeCompile.keepsPositions&&back.onBeforeCompile.keepsGeometry);
const s={...ShaderLib.basic,uniforms:{}};
back.onBeforeCompile(s);
assert(!s.vertexShader.includes('gl_InstanceID'));
assert(s.vertexShader.includes('instanceMatrix[3]'));
assert(s.fragmentShader.includes('textureGrad('));
const pack=back.map.image.getContext('2d');
const rows=new Set();
let count=0;
for(let r=0;r<SEATING.rows;r++)for(const [z,n] of SEATING.blocks){
 for(let i=0;i<n;i++){
  const center=z+(i+.5)*SEATING.width;
  const number=center>6.7?24+Math.floor((center-6.7)/.7):center>-4.9?10+Math.floor((center+4.9)/.7):Math.floor((center+13.7)/.7);
  const sig=Buffer.from(pack.getImageData(number*45,608+r*29,45,29).data).toString('base64');
  rows.add(sig);count++;
 }
}
assert.equal(count,476);
assert.equal(rows.size,count,'every back gets a distinct address');

function rgb(g,x,z){
 return '#'+Buffer.from(g.getImageData(Math.floor((x/51.68+.5)*g.canvas.width),Math.floor((.5-z/33.68)*g.canvas.height),1,1).data.slice(0,3)).toString('hex').toUpperCase();
}
assert(source.includes('aisleEnds(floor.material,SEATING)'));
const ends=new MeshBasicMaterial(),stock={...ShaderLib.basic};
aisleEnds(ends,SEATING);
ends.onBeforeCompile(stock);
assert(ends.onBeforeCompile.keepsPositions&&ends.onBeforeCompile.keepsGeometry);
assert(stock.fragmentShader.includes('min(back,arm)'));
for(const [z] of SEATING.blocks)assert(stock.fragmentShader.includes(z.toFixed(4)));
const floor=createCanvas(1792,1168).getContext('2d'),roof=createCanvas(2048,1340).getContext('2d');
auditorium(floor,1792,1168,SEATING);
houseSky(roof,2048,1340);
// Leaving the stalls, the gold chevron has to lead towards the inner
// opening at x=-23.4. The opposite transform points into the seats.
assert.equal(rgb(floor,-17.03,-6.28),'#EFBC65');
assert.equal(rgb(floor,-15.89,-6.28),'#704C86');
const [dx,dz]=key.ray;
for(const x of [-10.1,-1.5,7.1,15.7])for(const z of [-5.8,5.8]){
 assert.equal(rgb(roof,x-3.285*dx,z-3.285*dz),'#FFF3C7');
 assert.equal(rgb(floor,x,z),'#AE78A0');
}
for(let r=0;r<14;r++){
 const x=SEATING.front-r*SEATING.pitch;
 assert.equal(rgb(floor,x-.78,-5.21),paint.stalls,'cast at row '+r);
 assert.equal(rgb(floor,x,-4.55),'#1A1230','ink at the pedestal');
}
assert.equal(rgb(floor,-18,-11.61),paint.stalls);
assert.equal(rgb(floor,-18,-11.11),'#1A1230');
const wall=createCanvas(1536,872).getContext('2d');
houseCloth(wall,1536,872);
assert.notDeepEqual(wall.getImageData(95,181,55,28).data,wall.getImageData(95,617,55,28).data);
const face=createCanvas(1024,488).getContext('2d');
marquees(face);
assert.notDeepEqual(face.getImageData(852,110,20,20).data,face.getImageData(852,354,20,20).data);
console.log('Theater: 476 individual plates, 8 matching pools, 14 aisle-end casts, counter, exit and two marquee faces.');
