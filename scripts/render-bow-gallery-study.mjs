import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
export function renderBowGalleryStudy({bands,stats,out}){
 const width=480,height=235,sheet=createCanvas(width*2,(height+38)*5),ctx=sheet.getContext('2d'),axis=new T.Vector3(-.28,.82,.49).normalize(),K=new T.Color();
 const tex=new Map(),views=[];fs.mkdirSync(out,{recursive:true});
 for(const [i,r] of stats.bowGallery.entries()){
  const f=r.front||1,focus=r.at?[r.at[0],r.at[1]+.44,r.at[2]]:[r.foyer[0][0]-.55,r.foyer[0][1]+.72,r.foyer[0][2]],cam=new T.PerspectiveCamera(37,width/height,.02,40);
  cam.position.fromArray(focus).add(new T.Vector3(-.92,1.24,Math.sign(f)*3.22));cam.lookAt(...focus);cam.updateMatrixWorld();const vp=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse);
  const deck=r.at?i+6:16,group=[...bands.values()].find(g=>g.children.some(o=>o.name==='Ship_bow_craft_'+deck)),tris=[];
  if(!group)throw Error('Missing illustrated room '+r.id);
  for(const o of group.children.filter(m=>m.name==='Ship_bow_craft_'+deck||m.name==='Ship_bow_engraved_legends_'+deck)){
   const g=o.geometry,uv=g.attributes.uv,P=g.attributes.position,ix=g.index,n=g.attributes.normal,im=o.material.map.image;if(!tex.has(im))tex.set(im,im.getContext('2d').getImageData(0,0,im.width,im.height).data);const a=tex.get(im);
   const points=Array.from({length:P.count},(_,j)=>new T.Vector3().fromBufferAttribute(P,j).applyMatrix4(vp)),normal=Array.from({length:n.count},(_,j)=>new T.Vector3().fromBufferAttribute(n,j));
   for(let j=0;j<ix.count;j+=3){const I=[0,1,2].map(h=>ix.getX(j+h)),[A,B,C]=I.map(n=>points[n]);if([A,B,C].every(a=>a.x< -1||a.x>1||a.y< -1||a.y>1||a.z< -1||a.z>1))continue;const wind=(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x);if(wind<=0)continue;const u=I.reduce((a,n)=>a+uv.getX(n),0)/3,v=I.reduce((a,n)=>a+uv.getY(n),0)/3,offset=(Math.max(0,Math.min(im.height-1,Math.floor((1-v)*im.height)))*im.width+Math.max(0,Math.min(im.width-1,Math.floor(u*im.width))))*4,lambert=.72+Math.max(-.24,normal[I[0]].dot(axis))*.27;const col=[0,1,2].map(x=>Math.max(0,Math.min(255,Math.round(a[offset+x]*lambert))));tris.push({col,lum:lambert,img:im,raw:a,uv:I.map(t=>[uv.getX(t),uv.getY(t)]),z:[A.z,B.z,C.z],xy:[A,B,C].map(v=>[(v.x+1)*width/2,(1-v.y)*height/2])});}
  }
  const c=createCanvas(width,height),d=c.getContext('2d');d.fillStyle='#273236';d.fillRect(0,0,width,height);const img=d.getImageData(0,0,width,height),px=img.data,depth=new Float32Array(width*height).fill(2);
  for(const t of tris){const [[ax,ay],[bx,by],[cx,cy]]=t.xy,D=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(D)<.02)continue;const lowX=Math.max(0,Math.floor(Math.min(ax,bx,cx))),highX=Math.min(width-1,Math.ceil(Math.max(ax,bx,cx))),lowY=Math.max(0,Math.floor(Math.min(ay,by,cy))),highY=Math.min(height-1,Math.ceil(Math.max(ay,by,cy)));for(let y=lowY;y<=highY;y++)for(let x=lowX;x<=highX;x++){const u=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/D,v=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/D,w=1-u-v;if(u<0||v<0||w<0)continue;const z=u*t.z[0]+v*t.z[1]+w*t.z[2],k=y*width+x;if(z>=depth[k])continue;depth[k]=z;const U=u*t.uv[0][0]+v*t.uv[1][0]+w*t.uv[2][0],V=u*t.uv[0][1]+v*t.uv[1][1]+w*t.uv[2][1],n=(Math.min(t.img.height-1,Math.max(0,Math.floor((1-V)*t.img.height)))*t.img.width+Math.min(t.img.width-1,Math.max(0,Math.floor(U*t.img.width))))*4;for(let j=0;j<3;j++)px[k*4+j]=t.raw[n+j]*t.lum;px[k*4+3]=255;}}
  d.putImageData(img,0,0);const x=i%2*width,y=Math.floor(i/2)*(height+38);ctx.fillStyle='#151e21';ctx.fillRect(x,y,width,height+38);ctx.drawImage(c,x,y);ctx.fillStyle='#e4e7d9';ctx.font='15px Arial';ctx.fillText(r.id+'    '+r.identity,x+12,y+height+25);views.push({room:r.id,trianglesInView:tris.length});if(tris.length<80)throw Error('Clipped native view '+r.id);
 }
 fs.writeFileSync(path.join(out,'bow-native-studies.jpg'),sheet.toBuffer('image/jpeg',91));return views;
}
