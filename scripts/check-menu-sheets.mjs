import assert from 'node:assert/strict';
import * as T from 'three';
import {MENU_DECKS,MENU_ROW,menuAtlas,packMenus,sheetUv,shareMenuSheets} from '../src/v2/menu-sheets.js';
import {WINTER_PLAZA_SUFFIX} from '../src/v2/winter-rink-layout.js';

// The deck menus' sheets (src/v2/menu-sheets.js): which atlases join, how they are packed, the copies made on the GPU,
// each sign's uv, the sheet's material and names, the winter copies apart, and the same sheets in any order.

// Packing: tallest first into columns 4096 high, four columns a sheet, every atlas at a whole row; a sheet of one is left out.
{
 const sheets=packMenus([512,512,1664,896,3328,128,512]);
 assert.equal(sheets.length,1);const [s]=sheets;
 assert.equal(s.cells.length,7);assert(s.cells.every(c=>c.y%MENU_ROW===0&&c.x%1024===0));
 assert.deepEqual(s.cells.find(c=>c.i===4),{i:4,y:0,x:0},'the tallest at the first column\'s bottom');
 assert.equal(s.W,2048,'two columns: 7,552 rows in all');
 const heights=[512,512,1664,896,3328,128,512];
 for(const x of [...new Set(s.cells.map(c=>c.x))]){const col=s.cells.filter(c=>c.x===x).sort((a,b)=>a.y-b.y);let top=0;for(const c of col){assert.equal(c.y,top);top+=heights[c.i];}assert(top<=4096);}
 assert.equal(s.H,Math.max(...s.tops));
 assert.deepEqual(packMenus([4096]),[],'one atlas: no sheet');
 assert.deepEqual(packMenus([4096,4096,4096,4096,4096]).map(s=>s.cells.length),[4],'a fifth full column starts a sheet of one, left out');
 assert.deepEqual(packMenus([8192,512]),[],'an atlas taller than the sheet stays out');
 console.log('PASS menu sheets: packing by whole rows, tallest first, sheets of one left out');
}

// A fake renderer: the copies it was asked for (and whether they made the mip levels), and the textures it made room for.
function fakeRenderer(){
 const copies=[],made=[];
 return {copies,made,initTexture(t){made.push({t,dataReady:t.source.dataReady,version:t.version});},copyTextureToTexture(src,dst,region,at){copies.push({image:src.image,dst,region,x:at.x,y:at.y,mips:dst.mipmapsAutoUpdate,fresh:src.version===0});}};
}
const image=(h,name,ok=true)=>({width:1024,height:h,naturalWidth:ok?1024:0,complete:ok,name,decode:async()=>{}});
const drawn=[];
const canvas=(w,h)=>({width:w,height:h,getContext:()=>({drawImage:(...a)=>drawn.push({w,h,a})})});
function menu(deck,first,h,{suffix='',map=null,ok=true}={}){
 const t=map||new T.Texture(image(h,deck+'_'+first,ok));t.colorSpace=T.SRGBColorSpace;
 const m=new T.MeshStandardMaterial({name:'P4_menu_deck_'+deck+'_'+first+suffix,map:t,roughness:.7});
 const g=new T.BoxGeometry(1,.25,.05),o=new T.Mesh(g,m);o.name='Walk_merged_'+m.name;return o;
}
function ship(order=x=>x){
 const bands=[0,1,2].map(i=>{const b=new T.Group();b.name='Walk_band_'+(14+i);return b;});
 const meshes=order([menu(16,0,1664),menu(17,0,896),menu(18,0,512),menu(19,0,512),menu(6,0,3328),menu(3,0,3968)]);
 meshes.forEach((o,i)=>bands[i%3].add(o));return {bands,meshes};
}

