import * as T from 'three';
import {paint as p,fonts} from '../album.js';

// A shared sheet for the privacy leaves, the track above them and the
// engraved address. All coordinates in the glass field are in cabin metres.
// The sign is on the fixed track. Its digits stay put when the door opens.
const W=2048,H=2048;
function cabinSheet(scale){
 const c=document.createElement('canvas');c.width=W*scale;c.height=H*scale;
 const g=c.getContext('2d');g.scale(scale,scale);
 const rect=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
 const poly=(col,...pts)=>{
  g.fillStyle=col;g.beginPath();
  for(let j=0;j<pts.length;j+=2)g.lineTo(pts[j],pts[j+1]);
  g.closePath();g.fill();
 };
 const screw=(x,y,r)=>{
  g.fillStyle=p.ink;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  rect(p.paper,x-r*.61,y-r*.12,r*1.22,r*.24);
 };
 const text=(str,x,y,size,colour,font=fonts.title)=>{
  g.fillStyle=colour;g.font='800 '+size+'px '+font+',sans-serif';g.fillText(str,x,y);
 };
 rect(p.porcelain,0,0,W,H);
 // Sliding leaves meet at the recessed seal. Each reflected strip
 // terminates at the edge of a pane and moves with it.
 g.save();g.translate(800,1656);g.scale(472,-472);
 rect(p.paper,-1.65,0,3.3,3.46);
 rect(p.lavender,-1.64,3.23,3.28,.04);
 rect(p.ocean,-1.64,3.27,3.28,.13);
 for(const s of [-1,1]){
  g.save();g.scale(s,1);
  rect(p.porcelain,.62,.04,1,3.15);
  rect(p.sky,1.51,0,.066,3.25);
  rect(p.ink,1.49,0,.014,3.25);
  rect(p.ink,.66,0,.018,2.53);
  rect(p.lavender,.68,0,.038,2.57);
  rect(p.paper,.82,2.6,.57,.54);
  rect(p.ink,.82,2.6,.57,.012);
  for(let x of [.85,1.36])screw(x,2.65,.015);
  rect(p.ink,.678,.16,.82,.014);
  rect(p.ink,.678,.51,.82,.012);
  rect(p.ocean,.678,.174,.82,.336);
  rect(p.sky,.678,.46,.82,.036);
  rect(p.ink,.678,1.227,.82,.018);
  rect(p.sky,.678,1.245,.82,.075);
  for(let u=1.18;u<1.46;u+=.058)rect(p.paper,u,1.255,.02,.053);
  rect(p.ink,0,0,.014,2.42);
  // The aluminium shoe covers the bottom roller. A turned lip and
  // a replaceable toe plate take the scuffs under each sliding handle.
  poly(p.ink,.013,.008,.59,.008,.59,.237,.446,.237,.389,.292,.013,.292);
  poly(p.ocean,.02,.024,.584,.024,.584,.225,.444,.225,.385,.278,.02,.278);
  rect(p.sky,.13,.067,.452,.024);
  rect(p.porcelain,.045,.067,.064,.114);
  screw(.077,.145,.018);screw(.547,.178,.017);
  poly(p.ink,.505,.237,.58,.237,.58,2.401,.546,2.401,.546,.59,.505,.549);
  rect(p.porcelain,.558,.24,.018,2.14);
  rect(p.porcelain,.501,1.993,.044,.379);
  // One well on each half of the seal. The metal behind the grip
  // carries a few rub marks which stay put on that leaf as it opens.
  poly(p.lavender,.014,.856,.136,.856,.212,.929,.212,1.374,.014,1.42);
  poly(p.ink,.011,.903,.153,.903,.202,.952,.202,1.384,.163,1.426,.011,1.426);
  poly(p.ocean,.034,.935,.139,.935,.185,.978,.185,1.365,.147,1.405,.034,1.405);
  rect(p.ink,.064,.98,.084,.379);
  rect(p.teal,.06,1.011,.06,.35);
  rect(p.frost,.06,1.036,.012,.315);
  for(const y of [1.019,1.321])rect(p.paper,.06,y,.06,.011);
  for(let i=0;i<3;i++)rect(p.sky,.154,1.114+i*.024,.021,.009);
  rect(p.sky,.205,1.221,.339,.039);
  poly(p.ink,.241,1.36,.308,1.36,.377,1.301,.308,1.242,.241,1.242,.306,1.301);
  // The cartridge under the lintel laps the seal at the top.
  rect(p.ink,.013,2.292,.542,.013);
  rect(p.porcelain,.016,2.306,.534,.097);
  rect(p.ocean,.068,2.33,.285,.036);
  rect(p.frost,.082,2.337,.189,.016);
  screw(.502,2.353,.02);
  g.restore();
 }
 rect(p.ink,-1.6,0,3.2,.11);
 rect(p.sky,-1.6,.109,3.2,.021);
 poly(p.opal,-1.42,1.59,-1.35,1.59,-.95,2.48,-1.02,2.48);
 poly(p.opal,-1.29,1.59,-1.26,1.59,-.86,2.48,-.89,2.48);
 // A removable data socket and two strain reliefs on the service side.
 rect(p.ink,.91,.672,.493,.414);
 rect(p.lavender,.922,.684,.467,.39);
 rect(p.paper,.922,.699,.452,.375);
 for(const x of [.959,1.336])screw(x,1.032,.015);
 for(let y=.746;y<.989;y+=.061){
  rect(p.ink,1.008,y,.282,.033);
  poly(p.sky,1.008,y,1.29,y,1.272,y+.016,1.009,y+.016);
 }
 rect(p.ink,.907,.825,.075,.118);
 rect(p.ochre,.915,.858,.054,.073);
 // A folded drip channel under each fixed sidelight catches the
 // interruption in the safety stripe, with a stop for the open leaf.
 for(const s of [-1,1]){
  g.save();g.scale(s,1);
  rect(p.ink,.728,2.477,.766,.012);
  rect(p.lavender,.728,2.422,.766,.055);
  rect(p.ink,.753,2.297,.058,.157);
  rect(p.sky,.812,2.392,.05,.025);
  rect(p.sky,.831,.204,.016,.231);
  for(let u=.907;u<1.32;u+=.175)screw(u,.392,.017);
  g.restore();
 }
 g.restore();
 // Fixed header with a key line and quarter-turn fasteners.
 rect(p.ink,0,1680,1570,354);
 rect(p.ocean,9,1689,1552,327);
 rect(p.key,41,1701,1488,263);
 rect(p.ink,84,1721,1340,221);
 rect(p.frost,255,1980,1060,17);
 rect(p.teal,87,1730,34,205);
 g.textAlign='left';text('CABIN',153,1877,95,p.paper);
 for(const x of [34,1534])for(const y of [1713,2000])screw(x,y,13);
 // Continue the enamel past the outermost glyphs. Otherwise a
 // filtered zero borrows a vertical strip of glass at a grazing angle.
 rect(p.ink,1568,0,480,640);
 // Four columns. Each glyph has its own quiet guard area for mipmaps.
 g.textAlign='center';
 for(let i=0;i<12;i++){
  const x=1600+i%4*112,y=Math.floor(i/4)*200;
  rect(p.ink,x,y,112,200);text('0123456789N–'[i],x+56,y+150,i===10?129:141,i===10?p.frost:p.paper);
 }
 for(const [i,v] of ['ink','ocean','lavender','paper','sky','teal','opal'].entries())rect(p[v],1584+i*62,1444,58,56);
 // The narrow edge of a frame needs very little resolution across
 // its width. Leave the column beside the two hands for the chits.
 for(let side=0;side<2;side++){
  const x=1840+side*98;
  rect(p.ink,x,672,91,747);
  rect(side?p.lavender:p.ocean,x+6,678,79,687);
  rect(p.paper,x+12,693,61,622);
  rect(p.sky,x+9,1315,69,11);
  rect(p.ink,x+31,717,28,44);
  rect(p.ink,x+18,1253,46,8);
  screw(x+45,1125,7);
  screw(x+45,905,7);
 }
 // One spring clip with four different things that can be left in it.
 // They live on the fixed outside return, so no small type appears reversed.
 const line=(col,w,...pts)=>{
  g.lineWidth=w;g.strokeStyle=col;g.beginPath();
  for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
  g.stroke();
 };
 for(let i=0;i<4;i++){
  // Printed slips stack beside the jamb strips. The pencil marks
  // have the full width below them, also on the 512 px phone sheet.
  g.save();g.translate(1610,i===1?1530:656+Math.max(0,i-1)*256);
  if(i===1)g.scale(2,2);
  rect(p.ink,0,0,198,236);rect(p.ocean,5,5,188,225);
  rect(p.lavender,8,11,181,216);
  rect([p.mint,p.sand,p.paper,p.key][i],6,9,175,211);
  if(i===0){
   // A laundry chit tucked under the rail with two folded towels.
   rect(p.pine,6,162,175,58);text('LINEN',89,198,32,p.paper);
   for(let y of [55,103]){
    rect(p.ink,28,y,129,47);rect(p.paper,34,y+6,117,35);
    rect(p.sky,y===55?53:118,y+6,12,35);
    rect(p.ink,y===55?82:34,y+22,69,5);
   }
  }else if(i===1){
   // The pencil uses the same strokes for each appearance of the note.
   g.lineJoin='round';g.lineCap='round';
   line(p.ink,7,32,43,130,32);line(p.ink,7,63,43,48,102);
   line(p.ink,6,61,89,90,74,84,63,72,69,64,87,74,97,95,83,107,63,102,82,103,92,120,73);
   line(p.ink,6,104,66,94,63,88,81,93,88,103,81);
   line(p.ink,6,124,56,137,46,151,52,144,64,130,71,130,76);
   rect(p.ink,126,85,7,8);
   line(p.cedar,4,39,114,144,99);
   text('19:30',87,147,31,p.ink,fonts.label);
   // Saucer, cup and handle.
   rect(p.ink,49,199,86,4);rect(p.ink,63,162,48,32);
   rect(p.paper,70,168,34,19);line(p.ink,5,112,167,122,167,122,180,113,184);
  }else if(i===2){
   rect(p.ink,17,39,153,34);text('SHIFT  2',93,66,26,p.paper,fonts.label);
   for(let j=0;j<3;j++){
    rect(p.sky,64,93+j*31,90-14*j,6);
    rect(p.ink,22,84+j*31,23,20);rect(p.paper,26,88+j*31,15,12);
    if(j<2)line(p.pine,6,24,92+j*31,34,101+j*31,55,79+j*31);
   }
   g.save();g.rotate(-.09);rect(p.teal,7,191,125,25);text('CHECKED',69,211,21,p.ink);g.restore();
  }else{
   g.fillStyle=p.chalk;g.beginPath();g.arc(93,95,48,0,Math.PI*2);g.fill();
   g.fillStyle=p.key;g.beginPath();g.arc(115,77,46,0,Math.PI*2);g.fill();
   poly(p.teal,124,60,130,77,145,83,130,88,124,104,118,88,102,83,118,77);
   text('QUIET',93,193,38,p.mint);
  }
  poly(p.ink,159,220,181,198,181,220);
  poly(p.lavender,157,215,157,195,177,195);
  rect(p.ink,54,1,80,28);rect(p.sky,61,3,66,12);rect(p.teal,80,8,28,12);
  g.restore();
 }
 return c;
}
// The frame uses the prepared station of the track. Its face is outside
// the moving leaves. Side returns stop short of the 1200 mm clear width.
function head(){
 const xyz=[],tex=[],index=[],slots=[];
 function face(a,b,c,e,lit,slot=-1){
  const at=xyz.length/3;
  xyz.push(...a,...b,...c,...e);index.push(at,at+1,at+2,at,at+2,at+3);
  const [x,y,w,h]=Array.isArray(lit)?lit:[1612+62*lit,1471,2,2];
  tex.push(x/W,1-(y+h)/H,(x+w)/W,1-(y+h)/H,(x+w)/W,1-y/H,x/W,1-y/H);
  slots.push(slot,slot,slot,slot);
 }
 function front(l,b,r,t,z,paint,slot){
  face([l,b,z],[r,b,z],[r,t,z],[l,t,z],paint,slot);
 }
 // The seven glyphs sit in an opening in the enamel at the same
 // depth as the surround. Relief of just 4 mm used to make a hairline
 // between digits when the visitor stood beside a door.
 const start=-.223,cell=.114,end=start+7*cell;
 const patch=(l,b,r,t)=>front(l,b,r,t,3.803,[
  4+(l+.747)*1560/1.494,1684+(2.727-t)*344/.319,(r-l)*1560/1.494,(t-b)*344/.319
 ]);
 patch(-.747,2.408,start,2.727);
 patch(end,2.408,.747,2.727);
 patch(start,2.408,end,2.501);
 patch(start,2.682,end,2.727);
 for(let s of [-1,1]){
  const edge=s*.747;
  const q=[edge,2.408,3.803],a=[edge,2.408,3.692],b=[edge,2.727,3.692],c=[edge,2.727,3.803];
  if(s<0)face(q,c,b,a,1);else face(q,a,b,c,1);
  // A single printed face and two folded returns instead of five
  // sheets in front of a bare edge. Both stop at the clear opening.
  const left=s<0?-.747:.602,right=s<0?-.602:.747;
  front(left,0,right,2.409,3.803,[s<0?1939:1841,674,89,743]);
  const lo=3.655,hi=3.803;
  for(const x of [left,right]){
   const near=x===left?hi:lo,back=x===left?lo:hi;
   face([x,0,near],[x,2.409,near],[x,2.409,back],[x,0,back],Math.abs(x)<.7?1:2);
  }
 }
 face([-.747,2.408,3.695],[.747,2.408,3.695],[.747,2.408,3.803],[-.747,2.408,3.803],0);
 // N03-103 is seven stamped characters on the plate, never a texture per door.
 for(let i=0;i<7;i++){
  front(start+i*cell,2.501,start+(i+1)*cell,2.682,3.803,[1602,3,108,194],i);
 }
 // One outboard clip. The clear aperture starts at 600 mm.
 face([.666,1.429,3.834],[1.029,1.405,3.773],[1.058,1.84,3.773],[.694,1.869,3.834],[1612,658,194,232],7);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
 g.setAttribute('slot',new T.Int8BufferAttribute(slots,1));
 g.setIndex(index);return g;
}

