import * as T from 'three';
import {fonts,paint} from '../album.js';
import {walkCanvas} from './canvas.js';
import {watchShipMinute} from './ship-time.js';

const tau=Math.PI*2;

// Both faces look along the public avenue. Pick the whole roof bow over
// the gap between the two gardens, then land both eyes on that bow.
// All heights in the drawing are relative to the centre of the axle.
export function clockSite(lo,hi,count,roofY,width,floor){
 const pitch=(hi-lo)/count;
 const index=Math.floor((-33-lo)/pitch);
 const x=lo+(index+.5)*pitch,y=floor+11.98,z=2.65;
 const r=5.12,arm=5.86;
 const rods=[-1,1].map(sign=>{
  const p=z+sign*arm,t=(p/width)**2;
  const top=roofY-t*(1.13+.45*t)-.08;
  return {sign,top,p};
 });
 return {x,y,z,arm,r,rods,index};
}

// One static enamel plate for both faces. The hour and minute hands are
// solid parts in front of it, so a minute tick never repaints a texture.
function dial(){
 const canvas=walkCanvas();canvas.width=canvas.height=768;
 const g=canvas.getContext('2d');
 g.translate(384,384);
 g.fillStyle=paint.custard;g.fillRect(-384,-384,768,768);
 function disc(x,y,r,c){
  g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill();
 }
 function rim(r,w,c){
  g.beginPath();g.arc(0,0,r,0,tau);g.strokeStyle=c;g.lineWidth=w;g.stroke();
 }
 // Brass lip over a warm chapter ring. The high side of the rim
 // leaves a single cool crescent just inside the case.
 disc(0,0,384,paint.lavender);
 disc(-6,23,379,paint.oak);
 disc(0,0,310,paint.opal);
 rim(308,6,paint.ink);
 rim(164,5,paint.tuck);
 for(let k=0;k<60;k++){
  const heavy=k%5===0;
  g.fillStyle=paint.ink;
  g.fillRect(heavy?-12:-3,-366,heavy?24:6,heavy?57:23);
  g.rotate(tau/60);
 }
 g.fillStyle=paint.ink;
 g.textAlign='center';g.textBaseline='middle';
 for(let h=1;h<=12;h++){
  const a=h*tau/12;
  const major=h%3===0;
  g.font=(major?'900 111px ':'700 71px ')+fonts.title;
  g.fillText(String(h),246*Math.sin(a),6-245*Math.cos(a),major?123:91);
 }
 // The sun rising over the three marks of a watch.
 g.fillStyle=paint.pine;
 g.beginPath();g.arc(0,-87,50,Math.PI,tau);g.fill();
 for(const [y,w] of [[-81,66],[-69,43],[-57,21]])g.fillRect(-w,y,2*w,7);
 g.font='800 32px '+fonts.title;g.fillStyle=paint.ink;g.fillText('SHIP TIME',0,76);
 g.font='bold 26px '+fonts.label;g.fillStyle=paint.pine;g.fillText('NEW YORK',0,114);
 const texture=new T.CanvasTexture(canvas);
 texture.name='Atrium / clock chapter ring';
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;return texture;
}

