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
  rect(p.porcelain,.02,.15,.58,.17);
  rect(p.ink,.02,.14,.58,.012);
  rect(p.ink,.51,0,.09,.106);
  poly(p.ocean,.025,1.42,.142,1.42,.167,1.365,.167,.968,.129,.933,.025,.933);
  rect(p.ink,.034,.967,.096,.414);
  rect(p.teal,.064,1.009,.036,.339);
  rect(p.sky,.166,1.226,.43,.039);
  poly(p.ink,.21,1.35,.28,1.35,.34,1.3,.28,1.25,.21,1.25,.27,1.3);
  rect(p.ink,.145,2.281,.316,.009);
  screw(.144,2.323,.013);screw(.457,2.323,.013);
  g.restore();
 }
 rect(p.ink,-1.6,0,3.2,.11);
 rect(p.sky,-1.6,.109,3.2,.021);
 poly(p.opal,-1.42,1.59,-1.35,1.59,-.95,2.48,-1.02,2.48);
 poly(p.opal,-1.29,1.59,-1.26,1.59,-.86,2.48,-.89,2.48);
 // A removable data socket and two strain reliefs on the service side.
 rect(p.ink,1.015,.69,.37,.015);
 rect(p.ink,1.015,.705,.012,.33);
 rect(p.ink,1.015,1.033,.37,.012);
 rect(p.ink,1.374,.7,.011,.34);
 for(let y=.76;y<1;y+=.056)rect(p.ocean,1.09,y,.225,.018);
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
 for(const [i,v] of ['ink','ocean','lavender','paper','sky','teal','opal'].entries())rect(p[v],1600,664+i*112,432,109);
 // The narrow edge of a frame needs very little resolution across
 // its width. Keep both hands at the right of the old colour chips.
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
 // Sometimes a manifest, an engineer's slip or an envelope waits under
 // the clip. A folded corner and the clasp identify these from oblique views.
 for(let i=0;i<4;i++){
  g.save();g.translate(1610+(i%2)*214,1516+Math.floor(i/2)*256);
  rect(p.ink,0,0,198,236);rect(p.lavender,6,6,186,222);
  rect(i===1?p.mint:i===2?p.sand:p.paper,5,5,178,214);
  rect(p.ink,56,4,75,30);rect(p.sky,67,5,55,14);
  if(i===0){
   rect(p.ocean,23,48,141,28);
   for(let j=0;j<3;j++){
    rect(p.ocean,53,99+33*j,94-11*j,6);rect(p.ink,22,94+33*j,18,17);
    if(j!==2)rect(p.teal,17,93+33*j,16,14);
   }
  }else if(i===1){
   text('S2',90,112,59,p.ink);
   g.rotate(-.1);rect(p.ink,9,152,124,39);text('CHECKED',71,180,20,p.paper);
  }else if(i===2){
   poly(p.clay,5,78,93,157,183,78);poly(p.ochre,5,67,93,151,183,67);
   rect(p.ink,75,133,36,36);rect(p.sand,87,137,12,28);
  }else{
   text('04',84,141,102,p.ocean);rect(p.orange,29,156,117,10);
   rect(p.ocean,31,180,45,6);rect(p.ocean,83,180,52,6);
  }
  poly(p.ocean,149,219,183,189,183,219);
  poly(p.lavender,153,217,153,190,181,190);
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
  const [x,y,w,h]=Array.isArray(lit)?lit:[1780,704+112*lit,2,2];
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
 face([.669,1.502,3.817],[.916,1.47,3.779],[.938,1.763,3.779],[.689,1.788,3.817],[1612,1518,194,232],7);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
 g.setAttribute('slot',new T.Int8BufferAttribute(slots,1));
 g.setIndex(index);return g;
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
    vMapUv+=vec2(mod(card,2.)*214.,-floor(card*.5)*256.)/2048.;
   }else if(slot>=0.){
    float digit=slot<4.?unitA[int(slot)]:unitB[int(slot)-4];
    vMapUv+=vec2(mod(digit,4.)*112.,-floor(digit*.25)*200.)/2048.;
   }`).replace('#include <begin_vertex>',`#include <begin_vertex>
    if(slot==7.&&unitB.w<.5)transformed=vec3(.68,1.5,3.78);`);
 };
 // The privacy root already selects the adjoining storeys and updates
 // the active leaves. The track needs no per-frame writes.
 const decks=new Map(),tracks=[];
 for(const cab of manifest){
  if(!/^N\d{2}-\d{3}$/.test(cab.id))continue;
  if(!decks.has(cab.y))decks.set(cab.y,[]);
  decks.get(cab.y).push(cab);
 }
 const template=head(),m=new T.Matrix4(),facing=new T.Matrix4().makeRotationY(Math.PI);
 for(const [y,list] of decks){
  yield;
  const g=template.clone(),n=list.length,track=new T.InstancedMesh(g,label,n);
  const a=new Uint8Array(n*4),b=new Uint8Array(n*4);
  for(const [i,c] of list.entries()){
   m.fromArray(c.matrix);if(c.side<0)m.multiply(facing);
   track.setMatrixAt(i,m);
   a.set([10,+c.id[1],+c.id[2],11],i*4);
   // Deterministic across visits. The number is the printed cabin address.
   const card=(Number(c.id.slice(4))*13+Number(c.id.slice(1,3))*17)%19;
   b.set([+c.id[4],+c.id[5],+c.id[6],card<4?card+1:0],i*4);
  }
  g.setAttribute('unitA',new T.InstancedBufferAttribute(a,4));
  g.setAttribute('unitB',new T.InstancedBufferAttribute(b,4));
  track.name='Residential addresses';track.userData={noCollide:true,y};
  tracks.push(track);
 }
 template.dispose();
 for(const o of root.children){
  if(o.userData.privacy)o.material=frost;
  if(o.userData.privacyBatch)o.material=batch;
 }
 root.add(...tracks);
}
