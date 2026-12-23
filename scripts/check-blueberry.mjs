import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {loadImage,createCanvas} from '@napi-rs/canvas';
import {build} from './native-bundle.mjs';
import {castTerminalSun,lightRows} from '../src/walk/terminal-light.js';
import {iceStride} from '../src/walk/ice-stride.js';
import {createWardrobe} from '../src/walk/wardrobe.js';

const folder='src/walk/assets/blueberry/';
const bytes=await fs.readFile(folder+'blueberry.glb');
const record=JSON.parse(await fs.readFile(folder+'blueberry.manifest.json','utf8'));
assert.equal(createHash('sha256').update(bytes).digest('hex'),record.sha256);
const bundle=await build({entryPoints:['src/walk/blueberry.js'],define:{__BLUEBERRY_URL__:JSON.stringify('model.glb')},platform:'node',format:'esm',external:['three','three/*'],bundle:true,write:false,target:'es2022'});
const file='output/check-walker/blueberry.'+process.pid+'.mjs';
await fs.mkdir('output/check-walker',{recursive:true});
await fs.writeFile(file,bundle.outputFiles[0].text);
let createPlayerWalker;
try{({createPlayerWalker}=await import(pathToFileURL(file)));}
finally{await fs.rm(file,{force:true});}
globalThis.self=globalThis;
globalThis.createImageBitmap=async blob=>loadImage(Buffer.from(await blob.arrayBuffer()));
globalThis.document={createElement:()=>createCanvas(1,1)};
const motion=JSON.parse(await fs.readFile('src/walk/assets/ecctrl-locomotion.json','utf8'));
globalThis.location={search:''};
const originalFetch=globalThis.fetch;
let requests=0;
globalThis.fetch=async url=>{
 if(url!=='model.glb')return originalFetch(url);
 requests++;return new Response(bytes);
};
const legacy=async()=>{throw Error('legacy walker requested');};
globalThis.LEO_WALK_PHONE=true;
await assert.rejects(createPlayerWalker(legacy,motion,{}),/legacy walker requested/);
globalThis.LEO_WALK_PHONE=false;location.search='?blueberry=0';
await assert.rejects(createPlayerWalker(legacy,motion,{}),/legacy walker requested/);
assert.equal(requests,0);
location.search='';
const w=await createPlayerWalker(legacy,motion,{mergeDraws:true});
assert.equal(requests,1);
globalThis.fetch=originalFetch;
const {figure,holder}=w,{asset,bones}=figure,manager=asset.springBoneManager;
const joints=[...manager.joints],tip=bones.get('Tail_springBone_end');
const pos=()=>holder.worldToLocal(tip.getWorldPosition(new T.Vector3()));
const step=(extra={},dt=1/60)=>{
 w.update(dt,{grounded:true,stance:'stand',speed:0,...extra});holder.updateMatrixWorld(true);
 for(const b of bones.values())assert(b.matrixWorld.elements.every(Number.isFinite),b.name);
};
assert(figure.externalTail);
const faces=asset.meshes.reduce((sum,m)=>sum+m.geometry.index.count/3,0);
assert(faces<record.triangles&&faces>record.triangles*.94);
const shown=[];holder.traverseVisible(o=>{if(o.isSkinnedMesh)shown.push(o);});
assert.equal(shown.length,4);
assert(shown.some(m=>m.morphTargetInfluences===asset.blinkSource.morphTargetInfluences));
assert.equal(joints.length,7);
assert.equal(manager.colliders.length,2);
const skates=iceStride(w);
holder.position.set(-126,-35.7,-52.52);holder.rotation.y=Math.PI/2;
step();
const boot=shown.find(m=>m.name==='Merged_shoes'),v=new T.Vector3();
function sole(){
 let low=Infinity;
 for(let i=0;i<boot.geometry.attributes.position.count;i++){
  boot.getVertexPosition(i,v).applyMatrix4(boot.matrixWorld);
  low=Math.min(low,v.y-holder.position.y);
 }
 return low;
}
assert(Math.abs(sole())<.001,'standing sole');
// The same pose should cast only inside the enabled sun patch.
const width=1280,mask=new Uint8Array(width*lightRows*2);
const map={userData:{lounge:new T.Vector4(-115,-35.7,-52.52,1)},image:{width,height:lightRows,data:mask}};
const projected=[];
const cast=()=>castTerminalSun({cast:(_,x,y,z,angle,shape)=>projected.push({x,y,z,dark:shape.dark})},w,holder.position.y,map);
cast();assert.equal(projected.length,0);
mask.fill(255);map.userData.lounge.w=0;cast();assert.equal(projected.length,0);
map.userData.lounge.w=1;cast();assert.equal(projected.length,4);
assert(projected.every(p=>p.dark>0&&p.y===holder.position.y));
assert(projected.at(-1).x<projected[0].x-1,'head shadow follows sun');
const initial=joints.map(j=>j.bone.quaternion.clone());
let response=0,steps=0;
const update=manager.update.bind(manager);manager.update=dt=>{assert.equal(dt,1/60);steps++;update(dt);};
for(let i=0;i<120;i++){
 holder.position.x+=.023;holder.rotation.y+=.006;
 step({speed:2.76,turnRate:.72},1/120);
 if(i%12===0)assert(Math.abs(sole())<.001,'walking sole '+i);
 joints.forEach((j,k)=>{response=Math.max(response,initial[k].angleTo(j.bone.quaternion));});
}
assert.equal(steps,60);assert(response>.01);
holder.position.set(114,20,-85);step();
assert.equal(steps,60);
joints.forEach((j,k)=>assert(initial[k].equals(j.bone.quaternion),j.bone.name));
for(const state of [{speed:6},{grounded:false,rise:3,jumpS:.15},{stance:'crouch'},{stance:'prone'},{board:1},{rest:{kind:'sit',weight:1,seatHeight:.46}},{rest:{kind:'lie',weight:1,hammock:true}},{swimming:true},{catnip:true},{}]){
 for(let i=0;i<80;i++)step(state);
 assert(pos().length()<2.3);
}
// A wrist can swing over a whole stride and still carry a stiff open
// hand. Bound the actual extended silhouette in the wrist's local frame.
function fingertip(side){
 const skin=holder.getObjectByName('Merged_body'),wrist=bones.get('hand.'+side);
 const {skinWeight:w,skinIndex:b}=skin.geometry.attributes;
 const joint=skin.skeleton.bones.indexOf(bones.get('f_middle.03.'+side)),tips=[];
 for(let i=0;i<w.count;i++)for(let j=0;j<4;j++){
  if(b.getComponent(i,j)===joint&&w.getComponent(i,j)>.3){tips.push(i);break;}
 }
 assert(tips.length>2);
 const frame=new T.Matrix4(),p=new T.Vector3();
 return ()=>{
  frame.copy(wrist.matrixWorld).invert().multiply(skin.matrixWorld);
  let extent=0;
  for(const i of tips)extent=Math.max(extent,skin.getVertexPosition(i,p).applyMatrix4(frame).y);
  return extent;
 };
}
for(const speed of [2.25,12]){
 const hands=['L','R'].map(side=>({
  wrist:bones.get('hand.'+side),finger:bones.get('f_middle.02.'+side),
  rest:figure.getJointRest('f_middle.02.'+side),lo:Infinity,hi:0,last:new T.Quaternion(),reach:fingertip(side)
 }));
 for(let i=0;i<216;i++){
  step({speed});
  if(i<72)continue;
  for(const h of hands){
   const q=h.wrist.quaternion,bend=h.finger.quaternion.angleTo(h.rest);
   h.lo=Math.min(h.lo,bend);h.hi=Math.max(h.hi,bend);
   const reach=h.reach();
   assert(reach>.06&&reach<(speed<3 ? .109:.089),h.finger.name+' paw reach '+reach+' at '+speed);
   if(i>72)assert(h.last.angleTo(q)<(speed<3 ? .06:.16),h.wrist.name+' wrist snapped on stride');
   h.last.copy(q);
  }
 }
 for(const {lo,hi,finger} of hands){
  assert(hi-lo>.12&&(speed<3 ? lo>.65&&hi<1.02 : lo>1.06&&hi<1.37),finger.name+' grasp must relax on each stride at '+speed);
 }
}
for(let i=0;i<90;i++)step();
for(const side of ['L','R']){
 const name='f_middle.02.'+side;
 const rest=bones.get(name).quaternion.angleTo(figure.getJointRest(name));
 assert(rest>.78&&rest<.9,'rest with a soft curl');
}
for(let i=0;i<90;i++)step({rest:{kind:'sit',weight:1,seatHeight:.46}});
for(const side of ['L','R']){
 const name='f_middle.02.'+side;
 assert(bones.get(name).quaternion.angleTo(figure.getJointRest(name))<.001,'yield to the seated pose');
}
for(let i=0;i<90;i++)step();
// Measure the exposed skin on the drawn meshes after each reskin.
// The long bare triangles used to start only 14% of the way down
// the forearm. They cut right through the sleeve on the backswing.
function checkCuffs(outfit){
 const skin=holder.getObjectByName('Merged_body');
 const cloth=holder.getObjectByName(outfit==='default'?'Merged_clothes':'Wardrobe_bomber');
 const elbow=new T.Vector3(),axis=new T.Vector3(),point=new T.Vector3();
 const arms=['L','R'].map(side=>{
  const fore=bones.get('forearm.'+side),wrist=bones.get('hand.'+side);
  // Include only referenced vertices carried primarily by this bone.
  function points(mesh){
   const {index,attributes:{skinIndex}}=mesh.geometry;
   const ids=index?new Set(index.array):Array.from({length:skinIndex.count},(_,i)=>i);
   return [...ids].filter(i=>mesh.skeleton.bones[skinIndex.getX(i)]===fore);
  }
  return {fore,wrist,hand:points(skin),sleeve:points(cloth),swing:new T.Box3()};
 });
 for(let i=0;i<108;i++){
  step({speed:12});
  if(i<36)continue;
  for(const {fore,wrist,hand,sleeve,swing} of arms){
   fore.getWorldPosition(elbow);
   wrist.getWorldPosition(axis).sub(elbow);
   const lengthSq=axis.lengthSq();
   const along=(mesh,j)=>mesh.getVertexPosition(j,point).applyMatrix4(mesh.matrixWorld).sub(elbow).dot(axis)/lengthSq;
   const start=Math.min(...hand.map(j=>along(skin,j)));
   const cuff=Math.max(...sleeve.map(j=>along(cloth,j)));
   assert(start>.6&&cuff>start+.15,outfit+' '+fore.name+' skin must start under the cuff, clear of the elbow');
   swing.expandByPoint(axis.normalize());
  }
 }
 for(const {swing} of arms)assert(swing.getSize(point).length()>1.5,outfit+' full sprint swing');
}
const wardrobe=createWardrobe(figure,{reskin:w.reskin});
for(const outfit of ['bomber','default']){wardrobe.set(outfit);step();checkCuffs(outfit);}
w.setFur(2);step();w.setFur(0);
// A real two-sided stride on the merged shoes, in the cat's frame even
// on a bend. Cap the motion by ground contact, not by a keyframe number.
{
 const shoes=holder.getObjectByName('Merged_shoes'),first=shoes.geometry.attributes.position.count;
 const local=name=>holder.worldToLocal(bones.get(name).getWorldPosition(new T.Vector3()));
 function roll(speed,turn=0,accel=0){
  holder.rotation.y+=turn/60;
  step({blades:skates.step(1/60,speed,turn,accel,true)});
  let draws=0;
  holder.traverseVisible(m=>{if(m.isMesh)draws++;});
  assert.equal(draws,4);
  const n=shoes.geometry.attributes.position.count,lowest=[Infinity,Infinity];
  for(let i=first;i<n;i++){
   const edge=i-first<(n-first)/2?0:1;
   shoes.getVertexPosition(i,v).applyMatrix4(shoes.matrixWorld);
   lowest[edge]=Math.min(lowest[edge],v.y-holder.position.y);
  }
  assert(Math.abs(Math.min(...lowest))<.001,'one edge always on the ice');
  const feet=local('foot.L').sub(local('foot.R')),arms=local('hand.L').sub(local('hand.R'));
  const axis=local('spine.006').sub(local('spine'));
  return {feet,arms,pitch:Math.atan2(axis.z,axis.y),lift:Math.max(...lowest)};
 }
 function lap(speed,turn){
  for(let i=0;i<42;i++)roll(speed,turn);
  // Sample a complete breathing cycle so its back swing cannot mask the lean.
  const frames=Array.from({length:260},()=>roll(speed,turn));
  for(const side of [-1,1]){
   assert(frames.some(({feet,arms})=>feet.x>.54&&side*feet.z<-.23&&side*arms.z>.49),'blade back, paw forward');
  }
  assert(frames.some(({feet})=>feet.x<.303),'bring the blades under the hips again');
  return {span:Math.max(...frames.map(f=>f.feet.x)),pitch:frames.reduce((n,f)=>n+f.pitch,0)/frames.length};
 }
 const easy=lap(4.85,0),quick=lap(7.5,0);
 assert(easy.pitch>.29&&quick.pitch>easy.pitch+.05&&quick.span>easy.span+.01,'faster push reaches out and lowers the shoulders');
 lap(7.5,2.5);
 for(let i=0;i<36;i++){
  const {feet,arms,pitch,lift}=roll(7.5-i*.1,0,-6);
  if(i>23)assert(feet.x<.30&&Math.abs(feet.z)<.02&&Math.abs(arms.z)<.05&&pitch>.25&&lift<.001,'quiet two-edge glide');
 }
 // A moving landing has its own compression. Adding the full forward
 // pitch a second time used to send the torso down through 70 degrees.
 for(let i=0;i<43;i++)step({blades:skates.jump(),grounded:false,rise:6-i*.34,jumpS:i/60,jumpCount:1,speed:7.5});
 for(let i=0;i<80;i++)assert(roll(7.5).pitch<Math.PI/4,'landing absorbs the forward lean');
 skates.off();
 assert.equal(shoes.geometry.drawRange.count,shoes.geometry.userData.ice);
 console.log('PASS skate stride on both feet, carve, speed, glide, merged blades and contact');
}
wardrobe.dispose();
w.dispose();assert.equal(manager.joints.size,0);
console.log('PASS Blueberry source, VRM chain, movement, teleport, poses, wardrobe and disposal');
