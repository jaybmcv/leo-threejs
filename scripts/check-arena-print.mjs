import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas} from '@napi-rs/canvas';
import {BoxGeometry,BufferGeometry,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial,ShaderLib} from 'three';
import {findRestSpots} from '../src/walk/rest.js';
import {installWalkCanvas} from '../src/walk/canvas.js';
import {tablePrint} from '../src/walk/arena-tables.js';
import {paint} from '../src/album.js';
import {keyAt} from '../src/walk/light-sources.js';
import {ARENA,changeFor,changePoint} from '../src/plan/ship-room-relayout.js';
import {fitMudwaterArena,TRUSS,TRUSS_SPOTS} from '../src/mudwater-arena.js';

installWalkCanvas(createCanvas);
const [deck,board]=[20.306,20.75].map(y=>keyAt(-111,y,-32.5));
assert.equal(deck.id,'arena');
assert.equal(board.id,'board');
assert.deepEqual(deck.ray,board.ray);
assert.equal(keyAt(-111,20.79,-37),board);
assert.notEqual(keyAt(-115,20.3,-21.75),deck);
assert.notEqual(keyAt(-115,20.3,22),deck);
const c=[8,3.04,0],a=[7.86,2.88,-3.9],b=[8.14,3.2,3.9];
for(const name of ['Lighting_truss','Truss_drop_rod','Truss_spot_light']){
 const op=changeFor(ARENA,name,c,a,b);
 assert.equal(op,'turn');
 assert.deepEqual(changePoint(c,op),[4,3.04,0]);
}
assert.equal(changeFor(ARENA,'Lighting_truss',c,a,b,true),changeFor(ARENA,'',c,a,b,true));
for(const {z} of TRUSS_SPOTS){
 const [x,,v]=changePoint([TRUSS.x,TRUSS.y,z],'turn');
 assert(Math.abs(x-4)<TRUSS.half&&v===0);
}

// The mixed colour batch may hold the screen and gallery art. Exercise
// both that case and unbatched stock without mutating a gallery material.
function material(name){const m=new MeshStandardMaterial();m.name=name;return m;}
const [front,mixed,roof,floor,stage,glow]=['Arena_screen','V2_band_colour_kind_12',
 'Walk_finish_10|0|0|0_guide','Walk_finish_8|0|0|0_guide','Walk_finish_7|1|0|0','Arena_truss_wash'].map(material);
const art=['Arena_card_art_2_polished','Arena_screen_art_1','Mudwater_art_mudwater-pack.jpg',
 'Mudwater_hologram_art','Arena_hologram_beam_0','Arena_score_teal_polished','body','clothes'].map(material);
const base=art.map(m=>m.onBeforeCompile);
const work=tablePrint({kinds:[{material:mixed,materials:[front,...art]}]});
const native=glow.onBeforeCompile;
const fan=new BufferGeometry();
fan.setAttribute('position',new Float32BufferAttribute([
 0,0,0, 1,0,0, 0,0,1, -1,0,0, 0,1,1, 1,0,-1, 1,0,1
],3));
fan.setAttribute('color',new Float32BufferAttribute([
 .3,.09,.03, 0,0,0, 0,0,0, 0,0,0, .03,.009,.003, 0,0,0, 0,0,0
],3));
fan.setIndex([0,1,2,0,2,3,4,5,6]);
const before=fan.attributes.color.array.slice(),prior=fan.attributes.position.array.slice();
for(const m of [front,mixed,roof,floor,stage,...art])work.collect(m);
work.collect(glow,fan);
work.pack();
for(const [i,m] of art.entries())assert.equal(m.onBeforeCompile,base[i]);
// Pool dye belongs to the base of the lens. Leave the tapered beam
// alone, with its hook unchanged so it keeps the ordinary box test.
assert.equal(glow.onBeforeCompile,native);
assert.deepEqual(fan.attributes.position.array,prior);
const next=fan.attributes.color.array;
assert.deepEqual(next.slice(12),before.slice(12));
for(let j=0;j<12;j++)assert(Math.abs(next[j]-[.112,.0336,.0112][j%3])<.00001);
let sheet;
for(const m of [front,mixed,roof,floor,stage]){
 const shader={...ShaderLib.standard,uniforms:{}};
 m.onBeforeCompile(shader);
 assert(m.onBeforeCompile.keepsPositions&&m.onBeforeCompile.keepsGeometry);
 assert(!shader.vertexShader.includes('gl_InstanceID'));
 assert(shader.fragmentShader.includes('tableLocal'));
 // Both stepped landings and the lower floor take the same seat casts.
 assert.equal(shader.fragmentShader.includes('bankCast('),m===floor||m===stage);
 if(m===roof)continue;
 const canvas=shader.uniforms.tablePrintPage.value.image;
 if(!sheet)sheet=canvas;
 assert.equal(canvas,sheet);
}
const rgb=(x,y)=>'#'+Buffer.from(sheet.getContext('2d').getImageData(x,y,1,1).data.slice(0,3)).toString('hex').toUpperCase();
// Verify the treads against real sitting positions on a native bench.
// The orientation changes when the board turns to face the entry.
const bank=new Group(),tiers=[],plinths=[],backs=[];
function box(name,size,centre){
 const o=new Mesh(new BoxGeometry(...size));
 o.name=name;o.position.set(...centre);
 if(name==='Bench_cushion')bank.add(o);
 if(name==='Bleacher_tier')tiers.push([size,centre]);
 if(name==='Bench_frame')plinths.push([size,centre]);
 if(name==='Bench_back')backs.push([size,centre]);
 return o;
}
fitMudwaterArena({box,fit:new Group(),shell:new Group(),text(){},
 mat:name=>({name}),add:(name,g)=>new Mesh(g)});
