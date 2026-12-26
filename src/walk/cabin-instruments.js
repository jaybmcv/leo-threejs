import * as T from 'three';
import {drawEquipmentTile} from './ship-fixture-swatches.js';
import {paint as p,fonts} from '../album.js';

// The cabin's desk, reading light and bedside controls are one fitted
// electrical set. Nothing here is a new switch or a live status. The desk
// diagram points guests to the existing privacy action at the door.
const S=1024;
const cloth={
 face:[6,400,388,266],belt:[406,400,284,209],pocket:[701,400,312,207],
 garnet:[6,685,290,123],nocturne:[307,685,290,123],volumes:[607,670,90,121],
 leaf:[722,701,0,0],stem:[766,701,0,0],ceramic:[809,701,0,0],
};
const sheet={
 ...cloth,
 glass:[6,6,654,380],early:[674,6,157,234],late:[841,6,157,234],
 task:[674,254,324,50],rail:[674,320,324,52],
};
function* cabinPage(phone){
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
 yield;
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
 // The shelf sits just ahead of the upholstery. The cast on the cloth
 // is the shape of its lip and two short supports. Both stop at the seam.
 tile('face',p.pine,(w,h)=>{
  rect(0,0,11,h,p.weft);rect(w-11,0,11,h,p.weft);
  for(let x of [20,w-21]){
   rect(x,0,3,h,p.mist);rect(x+3,0,4,h,p.ink);
  }
  rect(0,0,w,18,p.weft);
  g.fillStyle=p.weft;g.beginPath();
  for(let v of [[34,15],[355,15],[381,50],[367,57],[354,57],[347,73],[331,73],[323,57],[94,57],[84,71],[69,71],[65,57]])g.lineTo(...v);
  g.closePath();g.fill();
  line(p.ink,3,62,56,87,56,94,62,308,62);
  line(p.ink,3,161,56,168,119,178,132,226,132,240,122,240,57);
  for(const x of [54,334]){
   line(p.weft,4,x,92,x,216);
   line(p.mint,2,x-3,100,x-3,204);
   rect(x-6,85,14,12,p.weft);
   rect(x-6,209,14,11,p.weft);
  }
  rect(17,h-29,w-34,3,p.weft);rect(22,h-20,w-44,2,p.mint);
 });
 // The two backs are not a matched set. A strap and folded timetable
 // fit one, a pair of pockets under the other take a marked-up book.
 for(const name of ['belt','pocket'])tile(name,p.walnut,(w,h)=>{
  rect(6,6,w-12,h-12,p.cedar);rect(13,10,w-26,h-19,p.walnut);
  for(const x of [22,w-22])for(const y of [20,h-20])head(x,y);
  rect(19,44,w-38,2,p.cedar);
  if(name==='belt'){
   g.save();g.translate(104,29);g.rotate(-.094);
   rect(5,6,119,104,p.ink);rect(0,0,116,105,p.paper);rect(0,0,116,20,p.celadon);
   text('06:10',9,41,22,p.key,fonts.label);
   for(let j=0;j<4;j++){
    rect(8,52+j*9,49-j*4,3,p.sky);rect(67,52+j*9,32,3,p.clay);
   }
   g.restore();
   rect(14,94,w-28,36,p.ink);rect(14,91,w-28,24,p.ripple);
   rect(15,93,w-32,3,p.mist);rect(60,89,32,29,p.ink);
   rect(66,92,18,21,p.brass);rect(67,97,13,10,p.weft);
   rect(20,151,w-40,2,p.cedar);
  }else{
   rect(34,82,246,84,p.ink);
   rect(40,43,64,71,p.mint);rect(49,49,64,68,p.oak);
   rect(51,57,59,3,p.cedar);
   g.save();g.translate(180,45);g.rotate(.095);
   rect(-7,3,72,120,p.ink);rect(-4,1,70,117,p.paper);
   rect(0,0,72,117,p.ocean);rect(6,0,4,117,p.key);
   line(p.frost,4,24,38,36,28,43,37,51,28,67,46);
   rect(37,-9,9,37,p.ochre);
   g.restore();
   for(const x of [35,161]){
    rect(x,99,116,69,p.ink);rect(x+3,102,110,60,p.clay);
    line(p.paper,2,x+10,112,x+10,149,x+101,149,x+101,112);
    rect(x+5,102,106,6,p.ochre);rect(x+57,100,14,20,p.walnut);
   }
  }
 });
 yield;
 if(phone){
  for(const [i,v] of [p.pine,p.mint,p.paper].entries())rect(702+44*i,680,42,44,v);
  // Use the same two landscape plates and the same book spines.
  for(const name of ['garnet','nocturne','volumes']){
   tile(name,p.walnut,(w,h)=>{
    g.scale(w/192,h/192);
    drawEquipmentTile(g,192,name);
   });
   yield;
  }
 }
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
  front('face',x,1.023,-1.572,.972,.80);
  // The phone kit is 104.8 mm deep. The refitted desktop shell
  // reaches 57.6 mm behind centre. Seat the pocket on the outside.
  front(x<0?'pocket':'belt',x,1.001,phone?-1.697:-1.703,.967,.73,-1);
  front(x<0?'early':'late',x,1.37,-1.53,.187,.268);
  front('task',x,1.91,-1.522,.38,.059);
  front('rail',x,1.565,-1.536,.48,.055);
  // On the light ship there is a shelf and a lamp but no connecting
  // post. The full ship already makes it with the headboard.
  if(!phone)continue;
  const sign=Math.sign(x);
  side(x<0?'garnet':'nocturne',sign*1.578,1.555,-.517,1.292,.552,-sign);
  box(null,x,1.707,-1.67,.105,.624,.05);
  // Both halves of each leaf share a midrib. The pot and three volumes sit
  // wholly over the shelf, with the same placement as the desktop set.
  const book=x+.245*sign,plant=x-.215*sign;
  box(null,book,1.701,-1.68,.167,.222,.139);
  front('volumes',book,1.701,-1.606,.166,.222);
  box('ceramic',plant,1.642,-1.67,.128,.104,.12);
  for(const [dx,dz,dy] of [[.13,.02,.1],[-.1,.07,.073],[-.035,-.08,.13],[.074,-.094,.09],[-.091,-.087,.075]]){
   const z=-1.67,w=.041;
   const root=[plant,1.684,z*hand],tip=[plant+dx,1.69+dy,(z+dz)*hand];
   const ridge=[plant+.515*dx,1.707+dy,(z+.515*dz)*hand];
   for(const side of [-1,1]){
    const edge=[ridge[0]-side*dz*.285,ridge[1]-w,ridge[2]+side*dx*.285];
    const i=pos.length/3;
    pos.push(...root,...edge,...tip,...ridge);
    const [u,v]=sheet[side>0?'leaf':'stem'];
    for(let k=0;k<4;k++)uv.push(u/S,1-v/S);
    idx.push(i,i+1,i+3,i+3,i+1,i+2,i+3,i+1,i,i+2,i+1,i+3);
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(idx);
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 return g;
}

export function fitCabinInstruments(instances,phone=false){
 for(const _ of cabinInstrumentSteps(instances,phone)){}
}

// A visitor may already be walking here when a phone reaches this
// slice. Keep the old set intact until the full sheet and all rows fit.
export function* cabinInstrumentSteps(instances,phone){
 const cache=new Map(),fitted=[];
 let material;
 for(const o of instances){
  if(o.name!=='Cabin_v2_fit_Residential_cabin_screen'||!o.isInstancedMesh||
     !o.userData.cabins||o.material.map||o.material.transparent)continue;
  const kind=/^(twin|single)-(-?1)-(?:atrium|space)$/.exec(o.userData.template);
  if(!kind)continue;
  if(!material){
   const map=new T.CanvasTexture(yield* cabinPage(phone));
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   material=new T.MeshBasicMaterial({name:'Cabin guide and lamp plates',map,toneMapped:false});
  }
  const key=kind[1]+kind[2];
  if(!cache.has(key))cache.set(key,instruments(+kind[2],kind[1]==='twin',phone));
  const g=cache.get(key);
  // Phones may already have selected the closest forty rooms. Bound
  // the whole row from its fitted matrices, not just the active subset.
  const full=o.userData.near?.all;
  let row;
  if(full){
   const part=new T.Box3();row=new T.Box3();
   for(const m of full)row.union(part.copy(g.boundingBox).applyMatrix4(m));
  }
  fitted.push({o,g,row});
  yield;
 }
 for(const {o,g,row} of fitted){
  o.geometry=g;
  o.material=material;
  if(row)o.boundingBox=row;
  else o.computeBoundingBox();
  o.computeBoundingSphere();
  const box=o.boundingBox.clone().applyMatrix4(o.matrixWorld);
  o.userData.span=[box.min.y,box.max.y];
 }
}
