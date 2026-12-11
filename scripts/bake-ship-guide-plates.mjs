// Bake orthographic impostors of the guide's final 3-D panel modules. Geometry owns silhouette;
// these material-space plates can span the original cut floors and walls without a second skin.
import fs from 'node:fs/promises';import path from 'node:path';import {createCanvas,loadImage} from '@napi-rs/canvas';
import {emitPart} from '../src/v2/liner-kit/kit/modules.mjs';import {finishes,tile} from '../src/v2/liner-kit/kit/finishes.mjs';
const guide=process.argv[2];if(!guide)throw Error('Pass the approved leo-finish-system directory');
const W=3.12,H=2.65,N=512,looks=['white','liner','flight','observatory'],sheet=createCanvas(N*8,N*8),out=sheet.getContext('2d');const dir=path.resolve('src/brand');const digest={};
for(const [lookNo,look] of looks.entries()){
 const atlas=await loadImage(path.join(guide,'kit-maps',look+'.jpg')),F=finishes[look],cache=new Map();
 function swatch(t,col,light){const k=t+':'+col+':'+light;if(cache.has(k))return cache.get(k);const c=createCanvas(N,N),g=c.getContext('2d'),n=atlas.width/4;g.drawImage(atlas,(t%4+.012)*n,(Math.floor(t/4)+.012)*n,n*.976,n*.976,0,0,N,N);
 g.globalCompositeOperation='multiply';g.fillStyle='#'+col.toString(16).padStart(6,'0');g.fillRect(0,0,N,N);if(light!==1){g.fillStyle='rgba(39,40,39,'+(1-light)+')';g.fillRect(0,0,N,N)}cache.set(k,c);return c;}
 for(let k=0;k<16;k++){const c=createCanvas(N,N),g=c.getContext('2d'),w=W,h=k===0?3.45:H;
 g.fillStyle='#'+F.dark.toString(16).padStart(6,'0');g.fillRect(0,0,N,N);
 const faces=[];function sink(lit){return {ix:[],poly(P,t,col,normal,uv){faces.push({P,t,col,uv,lit})}}}
 const sinks={solid:sink(false),light:sink(true)},kind=k===0?'wall':k>=4&&k<=11?'ceiling':'floor';
 const low=k===5||k===9,high=k===6||k===10,lit=k===7||k===9||k===10;
 emitPart(sinks,{kind,W:w,H:h,look,pass:2,map:(x,y,z)=>[x,y,z],aisle:k===2||k===12,unlit:!lit,ceilingTreatment:'service',bay:{small:false,bounds:[0,0,w,h],lower:low?[[0,h]]:null,upper:high?[[0,h]]:null,cover:k===8||k===11},provision:{}});
 if(k===3||k===13||k===14){const t=k===3?tile.service:k===13?tile.grate:tile.access;const left=k===14?.10:.04,bot=.13,width=k===14?.62:.92,height=k===14?.32:.75;faces.push({P:[[left*w,bot*h,.003],[(left+width)*w,bot*h,.003],[(left+width)*w,(bot+height)*h,.003],[left*w,(bot+height)*h,.003]],t,col:F.soft,uv:null})}
 // The kit emits back-to-front details itself; masks carve recessed lamp fields first.
 for(const {P,t,col,lit} of faces){
 const xx=P.map(p=>p[0]*N/w),yy=P.map(p=>(1-p[1]/h)*N),x=Math.min(...xx),y=Math.min(...yy),a=Math.max(...xx)-x,b=Math.max(...yy)-y;if(a<.08||b<.08)continue;
 let shade=1;const e=P[1],f=P[0],v=P[2],dz=Math.max(...P.map(p=>p[2]))-Math.min(...P.map(p=>p[2]));if(dz>.002)shade=.82;
 g.save();g.beginPath();g.moveTo(xx[0],yy[0]);for(let i=1;i<xx.length;i++)g.lineTo(xx[i],yy[i]);g.closePath();g.clip();
 let image=swatch(t??tile.plain,col??F.face,lit?1:shade);g.drawImage(image,x-.12,y-.12,a+.24,b+.24);g.restore();
 }
 if(look==='liner'&&k===12){const wood=await loadImage(path.join(guide,'kit-maps/liner.jpg'));const u=wood.width/4;
 g.drawImage(wood,2*u+.012*u,.012*u,.976*u,.976*u,0,0,N,N);}
 const i=lookNo*16+k;out.drawImage(c,(i%8)*N,Math.floor(i/8)*N);digest[look+'/'+k]=faces.length;
 }}
await fs.writeFile(path.join(dir,'ship-guide-panels.webp'),sheet.toBuffer('image/webp',94));console.log('Baked',Object.keys(digest).length,'Pass 2 guide panels, shapes from modules.mjs and ceiling-standard.mjs');
