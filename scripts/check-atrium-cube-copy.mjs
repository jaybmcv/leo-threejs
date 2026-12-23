// The warm start captures both cabin orientations before the atrium
// stand-ins draw. Copying a face must leave Three's texture state valid.
import assert from 'node:assert/strict';
import * as T from 'three';
import {atriumRoomViewJob} from '../src/v2/atrium-room-views.js';

const placements=[-1,1].map(side=>({
 id:'door'+side,view:'atrium',type:'twin',x:0,y:4.3,z:0,yaw:0,
 door:{center:[0,4.3,side*3]},matrix:new T.Matrix4().makeTranslation(0,4.3,0),
}));
function run(fail=false){
 const scene=new T.Scene(),cover=new T.Group(),lamp=new T.AmbientLight();
 scene.add(cover,lamp);
 const box=new T.Vector4(11,22,640,480),clip=new T.Vector4(8,10,220,180);
 const previous={},faces=[],mips=[],objects=new Map();
 let rect=box.clone(),scissor=clip.clone(),test=false,target=previous,bound=null;
 const gl={TEXTURE_CUBE_MAP:11,TEXTURE_CUBE_MAP_POSITIVE_X:20,
  copyTexSubImage2D(face,l,x,y,u,v,w,h){
   assert(bound);
   assert.equal(target,null);
   assert.deepEqual([l,x,y,u,v,w,h],[0,0,0,0,0,512,512]);
   faces.push([bound,face-20]);if(fail)throw Error('lost capture');
  },
  generateMipmap(type){assert.equal(type,11);mips.push(bound);},
 };
 const renderer={
  domElement:{width:1280,height:720},getContext:()=>gl,getPixelRatio:()=>1,
  properties:{get:t=>objects.get(t)},
  initRenderTarget(t){objects.set(t.texture,{__webglTexture:t.texture});},
  state:{bindTexture(type,t){assert.equal(type,gl.TEXTURE_CUBE_MAP);bound=t;}},
  getViewport:v=>v.copy(rect),setViewport:(...args)=>{args.length===1?rect.copy(args[0]):rect.set(...args);},
  getScissor:v=>v.copy(scissor),setScissor:(...args)=>{args.length===1?scissor.copy(args[0]):scissor.set(...args);},
  getScissorTest:()=>test,setScissorTest:v=>{test=v;},
  getRenderTarget:()=>target,setRenderTarget:v=>{target=v;},
  clear(){},render(s,camera){
   assert.equal(s,scene);assert(lamp.layers.test(camera.layers));assert(!cover.visible);
  },
 };
 const job=atriumRoomViewJob(renderer,scene,[],placements,{hide:[cover]});
 function restored(){
  assert.equal(cover.visible,true);assert.equal(lamp.layers.mask,1);
  assert.equal(target,previous);assert.equal(test,false);
  assert(box.equals(rect));assert(clip.equals(scissor));
 }
 if(fail){assert.throws(()=>job.step(),/lost capture/);restored();return;}
 let views;
 for(let i=0;i<12;i++){
  views=job.step();assert.equal(!!views,i===11);restored();
 }
 assert.equal(views.size,2);assert.equal(faces.length,12);assert.equal(mips.length,2);
 let i=0;
 for(const {full} of views.values()){
  for(let f=0;f<6;f++){assert.equal(faces[i][0],full.texture);assert.equal(faces[i++][1],f);}
  assert.equal(mips[i/6-1],full.texture);full.dispose();
 }
}
run();run(true);
console.log('PASS cabin copies use the tracked texture binding. Both viewports, object layers and target restored on all faces and failure.');