// Which atlases join: a busy deck's 1024 px wide atlas of whole rows, clamped, flipped, opaque, no other pictures.
{
 const o=menu(16,0,512);assert(menuAtlas(o));
 assert.equal(menuAtlas(menu(3,0,512)),null,'a lower deck stays (MENU_DECKS)');assert(!MENU_DECKS.has(3));
 const odd=menu(16,0,500);assert.equal(menuAtlas(odd),null,'not whole rows');
 const wide=menu(16,0,512);wide.material.map.image={...image(512),width:2048};assert.equal(menuAtlas(wide),null);
 const tiled=menu(16,0,512);tiled.material.map.wrapS=T.RepeatWrapping;assert.equal(menuAtlas(tiled),null);
 const moved=menu(16,0,512);moved.material.map.offset.set(.1,0);assert.equal(menuAtlas(moved),null);
 const clear=menu(16,0,512);clear.material.transparent=true;assert.equal(menuAtlas(clear),null);
 const rough=menu(16,0,512);rough.material.roughnessMap=new T.Texture();assert.equal(menuAtlas(rough),null);
 const plain=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({name:'Deck_wall',map:new T.Texture(image(512))}));assert.equal(menuAtlas(plain),null);
 console.log('PASS menu sheets: only the busy decks\' plain menu atlases join');
}

// The sheet: the atlases copied on the GPU into fresh storage at their places, the column tops filled with each column's top
// atlas's top row, the mip levels made by the last copy; each sign's uv reads its place; one material, its first atlas's.
{
 const {bands,meshes}=ship(),r=fakeRenderer(),before=new Map(meshes.map(o=>[o,o.geometry.attributes.uv.array.slice()]));
 const lower=meshes.find(o=>o.material.name==='P4_menu_deck_3_0'),own=new Map(meshes.map(o=>[o,o.material]));
 drawn.length=0;const out=await shareMenuSheets(bands,r,{canvas});
 assert.equal(out.sheets,1);assert.equal(out.atlases,5);assert.equal(out.signs,5);assert.equal(out.released,5);
 const sheet=r.made[0].t;assert.equal(r.made.length,1);assert.equal(r.made[0].dataReady,false,'storage only');assert(r.made[0].version>0,'allocated');
 assert(sheet.isDataTexture);assert.equal(sheet.flipY,true);assert.equal(sheet.colorSpace,T.SRGBColorSpace);assert.equal(sheet.generateMipmaps,true);assert.equal(sheet.minFilter,T.LinearMipmapLinearFilter);
 assert.equal(sheet.image.width,2048);assert.equal(sheet.image.height,3328+512,'3328 and 512 in the first column; 1664, 896 and 512 in the second');
 // copies: five atlases, then the column's top
 assert.equal(r.copies.length,6);assert(r.copies.every(c=>c.dst===sheet&&c.region===null&&c.fresh),'from fresh textures: three uploads their images, never copies a drawn one');
 assert.deepEqual(r.copies.map(c=>c.mips),[false,false,false,false,false,true],'the last copy makes the mip levels');
 assert.equal(sheet.mipmapsAutoUpdate,false,'back as when its storage was made (three keys the texture by it: a changed key would start it again, empty)');
 const place=Object.fromEntries(r.copies.slice(0,5).map(c=>[c.image.name,[c.x,c.y]]));
 assert.deepEqual(place['6_0'],[0,0]);
 assert.equal(lower.material,own.get(lower),'the lower deck keeps its own');
 const joined=meshes.filter(o=>o!==lower);
 const M=joined[0].material;assert(joined.every(o=>o.material===M),'one material');
 assert.equal(M.map,sheet);assert.match(M.name,/^P4_menu_deck_sheet_0$/);assert.equal(M.roughness,.7);
 assert(!joined.some(o=>own.get(o).id===M.id),'a material id of its own');
 assert.equal(Object.getPrototypeOf(M),T.MeshStandardMaterial.prototype);
 // uv: each sign reads its own place
 for(const o of joined){const c=r.copies.find(c=>c.image===own.get(o).map.image),src=before.get(o),uv=o.geometry.attributes.uv.array,h=own.get(o).map.image.height;
  for(let i=0;i<uv.length;i+=2){const [u,v]=sheetUv(src[i],src[i+1],{x:c.x,y:c.y,w:1024,h},sheet.image.width,sheet.image.height);assert(Math.abs(uv[i]-u)<1e-6&&Math.abs(uv[i+1]-v)<1e-6);}}
 console.log('PASS menu sheets: GPU copies at whole rows, column tops filled, one material, each sign\'s own place');
}

