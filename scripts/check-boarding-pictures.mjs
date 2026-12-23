// Three can share pixels across the boarding threshold. It must not
// share UV settings, collapse changed files or make the ship wait for
// the little hall. Exercise the actual ObjectLoader and TextureSource.
import assert from 'node:assert/strict';
import {ObjectLoader} from 'three';
import {loadEnvironment} from '../src/environment.js';
import {useMarsPlate} from '../src/walk/walk-mars.js';
import {MARS_TURN_SECONDS} from '../src/exterior-mars.js';
import {boardingPictures} from '../src/v2/boarding-pictures.js';
import {line} from '../src/walk/liner-type.js';

const a='data:image/jpeg;base64,AA==',b='data:image/webp;base64,AQ==',c='panel.png';
const requests=[];
class Picture extends EventTarget{
 set src(url){
  this.url=url;requests.push(url);
  this.width=96;this.height=48;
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

 // 16 and 8 pixel levels, all six faces. A page without the
 // extension, and starts outside the hall, keep the old draw path.
 for(const [boarding,parallel] of [[false,true],[true,false],[true,true]]){
  const prior={},order=[];
  let current=prior;
  const cube=await loadEnvironment({
   extensions:{has:key=>key==='KHR_parallel_shader_compile'&&parallel},
   async compileAsync(){
    assert.equal(current,prior);
    await Promise.resolve();
    order.push('linked');
   },
   getRenderTarget:()=>current,
   setRenderTarget(value){current=value;},
   render(scene){
    const {face,size}=scene.children[0].material.uniforms;
    order.push([face.value,size.value]);
   }
  },boarding);
  const expected=boarding&&parallel?['linked']:[];
  for(const size of [16,8])for(let face=0;face<6;face++)expected.push([face,size]);
  assert.deepEqual(order,expected);
  assert.equal(current,prior);
  assert.equal(cube.isCubeTexture,true);
  cube.dispose();
 }
}finally{
 if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;
}

// The hall's enamel boards keep their fractional starting sizes. A
// long route name can need dozens of one-pixel steps. Match that fit
// with measured type, including rounding, tracking and a minimum.
function inscription(size,width,scale,track){
 let px,drawn,calls=0;
 const c={
  save(){},restore(){},set font(v){px=Number(v.split(' ')[1].slice(0,-2));},
  measureText(){
   calls++;
   return {width:Math.round((px*scale+parseFloat(this.letterSpacing)*10)*4)/4};
  },
  fillText(){drawn=px;}
 };
 line(c,'Welcome, Voyager',0,0,width,size,{track});
 let expected=size;
 while(expected-1>6&&Math.round((expected*scale+expected*track*10)*4)/4>width)expected-=1;
 assert.equal(drawn,expected);
 return calls;
}
for(const px of [6,6.5,7,8,14,110.25,267.5]){
 for(const max of [1,6,7,14,100,379,721,4096]){
  for(const track of [-.016,0,.145])inscription(px,max,7.2,track);
 }
}
assert.ok(inscription(258,1301,8.25,0)<6,'do not measure a hundred intermediate sizes');

// A queued sky photograph was costing a frame after a mid-load click.
// Only the printed globe can retire that loader. Its clock still turns
// with the same 100 ms cap, including a live reduced-motion change.
{
 let t=1234;
 const clock={now:()=>t},motion={matches:false};
 const load=()=>assert.fail('unexpected sky download');
 const phase={value:.31},illustrated={value:0};
 const globe={material:{uniforms:{plate:{value:{}},phase,illustrated}},onBeforeRender:load};
 for(const material of [{},{uniforms:{phase}}]){
  const other={material,onBeforeRender:load};
  useMarsPlate(other,clock,motion);
  assert.equal(other.onBeforeRender,load);
 }
 useMarsPlate(globe,clock,motion);
 globe.onBeforeRender();
 assert.equal(illustrated.value,1);
 assert.equal(phase.value,.31);
 t+=5000;globe.onBeforeRender();
 const after=phase.value;
 assert.ok(Math.abs(after-(.31-.1/MARS_TURN_SECONDS))<1e-12);
 motion.matches=true;t+=5000;globe.onBeforeRender();
 assert.equal(phase.value,after);
 motion.matches=false;t+=16;globe.onBeforeRender();
 assert.ok(Math.abs(phase.value-(after-.016/MARS_TURN_SECONDS))<1e-12);
}
console.log('Boarding pictures: source identity, first/last/stopped/failed preview, fitted signs and the printed sky.');
