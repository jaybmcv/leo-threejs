import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import * as T from 'three';
import {sharePlaques,shareSignPictures} from '../src/walk/plaque-atlas.js';

// The deck plaques' shared sheet (src/walk/plaque-atlas.js), without a GPU: every plaque shows its own picture's pixels
// from the sheet, a geometry two plaques share moves once, other signs keep their pictures, and a repaint reaches the sheet.
let checks=0;const pass=name=>{checks++;console.log('PASS '+name);};
globalThis.document={createElement:()=>createCanvas(1,1)};
const picture=shade=>{const canvas=createCanvas(256,320),c=canvas.getContext('2d');c.fillStyle=`rgb(${shade},${255-shade},40)`;c.fillRect(0,0,256,320);c.fillStyle='#fff';c.fillRect(shade%200,20+shade%90,30,40);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;};
const plaque=(t,geometry=new T.PlaneGeometry(.42,.525))=>new T.Mesh(geometry,new T.MeshBasicMaterial({name:'Walk_deck_plaque',map:t,toneMapped:false}));
const pixels=(canvas,x,y,w,h)=>Buffer.from(canvas.getContext('2d').getImageData(x,y,w,h).data);
// The sheet's pixels under a plaque's four texture coordinates.
const shown=o=>{const uv=o.geometry.attributes.uv,image=o.material.map.image;let u0=1,v0=1,u1=0,v1=0;for(let i=0;i<4;i++){u0=Math.min(u0,uv.getX(i));u1=Math.max(u1,uv.getX(i));v0=Math.min(v0,uv.getY(i));v1=Math.max(v1,uv.getY(i));}
 return pixels(image,Math.round(u0*image.width),Math.round((1-v1)*image.height),Math.round((u1-u0)*image.width),Math.round((v1-v0)*image.height));};

{const group=new T.Group(),pictures=Array.from({length:10},(_,i)=>picture(i*23)),plaques=pictures.map(t=>plaque(t));
 const again=plaque(pictures[3]),twin=plaque(pictures[7],plaques[7].geometry);plaques.push(again,twin);
 const display=new T.Mesh(new T.PlaneGeometry(.44,.165),new T.MeshBasicMaterial({map:new T.CanvasTexture(createCanvas(256,96))})),before=display.material;
 for(const o of [...plaques,display])group.add(o);
 const own=plaques.map(o=>pixels(o.material.map.image,0,0,256,320));
 assert.deepEqual(sharePlaques(group),{pictures:10,plaques:12,size:[2048,640]});
 const sheet=plaques[0].material;assert(plaques.every(o=>o.material===sheet)&&sheet.map!==pictures[0]&&sheet.name==='Walk_deck_plaque');
 assert.equal(sheet.map.colorSpace,T.SRGBColorSpace);assert.equal(sheet.map.anisotropy,4);pass('every plaque shares one sheet, with its pictures\' colour space and anisotropy');
 assert.equal(display.material,before);pass('a sign that is not a deck plaque keeps its own picture');
 for(const [i,o] of plaques.entries())assert(shown(o).equals(own[i]),'plaque '+i+' shows another picture');pass('each plaque shows its own pixels from the sheet, a geometry two share included');
 const c=pictures[5].image.getContext('2d'),version=sheet.map.version;c.fillStyle='#123456';c.fillRect(0,0,256,320);pictures[5].needsUpdate=true;
 assert(sheet.map.version>version);assert(shown(plaques[5]).equals(pixels(pictures[5].image,0,0,256,320)));pass('a plaque\'s repaint is copied into the sheet');}
{const group=new T.Group(),t=picture(9),a=plaque(t),b=plaque(t);group.add(a,b);
 assert.equal(sharePlaques(group),null);assert.equal(a.material.map,t);pass('one picture alone is left as it is');}
