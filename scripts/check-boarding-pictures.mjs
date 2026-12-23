// Three can share pixels across the boarding threshold. It must not
// share UV settings, collapse changed files or make the ship wait for
// the little hall. Exercise the actual ObjectLoader and TextureSource.
import assert from 'node:assert/strict';
import {ObjectLoader} from 'three';
import {boardingPictures} from '../src/v2/boarding-pictures.js';

const a='data:image/jpeg;base64,AA==',b='data:image/webp;base64,AQ==',c='panel.png';
const requests=[];
class Picture extends EventTarget{
 set src(url){
  this.url=url;requests.push(url);
  queueMicrotask(()=>this.dispatchEvent(new Event('load')));
 }
 get src(){return this.url;}
}
const oldDocument=globalThis.document;
try{
 globalThis.document={createElementNS:(ns,tag)=>{assert.equal(tag,'img');return new Picture();}};
 const loader=new ObjectLoader();
 const small=[{uuid:'id',url:a},{uuid:'changed',url:a},{uuid:'ext',url:c}];
 const full=[small[0],{uuid:'changed',url:b},small[2],{uuid:'different-id',url:a}];
 const pass=boardingPictures(),early=await pass.preview(loader,small),complete=await pass.ship(loader,full);
 assert.equal(requests.length,6);
 assert.equal(early.id,complete.id);
 assert.notEqual(early.changed,complete.changed);
 assert.equal(complete.changed.data.src,b);
 assert.notEqual(early.ext,complete.ext);
 assert.notEqual(early.id,complete['different-id']);
 const texture=[{uuid:'map',image:'id',mapping:300,wrap:[1000,1001],offset:[.1,.3]}];
 const x=loader.parseTextures(texture,early).map,y=loader.parseTextures(texture,complete).map;
 assert.notEqual(x,y);assert.equal(x.source,y.source);assert.notEqual(x.offset,y.offset);
 x.offset.set(.8,.8);x.dispose();assert.equal(y.offset.x,.1);assert.equal(y.image.src,a);
 // The second lookup and any late preview at a slow start stay independent.
 assert.notEqual(early.id,(await pass.ship(loader,full)).id);
 const stopped=boardingPictures(),work=stopped.preview(loader,small);stopped.close();
 assert.notEqual((await work).id,(await stopped.ship(loader,full)).id);
 const slow=boardingPictures(),pending=slow.preview(loader,small);
 assert.notEqual((await slow.ship(loader,full)).id,(await pending).id);
 const failed=boardingPictures();
 await assert.rejects(failed.preview({parseImagesAsync:()=>Promise.reject(Error('unavailable'))},small),/unavailable/);
 assert.equal((await failed.ship(loader,full)).id.data.src,a);
 const many=boardingPictures();
 const all=Array.from({length:14},(_,i)=>({uuid:String(i),url:a}));
 const batches=[],wide={parseImagesAsync:entries=>{batches.push(entries.length);return loader.parseImagesAsync(entries);}};
 await many.preview(wide,all);
 await many.ship(wide,all);
 assert.deepEqual(batches,[14,14],'larger packs stay on the regular loader');
 const empty=boardingPictures();assert.deepEqual(await empty.preview(loader,[]),{});
 assert.deepEqual(await empty.ship(loader,undefined),{});
}finally{
 if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;
}
console.log('Boarding pictures: matched sources, independent textures, changed images and first/last/stopped/failed preview.');