// Keep the fixed addresses of the storeys whose corridor glass we can
// see. The cabin interiors have a shorter reach than the doors above and
// below a landing. The complete printed numbers must stay on those doors
// too. Pack one continuous run, only when it changes at a deck boundary.
function* addressRun(manifest,label){
 const decks=new Map();
 let count=0;
 for(const cab of manifest){
  if(!/^N\d{2}-\d{3}$/.test(cab.id))continue;
  if(!decks.has(cab.y))decks.set(cab.y,[]);
  decks.get(cab.y).push(cab);
  count++;
 }
 if(!count)return null;
 const matrices=new Float32Array(count*16),a=new Uint8Array(count*4),b=new Uint8Array(count*4);
 const rows=[],m=new T.Matrix4(),facing=new T.Matrix4().makeRotationY(Math.PI);
 let n=0;
 for(const y of [...decks.keys()].sort((x,y)=>x-y)){
  yield;
  const start=n;
  for(const c of decks.get(y)){
   m.fromArray(c.matrix);if(c.side<0)m.multiply(facing);
   m.toArray(matrices,16*n);
   a.set([10,+c.id[1],+c.id[2],11],n*4);
   const card=(Number(c.id.slice(4))*7+Number(c.id.slice(1,3))*8)%11;
   b.set([+c.id[4],+c.id[5],+c.id[6],card<4?card+1:0],n*4);
   n++;
  }
  rows.push({y,start,end:n});
 }
 return addressWindow(label,rows,matrices,a,b);
}

