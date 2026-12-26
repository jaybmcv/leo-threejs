import * as T from 'three';
import {paint as p,fonts} from '../album.js';

// The cabin's desk, reading light and bedside controls are one fitted
// electrical set. Nothing here is a new switch or a live status. The desk
// diagram points guests to the existing privacy action at the door.
const S=1024;
const sheet={
 glass:[6,6,654,380],early:[674,6,157,234],late:[841,6,157,234],
 task:[674,254,324,50],rail:[674,320,324,52],
};
function cabinPage(phone){
 const page=document.createElement('canvas');
 const m=phone ? .5 : 1.5;
 page.width=page.height=S*m;
 const g=page.getContext('2d');
 g.scale(m,m);
 function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h);}
 function disc(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();}
 function line(col,w,...points){
  g.strokeStyle=col;g.lineWidth=w;g.beginPath();
  for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.stroke();
 }
 function text(s,x,y,size,col,font=fonts.title,style=800){
  g.fillStyle=col;g.font=style+' '+size+'px '+font+',sans-serif';g.fillText(s,x,y);
 }
 function tile(key,col,paint){
  const [x,y,w,h]=sheet[key];
  rect(x-4,y-4,w+8,h+8,col);
  g.save();g.translate(x,y);
  g.beginPath();g.rect(0,0,w,h);g.clip();
  paint(w,h);g.restore();
 }
 function head(x,y){
  disc(x,y,6,p.ink);disc(x,y,4,p.sky);line(p.key,2,x-3,y+1,x+3,y-1);
 }
 rect(0,0,S,S,p.key);
 tile('glass',p.ink,(w,h)=>{
  rect(4,4,w-8,h-8,p.ocean);
  rect(13,14,w-26,h-29,p.key);
  rect(23,27,w-46,43,p.teal);
  rect(30,33,36,31,p.ink);rect(36,38,24,21,p.teal);
  rect(46,39,4,20,p.ink);
  text('CABIN GUIDE',81,59,29,p.key);
  text('01',576,59,30,p.key,fonts.label);
  text('Corridor glass',47,137,55,p.paper);
  text('Change it at the door',49,171,25,p.frost,fonts.body,600);
  // Cleared glass shows the street stripe. The two sliding leaves
  // are the same outline in both states.
  for(const x of [48,369]){
   rect(x,199,232,109,p.sky);
   rect(x+5,204,222,99,p.ink);
   const clear=x<300;
   rect(x+10,209,212,89,clear?p.ocean:p.paper);
   if(clear){
    rect(x+10,261,212,12,p.mint);
    for(let i=0;i<3;i++)rect(x+154+i*16,261,7,12,p.ocean);
    line(p.frost,7,x+35,245,x+53,216);
    line(p.frost,4,x+48,245,x+66,216);
   }else{
    rect(x+10,261,212,8,p.sky);
    line(p.key,8,x+42,251,x+67,251);
    line(p.key,7,x+57,239,x+42,251,x+57,263);
    line(p.key,8,x+190,251,x+165,251);
    line(p.key,7,x+175,239,x+190,251,x+175,263);
   }
   rect(x+113,207,6,92,p.ink);
   for(const dx of [94,121]){
    rect(x+dx,234,17,43,p.ink);rect(x+dx+6,238,5,34,p.teal);
   }
  }
  line(p.paper,5,297,251,357,251);
  for(const d of [-1,1])line(p.paper,5,327+d*15,240,327+d*27,251,327+d*15,262);
  g.textAlign='center';text('CLEAR',164,345,31,p.paper);text('FROST',485,345,31,p.paper);
  for(const x of [11,w-11])for(const y of [11,h-11])head(x,y);
 });
 for(const early of [true,false])tile(early?'early':'late',p.ink,(w,h)=>{
  rect(4,4,w-8,h-8,p.ocean);
  rect(11,11,w-22,130,p.key);
  g.textAlign='center';
  text(early?'ALARM':'READ',78,40,23,p.paper);
  if(early){
   text('06:10',78,99,41,p.frost,fonts.label,700);
   rect(52,113,52,6,p.ochre);
  }else{
   // A two-page spread, with a little folded bookmark.
   line(p.paper,7,30,60,30,114,79,121,127,114,127,60,79,67,30,60);
   line(p.paper,5,79,68,79,119);
   rect(99,60,14,31,p.ochre);
   for(let y of [80,93])line(p.teal,4,44,y,64,y+3);
  }
  for(let x of [33,78,123]){
   rect(x-18,155,36,47,p.ink);
   rect(x-12,160,24,30,x===78?p.clay:p.sky);
   rect(x-12,160,24,10,x===78?p.ochre:p.porcelain);
  }
  head(14,219);head(w-14,219);
 });
 tile('task',p.ink,(w,h)=>{
  rect(4,4,w-8,h-16,p.ocean);
  rect(43,9,w-86,29,p.paper);
  rect(49,13,w-98,21,p.opal);
  for(const x of [23,w-23])head(x,19);
  rect(70,42,182,6,p.frost);
 });
 tile('rail',p.ink,(w,h)=>{
  rect(2,4,w-4,h-9,p.cedar);
  rect(22,5,w-44,h-20,p.walnut);
  rect(62,10,w-124,20,p.opal);
  head(12,18);head(w-12,18);
 });
 return page;
}