// The other signs' small pictures (shareSignPictures): six 256x96 labels share one sheet of part 1's cells; each sign shows
// its own pixels through a geometry of its own (two signs sharing a plane included); a repaint reaches the sheet; a sign of
// another look, a transparent one, a plaque already on its sheet and a lone picture keep theirs.
{const group=new T.Group(),label=shade=>{const canvas=createCanvas(256,96),c=canvas.getContext('2d');c.fillStyle=`rgb(${shade},40,${255-shade})`;c.fillRect(0,0,256,96);c.fillStyle='#fff';c.fillRect(20+shade%150,10+shade%40,40,30);
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;};
 const sign=(t,geometry=new T.PlaneGeometry(.44,.165),extra={})=>{const o=new T.Mesh(geometry,new T.MeshBasicMaterial({map:t,...extra}));o.name='Walk_sign';return o;};
 const pictures=Array.from({length:6},(_,i)=>label(i*37)),plane=new T.PlaneGeometry(.44,.165),signs=pictures.map((t,i)=>sign(t,i<2?plane:undefined));
 const red=sign(label(200),undefined,{color:0xff0000}),clear=sign(label(90),undefined,{transparent:true,opacity:.5}),plaques=[0,1].map(i=>plaque(picture(i*50)));
 for(const o of [...signs,red,clear,...plaques])group.add(o);sharePlaques(group);const plaqueSheet=plaques[0].material;
 const own=pictures.map(t=>pixels(t.image,0,0,256,96)),position=plane.attributes.position;
 assert.deepEqual(shareSignPictures(group),{sheets:1,pictures:6,signs:6});
 const M=signs[0].material;assert(signs.every(o=>o.material===M)&&M.map.userData.sheet);assert(!pictures.some(t=>t===M.map));
 assert.equal(red.material.map.image.width,256);assert(red.material.map!==M.map&&clear.material.map!==M.map);assert.equal(plaques[0].material,plaqueSheet);
 pass('six labels share one sheet; another look, a transparent sign and the plaque sheet keep theirs');
 assert.notEqual(signs[0].geometry,signs[1].geometry);assert.equal(signs[0].geometry.attributes.position,position);assert.equal(plane.attributes.uv.array[0],0,'the shared plane keeps its own uv');
 for(const [i,o] of signs.entries())assert(shown(o).equals(own[i]),'label '+i+' shows another picture');pass('each label shows its own pixels, two sharing a plane included');
 const c=pictures[4].image.getContext('2d'),version=M.map.version;c.fillStyle='#345678';c.fillRect(0,0,256,96);pictures[4].needsUpdate=true;
 assert(M.map.version>version);assert(shown(signs[4]).equals(pixels(pictures[4].image,0,0,256,96)));pass('a repainted label is copied into its cell');
 const lone=new T.Group(),t=label(5);lone.add(sign(t),sign(t));assert.equal(shareSignPictures(lone),null);pass('one picture alone is left as it is');}
// A picture also drawn by a sign that cannot join (here one with a child) stays apart, its signs all keeping it; more
// pictures than a sheet holds fill more sheets; a repaint still moves the picture's own version.
{const group=new T.Group(),label=shade=>{const canvas=createCanvas(256,96),c=canvas.getContext('2d');c.fillStyle=`rgb(${shade},60,90)`;c.fillRect(0,0,256,96);const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t;};
 const sign=t=>{const o=new T.Mesh(new T.PlaneGeometry(.44,.165),new T.MeshBasicMaterial({map:t}));o.name='Walk_sign';return o;};
 const pictures=Array.from({length:4},(_,i)=>label(i*50)),signs=pictures.map(sign),odd=sign(pictures[0]);odd.add(new T.Object3D());group.add(...signs,odd);
 assert.deepEqual(shareSignPictures(group),{sheets:1,pictures:3,signs:3});assert.equal(signs[0].material.map,pictures[0]);assert.equal(odd.material.map,pictures[0]);
 pass('a picture a sign that cannot join also draws stays with all its signs');
 const v=pictures[1].version;pictures[1].needsUpdate=true;assert.equal(pictures[1].version,v+1);pass('a repaint still moves the own version of the picture');
 // (1020 px pictures take 2048 px cells, four to a 4096 px sheet: six fill two sheets)
 const big=shade=>{const canvas=createCanvas(1020,1020),c=canvas.getContext('2d');c.fillStyle=`rgb(${shade},90,60)`;c.fillRect(0,0,1020,1020);const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t;};
 const many=new T.Group(),lots=Array.from({length:6},(_,i)=>big(i*40));many.add(...lots.map(sign));
 const out=shareSignPictures(many);assert.deepEqual(out,{sheets:2,pictures:6,signs:6});pass('more pictures than a sheet holds fill more sheets');}
console.log(`plaque atlas: ${checks} checks passed`);