// Widths: more than one column. Column tops: the fill reads the column's top atlas's top row.
{
 const bands=[new T.Group()];const sizes=[3968,3328,2816,1664,896,512,512];
 sizes.forEach((h,i)=>bands[0].add(menu(6+i,0,h)));
 const r=fakeRenderer();drawn.length=0;const out=await shareMenuSheets(bands,r,{canvas});
 assert.equal(out.sheets,1);const sheet=r.made[0].t;assert.equal(sheet.image.width%1024,0);assert(sheet.image.width>1024);
 const atlases=r.copies.filter(c=>c.image.name),fills=r.copies.filter(c=>!c.image.name);
 assert.equal(atlases.length,7);
 for(const f of fills){const col=atlases.filter(c=>c.x===f.x),top=col.reduce((a,c)=>c.y>a.y?c:a);assert.equal(f.y,top.y+top.image.height,'the fill sits on the column\'s top atlas');
  const d=drawn.find(d=>d.h===f.image.height);assert(d);assert.equal(d.a[0],top.image);assert.deepEqual(d.a.slice(1),[0,0,1024,1,0,0,1024,f.image.height],'its top row drawn up to the sheet\'s top');}
 assert(atlases.every(c=>c.y+c.image.height<=sheet.image.height));
 console.log('PASS menu sheets: several columns, each column\'s top filled from its top atlas');
}

// The winter copies form a sheet of their own, their suffix kept at the end; one picture shared by both keeps its GPU copy
// until both moved; a picture that does not load stays out; a geometry drawn with two pictures keeps its own.
{
 const bands=[new T.Group()];const a=menu(16,0,512),b=menu(17,0,512),wa=menu(16,0,512,{suffix:WINTER_PLAZA_SUFFIX,map:a.material.map}),wb=menu(17,0,512,{suffix:WINTER_PLAZA_SUFFIX,map:b.material.map});
 const broken=menu(18,0,512,{ok:false}),late=menu(19,0,512);bands[0].add(a,b,wa,wb,broken,late);
 const shared=menu(15,0,512);shared.geometry=late.geometry;bands[0].add(shared);
 let disposed=0;for(const o of [a,b])o.material.map.addEventListener('dispose',()=>disposed++);
 const r=fakeRenderer(),out=await shareMenuSheets(bands,r,{canvas});
 assert.equal(out.sheets,2);const names=out.made.map(s=>s.name).sort();
 assert.deepEqual(names,['P4_menu_deck_sheet_0','P4_menu_deck_sheet_1'+WINTER_PLAZA_SUFFIX].sort());
 assert(wa.material.name.endsWith(WINTER_PLAZA_SUFFIX)&&wa.material===wb.material&&a.material===b.material&&a.material!==wa.material);
 assert.equal(disposed,2,'each picture released once both its signs moved');
 assert.match(broken.material.name,/^P4_menu_deck_18_0$/,'a picture that did not load keeps its own');
 assert.match(late.material.name,/^P4_menu_deck_19_0$/,'a geometry drawn with two pictures keeps its own');
 assert.match(shared.material.name,/^P4_menu_deck_15_0$/);
 console.log('PASS menu sheets: winter sheets apart with their suffix, pictures released once unused, unloaded and shared-geometry atlases left');
}

// A GPU whose largest texture is 2048 px: the sheet stays within it, taller atlases keep their own.
{
 const {bands,meshes}=ship(),r=fakeRenderer();await shareMenuSheets(bands,r,{size:2048,canvas});
 for(const m of r.made)assert(m.t.image.width<=2048&&m.t.image.height<=2048);
 assert.match(meshes.find(o=>/P4_menu_deck_6_0$/.test(o.material.name)||o.material.map?.image?.height===3328).material.name,/^P4_menu_deck_6_0$/,'the 3328 px atlas keeps its own');
 console.log('PASS menu sheets: within a smaller GPU limit');
}

