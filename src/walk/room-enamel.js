import * as T from 'three';
import {bandOf} from './collision.js';
import {paint} from '../album.js';

// Enamel on a fixed piece of equipment. These faces borrow a few layers of
// the deck sign array, exactly as the door casings do. No separate objects in
// the scene, update work, hit targets or changes to the sign schedule.
export function roomEnamel(room,bands,compact,stocks,pools={},reservePanel=false){
 const band=bands.get(bandOf(room.y+.25));
 if(!band)return null;
 const sheets=[],colours=new Map();
 function sheet(draw){
  const image=document.createElement('canvas');
  image.width=512;image.height=128;
  // Mobile sheets will be read into the sign array right after drawing.
  const g=image.getContext('2d',compact?{willReadFrequently:true}:undefined);
  g.fillStyle=paint.ink;g.fillRect(0,0,512,128);
  g.lineCap='round';g.lineJoin='round';
  draw(g);
  const page={map:{image},xyz:[],uv:[],ix:[]};
  sheets.push(page);
  return (x=1,y=1,w=510,h=126)=>({page,x,y,w,h});
 }
 // A pool is the finish under the lamp plus one small step of light.
 // Add in linear colour to keep sand, flax and cool plates distinct.
 // Bake each receiver into the same swatch row. No transparent overlay,
 // second contact draw or per-fragment mix on the rest of the deck.
 const names=Object.keys(pools);
 const light=names.length&&new T.Color(paint.opal).multiplyScalar(.11);
 if(light)stocks=stocks.concat(names);
 // A flat fill points at a single texel, even across the largest panel.
 // On a shared page leave at least five mobile texels per colour
 // so the label cannot bleed into the flat fills.
 const n=Math.ceil(stocks.length/2),bank=reservePanel?128:512;
 if(reservePanel&&bank/n<10)throw Error('Swatches too close for a shared page');
 const sample=sheet(g=>{
  stocks.forEach((name,i)=>{
   const base=pools[name];
   g.fillStyle=base?'#'+new T.Color(paint[base]).add(light).getHexString():paint[name];
   g.fillRect(Math.round(i%n*bank/n),i<n?0:64,Math.round((i%n+1)*bank/n)-Math.round(i%n*bank/n),64);
  });
 });
 stocks.forEach((name,i)=>colours.set(name,sample((i%n+.5)*bank/n,i<n?32:96,0,0)));
 function inset(draw){
  const g=sheets[0].map.image.getContext('2d'),scale=(512-bank)/512;
  g.save();
  g.beginPath();g.rect(bank,0,512-bank,128);g.clip();
  g.translate(bank,0);g.scale(scale,1);draw(g);
  g.restore();
  return (x,y,w,h)=>sample(bank+x*scale,y,w*scale,h);
 }

 // Use the real room frame, including its rotation. On a side-facing deck
 // the first coordinate is across the aisle, the last is towards the door.
 const {origin:[x,y,z],yaw}=room.frame,a=Math.sin(yaw),b=Math.cos(yaw);
 const point=(u,v,w)=>[x+a*u-b*w,y+v,z+b*u+a*w];
 function face(position,receiver){
  // A punched outline may already have its own triangulation. Share
  // its perimeter vertices instead of expanding each separate triangle.
  function polygon(stamp,points,indices){
   const swatch=typeof stamp==='string'?colours.get(stamp):stamp;
   if(receiver&&swatch.page!==sheets[0])throw Error('A deck wash needs a solid swatch');
   const {x,y,w,h}=swatch,page=receiver||swatch.page;
   const first=page.xyz.length/3;
   for(let j=0;j<points.length;j++){
    const [u,v,d=0,s=.5,t=.5]=points[j];
    page.xyz.push(...position(u,v,d));
    page.uv.push((x+w*s)/512,1-(y+h*(1-t))/128);
    if(!indices&&j>1)page.ix.push(first,first+j-1,first+j);
   }
   if(indices)for(const i of indices)page.ix.push(first+i);
  }
  function rect(fill,l,b,r,t,d=0){
   polygon(fill,[[l,b,d,0,0],[r,b,d,1,0],[r,t,d,1,1],[l,t,d,0,1]]);
  }
  // Return a solid face to its backing. Share the front edge with
  // every side, so an oblique view cannot look between two planes.
  function pressing(fill,points,back){
   const page=receiver||colours.get(fill).page;
   const n=points.length,first=page.xyz.length/3;
   polygon(fill,points);
   for(let j=0;j<n;j++){
    const [u,v]=points[j],a=first+j,b=first+(j+1)%n;
    page.xyz.push(...position(u,v,back));
    page.uv.push(page.uv[2*a],page.uv[2*a+1]);
    page.ix.push(a,a+n,b+n,a,b+n,b);
   }
  }
  return {rect,polygon,pressing};
 }
 function upright(x,z,nx,nz,reveal){
  return face((u,v,d)=>{
   if(reveal)d=reveal(d);
   return point(x+u*nz+d*nx,v,z-u*nx+d*nz);
  });
 }
 function floor(x,z,forward=1){
  return face((u,v,h)=>point(x+forward*u,h,z-forward*v));
 }
 // A virtual page for shapes painted on the deck. Reuse the swatch
 // texture by identity, with separate vertices so compacting a mesh
 // cannot move a plate mark onto an instrument or a door sign.
 let plate;
 function deck(x,z,part=true){
  // A separately fitted part can be left off a landing without
  // duplicating the room, its colour sheet or its sign layer.
  if(!plate||plate.platePrint!==part){
   plate={map:sheets[0].map,xyz:[],uv:[],ix:[],platePrint:part};
   sheets.push(plate);
  }
  return face((u,v,h)=>point(x+u,h,z-v),plate);
 }
 function finish(){
  return sheets.filter(s=>s.ix.length).map(({xyz,uv,ix,map,platePrint})=>{
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geometry.setIndex(ix);
   // Match the sign run already occupied on this deck in each payload.
   return {o:{geometry,matrixWorld:new T.Matrix4()},map,band,platePrint,
    side:compact?T.DoubleSide:T.FrontSide,doors:[]};
  });
 }
 return {sheet,upright,floor,deck,point,face,finish,inset:reservePanel?inset:null};
}