function addressWindow(label,rows,matrices,a,b){
 // Reserve the largest group of doors that can be visible at one time.
 const reach=6;
 let capacity=0,first=0;
 for(const top of rows){
  while(top.y-rows[first].y>=reach*2)first++;
  capacity=Math.max(capacity,top.end-rows[first].start);
 }
 const g=head(),track=new T.InstancedMesh(g,label,capacity);
 track.name='Residential addresses';
 track.count=0;track.visible=false;
 for(const name of ['unitA','unitB'])g.setAttribute(name,new T.InstancedBufferAttribute(new Uint8Array(capacity*4),4));
 const {unitA,unitB}=g.attributes;
 function copy(buffer,data,start,end){
  const stride=buffer.itemSize;
  buffer.array.set(data.subarray(stride*start,stride*end));
  buffer.needsUpdate=true;
 }
 let previous=-1;
 function select(y,showBand){
  let low=-1,high=0,onDeck=false;
  for(const row of rows){
   if(!showBand||showBand(row.y-.14,row.y+3.5,y))onDeck=true;
   if(Math.abs(row.y-y)>=reach)continue;
   if(low<0)low=row.start;
   high=row.end;
  }
  if(!onDeck||low<0)return false;
  if(previous!==low||track.count!==high-low){
   previous=low;track.count=high-low;
   copy(track.instanceMatrix,matrices,low,high);
   copy(unitA,a,low,high);
   copy(unitB,b,low,high);
   track.boundingBox=track.boundingSphere=null;
  }
  return true;
 }
 track.userData={noCollide:true,fixedTrack:select};
 return track;
}