// Pooled sources (the prepared merges index vertex pools other meshes share): each sign gets a geometry of its own with
// only its vertices, and the pool (another mesh's too) stays as it was; a source with arrays of its own keeps them untouched.
{
 const boxes=[0,1,2].map(()=>new T.BoxGeometry(1,.25,.05)),pool={};
 for(const k of ['position','normal','uv']){const n=boxes[0].attributes[k].itemSize,arr=new Float32Array(boxes.reduce((a,b)=>a+b.attributes[k].array.length,0));let o=0;for(const b of boxes){arr.set(b.attributes[k].array,o);o+=b.attributes[k].array.length;}pool[k]=new T.BufferAttribute(arr,n);}
 const view=i=>{const g=new T.BufferGeometry();for(const k in pool)g.setAttribute(k,pool[k]);g.setIndex(Array.from(boxes[i].index.array,v=>v+i*24));g.userData={preparedRanges:[{userData:{room:'r'+i}}]};return g;};
 const a=menu(16,0,512),b=menu(17,0,512),c=new T.Mesh(view(2),new T.MeshStandardMaterial({name:'Deck_wall'}));a.geometry=view(0);b.geometry=view(1);
 const poolBefore=pool.uv.array.slice(),ga=a.geometry,bands=[new T.Group()];bands[0].add(a,b,c);
 const r=fakeRenderer();await shareMenuSheets(bands,r,{canvas});
 assert.deepEqual(pool.uv.array,poolBefore,'the pool is untouched');assert.equal(c.geometry.attributes.uv,pool.uv);
 assert.notEqual(a.geometry,ga);assert.equal(a.geometry.attributes.position.count,24,'only its own vertices');assert.equal(a.geometry.userData,ga.userData,'its prepared ranges kept');
 const S=r.made[0].t,ca=r.copies.find(x=>x.image.name==='16_0');
 const uv=a.geometry.attributes.uv.array,src=boxes[0].attributes.uv.array;
 // (the copy holds its vertices in the order its index first uses them: compared as sorted pairs)
 const pairs=a=>{const p=[];for(let i=0;i<a.length;i+=2)p.push(a[i].toFixed(5)+','+a[i+1].toFixed(5));return p.sort();};
 const want=[];for(let i=0;i<src.length;i+=2)want.push(...sheetUv(src[i],src[i+1],{x:ca.x,y:ca.y,w:1024,h:512},S.image.width,S.image.height));
 assert.deepEqual(pairs(uv),pairs(want),'each vertex reads its own place');
 const own=menu(18,0,512),ownUv=own.geometry.attributes.uv,ownPosition=own.geometry.attributes.position,ownBefore=ownUv.array.slice(),mate=menu(19,0,512),b2=[new T.Group()];b2[0].add(own,mate);
 await shareMenuSheets(b2,fakeRenderer(),{canvas});assert.deepEqual(ownUv.array,ownBefore,'the source keeps its own uv: the sign reads a copy');assert.notEqual(own.geometry.attributes.uv,ownUv);
 assert.equal(own.geometry.attributes.position,ownPosition,'its other arrays shared');
 console.log('PASS menu sheets: pooled sources get their own vertices, pools and own arrays untouched');
}

// The same sheets whatever order the bands list the menus in (the walk, the owner bake and its carry must agree).
{
 const run=async order=>{const {bands}=ship(order),r=fakeRenderer();await shareMenuSheets(bands,r,{canvas});return r.copies.map(c=>[c.image.name||'fill',c.x,c.y]).sort().join(';')+'|'+r.made.map(m=>m.t.image.width+'x'+m.t.image.height).join();};
 const a=await run(x=>x),b=await run(x=>[...x].reverse()),c=await run(x=>[x[3],x[0],x[5],x[1],x[4],x[2]]);
 assert.equal(a,b);assert.equal(a,c);
 console.log('PASS menu sheets: the same sheets in any order');
}