assert.equal(tiers.length,4);
for(const [size,centre] of tiers){
 const upper=size[1]>.35;
 assert.deepEqual(size,upper?[14,.7,4.1]:[14,.35,1.35]);
 assert.deepEqual(centre.map(Math.abs),[8,size[1]/2,upper?14.85:12.125]);
}
assert.equal(plinths.length,6);assert.equal(backs.length,6);
for(const [i,[size,centre]] of plinths.entries()){
 const {position,geometry}=bank.children[i],g=geometry.parameters;
 assert.deepEqual([g.width,g.height,g.depth],[12,.1,.5]);
 assert.deepEqual(size,[12,.36,.42]);
 assert.equal(centre[2],position.z);
 assert(Math.abs(centre[1]+.23-position.y)<.0001);
 const [dims,back]=backs[i];
 assert.deepEqual(dims,[12,.5,.08]);
 assert(Math.abs(Math.abs(back[2])-Math.abs(position.z)-.27)<.0001);
 assert(Math.abs(back[1]-.30-position.y)<.0001);
}
const sit=findRestSpots(bank);
assert.equal(sit.length,108);
for(const [i,spot] of sit.entries()){
 const [x,y,z]=changePoint(spot.point.toArray(),'turn');
 const row=Math.round((Math.abs(x-4)-10.8)/1.35);
 assert(Math.abs(y-.46-.35*row)<.0001);
 assert.equal(Math.floor(9-z/.65),i%18);
}
// The eighteen seats in a row plus three aisle letters have separate
// stencil plates, clear of the podium glass above and floor below.
const ticketStrip=sheet.getContext('2d'),cells=new Set();
for(let i=0;i<21;i++){
 const data=ticketStrip.getImageData(14+64*i,392,52,28).data;
 const mark=Buffer.from(data).toString('base64');
 assert(!cells.has(mark),'duplicated row or place at '+i);
 cells.add(mark);
 assert(data.some((b,j)=>j%4===0&&b>120),'empty plate '+i);
 assert.equal(rgb(8+i*64,408),paint.bog);
}
const source=readFileSync(new URL('../src/mudwater-arena.js',import.meta.url),'utf8');
const media=source.match(/const HOLOGRAMS=(\[.*?\]);/)[1];
const poses=JSON.parse(media.replace(/0x[0-9a-f]+/gi,'0').replace(/([,\[-])\./g,(_,sep)=>sep+'0.'));
for(const end of [1,-1]){
 const cells=new Set(poses.map(([x,z])=>3*(1-end*x)+1+end*z));
 assert.equal(cells.size,5);
 for(let j=0;j<9;j++){
  const u=(end<0?1024:0)+71+88*(j%3),v=64+87*Math.floor(j/3);
  assert.equal(rgb(u+38,v+39),cells.has(j)?paint.ink:paint.baize,'sector '+end+'/'+j);
 }
}
console.log('Arena: one shared page, two ends, ten matching positions, four aligned lamps and 108 spectator seats. Protected finishes are unchanged.');