export function addressCabins(root,manifest){
 const steps=addressSteps(root,manifest);
 while(!steps.next().done){} // synchronous, before desktop warm-up
}

// A handset has the same five thousand addresses on one 512 px sheet.
// Keep the old sliding glass until its fixed tracks are all ready to install.
export function* addressSteps(root,manifest,phone=false){
 if(!manifest?.length)return;
 const map=new T.CanvasTexture(cabinSheet(phone ? .25 : 1));map.colorSpace=T.SRGBColorSpace;
 map.anisotropy=4;
 yield;
 // Use the existing split privacy geometry, including the sliding halves.
 // Keep atrium privacy independent, including a pane created after startup.
 const frost=new T.MeshBasicMaterial({name:'LEO etched glass',map,side:T.DoubleSide,toneMapped:false,transparent:true,opacity:.991,depthWrite:true});
 frost.forceSinglePass=true;
 frost.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   vMapUv=vec2(800.+position.x*472.,392.+position.y*472.)/2048.;`
  ).replace('#include <begin_vertex>',`#include <begin_vertex>
   // Only the corridor skin comes forward. The inner skin stays on
   // its original track. Enclose the safety stripe and the brass
   // fittings inside the frosted leaf, in both privacy batches.
   // Clearing a cabin still reveals the actual marked glass beneath.
   transformed.z+=sign(position.z)*.09*step(3.642,abs(position.z));`);
 };
 // Keep the two shader layouts distinct, including the photo camera's instanced leaves.
 const batch=frost.clone();batch.onBeforeCompile=frost.onBeforeCompile;
 const label=new T.MeshBasicMaterial({name:'LEO cabin track',map,toneMapped:false});
 label.onBeforeCompile=s=>{
  s.vertexShader='attribute vec4 unitA;attribute vec4 unitB;attribute float slot;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   if(slot==7.){
    float card=max(0.,unitB.w-1.);
    if(card==1.){
     vec2 offset=vMapUv-vec2(1610.,2048.-656.)/2048.;
     vMapUv=vec2(1610.,2048.-1530.)/2048.+offset*2.;
    }else vMapUv.y-=max(0.,card-1.)*256./2048.;
   }else if(slot>=0.){
    float digit=slot<4.?unitA[int(slot)]:unitB[int(slot)-4];
    vMapUv+=vec2(mod(digit,4.)*112.,-floor(digit*.25)*200.)/2048.;
   }`).replace('#include <begin_vertex>',`#include <begin_vertex>
    if(slot==7.&&unitB.w<.5)transformed=vec3(.68,1.5,3.78);`);
 };
 const track=yield* addressRun(manifest,label);
 for(const o of root.children){
  if(o.userData.privacy){
   o.material=frost;
   // The phone keeps whole storeys of moving leaves in one instance
   // draw. Its centre can be closer than the window in front of a
   // distant door. Write the door depth first so the nearer, clear
   // panes can always draw over it. Leave the local clear action and
   // the desktop privacy batches on their existing paths.
   if(phone)o.renderOrder=-1;
  }
  if(o.userData.privacyBatch)o.material=batch;
 }
 if(track)root.add(track);
}