// Append to the existing roof sweep. Its second UV is non-negative.
// Negative bands are stationary metal (-1), enamel (-2 to -3), the
// hour hand (-4) and the minute hand (-5). No separate draws per hand.
export function addClock(raw,site){
 const {x,y,z,r,arm,rods}=site,c=new T.Color();
 const start=raw.index.length;
 function point(d,h,w,key,u=0,v=-1){
  raw.position.push(x+d,y+h,z+w);c.set(paint[key]);
  raw.color.push(c.r,c.g,c.b);raw.uv.push(u,v);
  return raw.position.length/3-1;
 }
 function join(a,b){raw.index.push(a,a+1,b,b,a+1,b+1);}
 // Surfaces of revolution about the axle and the two trunnions.
 function rim(a,b,c,d,key,n=72,off=0,end=tau,begin=0,v=0){
  let last;
  for(let i=0;i<=n;i++){
   const t=begin+(end-begin)*i/n,s=Math.sin(t),f=Math.cos(t);
   const k=point(b,v+a*f,off+a*s,key);
   point(d,v+c*f,off+c*s,key);
   if(i)join(last,k);
   last=k;
  }
 }
 function cap(d,h,w,radius,key,n,side=0){
  const vertex=(u,v)=>side?
   point(d,h+v*radius,w+u*radius,key,.5-.5*u*side,-2.5-.5*v):
   point(d,h+v*radius,w+u*radius,key);
  const o=vertex(0,0);
  let last;
  for(let i=0;i<=n;i++){
   const t=i*tau/n,k=vertex(Math.sin(t),Math.cos(t));
   if(i)raw.index.push(o,last,k);last=k;
  }
 }
 function block(d,h,w,depth,height,width,key){
  const k=raw.position.length/3;
  for(const a of [-.5,.5])for(const b of [-.5,.5])for(const s of [-.5,.5])
   point(d+a*depth,h+b*height,w+s*width,key);
  for(const [a,b,c,d] of [[0,1,2,3],[4,6,5,7],[0,4,1,5],[2,3,6,7],[2,6,0,4],[1,5,3,7]])
   raw.index.push(k+a,k+b,k+c,k+b,k+c,k+d);
 }
 function lance(side,depth,long,wide,tail,key,kind){
  const pts=[[0,-tail],[-wide,-tail*.46],[-wide*.82,long*.71],[0,long],
    [wide*.82,long*.71],[wide,-tail*.46]];
  const k=raw.position.length/3;
  for(const [u,v] of pts)point(depth*side,v,-side*u,key,side,kind);
  for(let i=1;i<pts.length-1;i++)raw.index.push(k,k+i,k+i+1);
 }
 // Deep shell, open lower stirrup and a continuous brass arris.
 rim(r,-.59,r,.59,'ocean');
 rim(r+.02,-.135,r+.02,.135,'oak');
 rim(arm,-.344,arm,.344,'key',36,0,1.5*Math.PI,Math.PI*.5);
 rim(arm-.18,-.344,arm-.18,.344,'oak',36,0,1.5*Math.PI,Math.PI*.5);
 for(const side of [-1,1]){
  rim(arm,.344*side,arm-.18,.344*side,'ink',36,0,1.5*Math.PI,Math.PI*.5);
  rim(r,.59*side,r-.12,.76*side,'oak');
  rim(r-.12,.76*side,4.59,.76*side,'ink');
  rim(4.59,.76*side,4.56,.526*side,'sand');
  cap(.526*side,0,0,4.56,'opal',72,side);
  lance(side,.575,2.65,.291,.58,'ink',-4);
  lance(side,.59,2.28,.129,.28,'teal',-4);
  lance(side,.625,4.29,.162,1.02,'ink',-5);
  lance(side,.64,4.14,.092,.91,'orange',-5);
  rim(.237,.525*side,.237,.681*side,'ink',18);
  rim(.337,.702*side,.165,.702*side,'ink',24);
  cap(.702*side,0,0,.166,'orange',24);
 }
 for(const {sign,top} of rods){
  const w=arm*sign,h=top-y;
  block(0,h*.5,w,.187,h,.19,'ink');
  block(0,h-.385,w,.55,.78,.674,'walnut');
  block(0,h-.677,w,.634,.164,.756,'oak');
  block(0,.157,w-.252*sign,.71,.611,1.433,'ink');
  // The pawl on the starboard support engages a larger ratchet.
  // Keep the pin on the far cheek visible around the winder.
  block(0,1.52,w,.543,2.71,.488,'ocean');
  block(0,1.59,w,.582,1.68,.204,'oak');
  block(0,.93,w,.576,.63,.731,'ink');
  for(const j of [1.17,2.46,2.82])block(0,j,w,.634,.154,.598,'oak');
  if(sign>0){
   block(0,1.547,w+.424,.316,.558,.542,'ink');
   block(0,1.547,w+.769,.67,.853,.216,'walnut');
   for(let i=0;i<3;i++)block(0,1.547,w+.879+i*.147,.79,.964,.083,'sand');
   block(0,1.547,w+1.073,.49,.5,.58,'ink');
  }
  rim(.655,-.421,.655,.421,'ink',20,w);
  for(const side of [-1,1]){
   rim(.655,.421*side,.485,.451*side,'ink',20,w);
   rim(.485,.451*side,.26,.542*side,'oak',20,w);
   cap(side*.542,0,w,.26,sign>0?'orange':'walnut',20);
  }
  // Threaded sleeves join each length of suspension rod.
  for(let joint=5.1;joint<h-1;joint+=10.46){
   block(0,joint,w,.322,.76,.335,'ink');
   block(0,joint+.156,w,.343,.146,.356,'oak');
  }
 }
 return (raw.index.length-start)/3;
}