// The fitted screen already follows the near-cabin selection and is
// instanced with the desk. Rebuild its 25 mm body with the diagram on
// the room side. Put the small faces of the same circuit in that draw.
// All dimensions below are local metres, before the desktop refit.
function instruments(hand,twin,phone){
 const pos=[],uv=[],idx=[];
 function face(key,a,b,c,d){
  const v=pos.length/3;
  pos.push(...a,...b,...c,...d);
  idx.push(v,v+1,v+2,v,v+2,v+3);
  const [x,y,w,h]=sheet[key]||[1010,1010,0,0],l=x/S,r=(x+w)/S,t=1-y/S,s=1-(y+h)/S;
  uv.push(l,s,r,s,r,t,l,t);
 }
 // Mirror the hardpoints on the inward rows, never the lettering.
 function front(key,x,y,z,w,h,dir=1){
  const u=dir*hand*w/2,t=y+h/2,b=y-h/2,r=z*hand;
  face(key,[x-u,b,r],[x+u,b,r],[x+u,t,r],[x-u,t,r]);
 }
 function side(key,x,y,z,d,h,dir){
  const u=z*hand+dir*d/2,v=z*hand-dir*d/2,t=y+h/2,b=y-h/2;
  face(key,[x,b,u],[x,b,v],[x,t,v],[x,t,u]);
 }
 function cap(key,x,y,z,w,d,dir){
  const l=x-w/2,r=x+w/2,u=z*hand+dir*d/2,v=z*hand-dir*d/2;
  face(key,[l,y,u],[r,y,u],[r,y,v],[l,y,v]);
 }
 function box(key,x,y,z,w,h,d){
  for(const dir of [-1,1]){
   front(key,x,y,z+dir*d/2,w,h,dir);
   side(key,x+dir*w/2,y,z,d,h,dir);
   cap(key,x,y+dir*h/2,z,w,d,dir);
  }
 }
 side('glass',-1.5475,1.37,-2.55,.72,.42,1);
 side(null,-1.5725,1.37,-2.55,.72,.42,-1);
 for(const dir of [-1,1]){
  front(null,-1.56,1.37,-2.55+dir*.36,.025,.42,dir);
  cap(null,-1.56,1.37+dir*.21,-2.55,.025,.72,dir);
 }
 for(const x of twin?[-1.055,1.055]:[-1.055]){
  front(x<0?'early':'late',x,1.37,-1.53,.187,.268);
  front('task',x,1.91,-1.522,.38,.059);
  front('rail',x,1.565,-1.536,.48,.055);
  // On the light ship there is a shelf and a lamp but no connecting
  // post. The full ship already makes it with the headboard.
  if(phone)box(null,x,1.707,-1.67,.105,.624,.05);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(idx);
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 return g;
}

export function fitCabinInstruments(instances,phone=false){
 const cache=new Map();
 let material;
 for(const o of instances){
  if(o.name!=='Cabin_v2_fit_Residential_cabin_screen'||!o.isInstancedMesh||
     !o.userData.cabins||o.material.map||o.material.transparent)continue;
  const kind=/^(twin|single)-(-?1)-(?:atrium|space)$/.exec(o.userData.template);
  if(!kind)continue;
  if(!material){
   const map=new T.CanvasTexture(cabinPage(phone));
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   material=new T.MeshBasicMaterial({name:'Cabin guide and lamp plates',map,toneMapped:false});
  }
  const key=kind[1]+kind[2];
  if(!cache.has(key))cache.set(key,instruments(+kind[2],kind[1]==='twin',phone));
  o.geometry=cache.get(key);
  o.material=material;
  // Phones may already have selected the closest forty rooms. Bound
  // the whole row from its fitted matrices, not just the active subset.
  const full=o.userData.near?.all;
  if(full){
   const part=new T.Box3(),row=new T.Box3();
   for(const m of full)row.union(part.copy(o.geometry.boundingBox).applyMatrix4(m));
   o.boundingBox=row;
  }else o.computeBoundingBox();
  o.computeBoundingSphere();
  const box=o.boundingBox.clone().applyMatrix4(o.matrixWorld);
  o.userData.span=[box.min.y,box.max.y];
 }
}