export function clockHands(minute,target){
 const h=minute*tau/720,m=minute*tau/60;
 target.set(Math.cos(h),Math.sin(h),Math.cos(m),Math.sin(m));
}

// One linked program for the gallery and the bow. The rest of the
// cornice has positive UVs and never samples the two-sided dial.
export function clockShader(material,site){
 const hands=new T.Vector4(),hub=new T.Vector2(site?.y||0,site?.z||0);
 const enamel=site?dial():null;
 if(enamel){
  const off=watchShipMinute(minute=>clockHands(minute,hands));
  material.addEventListener('dispose',()=>{off();enamel.dispose();});
 }
 return s=>{
  s.uniforms.clockHands={value:hands};
  s.uniforms.clockHub={value:hub};
  s.uniforms.clockDial={value:enamel};
  s.vertexShader='uniform vec4 clockHands; uniform vec2 clockHub;\n'+s.vertexShader.replace(
   '#include <begin_vertex>',`#include <begin_vertex>
   if(uv.y < -3.5){
    vec2 v=position.yz-clockHub;
    vec2 turn=uv.y < -4.5 ? clockHands.zw : clockHands.xy;
    transformed.yz=clockHub+v*turn.x+vec2(v.y,-v.x)*(turn.y*uv.x);
   }`);
  s.fragmentShader='uniform sampler2D clockDial;\n'+s.fragmentShader;
 };
}

// Project the case along the existing promenade ray. Invert the two
// ground coordinates to get height and offset along the axle's face.
// Clamp the sample to the near/far rim of the extrusion. This keeps the
// lower half of the cradle open and both ends connected to their rods.
export function castClock({x,y,z,r,arm,rods},floor,[dx,dz],write,box){
 const h=y-floor,X=x+dx*h,Z=z+dz*h;
 const vSpan=Math.hypot(1,dz),bound=arm+.82;
 write(X,Z,bound*Math.abs(dx)+.84,bound*vSpan,(a,b)=>{
  const tilt=b*dz/(1+dz*dz);
  const v=(a-Math.min(.76,Math.max(-.76,a-dx*tilt)))/dx;
  const disk=r-Math.hypot(v,b-dz*v);
  const u=a/dx;
  const hoop=Math.min(-u,.15-Math.abs(Math.hypot(u,b-dz*u)-arm+.09));
  return Math.max(disk,hoop);
 });
 for(const {p,sign,top} of rods){
  box(x,p,h,.84,1.29,1.31);
  box(x,p-sign*.35,h+.16,.71,.611,1.44);
  box(x,p,h+1.52,.543,2.71,.488);
  if(sign>0)box(x,p+.77,h+1.547,.79,.964,1.137);
  // The suspension tapers away in the far half of the throw. Draw
  // only the joined portion wide enough to read against the hands.
  const length=Math.min(top-y,9.4);
  box(x,p,h+length*.5,.19,length,.19);
 }
}
